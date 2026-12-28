import {crossSpeech} from './echo_cross_core.js';
import {answerPhase,answerActions,answerLines,answerTarget,stepAnswer,canAnswer} from './echo_answer_core.js';
import {beginTour,exploring,sharedDiscovery,tourActions,tourLines,tourStep,tourTarget} from './echo_discovery_core.js';
import {advanceTrail,inviteTrail,onTrail,sharedTrail,trailActions,trailFromBook,trailLines} from './echo_gift_core.js';

import {letterReady,paperActions,paperLines,paperPhase,sharedPaper,stepPaper} from './echo_pocket_core.js';
import {memoryPhase,sharedMemory,memoryTarget,memoryLines,memoryActions,stepMemory,returningGift} from './echo_memory_core.js';

// A phone between two players. Public actions belong to the left or right
// seat, even when the other player just spoke. Only the three private scenes
// need a cover. The old pass-and-play mode keeps its original handoffs.
export function sideEntry(s) {
    if(s.hand)return [];
    if(s.phase==='invite')return [...(s.date&&s.kept?['meet']:[]),...(letterReady(s)?['checkNotes']:[]),...(s.hasAnswers?['answers']:[]),...(s.pendingTrail?['giftPath']:[]),'quickHelp','side','roam',...(s.hasAlbum?['memories']:[]),...(s.promise?['manageDay']:[])];
    return s.phase==='offer'?['sideMail']:[];
}
export function sideCover(s) {
    return s.paired && ['watch','reeds','compose'].includes(s.phase);
}
export function openSides(s) {
    return s.paired&&!s.hand&&((answerPhase(s)&&!['answerWrite','answerPin'].includes(s.phase))||sharedMemory(s)||sharedPaper(s)||sharedDiscovery(s)||sharedTrail(s)||['leaf','return','shore','meeting','weave','bridge'].includes(s.phase));
}
export function sideTarget(s) {
    if(answerPhase(s))return answerTarget(s);
    if(memoryPhase(s))return memoryTarget(s);
    if(paperPhase(s))return sharedPaper(s)&&s.phase!=='noteDesk'?s.place:null;
    if(onTrail(s))return sharedTrail(s)?s.place:null;
    if(exploring(s))return tourTarget(s);
    switch(s.phase){
        case 'saveDay':case 'savedDay':case 'manageDay':case 'forgetDay':return null;
        case 'plan':case 'proposal':case 'booked':case 'meetInvite':return null;
        case 'meeting':case 'weave':case 'bridge':return s.place;
    }
}
const otherSpot=place=>place==='bells'?'fireflies':'bells';
export function sideLines(s,owner) {
    if(answerPhase(s))return answerLines(s,owner);
    if(memoryPhase(s))return memoryLines(s,owner);
    if(paperPhase(s))return paperLines(s,owner);
    if(onTrail(s))return trailLines(s,owner);
    if(exploring(s))return tourLines(s,owner);
    const keeper=owner===s.keeper;
    switch(s.phase){
        case 'leaf':return keeper?['see']:['spots','wait'];
        case 'return':return keeper?['howMany']:[];
        case 'shore':
            if(s.holds?.[owner])return ['ready'];
            if(s.boat&&s.light)return keeper?['togetherNow','wait']:['go','wait'];
            return [(keeper?s.light:s.boat)?'ready':(keeper?s.boat:s.light)?'got':'need','wait'];
        case 'hint':return []; // The writer decides whether to make an answer public.
        case 'plan':return ['meetTree','meetBell'];
        case 'proposal':return ['seeYou',s.place==='bells'?'otherTree':'otherBell','later'];
        case 'booked':return ['meetTomorrow'];
        case 'saveDay':return ['tomorrowYes','maybeNext'];
        case 'savedDay':return ['tomorrowYes'];
        case 'meetInvite':return [s.arrived?'welcomeBack':'turn','later'];
        case 'meeting':return s.arrived?[owner===0?'welcomeBack':'missedYou']:[owner===0?'here':'foundYou'];
        case 'weave':return [owner===0?'go':'togetherNow'];
        case 'bridge':return [owner===0?'lookUp':'beautiful',...(s.guest?[owner===0?'ourGift':'remembers']:[])];
    }
}
export function sideActions(s,owner) {
    if(answerPhase(s))return answerActions(s,owner);
    if(memoryPhase(s)||paperPhase(s)){
        const list=memoryPhase(s)?memoryActions(s,owner):paperActions(s,owner);
        return canAnswer(s,owner)?['writeAnswer',...list]:list;
    }
    if(onTrail(s))return trailActions(s,owner);
    if(exploring(s))return tourActions(s,owner);
    const keeper=owner===s.keeper;
    switch(s.phase){
        case 'leaf':return keeper?['inspect']:['carry'];
        case 'return':return keeper?[]:['follow','replay'];
        case 'shore':return [keeper?(s.light?'dark':'light'):(s.boat?'lift':'boat'),
            ...(s.holds?.[owner]?['resumeBoat']:!s.holds?.some(Boolean)&&s.light&&s.boat&&!keeper?['sail']:[])];
        case 'hint':return s.sent?['tell','erase']:['answer','tell'];
        case 'sign':case 'thanks':return null; // Also offer the original actions.
        case 'plan':return ['fireflies','bells','leave'];
        case 'proposal':return ['agreeMeet','counter','decline'];
        case 'booked':return ['askDay','finish'];
        case 'saveDay':return ['keepDay','noDay'];
        case 'savedDay':return ['checkNotes','finish'];
        case 'manageDay':return [...(!s.arrived&&!s.waiting?['checkNotes']:[]),'finish','cancelDay'];
        case 'forgetDay':return ['forget','finish'];
        case 'meetInvite':return ['attend','decline'];
        case 'meeting':return owner===0?['warm']:['cool'];
        case 'weave':return owner===0?[s.warm?'dimWarm':'warm',...(s.warm&&s.cool?['link']:[])]:[s.cool?'dimCool':'cool'];
        case 'bridge':return owner===0?[...(s.answerDue||s.projects?.length?['answers']:[]),...(s.guest?['giftPath']:[]),'plan','finish']:[...(letterReady(s)?['checkNotes']:[]),'roam','replay'];
    }
}
export function sideSay(s,owner,id) {
    const state={...s,sent:id,speaker:owner};
    // A spoken Wait! is a real veto. Saying "ready" never launches a boat.
    if(s.phase==='shore'&&id==='wait')state.holds=[0,1].map(n=>n===owner||!!s.holds?.[n]);
    if(s.phase==='answerBuild'&&['hWait','hInstead'].includes(id))state.readyPair=[false,false];
    if(s.phase==='answerCross'){
        if(id==='xWait')state.readyPair=[false,false];
        else Object.assign(state,crossSpeech(s,owner,id));
    }
    return state;
}
export function sideStep(s,owner,action,options={}) {
    if(action==='quickHelp'||action==='answers'||action==='writeAnswer'||answerPhase(s)&&action!=='plan')return stepAnswer(s,owner,action,options);
    if(action==='memories'||action==='recallGift'||action==='bringAlong'||memoryPhase(s))return stepMemory(s,owner,action,options);
    const {book,seed,day,history}=options;
    const next=(phase,seat,fields={})=>({...s,paired:true,phase,seat,hand:false,received:null,sent:null,speaker:null,...fields});
    if(action==='side'||action==='sideMail')return next(action==='side'?'accept':'acceptPost',1,{received:s.sent});
    if(action==='giftPath')return inviteTrail(s,owner);
    if(action==='roam'||action==='another')return {...beginTour(s,owner),
        source:trailFromBook(book,s.kept,history),returning:!!history?.waiting};
    if(action==='followPaper'||action==='checkNotes'||paperPhase(s))return stepPaper(s,owner,action,options);
    if(onTrail(s))return advanceTrail(s,owner,action,{seed,history});
    if(action==='manageDay')return next('manageDay',owner,{place:s.promise.place});
    if(action==='meet')return next('meetInvite',1,{place:s.date,shape:s.kept.shape,count:s.kept.count,
        guest:s.arrived?s.promise?.guest:null});
    if(action==='plan'){
        const {shape,count}=['thanks','answerRise','answerFind','answerHelped','answerThanks','answerCross'].includes(s.phase)?s.kept:s;
        return {phase:'plan',paired:true,seat:owner,kept:{shape,count,complete:true},shape,count,
            hand:false,sent:null,received:null,nextGuest:s.nextGuest||s.guest};
    }
    if(exploring(s)){
        const tour=tourStep(s,owner,action,book,seed);
        if(action==='sun'||action==='drop'){
            const visitingGift=returningGift(options.paper?.keepsakes,s.kind,book?.round?.length);
            if(visitingGift)return {...tour,visitingGift};
        }
        return tour;
    }
    switch(s.phase){
        case 'booked':return action==='askDay'?next('saveDay',1-owner,{day,received:s.sent}):null;
        case 'saveDay':return action==='keepDay'?next('savedDay',1-owner,{received:s.sent}):next('booked',1-owner);
        case 'savedDay':return null;
        case 'manageDay':return action==='cancelDay'?next('forgetDay',owner):null;
        case 'forgetDay':return null;
        case 'leaf':if(action==='inspect')return {...s,inspect:true};break;
        case 'shore':
            if(action==='resumeBoat')return next('shore',owner,{holds:s.holds.map((held,n)=>n!==owner&&held)});
            if(action==='sail')return next('sail',owner);
            return next('shore',owner,{[owner===s.keeper?'light':'boat']:action==='light'||action==='boat'});
        case 'hint':
            if(action==='answer'){
                const point=s.packet.place;
                const word=s.place===point && s.received==='which'?s.packet.side:point==='bells'?'bell':'tree';
                return next('hint',owner,{received:s.received,sent:word,speaker:owner});
            }
            break;
        case 'plan':
            if(action==='leave')return null;
            return next('proposal',1-owner,{place:action,received:s.sent===(action==='bells'?'meetBell':'meetTree')?s.sent:null});
        case 'proposal':
            if(action==='decline')return null;
            if(action==='counter'){
                const place=otherSpot(s.place);
                return next('proposal',1-owner,{place,received:s.sent===(place==='bells'?'otherBell':'otherTree')?s.sent:null});
            }
            return next('booked',owner,{date:s.place,received:s.sent==='seeYou'?s.sent:null});
        case 'meetInvite':return action==='decline'?null:next('meeting',0,{warm:false,cool:false});
        case 'meeting':case 'weave':
            if(action==='link')return next('bridge',0);
            return next('weave',owner,{[owner===0?'warm':'cool']:action==='warm'||action==='cool'});
        case 'bridge':
            if(action==='replay')return next('bridge',owner);
            return null;
    }
}
// Never make the map reveal the writer's answer on a shared screen.
export function sidePass(before,next) {
    if(!next||!before.paired)return next;
    const enter=before.phase!==next.phase;
    if(!enter&&!next.hand)return next;
    const editing=next.phase==='compose'&&['hide','fold'].includes(before.phase);
    return {...next,paired:true,hand:!!(enter&&!editing&&sideCover(next)),speaker:null};
}
