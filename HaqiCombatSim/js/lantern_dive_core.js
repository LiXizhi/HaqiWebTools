// Only the expedition seed and actions are saved. Reopening a cave or
// repeating a click from the previous page cannot refill the tank.
import {createRng,hashSeed} from './rng_core.js';
import {beginGlide,flyRay,rayMood,sailFor} from './ray_core.js';

const full=5;
const sites=['coral','grass','shell'];
const keys=['0','1','2'];

export function diveState(seed,moves=[]){
    if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||!Array.isArray(moves)||moves.length>11)return null;
    const rng=createRng(hashSeed('ferry-dive/'+seed));
    const prices=rng.shuffle([1,2,4]);
    const caves=rng.shuffle([...sites]).map((mark,i)=>({mark,cost:prices[i]}));
    const [prize,bubble,current]=rng.shuffle([0,1,2]);
    const order=rng.shuffle([current,bubble]);
    // Different witnesses can describe a cave by landmark, depth or bearing.
    // Either way these two clues together single out the treasure. Sometimes
    // the visible bubbles already resolve the first clue without a sonar ping.
    const hints=order.map(exclude=>{
        const modes=['mark','cost'];
        if(exclude!==1)modes.push('side');
        if(caves[exclude].cost!==2)modes.push('range');
        return {exclude,mode:rng.pick(modes)};
    });
    let outcome=null,phase='shore',air=full,scanned=false,reason='';
    const visited=[];
    const sail=sailFor(seed);
    const mood=()=>visited.includes(current)?'gone':rayMood(sail,scanned,visited.includes(bubble),moves[2]==='scan');
    let glide=null;
    function finish(result,why){
        outcome=result;
        phase='done';
        reason=why;
    }
    function actions(){
        if(phase==='shore')return ['pick'];
        if(phase==='decide')return ['bank','dive'];
        if(phase==='glide')return keys.filter(k=>flyRay(glide,Number(k))).map(k=>'f'+k);
        if(phase==='escort')return keys.filter(k=>Number(k)!==bubble).map(k=>'r'+k);
        if(phase!=='depth')return [];
        const allowed=keys.filter(k=>!visited.includes(Number(k)));
        if(!scanned&&air>2)allowed.push('scan');
        if(mood()==='ready'&&air>caves[current].cost)allowed.push('ride');
        return allowed;
    }
    for(const m of moves){
        if(!actions().includes(m))return null;
        if(m==='pick')phase='decide';
        else if(m==='bank')finish('safe','bank');
        else if(m==='dive')phase='depth';
        else if(m==='ride')phase='escort';
        else if(m[0]==='r'){
            const i=Number(m[1]);
            air=Math.max(0,air-caves[i].cost);
            if(!air)finish('miss','spent');
            else if(i!==current)finish('miss','still');
            else{
                phase='glide';
                glide=beginGlide(seed,air);
                reason='ride';
            }
        }else if(m[0]==='f'){
            glide=flyRay(glide,Number(m[1]));
            air=glide.air;
            if(!air)finish('miss','reef');
            else if(glide.adrift)finish('miss','blocked');
            else if(glide.trail.length>glide.columns.length)finish('ray',glide.lane===0?'shallow':'deep');
        }else if(m==='scan'){
            scanned=true;
            air-=2;
            reason='scan';
        }else{
            const i=Number(m);
            visited.push(i);
            air=Math.max(0,air-caves[i].cost);
            if(!air)finish('miss','spent');
            else if(i===prize)finish('deep','found');
            else if(i===bubble){
                air=full;
                reason='refill';
            }else{
                air=Math.max(0,air-2);
                if(!air)finish('miss','swept');
                else reason='current';
            }
        }
    }
    // A ripple compares the two unmarked caves. It is only visible from
    // the ray's back. It never reveals an extra clue for a normal dive.
    const ripple=phase==='escort'?(caves[current].cost>caves[prize].cost?'far':'near'):null;
    return {phase,outcome,reason,air,caves,bubble,visited,scanned,glide,sail,mood:mood(),ripple,
        clues:hints.slice(0,scanned?2:1),options:actions().map(action=>({action}))};
}
