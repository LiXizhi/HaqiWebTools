// The two signs describe a single visitor. Every row AND column contains
// each friend once, even after a replay changes the key to the tracks.
import {createRng} from './rng_core.js';
import {guestReading} from './echo_guest_stories_core.js';
import {leafBaskets} from './echo_leaf_stories_core.js';
import {lastCatch} from './echo_pace_core.js';

const seats=[0,1],three=[0,1,2];
const trace=three.map(n=>'crossTrace-'+n);
const guess=three.map(n=>'crossFriend-'+n);
const methods=seats.map(n=>'crossCare-'+n);
const put=(a,i,n)=>a.map((v,j)=>i===j?n:v);
const complete=a=>a.every(n=>n!=null);
export const guestTouches=[...trace,...guess,...methods,'crossReport','crossFollow','crossCarry'];
export function guestMap(seed){
    const rng=createRng(seed^0x42d8a171);
    const order=rng.shuffle([...three]),step=rng.int(1,2);
    return three.map(row=>three.map(col=>order[(row*step+col)%3]));
}
export function cleanCare(raw){
    if(!raw)return {};
    const {friend,want,plan,story,spot,sound}=raw;
    if(!Number.isInteger(story)||story<0||story>11||!seats.includes(plan)||
        ![friend,spot,sound].every(n=>three.includes(n))||guestReading(story,friend).want!==want)return {};
    return {care:{friend,want,plan,story,spot,sound}};
}
export const trailStart=s=>s.trail?{stage:s.trail.stage}:
    {stage:'trail',trail:{stage:'trail',signs:[null,null],told:[false,false],ideas:[null,null],ways:[null,null]}};
export const sameWay=t=>complete(t.ways)&&t.ways[0]===t.ways[1];
export function guestActions(s,i){
    const t=s.trail;
    if(s.stage==='trail')return t.signs[i]===null?trace:[];
    if(s.stage==='listen')return [...guess,...(t.told[i]?[]:['crossReport']),...(complete(t.ideas)?['crossFollow']:[])];
    if(s.stage==='care')return [...methods,...(sameWay(t)?['crossCarry']:[])];
    return null;
}
function report(s,i){
    return (i===s.cross.leaf.scout?'gSpot':'gSound')+s.trail.signs[i];
}
function signs(s){
    const i=s.cross.leaf.scout;
    return {spot:s.trail.signs[i],sound:s.trail.signs[1-i]};
}
export function guestLines(s,i){
    const t=s.trail,other=1-i,heard=s.speaker===other?s.sent:null;
    if(s.stage==='trail')return [];
    if(s.stage==='listen'){
        const ask=i===s.cross.leaf.scout?'gHear':'gWhere';
        const mine=t.ideas[i],theirs=t.ideas[other],idea=!complete(t.ideas)?'gWho':'gFor'+mine;
        const both=t.told.every(Boolean);
        const {spot,sound}=signs(s);
        if(heard==='gWhy'&&both)return ['gPair'+(spot*3+sound),idea];
        if(heard==='gWhy')return [t.told[i]?report(s,i):'gBoth',idea];
        if((heard==='gWhere'||heard==='gHear')&&t.told[i])return [report(s,i),idea];
        if(heard?.startsWith('gFor'))return ['gWhy',idea];
        if(heard?.startsWith('gPair'))return [idea,'gBoth'];
        if(theirs!=null&&mine!=null)return ['gWhy',idea];
        if(mine!=null)return [idea,both?'gBoth':ask];
        return [both?'gWho':ask,t.told[i]?report(s,i):'gBoth'];
    }
    if(s.stage==='care'){
        const mine=t.ways[i],theirs=t.ways[other],id=2*s.cross.care.want+mine;
        if(mine!=null&&heard==='gWhy')return ['gReason'+id,'gWay'+id];
        if(heard?.startsWith('gReason'))return ['gTry',mine==null?'gHelp':'gWay'+id];
        if(theirs!=null&&(heard?.startsWith('gWay')||mine==null))return ['gWhy',mine==null?'gHelp':'gWay'+id];
        if(mine!=null)return ['gWay'+id,theirs!=null?'gWhy':'gHelp'];
        const scout=i===s.cross.leaf.scout;
        if(!scout&&heard?.startsWith('gThought'))return ['gWhy','gHelp'];
        if(scout&&heard==='gWhy')return ['fSee'+s.cross.leaf.story,'gHelp'];
        if(scout&&s.hunch!=null&&s.hunch!==s.cross.care.want)return ['gHelp','gThought'+s.hunch];
        return ['gHelp','gBoth'];
    }
    return null;
}
export function guestStep(s,i,id){
    if(!guestActions(s,i)?.includes(id))return null;
    const {trail:t,cross:c}=s;
    const update=(fields,stage=s.stage)=>({...s,seat:i,sent:null,speaker:null,stage,trail:{...t,...fields,stage}});
    const n=Number(id.at(-1));
    if(trace.includes(id)){
        const next=put(t.signs,i,n);
        return update({signs:next},complete(next)?'listen':'trail');
    }
    if(id==='crossReport')return {...update({told:put(t.told,i,true)}),sent:report(s,i),speaker:i};
    if(guess.includes(id))return update({ideas:put(t.ideas,i,n)});
    if(id==='crossFollow'){
        const {spot,sound}=signs(s),friend=s.map[spot][sound],story=c.leaf.story;
        const {want}=guestReading(story,friend);
        const arrives=lastCatch(c.pace,c.starter)^Number(!leafBaskets[c.leaf.bag].includes(want));
        const care={friend,story,spot,sound,want,plan:null};
        return {...update({},'care'),cross:{...c,care,arrives,leaf:{...c.leaf,want}}};
    }
    if(methods.includes(id))return update({ways:put(t.ways,i,n)});
    if(id==='crossCarry')return {...update({},'guess'),cross:{...c,care:{...c.care,plan:t.ways[0]}}};
    return null;
}
