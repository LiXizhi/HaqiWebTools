// Guesses belong to a single visit. A joint decision outlives it, even if
// the next visit ends before the pair offers to help.
import {animals,tools,objects} from './echo_clue_core.js';

import {hasWish,wishPart,wishIds,wishActions,wishLines,wishStep,laterWord} from './echo_wish_core.js';

const powers=['glow','wind'], targets=['egg','bud'];
const places=['bells','fireflies','spring'];
const seats=[0,1];
export const teamStops=['waitHelp','cancelHelp','reviseHelp','say:hWait','say:hInstead'];
export const teamTouchIds=['lend-glow','lend-wind','tend-egg','tend-bud','callChild','commitHelp',...wishIds];
export function readProjects(raw){
    const rows=[];
    if(Array.isArray(raw))for(const row of raw.slice(0,animals.length)){
        const {key,place,power,target,tool,object,leader}=row||{};
        if(animals.includes(key)&&!rows.some(r=>r.key===key)&&places.includes(place)&&powers.includes(power)&&
            targets.includes(target)&&tools.includes(tool)&&objects.includes(object)&&seats.includes(leader))
            rows.push({key,place,power,target,tool,object,leader,...wishPart(row)});
    }
    return rows;
}
export function keepProject(paper,s){
    const {key,place}=s.secret,{tool,object}=s.puzzle;
    const [row]=readProjects([{key,place,tool,object,leader:s.finder,...s.project}]);
    return row?{...paper,projects:[row,...readProjects(paper.projects).filter(p=>p.key!==key)]}:paper;
}
export const childOf=p=>p.target==='egg'?(p.power==='glow'?'firefly':'chick'):(p.power==='glow'?'star':'puff');
const born={firefly:'hFirefly',chick:'hChick',star:'hStar',puff:'hPuff'};
const gifts={firefly:'hLantern',chick:'hFeather',star:'hRain',puff:'hSeeds'};
const together=p=>!!(p.power&&p.target);
const build=(s,brought=false)=>({...s,phase:'answerBuild',brought,project:{power:null,target:null},readyPair:[false,false]});
function reunion(home,previous){
    const {key,place,tool,object,leader}=previous;
    return {phase:'answerReunion',paired:true,hand:false,kept:home.kept,home,previous,secret:{key,place},
        puzzle:{tool,object},finder:leader,calls:[false,false]};
}
export function teamActions(s,i){
    const finder=i===s.finder;
    if(s.phase==='answerBuild'){
        if(s.votes)return wishActions(s,i);
        const choices=finder?['lend-glow','lend-wind']:['tend-egg','tend-bud'];
        if(together(s.project))choices.push('discussWish');
        return [...choices,'cancelHelp'];
    }
    if(s.phase==='answerReunion'){
        return [...(s.calls[i]?[]:['callChild']),...(finder&&s.home.projects?.length>1?['olderChild']:[]),'backVisit'];
    }
    if(s.phase==='answerThanks'){
        return finder?['backVisit','replayThanks']:[...(s.home.phase==='answerFind'?['bringChild']:[]),s.kept?'plan':'makeSign','finish'];
    }
}
export function teamLines(s,i){
    const finder=i===s.finder;
    if(s.phase==='answerBuild'){
        if(s.votes)return wishLines(s,i);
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
        return [finder?'hWhich':'hPower',remembered];
    }
    if(s.phase==='answerThanks')return finder?[gifts[childOf(s.previous)],'hSee']:[hasWish(s.previous)?'wNow':'hGrown','hTomorrow'];
}
export function stepTeam(s,i,id){
    const enter=fields=>({...fields,seat:i,sent:null,speaker:null});
    const change=fields=>enter({...s,...fields});
    if(id==='visitChild')return enter(reunion(s,s.phase==='answerDesk'?s.projects[0]:s.previous));
    if(id==='welcome')return enter(build(s));
    if(id==='backVisit')return {...s.home,seat:i,sent:null,speaker:null};
    if(id==='olderChild'){
        const rows=s.home.projects,idx=rows.findIndex(r=>r.key===s.previous.key);
        return enter(reunion(s.home,rows[(idx+1)%rows.length]));
    }
    if(id==='bringChild')return {...build(s.home,true),seat:i,sent:null,speaker:null};
    if(id==='replayThanks')return change({});
    if(id==='callChild'){
        const calls=seats.map(n=>n===i||s.calls[n]);
        return change({calls,phase:calls.every(Boolean)?'answerThanks':'answerReunion'});
    }
    if(s.phase!=='answerBuild')return;
    if(id==='discussWish'||id==='reviseHelp'||wishIds.includes(id))return wishStep(s,i,id);
    if(id==='cancelHelp'){
        const {project,readyPair,brought,votes,...found}=s;
        return {...found,phase:'answerFind',seat:i,sent:null,speaker:null};
    }
    if(id==='waitHelp')return change({readyPair:[false,false]});
    if(id==='commitHelp'){
        const readyPair=seats.map(n=>n===i||s.readyPair[n]);
        return change({readyPair,phase:readyPair.every(Boolean)?'answerHelped':'answerBuild',remembering:false});
    }
    const field=i===s.finder?'power':'target',value=id.slice(5);
    if(value===s.project[field])return s;
    return change({project:{...s.project,[field]:value},readyPair:[false,false]});
}
