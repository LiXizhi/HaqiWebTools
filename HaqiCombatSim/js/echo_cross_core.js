// Two completed choices can meet. A guess, an unopened letter and a
// proposed plan are never evidence of something the players did together.
import {guestMap,guestActions,guestLines,guestStep,guestTouches,cleanCare} from './echo_guest_core.js';
import {leafActions,leafDeal,leafLines,leafStep,leafTouches} from './echo_leaf_core.js';
import {heartActions,heartEntry,heartStep,heartLines,heartSpeech,heartTouches} from './echo_heart_core.js';
import {readJournal,keepsakeOf,keepsakeLine} from './echo_keepsake_core.js';
import {readMoment,sceneLine,deedLine,toyKeys} from './echo_memory_core.js';
import {lastCatch,waitWord,approachPair,signsFor,paceLines,paceReason,outlookLines,returnLines} from './echo_pace_core.js';
import {createRng} from './rng_core.js';
import {animals} from './echo_clue_core.js';

const groups=[['path','kitten'],['bunny','boat'],['plant','bird']];
const cap=k=>k[0].toUpperCase()+k.slice(1);
const name=([a,b])=>a+cap(b);
const pairs=groups.flatMap((g,i)=>groups.slice(i+1).flatMap(h=>g.flatMap(a=>h.map(b=>[a,b]))));
export const crossKeys=pairs.map(name);
const valid=n=>n===1||n===0;
const cleanThread=t=>{
    const moment=readMoment(t?.moment);
    if(moment)return {moment,...(toyKeys.includes(t.gift)&&valid(t.owner)?{gift:t.gift,owner:t.owner}:{})};
};
function cleanReasons(row){
    if(!Array.isArray(row.why)||row.why.length!==2||!valid(row.wait))return {};
    const why=[0,1].map(i=>{
        const {pick,kind}=row.why[i]||{};
        if(!valid(pick)||!['A','B','risk','chance'].includes(kind))return null;
        if(kind==='risk'||kind==='chance'){
            const forecast=Number(kind==='chance');
            if((pick^forecast)!==i||i!==row.first&&row.wait!==forecast)return null;
        }
        return {pick,kind};
    });
    return why.some(Boolean)?{why}:{};
}
export function readCrosses(raw){
    const rows=[];
    if(Array.isArray(raw))for(const row of raw.slice(0,crossKeys.length)){
        const {key,first,arrives,from,done}=row||{};
        if(typeof done!=='boolean'||!crossKeys.includes(key)||rows.some(r=>r.key===key)||!valid(first)||!valid(arrives)||
            !Array.isArray(from)||from.length!==2||!animals.includes(from[0])||!animals.includes(from[1]))continue;
        const thread=cleanThread(row.thread);
        rows.push({key,from:[...from],first,arrives,done,...cleanCare(row.care),...cleanReasons(row),...(valid(row.wait)?{wait:row.wait}:{}),...(thread?{thread}:{})});
    }
    return rows;
}
function available(paper){
    const {projects=[],earlier=[]}=readJournal(paper);
    const sources=new Map();
    for(const p of [...projects,...earlier]){
        const root=keepsakeOf(p);
        if(root&&!sources.has(root))sources.set(root,p);
    }
    const rows=readCrosses(paper?.crosses);
    // Unfinished promises never compete for the same slot. After all fresh
    // pairs, prefer the one the players have gone longest without seeing.
    return pairs.flatMap(roots=>{
        const key=name(roots),last=rows.find(r=>r.key===key);
        if(last&&!last.done||roots.some(r=>!sources.has(r)))return [];
        const src=roots.map(k=>sources.get(k));
        return [{key,roots,from:src.map(p=>p.key),last,signal:Number(src[0].power==='wind')^Number(src[1].target==='egg')}];
    }).sort((a,b)=>{
        const rank=c=>c.last?rows.length-rows.indexOf(c.last):0;
        return rank(a)-rank(b);
    });
}
export function crossMenu(paper){
    const pending=readCrosses(paper?.crosses).filter(r=>!r.done).length;
    const count=available(paper).length;
    return {...(count?{crossCount:count}:{}),...(pending?{crossPending:pending}:{})};
}
const blank=()=>[false,false];
const votes=()=>[null,null];
const side=(a,i,v)=>a.map((x,n)=>n===i?v:x);
const ready=(a,i)=>side(a,i,true);
const complete=a=>a.every(n=>n!==null);
const clear={sent:null,speaker:null};
const enter=(s,seat,cross,stage,extra)=>({
    phase:'answerCross',stage,paired:true,hand:false,kept:s.kept,seat,...clear,cross,
    readyPair:blank(),seen:blank(),hints:blank(),scanned:blank(),guesses:votes(),votes:votes(),...extra
});
// A shared action changes who catches the very first spark.
function memorySignal(entry,thread){
    if(!thread)return entry.signal;
    const m=thread.moment;
    if(m.type==='rescue')return Number(m.key==='two');
    if(m.type==='bloom')return m.detail%2;
    if(m.type==='friend')return Number(m.detail==='blow'||m.miss);
    return m.changed??Number(m.detail[0]!==m.detail[1]);
}
function begin(s,i,options,index,threadIndex){
    const {paper,album=[]}=options;
    const list=available(paper);
    if(!list.length)return s;
    const at=index%list.length,entry=list[at],{key,from,roots,last}=entry;
    const threads=album.slice(0,8).map(cleanThread).filter(Boolean);
    const pos=threadIndex%(threads.length+1),thread=threads[pos];
    const signal=memorySignal(entry,thread);
    // One draw per pair per visit. Turning back to the same page must not
    // reroll either clue. Replaying a pair can't be solved by alternating.
    const seed=s.phase==='answerCross'&&s.stage==='peek'?s.seed:options.seed??1;
    const draw=seed^Math.imul(crossKeys.indexOf(key)+1,2654435761);
    const starter=createRng(draw).int(0,1)^signal^(last?.first??0)^
        (animals.indexOf(from[0])&1)^(animals.indexOf(from[1])&1);
    const pace=approachPair(draw),arrives=lastCatch(pace,starter),outlook=signsFor(draw,last,signal);
    const deal=leafDeal(draw);
    const cross={key,roots,from,arrives,starter,pace,outlook,leaf:{scout:deal.scout},...(thread?{thread}:{})};
    return enter(s,i,cross,'peek',{deal,map:guestMap(draw),seed,at,total:list.length,pos,threads:threads.length});
}
function recall(s,i,options,index){
    const list=readCrosses(options.paper?.crosses).filter(r=>!r.done);
    if(!list.length)return s;
    const at=index%list.length,p=list[at];
    const outlook=valid(p.wait)?{outlook:side(votes(),1-p.first,p.wait)}:{};
    return enter(s,i,{...p,...outlook,roots:pairs[crossKeys.indexOf(p.key)]},'return',{at,total:list.length,first:p.first});
}
export function crossActions(s,i){
    const back=i?[]:['crossExit'];
    const buttons=(...items)=>[...items,...back];
    const heart=heartActions(s,i);
    if(heart)return heart;
    const leaf=guestActions(s,i)||leafActions(s,i);
    if(leaf)return buttons(...leaf);
    switch(s.stage){
        case 'peek':return buttons(...(s.seen[i]?[]:['crossPeek']),
            ...(!i&&s.total>1?['crossSwap']:[]),...(i&&s.threads?['crossThread']:[]));
        case 'guess':return buttons('crossGuess-0','crossGuess-1',
            ...(!s.hints[i]?['crossHint']:[]),
            ...(s.cross.leaf&&!s.readyPair.some(Boolean)?['crossChat']:[]),
            ...(s.guesses[i]===2||s.guesses[i]==null?['crossGuess-2']:[]),
            ...(complete(s.guesses)?[s.readyPair[i]?'crossWait':'crossOpen']:[]));
        case 'open':return buttons('crossTalk');
        case 'help':return buttons('crossPick-0','crossPick-1',
            ...(s.cross.why?.[i]?['crossForget']:[]),
            ...(!s.scanned[i]&&!s.readyPair.some(Boolean)?['crossCheck']:[]),
            ...(complete(s.votes)&&s.votes[0]===s.votes[1]?[s.readyPair[i]?'crossWait':'crossYes']:[]));
        case 'return':return buttons(...heartEntry(s,i),...(s.cross.why?.[1-i]&&!s.seen[i]?['crossEcho']:[]),...(s.readyPair[i]?['crossWait']:['crossCall']),...(i&&s.total>1?['crossSwitch']:[]));
        case 'won':case 'both':return i?[s.kept?'plan':'makeSign','finish']:back;
    }
}

