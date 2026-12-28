// Both people decide which part of the scene comes true. No permanent
// answer is chosen by the seed or drawn on the map before either seals.
import {createRng} from './rng_core.js';
import {leafBaskets} from './echo_leaf_stories_core.js';
import {trailStart} from './echo_guest_core.js';
import {lastCatch} from './echo_pace_core.js';

const seats=[0,1];
const hide='crossHide-';
const offers=[0,1,2,3].map(n=>'crossOffer-'+n);
const share=['crossShare',...offers];
export const leafTouches=[...leafBaskets.map((_,n)=>hide+n),'crossPaths','crossChat','crossThink','crossUndo',...share];
export const leafSaying=id=>share.includes(id);
export function leafDeal(seed){
    const r=createRng(seed^0x5a4162f1);
    return {scout:r.int(0,1),stories:r.shuffle([0,3,6,9].map(n=>n+r.int(0,2))),
        baskets:r.shuffle([0,1,2,3,4,5])};
}
export const leafKept=(s,i)=>s.cross.leaf[i===s.cross.leaf.scout?'story':'bag']!=null;
export const leafChoices=(s,i)=>i===s.cross.leaf.scout?s.deal.stories:s.deal.baskets;
export const leafItem=leaf=>leaf.want??Math.floor(leaf.story/3);
export const leafPass=leaf=>!leafBaskets[leaf.bag].includes(leafItem(leaf));
export function leafActions(s,i){
    if(s.stage==='leaf')return leafKept(s,i)?[]:leafChoices(s,i).map((_,n)=>hide+n);
    if(s.stage!=='exchange')return null;
    if(s.thinking&&i===s.cross.leaf.scout)return [...offers,'crossUndo'];
    return ['crossShare',...(!s.cross.care&&s.cross.leaf.scout===i?['crossThink']:[]),'crossPaths'];
}
const word=(s,i)=>s.cross.leaf.scout===i?'fSee'+s.cross.leaf.story:'fBag'+s.cross.leaf.bag;
export function leafLines(s,i){
    if(s.stage==='leaf')return [];
    if(s.stage!=='exchange')return null;
    if(s.thinking&&i===s.cross.leaf.scout)return [];
    const other=1-i,heard=s.speaker===other?s.sent:null;
    const scout=i===s.cross.leaf.scout;
    if(heard==='fAgain'&&s.shared[i])return ['fSure',word(s,i)];
    if(heard==='fSure')return ['fWhere','fTry'];
    if(heard==='xWait')return ['pStay','fTry'];
    if(heard==='fFly'||heard==='fStay')return ['fTry','xWait'];
    if(heard==='fWhere')return ['fStay','fFly'];
    // Unspoken answers must never appear in quick replies or translation
    // buttons, including after a question. Only the owner can send one.
    if(s.cross.care){
        if(!heard&&s.shared[other])return ['fAgain',s.shared[i]?word(s,i):scout?'fInside':'fWhere'];
        if(!scout&&s.shared[i])return [word(s,i),'fWhere'];
        return [scout?'fInside':'fWhere',scout?'fWhere':'fTry'];
    }
    if(heard?.startsWith('fNeed'))return ['fWhy','fWhere'];
    if(heard?.startsWith('fSee'))return ['fWant',s.shared[i]?word(s,i):'fWhere'];
    if(heard?.startsWith('fBag'))return ['fWhere',s.shared[i]?word(s,i):'fAgain'];
    if(!heard&&s.shared[other])return ['fAgain',s.shared[i]?word(s,i):'fWhere'];
    if(scout)return ['fInside',s.shared[i]?word(s,i):'fWhere'];
    return ['fFind',s.shared[i]?word(s,i):'fWant'];
}
export function leafStep(s,i,id){
    if(id==='crossChat'&&s.stage==='guess'&&s.cross.leaf)
        return {...s,stage:'exchange',seat:i,sent:null,speaker:null,readyPair:[false,false]};
    if(!leafActions(s,i)?.includes(id))return null;
    const enter={...s,seat:i,sent:null,speaker:null};
    if(id==='crossPaths')return {...enter,...trailStart(s),thinking:false};
    if(id==='crossThink'||id==='crossUndo')return {...enter,thinking:id==='crossThink'};
    if(leafSaying(id)){
        const fact=id==='crossShare';
        return {...enter,speaker:i,sent:fact?word(s,i):'fNeed'+id.at(-1),
            hunch:fact?s.hunch:Number(id.at(-1)),
            shared:fact?seats.map(j=>i===j||s.shared[j]):s.shared,thinking:fact&&s.thinking};
    }
    const {cross}=s,field=i===cross.leaf.scout?'story':'bag';
    const leaf={...cross.leaf,[field]:leafChoices(s,i)[Number(id.slice(hide.length))]};
    if(leaf.story==null||leaf.bag==null)return {...enter,cross:{...cross,leaf}};
    const arrives=lastCatch(cross.pace,cross.starter)^Number(leafPass(leaf));
    return {...enter,stage:'exchange',deal:null,cross:{...cross,leaf,arrives},shared:[false,false]};
}
