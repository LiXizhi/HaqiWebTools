import test from 'node:test';
import assert from 'node:assert/strict';
import {beginRun,runFrame,runAction} from '../js/weather_run_core.js';

const types=['glow','flood','gust'];
const knobs={depth:2,seed:87,rare:true};

test('weather runs reproduce all cues by seed, stay solvable, and have absorbing outcomes',()=>{
    for(const type of types){
        const bank=new Set();
        for(let seed=1;seed<=120;seed++){
            const options={type,depth:seed%2+1,rare:seed%3===1,seed,level:seed%5};
            let s=beginRun(options);
            assert.deepEqual(s,beginRun(options));
            bank.add(JSON.stringify(s.steps));
            let stages=0;
            while(!s.result){
                if(type==='gust'){
                    const {landing,target,wind}=runFrame(s,0);
                    assert.notEqual(landing,target,'must steer at least once');
                    assert.ok(target>=0&&target<=4);
                    assert.ok(Math.abs(wind)<=options.depth);
                    let n=0;
                    while(s.lane+wind!==target){
                        s=runAction(s,landing<target?'right':'left',0);
                        assert.ok(++n<=4);
                    }
                    s=runAction(s,'launch',0);
                }
                if(type==='glow'){
                    const sequence=[];
                    s=runAction(s,'show',0);
                    for(let ms=0;ms<4000;ms+=50){
                        const cue=runFrame(s,ms);
                        if(cue.ready)break;
                        if(sequence.at(-1)!==cue.light)sequence.push(cue.light);
                    }
                    assert.deepEqual(sequence,s.steps[s.index]);
                    s=runAction(s,'listen',4000);
                    for(const slot of sequence)s=runAction(s,slot,0);
                }
                if(type==='flood'){
                    const cue=runFrame(s,1150);
                    assert.ok(cue.open);
                    s=runAction(s,cue.target,1150);
                }
                assert.ok(++stages<=6);
            }
            assert.equal(stages,s.steps.length);
            assert.equal(s.result.won,true);
            assert.ok(s.result.reason.length>2);
            assert.equal(runAction(s,'show',0),s);
        }
        assert.ok(bank.size>40);
    }
});

test('one safety knot per run absorbs only the first error, even in the second stage',()=>{
    for(const type of types){
        for(const level of [0,1,2,3,4]){
            let s=beginRun({...knobs,type,level});
            if(type==='glow')s=runAction(runAction(s,'show',0),'listen',6000);
            const miss=type==='glow'?(s.steps[0][0]+1)%3:type==='gust'?'launch':s.steps[0];
            let next=runAction(s,miss,0);
            if(level>=1){
                assert.equal(next.result,null);
                assert.equal(next.shields,0);
                assert.deepEqual(next.steps,s.steps);
                next=runAction(next,miss,0);
            }
            assert.equal(next.result.won,false);
            assert.equal(runAction(next,0,9999),next);
        }
    }
});

test('a receding wave reveals the right stone, returns when missed, and level three extends the clear window',()=>{
    const s=beginRun({...knobs,type:'flood'});
    const trained=beginRun({...knobs,type:'flood',level:3});
    const quiet=beginRun({...knobs,type:'flood'},true);
    assert.equal(runFrame(s,0).open,false);
    for(const ms of [0,1111,5000,8800])assert.equal(runFrame(quiet,ms).open,true);
    assert.ok(runFrame(s,1350).expires>runFrame(s,1550).expires);
    assert.equal(runFrame(s,2280).open,false);
    assert.equal(runFrame(trained,2280).open,true);
    assert.equal(runFrame(s,3350).open,true);
    assert.equal(runAction(s,(s.steps[0]+1)%3,1350).result.won,false);
    assert.equal(runAction(s,'launch',0),s);
    assert.equal(runAction(s,-1,0),s);
});

test('fireflies replay without skipping a step, ignore early guesses and assist only trained players',()=>{
    for(const level of [0,1,3]){
        let s=beginRun({...knobs,type:'glow',level},true);
        assert.equal(runAction(s,s.steps[0][0],0),s);
        s=runAction(s,'show',0);
        assert.equal(runAction(s,'listen',200),s);
        assert.equal(runAction(s,s.steps[0][0],200),s);
        assert.equal(runFrame(s,200).light,s.steps[0][0]);
        s=runAction(s,'listen',3800);
        assert.equal(runFrame(s,500).light,level===3?s.steps[0][0]:undefined);
        s=runAction(s,s.steps[0][0],0);
        assert.equal(s.part,1);
        s=runAction(s,'show',0);
        assert.equal(s.part,0);
        assert.equal(s.phase,'watch');
        assert.equal(s.shields,level>0?1:0);
    }
});

test('wind never carries a launch through the opposite edge or picks a sixth column',()=>{
    let s=beginRun({...knobs,type:'gust'});
    const {target,wind}=runFrame(s,0);
    for(let i=0;i<10;i++)s=runAction(s,'left',0);
    assert.equal(s.lane,0);
    assert.equal(runFrame(s,0).landing,wind);
    assert.equal(runFrame(s,0).target,target);
    for(let i=0;i<10;i++)s=runAction(s,'right',0);
    assert.equal(s.lane,4);
    assert.equal(runFrame(s,0).landing,4+wind);
    assert.throws(()=>beginRun({...knobs,type:'drought'}));
})
