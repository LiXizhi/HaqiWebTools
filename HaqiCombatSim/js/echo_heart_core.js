// On a shared screen, don't expose the speaker's old answer until the
// speaker chooses to open it. Indices in heart.picks and seen are *readers*.
import {createRng,hashSeed} from './rng_core.js';
import {waitWord} from './echo_pace_core.js';

const flip=(v,i,n)=>v.map((x,j)=>i===j?n:x);
const active=s=>s.stage==='return'&&s.heart;
const mind=(s,i)=>s.cross.why?.[1-i];
const returning=s=>s.stage==='return'&&!s.readyPair?.some(Boolean);
const available=(s,i)=>!!mind(s,i)&&!s.seen?.[i]&&!s.heartKnown?.[i];
export const heartTouches=['crossHeart','crossMind-0','crossMind-1','crossHeartEdit','crossTell','crossHeartBack'];

export function heartEntry(s,i){
    return returning(s)&&!active(s)&&available(s,i)?['crossHeart']:[];
}

// Drawing from another proposal would let the public plan give away the
// answer. A risk explains wanting one's own rescue first. A chance explains
// letting one's own side wait. Only suggest a forecast that could have fit.
const proposal=(key,pick,kind)=>'x'+key[0].toUpperCase()+key.slice(1)+pick+kind;
function original(s,i){
    const {pick,kind}=mind(s,i);
    return kind==='A'||kind==='B'?proposal(s.cross.key,pick,kind):
        waitWord(s.cross.key,1-i,Number(kind==='chance'));
}
function deal(s,i,seed){
    if(!available(s,i))return [];
    const {key,first,arrives,from,wait}=s.cross,{pick}=mind(s,i);
    const owner=1-i,sign=Number(pick!==owner);
    const options=['A','B'].map(kind=>proposal(key,pick,kind));
    if(first===owner||sign===wait)options.push(waitWord(key,owner,sign));
    const answer=original(s,i);
    // Even a reload shouldn't allow intersecting multiple pairs of clues.
    // Shuffle their positions separately, once per meeting.
    const pairSeed=hashSeed([key,first,arrives,...from,wait,owner,pick].join('/'));
    const alternative=createRng(pairSeed).pick(options.filter(id=>id!==answer));
    const pair=[answer,alternative].sort();
    return createRng(seed^pairSeed).shuffle(pair);
}
export function heartOptions(s,i){
    return active(s)?s.heart.cards[i]:[];
}
export function heartResult(s,i){
    if(!active(s)||!s.seen[i])return null;
    const guess=heartOptions(s,i)[s.heart.picks[i]];
    if(!guess)return null;
    const answer=original(s,i);
    return {guess,answer,matched:guess===answer};
}

export function heartActions(s,i){
    if(!active(s))return null;
    const guess=heartOptions(s,i).length&&!s.seen[i];
    const tell=s.heart.picks[1-i]!=null&&!s.seen[1-i];
    const options=s.heart.picks[i]==null?['crossMind-0','crossMind-1']:['crossHeartEdit'];
    return [...(guess?options:[]),...(tell?['crossTell']:[]),'crossHeartBack'];
}
export function heartStep(s,i,id,{seed=1}={}){
    if(!heartTouches.includes(id))return null;
    const change=fields=>({...s,seat:i,sent:null,speaker:null,...fields});
    if(id==='crossHeart'){
        if(!heartEntry(s,i).length)return s;
        const cards=[0,1].map(j=>deal(s,j,seed));
        return change({heart:{cards,picks:[null,null]}});
    }
    if(!heartActions(s,i)?.includes(id))return s;
    if(id==='crossHeartBack')return change({heart:null});
    if(id==='crossTell')return change({seen:flip(s.seen,1-i,true)});
    const pick=id==='crossHeartEdit'?null:Number(id.at(-1));
    return change({heart:{...s.heart,picks:flip(s.heart.picks,i,pick)}});
}

export function heartSpeech(s,i,id){
    // Outside this game, "Remember why?" already offers the other seat
    // their actual old line. Avoid turning that public answer into a quiz.
    if(!active(s)&&id==='zRemember'&&mind(s,i))
        return {heartKnown:flip(s.heartKnown||[false,false],i,true)};
    return {};
}
export function heartLines(s,i){
    if(!active(s))return null;
    const heard=s.speaker===1-i?s.sent:null;
    const reading=heartResult(s,i),writing=heartResult(s,1-i);
    if(heard==='jStill'&&writing)return ['jYes','jMaybe'];
    if(heard==='jYes'||heard==='jMaybe')return ['jAgain','xNext'];
    if(heard==='jAgain')return ['kMeet','maybeNext'];
    if(heard==='jWhy')return ['jRecall','jHunch'];
    if(heard==='jGuess')return ['jTry','xWait'];
    if(heard==='jClose'&&!writing)return ['jWhy','jShow'];
    if(reading&&(!writing||heard===reading.answer||heard==='jGlad'||heard==='jMeant'))
        return [reading.matched?'jKnew':'jNow','jStill'];
    if(writing)return [writing.answer,writing.matched?'jGlad':'jMeant'];
    if(s.heart.picks[i]!=null)return ['jClose',s.heart.picks[1-i]!=null?'jWhy':'jHunch'];
    if(s.heart.picks[1-i]!=null)return ['jWhy','jShow'];
    return heartOptions(s,i).length?['jGuess','jTry']:['jTry','xWait'];
}
