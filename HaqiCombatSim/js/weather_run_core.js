// Weather encounters run on a local clock. The panel owns the clock and supplies
// the last displayed frame on a tap. No inventory or world mutations here.
import {createRng, hashSeed} from './rng_core.js';

const resultText = {
    flood:['跳过最后一块岩石，到了对岸。','踩进了急流，被浪花推回岸边。'],
    gust:['最后一颗星也落进了伞兜。','没接住星星，滑翔翼落回了山脚。'],
    glow:['蘑菇全亮了，林间出现一条小路。','惊动了小萤火虫，树林暗了下来。'],
};
const different = (rng, last) => last == null ? rng.int(0,2) : (last + rng.int(1,2)) % 3;

export function beginRun({type, seed, depth, level=0, rare=false, kind, variant}, reduced=false) {
    if(!Object.hasOwn(resultText,type))throw Error('未知的天气变化');
    const deep = depth===2;
    const rng = createRng(hashSeed([type,seed,depth,rare].join('/')));
    const steps = [];
    let prev;
    if(type==='gust'){
        let from = 2;
        for(let i=0; i<(deep?5:4); ++i){
            const options = [];
            for(let launch=0; launch<5; ++launch){
                for(const wind of deep?[-2,-1,1,2]:[-1,1]){
                    const target = launch + wind;
                    if(target>=0 && target<5 && launch!==from && target!==from)options.push({from,wind,target});
                }
            }
            const step=rng.pick(options);
            steps.push(step);
            from=step.target;
        }
    }else{
        const lengths = type==='glow'?(deep?[4,5]:[3,4]):[deep?6:5];
        for(const count of lengths){
            const path=[];
            for(let j=0; j<count; ++j)path.push(prev=different(rng,prev));
            if(type==='glow')steps.push(path);
            else steps.push(...path);
        }
    }
    return {type,rare,kind,variant,deep,steps,assisted:level>=3,reduced,shields:level>=1?1:0,
        index:0,part:0,lane:2,phase:type==='glow'?'ready':'act',result:null};
}

export function runFrame(s,elapsed) {
    if(s.phase==='done')return {};
    const step=s.steps[s.index];
    if(s.type==='flood'){
        // The same outcrop resurfaces. A missed wave costs time, not a life.
        const wait=s.deep?960:1050, clear=(s.deep?1120:1470)+(s.assisted?860:0);
        const t=s.reduced?wait:elapsed%(wait+clear);
        return {target:step,open:t>=wait,expires:s.reduced?1:Math.min(1,1-(t-wait)/clear)};
    }
    if(s.type==='glow'){
        const beat=s.reduced?765:650;
        const n=Math.floor(elapsed/beat);
        if(s.phase==='watch')return n>=step.length?{ready:true}:{light:step[n],n};
        return {light:s.phase==='act'&&s.assisted?step[s.part]:undefined};
    }
    return {...step,landing:s.lane+step.wind};
}

function advance(s) {
    if(s.index+1===s.steps.length)return {...s,phase:'done',result:{won:true,reason:resultText[s.type][0]}};
    const index=s.index+1;
    return {...s,index,lane:s.steps[index].from??2,part:0,phase:s.type==='glow'?'ready':'act'};
}
function misstep(s) {
    if(s.shields)return {...s,shields:s.shields-1};
    return {...s,phase:'done',result:{won:false,reason:resultText[s.type][1]}};
}

export function runAction(s,action,elapsed) {
    if(s.result)return s;
    const f=runFrame(s,elapsed);
    if(s.phase==='watch')return f.ready&&action==='listen'?{...s,phase:'act'}:s;
    if(s.type==='glow'&&action==='show')return {...s,phase:'watch',part:0};
    if(s.phase!=='act')return s;
    if(s.type==='gust'){
        if(action==='launch')return f.landing===f.target?advance(s):misstep(s);
        if(action!=='left'&&action!=='right')return s;
        const lane=s.lane+(action==='left'?-1:1);
        return lane<0||lane>4?s:{...s,lane};
    }
    if(!Number.isInteger(action)||action<0||action>2)return s;
    if(s.type==='flood')return f.open&&action===f.target?advance(s):misstep(s);
    const path=s.steps[s.index];
    if(action!==path[s.part])return misstep(s);
    return s.part+1===path.length?advance(s):{...s,part:s.part+1};
}