export const crossChoice=(s,n,ending)=>'x'+cap(s.cross.key)+n+ending;
export function reasonWord(s,i){
    const why=s.cross.why?.[i];
    if(!why)return null;
    if(why.kind==='chance'||why.kind==='risk')return waitWord(s.cross.key,i,Number(why.kind==='chance'));
    return crossChoice(s,why.pick,why.kind);
}
// Only an explicit answer to the other player's question can leave a
// reason. Later votes change the plan, never the speaker's earlier words.
export function crossSpeech(s,i,id){
    if(s.stage==='return')return heartSpeech(s,i,id);
    if(s.stage==='guess'&&id.startsWith('zBeat'))return {reports:ready(s.reports||blank(),i)};
    if(s.stage!=='help'||s.speaker!==1-i||!valid(s.votes[i]))return {};
    const pick=s.votes[i];
    if(s.sent!==crossChoice(s,pick,'Why'))return {};
    const kind=id===paceReason(s,i)?(s.cross.outlook[i]?'chance':'risk'):
        ['A','B'].find(k=>id===crossChoice(s,pick,k));
    return kind?{cross:{...s.cross,why:side(s.cross.why||votes(),i,{pick,kind})}}:{};
}
export function crossLines(s,i){
    const extra=guestLines(s,i)||heartLines(s,i)||leafLines(s,i);
    if(extra)return extra;
    const other=1-i,heard=s.speaker===other?s.sent:null;
    const line=(n,end)=>crossChoice(s,n,end);
    const past=n=>keepsakeLine(s.cross.roots[n],'Then');
    const m=s.cross.thread?.moment;
    if(s.stage==='peek'){
        if(s.seen[i])return [past(i),'xWhat'];
        return ['xWhat','xRemember'];
    }
    if(s.readyPair[i])return ['hReady','xWait'];
    if(s.stage==='guess'){
        if(heard==='xHow'&&m)return [deedLine(m),sceneLine(m)];
        if(heard==='xWhat')return [past(i),'xLink'];
        if(heard==='xRemember'||heard==='xLink')return [past(i),m?'xHow':'xThink'];
        if(heard==='xThink'||heard==='xMatch'||heard==='zWho')return [line(0,'Guess'),line(1,'Guess')];
        if(!complete(s.guesses)&&[line(0,'Guess'),line(1,'Guess')].includes(heard)){
            const otherIdea=Number(heard===line(0,'Guess'));
            return [line(otherIdea,'Guess'),line(1-otherIdea,'Guess')];
        }
        if(complete(s.guesses)&&s.guesses.every(valid)&&heard===line(s.guesses[other],'Guess')){
            return [s.guesses[i]===s.guesses[other]?'xSame':'xDifferent',line(s.guesses[i],'Guess')];
        }
        const pace=paceLines(s,i,heard);
        if(pace&&(s.guesses[i]==null||heard?.startsWith('p')||heard?.startsWith('z')||heard==='xWait'))return pace;
        if(s.guesses[i]!=null)return [valid(s.guesses[i])?line(s.guesses[i],'Guess'):'xTry',
            complete(s.guesses)?'xGo':'xThink'];

        return [!m&&heard===past(other)?'xLink':past(i),m?(i?'xThink':'xHow'):'xThink'];
    }
    if(s.stage==='open')return [s.guesses[other]===s.cross.arrives?'xRight':
        valid(s.guesses[i])&&s.guesses[i]!==s.cross.arrives?'xElse':'xWatch','hHow'];
    if(s.stage==='help'){
        const mine=s.votes[i],theirs=s.votes[other];
        if(s.readyPair[other])return ['hTogether','xWait'];
        if(valid(mine)&&heard===line(mine,'Why'))return [paceReason(s,i)||line(mine,'A'),line(mine,'B')];
        const proposal=valid(mine)?line(mine,'Pick'):null;
        const forecast=outlookLines(s,i,heard,proposal);
        if(forecast)return forecast;
        if(!valid(theirs))return valid(mine)?[line(mine,'Pick'),'wYou']:['wFirst','wYou'];
        const why=heard===line(theirs,'A')||heard===line(theirs,'B');
        const ask=s.scanned?.some(Boolean)&&(!proposal||mine===theirs);
        return [why?'wOkay':line(theirs,'Why'),ask?'pRisk':proposal||'wOther'];
    }
    if(s.stage==='return'&&s.cross.why){
        const quote=reasonWord(s,i);
        if(heard==='zRemember'&&quote)return [quote,'pDo'];
        if(heard&&heard===reasonWord(s,other))return ['zKnew','pHelp'];
        if(heard==='zKnew'&&reasonWord(s,other))return ['zRemember','pHelp'];
        if(!heard&&reasonWord(s,other)&&!s.readyPair[other])return ['zRemember',returnLines(s,i,null)[0]];
    }
    if(s.stage==='return')return returnLines(s,i,heard)||[s.readyPair[other]||heard==='wRemember'?line(1-s.first,'Pick'):'wRemember','hCall'];
    if(s.stage==='won'){
        if(heard==='xBack'||heard==='gBack')return ['xPromise','maybeNext'];
        if(heard==='xOwe')return [line(1-s.first,'Pick'),'xBack'];
        return ['xOwe',s.cross.care?'gBack':'xBack'];
    }
    if(s.stage==='both'&&s.cross.care){
        if(heard==='gRemember')return ['gDid'+(2*s.cross.care.want+s.cross.care.plan),'gAgain'];
        if(heard==='gAgain')return ['kMeet','maybeNext'];
        if(!heard||heard.startsWith('gDid'))return ['gRemember','gAgain'];
    }
    return heard==='pAgain'||heard==='zAgain'||heard==='fNew'?['kMeet','maybeNext']:['pDidIt',i?(s.cross.why?'zAgain':'pAgain'):'fNew'];
}
export function crossStep(s,i,id,options){
    if(id==='crossStart')return begin(s,i,options,0,0);
    if(id==='crossReturn')return recall(s,i,options,0);
    if(id==='crossSwap')return begin(s,i,options,s.at+1,s.pos);
    if(id==='crossSwitch')return recall(s,i,options,s.at+1);
    if(id==='crossThread')return begin(s,i,options,s.at,s.pos+1);
    const extra=guestStep(s,i,id)||heartStep(s,i,id,options)||leafStep(s,i,id);
    if(extra)return extra;
    const change=fields=>({...s,seat:i,...clear,...fields});
    if(id==='crossPeek'){
        const seen=ready(s.seen,i);
        return seen.every(Boolean)?change({seen,stage:s.deal?'leaf':'guess'}):{...s,seen,seat:i};
    }
    if(id==='crossForget')return change({readyPair:blank(),cross:{...s.cross,why:side(s.cross.why,i,null)}});
    // Looking up the answer must not dismiss an incoming question.
    const fieldOfView={crossEcho:'seen',crossCheck:'scanned',crossHint:'hints'}[id];
    if(fieldOfView){
        const keep=s.sent==='zRemember'||s.speaker===1-i&&(
            ['zAsk','pFar','pMove','pRisk','pSee','pOther'].includes(s.sent)||
            s.sent?.startsWith('zBeat')||s.sent?.endsWith('Why'));
        return change({[fieldOfView]:ready(s[fieldOfView],i),...(keep?{sent:s.sent,speaker:s.speaker}:{})});
    }
    if(id==='crossWait')return change({readyPair:blank()});
    if(id==='crossTalk')return change({stage:'help'});
    const field=id.startsWith('crossGuess-')?'guesses':id.startsWith('crossPick-')?'votes':null;
    if(field){
        const n=Number(id.at(-1));
        return s[field][i]===n?s:change({[field]:side(s[field],i,n),readyPair:blank()});
    }
    const stage={crossOpen:'open',crossYes:'won',crossCall:'both'}[id];
    if(!stage)return s;
    const readyPair=ready(s.readyPair,i);
    if(!readyPair.every(Boolean))return change({readyPair});
    return change({stage,readyPair:blank(),...(stage==='won'?{first:s.votes[0]}:{})});
}
export function writeCross(paper,s){
    const {key,from,arrives,thread}=s.cross,old=readCrosses(paper.crosses);
    const pick={key,from,arrives,thread,care:s.cross.care,why:s.cross.why,first:s.first,wait:s.cross.outlook?.[1-s.first],done:s.stage==='both'};
    return {...paper,crosses:readCrosses([pick,...old.filter(r=>r.key!==key)])};
}
export const crossTouches=[...guestTouches,...heartTouches,...leafTouches,'crossEcho','crossForget','crossPeek','crossHint','crossCheck','crossOpen','crossCall','crossYes',
    'crossWait','crossExit','crossSwitch','crossSwap','crossThread','crossGuess-0','crossGuess-1','crossGuess-2','crossPick-0','crossPick-1'];
export const crossStop=id=>['crossHeartEdit','crossHeartBack','crossForget','crossWait','crossExit','crossSwitch','crossSwap','crossThread','say:xWait'].includes(id);
