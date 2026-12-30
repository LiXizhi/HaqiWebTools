// The ray moves with the current. A change of lane costs a breath before
// reaching a bubble. No real-time deadline or hidden tiles on this route.
import {createRng,hashSeed} from './rng_core.js';

export const sails=['call','hush','foam'];
export function sailFor(seed){
    return createRng(hashSeed('sails/'+seed)).pick(sails);
}
export function rayMood(sail,scanned,refill,firstScan){
    if(sail==='hush')return scanned||refill?'gone':'ready';
    if(sail==='foam')return scanned?'gone':refill?'ready':'waiting';
    return firstScan?'ready':refill?'gone':'waiting';
}
const exits=['shallow','rock','deep'];
const lanes=[0,1,2];
export function glideStep({lane,air},row,tile){
    if(!lanes.includes(row)||Math.abs(lane-row)>1||tile==='rock')return null;
    const left=air-Number(lane!==row);
    const next=left<=0?0:tile==='foam'?Math.min(5,left+2):tile==='swirl'?Math.max(0,left-2):left;
    return {lane:row,air:next};
}
function paths(columns,step,state,found){
    if(!state||!state.air)return false;
    if(step===columns.length){found.add(state.lane);return true;}
    let open=false;
    for(const row of lanes){
        const next=glideStep(state,row,columns[step][row]);
        if(paths(columns,step+1,next,found))open=true;
        // A tempting pocket of air can draw the swimmer into a blind inlet.
        else if(next&&next.air>=state.air)found.add('inlet');
    }
    return open;
}
function course(seed,air){
    const rng=createRng(hashSeed('shoal/'+seed));
    // A bubble on the centre line makes even a one-breath arrival playable.
    // Check both beaches rather than generating a decorative dead end.
    const inlet=rng.int(0,2)!==0;
    for(let i=0;i<48;i++){
        const first=rng.shuffle(['foam','flat',rng.pick(['rock','swirl','foam'])]);
        if(air===1)first[1]='foam';
        const turn=rng.shuffle([rng.pick(['swirl','rock','foam']),rng.pick(['foam','flat']),rng.pick(['flat','rock','swirl'])]);
        const gap=rng.shuffle([rng.pick(['flat','foam']),rng.pick(['rock','swirl']),rng.pick(['swirl','rock'])]);
        const narrows=rng.shuffle([rng.pick(['foam','flat']),rng.pick(['rock','swirl']),'rock']);
        const cols=[first,turn,narrows,gap,exits];
        const found=new Set();
        paths(cols,0,{lane:1,air},found);
        if(found.has(0)&&found.has(2)&&(!inlet||i>32||found.has('inlet')))return cols;
    }
    return [['rock','foam','swirl'],['flat','foam','flat'],['flat','flat','rock'],['flat','swirl','flat'],exits];
}
export function beginGlide(seed,air){
    return {lane:1,air,columns:course(seed,air),trail:[1]};
}
export function flyRay(glide,row){
    const {columns,trail}=glide;
    const column=columns[trail.length-1];
    if(!column||!glide.air)return null;
    const next=glideStep(glide,row,column[row]);
    if(!next)return null;
    const coming=columns[trail.length];
    const adrift=coming&&!lanes.some(lane=>glideStep(next,lane,coming[lane]));
    return {...next,columns,trail:[...trail,row],adrift:!!adrift};
}
