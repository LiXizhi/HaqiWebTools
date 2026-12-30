// A single, travelling habitat. There is deliberately no list of sightings
// to fill. The next journey starts where the player last let the whale rest.
import {harborDeparture} from './lantern_core.js';
import {currentBank,riverAt} from './brook_core.js';
import {homeSong,songForNextDay} from './whalesong_core.js';
import {wildVisit} from './wildlife_core.js';
import {createRng,hashSeed} from './rng_core.js';
import {roamPlaces as places} from './roam_places_core.js';

const skyTypes=['flood','gust','glow'];
const traits=['nest','food','star','deep','beacon'];
const between=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi;
export const whalePlace=id=>places[id].name;
export const whaleHome=save=>save.wildlife?.wake?.last;
const memory=save=>save.wildlife?.weather?.records||{};
const inZone=(save,id)=>places[id]?.zone===save.zone;

export function validWhale(r){
    if(!r||typeof r!=='object'||Array.isArray(r))return false;
    const fields=['id','origin','via','seed','day','bond','sky','style','trait','streak'];
    if(Object.hasOwn(r,'fish'))fields.push('fish');
    if(Object.keys(r).length!==fields.length||!fields.every(k=>Object.hasOwn(r,k)))return false;
    if(!['id','origin','via'].every(k=>between(r[k],0,places.length-1)&&places[r[k]].zone===places[r.id]?.zone))return false;
    const {origin,id,via,bond,style}=r;
    return between(r.day,0,4000000)&&between(r.seed,0,0xffffffff)&&between(r.streak,1,999)&&
        skyTypes.includes(r.sky)&&traits.includes(r.trait)&&(!Object.hasOwn(r,'fish')||typeof r.fish==='boolean')&&
        (bond===1?id===origin&&via===id&&!r.fish&&['lost','rest'].includes(style):
            (bond===2?origin!==id&&via===id:bond===3&&new Set([id,origin,via]).size===3)&&['wild','calm'].includes(style));
}

// Keep only the most recent stay at each site on this island, oldest first.
// A legacy home is still useful on the first trip after an upgrade.
export function validWhaleRecent(wake){
    if(!Object.hasOwn(wake,'recent'))return true;
    const {last,recent}=wake;
    if(!Array.isArray(recent)||!recent.length||recent.length>Math.min(places.length,last.streak))return false;
    return recent.at(-1)===last.id&&new Set(recent).size===recent.length&&
        Array.from(recent).every(id=>between(id,0,places.length-1)&&places[id].zone===places[last.id].zone);
}
function recentHomes(save){
    const wake=save.wildlife?.wake;
    return wake&&inZone(save,wake.last.id)?wake.recent??[wake.last.id]:[];
}

