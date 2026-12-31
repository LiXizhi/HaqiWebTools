// Detours are discovered on foot. Only the last successful trip at each
// landmark and permanent mileage live in the save. Offers and stakes do not.
import {currents,dayOfArrival,deliver,relayName,relayWords} from './weather_relay_core.js';
import {createRng,hashSeed} from './rng_core.js';
import {habitats,fieldSkills,wildVisit} from './wildlife_core.js';

export const fronts={
    flood:{sky:'骤雨',sign:'溪水漫过石阶',land:'水车桥',move:'踏石过溪',find:'漂来的水滴',deep:'逆流的水珠',secret:'倒悬瀑布',
        ending:['水轮转了一圈，冲出一串会唱歌的水滴。','The water wheel sang when the first drop fell.'],
        wonder:['一滴水带着整条小溪倒流了。','A single drop made the stream run uphill.'],
        echo:['上次修好的水轮，把瀑布送回了天空。','My water wheel sent a waterfall into the sky.']},
    gust:{sky:'金风',sign:'羽毛正往天上飘',land:'山巅风车',move:'借风滑翔',find:'乘风羽',deep:'流星尾羽',secret:'云上小岛',
        ending:['我用一根羽毛，叫醒了风车。','One tiny feather woke up the windmill.'],
        wonder:['追着一颗流星，接住了它的尾羽。','I caught a feather from a shooting star!'],
        echo:['风车吹散了云，露出一座小岛。','The windmill blew the clouds off an island.']},
    glow:{sky:'暮雾',sign:'树下亮起一串光',land:'蘑菇萤灯',move:'循光探林',find:'荧光石',deep:'月光萤石',secret:'林间银河',
        ending:['一块小石头点亮了一整片蘑菇。','One little stone lit up a field of mushrooms.'],
        wonder:['我跟着萤火虫，捡到一小块月亮。','I followed the fireflies and found a bit of moon.'],
        echo:['上次点亮的灯，引来了整条银河。','My little lamp called down the Milky Way.']},
};
const types=Object.keys(fronts);
export const ranks=[
    [0,'寻路人','留意路上的天气'],
    [5,'绳结学徒','每一段多一次失手机会'],
    [14,'观风者','路上能换一条岔路'],
    [30,'引路人','三种险境都有帮手'],
    [72,'守望者','修地标时多建一级'],
];
export const recordsOf=save=>save.wildlife?.weather?.records||{};
export function trailRank(save){
    const miles=save.wildlife?.weather?.miles||0;
    const level=ranks.findLastIndex(([cost])=>miles>=cost);
    const completed=Object.values(recordsOf(save)).filter(r=>r.stage===3).length;
    return {level,title:ranks[level][1],miles,completed,next:ranks[level+1]};
}
export const stake=(trip,depth)=> (depth===1?2:5)+(trip.rare?2:0)+(trip.relay?.star?2:0);
// A complete field guide lets the local animal scout a second route. Its
// shortcut trades potential mileage for a faster repair, never saved miles.
export function guidedRoute(save,trip){
    if(!trip.light&&!trip.river&&!trip.song&&fieldSkills(save).colors!==12)return null;
    const bonus=trip.stage+(trailRank(save).level===4?2:1)<3;
    return {bonus,gain:stake(trip,2)-(bonus?1:0)};
}
export function trailName(r){
    if(r.relay)return relayName(r);
    const f=fronts[r.type];
    return r.rare?f.secret:r.depth===2?f.deep:f.find;
}
export function trailWords(r){
    if(r.relay)return relayWords(r);
    const f=fronts[r.type];
    return r.rare?f.echo:r.depth===2?f.wonder:f.ending;
}
export function nextTrip(save,id,day,index,remodel){
    const p=habitats[id],old=recordsOf(save)[id];
    if(!p||p.zone!==save.zone||p.required>fieldSkills(save).total||old?.day>=day)return null;
    const arrival=dayOfArrival(currents(save),id,day);
    const relay=arrival?{...arrival,star:false}:null;
    // A travelling object has its own destination sky. Changing the initial
    // plan or reopening the page must not reroll its valley.
    const seed=hashSeed((relay?['valley',save.seed,id,relay.day,relay.from,relay.mode,relay.hops]:
        ['front',save.seed,day,p.zone,id,index]).join('/'));
    const sky=createRng(hashSeed(['skies',save.seed,day,p.zone].join('/'))).shuffle([...types]);
    // Each restored landmark retains its identity. Yesterday's lead animal
    // brings a companion from the real site if the player left a gift there.
    const type=old?.stage===3&&types.includes(remodel)?remodel:old?.type||(relay?types[seed%3]:sky[index%3]);
    const visit=wildVisit(save,id,day);
    const local=save.wildlife?.sites[id];
    const guest=visit.light||visit.river||visit.song||(local&&local.day<day?visit:old||visit);
    return {type,day,id,index,seed,kind:guest.kind,variant:guest.variant,stage:old?.stage||0,rare:!!old,relay,
        ...(visit.light?{light:visit.light}:{}),...(visit.river?{river:visit.river}:{}),...(visit.song?{song:visit.song}:{}),...(old&&old.type!==type?{remodel:type}:{})};
}
export function forkInRoad(save,day,origin,index,skip=-1){
    const rank=fieldSkills(save),records=recordsOf(save),from=save.position;
    const streams=currents(save);
    const possible=habitats.filter(p=>p.zone===save.zone&&rank.total>=p.required&&p.id!==origin&&p.id!==skip&&
        !(records[p.id]?.day>=day)).map(p=>{
        const d=Math.hypot(p.x-from.x,p.y-from.y);
        const repeat=records[p.id];
        // Keep a round trip within reach. Prefer the first homecoming of
        // the day, then alternate between old landmarks and unexplored paths.
        const prefer=index%2===0?!!repeat:!repeat;
        const relay=dayOfArrival(streams,p.id,day);
        const pull=relay?(index%3===2?-1350:2300+Math.min(4,relay.hops)*350):0;
        const {song,river,light}=wildVisit(save,p.id,day);
        return {id:p.id,cost:d-(light?3100:river||song?2400:0)+(d<120?250:0)-(prefer?740:0)-pull};
    }).sort((a,b)=>a.cost-b.cost);
    if(!possible.length)return null;
    const rng=createRng(hashSeed([save.seed,day,index,origin,skip].join('/')));
    const nearby=possible.filter(p=>p.cost<possible[0].cost+340).slice(0,3);
    return nextTrip(save,rng.pick(nearby).id,day,index);
}
export function finishTrip(save,trip,depth,day,guided=false,star=false){
    if(!trip||trip.day!==day||![1,2].includes(depth)||!Number.isInteger(trip.index)||trip.index<0)return false;
    const live=nextTrip(save,trip.id,day,trip.index,trip.remodel);
    const p=habitats[trip.id];
    if(!live||live.seed!==trip.seed||live.stage!==trip.stage||live.type!==trip.type||
        Math.hypot(save.position.x-p.x,save.position.y-p.y)>86)return false;
    if(typeof star!=='boolean'||(star&&!live.relay))return false;
    if(live.relay)live.relay.star=star;
    const route=guided&&depth===2&&guidedRoute(save,live);
    if(guided&&!route)return false;
    const before=trailRank(save),gain=route?route.gain:stake(live,depth);
    const book=save.wildlife??={sites:{},album:{},buddy:''};
    const state=book.weather??={miles:0,records:{}};
    const {type,rare,kind,variant,seed}=live;
    const stage=Math.min(3,live.stage+1+(before.level>=4?1:0)+(route?.bonus?1:0));
    const record={day,type,rare,kind,variant,seed,stage,depth};
    if(live.relay)record.relay=live.relay;
    const sent=deliver(save,live,record,guided);
    state.records[live.id]=record;
    state.miles=Math.min(1000000,before.miles+gain);
    save.revision++;
    return {...sent,record,gain,upgraded:trailRank(save).level>before.level};
}
