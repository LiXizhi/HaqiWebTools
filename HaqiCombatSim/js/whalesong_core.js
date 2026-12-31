// A visitor and a landmark lend their voice to one night of migration.
// The duet is attached to a real location, independent of the stamp album.
import {createRng,hashSeed} from './rng_core.js';
import {roamPlaces as places} from './roam_places_core.js';

const kinds=['hare','fox','turtle','bird'];
const notes=['flood','gust','glow'];
const resolved=['safe','duet','chorus','miss'];
const validSpot=i=>Number.isInteger(i)&&i>=0&&i<places.length;
const validVoice=s=>s&&typeof s==='object'&&!Array.isArray(s)&&
    kinds.includes(s.kind)&&[0,1,2].includes(s.variant)&&notes.includes(s.sky)&&
    validSpot(s.to)&&validSpot(s.from)&&s.from!==s.to&&places[s.from].zone===places[s.to].zone&&
    Number.isInteger(s.day)&&s.day>=0&&s.day<=4000000&&typeof s.native==='boolean';
const keys=['kind','variant','sky','to','from','day','native','phase','guest','color'];
function valid(s){
    return validVoice(s)&&kinds.includes(s.guest)&&[0,1,2].includes(s.color)&&
        Object.keys(s).length===keys.length&&keys.every(k=>Object.hasOwn(s,k));
}
export function validWhaleSong(wake,records){
    const {last,song,echo}=wake;
    if(Object.hasOwn(wake,'song')&&(!valid(song)||song.from!==last.id||song.day!==last.day||
        song.native&&!records?.[song.from]||!['ready','held','risk',...resolved].includes(song.phase)))return false;
    return !Object.hasOwn(wake,'echo')||!!(song||wake.brook)&&valid(echo)&&resolved.includes(echo.phase)&&
        echo.day<last.day&&echo.phase!=='miss';
}
export function homeSong(save,r,recent,visit){
    const records=save.wildlife.weather?.records||{},record=records[r.id];
    const {kind,variant}=visit(save,r.id,r.day);
    // Send the note away from yesterday's orbit. The local species decides
    // which of the remaining places has the strongest reply.
    const rng=createRng(hashSeed([r.seed,r.id,kind,r.day,'sing'].join('/')));
    const candidates=places.map((p,id)=>({p,id})).filter(({p,id})=>p.zone===places[r.id].zone&&
        ![r.origin,r.via,r.id].includes(id));
    const previous=save.wildlife.wake;
    const recentCalls=[previous?.song?.to,previous?.echo?.to];
    const rank=({p,id})=>{
        const site=save.wildlife.sites[id],past=recent.indexOf(id);
        const affinity={hare:!site,fox:records[id]?.type==='glow',bird:p.y<places[r.id].y,turtle:p.y>places[r.id].y};
        return (past<0?0:1+past/2)+(site?.care==='food'?2:0)+(records[id]?0:1)-
            (affinity[kind]?1:0)+(recentCalls.includes(id)?12:0);
    };
    const picks=candidates.map(e=>({id:e.id,cost:rank(e)+rng.float()*5}));
    const {id:to}=picks.sort((a,b)=>a.cost-b.cost)[0];
    const other=visit(save,to,r.day);
    return {kind,variant,from:r.id,to,day:r.day,sky:record?.type||r.sky,native:!!record,
        guest:other.kind,color:other.variant,phase:'ready'};
}
export function songForNextDay(lastWake){
    const s=lastWake?.song;
    return s&&['safe','duet','chorus'].includes(s.phase)?s:null;
}
// Keep the previous chorus audible even if a new whale is settled before
// visiting the animal. After a missed day it lasts until the next migration.
export function songAt(wake,id,day){
    const s=wake?.last?.day===day?wake.echo:songForNextDay(wake);
    if(!s||s.day>=day)return null;
    return (s.phase!=='duet'&&s.from===id||s.phase!=='safe'&&s.to===id)?s:null;
}
export function changeSong(save,home,day,key,both=false){
    const wake=save.wildlife?.wake,s=wake?.song;
    if(!s||wake.last.seed!==home.seed||s.day!==day||home.day!==day||s.from!==home.id)return false;
    const phase=s.phase;
    const next=key==='hush'&&phase==='ready'?'safe':
        key==='snap'&&phase==='ready'&&both?'held':
        key==='pair'&&phase==='held'?'duet':
        key==='risk'&&phase==='held'?'risk':
        key==='snap'&&phase==='risk'?(both?'chorus':'miss'):null;
    if(!next)return false;
    const spot=places[next==='safe'?s.from:s.to];
    if(save.zone!==spot.zone||!(Math.hypot(save.position.x-spot.x,save.position.y-spot.y)<=86))return false;
    s.phase=next;
    save.revision++;
    return true;
}

// The animal's pace and the landmark's rhythm shape a shared shutter window.
// No automatic loss while reading, switching apps or using reduced motion.
export function songFrame(s,ms,reduced=false){
    const risk=s.phase==='risk';
    const cycle={hare:3650,fox:4400,turtle:5300,bird:3250}[s.kind]+(s.sky==='flood'?550:0);
    const t=reduced?.5:(ms%cycle)/cycle;
    const center=(t-.5)*2;
    const slow=s.sky==='flood'?.045:0;
    const reach=(risk?.15:.33)+slow;
    const hit=Math.abs(center)<=reach;
    const x=160+108*Math.sin(center*Math.PI*.5);
    const y=116-({hare:46,fox:15,turtle:5,bird:33}[s.kind])*Math.cos(center*Math.PI*.5);
    const offset=s.sky==='gust'?Math.sin(center*Math.PI)*17:0;
    return {x:x+offset,y,other:320-x,hit,center,risk};
}
