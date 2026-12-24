// A co-operative detour. Each child can reveal one part of the puzzle,
// but the partner decides how to use it. No speech, typing or timer required.
import {nextDiscovery} from './echo_day_core.js';

const states=['tourOffer','scout','route','discover','rustle','surprise','present'];
export const exploring=s=>states.includes(s.phase);
export const sharedDiscovery=s=>['scout','rustle','surprise','present'].includes(s.phase);
export function tourTarget(s){
    if(['route','tourOffer'].includes(s.phase))return null;
    return s.phase==='scout'?'spring':s.place;
}
export function tourLines(s,owner){
    const lead=s.lead===owner;
    switch(s.phase){
        case 'tourOffer':return ['leadWay',s.source?'followGift':'maybeNext'];
        case 'scout':
            if(lead)return [...(s.seen[0]?[s.site==='bells'?'bell':'tree']:[]),'tryWhat'];
            return [...(s.seen[1]?[s.trick+'It']:[]),'whereNext'];
        case 'route':return ['whereNext','again'];
        case 'discover':return s.miss?['tryAgain','again']:['tryWhat'];
        case 'rustle':return lead?['guessWhat']:['showMe'];
        case 'surprise':
            if(lead)return [s.kind,['giveSun','giveDrop'].includes(s.sent)?'yesPlease':s.remembered?'remembers':'favorite'];
            return ['giveSun','giveDrop'];
        case 'present':
            if(s.visitingGift)return [lead?'favorite':'together',owner===s.visitingGift.owner?'mFromYou':'mRemember'];
            if(lead)return ['oneMore','favorite'];
            return ['together','maybeNext'];
    }
}
export function tourActions(s,owner){
    const lead=s.lead===owner;
    switch(s.phase){
        case 'tourOffer':return [...(s.source?['giftPath']:[]),'joinTour','decline'];
        case 'scout':return lead?['readSite']:['readTrick',...(s.seen.every(Boolean)?['chooseRoute']:[])];
        case 'route':return ['fireflies','bells','checkClues'];
        case 'discover':return ['tapIt','blowIt','splashIt','checkClues','changeRoute'];
        case 'rustle':return lead?[]:['uncover'];
        case 'surprise':return lead?['replay']:['sun','drop'];
        case 'present':return [...(s.visitingGift?.owner===owner?['bringAlong']:[]),
            ...(lead?['giftPath','another',s.kept?'plan':'makeSign']:['replay','finish'])];
    }
}
export function beginTour(s,owner){
    return {phase:'tourOffer',seat:1-owner,paired:true,hand:false,received:s.sent==='exploreNext'||s.sent==='oneMore'?s.sent:null,
        sent:null,speaker:null,kept:s.kept,shape:s.kept?.shape,count:s.kept?.count};
}
export function tourStep(s,owner,action,book,seed){
    const change=(phase,seat,fields)=>({...s,phase,seat,...fields,sent:null,speaker:null,received:null});
    const lead=s.lead;
    if(action==='decline'||action==='finish')return null;
    if(action==='joinTour')return change('scout',book?.lead===1?1:0,{...nextDiscovery(book,seed),source:null,returning:false});
    if(action==='makeSign')return change('shape',0,{count:0,shape:null});
    if(action==='checkClues')return change('scout',lead,{miss:null,place:null});
    if(action==='chooseRoute'||action==='changeRoute')return change('route',1-lead,{miss:null,place:null});
    if(action==='readSite'||action==='readTrick')return change('scout',owner,{seen:[s.seen[0]||action==='readSite',s.seen[1]||action==='readTrick']});
    if(action==='fireflies'||action==='bells')return change('discover',lead,{place:action});
    if(action==='replay')return change(s.phase,owner);
    if(action==='uncover')return change('surprise',lead);
    if(action==='sun'||action==='drop')return change('present',owner,{gift:action});
    if(s.phase==='discover'){
        const miss=s.site!==s.place?'place':s.trick+'It'!==action?'trick':null;
        return change(miss?'discover':'rustle',lead,{miss,attempt:action,...(miss==='place'?{detour:true}:{})});
    }
    return s;
}
