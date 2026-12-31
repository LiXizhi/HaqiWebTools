// A walk belongs to a pair. Local story saves and inventories never enter this state.
import {cleanLetter,dayOf,nextVisit,visitView,planView,noteVisits,promiseAction} from './roam_promise_core.js';
import {noteReply} from './roam_note_core.js';
import {giftMovement} from './roam_gift_core.js';
import {createRng} from './rng_core.js';
import {roamPlaces} from './roam_places_core.js';

export const wonders={
    kite:['挂住的风筝','I found a kite','Can you hold the other string?','两边拉紧风筝线','风筝越过树梢','We got it flying!'],
    boat:['搁浅的纸船','There’s a boat stuck','Can you pull from the other side?','两边一起拉船绳','小船顺着风出发了','Where do you think it’ll land?'],
    duck:['迷路的小鸭','I found a lost duck','Can you call it from the other side?','一边护送，一边接应','小鸭跟着你们回了家','It followed us home!'],
    star:['落单的小星星','A star fell','Can you light the way home?','一边护送，一边接应','星星飞回了夜空','Did you make a wish?'],
    firefly:['忽明忽暗的萤火','Fireflies are blinking','Can you bring your light over?','各接一束光，再碰头','两点微光变成一群萤火','Look how bright they are!'],
    sprout:['低着头的小芽','A sprout is wilting','Can you help me water it?','各捧一滴水，再碰头','你们一起浇开了花','What should we name it?'],
};
export const lines={
    look:['What did you find?','你发现了什么？'],why:['Why that spot?','为什么想去那里？'],
    other:['I’ll take the other side.','我去另一边。'],wait:['Wait for me!','等等我！'],
    first:['You go first. I’ll stay here.','你先走，我守在这儿。'],ready:['Ready? Let’s move!','准备好了吗？走吧！'],
    split:['Let’s split up for a bit.','分头逛一会吧。'],fish:['Want to go fishing?','想去钓鱼吗？'],
    help:['Do you need a hand?','要帮忙吗？'],thanks:['Thanks for coming!','谢谢你赶来！'],
    again:['Same time tomorrow?','明天老时间见？'],yes:['I’d love to!','好啊！'],
};
// A sighting is a temporary rendezvous, never a transfer of the host's save.
const singers={
    hare:['bunny','云耳兔'],turtle:['turtle','苔背龟'],fox:['fox','灯尾狐'],bird:['bird','星羽雀'],
};
const perches={flood:['waterwheel','水车'],gust:['windmill','风车'],glow:['lamp','萤灯']};
function songCard(song,local){
    if(!song||typeof song!=='object'||Array.isArray(song))return null;
    const {kind,variant,sky}=song;
    const phase=local&&['held','risk'].includes(song.phase)?'ready':song.phase;
    if(typeof kind!=='string'||!Object.hasOwn(singers,kind)||typeof sky!=='string'||!Object.hasOwn(perches,sky)||
        ![0,1,2].includes(variant)||!['ready','safe','duet','chorus','miss'].includes(phase))return null;
    // Don't send the next stop, the local route or the player's journal.
    return {kind,variant,sky,phase};
}
// Only the visible passenger, leaf colour and landscape need to travel.
// Neither the unfinished boat nor a player's route is a room invitation.
const brooks={
    water:{name:'倒流瀑布',look:'the water flow up',q:['Why does it flow up?','水怎么往上流？'],a:['I turned the leaves!','我转了叶子，让水换了方向！']},
    seed:{name:'云上花岛',look:'a floating garden',q:['How did it grow?','这朵花怎么长出来的？'],a:['I brought a seed!','我带来了一颗种子！']},
    both:{name:'彩虹花瀑',look:'a rainbow',q:['How did you do it?','你是怎么做到的？'],a:['I found both seeds!','我在雾里找齐了两颗种子！']},
    miss:{name:'一叶小舟',look:'a little leaf boat',q:['What happened?','发生了什么？'],a:['I lost my way!','雾太大，我迷路了！']},
};
export function brookScene(card){
    return brooks[card.brook.reward];
}
function brookCard(b,bond){
    if(!b||typeof b!=='object'||Array.isArray(b))return null;
    const {kind,variant,sky,reward}=b;
    if(typeof kind!=='string'||!Object.hasOwn(singers,kind)||typeof sky!=='string'||!Object.hasOwn(perches,sky)||
        ![0,1,2].includes(variant)||typeof reward!=='string'||!Object.hasOwn(brooks,reward)||
        bond!==(reward==='both'?3:2))return null;
    return {kind,variant,sky,reward};
}
const lanterns={
    water:[
        {name:'月贝灯',look:'a moon pearl',q:['Is that the moon?','那是月亮吗？'],a:['A pearl in a shell!','是贝壳里的一颗珍珠！']},
        {name:'星河水母',look:'a star jellyfish',q:['How deep did you go?','你潜了多深呀？'],a:['Past the first light!','我潜到了第一束光的下面！']},
    ],
    seed:[
        {name:'睡莲秋千',look:'a lily swing',q:['Can you see it swing?','你看见它荡起来了吗？'],a:['Watch the little vine!','快看那根小藤蔓！']},
        {name:'飞树花园',look:'a flying garden',q:['How does it fly?','它怎么飞起来的？'],a:['Look at those wings!','看它的翅膀！']},
    ],
};
const rays={
    hush:{q:['Is the star ray shy?','星帆鳐怕生吗？'],a:['I had to swim quietly!','我得悄悄地游，它才肯跟来！']},
    call:{q:['Did the star ray hear you?','星帆鳐听到你了吗？'],a:['It came on the second call!','第二声响起时，它游来了！']},
    foam:{q:['What drew the star ray in?','什么把星帆鳐引来了？'],a:['It followed the bubbles!','它跟着泡泡过来了！']},
};
const flights={
    rain:{name:'星沙雨',look:'a shower of stars',q:['Why did the ray come back?','小鳐怎么又回来了？'],a:['I helped it find its family!','我帮它找到过家人！']},
    moon:{name:'弯月舟',look:'a crescent moon boat',a:['I followed its reflection!','我一路追着它的倒影飞过来！']},
    crown:{name:'天幕鲸',look:'a whale in the stars',q:['How did you find the whale?','你怎么找到这头鲸的？'],a:['I risked one more flight!','我冒险又飞了一程！']},
};
const starwakes={
    rain:{name:'星枝鹿',look:'a deer with starry antlers',q:['Where did those stars come from?','这些星星是从哪儿来的？'],a:['I brought back a shower of stars!','我带回了一场星沙雨！']},
    moon:{name:'月光岛',look:'a moonlit island',q:['How did you find this island?','你怎么找到这座岛的？'],a:['I followed my moon boat!','我跟着弯月舟来的！']},
    herd:{name:'流星鹿群',look:'a herd of star deer',q:['How did you find the whole herd?','你怎么找到一整群鹿的？'],a:['I went after both lights!','我冒险追到了两束光！']},
    lilies:{name:'浮莲群岛',look:'floating lily islands',q:['How did you find all these islands?','你怎么找到这么多岛的？'],a:['I kept going for the second light!','我又去追了第二束光！']},
    pair:{name:'鹿背月岛',look:'an island on a deer’s back',q:['Why is the island moving?','小岛怎么在动？'],a:['Look! A deer is carrying it!','你看，鹿驮着它呢！']},
};
export function starwakeScene(v){
    if(v.pair)return starwakes.pair;
    if(!v.rare)return starwakes[v.sky];
    return v.sky==='rain'?starwakes.herd:starwakes.lilies;
}
// Only send the scene the partner will see, never the route, future light or day.
function starwakeCard(v){
    if(!v||typeof v!=='object'||Array.isArray(v))return null;
    const {id,sky,rare,pair,kind,tint}=v;
    if(!Number.isInteger(id)||!roamPlaces[id]||!['rain','moon'].includes(sky)||
        typeof rare!=='boolean'||typeof pair!=='boolean'||pair&&!rare||
        typeof kind!=='string'||!Object.hasOwn(singers,kind)||typeof tint!=='string'||!Object.hasOwn(perches,tint))return null;
    return {id,starwake:{sky,rare,pair,kind,tint}};
}
const gardenFlowers={
    bell:['铃兰花园','铃兰花海','bell-shaped lilies','the lilies sway','铃兰摇晃'],
    fan:['银杏花园','银杏花海','fan-shaped blooms','the fan flowers dance','银杏花跳舞'],
    star:['星花园','繁星花海','star flowers','the star flowers glow','星花发光'],
};
export function fireflyScene(v){
    const [garden,field,flowers,motion,zh]=gardenFlowers[v.bloom];
    const [animal,who]=singers[v.kind];
    const [wing,guest]=v.color==='gold'?['moth','灯蛾']:['butterfly','月蝶'];
    return {
        name:v.deep?field:garden,look:v.deep?'a sea of '+flowers:flowers,
        q:v.deep?['Who’s riding the '+wing+'?','谁坐在'+guest+'背上？']:
            ['Who followed the '+wing+'?','谁跟着'+guest+'来了？'],
        a:v.deep?['The '+animal+' is flying over the '+flowers+'!',who+'坐着'+guest+'飞过了'+field+'！']:
            ['The '+animal+' came to see '+motion+'!',who+'跟着'+guest+'来看'+zh+'啦！'],
    };
}
// A friend sees the flowers and the animal, never the path that led here
// or the next day's hint. Validate journal coordinates before omitting them.
function gardenCard(v,local=false){
    if(!v||typeof v!=='object'||Array.isArray(v))return null;
    const {id,sky,color,kind,tint,deep,bloom}=v;
    if(!Number.isInteger(id)||!roamPlaces[id]||!['rain','moon'].includes(sky)||
        !['gold','blue'].includes(color)||typeof deep!=='boolean'||
        typeof bloom!=='string'||!Object.hasOwn(gardenFlowers,bloom)||
        typeof kind!=='string'||!Object.hasOwn(singers,kind)||typeof tint!=='string'||!Object.hasOwn(perches,tint))return null;
    if(local&&(!Number.isInteger(v.day)||new Set([id,v.origin,v.lead]).size!==3||
        ![v.origin,v.lead].every(p=>Number.isInteger(p)&&roamPlaces[p]?.zone===roamPlaces[id].zone)))return null;
    return {id,firefly:{sky,color,kind,tint,deep,bloom}};
}
export function lanternScene(l){
    const scene=lanterns[l.source][l.depth-1];
    if(l.flight==='moon')return {...flights.moon,q:['Is that '+scene.look+'?', '那是'+scene.name+'吗？']};
    if(l.flight)return flights[l.flight];
    return l.sail?{...scene,...rays[l.sail],look:'a star ray and '+scene.look}:scene;
}
export function lanternName(l){
    return (l.sail&&!l.flight?'星帆鳐和':'')+lanternScene(l).name;
}
// Only the appearance at the rendezvous travels. In particular, the
// original shore, dive choices and the next invitation stay on this device.
export function lanternCard(local){
    if(!local||Array.isArray(local))return null;
    const {id,kind,variant,sky,source,depth,sail,flight}=local;
    if(!Number.isInteger(id)||!roamPlaces[id]||typeof kind!=='string'||!Object.hasOwn(singers,kind)||
        typeof sky!=='string'||!Object.hasOwn(perches,sky)||![0,1,2].includes(variant)||
        !['water','seed'].includes(source)||![1,2].includes(depth))return null;
    if(Object.hasOwn(local,'sail')&&(typeof sail!=='string'||!Object.hasOwn(rays,sail)))return null;
    const lantern={kind,variant,sky,source,depth};
    if(Object.hasOwn(local,'sail'))lantern.sail=sail;
    if(Object.hasOwn(local,'flight')){
        if(!lantern.sail||typeof flight!=='string'||!Object.hasOwn(flights,flight))return null;
        lantern.flight=flight;
    }
    return {id,lantern};
}
// Display the saved invitation once, even if the only differences are
// private journal details (e.g. the destination of tomorrow's light).
export function lanternChoices(book){
    const lantern=lanternCard(book?.lantern),keepsake=lanternCard(book?.keepsake);
    const same=keepsake&&lantern&&lantern.id===keepsake.id&&
        Object.keys(lantern.lantern).length===Object.keys(keepsake.lantern).length&&
        Object.keys(lantern.lantern).every(k=>lantern.lantern[k]===keepsake.lantern[k]);
    const starwake=starwakeCard(book?.starwake?.view);
    const firefly=gardenCard(book?.firefly?.view,true);
    return {keepsake,lantern:same?null:lantern,...(starwake?{starwake}:{}),...(firefly?{firefly}:{})};
}
function invitation(card,place,saved){
    if(card.lantern){
        const name=lanternName(card.lantern),look=lanternScene(card.lantern).look;
        return saved?['I saved this view for you! Come see '+look+' '+place.en+'.','我给你留了这处风景！来'+place.name+'看'+name+'吧。']:
            ['Want to see '+look+' '+place.en+'?','一起去'+place.name+'看'+name+'吗？'];
    }
    if(card.firefly||card.starwake||card.brook){
        const sight=card.firefly?fireflyScene(card.firefly):card.starwake?starwakeScene(card.starwake):brookScene(card);
        return ['Want to see '+sight.look+' '+place.en+'?','一起去'+place.name+'看'+sight.name+'吗？'];
    }
    return card.song?['A whale is singing '+place.en+'! Want to come?','云鲸在'+place.name+'唱歌！一起去看看吗？']:
        ['Want to see a sky whale '+place.en+'?','一起去'+place.name+'看云鲸吗？'];
}
export function whaleCard(last,localSong,localBrook){
    if(last&&Object.hasOwn(last,'firefly')){
        const v=last.firefly;
        return v&&typeof v==='object'&&!Array.isArray(v)?gardenCard({...v,id:last.id}):null;
    }
    if(last&&Object.hasOwn(last,'starwake')){
        const s=last.starwake;
        return s&&typeof s==='object'&&!Array.isArray(s)?starwakeCard({...s,id:last.id}):null;
    }
    if(last&&Object.hasOwn(last,'lantern')){
        const l=last.lantern;
        return l&&typeof l==='object'&&!Array.isArray(l)?lanternCard({...l,id:last.id}):null;
    }
    const {id,seed,sky,bond,style,fish}=last||{};
    if(!Number.isInteger(id)||!roamPlaces[id]||!Number.isInteger(seed)||seed<0||seed>0xffffffff||
        !['flood','gust','glow'].includes(sky)||![1,2,3].includes(bond))return null;
    if(style!==undefined&&!(bond===1?['lost','rest']:['calm','wild']).includes(style))return null;
    if(fish!==undefined&&(typeof fish!=='boolean'||fish&&bond===1))return null;
    const source=localSong===undefined?last.song:localSong;
    const song=songCard(source,localSong!==undefined);
    if(source!==undefined&&!song)return null;
    const crossing=localBrook===undefined?last.brook:localBrook;
    const brook=brookCard(crossing,bond);
    if(crossing!==undefined&&(!brook||song||fish||style!==(bond===3?'wild':'calm')))return null;
    return {id,seed,sky,bond,...(style?{style}:{}),...(fish?{fish:true}:{}),...(song?{song}:{}),...(brook?{brook}:{})};
}
export function whaleWords(w,host){
    if(w.firefly)return fireflyScene(w.firefly)[host?'a':'q'];
    if(w.starwake)return starwakeScene(w.starwake)[host?'a':'q'];
    if(w.lantern)return lanternScene(w.lantern)[host?'a':'q'];
    if(w.brook)return brookScene(w)[host?'a':'q'];
    if(w.song){
        if(!host)return ['Who’s singing along?','谁在跟着云鲸唱歌呀？'];
        const [kind,animal]=singers[w.song.kind], [where,land]=perches[w.song.sky];
        return ['That '+kind+' by the '+where+'!',land+'旁边那只'+animal+'！'];
    }
    if(!host)return ['How did you find it?','你是怎么发现它的？'];
    if(w.fish)return ['I followed a flying fish!','我跟着一条飞鱼过来的！'];
    return ({wild:['I chased a shower of stars!','我一路追着星雨！'],
        calm:['I let the wind guide me.','是风给我带的路。'],
        rest:['I found it asleep here.','我发现它在这儿睡着了。'],
        lost:['We got separated in the wind.','我们在风里走散了。']})[w.style]||['I followed its trail!','我是跟着它的踪迹来的！'];
}
export const dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
export const canHelp=p=>p&&['rest','walk','gather'].includes(p.activity);
export function newRoam(seed){
    const rng=createRng(seed), bag=[];
    const sites=roamPlaces.map((_,id)=>{
        if(!bag.length)bag.push(...rng.shuffle(Object.keys(wonders)));
        return {id,kind:bag.pop(),seen:0,done:null};
    });
    return {sites,plan:null,reunion:null,serial:0,messages:[],notes:[null,null],calls:[null,null],job:null,memories:[],now:0};
}
export function returnRoam(seed,plan,previous){
    const reunion=previous||nextVisit(plan,seed);
    const g=newRoam(reunion.seed);
    if(reunion.route){
        const {id,kind}=reunion.route;
        g.sites[id].kind=kind;
        if(reunion.route.gift)g.sites[id].seen=(reunion.found?.[0]?1:0)|(reunion.found?.[1]?2:0);
        if(reunion.finish){
            g.sites[id].done=reunion.finish.time;
            g.memories.push({...reunion.finish,n:++g.serial});
        }
    }
    return {...g,reunion};
}
function say(g,from,[en,zh='']){
    g.messages=[...g.messages.slice(-29),{n:++g.serial,from,en,zh}];
    return g.serial;
}
function whaleVisitors(id,poses){
    const place=roamPlaces[id];
    return [0,1].map(i=>!!canHelp(poses[i])&&poses[i].zone===place.zone&&dist(poses[i],place)<=100);
}
function play(g,me,a,poses){
    const you=1-me, p=poses[me], other=poses[you], call=g.calls[you], job=g.job;
    if(!['text','note','takeback','say','recall','call','answer','stop','whale','watch'].includes(a.type))return promiseAction(g,me,a,poses,say);
    if(!p||!other&&!['stop','takeback'].includes(a.type))return false;
    switch(a.type){
    case 'takeback':
        if(!g.notes[me]||(a.n!=null&&a.n!==g.notes[me].n))return false;
        g.notes[me]=null;return true;
    case 'note':
    case 'text': {
        const en=cleanLetter(a.text);
        if(!en)return false;
        if(a.type==='text')return say(g,me,[en]);
        if(g.notes[me]||!canHelp(p)||other.zone===p.zone&&dist(p,other)<155)return false;
        g.notes[me]={zone:p.zone,x:p.x,y:p.y,text:en,n:++g.serial};
        return true;
    }
    case 'say':{
        const phrase=Object.hasOwn(lines,a.key)?lines[a.key]:noteReply(g.notes,me,a);
        return phrase&&say(g,me,phrase);
    }
    case 'recall':{
        const m=g.memories.find(m=>m.n===a.n);
        return m&&say(g,me,[wonders[m.kind][5],roamPlaces[m.id].name+' · '+wonders[m.kind][4]]);
    }
    case 'whale':{
        const card=whaleCard(a.card);
        if(!card||job||g.whale||g.calls.some(Boolean)||!canHelp(p))return false;
        if(Object.keys(a.card).some(k=>!Object.hasOwn(card,k)))return false;
        if(card.firefly&&Object.keys(a.card.firefly).some(k=>!Object.hasOwn(card.firefly,k)))return false;
        if(card.starwake&&Object.keys(a.card.starwake).some(k=>!Object.hasOwn(card.starwake,k)))return false;
        if(card.lantern&&Object.keys(a.card.lantern).some(k=>!Object.hasOwn(card.lantern,k)))return false;
        if(card.song&&Object.keys(a.card.song).some(k=>!Object.hasOwn(card.song,k)))return false;
        if(card.brook&&Object.keys(a.card.brook).some(k=>!Object.hasOwn(card.brook,k)))return false;
        const place=roamPlaces[card.id];
        if(place.zone!==p.zone)return false;
        // The sender chooses their wording. The room stores no bookmark.
        if(Object.hasOwn(a,'saved')&&(a.saved!==true||!card.lantern))return false;
        const n=say(g,me,invitation(card,place,a.saved));
        g.calls[me]={zone:place.zone,x:place.x,y:place.y,whale:card,n,at:g.now};
        return true;
    }
    case 'watch':{
        const w=g.whale;
        if(!w||a.n!==w.n||!w.near.every(Boolean)||w.spoke[me])return false;
        say(g,me,whaleWords(w,w.host===me));
        w.spoke[me]=true;
        return true;
    }
    case 'call':{
        if(job||g.whale||call?.whale||g.calls[me]||!canHelp(p))return false;
        let pos={zone:p.zone,x:p.x,y:p.y}, message=a.fish?['Want to fish here with me?','一起在这儿钓鱼吗？']:p.activity==='gather'?['I’m gathering supplies. Want to join me?','来这里一起采集吗？']:['Come see this!','来我这里看看！'];
        if(a.id!=null){
            const s=Number.isInteger(a.id)&&g.sites[a.id], spot=roamPlaces[a.id];
            if(!s||s.done!=null||spot.zone!==p.zone||dist(p,spot)>105)return false;
            const [name,what,ask]=wonders[s.kind];
            message=[what+' '+spot.en+'. '+ask,spot.name+' · '+name];
            pos={id:s.id,zone:spot.zone,x:spot.x,y:spot.y};
        }
        g.calls[me]={...pos,n:say(g,me,message),at:g.now,fish:!!a.fish};
        return true;
    }
    case 'answer':{
        if(!call||call.n!==a.n||typeof a.yes!=='boolean')return false;
        if(!a.yes){g.calls[you]=null;return say(g,me,['Maybe later. I’m exploring!','我还想自己逛逛，等一会儿吧。']);}
        if(!canHelp(p)||p.zone!==call.zone||job)return false;
        g.calls=[null,null];
        if(call.whale){
            g.whale={...call.whale,n:call.n,at:g.now,host:you,near:whaleVisitors(call.whale.id,poses),spoke:[false,false]};
        }else if(call.id!=null){
            g.sites[call.id].seen=3;
            g.job={id:call.id,host:you,stage:0,runner:null,since:null,progress:0,taken:[false,false]};
        }
        return say(g,me,['On my way!','我这就来！']);
    }
    case 'stop':
        if(g.whale){
            if(a.n!==g.whale.n)return false;
            delete g.whale;
            return say(g,me,['Let’s keep exploring!','走吧，再去别处看看！']);
        }
        if(!g.calls[me]&&!job)return false;
        if((g.calls[me]?.whale||a.n!=null)&&a.n!==g.calls[me]?.n)return false;
        g.calls[me]=null;g.job=null;
        return say(g,me,['Let’s try again later.','等会儿再试吧。']);
    }
    return false;
}
// This is a hint, never an assignment. Someone who is already in place
// stays there. The caller breaks a tie when both choose the same circle.
export function suggestCircle(job,seat){
    if(job.stage||!job.circles)return 0;
    const mine=job.circles[seat],other=job.circles[1-seat];
    if(mine&&(!other||other!==mine||seat===job.host))return mine;
    if(other)return 3-other;
    return seat===job.host?1:2;
}
function together(g,poses){
    const j=g.job;
    if(!j)return;
    const s=g.sites[j.id], place=roamPlaces[j.id];
    const near=(i,spot)=>canHelp(poses[i])&&poses[i].zone===place.zone&&dist(poses[i],spot)<=58;
    const route=g.reunion?.route?.id===j.id?g.reunion.route:null;
    const target=giftMovement(route?.way);
    const pair=target?target==='center':['sprout','firefly'].includes(s.kind);
    const escort=target?!pair:['duck','star'].includes(s.kind);
    if(!j.stage){
        // Seats, not the visually offset avatars, own these positions. All
        // pairs of pads are farther apart than two interaction radii.
        j.circles=[0,1].map(i=>near(i,place.a)?1:near(i,place.b)?2:0);
        j.taken=[1,2].map(n=>j.circles.includes(n));
        if(!j.taken.every(Boolean)){j.since=null;j.progress=0;return;}
        j.runner=j.circles.indexOf(target==='a'?2:1);
        if(pair||escort){j.stage=1;j.since=null;j.progress=0;delete j.circles;}
    }
    if(j.stage){
        j.taken=poses.map((_,i)=>!!near(i,pair?place:target==='a'?place.a:place.b));
        if(!j.taken.every(Boolean)){j.since=null;j.progress=0;return;}
    }
    j.since??=g.now;
    j.progress=Math.min(1,(g.now-j.since)/3000);
    if(j.progress<1)return;
    s.done=g.now;
    const n=say(g,-1,[wonders[s.kind][4],place.name]);
    const memory={n,id:j.id,kind:s.kind,host:j.host,runner:j.runner};
    if(route?.gift)Object.assign(memory,{gift:route.gift,way:route.way});
    g.memories.push(memory);
    if(g.reunion?.route?.id===j.id)g.reunion.finish={...memory,time:g.now};
    g.job=null;
}
export function stepRoam(game,seat,action,poses,now){
    const g={...game,now,notes:[...game.notes],calls:[...game.calls],sites:game.sites.map(s=>({...s})),job:game.job&&{...game.job},memories:[...game.memories]};
    if(game.reunion){
        const r=game.reunion;
        g.reunion={...r,met:[...r.met],opened:[...r.opened],answers:[...r.answers]};
    }
    if(g.plan&&!g.plan.yes&&g.plan.day<=dayOf(now))g.plan=null;
    for(const i of [0,1]){
        const p=poses[i],c=g.calls[i];
        if(c&&now-c.at>180000){g.calls[i]=null;say(g,-1,['路标已淡去','可以重新邀请']);}
        if(!canHelp(p))continue;
        const note=g.notes[1-i];
        if(note&&p.zone===note.zone&&dist(p,note)<=105){
            say(g,1-i,[note.text,'✉ 路边的悄悄话 · 已拆开']);
            g.notes[1-i]=null;
        }
        for(const s of g.sites){
            const spot=roamPlaces[s.id];
            if(p.zone===spot.zone&&dist(p,spot)<=105)s.seen|=1<<i;
        }
    }
    // The whale only appears when both visitors are actually at the spot.
    // Recompute before handling speech, including after a stale/reconnected tab.
    if(g.whale){
        const w=g.whale;
        if(now-w.at>180000){
            delete g.whale;
            say(g,-1,w.firefly?['The flowers closed.','花朵合上了，可以再邀请朋友来。']:
                [w.starwake?'The starlight faded.':w.lantern||w.brook?'叶舟又启程了':'云鲸又启程了',w.starwake?'星光淡去了，可以再邀请朋友来。':'可以重新邀请']);
        }else{
            g.whale={...w,spoke:[...w.spoke],near:whaleVisitors(w.id,poses)};
        }
    }
    noteVisits(g,poses);
    if(action&&!play(g,seat,action,poses))return null;
    together(g,poses);
    return g;
}
export function roamView(g,me){
    const sites=g.sites.map(s=>{
        const phase=s.done!=null?'done':g.job?.id===s.id?'live':s.seen&(1<<me)?'found':'hidden';
        const route=g.reunion?.route;
        const mark=route?.gift&&s.id===route.id?{gift:route.gift,way:route.way,cross:route.cross}:null;
        return {...mark,id:s.id,phase,kind:phase==='hidden'?null:s.kind,move:s.done==null?0:Math.max(0,Math.min(1,(g.now-s.done)/5000))};
    });
    const notes=g.notes.map(n=>n&&{zone:n.zone,x:n.x,y:n.y});
    // A withdrawn letter can be replaced in the same spot. Bind the
    // question, hint and withdrawal to one offering, not just a location.
    const noteIds=g.notes.map(n=>n?.n||0);
    const reunion=visitView(g.reunion,me);
    if(reunion&&reunion.met[me]&&!reunion.route){
        const home=roamPlaces[reunion.id];
        reunion.paths=g.sites.filter(s=>roamPlaces[s.id].zone===home.zone&&!s.seen&&s.id!==reunion.id&&!g.reunion.seals.some(note=>note?.id===s.id))
            .sort((a,b)=>dist(home,roamPlaces[a.id])-dist(home,roamPlaces[b.id])).slice(0,4).map(s=>s.id);
    }
    return {sites,notes,...(notes.some(Boolean)?{noteIds}:{}),...(g.whale?{whale:g.whale}:{}),plan:planView(g.plan,me),reunion,job:g.job,calls:g.calls,memories:g.memories,messages:g.messages};
}
