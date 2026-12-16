import {createRng} from './rng_core.js';
import {normalizeLearningAnswer} from './learning_language_core.js';

export const COMPASS={
    north:{x:0,y:-1,arrow:'↑'},east:{x:1,y:0,arrow:'→'},
    south:{x:0,y:1,arrow:'↓'},west:{x:-1,y:0,arrow:'←'},
};

const directions=Object.keys(COMPASS);
export const POND_STEPS=directions.length*2;

export function startPond(seed) {
    const rng=createRng(seed);
    const lead=rng.shuffle([...directions]),tell=rng.shuffle([...directions]);
    if (tell[0]===lead[0] || tell[0]===lead.at(-1)) {
        const i=tell.findIndex(id=>id!==lead[0] && id!==lead.at(-1));
        [tell[0],tell[i]]=[tell[i],tell[0]];
    }
    // Each permutation ends in the centre. Any prefix is at most one
    // cell away on either axis, so all four choices are always possible.
    return {seed,path:lead.concat(tell),x:2,y:2,step:0,mistakes:0,help:false,clean:0,spells:0};
}

export function pondRound(run) {
    if (run.step===POND_STEPS) return {phase:'won'};
    const target=run.path[run.step];
    const pads=directions.map(id=>({id,x:run.x+COMPASS[id].x,y:run.y+COMPASS[id].y}));
    const words=createRng(run.seed+run.step*17).shuffle([...directions]);
    return {target,pads,words,phase:run.step<directions.length?'jump':'tell'};
}

export function pondAnswer(pond,run,language,text) {
    const {target,phase}=pondRound(run);
    if (phase!=='tell' || typeof text!=='string' || !text.trim()) return null;
    const value=normalizeLearningAnswer(text,language);
    return pond[target][language].slice(0,2).some(option=>normalizeLearningAnswer(option,language)===value) ? target : 'miss';
}

export function hopPond(run,id,typed=false) {
    const {target,phase}=pondRound(run);
    if (phase==='won' || (typed && phase!=='tell') || (!Object.hasOwn(COMPASS,id) && !(typed && id==='miss'))) return run;
    if (id!==target) {
        const mistakes=run.mistakes+1;
        return {...run,mistakes,help:run.help || mistakes>=2};
    }
    const delta=COMPASS[id];
    return {...run,x:run.x+delta.x,y:run.y+delta.y,step:run.step+1,
        clean:run.clean+Number(!run.help && !run.mistakes && run.step>0),
        spells:run.spells+Number(typed),mistakes:0,help:false};
}

export function finishPond(state,run,receipt) {
    if (run.step!==POND_STEPS || !receipt || state.starPond?.id===receipt) return false;
    const previous=state.starPond;
    state.starPond={id:receipt,trips:(previous?.trips||0)+1,best:Math.max(previous?.best||0,run.clean)};
    return true;
}

// A short straight walk can trigger a line. Ignore teleports, small
// changes and diagonals instead of claiming a misleading direction.
export function directionWalk(from,to) {
    const dx=to.x-from.x,dy=to.y-from.y;
    const x=Math.abs(dx),y=Math.abs(dy);
    if (x>180 || y>180) return 'reset';
    if (x>=45 && x>y*1.6) return dx>0?'east':'west';
    if (y>=45 && y>x*1.6) return dy>0?'south':'north';
    return x+y>118?'reset':null;
}
