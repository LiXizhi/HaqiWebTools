import test from 'node:test';
import assert from 'node:assert/strict';
import {createFirebirdTrail,routeKey,routeLength} from '../js/firebird_trail_core.js';
const origin={x:0,y:0};
function leg(t,id,len=1700){
    const current=t.start('npc:'+id,origin,len);
    t.advance({x:108,y:0});
    return current;
}
test('Only a real long route generates a request, ignoring it leaves travel intact',()=>{
    assert.equal(routeKey({kind:'portal',id:3}),null);
    assert.equal(routeKey({kind:'encounter',id:'crab'}),'encounter:crab');
    assert.equal(routeLength(origin,[{x:0,y:450},{x:400,y:450}]),850);
    const t=createFirebirdTrail();
    assert.equal(leg(t,2,200).shown,false);
    t.close(true);
    assert.equal(leg(t,1).shown,true);
    assert.equal(t.pace(),1);
    t.close(true);
    assert.equal(t.count,0);
    assert.equal(leg(t,2).stop,null);
    assert.ok(t.pace()>1);
    t.close();
    assert.equal(t.pace(),1);
});
test('One leg cannot double count on missed taps, rerouting, stopping, or teleporting',()=>{
    const t=createFirebirdTrail();
    const a=t.start('npc:1',origin,950);
    assert.equal(t.pick(a,'water'),false);
    t.advance({x:101,y:0});
    assert.equal(t.pick(a,'berry'),false);
    assert.equal(a.wrong,'berry');
    assert.ok(t.pick(a,'water'));
    assert.ok(t.pace()>1);
    assert.equal(t.pick(a,'water'),false);
    t.close();
    assert.equal(leg(t,1).stop,null);
    assert.equal(t.pick(a,'water'),false);
    const b=leg(t,2);
    t.advance({x:800,y:0});
    assert.equal(t.current,null);
    assert.equal(t.pick(b,'berry'),false);
    assert.equal(t.count,1);
});
test('Short trips on familiar roads and mounts stay quiet without losing a clue',()=>{
    const t=createFirebirdTrail();
    leg(t,1,240);
    t.close(true);
    assert.equal(leg(t,1,940).stop,null);
    assert.ok(t.pace()>1);
    t.close(true);
    assert.equal(t.start('npc:2',origin,1010,290).stop,null);
    t.close(true);
    assert.equal(leg(t,3,1600).stop.steps[0],'water');
    assert.equal(t.count,0);
});
test('an escort after reload does not restart the earlier optional lessons or consume one',()=>{
    const t=createFirebirdTrail();
    assert.equal(t.start('npc:30511',{x:0,y:0},2200,210,true).stop,null);
    t.close(true);
    assert.equal(t.start('npc:30517',{x:0,y:0},2200,210).stop.progress,0);
    assert.equal(t.count,0);
});
test('Three outings alternate simple and ordered choices, with quiet routes in between',()=>{
    const t=createFirebirdTrail();
    for(let i=0;i<9;i++){
        const a=leg(t,i);
        assert.equal(a.stop.progress,i%3);
        if(a.stop.steps.length>1){
            assert.equal(t.pick(a,a.stop.steps[1]),false);
            assert.equal(a.stepsDone,0);
        }
        for(const id of a.stop.steps)assert.ok(t.pick(a,id));
        assert.equal(t.count,i+1);
        t.close(true);
        if(i%3===2){
            const next=leg(t,100+i);
            assert.equal(next.stop,null);
            assert.equal(next.carryWind,true);
            assert.equal(t.pace(),1.48);
            t.close(true);
            assert.equal(t.pace(),1);
        }
    }
    assert.equal(leg(t,555).stop,null);
    assert.ok(t.pace()>1);
    assert.equal(createFirebirdTrail().count,0);
});

test('An ignored request cannot earn a tailwind, and the reward cannot shorten a fork',()=>{
    const t=createFirebirdTrail();
    leg(t,0);t.close(true);
    assert.equal(leg(t,1).carryWind,false);
    assert.equal(t.pace(),1);
    t.close(true);
    for(let i=2;i<=4;i++){
        const a=leg(t,i);
        for(const step of a.stop.steps)assert.ok(t.pick(a,step));
        t.close(true);
    }
    assert.equal(t.count,3);
    const fork=t.start('npc:6',origin,1700,210,false,null,()=>true);
    assert.equal(fork.carryWind,false);
    assert.ok(fork.stop.fork);
    assert.equal(t.pace(),1);
});
