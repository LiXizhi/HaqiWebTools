// A pin only addresses facts in the attached moment. An author's choice of
// meaning is separate from their partner's guesses, which never leave the scene.
import {toyKeys,sceneLine,deedLine,whereLine} from './echo_memory_core.js';

import {nextWeather} from './echo_wish_core.js';
import {teamActions,teamLines,stepTeam} from './echo_team_core.js';
import {readJournal,earlierStory} from './echo_keepsake_core.js';
import {createRng} from './rng_core.js';
import {animals,makePuzzle,readClueBook,firstClues,clueLines,clueActions,chooseClue,purposeLine,helpingLine,helpedLine} from './echo_clue_core.js';
export const reasons=['dTogether','dSurprise','dCare'];
const cap=k=>k[0].toUpperCase()+k.slice(1);
export function readPin(raw){
    if([0,1].includes(raw?.part)&&[0,1,2].includes(raw.why))return {part:raw.part,why:raw.why};
}
export function detailWords(m){
    if(m.type==='toy'){
        const first=m.detail[m.changed]||m.detail.find(k=>k!==m.key);
        return [first?'p'+cap(first):'mSame',sceneLine(m)];
    }
    if(m.type==='friend'&&m.miss)return ['mMiss',sceneLine(m)];
    return [deedLine(m),m.type==='rescue'?'dBoth':sceneLine(m)];
}
export const hintFor=a=>a.pin.part===0?'dFirst':'dLast';
export {animals};
const moves=['knock','fan','water'];
const places=['bells','fireflies','spring'];
export function readTracks(raw){
    return Array.isArray(raw)?[...new Set(raw.slice(0,animals.length).filter(k=>animals.includes(k)))]:[];
}
// Deal a full set before repeating. Keep the last find across the boundary
// until a *different* visitor has actually been revealed.
function memoryOffset(m){
    if(!m)return 0;
    if(m.type==='rescue')return Number(m.key==='two');
    if(m.type==='bloom')return m.detail;
    if(m.type==='friend')return ['tap','blow','splash'].indexOf(m.detail)+Number(!!m.miss);
    return toyKeys.indexOf(m.detail[m.changed]||m.detail.find(k=>k!==m.key)||m.key);
}
export function nextSecret(a,tracks,seed=1){
    const past=readTracks(tracks),index=past.length;
    const available=animals.filter(k=>index<animals.length?!past.includes(k):k!==past.at(-1));
    const part=a?.pin?.part??0,why=a?.pin?.why??0;
    const route=!a?0:memoryOffset(a.moment)+toyKeys.indexOf(a.gift)+(a.token==='shell'?2:0)+(a.sky==='moon'?1:0);
    const shift=past.length?animals.indexOf(past[0])+1:0;
    const n=route+part*3+why+index+shift;
    const rng=createRng(seed),again=index===animals.length;
    const key=available[(n+rng.int(0,available.length-1))%available.length];
    const place=places[(route+part+index+shift+(again?rng.int(0,2):0))%3];
    // In the first encounter the reason becomes the way to help. Later
    // encounters remix it with the first visitor and the chosen path.
    const move=moves[(why+(index?route+shift+index:0)+(again?rng.int(0,2):0))%3];
    return {key,place,move,index};
}
export const recordTrack=(tracks,secret)=>[...readTracks(tracks).filter(k=>k!==secret.key),secret.key];
export function startCase(answer,paper,seed,inviter){
    const secret=nextSecret(answer,paper.tracks,seed);
    const book=readClueBook(paper.clueBook),finder=book.length?1-book[0].finder:secret.index%2;
    const {projects=[],earlier=[]}=readJournal(paper);
    const previous=projects.find(p=>p.key===secret.key);
    const weather=nextWeather(projects,secret.key,seed);
    const story=earlierStory(projects,earlier,weather,secret.key);
    const pages=earlier.filter(p=>p.key===secret.key);
    return {secret,finder,inviter,previous,weather,...story,...(pages.length?{earlier:pages}:{}),
        lastVisit:book.find(r=>r.key===secret.key),puzzle:makePuzzle(secret.key,book,seed)};
}
export const nestReady=s=>s.lit&&s.aided;
export function detailLines(s,i){
    const a=s.answer,reader=i===s.reader,finder=i===s.finder,t=s.secret;
    switch(s.phase){
        case 'answerPin':return [];
        case 'answerGuess':
            if(s.asked)return reader?['dTell',s.guessWhy===undefined?'dWhy':'dClose']:['dShow','mRemember'];
            if(s.guessPart!==undefined)return reader?['dWhy','dClose']:['yourGuess','dShow'];
            return reader?['dWhich','dClue']:['yourGuess',s.hint?hintFor(a):'mRemember'];
        case 'answerRecall':
            if(s.flipped)return reader?[detailWords(a.moment)[1-a.pin.part],'dMine']:['dWhich','dWhy'];
            if(reader)return s.guessPart===a.pin.part&&s.guessWhy===a.pin.why?['dMine','dWhy']:['dWhy','dMine'];
            return [detailWords(a.moment)[a.pin.part],reasons[a.pin.why]];
        case 'answerOffer':return i===s.inviter?['cWho','hHow']:['aYes','maybeNext'];
        case 'answerSearch':
            if(!s.following)return i===s.inviter?['dFollow','dWho']:['dNew','maybeNext'];
            return finder?['aWhere',s.miss?'dClue':'dWho']:[whereLine(t),s.miss?'aWait':'dTurn'];
        case 'answerNest':
            return finder?['dGlow',s.miss?'dClue':'dWho']:['d'+cap(t.move),s.lit?'dLit':'dWho'];
        case 'answerWho':case 'answerWhy':return clueLines(s,i);
        case 'answerFind':return finder?['d'+cap(t.key),purposeLine(s.puzzle)]:[helpingLine(s.puzzle),s.previous?'hRemember':'hHow'];
        case 'answerBuild':case 'answerReunion':case 'answerThanks':return teamLines(s,i);
        case 'answerHelped':
            if(!s.remembering&&s.project?.scene){
                if(s.sent==='wTomorrow'&&s.speaker!==i)return ['wPromise','hTomorrow'];
                if(!finder&&s.sent!=='cLast')return ['wTomorrow',s.sent==='hSee'?'hTomorrow':helpedLine(s.puzzle)];
            }
            if(finder)return s.remembering?['cCome','cLast']:teamLines(s,i);
            if(s.lastVisit&&(s.remembering||s.sent==='cLast'))return [s.lastVisit.object==='kite'?'pFoundKite':'c'+cap(s.lastVisit.object),'dMeet'];
            return [helpedLine(s.puzzle),s.sent==='hSee'?'hTomorrow':'dMeet'];
    }
}
export function detailActions(s,i){
    const reader=i===s.reader,finder=i===s.finder;
    switch(s.phase){
        case 'answerPin':return ['part-0','part-1','why-0','why-1','why-2',...(readPin(s.draft)?['keepPin']:[]),'cancelPin',...(s.pin?['clearPin']:[])];
        case 'answerGuess':
            if(s.asked)return reader?['guessAgain']:['revealDetail'];
            if(!reader)return !s.hint&&s.guessPart===undefined?['giveHint']:[];
            return [...(s.guessPart===undefined?['tryDetail-0','tryDetail-1']:['tryWhy-0','tryWhy-1','tryWhy-2','guessAgain']),'tellMe'];
        case 'answerRecall':return reader?['readOn']:['flipMemory'];
        case 'answerOffer':return i===s.inviter?['decline']:['joinHelp','decline'];
        case 'answerSearch':
            if(!s.following)return i===s.inviter?['backEnding']:['followTracks','backEnding'];
            return finder?places.map(k=>'seek-'+k):['backEnding'];
        case 'answerNest':
            return finder?(s.aided?[]:moves):[...(s.lit?[]:['shine']),'backEnding'];
        case 'answerWho':case 'answerWhy':return clueActions(s,i);
        case 'answerBuild':case 'answerReunion':case 'answerThanks':return teamActions(s,i);
        case 'answerFind':case 'answerHelped':return finder?[...(s.phase==='answerFind'&&s.previous?['visitChild']:[]),'lookAgain',...(s.quick?[]:['backEnding']),'finish']:
            [...(s.phase==='answerFind'?['welcome']:s.lastVisit?['compareVisit']:[]),'tracks',s.kept?'plan':'makeSign'];
    }
}
export function stepDetail(s,i,id,paper,step,seed){
    const update=fields=>({...s,seat:i,sent:null,speaker:null,...fields});
    if(id==='pinDetail')return update({phase:'answerPin',draft:s.pin||{}});
    if(id==='keepPin'||id==='cancelPin'||id==='clearPin'){
        const pin=id==='keepPin'?readPin(s.draft):id==='cancelPin'?s.pin:undefined;
        return update({phase:'answerWrite',pin,draft:undefined});
    }
    if(id.startsWith('part-')||id.startsWith('why-'))return update({draft:{...s.draft,[id.split('-')[0]]:Number(id.at(-1))}});
    if(id==='giveHint')return update({hint:true});
    if(id.startsWith('tryDetail-'))return update({guessPart:Number(id.at(-1))});
    if(id.startsWith('tryWhy-'))return update({asked:true,guessWhy:Number(id.at(-1))});
    if(id==='guessAgain')return step('answerGuess');
    if(id==='tellMe')return update({asked:true});
    if(id==='revealDetail')return update({phase:'answerRecall'});
    if(id==='flipMemory')return update({flipped:!s.flipped});
    if(id==='readOn')return step('answerRead');
    if(id==='tracks'){
        return step('answerSearch',s.pendingCase?{...s.pendingCase,inviter:i}:startCase(s.answer,paper,seed,i));
    }
    if(id==='followTracks')return update({following:true});
    if(id.startsWith('seek-'))return update(id.slice(5)===s.secret.place?{phase:'answerNest',miss:false}:{miss:true});
    const assist=v=>update(nestReady({...s,...v})?{...v,...firstClues()}:v);
    if(id==='shine')return assist({lit:true});
    if(moves.includes(id)){
        if(id!==s.secret.move)return update({miss:true});
        if(id==='knock'&&!s.knocked)return update({knocked:true,miss:false});
        return assist({aided:true,miss:false});
    }
    if(id==='welcome'||id==='visitChild'||['answerBuild','answerReunion','answerThanks'].includes(s.phase))return stepTeam(s,i,id);
    if(id==='compareVisit')return update({remembering:!s.remembering});
    if(id==='backEnding'){
        const {secret,puzzle,finder,lastVisit,previous,weather,earlier,echo,from}=s;
        return step('answerRise',['answerFind','answerHelped'].includes(s.phase)?{}:{pendingCase:{secret,puzzle,finder,lastVisit,previous,weather,earlier,echo,from}});
    }
    if(id==='lookAgain'&&s.phase==='answerHelped')return update({remembering:false});
    if(id==='unveil'||id==='lookAgain')return update({phase:'answerFind'});
    if(['answerWho','answerWhy'].includes(s.phase))return update(chooseClue(s,i,id));
}
