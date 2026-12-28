// One pending answer per recipient. The shared desk gets dates only.
// An old toy and the event it represents travel together, even after a new discovery.
import {readCrosses,crossMenu,crossStep,crossActions,crossLines,writeCross} from './echo_cross_core.js';
import {localDay,visitors} from './echo_day_core.js';
import {toyKeys,readMoment,momentFrom,sceneLine} from './echo_memory_core.js';

import {keepProject,readJournal} from './echo_keepsake_core.js';
import {firstClues,rememberCase,readClueBook} from './echo_clue_core.js';
import {startCase,readTracks,recordTrack,readPin,detailLines,detailActions,stepDetail} from './echo_detail_core.js';

export const answerWords=['aBest','aLaugh','aNext'];
const tokens=['feather','shell'];
const skies=['star','moon'];
const landmarks=['spring','fireflies','bells'];
const seats=[0,1];
const validDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&localDay(new Date(d+'T12:00:00'))===d;
export function readAnswer(raw,done=false){
    if(!raw||!validDay(raw.day)||!toyKeys.includes(raw.gift)||!tokens.includes(raw.token)||
        !landmarks.includes(raw.place)||!answerWords.includes(raw.word)||(done&&!skies.includes(raw.sky)))return null;
    const {day,gift,token,word,place}=raw,moment=readMoment(raw.moment);
    const pin=moment&&readPin(raw.pin);
    return {day,gift,token,word,place,...(pin?{pin}:{}),...(moment?{moment}:{}),...(visitors.includes(raw.guest)?{guest:raw.guest}:{}),
        ...(done?{sky:raw.sky}:{})};
}
export function readAnswers(raw){
    const result={};
    for(const k of ['answers','endings']){
        const rows=seats.map(i=>readAnswer(raw?.[k]?.[i],k==='endings'));
        if(rows.some(Boolean))result[k]=rows;
    }
    const tracks=readTracks(raw?.tracks);
    if(tracks.length)result.tracks=tracks;
    const book=readClueBook(raw?.clueBook);
    if(book.length)result.clueBook=book;
    const crosses=readCrosses(raw?.crosses);
    return {...result,...readJournal(raw),...(crosses.length?{crosses}:{})};
}
export function answerMail(paper,today){
    const inbox=seats.map(i=>{
        const row=paper.answers?.[i];
        return {due:!!row&&row.day<=today,waiting:!!row&&row.day>today,again:!!paper.endings?.[i]};
    });
    const journal=readJournal(paper);
    const menu=crossMenu(paper);
    return {inbox,...journal,...menu,hasAnswers:!!menu.crossPending||!!journal.projects||inbox.some(x=>x.waiting||x.due||x.again),answerDue:inbox.some(x=>x.due)};
}
export const answerPhase=s=>['answerCross','answerOffer','answerWrite','answerSent','answerDesk','answerRead','answerRoute','answerSeek','answerHelp','answerRise',
    'answerPin','answerGuess','answerRecall','answerSearch','answerNest','answerWho','answerWhy','answerFind','answerBuild','answerHelped','answerReunion','answerThanks'].includes(s.phase);
export const answerTarget=s=>['answerNest','answerWho','answerWhy','answerFind','answerBuild','answerHelped','answerReunion','answerThanks'].includes(s.phase)?s.secret.place:
    ['answerGuess','answerRecall','answerRead','answerSeek','answerHelp','answerRise'].includes(s.phase)?s.answer.place:null;
