// Returning rays borrow a reflection, never the actual keepsake. A flight is
// replayed from the same small snapshot even if the player changes their pin.
import {createRng,hashSeed} from './rng_core.js';
import {roamPlaces as places} from './roam_places_core.js';
import {sails} from './ray_core.js';

export const skies=['rain','moon','crown'];
const here=(id,zone)=>Number.isInteger(id)&&places[id]?.zone===zone;
function shelter(v){
    const {day,id,source,depth,sail}=v;
    return {day,id,source,depth,sail};
}
export function rememberRays(book,v){
    // Also migrate a previous rescue from a pre-flight journal before it rolls off.
    const bySail=new Map();
    for(const old of [...(book.rayHomes||[]),book.keepsake,book.lanternRipple,book.lanternEcho,book.lantern,v]){
        if(!old?.sail||old.flight)continue;
        if(!(bySail.get(old.sail)?.day>=old.day))bySail.set(old.sail,shelter(old));
    }
    if(bySail.size)book.rayHomes=[...bySail.values()];
}
export function validHomes(list){
    return Array.isArray(list)&&list.length>0&&list.length<=3&&new Set(list.map(t=>t?.sail)).size===list.length&&
        list.every(v=>v&&Object.keys(v).length===5&&Number.isInteger(v.day)&&v.day>=0&&v.day<=4000000&&
            Number.isInteger(v.id)&&!!places[v.id]&&sails.includes(v.sail)&&[1,2].includes(v.depth)&&['water','seed'].includes(v.source));
}
export function returningRay(book,trip,day){
    if(trip.moves.length||!places[trip.id])return null;
    const zone=places[trip.id].zone;
    const old={...book};
    rememberRays(old,null);
    const visitors=old.rayHomes?.filter(v=>v.day<day&&here(v.id,zone));
    if(!visitors?.length)return null;
    const pal=createRng(hashSeed('friend/'+trip.seed)).pick(visitors);
    const k=book.keepsake,lit=!!k&&k.day<day&&here(k.id,zone);
    const v=lit?k:pal;
    const friend={home:pal.id,sail:pal.sail,origin:trip.id,mirror:v.id,source:v.source,depth:v.depth,lit};
    // A pinned sky can return much later. Two discoveries in a row also
    // leave a trail, even when the player keeps an older invitation.
    const recent=[book.lantern,book.lanternEcho];
    if(lit&&k.flight)friend.trail=k.flight;
    else if(recent.every(s=>s?.flight&&s.day<day&&here(s.id,zone)))friend.trail=recent[0].flight;
    return friend;
}
export function validFlight(v,id){
    const zone=places[id]?.zone;
    const trail=v&&Object.hasOwn(v,'trail');
    return !!zone&&v&&typeof v==='object'&&Object.keys(v).length===(trail?8:7)&&(!trail||skies.includes(v.trail))&&
        v.origin===id&&here(v.home,zone)&&
        here(v.mirror,zone)&&sails.includes(v.sail)&&['water','seed'].includes(v.source)&&[1,2].includes(v.depth)&&
        typeof v.lit==='boolean'&&(v.lit||v.mirror===v.home);
}
function roadmap(seed,v){
    const rng=createRng(hashSeed(['flight',seed,v.home,v.sail,v.mirror,v.source,v.depth,v.lit].join('/')+(v.trail?'/'+v.trail:'')));
    const ids=places.map((_,i)=>i).filter(i=>here(i,places[v.origin].zone)&&![v.home,v.mirror,v.origin].includes(i));
    const [rain,moon,crown,other]=rng.shuffle(ids);
    const lead=[v.mirror,v.home,crown].find(i=>i!==v.origin);
    return {rain,moon,crown,other:other??crown,lead};
}
// The ray glides forward. Rise controls the launch slope. Wind after the
// bright seam changes the descent. The same curve draws and scores the shot.
export function flightPoint(board,rise,t){
    const u=board.early?Math.max(0,Math.min(1,(t-.14)/.44)):Math.max(0,(t-.34)/.66);
    const drift=u*u*(3-2*u)*board.wind;
    return {x:27+264*t,y:145+(20-1.32*rise)*t-board.lift*4*t*(1-t)-drift};
}
export function starChart(seed,v,previous=null){
    const ids=roadmap(seed,v);
    const second=!!previous;
    const rng=createRng(hashSeed([seed,v.home,v.sail,v.mirror,v.depth,v.source,previous||'shore'].join('/')+(v.trail?'/'+v.trail:'')));
    const lift={foam:62,call:55,hush:48}[v.sail];
    // The borrowed reflection changes the actual wind, not just the backdrop.
    // Shells and lilies favour gentle first arcs. Jellyfish pull down, trees lift.
    const memory={rain:-1,moon:1,crown:second?-1:1}[v.trail];
    const sign=memory||(v.depth===2?(v.source==='water'?-1:1):rng.pick([-1,1]));
    const wind=sign*rng.int(memory||v.depth===2?21:12,second?35:26);
    const early=!second&&(!!memory||v.depth===2||Math.abs(wind)>=22);
    const chart={lift:early&&wind>0?Math.min(43,lift):lift,wind,early,targets:[]};
    const add=(name,id,lead,t,rise,radius)=>{
        const {x,y}=flightPoint(chart,rise,t);
        chart.targets.push({name,id,lead,t,x,y,radius});
    };
    if(!second&&v.trail){
        // Starfall scatters the two arcs beyond the high/low tutorial pair.
        // Leave room for the far star even if the nearer one is in the way.
        const near=rng.int(8,90);
        const far=rng.pick(Array.from({length:79},(_,i)=>i+8).filter(a=>Math.abs(a-near)>=29));
        add('rain',ids.rain,v.origin,.52,near,11);
        add('moon',ids.moon,ids.lead,.94,far,11);
    }else if(!second){
        const [near,far]=rng.shuffle([rng.int(12,30),rng.int(69,86)]);
        add('rain',ids.rain,v.origin,.52,near,14);
        add('moon',ids.moon,ids.lead,.94,far,11);
    }else{
        // The star you brought along changes which side of the island lights up.
        add('crown',previous==='rain'?ids.crown:ids.other,ids[previous],.92,rng.int(18,82),10);
    }
    return chart;
}
export function catchStar(board,rise){
    return board.targets.find(q=>Math.abs(flightPoint(board,rise,q.t).y-q.y)<=q.radius)||null;
}
export function flightState(seed,v,moves){
    if(!Array.isArray(moves)||!moves.length||moves.length>2)return null;
    let star=null,lit=v.lit;
    for(const [i,m] of moves.entries()){
        if(m==='land'&&star)return {outcome:'flight',star,lit};
        if(typeof m!=='string'||!/^([sg])(0|[1-9]\d?|100)$/.test(m))return null;
        if(m[0]==='g'){
            if(!lit)return null;
            lit=false;
        }
        const chart=starChart(seed,v,star?.name);
        star=catchStar(chart,Number(m.slice(1)));
        if(!star)return i===moves.length-1?{outcome:'miss',reason:'sky'}:null;
    }
    return {outcome:moves.length===2?'flight':null,star,lit};
}
