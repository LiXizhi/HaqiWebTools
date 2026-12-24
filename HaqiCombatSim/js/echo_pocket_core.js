// A gift can include a copy of one completed moment. The indices are recipients,
// not authors. Opening a sealed note does not advance the wildlife album.
import {readAnswers} from './echo_answer_core.js';
import {createRng} from './rng_core.js';
import {advanceTrail} from './echo_gift_core.js';
import {localDay,spots} from './echo_day_core.js';
import {readMoment,readKeepsakes,talkAbout} from './echo_memory_core.js';

export const toys={
    kite:['pSky','pString'],boat:['pFold','pPoints'],lantern:['pRound','pString'],umbrella:['pAbove','pStick'],
    balloon:['pSky','pRound'],plane:['pSky','pFold'],crown:['pAbove','pPoints'],pinwheel:['pStick','pRound']
};
export const wishes=['pSmile','pBrave','pAdventure','pRemember'];
export const details={kite:'pTail',boat:'pWater',lantern:'pGlow',umbrella:'pDry',balloon:'pPop',plane:'pWings',crown:'pHead',pinwheel:'pSpin'};
const items=Object.keys(toys);
const pair=[0,1];
const validDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&localDay(new Date(d+'T12:00:00'))===d;
const itemWord=(item,found=false)=>(found?'pFound':'p')+item[0].toUpperCase()+item.slice(1);
function cleanNote(n){
    if(!validDay(n?.day)||!spots.includes(n.place)||!items.includes(n.item)||!wishes.includes(n.wish))return null;
    const moment=readMoment(n.moment);
    return {day:n.day,place:n.place,item:n.item,wish:n.wish,...(moment?{moment}:{})};
}
export function readPaper(raw){
    const bag=Array.isArray(raw?.bag)?[...new Set(raw.bag.filter(k=>items.includes(k)))]:[];
    const keepsakes=readKeepsakes(raw?.keepsakes);
    return {...readAnswers(raw),bag,notes:pair.map(i=>cleanNote(raw?.notes?.[i])),...(keepsakes.length?{keepsakes}:{})};
}
export function mailbox(paper,today){
    return paper.notes.map(n=>n?{day:n.day,place:n.place,due:n.day<=today}:null);
}
export function samePaper(a,b){
    return a===b||JSON.stringify(a)===JSON.stringify(b);
}
export function nextToy(bag,seed){
    const used=bag.length===items.length?bag.slice(-1):bag;
    return createRng(seed).pick(items.filter(k=>!used.includes(k)));
}
export function paperPuzzle(item,owner,place,seed){
    const rng=createRng(seed);
    const clues=rng.shuffle([...toys[item]]);
    const alternatives=clues.map(id=>rng.pick(items.filter(k=>k!==item&&toys[k].includes(id))));
    return {item,owner,place,clues,choices:rng.shuffle([item,...alternatives]),seen:[false,false],guesses:[null,null]};
}
export const paperPhase=s=>['noteDesk','noteFold','noteSign','noteStamp','noteGuess','noteOpen','pocketGuess','pocketOpen'].includes(s.phase);
export const sharedPaper=s=>paperPhase(s)&&!['noteFold','noteSign','noteStamp'].includes(s.phase);
export const paperGuess=s=>s.phase==='noteGuess'||s.phase==='pocketGuess';
export const letterReady=s=>s.mail?.some(m=>m?.due);
export function paperJob(s,owner){
    if(s.phase==='noteDesk')return s.mail[owner]?.due?'收秘密':s.mail[1-owner]?'已寄出':'悄悄留礼物';
    if(!s.pocket)return '给'+(owner?'一号':'二号')+'的秘密';
    if(owner===s.pocket.owner)return paperGuess(s)?'我来拆':'收惊喜';
    return paperGuess(s)?'给提示':'送惊喜';
}
export function paperActions(s,owner){
    const p=s.pocket;
    switch(s.phase){
        case 'noteDesk':{
            const mine=s.mail[owner],sent=s.mail[1-owner];
            return [...(mine?.due?['findNote']:[]),...(!sent&&s.sendDay?['writeNote']:[]),...(owner===0?['finish']:[])];
        }
        case 'noteFold':return [...items.map(k=>'fold-'+k),'stopNote'];
        case 'noteSign':return [...wishes.map(id=>'wish-'+id),...(s.moments?.length?['addMemory']:[]),...(s.wish?['sealNote']:[]),'refold','stopNote'];
        case 'noteStamp':return [...s.moments.map((_,j)=>'stamp-'+j),'noStamp','backStamp'];
        case 'noteGuess':case 'pocketGuess':
            if(!p.seen.every(Boolean))return p.seen[owner]?[]:['peekPaper'];
            if(s.phase==='noteGuess'&&owner!==p.owner)return p.lit?[]:['holdLight'];
            return [...(owner!==p.owner&&!p.lit&&!p.guesses[owner]?['holdLight']:[]),...p.choices.map(k=>'try-'+k),
                ...(owner===p.owner&&p.guesses[owner]&&(s.phase==='noteGuess'||p.guesses[1-owner])?['tearPaper']:[])];
        case 'pocketOpen':return owner===s.trail.guide?['sowSun','sowDrop']:['another','replay','finish'];
        case 'noteOpen':return owner===p.owner?[...(p.moment?[s.talking?'closeMemory':'seeMemory','recallGift']:[]),'replay','finish']:
            [...(s.mail[owner]?.due?['findNote']:[]),...(s.pendingTrail?['giftPath']:[])];
    }
}
export function paperLines(s,owner){
    const p=s.pocket,other=p&&owner!==p.owner;
    switch(s.phase){
        case 'noteDesk':{
            const mine=s.mail[owner],sent=s.mail[1-owner];
            if(mine?.due)return sent?.due?['pMe','pYou']:['pMe'];
            return sent?['pSecret',sent.due?'pYou':'pTomorrow']:[];
        }
        case 'noteStamp':case 'noteFold':return [];
        case 'noteSign':return [];
        case 'noteGuess':case 'pocketGuess':{
            const guess=p.guesses[owner];
            if(guess)return [itemWord(guess),other?'pYou':p.guesses[1-owner]||s.phase==='noteGuess'?'pMe':'yourGuess'];
            if(!p.seen[owner])return [other?'pShow':'pHint','pTogether'];
            return [other&&p.lit?details[p.item]:p.clues[owner],p.seen[1-owner]?other?'pYou':'pMe':'pShow'];
        }
        case 'noteOpen':return s.talking?talkAbout(p.moment,owner,p.owner):other?[p.moment?'mRemember':'pFor',p.wish]:['pMine','pThanks'];
        case 'pocketOpen':return other?[p.guesses[p.owner]===p.item?'youKnew':'pWow','growAgain']:
            [itemWord(p.item,true),p.guesses[owner]===p.item?'pKnew':'pWow'];
    }
}
export function stepPaper(s,owner,action,{paper=readPaper(),today,tomorrow,seed,moments}={}){
    const seat=(phase,data={})=>({...s,phase,seat:owner,paired:true,hand:false,speaker:null,received:null,sent:null,...data});
    const puzzle=(phase,item,place,other={})=>seat(phase,{place,pocket:{...paperPuzzle(item,owner,place,seed),...other}});
    const desk=()=>({phase:'noteDesk',paired:true,seat:0,hand:false,kept:s.kept,place:s.place||s.promise?.place,
        sendDay:s.sendDay===tomorrow?s.sendDay:null,mail:mailbox(paper,today),pendingTrail:s.pendingTrail});
    const p=s.pocket;
    switch(action){
        case 'checkNotes':{
            const place=s.phase==='invite'?s.promise?.place:s.place;
            const sendDay=s.phase==='savedDay'?s.day:s.phase==='manageDay'?s.promise.day:null;
            return {...desk(),place,sendDay:sendDay===tomorrow?sendDay:null};
        }
        case 'writeNote':return s.sendDay===tomorrow?seat('noteFold',{hand:true,moments}):s;
        case 'addMemory':return seat('noteStamp');
        case 'backStamp':return seat('noteSign');
        case 'noStamp':return seat('noteSign',{stamp:null});
        case 'seeMemory':case 'closeMemory':return seat('noteOpen',{talking:action==='seeMemory'});
        case 'stopNote':return desk();
        case 'refold':return seat('noteFold',{draft:null,wish:null});
        case 'sealNote':{
            if(s.sendDay!==tomorrow||paper.notes[1-owner])return s;
            const note=cleanNote({day:s.sendDay,place:s.place,item:s.draft,wish:s.wish,moment:s.stamp});
            if(!note)return s;
            return {...desk(),mail:mailbox({...paper,notes:paper.notes.map((n,i)=>i===owner?n:note)},today)};
        }
        case 'findNote':{
            const n=paper.notes[owner];
            if(!n||n.day>today)return s;
            return puzzle('noteGuess',n.item,n.place,{day:n.day,wish:n.wish});
        }
        case 'followPaper':return puzzle('pocketGuess',nextToy(paper.bag,seed),s.place);
        case 'holdLight':return seat(s.phase,{pocket:{...p,lit:true}});
        case 'peekPaper':return seat(s.phase,{pocket:{...p,seen:p.seen.map((v,i)=>i===owner||v)}});
        case 'tearPaper':{
            if(s.phase==='pocketGuess')return seat('pocketOpen');
            const n=paper.notes[owner];
            if(!n||n.day>today||!samePaper(n,cleanNote({...p,moment:n.moment})))return s;
            return seat('noteOpen',{pocket:n.moment?{...p,moment:n.moment}:p,talking:false,mail:s.mail.map((m,i)=>i===owner?null:m)});
        }
        case 'replay':return seat(s.phase);
        case 'finish':return null;
        case 'sowSun':case 'sowDrop':return advanceTrail(s,owner,action,{});
    }
    if(action.startsWith('fold-'))return seat('noteSign',{draft:action.slice(5),wish:null});
    if(action.startsWith('wish-'))return {...s,wish:action.slice(5)};
    if(action.startsWith('stamp-'))return seat('noteSign',{stamp:s.moments[Number(action.slice(6))]});
    if(action.startsWith('try-')){
        const guesses=p.guesses.map((v,i)=>i===owner?action.slice(4):v);
        return seat(s.phase,{pocket:{...p,guesses,first:guesses.map((v,i)=>p.first?.[i]||v)}});
    }
    return s;
}
export function afterPaper(paper,s,next){
    if(next.phase==='noteDesk'){
        const note=cleanNote({day:s.sendDay,place:s.place,item:s.draft,wish:s.wish,moment:s.stamp});
        return {...paper,notes:paper.notes.map((n,i)=>i===s.seat?n:note)};
    }
    if(next.phase==='pocketOpen'){
        const bag=paper.bag.length===items.length?[]:paper.bag;
        return {...paper,bag:[...bag.filter(i=>i!==next.pocket.item),next.pocket.item]};
    }
    if(next.phase==='noteOpen'){
        const {moment,item:gift,owner}=next.pocket;
        const update={...paper,notes:paper.notes.map((n,i)=>i===owner?null:n)};
        if(moment)update.keepsakes=readKeepsakes([{moment,gift,owner},...(paper.keepsakes||[])]);
        return update;
    }
    return paper;
}
