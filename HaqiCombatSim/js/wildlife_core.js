// Solo field observations. World anchors shared with the island paths, no social state.
import {lanternAt,sendLight} from './lantern_core.js';
import {starGift,sendStar} from './starwake_core.js';
import {flowerAt,gatherDew} from './firefly_core.js';
import {riverAt} from './brook_core.js';
import {songAt} from './whalesong_core.js';
import {createRng,hashSeed} from './rng_core.js';
import {roamPlaces} from './roam_places_core.js';

export const wildDay=ms=>Math.floor((ms+28800000)/86400000);
export const wildlife={
    hare:{name:'云耳兔',pose:'迎风一跃',shelter:'窝里多了一只小兔，耳朵正勾着你的草绳。',feast:'果核排成了两行，另一串脚印是谁的？',
        note:['它用耳朵接住了一片云。','It caught a cloud with its ears!'],tip:'它起跳前会在草丛里压低耳朵。'},
    fox:{name:'灯尾狐',pose:'尾灯亮起',shelter:'窝顶挂着两盏小灯。第二盏动了一下！',feast:'有谁帮它把果子剥好了皮？',
        note:['它的尾巴把小路点亮了。','Its tail lit up the trail.'],tip:'它会在跑到最远处时点亮尾巴。'},
    turtle:{name:'苔背龟',pose:'龟背开花',shelter:'有片小龟壳在门口晒太阳。还没你的手心大。',feast:'果汁流进了龟壳的小水洼，谁来喝了？',
        note:['背上的小森林也会旅行。','A whole forest fits on its back.'],tip:'它慢慢走，伸懒腰时才会开出小花。'},
    bird:{name:'星羽雀',pose:'展翅悬停',shelter:'两枚蛋壳倒扣在草窝里，里面传来一声啾。',feast:'两种脚印围成一个圈，它和谁分了晚饭？',
        note:['一颗小星星展开了翅膀。','A little star spread its wings.'],tip:'它飞得快，展开翅膀时会停一下。'},
};
export const trailGifts={
    hare:'云耳兔会把同伴引到正中间。',
    fox:'灯尾狐会照亮还新鲜的脚印。',
    turtle:'苔背龟能让招牌动作多停一会儿。',
    bird:'星羽雀会提示去哪里等它停下。',
};
export const coats=['原野','蜜金','星夜'];
const species=Object.keys(wildlife);
export const photoKey=r=>r.kind+'-'+r.variant;
export const wildName=r=>coats[r.variant]+' · '+wildlife[r.kind].name;
const hidden=[
    ['林西空地',760,1460,80,90],['北坡树影',1690,1115,80,90],
    ['东南草甸',2320,2270,100,-50],['海湾北坡',1340,2450,100,-50],
].map(([name,x,y,dx,dy])=>({name,x,y,zone:'camp',a:{x:x-dx,y:y-dy},b:{x:x+dx,y:y+dy}}));
export const habitats=[...roamPlaces,...hidden].map((p,id)=>({...p,id,
    required:id<18?0:id<20?4:7,
    theme:[7,10,13,14,21].includes(id)?'coast':[2,5,12,16,19].includes(id)?'dusk':
        [3,4,11,15,20].includes(id)?'ridge':'grove'}));

