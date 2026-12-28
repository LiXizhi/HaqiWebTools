// Distance, a short pause and a tailwind are separate observations. One beat
// normally advances one stone. A gust carries a traveller two stones on beat 1.
import {createRng} from './rng_core.js';
import {waiting} from './echo_wait_core.js';

const routes=[1,2,3].flatMap(distance=>[
    ...[0,1,2].map(delay=>({distance,delay,boost:0})),
    ...(distance>1?[{distance,delay:0,boost:1}]:[])
]);
export const beats=r=>r.distance+r.delay-r.boost;
export const starBeatMs=300;
export const starCount=pace=>beats(pace[0])+beats(pace[1]);
export const lastCatch=(pace,starter)=>(starCount(pace)-1)%2^starter;
// Draw the parity BEFORE the route. Otherwise knowing a single lane gives
// a statistical edge because the 11 possible routes split unevenly.
// Independent parities make even a one-beat or five-beat clue ambiguous.
const pools=[0,1].map(n=>routes.filter(r=>beats(r)%2===n));
export function approachPair(seed){
    const rng=createRng(seed^0x68ac37d);
    const draw=()=>({...rng.pick(pools[rng.int(0,1)])});
    return [draw(),draw()];
}

// Only the deferred side and its consequence are kept. Visiting another
// pair never changes that promise. A return can be played on old saves too.
export function signsFor(seed,last,signal){
    const rng=createRng(seed^0x37d6ae1);
    return [0,1].map(i=>last&&i===1-last.first&&last.wait!=null?
        1-last.wait:rng.int(0,1)^signal);
}
export const waitScene=(s,i)=>waiting[s.cross.key]?.[i]?.[s.cross.outlook?.[i]];
export const waitWord=(key,i,n,ask=false)=>'later'+key+i+n+(ask?'Ask':'Tell');
const report=(s,i)=>waitWord(s.cross.key,i,s.cross.outlook[i]);
const describe=r=>r.boost?'pPush'+r.distance:'pRun'+r.distance+r.delay;
const move=r=>r.boost?'pWind':r.delay?'pRest'+r.delay:'pGoNow';
export function paceLines(s,i,heard){
    const other=1-i;
    if(heard==='xWait')return ['pStay','xThink'];
    const relay=s.cross.starter!=null;
    if(relay&&heard==='zFirst')return [s.cross.starter?'zRight':'zLeft','zAsk'];
    if(!s.hints[i])return ['pFar','pMove','zAsk'].includes(heard)||heard?.startsWith('zBeat')?
        ['xWait','zFirst']:null;
    const own=s.cross.pace[i],peer=s.cross.pace[other];
    const tell=describe(own);
    const count='zBeat'+beats(own);
    if(relay){
        if(heard==='zAsk')return [count,tell];
        if(heard==='zLeft'||heard==='zRight')return ['zAsk',count];
        if(heard?.startsWith('zBeat'))return s.reports?.every(Boolean)?
            ['zSum'+starCount(s.cross.pace),'zWho']:[count,'zFirst'];
        if(heard?.startsWith('zSum'))return ['zWho','zFirst'];
    }
    if(heard==='pFar')return ['pSteps'+own.distance,tell];
    if(heard==='pSteps'+peer.distance)return ['pMove',tell];
    if(heard==='pMove')return [move(own),tell];
    if(heard===move(peer)||heard===describe(peer))return [tell,relay?'zAsk':'xThink'];
    return relay?['zAsk','pFar']:['pFar',tell];
}

// A risk supports helping this side now. A chance supports helping the other side first.
export function paceReason(s,i){
    return s.scanned?.[i]&&s.cross.outlook[i]===Number(s.votes[i]!==i)?report(s,i):null;
}
export function outlookLines(s,i,heard,proposal){
    if(!s.cross.outlook)return null;
    const scanned=s.scanned[i],mine=report(s,i);
    if(heard==='xWait')return ['pStay','pSee'];
    if(['pRisk','pSee','pOther'].includes(heard))return [scanned?mine:'xWait','pOther'];
    if(heard===report(s,1-i))return [s.votes.every(v=>v==null)?'wFirst':'pChange',proposal||(scanned?mine:'pOther')];
    if(s.votes.every(v=>v==null)&&s.scanned.some(Boolean))return ['pRisk',scanned?mine:'pSee'];
    return null;
}
export function returnLines(s,i,heard){
    const j=1-s.first;
    if(!waitScene(s,j))return null;
    const request=waitWord(s.cross.key,j,s.cross.outlook[j],true);
    if(!i)return [heard===request||s.readyPair[1]?'pDo':'pBack','pHelp'];
    return [s.readyPair[0]?'pDo':request,'wRemember'];
}
