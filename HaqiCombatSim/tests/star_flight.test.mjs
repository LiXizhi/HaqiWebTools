import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {startFlight,steerFlight,stepFlight,finishFlight,FLIGHT_WAVES,laneCenter} from '../js/star_flight_core.js';

const {trails}=JSON.parse(readFileSync(new URL('../data/adventure/star-trail.json',import.meta.url),'utf8'));
const track=trails[0];
const correct=(run,index)=>run.pilots[index].choices.indexOf(run.target);
function until(run,check,dt=.04) {
    const events=[];
    for(let i=0;i<1500&&!check();i++) events.push(...stepFlight(run,dt));
    assert.ok(check(),run.phase+' step '+run.step);
    return events;
}
function play(run,dt=.04) {
    const events=[];
    while(run.phase!=='won'){
        const step=run.step;
        for(const p of run.pilots) if(!p.auto&&!p.caught) {
            assert.ok(steerFlight(run,p.index,correct(run,p.index)));
        }
        events.push(...until(run,()=>run.step!==step,dt));
    }
    return events;
}

test('every course offers three distinct discoveries, a shuffled reprise and a mid-flight role swap',()=>{
    for (const trail of trails) for(let seed=1;seed<=16;seed++) {
        const run=startFlight(trail,seed,true);
        assert.deepEqual(run,startFlight(trail,seed,true));
        assert.equal(new Set(run.words).size,3);
        assert.deepEqual(new Set(run.targets.slice(3)),new Set(run.words));
        assert.notEqual(run.targets[2],run.targets[3]);
        while(run.phase!=='won') {
            assert.equal(run.target,run.targets[run.step]);
            const step=run.step;
            assert.equal(run.count,step<2?2:3);
            assert.notEqual(correct(run,0),correct(run,1));
            for(const p of run.pilots) {
                assert.equal(p.word,p.index===0?step>=3:step<3);
                assert.equal(new Set(p.choices).size,run.count);
                assert.equal(p.choices.filter(id=>id===run.target).length,1);
                assert.ok(steerFlight(run,p.index,correct(run,p.index)));
            }
            until(run,()=>run.step!==step,.12);
        }
    }
});

test('no time pressure until players steer, no idle wins, no automatic score and no catch-up on resume',()=>{
    for(const duo of [true,false]){
        const run=startFlight(track,31,duo);
        assert.deepEqual(stepFlight(run,0),[]);
        stepFlight(run,3600);
        assert.ok(run.time<=.121);
        for(let i=0;i<100;i++)stepFlight(run,.1);
        assert.equal(run.phase,'fall');
        assert.equal(run.score,0);
        assert.equal(run.pilots[0].progress,.68);
        assert.equal(run.pilots[1].caught,!duo);
        assert.equal(steerFlight(run,0,-1),false);
        assert.equal(steerFlight(run,0,.5),false);
        assert.equal(steerFlight(run,1,2),false);
        assert.equal(steerFlight(run,1,0),duo);
        assert.equal(finishFlight({},run,'early'),false);
    }
});

test('a missed catch replays one side only and brings the same word back next time',()=>{
    const run=startFlight(track,7,true);
    const first=run.target;
    steerFlight(run,0,1-correct(run,0));
    steerFlight(run,1,correct(run,1));
    const events=until(run,()=>run.errors);
    assert.equal(events.filter(e=>e.type==='catch').length,1);
    assert.equal(events.filter(e=>e.type==='miss').length,1);
    assert.equal(steerFlight(run,1,0),false);
    assert.equal(steerFlight(run,0,0),false);
    until(run,()=>!run.pilots[0].rest);
    assert.equal(run.pilots[0].selected,null);
    const result=play(run);
    const match=result.find(e=>e.type==='match');
    assert.deepEqual([match.together,match.assisted,match.attempts],[false,true,2]);
    assert.equal(run.sync,5);
    assert.equal(run.best,5);
    const state={};
    assert.ok(finishFlight(state,run,'full'));
    const entry=state.starTrails[track.id];
    assert.deepEqual(entry.review,[first]);
    const retry=startFlight(track,2,false,entry);
    assert.equal(retry.target,first);
    play(retry);
    assert.ok(finishFlight(state,retry,'again'));
    assert.deepEqual(state.starTrails[track.id].review,[]);
    assert.equal(state.starFlights[track.id].duo.trips,1);
    assert.equal(state.starFlights[track.id].solo.trips,1);
});

test('one bonus star per pilot survives repeated direction changes, independent of screen size',()=>{
    const run=startFlight(track,111,true);
    for(const p of run.pilots) {
        const bonus=p.gem===laneCenter(0,2)?0:1;
        steerFlight(run,p.index,bonus);
        until(run,()=>p.spark);
        for(const lane of [1-bonus,bonus]){
            steerFlight(run,p.index,lane);
            for(let i=0;i<4;i++) stepFlight(run,.1);
        }
    }
    assert.equal(run.stars,2);
    assert.equal(run.score,10);
});

test('simultaneous catches at different frame rates award one finish per game, and preserve other activities',()=>{
    for(const duo of [false,true]) {
        const state={starTrails:{[track.id]:{stickers:[track.items[0]],runs:5}}};
        let best=0;
        for(const dt of [1/120,1/60,.05,.1]) {
            const run=startFlight(track,914,duo);
            const events=play(run,dt);
            assert.equal(events.filter(e=>e.type==='match').length,FLIGHT_WAVES);
            assert.equal(events.filter(e=>e.type==='won').length,1);
            assert.equal(run.sync,duo?6:0);
            assert.equal(run.best,6);
            assert.equal(run.score,(duo?180:60)+42+5*run.stars);
            best ||= run.score;
            assert.equal(run.score,best);
            assert.deepEqual(stepFlight(run,1),[]);
            assert.equal(finishFlight(state,run,'trip'+dt),true);
            assert.equal(finishFlight(state,run,'trip'+dt),false);
        }
        const entry=state.starFlights[track.id][duo?'duo':'solo'];
        assert.equal(entry.best,best);
        assert.equal(entry.trips,4);
        assert.equal(state.starTrails[track.id].runs,5);
        assert.ok(state.starTrails[track.id].stickers.includes(track.items[0]));
    }
});
