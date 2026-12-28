// Guesses belong to a single visit. A joint decision outlives it, even if
// the next visit ends before the pair offers to help.
import {askAboutPage,keepsakeOf,pagesFor,reminisce} from './echo_keepsake_core.js';
export {readProjects,keepProject} from './echo_keepsake_core.js';

import {hasWish,wishIds,wishActions,wishLines,wishStep,laterWord} from './echo_wish_core.js';

const seats=[0,1];
export const teamStops=['waitHelp','cancelHelp','reviseHelp','say:hWait','say:hInstead'];
export const teamTouchIds=['lend-glow','lend-wind','tend-egg','tend-bud','lookBack','lookAhead','callChild','commitHelp',...wishIds];
export const childOf=p=>p.target==='egg'?(p.power==='glow'?'firefly':'chick'):(p.power==='glow'?'star':'puff');
const born={firefly:'hFirefly',chick:'hChick',star:'hStar',puff:'hPuff'};
const gifts={firefly:'hLantern',chick:'hFeather',star:'hRain',puff:'hSeeds'};
const together=p=>!!(p.power&&p.target);
const build=(s,brought=false)=>({...s,phase:'answerBuild',brought,project:{power:null,target:null},readyPair:[false,false]});
function reunion(home,previous,page=0){
    const {key,place,tool,object,leader}=previous;
    const total=pagesFor(home,key).length;
    return {phase:'answerReunion',paired:true,hand:false,kept:home.kept,home,previous,page,total,secret:{key,place},
        puzzle:{tool,object},finder:leader,calls:[false,false]};
}
export function teamActions(s,i){
    const finder=i===s.finder;
    if(s.phase==='answerBuild'){
        if(s.votes)return wishActions(s,i);
        const choices=finder?['lend-glow','lend-wind']:['tend-egg','tend-bud'];
        if(s.echo&&!(finder?s.seenThen:s.seenNow))choices.unshift(finder?'lookBack':'lookAhead');
        if(together(s.project))choices.push('discussWish');
        return [...choices,'cancelHelp'];
    }
    if(s.phase==='answerReunion'){
        return [...(s.calls[i]?[]:['callChild']),...(!finder&&s.total>1?['earlierPlan']:[]),
            ...(finder&&s.home.projects?.length>1?['olderChild']:[]),'backVisit'];
    }
    if(s.phase==='answerThanks'){
        const next=s.home.phase==='answerFind'?['bringChild']:keepsakeOf(s.previous)?['resumeStory']:[];
        return finder?['backVisit','replayThanks']:[...next,s.kept?'plan':'makeSign','finish'];
    }
}
export function teamLines(s,i){
    const finder=i===s.finder;
    if(s.phase==='answerBuild'){
        if(s.votes)return wishLines(s,i);
        const memory=s.echo&&reminisce(s,i);
        if(memory)return memory;
        const {power,target}=s.project;
        const mine=finder?power:target,other=finder?target:power;
        const suggest=finder?(power==='wind'?'hWind':'hLight'):(target==='bud'?'hBud':'hEgg');
        if(!mine)return [finder?'hWho':'hHow',other?'hLike':s.brought?'hSame':'hChoose'];
        if(!other)return [suggest,finder?'hWho':'hHow'];
        // A suggestion to the other person never operates their controls.
        const alternative=finder?(target==='egg'?'hBud':'hEgg'):(power==='wind'?'hLight':'hWind');
        const replied=s.speaker===1-i;
        const response=s.sent==='hInstead'?'hChange':s.sent==='hLike'?'hReady':s.sent==='hReady'?'hTogether':
            ['hLight','hWind','hEgg','hBud'].includes(s.sent)?'hLike':suggest;
        return [replied?response:suggest,alternative];
    }
    if(s.phase==='answerHelped')return finder?[born[childOf(s.project)],s.lastVisit?'cLast':'hSee']:['hTomorrow','dMeet'];
    if(s.phase==='answerReunion'){
        const p=s.previous;
        const remembered=finder?(p.power==='glow'?'hUsedLight':'hUsedWind'):(p.target==='egg'?'hSavedEgg':'hSavedBud');
        if(s.calls[1-i])return ['hHere',hasWish(p)?laterWord(p):remembered];
        if(s.calls[i])return ['hCall',hasWish(p)?'wRemember':'hGrown'];
        return askAboutPage(s,i)||[finder?'hWhich':'hPower',remembered];
    }
    if(s.phase==='answerThanks'){
        if(s.speaker===1-i&&s.sent==='kNext')return ['kMeet','maybeNext'];
        return finder?[gifts[childOf(s.previous)],s.previous.echo||s.page?'kNext':'hSee']:
            [hasWish(s.previous)?'wNow':'hGrown',s.previous.echo||s.page?'kNext':'hTomorrow'];
    }
}
export function stepTeam(s,i,id){
    const enter=fields=>({...fields,seat:i,sent:null,speaker:null});
    const change=fields=>enter({...s,...fields});
    if(id==='visitChild')return enter(reunion(s,s.phase==='answerDesk'?s.projects[0]:s.previous));
    if(id==='welcome')return enter(build(s));
    if(id==='backVisit')return {...s.home,seat:i,sent:null,speaker:null};
    if(id==='earlierPlan'){
        const rows=pagesFor(s.home,s.previous.key),page=(s.page+1)%rows.length;
        return enter(reunion(s.home,rows[page],page));
    }
    if(id==='olderChild'){
        const rows=s.home.projects,idx=rows.findIndex(r=>r.key===s.previous.key);
        return enter(reunion(s.home,rows[(idx+1)%rows.length]));
    }
    if(id==='bringChild')return enter(build({...s.home,helper:s.previous},true));
    if(id==='resumeStory'){
        const {previous,secret,puzzle,kept}=s;
        return enter(build({paired:true,hand:false,quick:true,previous,kept,secret,puzzle,returnTo:s,
            finder:1-s.finder,weather:previous.scene,echo:keepsakeOf(previous),from:previous.key},true));
    }
    if(id==='replayThanks')return change({});
    if(id==='callChild'){
        const calls=seats.map(n=>n===i||s.calls[n]);
        return change({calls,phase:calls.every(Boolean)?'answerThanks':'answerReunion'});
    }
    if(s.phase!=='answerBuild')return;
    // Peeking while the other player is asking something should leave the
    // question and its answers on screen. Only an actual choice replaces it.
    if(id==='lookBack'||id==='lookAhead')return {...s,seat:i,[id==='lookBack'?'seenThen':'seenNow']:true};
    if(id==='discussWish'||id==='reviseHelp'||wishIds.includes(id))return wishStep(s,i,id);
    if(id==='cancelHelp'){
        if(s.returnTo)return enter(s.returnTo);
        const {project,readyPair,brought,votes,helper,seenThen,seenNow,...found}=s;
        return {...found,phase:'answerFind',seat:i,sent:null,speaker:null};
    }
    if(id==='waitHelp')return change({readyPair:[false,false]});
    if(id==='commitHelp'){
        const readyPair=seats.map(n=>n===i||s.readyPair[n]);
        return change({readyPair,phase:readyPair.every(Boolean)?'answerHelped':'answerBuild',remembering:false});
    }
    const field=i===s.finder?'power':'target',value=id.slice(5);
    if(value===s.project[field])return s;
    const noticed=s.echo?{[i===s.finder?'seenThen':'seenNow']:true}:{};
    return change({...noticed,project:{...s.project,[field]:value},readyPair:[false,false]});
}
