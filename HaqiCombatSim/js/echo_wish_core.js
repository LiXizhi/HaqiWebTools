// A visit offers two good things to do. Picking the order is a separate
// agreement from the two contributions, and from speaking about them.
import {createRng} from './rng_core.js';

export const wishScenes=['fog','rain','heat'];
export const wishIds=['prefer-0','prefer-1'];
export const hasWish=p=>wishScenes.includes(p?.scene)&&[0,1].includes(p.first);

export function nextWeather(projects,key,seed){
    // No reroll on "wait", changing contributions or returning to the reveal.
    // Show all three situations before a repeat. A returning visitor and
    // the last completed plan should both get a different situation.
    const past=projects.filter(hasWish);
    const old=past.find(p=>p.key===key);
    const unseen=wishScenes.filter(k=>!past.some(p=>p.scene===k));
    const available=wishScenes.filter(k=>k!==past[0]?.scene&&k!==old?.scene);
    const unplayed=available.filter(k=>!past.find(p=>p.scene===k)?.echo);
    const pool=unseen.length?unseen:unplayed.length?unplayed:available;
    return createRng(seed^0x2ae58d67).pick(pool);
}

export const sameWish=s=>s.votes?.[0]!=null&&s.votes[0]===s.votes[1];
export function wishActions(s,i){
    return [...wishIds,...(sameWish(s)?[s.readyPair[i]?'waitHelp':'commitHelp']:[]),'reviseHelp'];
}
const word=(scene,n,end)=>'w'+scene[0].toUpperCase()+scene.slice(1)+n+end;
export const laterWord=p=>word(p.echo||p.scene,1-p.first,'Pick');
export function wishLines(s,i){
    const mine=s.votes[i],other=s.votes[1-i],heard=s.speaker===1-i?s.sent:null;
    const line=(n,key)=>word(s.echo||s.weather,n,key);
    if(s.readyPair[i])return ['hReady','hWait'];
    if(s.readyPair[1-i])return ['hTogether','hInstead'];
    if(heard==='hInstead')return ['hChange','wYou'];
    if(mine!=null&&heard===line(mine,'Why'))return [line(mine,'A'),line(mine,'B')];
    if(other==null)return mine==null?['wFirst','wYou']:[line(mine,'Pick'),'wYou'];
    const reason=heard===line(other,'A')||heard===line(other,'B');
    if(mine==null||mine!==other)return [reason?'wOkay':line(other,'Why'),mine==null?'wOther':line(mine,'Pick')];
    return [reason?'wOkay':line(other,'Why'),'hReady'];
}
export function wishStep(s,i,id){
    const {power,target}=s.project;
    const reset={seat:i,sent:null,speaker:null,readyPair:[false,false]};
    if(id==='reviseHelp'){
        const {votes,...base}=s;
        return {...base,...reset,project:{power,target}};
    }
    const votes=id==='discussWish'?[null,null]:s.votes.slice();
    if(id!=='discussWish'){
        const choice=wishIds.indexOf(id);
        if(votes[i]===choice)return s;
        votes[i]=choice;
    }
    const first=votes.includes(null)?votes.find(n=>n!=null)??null:votes[0]===votes[1]?votes[0]:null;
    const past=s.echo?{echo:s.echo,from:s.from}:{};
    return {...s,...reset,votes,project:{power,target,scene:s.weather,first,...past}};
}