export function whaleTrail(save,day){
    const last=whaleHome(save);
    const pending=save.wildlife?.ferry;
    if(last?.day>=day||pending?.day>=day&&!currentBank(save,day))return null;
    const records=memory(save),sites=save.wildlife?.sites||{};
    const old=last&&inZone(save,last.id)?last:null;
    const eligible=Object.keys(records).map(Number).filter(id=>inZone(save,id)&&records[id].day<=day);
    if(!old&&!eligible.length)return null;
    // Let the very first landmark breathe before introducing another lead.
    if(!old&&!eligible.some(id=>records[id].day<day)&&Object.keys(sites).length<2)return null;
    const rng=createRng(hashSeed(['migration',save.seed,save.zone,day].join('/')));
    const id=currentBank(save,day)?.from??old?.id??rng.shuffle(eligible).sort((a,b)=>records[b].day-records[a].day)[0];
    const landmark=records[id],care=sites[id]?.care;
    const trait=care||(landmark?.relay?.star?'star':landmark?.depth===2?'deep':'beacon');
    const sky=landmark?.type||old.sky;
    const seed=hashSeed(['pod',day,save.seed,id,sky,trait,landmark?.seed,old?.seed,old?.style].join('/'));
    const start={id,via:id,origin:id,sky,trait,seed,day,style:'rest',bond:1,streak:Math.min(999,(old?.streak||0)+1)};
    return {start,old,land:landmark?.type};
}
export function wakeBenefit(r){
    if(!r)return '';
    if(r.style==='lost')return '它记得你掉队了，明天会回头多等一次。';
    if(r.bond===1)return '让它睡够，明天它能帮你挡一次风。';
    if(r.style==='wild')return '带着星雨安家，明天它会提前照出飞鱼的去处。';
    return '留下顺风，明天每道云环多留半秒。';
}
export function wakeEcho(s){
    const old=s.old;
    const note={nest:'你搭的草窝还暖着，能挡一次风。',food:'上次留下的水果引来了会带路的飞鱼。',deep:'上次深入带回的晶石能劈开一道逆流。',star:'你带过谷的星光能挡一次风。',beacon:s.land?'旧地标正照着它回来的路。':'它还认得上次歇脚的地方。'}[s.start.trait];
    if(!old)return note;
    return ({lost:'上次你们走散了，这次它多等你一次。',rest:'上次它睡饱了，能多挡一次风。',calm:'上次留下的顺风让每道环慢了半秒。',wild:'上次带来的星雨照出了飞鱼的去处。'}[old.style])+note;
}
const distance=(i,j)=>Math.hypot(places[i].x-places[j].x,places[i].y-places[j].y);
// A fish goes looking for food, then carries it away from the feeding grounds.
// The first leg keeps a few old haunts in play so a lone new place isn't
// always spent in transit. On the last leg the fish seeks a new home first.
function fishDestination(save,here,hidden){
    const homes=recentHomes(save);
    const newSites=hidden.filter(i=>!homes.includes(i));
    const old=whaleHome(save);
    const transit=here.bond===1&&old?.bond===3;
    const breadth=here.bond===1?Math.ceil(hidden.length/2):Math.ceil(hidden.length/3);
    const pool=newSites.length&&(!transit||newSites.length>=breadth)?newSites:
        hidden.slice().sort((a,b)=>homes.indexOf(a)-homes.indexOf(b)).slice(0,breadth);
    const fed=i=>save.wildlife?.sites[i]?.care==='food';
    // A halfway stop isn't a home. Keep yesterday's stop out of the first
    // fork and use the trail shuffle to break ties among older destinations.
    const route=here.bond===1&&pool.length>1?hidden.filter(i=>i!==old?.via&&pool.includes(i)):pool;
    return route.find(i=>fed(i)!==fed(here.id))??route[0];
}
export function whaleWays(save,trail,here){
    if(here.bond>=3)return [];
    const {start,old}=trail;
    const rng=createRng(hashSeed([start.seed,here.id,here.bond,here.fish,'fork'].join('/')));
    const candidates=places.map((_,i)=>i).filter(i=>inZone(save,i)&&i!==here.id&&i!==here.origin);
    const song=save.wildlife?.wake?.song;
    const duet=old&&here.bond===1&&['duet','chorus'].includes(song?.phase)&&candidates.includes(song.to)
        ?song.to:null;
    const options=rng.shuffle(candidates.filter(i=>i!==duet));
    // If already following a fish on a return flight, pick the final golden destination before blue
    // routes can claim every new place, especially on the smaller island.
    const reserved=duet??(old&&here.bond===2&&here.fish?fishDestination(save,here,options):null);
    const list=options.filter(i=>i!==reserved);
    const calm=list.slice().sort((a,b)=>distance(a,here.id)-distance(b,here.id)).slice(0,3);
    const water=old&&here.bond===1&&list.find(i=>riverAt(save.wildlife.wake,i,start.day)?.gift==='water');
    const bloom=old&&here.bond===1&&list.find(i=>riverAt(save.wildlife.wake,i,start.day)?.gift==='seed');
    const near=Number.isInteger(water)?water:rng.pick(calm.filter(i=>i!==bloom));
    // Reserve yesterday's song for the first golden ring. Both blue routes
    // remain available even on the smaller island.
    const away=list.filter(i=>i!==near);
    const far=Number.isInteger(bloom)?bloom:away.find(i=>memory(save)[i]&&distance(i,here.id)>550)??away[0];
    const hidden=away.filter(i=>i!==far);
    const fish=reserved??fishDestination(save,here,hidden);
    return [near,far].map((id,n)=>{
        const style=n?'wild':'calm',record=memory(save)[id];
        const count=(n?4-Number(start.trait==='deep'):3)+Number(here.bond===2);
        const interval=(n?1500:2200)+(old?.style==='calm'?500:0);
        const shield=Number(!n)+Number(['nest','star'].includes(start.trait))+Number(old?.bond===1);
        const preview=duet!==null||start.trait==='food'||old?.style==='wild';
        const fork=rng.int(1,count-2);
        let prior=1;
        const gates=Array.from({length:count},(_,i)=>{
            const lane=rng.pick([0,1,2].filter(z=>z!==prior));
            prior=lane;
            return {lane,fish:i===fork?rng.pick([0,1,2].filter(z=>z!==lane)):null,at:750+(i+1)*interval};
        });
        return {style,id,sky:record?.type||rng.pick(skyTypes),fish,preview,interval,shield:Math.min(count-1,shield),gates};
    });
}

