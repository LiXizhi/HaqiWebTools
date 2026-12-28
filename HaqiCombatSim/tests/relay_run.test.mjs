import test from 'node:test';
import assert from 'node:assert/strict';
import {beginRelay,relayCost,relaySteps,relayMove,relayWeather} from '../js/relay_run_core.js';

const weather=Object.keys(relayWeather);
const sample={seed:91,fromType:'gust',type:'flood',mode:'bank',stage:1,level:1};

// Exercise the player's actual movements, independent of the generation solver.
// Stop at the first arrival of each kind, never walk through the gate.
function paths(board){
    const queue=[board],seen=new Map();
    let win,collect;
    while(queue.length){
        queue.sort((a,b)=>b.energy-a.energy);
        const state=queue.shift();
        if(state.result){
            if(!state.result.won)continue;
            if(state.star)collect??=state;
            else win??=state;
            if(collect&&win)break;
            continue;
        }
        const key=state.pos+(state.star?20:0);
        if(seen.has(key))continue;
        seen.set(key,state.energy);
        for(const i of relaySteps(state))queue.push(relayMove(state,i));
    }
    return {win,collect};
}

test('relay valleys have separate reachable direct and costlier star routes, including free tile cycles',()=>{
    for(const fromType of weather)for(const type of weather)for(const mode of ['bank','deep','guide']){
        for(let seed=0;seed<40;seed++){
            const state=beginRelay({seed,fromType,type,mode});
            const {win,collect}=paths(state);
            assert.ok(win&&collect,JSON.stringify({seed,fromType,type,mode}));
            assert.ok(win.energy>collect.energy);
            assert.equal(collect.energy,Number(mode==='bank'));
            assert.equal(collect.result.star,true);
            assert.equal(win.result.star,false);
            assert.equal(state.tiles.filter(t=>t==='rock').length,mode==='deep'?4:3);
            assert.equal(state.tiles.filter(t=>t==='paw').length,mode==='guide'?2:0);
            if(fromType==='glow')assert.ok(state.entry>=15&&state.goal<5);
            else assert.equal(state.entry%5,fromType==='gust'?4:0);
        }
    }
});
test('the previous star and a finished source grant one shared step, independent of bank',()=>{
    for(const stage of [1,2,3])for(const bright of [false,true]){
        const options={...sample,stage,bright};
        const board=beginRelay(options);
        assert.deepEqual(beginRelay(options),board);
        assert.equal(paths(board).collect.energy,1+Number(stage===3||bright));
    }
    assert.throws(()=>beginRelay({...sample,mode:'unknown'}));
    assert.throws(()=>beginRelay({...sample,fromType:'__proto__'}));
    const valley=seed=>beginRelay({...sample,seed}).tiles;
    assert.notDeepEqual(valley(3),valley(4));
});
test('a star changes every weather cost at once and the knot restores the prior terrain exactly once',()=>{
    for(const type of weather){
        const s=beginRelay({...sample,type});
        const tile=s.tiles.indexOf('weather');
        const atStar=relaySteps({...s,pos:s.prize})[0];
        const before={...s,pos:atStar};
        const next=relayMove(before,s.prize);
        assert.equal(relayCost(before,tile),type==='glow'?3:2);
        assert.equal(relayCost(next,tile),type==='flood'?1:0);
        assert.ok(next.star&&!before.star);
        const back=relayMove(next,'undo');
        assert.deepEqual(back,{...before,knots:0});
        const again=relayMove(back,s.prize);
        assert.equal(relayMove(again,'undo'),again);
    }
});
test('no horizontal wrap or non-neighbor jump, exact last step wins only at the gate, no result replay',()=>{
    const s=beginRelay(sample);
    const edge={...s,pos:4};
    assert.ok(!relaySteps(edge).includes(5));
    for(const bad of [s.goal,s.pos,s.tiles.indexOf('rock'),-1,20,{},'undo','1'])assert.equal(relayMove(s,bad),s);
    const end={...s,pos:relaySteps({...s,pos:s.goal})[0],energy:1};
    const landed=relayMove(end,s.goal);
    assert.equal(landed.result.won,true);
    assert.equal(landed.energy,0);
    const lost=relayMove({...s,pos:relaySteps({...s,pos:s.prize})[0],energy:1},s.prize);
    assert.deepEqual([lost.result.won,lost.result.star],[false,false]);
    for(const done of [landed,lost]){
        assert.deepEqual(relaySteps(done),[]);
        assert.equal(relayMove(done,'undo'),done);
        assert.equal(relayMove(done,0),done);
    }
});
