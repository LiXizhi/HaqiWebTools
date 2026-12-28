// A walk belongs to a pair. Local story saves and inventories never enter this state.
import {cleanLetter,dayOf,nextVisit,visitView,planView,noteVisits,promiseAction} from './roam_promise_core.js';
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
export function whaleCard(last){
    const {id,seed,sky,bond,style,fish}=last||{};
    if(!Number.isInteger(id)||!roamPlaces[id]||!Number.isInteger(seed)||seed<0||seed>0xffffffff||
        !['flood','gust','glow'].includes(sky)||![1,2,3].includes(bond))return null;
    if(style!==undefined&&!(bond===1?['lost','rest']:['calm','wild']).includes(style))return null;
    if(fish!==undefined&&(typeof fish!=='boolean'||fish&&bond===1))return null;
    return {id,seed,sky,bond,...(style?{style}:{}),...(fish?{fish:true}:{})};
}
export function whaleWords(w,host){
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
        if(!g.notes[me])return false;
        g.notes[me]=null;return true;
    case 'note':
    case 'text': {
        const en=cleanLetter(a.text);
        if(!en)return false;
        if(a.type==='text')return say(g,me,[en]);
        if(g.notes[me]||!canHelp(p)||other.zone===p.zone&&dist(p,other)<155)return false;
        g.notes[me]={zone:p.zone,x:p.x,y:p.y,text:en};
        return true;
    }
    case 'say':return Object.hasOwn(lines,a.key)&&say(g,me,lines[a.key]);
    case 'recall':{
        const m=g.memories.find(m=>m.n===a.n);
        return m&&say(g,me,[wonders[m.kind][5],roamPlaces[m.id].name+' · '+wonders[m.kind][4]]);
    }
    case 'whale':{
        const card=whaleCard(a.card);
        if(!card||Object.keys(a.card).some(k=>!['id','seed','sky','bond','style','fish'].includes(k))||job||g.whale||g.calls.some(Boolean)||!canHelp(p))return false;
        const place=roamPlaces[card.id];
        if(place.zone!==p.zone)return false;
        const n=say(g,me,['Want to see a sky whale '+place.en+'?','一起去'+place.name+'看云鲸吗？']);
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
        j.taken=[place.a,place.b].map(p=>!!(near(0,p)||near(1,p)));
        if(j.taken.every(Boolean)&&((near(0,place.a)&&near(1,place.b))||(near(1,place.a)&&near(0,place.b)))){
            j.runner=near(0,target==='a'?place.b:place.a)?0:1;
            if(pair||escort){j.stage=1;j.since=null;j.progress=0;}
        }else{j.since=null;j.progress=0;return;}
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
            say(g,-1,['云鲸又启程了','可以重新邀请']);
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
    const reunion=visitView(g.reunion,me);
    if(reunion&&reunion.met[me]&&!reunion.route){
        const home=roamPlaces[reunion.id];
        reunion.paths=g.sites.filter(s=>roamPlaces[s.id].zone===home.zone&&!s.seen&&s.id!==reunion.id&&!g.reunion.seals.some(note=>note?.id===s.id))
            .sort((a,b)=>dist(home,roamPlaces[a.id])-dist(home,roamPlaces[b.id])).slice(0,4).map(s=>s.id);
    }
    return {sites,notes,...(g.whale?{whale:g.whale}:{}),plan:planView(g.plan,me),reunion,job:g.job,calls:g.calls,memories:g.memories,messages:g.messages};
}