export function startFlight(way){
    return {way,startWay:way,step:0,ms:0,lane:1,aim:1,armed:false,lift:0,misses:0,fish:false,done:false,feedback:''};
}
export function steer(s,lane){
    if(s.done||!between(lane,0,2)||s.aim===lane&&s.armed)return s;
    return {...s,aim:lane,armed:true,lift:s.ms+180};
}
// Game time pauses with the view. Only advance through time actually shown.
export function fly(s,dt){
    if(s.done||!Number.isFinite(dt)||dt<=0)return s;
    const next={...s,ms:s.ms+dt*(s.fish?1.2:1)};
    const {shield}=s.way;
    let gates=s.way.gates;
    while(!next.done&&next.ms>=gates[next.step].at){
        const g=gates[next.step++];
        const lane=next.armed&&next.lift<=g.at?next.aim:-1;
        next.armed=false;
        if(lane===g.fish){
            next.fish=true;
            next.feedback='飞鱼转向了！去'+places[s.way.fish].name;
        }else if(lane===g.lane)next.feedback='穿过云环';
        else{
            // Windbreaks absorb turbulence en route. The final surfacing
            // is a landing, which needs a deliberate change of altitude.
            next.misses=next.step===gates.length?shield+1:next.misses+1;
            next.feedback=next.misses>shield?'云鲸没跟上':'挡住了一阵风';
        }
        next.done=next.misses>shield||next.step===gates.length;
        if(!next.done&&next.step===gates.length-1){
            const final=gates[next.step];
            const level=next.lift<=g.at?next.aim:next.lane;
            if(final.lane===level){
                gates=gates.slice();
                gates[next.step]={...final,lane:(level+1+gates[0].lane%2)%3};
                next.way={...s.way,gates};
            }
        }
    }
    if(next.ms>=next.lift)next.lane=next.aim;
    return next;
}
export function afterFlight(save,trail,here,flight){
    if(!flight.done)return null;
    if(flight.misses>flight.way.shield)return {...trail.start,style:'lost'};
    const id=flight.fish?flight.way.fish:flight.way.id;
    const sky=memory(save)[id]?.type||(flight.fish?'glow':flight.way.sky);
    const seed=hashSeed([here.seed,id,flight.way.style,flight.fish].join('/'));
    return {...here,id,via:here.bond===1?id:here.via,sky,seed,bond:here.bond+1,style:flight.way.style,fish:!!(here.fish||flight.fish)};
}
export function settleWhale(save,r,day,brook=null){
    if(!validWhale(r)||r.day!==day||!inZone(save,r.id)||whaleHome(save)?.day>=day)return false;
    const p=places[r.id];
    if(!(Math.hypot(save.position.x-p.x,save.position.y-p.y)<=86))return false;
    const book=save.wildlife;
    if(!book||book.ferry?.day>=day&&(!brook||book.ferry.seed!==brook.seed))return false;
    const recent=recentHomes(save).filter(i=>i!==r.id);
    recent.push(r.id);
    const echo=songForNextDay(book.wake),eddy=book.wake?.brook;
    const story=brook?{brook}:{song:homeSong(save,r,recent,wildVisit)};
    harborDeparture(book,brook);
    book.wake={last:{...r},recent,...story,...(echo?{echo}:{}),
        ...(eddy&&eddy.reward!=='miss'?{eddy}:{})};
    delete book.ferry;
    save.revision++;
    return true;
}