export function fieldSkills(save){
    const {album={},sites={}}=save.wildlife||{};
    const total=Object.keys(sites).length,colors=Object.keys(album).length;
    const best=Object.values(album).filter(p=>p.pose===2).length;
    return {total,colors,best,helper:save.wildlife?.buddy?.split('-')[0],friend:total>=2,wide:best>=2,guide:colors>=4};
}
// Each sign points to one of two nearby points on the actual map.
const clues=[
    ['圆石','紫花','石缝里卡着一点绒毛。','几片紫色花瓣还在打转。'],
    ['蘑菇','青叶','红伞底下传来窸窣声。','一片叶子卷起了边。'],
    ['紫花','蘑菇','花粉在风里画了个圈。','谁把小红伞咬了个缺口？'],
    ['青叶','圆石','露珠从叶脉上滑了下来。','石头背阴的一面留着湿脚印。'],
];
export function wildVisit(save,id,day){
    const p=habitats[id],old=save.wildlife?.sites[id];
    const today=old&&old.day>=day;
    const previous=old&&!today?old:null;
    const rng=createRng(hashSeed(['grove',save.seed,day,id].join('/')));
    const base=species[(id+Math.abs(hashSeed(String(save.seed))))%species.length];
    const kind=today?old.kind:previous?
        previous.care==='nest'?old.kind:rng.pick(species.filter(k=>k!==old.kind)):
        id<4?base:rng.pick(species);
    const variant=today?old.variant:previous?
        previous.care==='nest'?(old.variant+2)%3:1:
        id>=18?(id%2===0?1:2):id<2?0:id===2?1:id===3?2:rng.pick([0,0,0,1,2]);
    const pair=rng.pick(clues),index=rng.int(0,1),swap=rng.int(0,1);
    const detail=previous?(previous.care==='nest'?wildlife[old.kind].shelter:wildlife[old.kind].feast):'';
    const other=today?old.other:previous&&photoKey(previous);
    const company=other?{kind:other.split('-')[0],variant:Number(other.at(-1))}:null;
    const record=save.wildlife?.weather?.records?.[id],landmark=record?.type;
    const echo=record?.relay?.fromType;
    const light=lanternAt(save.wildlife,id,day);
    const gift=starGift(save.wildlife,id,day);
    const flower=flowerAt(save.wildlife,id,day);
    const song=songAt(save.wildlife?.wake,id,day),river=riverAt(save.wildlife?.wake,id,day);
    return {id,day,kind,variant,company,landmark,echo,...(flower?{flower,full:save.wildlife.firefly.dew.includes(save.zone)}:{}),...(gift?{gift}:{}),...(light?{light}:{}),...(song?{song}:{}),...(river?{river}:{}),theme:p.theme,place:p.name,previous,today:today?old:null,detail,
        clue:pair[2+index],spots:[p.a,p.b].map((pos,i)=>({...pos,name:pair[i^swap],right:(i^swap)===index})),
        lane:flower?.bloom==='fan'||light?.depth===1||river?.gift==='seed'||fieldSkills(save).helper==='hare'||landmark==='gust'||echo==='gust'||song?.sky==='gust'||song?.kind==='hare'?1:rng.int(0,2),flip:rng.int(0,1)};
}

// The animal pauses at one focus position each circuit. The shutter scores the
// last frame the player actually saw, including any reduced-motion setting.
export const lanes=[68,160,252];
export function sighting(visit,elapsed,reduced=false){
    const {kind,lane,flip}=visit;
    const period={bird:3950,fox:4600,hare:5100,turtle:6150}[kind];
    const extra=visit.flower?.bloom==='bell'||visit.light?.depth===2||visit.river?.gift==='water'||visit.song?.sky==='flood'||visit.song?.kind==='turtle'||visit.slow||visit.landmark==='flood'||visit.echo==='flood'?1400:0;
    const at=elapsed%(period+extra);
    const t=reduced ? .65 : (at-Math.min(extra,Math.max(0,at-period*.65)))/period;
    const x=lanes[lane],other=lane===0?252:lane===2?68:lanes[flip?0:2];
    const pose=t<.16?0:t>=.53&&t<.78?2:1;
    const progress=Math.max(0,Math.min(1,t<.53?(t-.16)/.37:(1-t)/.22));
    const ease=(1-Math.cos(progress*Math.PI))/2;
    return {x:other+(x-other)*ease,pose};
}
export function focusPose(frame,lens,wide){
    return Math.abs(frame.x-lanes[lens])<=(wide?62:38)?frame.pose:0;
}

export function recordWildlife(save,visit,pose,care,day){
    if(!habitats[visit.id]||visit.day!==day||save.zone!==habitats[visit.id].zone||
        !Number.isInteger(pose)||pose<0||pose>2||!['food','nest'].includes(care))return false;
    if(habitats[visit.id].required>fieldSkills(save).total)return false;
    const current=wildVisit(save,visit.id,day);
    if(current.kind!==visit.kind||current.variant!==visit.variant)return false;
    const {id,kind,variant}=visit;
    const group=current.company?{other:photoKey(current.company)}:{};
    const book=save.wildlife??={album:{},sites:{},buddy:''};
    const key=photoKey(visit),old=book.album[key],last=book.sites[id];
    if(last?.day>day)return false;
    if(last?.day===day&&last.pose>=pose&&last.care===care)return {changed:false};
    book.sites[id]={day,kind,variant,pose:Math.max(pose,last?.day===day?last.pose:0),care,...group};
    if(current.light)sendLight(book,id,day,care);
    const sprout=sendStar(book,id,day,care);
    const dew=gatherDew(book,id,day);
    const better=!old||pose>old.pose||(pose===old.pose&&group.other&&!old.other);
    if(better)book.album[key]={day,id,pose,...group};
    save.revision++;
    return {changed:true,fresh:!old,improved:!!old&&better,...(sprout?{sprout}:{}),...(dew?{dew}:{})};
}

export function chooseWildBuddy(save,key){
    if(!fieldSkills(save).friend||!save.wildlife||key&&!Object.hasOwn(save.wildlife.album,key)||key===save.wildlife.buddy)return false;
    save.wildlife.buddy=key;
    save.revision++;
    return true;
}
