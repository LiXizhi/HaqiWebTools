import {test} from 'node:test';
import assert from 'node:assert/strict';
import {diveState} from '../js/lantern_dive_core.js';

const start=['pick','dive'];
const deep=(seed,...rest)=>diveState(seed,[...start,...rest]);
const positions=[0,1,2];
const read=state=>positions.filter(i=>i!==state.bubble&&state.clues.every(h=>h.exclude!==i));

test('pocket the shallow discovery or release it once, without changing the hidden caves',()=>{
    const first=diveState(0);
    assert.equal(first.phase,'shore');
    assert.deepEqual(first.options,[{action:'pick'}]);
    assert.equal(diveState(0,['pick']).phase,'decide');
    assert.equal(diveState(0,['pick','bank']).outcome,'safe');
    assert.equal(deep(0).phase,'depth');
    assert.equal(deep(0).air,5);
    assert.deepEqual(first.caves,deep(0).caves);
    assert.equal(deep(0,'bank'),null);
    assert.equal(diveState(0,['pick','bank','dive']),null);
});

test('seen clues suffice at every depth; echo, refill and direct routes occur',()=>{
    let direct=0,replenished=0,sonar=0;
    const orders=new Set();
    for(let seed=0;seed<1400;seed++){
        let v=deep(seed);
        assert.equal(v.clues.length,1);
        assert.deepEqual(v.caves.map(c=>c.cost).sort(),[1,2,4]);
        assert.equal(new Set(v.caves.map(c=>c.mark)).size,3);
        const moves=[];
        if(read(v).length!==1){
            moves.push('scan');
            v=deep(seed,...moves);
            assert.equal(v.air,3);
            sonar++;
        }else direct++;
        const left=read(v);
        assert.equal(left.length,1);
        const [goal]=left;
        orders.add([goal,v.bubble].join('/'));
        if(v.caves[goal].cost>=v.air){
            moves.push(String(v.bubble));
            v=deep(seed,...moves);
            assert.equal(v.reason,'refill');
            assert.equal(v.air,5);
            assert(!v.options.some(o=>o.action===String(v.bubble)));
            replenished++;
        }
        moves.push(String(goal));
        const end=deep(seed,...moves);
        assert.equal(end.outcome,'deep');
        assert(end.air>=1);
        assert.deepEqual(end.options,[]);
        assert.equal(deep(seed,...moves,'bank'),null);
        // The replay has to determine the same ending after another seed is used.
        deep(seed+17);
        assert.deepEqual(end,deep(seed,...moves));
    }
    assert(direct>400&&sonar>400&&replenished>100);
    assert.equal(orders.size,6);
});

test('a current is costly; depleted oxygen cannot be recovered by reusing a bubble',()=>{
    const failures=new Set();
    let sweptButBreathing=false;
    for(let seed=0;seed<120;seed++){
        const v=deep(seed,'scan');
        const current=v.clues.find(h=>h.exclude!==v.bubble).exclude;
        const failure=deep(seed,'scan',String(current));
        assert.equal(failure.outcome,'miss');
        assert.equal(failure.air,0);
        assert.deepEqual(failure.options,[]);
        failures.add(failure.reason);
        assert.equal(deep(seed,'scan',String(current),String(v.bubble)),null);
        assert.equal(deep(seed,String(v.bubble),String(v.bubble)),null);
        const against=deep(seed,String(current));
        if(against.air){
            sweptButBreathing=true;
            assert.equal(against.reason,'current');
            assert.equal(against.air,5-v.caves[current].cost-2);
            for(const next of against.options){
                assert.equal(deep(seed,String(current),next.action).outcome,'miss');
            }
        }
    }
    assert.deepEqual(failures,new Set(['swept','spent']));
    assert(sweptButBreathing);
});

test('invalid, stale or impossible histories have no dive state',()=>{
    for(const seed of [null,undefined,[],{},true,-1,0.3,4294967296,NaN])assert.equal(diveState(seed),null);
    for(const moves of [null,{},'pick',['dive'],['0'],['pick','scan'],['pick','pick'],
        [...start,2],[...start,'00'],[...start,'3'],[...start,'scan','scan'],
        [...start,'dive'],Array(10).fill('0')])assert.equal(diveState(4294967295,moves),null);
    assert.deepEqual(diveState(4294967295),diveState(4294967295,[]));
});
