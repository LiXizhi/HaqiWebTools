// A star brought home on the first glide can wake a different place on the island.
// Only earned on landing. A flight over a place never spends a stored trail.
import {roamPlaces as places} from './roam_places_core.js';
import {releaseLamp} from './firefly_core.js';
import {hashSeed,createRng} from './rng_core.js';

const skies=['rain','moon'],kinds=['hare','bird','turtle','fox'],tints=['gust','glow','flood'];
const zone=id=>Number.isInteger(id)&&places[id]?.zone;
const date=n=>Number.isInteger(n)&&n>=0&&n<=4000000;
const keys=(v,fields)=>v&&typeof v==='object'&&!Array.isArray(v)&&
    Object.keys(v).length===fields.length&&fields.every(f=>Object.hasOwn(v,f));
const neighborhood=id=>places.flatMap((p,i)=>p.zone===zone(id)&&i!==id?[i]:[]);
const same=(a,b)=>a.sky===b.sky&&zone(a.id)===zone(b.id);
const fresh=v=>v&&skies.includes(v.flight);
function signal(book,v,lit,care=null){
    const origin=v.id,sky=v.flight;
    const seed=hashSeed([origin,sky,v.lead,v.day,v.kind,care||v.sail,'wake'].join('/'));
    const rng=createRng(seed);
    // Past care and actual repairs affect the landing and the animal that carries it.
    const sites=book.sites||{},record=book.weather?.records||{};
    const options=rng.shuffle(neighborhood(origin)).filter(i=>i!==v.lead);
    let id=options.find(i=>sites[i]&&record[i])??options.find(i=>sites[i]||record[i])??options[0];
    if(care){
        const distance=i=>Math.hypot(places[i].x-places[origin].x,places[i].y-places[origin].y);
        options.sort((a,b)=>distance(a)-distance(b));
        id=care==='nest'?options[0]:options.at(-1);
    }
    return {id,day:v.day,origin,sky,lit,seed,echo:!!care,
        kind:sites[id]?.kind||v.kind,tint:record[id]?.type||v.sky};
}
function history(book){
    if(book.starwake)return book.starwake;
    // The last first-leg landing from an older save is eligible exactly once.
    const v=book.lantern;
    const lit=book.mooring?.flight&&book.mooring.moves[0]?.startsWith('g');
    return {waiting:fresh(v)?[signal(book,v,!!lit)]:[]};
}
export function sowStar(book,v,lit){
    if(!fresh(v))return;
    const state=history(book),next=signal(book,v,lit);
    state.waiting=[...state.waiting.filter(r=>r.echo||!same(r,next)),next];
    book.starwake=state;
}
export function canSendStar(s){
    return !!s?.view&&!s.spent&&!s.waiting.some(w=>w.echo&&same(w,s.view));
}
export function starGift(book,id,day){
    const s=book?.starwake,v=s?.view;
    return v&&day>v.day&&v.lead===id&&canSendStar(s)?v:null;
}
export function sendStar(book,id,day,care){
    const v=starGift(book,id,day);
    if(!v)return false;
    const state=book.starwake;
    // The next encounter is a single offshoot. It cannot clone itself or
    // overwrite a fresh star the player brought back in the meantime.
    const next=signal(book,{...v,day,id,lead:v.id,flight:v.sky,sky:v.tint},v.rare,care);
    state.waiting.push(next);
    state.spent=true;
    return next;
}
const index=n=>(n+8)%8;
function layout(s){
    const rng=createRng(s.seed);
    const sign=s.kind==='bird'||s.kind==='fox'?-1:1;
    const [goldSite,blueSite,goldLead,blueLead]=rng.shuffle(neighborhood(s.id).filter(i=>i!==s.origin));
    const rain=s.sky==='rain',long=rain?s.tint==='gust':s.tint==='flood';
    const stride=long?3:2;
    const jumps=[sign*(rain?1:5-stride),sign*(rain?stride:-stride)];
    // On a cross-current the opposite stone has a light of its own. The
    // bridge can bank it in one move, but a double needs the other one first.
    // Reflect the whole crossing, including its reef, when the animal turns.
    if(rng.int(0,2)===0){
        const reach=index(jumps[0]+jumps[1]);
        const wide=rain&&long;
        const side=wide?rng.pick([2,6]):0;
        const other=wide?index(side*sign):reach;
        const [gold,blue]=rng.shuffle([4,other]);
        const reef=wide?index(sign*(side===2?7:5)):rng.pick([1,2,3,5,6,7].filter(i=>i!==other));
        return {jumps,gold,blue,reef,goldSite,blueSite,goldLead,blueLead};
    }
    // Plant both prizes along a playable route. A fallible shortcut across the
    // pool is available only when light was used before landing the first star.
    let path=[];
    function visit(at){
        if(path.length===4)return true;
        for(const d of rng.shuffle([...jumps])){
            const p=index(at+d);
            if(p===0||path.includes(p))continue;
            path.push(p);
            if(visit(p))return true;
            path.pop();
        }
        return false;
    }
    visit(0);
    const [gold,blue]=rng.shuffle(path);
    const reef=rng.pick([1,2,3,4,5,6,7].filter(i=>!path.includes(i)));
    return {jumps,gold,blue,reef,goldSite,blueSite,goldLead,blueLead};
}
export function wakeBoard(s,moves){
    if(!Array.isArray(moves)||moves.length>4)return null;
    const b=layout(s);
    const used=[0,b.reef],gems=[];
    let here=0,beam=s.lit;
    for(const p of moves){
        if(!Number.isInteger(p)||p<0||p>7||used.includes(p)||gems.length===2)return null;
        if(beam&&index(p-here)===4)beam=false;
        else if(!b.jumps.some(d=>index(here+d)===p))return null;
        here=p;
        used.push(p);
        if(p===b.gold||p===b.blue)gems.push(p);
    }
    const open=moves.length===4||gems.length===2?[]:
        [...b.jumps,...(beam?[4]:[])].map(d=>index(here+d)).filter(i=>!used.includes(i));
    const atPrize=gems.includes(here);
    const status=gems.length===2?'rare':atPrize?'safe':open.length?'play':'lost';
    const first=gems[0]===b.gold;
    return {...b,here,beam,open,gems,status,site:first?b.goldSite:b.blueSite,lead:first?b.goldLead:b.blueLead};
}
export function starPath(save,day){
    const book=save.wildlife;
    if(!book)return null;
    const state=history(book);
    const active=[state.active,state.paused].find(a=>a&&zone(a.source.id)===save.zone);
    const source=active?.source||state.waiting.find(w=>w.day<day&&zone(w.id)===save.zone);
    if(!source||source.day>=day||zone(source.id)!==save.zone)return null;
    const moves=active?.moves||[];
    const pair=!!(state.view&&state.view.sky!==source.sky&&zone(state.view.id)===save.zone);
    return {...source,moves,pair,board:wakeBoard(source,moves)};
}
export function stepStar(save,day,expected,action){
    const live=starPath(save,day);
    if(!live||!expected||live.seed!==expected.seed||live.id!==expected.id||live.moves.length!==expected.moves.length||
        live.moves.some((p,i)=>p!==expected.moves[i]))return false;
    const p=places[live.id];
    if(!(Math.hypot(save.position.x-p.x,save.position.y-p.y)<=86))return false;
    const state=history(save.wildlife);
    const resumes=[state.active,state.paused].filter(Boolean);
    const away=resumes.find(a=>zone(a.source.id)!==save.zone);
    const source=resumes.find(a=>zone(a.source.id)===save.zone)?.source||
        state.waiting.find(w=>w.seed===live.seed&&w.id===live.id);
    const bank=action==='settle';
    if(bank?live.board.status!=='safe':!live.board.open.includes(action))return false;
    const moves=bank?live.moves:[...live.moves,action],b=wakeBoard(source,moves);
    state.waiting=state.waiting.filter(w=>w!==source);
    delete state.paused;
    const result=bank?'safe':b.status==='safe'?'play':b.status;
    if(result==='play'){
        state.active={source,moves};
        if(away)state.paused=away;
    }
    else{
        delete state.active;
        if(away)state.active=away;
        if(result!=='lost'){
            const {sky,kind,tint,id}=source,rare=result==='rare';
            const view={id:b.site,origin:id,lead:b.lead,sky,kind,tint,day,rare,pair:rare&&live.pair};
            releaseLamp(save.wildlife,view,b,source);
            state.view=view;
            state.spent=source.echo;
        }
    }
    save.wildlife.starwake=state;
    save.revision++;
    return {result,board:b};
}
function validSource(v){
    return keys(v,['id','day','origin','sky','lit','seed','echo','kind','tint'])&&date(v.day)&&
        zone(v.id)&&zone(v.id)===zone(v.origin)&&v.origin!==v.id&&skies.includes(v.sky)&&
        typeof v.lit==='boolean'&&typeof v.echo==='boolean'&&Number.isInteger(v.seed)&&v.seed>=0&&v.seed<=4294967295&&
        kinds.includes(v.kind)&&tints.includes(v.tint);
}
export function validStarwake(s){
    const active=s&&Object.hasOwn(s,'active'),view=s&&Object.hasOwn(s,'view');
    const paused=s&&Object.hasOwn(s,'paused');
    if(!keys(s,['waiting',...(active?['active']:[]),...(paused?['paused']:[]),...(view?['view','spent']:[])])||
        !Array.isArray(s.waiting)||s.waiting.length>8||!s.waiting.every(validSource)||
        s.waiting.some((w,i)=>s.waiting.slice(i+1).some(q=>same(q,w)&&q.echo===w.echo)))return false;
    for(const a of [...(active?[s.active]:[]),...(paused?[s.paused]:[])]){
        if(!keys(a,['source','moves'])||!validSource(a.source)||!a.moves?.length||
            !['play','safe'].includes(wakeBoard(a.source,a.moves)?.status))return false;
    }
    if(paused&&(!active||zone(s.paused.source.id)===zone(s.active.source.id)))return false;
    if(!view)return true;
    const v=s.view;
    return keys(v,['id','origin','lead','sky','kind','tint','day','rare','pair'])&&date(v.day)&&
        zone(v.id)&&zone(v.origin)===zone(v.id)&&zone(v.lead)===zone(v.id)&&new Set([v.id,v.origin,v.lead]).size===3&&
        skies.includes(v.sky)&&kinds.includes(v.kind)&&tints.includes(v.tint)&&
        typeof s.spent==='boolean'&&typeof v.rare==='boolean'&&typeof v.pair==='boolean'&&(!v.pair||v.rare);
}

