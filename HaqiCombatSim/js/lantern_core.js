// A shore is a promise from a particular crossing, not a new currency.
// One boat can wait for a late return. A second, more recent one can
// still be offered from the current whale home after the first is spent.
import {validBrook,landing} from './brook_core.js';
import {sowStar} from './starwake_core.js';
import {diveState} from './lantern_dive_core.js';
import {sails} from './ray_core.js';
import {skies,returningRay,rememberRays,flightState,validFlight,validHomes} from './starflight_core.js';
import {roamPlaces as places} from './roam_places_core.js';
import {hashSeed,createRng} from './rng_core.js';

const safe=b=>b?.reward==='water'||b?.reward==='seed';
const validDay=n=>Number.isInteger(n)&&n>=0&&n<=4000000;
const fields=(o,names)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===names.length&&
    names.every(k=>Object.hasOwn(o,k));
const waiting=boat=>({boat,pass:1,day:boat.day,moves:[]});
const same=(a,b)=>a.seed===b.seed&&a.day===b.day;
const status=s=>s.flight?flightState(seedFor(s),s.flight,s.moves):diveState(seedFor(s),s.moves);
const seedFor=s=>hashSeed([s.boat.seed,s.boat.day,s.boat.reward,s.pass,'light'].join('/'));
function nextBoat(book){
    const s=book.mooring,b=book.wake?.brook;
    if(s){
        const state=status(s);
        if(!state.outcome)return s;
        if(s.pass===1&&state.outcome==='safe')return {...s,pass:2,moves:[]};
        if(safe(b)&&b.day>s.boat.day)return waiting(b);
        return null;
    }
    const old=safe(b)?b:book.wake?.eddy;
    return safe(old)?waiting(old):null;
}
// Called before replacing wake. Never replace a diver already under water.
export function harborDeparture(book,brook){
    const pending=nextBoat(book);
    if(pending){
        // Completing the old crossing and moving today's whale on the
        // same walk must not let a queued boat pay out a second time.
        const prior=book.mooring;
        book.mooring=!pending.moves.length&&prior?.moves.length&&status(prior).outcome?
            {...pending,day:Math.max(pending.day,prior.day)}:pending;
    }
    else if(safe(brook))book.mooring=waiting(brook);
}
function route(s){
    const b=s.boat,origin=landing(b),source=b.reward;
    const ids=places.map((p,i)=>p.zone===places[origin].zone&&i!==origin?i:null).filter(i=>i!=null);
    const list=createRng(b.seed).shuffle(ids);
    // A shelter can call the boat back. A second trip goes somewhere else.
    const near=b.care==='nest'&&b.trace!==origin?b.trace:list[0];
    const far=list.find(i=>i!==near&&i!==b.c&&i!==b.from);
    const id=s.pass===1?near:far;
    const deep=b.c===id?list.find(i=>i!==id):b.c;
    const shores=list.filter(i=>i!==id&&i!==deep);
    // The other bank of the original leaf puzzle may become a destination.
    const other=b[b.bank==='a'?'b':'a'];
    const first=shores.includes(other)?other:shores[0];
    const second=shores.find(i=>i!==first);
    const coves=b.care==='food'?[second,first]:[first,second];
    return {seed:seedFor(s),id,origin,deep,source,sky:b.sky,kind:b.kind,variant:b.variant,coves};
}
export function sounding(save,day){
    const book=save.wildlife;
    if(!book?.wake)return null;
    const s=nextBoat(book);
    if(!s||s.day>day||s.day===day&&!s.moves.length||places[s.boat.from].zone!==save.zone)return null;
    // A later mooring is queued, never a second reward on the same day.
    if(book.mooring?.moves.length&&book.mooring.day>=day&&status(book.mooring).outcome)return null;
    const trip={...s,...route(s)};
    const friend=s.flight||returningRay(book,trip,day);
    if(friend)trip.friend=friend;
    if(s.flight){
        const pending=status(s);
        trip.star=pending.star;
        trip.id=pending.star.id;
        trip.lit=pending.lit;
    }
    return trip;
}
function scene(s,state,day){
    const {id,origin,source,kind,variant,sky,deep,coves}=route(s);
    if(state.outcome==='flight'){
        const {star}=state,m=s.flight;
        return {id:star.id,origin:id,day,kind,variant,sky,sail:m.sail,source:m.source,depth:m.depth,
            flight:star.name,lead:star.lead};
    }
    const ray=state.outcome==='ray',depth=state.outcome==='safe'||ray&&state.reason==='shallow'?1:2;
    const base={id,origin,source,kind,variant,sky,depth,day,lead:depth===1?origin:deep};
    // A new home is a real island location. Its light goes back to the
    // dive site for a deep rescue and the original mooring for a shoal.
    return ray?{...base,id:coves[depth-1],sail:state.sail,lead:depth===1?origin:id}:base;
}
export function takeSounding(save,day,expected,key){
    const s=sounding(save,day);
    if(!s||s.seed!==expected.seed||s.id!==expected.id||s.moves.length!==expected.moves.length||
        !s.moves.every((m,i)=>m===expected.moves[i]))return false;
    const {x,y}=places[s.id];
    if(!(Math.hypot(save.position.x-x,save.position.y-y)<=86))return false;
    const moves=[...s.moves,key],next={boat:s.boat,pass:s.pass,day,moves};
    if(s.flight||s.friend&&typeof key==='string'&&/^[sg]\d/.test(key)){
        if(!s.friend||!expected.friend||s.friend.trail!==expected.friend.trail||
            Object.keys(s.friend).some(k=>s.friend[k]!==expected.friend[k]))return false;
        next.flight=s.friend;
    }
    const state=status(next);
    if(!state)return false;
    const book=save.wildlife;
    book.mooring=next;
    const reward=state.outcome;
    if(reward&&reward!=='miss'){
        // Rescue older rays before their last echo rolls out of the journal.
        const view=scene(next,state,day);
        if(reward==='flight')sowStar(book,view,moves[0].startsWith('g'));
        rememberRays(book,view);
        // Keep today's promised stop even on a third consecutive discovery.
        // Replacing scenery never revokes an invitation already due today.
        if(book.lanternEcho?.depart?.day===day-1)book.lanternRipple=book.lanternEcho;
        else delete book.lanternRipple;
        if(book.lantern&&book.lantern.day<day)book.lanternEcho=book.lantern;
        book.lantern=view;
    }
    save.revision++;
    return {outcome:reward,reason:state.reason};
}
// The pin keeps only the invitation and its appearance. It cannot send a
// second traveling light, renew a crossing, or overwrite a newer promise.
export function placeKept(book,scene){
    return !!scene&&book?.keepsake?.day===scene.day&&book.keepsake.id===scene.id;
}
export function keepScene(save,shown,previousDay){
    const book=save.wildlife,v=book?.lantern;
    if(!v||!shown||places[v.id].zone!==save.zone||shown.day!==v.day||shown.id!==v.id||
        placeKept(book,v)||book.keepsake?.day!==previousDay)return false;
    rememberRays(book,v);
    book.keepsake={...v};
    delete book.keepsake.depart;
    save.revision++;
    return {changed:true};
}
// The scene keeps its real coordinates for a return with a friend. Only
// its glow travels, after someone actually visits and cares for the animal.
export function glowAt(v,day){
    const sent=v.depart;
    if(!sent||day<=sent.day)return v.lead;
    const p=places[v.lead];
    const distance=q=>Math.hypot(q.x-p.x,q.y-p.y);
    const trail=places.map((q,id)=>({id,q})).filter(({id,q})=>
        q.zone===p.zone&&id!==v.lead&&id!==v.id).sort((a,b)=>distance(a.q)-distance(b.q));
    const step=(day-sent.day-1)%trail.length;
    return trail[sent.care==='nest'?step:trail.length-1-step].id;
}
export function travelingLight(book,day){
    return book?.lantern?.day===day?book.lanternEcho:book?.lantern;
}
export function sendLight(book,id,day,care){
    const v=travelingLight(book,day);
    if(v&&v.day<day&&v.lead===id&&(!v.depart||v.depart.day===day))v.depart={day,care};
}
export function lanternAt(book,id,day){
    const v=travelingLight(book,day);
    if(!v||v.day>=day)return null;
    if(glowAt(v,day)===id)return v;
    const prior=book.lantern.day===day?book.lanternRipple:book.lanternEcho;
    return prior?.depart?.day===day-1&&glowAt(prior,day)===id?prior:null;
}
function validScene(v){
    const sent=v?.depart;
    if(sent&&(!fields(sent,['day','care'])||!validDay(sent.day)||sent.day<=v.day||
        !['nest','food'].includes(sent.care)))return false;
    const ray=sails.includes(v?.sail);
    const flight=ray&&skies.includes(v?.flight);
    return fields(v,['id','origin','source','kind','variant','sky','depth','day','lead',...(sent?['depart']:[]),...(ray?['sail']:[]),...(flight?['flight']:[])])&&
        validDay(v.day)&&[1,2].includes(v.depth)&&['water','seed'].includes(v.source)&&
        ['hare','bird','fox','turtle'].includes(v.kind)&&[0,1,2].includes(v.variant)&&
        ['flood','gust','glow'].includes(v.sky)&&[v.id,v.origin,v.lead].every(i=>
            Number.isInteger(i)&&places[i]&&places[i].zone===places[v.id]?.zone)&&
        v.id!==v.origin&&v.id!==v.lead&&((flight?v.flight==='rain':v.depth===1)?v.lead===v.origin:v.lead!==v.origin);
}
export function validMooring(book){
    const {mooring:s,lantern:l,lanternEcho:e,lanternRipple:r,wake,keepsake:k}=book;
    if(!wake||!fields(s,['boat','pass','day','moves',...(s?.flight?['flight']:[])])||!validBrook(s.boat)||!safe(s.boat)||
        ![1,2].includes(s.pass)||!validDay(s.day)||s.boat.day>wake.last.day||
        (s.boat.day===wake.last.day&&(!wake.brook||!same(s.boat,wake.brook)))||
        !Array.isArray(s.moves)||s.day<s.boat.day||
        (s.day===s.boat.day&&(s.moves.length||s.pass===2)))return false;
    if(Object.hasOwn(book,'rayHomes')&&!validHomes(book.rayHomes))return false;
    if(s.flight&&!validFlight(s.flight,route(s).id))return false;
    const state=status(s);
    if(!state||Object.hasOwn(book,'lantern')&&!validScene(l)||
        Object.hasOwn(book,'lanternEcho')&&(!validScene(e)||!l||e.day>=l.day)||
        Object.hasOwn(book,'lanternRipple')&&(!validScene(r)||!e||r.day>=e.day||r.depart?.day!==l.day-1))return false;
    if(Object.hasOwn(book,'keepsake')&&(!l||!validScene(k)||k.depart||k.day>l.day||
        k.day===l.day&&(k.sail!==l.sail||Object.keys(k).some(key=>k[key]!==l[key]))))return false;
    if(state.outcome&&state.outcome!=='miss'){
        const target=scene(s,state,s.day);
        return !!l&&l.sail===target.sail&&l.flight===target.flight&&Object.keys(target).every(k=>l[k]===target[k]);
    }
    return s.pass!==2||!!l&&l.depth===1&&l.id===route({...s,pass:1}).id;
}