export const answerPlace=a=>a.token==='feather'?(a.sky==='star'?'bells':'fireflies'):(a.sky==='star'?'spring':'bells');
export const goalLine=a=>a.sky==='star'?'aStar':'aMoon';
export const endingLine=a=>a.token==='feather'?(a.sky==='star'?'aKite':'aBalloon'):(a.sky==='star'?'aGarden':'aWhale');
export function aidFor(a){
    const light=['kite','balloon','lantern','pinwheel'].includes(a.gift);
    return a.token==='feather'?(light?'untie':'lift'):(light?'pop':'push');
}
export const aidWord=id=>'a'+id[0].toUpperCase()+id.slice(1);
export function canAnswer(s,i){
    if(s.phase==='pocketOpen'||s.phase==='noteOpen')return i===s.pocket.owner;
    if(s.phase==='memoryRise')return !!s.memory.gift&&i===(s.memory.recipient??s.memory.owner);
    return s.phase==='answerRise'&&i===s.reader;
}
function basis(s){
    if(s.phase==='answerRise')return s.answer;
    if(s.phase==='memoryRise')return {...s.memory,place:s.memory.moment.place,guest:s.memory.visitor??(s.memory.moment.type==='friend'?s.memory.moment.key:undefined)};
    const p=s.pocket;
    const moment=s.phase==='noteOpen'?p.moment:momentFrom({...s,phase:'pocketGuess'},'tearPaper');
    return {gift:p.item,place:p.place,moment,guest:moment?.type==='friend'?moment.key:s.trail?.kind};
}
export function answerLines(s,i){
    const a=s.answer,reader=i===s.reader;
    switch(s.phase){
        case 'answerCross':return crossLines(s,i);
        case 'answerWrite':return [];
        case 'answerSent':return s.blocked?[]:i===s.seat?['aSend','aYou']:['aRead','aThanks'];
        case 'answerDesk':return s.inbox[i].due?['aRead']:s.inbox[1-i].due?['aYou']:[];
        case 'answerRead':
            if(!reader)return a.sky?['aYes','aOther']:[a.moment?sceneLine(a.moment):'aLead',a.token==='feather'?'aSky':'aDive'];
            return a.sky?[goalLine(a),'aOther']:[a.word==='aBest'?'together':a.token==='feather'?'aFeather':'aShell','aRemember'];
        case 'answerRoute':return reader?['aWhere','again']:[({spring:'mSpring',bells:'mBell',fireflies:'mTree'})[answerPlace(a)],'aWait'];
        case 'answerSeek':case 'answerHelp':
            return reader?[s.prepared?'ready':'aHelp',s.holding?'aNow':'aHold']:
                [s.prepared&&s.holding?'aNow':aidWord(aidFor(a)),s.miss?'aLost':s.holding?'ready':'aWait'];
        case 'answerRise':return reader?[endingLine(a),'aAgain']:['aFree','aYes'];
    }
    return detailLines(s,i);
}
export function answerActions(s,i){
    const a=s.answer,reader=i===s.reader;
    switch(s.phase){
        case 'answerWrite':return [...tokens,...answerWords.map(k=>'ink-'+k),...(s.moment?['pinDetail']:[]),...(s.ink&&s.token?['sendAnswer','delayAnswer']:[]),'cancelAnswer'];
        case 'answerSent':return i===s.seat?['backGift','finish']:[];
        case 'answerCross':return crossActions(s,i);
        case 'answerDesk':return [...(!i&&s.crossCount?['crossStart']:[]),...(i&&s.crossPending?['crossReturn']:[]),...(s.inbox[i].due?['readAnswer']:[]),...(s.inbox[i].again?['chaseAgain','againAnswer']:[]),...(i===0?['finish']:s.projects?.length?['visitChild']:[])];
        case 'answerRead':return reader?['starPath','moonPath','finish']:[...(a.sky?['joinAnswer']:[]),'decline'];
        case 'answerRoute':return reader?landmarks.map(x=>'go-'+x):['rethinkAnswer','decline'];
        case 'answerSeek':case 'answerHelp':return reader?(a.token==='feather'?['untie','lift']:['pop','push']):
            [s.holding?'letGo':'steady',...(s.holding&&s.prepared?['launchAnswer']:[]),'rethinkAnswer'];
        case 'answerRise':return reader?['tracks','writeAnswer','finish']:['replay','otherEnding',s.kept?'plan':'makeSign'];
    }
    const actions=detailActions(s,i);
    return s.phase==='answerHelped'&&!i&&s.crossCount?['crossStart',...actions]:actions;
}
const cleared=(s,phase,seat,more={})=>({phase,seat,paired:true,hand:false,kept:s.kept,received:null,sent:null,speaker:null,...more});
export function stepAnswer(s,i,id,{paper={},today,tomorrow,seed,album}={}){
    const a=s.answer,reader=s.reader;
    const step=(phase,fields={})=>cleared(s,phase,i,{answer:a,reader,again:s.again,...fields});
    if(id==='crossExit')return cleared(s,'answerDesk',i,answerMail(paper,today));
    if(id.startsWith('cross'))return crossStep(s,i,id,{paper,album,seed});
    if(id==='quickHelp'||s.quick&&id==='tracks')return cleared(s,'answerOffer',i,{quick:true,inviter:i});
    if(id==='joinHelp'){
        // This visitor is already at the spring. There is no invented letter,
        // secret gift, completed ending or dated appointment on this route.
        const visit=startCase(null,paper,seed,s.inviter);
        return cleared(s,'answerWho',i,{...visit,secret:{...visit.secret,place:'spring'},...firstClues(),quick:true});
    }
    if(s.quick&&id==='backEnding')return null;
    if(id==='answers'||id==='backVisit'&&s.home?.phase==='answerDesk')return cleared(s,'answerDesk',i,answerMail(paper,today));
    if(id==='writeAnswer'){
        if(!canAnswer(s,i))return s;
        if(paper.answers?.[1-i])return cleared(s,'answerSent',i,{source:s,blocked:true});
        return cleared(s,'answerWrite',i,{hand:true,source:s,writingDay:today,moment:basis(s).moment});
    }
    if(id==='cancelAnswer'||id==='backGift')return {...s.source,sent:null,speaker:null};
    if(id==='sendAnswer'||id==='delayAnswer'){
        if(paper.answers?.[1-i]||today!==s.writingDay)return s;
        const row=readAnswer({...basis(s.source),pin:s.pin,word:s.ink,token:s.token,day:id==='sendAnswer'?today:tomorrow});
        return row?cleared(s,'answerSent',i,{source:s.source,day:row.day,delayed:id==='delayAnswer'}):s;
    }
    if(s.phase==='answerWrite'){
        if(tokens.includes(id))return {...s,token:id};
        if(id.startsWith('ink-'))return {...s,ink:id.slice(4)};
    }
    if(id==='chaseAgain'){
        const answer=readAnswer(paper.endings?.[i],true);
        return answer&&answer.day<=today?cleared(s,'answerSearch',i,{answer,reader:i,again:true,...startCase(answer,paper,seed,i)}):s;
    }
    if(id==='readAnswer'||id==='againAnswer'){
        const again=id==='againAnswer',row=readAnswer((again?paper.endings:paper.answers)?.[i],again);
        if(!row||row.day>today)return s;
        return cleared(s,row.pin?'answerGuess':'answerRead',i,{reader:i,answer:row,again});
    }
    if(id==='starPath'||id==='moonPath')return step('answerRead',{answer:{...a,sky:id==='starPath'?'star':'moon'}});
    if(id==='joinAnswer')return step('answerRoute');
    if(id.startsWith('go-')){
        if(id.slice(3)!==answerPlace(a))return step('answerRoute',{miss:true});
        return step('answerSeek',{answer:{...a,place:answerPlace(a),ready:[false,false]}});
    }
    if(id==='steady'||id==='letGo'||['untie','lift','pop','push'].includes(id)){
        const hold=i!==reader;
        const holding=hold?id==='steady':s.holding,prepared=hold?s.prepared:id===aidFor(a);
        const ready=seats.map(n=>!!(n===reader?prepared:holding));
        return step('answerHelp',{holding,prepared,method:hold?s.method:id,miss:hold?s.miss:!prepared,answer:{...a,ready}});
    }
    if(id==='launchAnswer')return step('answerRise');
    if(id==='makeSign')return cleared(s,'shape',0,{shape:null,count:0});
    if(id==='replay')return step('answerRise');
    if(id==='otherEnding'||id==='rethinkAnswer')return step('answerRead',{again:s.again||s.phase==='answerRise',answer:{...a,sky:null}});
    if(id==='finish'||id==='decline')return null;
    const next=stepDetail(s,i,id,paper,step,seed);
    if(next?.phase==='answerHelped'&&s.phase==='answerBuild'){
        return {...next,...crossMenu(keepProject(paper,next))};
    }
    return next;
}
// Separate storage from navigation. Preserve the other recipient, both notes and
// all stamped gifts. Closing, refusing or asking to try again never spends a turn.
export function afterAnswer(paper,s,next){
    if(next.phase==='answerCross'&&s.phase==='answerCross'&&
        (s.stage==='help'&&next.stage==='won'||s.stage==='return'&&next.stage==='both'))return writeCross(paper,next);
    if(next.phase==='answerSent'){
        const row=readAnswer({...basis(s.source),pin:s.pin,token:s.token,word:s.ink,day:next.day});
        return {...paper,answers:seats.map(n=>n===s.seat?paper.answers?.[n]||null:row)};
    }
    if(next.phase==='answerFind')return s.phase==='answerWhy'?{...paper,tracks:recordTrack(paper.tracks,s.secret),clueBook:rememberCase(paper.clueBook,s)}:paper;
    if(next.phase==='answerHelped')return s.phase==='answerBuild'&&next.readyPair.every(Boolean)?keepProject(paper,next):paper;
    if(next.phase!=='answerRise'||s.again)return paper;
    const answers=seats.map(n=>n===s.reader?null:paper.answers?.[n]||null);
    const endings=seats.map(n=>n===s.reader?readAnswer(s.answer,true):paper.endings?.[n]||null);
    const update={...paper,answers,endings};
    if(!answers.some(Boolean))delete update.answers;
    return update;
}
