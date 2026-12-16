// Two independent gliders share one word. The normalized simulation is
// independent of viewport pixels, input devices and rendering speed.
import {createRng} from './rng_core.js';
import {startTrail, WISHES} from './star_trail_core.js';

export const FLIGHT_WAVES = WISHES*2;
export const laneCenter = (index,count)=>(index+.5)/count;

export function startFlight(trail,seed,duo,album) {
    const order=startTrail(trail,seed,'solo',album?.review,album?.stickers).order;
    const words=order.slice(0,WISHES);
    const reprise=createRng(seed+701).shuffle([...words]);
    if (reprise[0]===words.at(-1)) reprise.push(reprise.shift());
    const run={
        trail,seed,duo,words,targets:[...words,...reprise],
        phase:'fall',time:0,step:0,streak:0,best:0,score:0,sync:0,
        missed:[],stars:0,pilots:[],
    };
    setWave(run);
    return run;
}

function setWave(run) {
    const {step,seed,trail,duo}=run;
    const rng=createRng(seed+37+step*5729);
    const count=step<2?2:3;
    const target=run.targets[step];
    const other=rng.shuffle(trail.items.filter(id=>id!==target)).slice(0,count-1);
    const slots=rng.shuffle(Array.from({length:count},(_,i)=>i));
    run.target=target;
    run.phase='fall';
    run.count=count;
    run.duration=step<2 ? 4.8 : step<4 ? 4.15 : 3.7;
    run.assisted=step===0;
    run.errors=0;
    run.pilots=slots.slice(0,2).map((slot,index)=>{
        const choices=rng.shuffle([...other]);
        choices.splice(slot,0,target);
        const gemIndex=rng.int(0,count-1);
        return {
            index,choices,word:(index===1)!==(step>=WISHES),
            x:run.pilots[index]?.x??.5,v:0,selected:null,progress:0,caught:false,
            time:0,rest:0,wrong:null,auto:!duo&&index===1,
            gem:laneCenter(gemIndex,count),spark:false,
        };
    });
}

export function steerFlight(run, player, lane) {
    const p=run.pilots[player];
    if (run.phase!=='fall'||!p||p.auto||p.caught||p.rest>0||!Number.isInteger(lane)||lane<0||lane>=run.count) return false;
    p.selected=lane;
    return true;
}

function fly(run,p,dt,events) {
    if (p.caught) return;
    if (p.rest>0) {
        p.rest=Math.max(0,p.rest-dt);
        if (!p.rest) {
            p.wrong=null;
            p.progress=.18;
            p.selected=null;
            events.push({type:'retry',player:p.index});
        }
        return;
    }
    if (p.auto && p.progress>.37) p.selected=p.choices.indexOf(run.target);
    // Hold the row just above an indecisive player. Once they steer, it
    // completes its descent. A missed row only replays on the affected side.
    p.progress=Math.min(p.selected===null ? .68 : 1,p.progress+dt/run.duration);
    const destination=p.selected===null?p.x:laneCenter(p.selected,run.count);
    const acceleration=(destination-p.x)*165-23*p.v;
    p.v+=acceleration*dt;
    p.x=Math.min(.94,Math.max(.06,p.x+p.v*dt));
    if (p.selected!==null && !p.auto && !p.spark && p.progress<.71 && Math.abs(p.x-p.gem)<.055) {
        p.spark=true;run.stars++;run.score+=5;
        events.push({type:'spark',player:p.index});
    }
    if (p.progress<1) return;
    const landing=Math.floor(p.x*run.count);
    const caught=p.choices[landing];
    p.time=run.time;
    if (caught===run.target) {
        p.caught=true;
        if (!p.auto) run.score+=10;
        events.push({type:'catch',player:p.index});
    } else {
        p.rest=1.12;
        p.wrong=caught;
        run.streak=0;
        run.errors++;
        run.assisted=true;
        if(!run.missed.includes(run.target)) run.missed.push(run.target);
        events.push({type:'miss',player:p.index,id:caught});
    }
}

function advance(run,dt,events) {
    run.time+=dt;
    if (run.phase==='celebrate') {
        run.rest-=dt;
        if (run.rest<=0) {
            run.step++;
            if (run.step>=FLIGHT_WAVES) {
                run.phase='won';
                events.push({type:'won'});
            } else {
                setWave(run);
                events.push({type:'wave'});
            }
        }
        return;
    }
    for (const p of run.pilots) fly(run,p,dt,events);
    if (!run.pilots.every(p=>p.caught)) return;
    const together=run.duo && Math.abs(run.pilots[0].time-run.pilots[1].time)<.42 && !run.errors;
    if (together) { run.sync++; run.score+=10; }
    if (!run.errors) run.streak++;
    run.best=Math.max(run.best,run.streak);
    run.score+=run.streak*2;
    run.phase='celebrate';
    run.rest=run.step===WISHES-1 ? 2.45 : 1.7;
    events.push({type:'match',target:run.target,step:run.step,together,assisted:run.assisted,attempts:run.errors+1});
}

// Only this simulation owns the mutable run. Pause/resume never catches up
// hidden tab time or rewards more than one contact in a stalled frame.
export function stepFlight(run,elapsed) {
    const events=[];
    if (!(elapsed>0)||run.phase==='won') return events;
    let remaining=Math.min(elapsed,.12);
    while(remaining>1e-7 && run.phase!=='won') {
        const dt=Math.min(remaining,1/120);
        advance(run,dt,events);
        remaining-=dt;
    }
    return events;
}

export function finishFlight(state,run,id) {
    if (run.phase!=='won') return false;
    const key=run.trail.id, mode=run.duo?'duo':'solo';
    const record=(state.starFlights??={})[key]??={};
    if (record[mode]?.id===id) return false;
    record[mode]={id,trips:(record[mode]?.trips||0)+1,best:Math.max(record[mode]?.best||0,run.score)};
    const album=state.starTrails??={};
    const previous=album[key]||{};
    const review=(previous.review||[]).filter(item=>!run.words.includes(item));
    album[key]={...previous,stickers:[...new Set([...(previous.stickers||[]),...run.words])],review:[...review,...run.missed]};
    return true;
}
