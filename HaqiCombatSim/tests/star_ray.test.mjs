import test from 'node:test';
import assert from 'node:assert/strict';
import {diveState} from '../js/lantern_dive_core.js';
import {hashSeed} from '../js/rng_core.js';
import {beginGlide,flyRay} from '../js/ray_core.js';

const start=['pick','dive'];
const can=(s,action)=>s.options.some(x=>x.action===action);
const paths=(g,route=[],out=[])=>{
    if(g.trail.length===6){
        out.push(route);
        return out;
    }
    for(const i of [0,1,2]){
        const f=flyRay(g,i);
        if(f&&f.air&&!f.adrift)paths(f,route.concat('f'+i),out);
    }
    return out;
};
test('only the right approach invites a ray, and the current is deducible before choosing the cave',()=>{
    const all=new Set(),patterns=new Set();
    for(let i=0;i<360;i++){
        const seed=hashSeed('cove-test/'+i);
        const go=(...steps)=>diveState(seed,[...start,...steps]);
        const {sail,bubble}=go(),refill=String(bubble);
        all.add(sail);
        assert.equal(go().ripple,null);
        assert.equal(can(go(),'ride'),sail==='hush');
        assert.equal(can(go(refill),'ride'),sail==='foam');
        assert.equal(go('scan').mood,sail==='call'?'ready':'gone');
        assert(!go(refill,'scan','ride'));
        if(sail!=='hush')assert(!go('ride'));
        const setup=sail==='call'?['scan']:sail==='foam'?[refill]:[];
        if(!can(go(...setup),'ride'))setup.push(refill);
        const lead=go(...setup,'ride');
        assert.equal(lead.phase,'escort');
        assert(!go(...setup,'ride','scan'));
        assert(!go(...setup,'ride','ride'));
        assert(!go(...setup,'ride','r'+bubble));
        const pair=[0,1,2].filter(n=>n!==bubble).sort((a,b)=>lead.caves[a].cost-lead.caves[b].cost);
        if(lead.ripple==='far')pair.reverse();
        const wrong=go(...setup,'ride','r'+pair[1]);
        assert.equal(wrong.outcome,'miss');
        const under=[...setup,'ride','r'+pair[0]];
        const state=go(...under);
        assert.equal(state.phase,'glide');
        assert.equal(state.air,lead.air-lead.caves[pair[0]].cost);
        assert(!go(...under,'scan'));
        assert(!go(...under,'1'));
        assert(!go(...under,'f3'));
        const winning=paths(state.glide);
        for(const [last,goal] of [['f0','shallow'],['f2','deep']]){
            const sequence=winning.find(p=>p.at(-1)===last);
            assert(sequence);
            const completed=go(...under,...sequence);
            assert.equal(completed.reason,goal);
            assert.equal(completed.outcome,'ray');
            assert.equal(completed.options.length,0);
            assert(!go(...under,...sequence,'f1'));
            patterns.add(sequence.join(''));
        }
    }
    assert.equal(all.size,3);
    assert(patterns.size>15);
});

test('a cross-current stroke spends its last breath before a refill, and a reef can leave the ray stranded',()=>{
    const glide=beginGlide(42,1);
    glide.columns=[['foam','foam','rock'],['flat','swirl','flat'],['rock','rock','flat']];
    assert.equal(flyRay(glide,0).air,0);
    assert.equal(flyRay(glide,1).air,3);
    assert.equal(flyRay(glide,2),null);
    assert.equal(flyRay(flyRay(glide,1),0).adrift,true);
    assert.equal(flyRay(flyRay(glide,1),2).adrift,false);
    assert.equal(flyRay(flyRay(glide,1),1).air,1);
    assert.deepEqual(glide.trail,[1]);
});
test('a stalled glide fails once, and the original treasure remains safe for guests who decline',()=>{
    const outcomes=new Set();
    for(let seed=0;seed<220;seed++){
        const moves=[...start],dive=()=>diveState(seed,moves);
        const {sail}=dive();
        if(sail==='call')moves.push('scan');
        if(!can(dive(),'ride'))moves.push(String(dive().bubble));
        moves.push('ride');
        const d=dive(),cost=i=>d.caves[i].cost;
        const [near,far]=[0,1,2].filter(i=>i!==d.bubble).sort((a,b)=>cost(a)-cost(b));
        moves.push('r'+(d.ripple==='near'?near:far));
        while(!dive().outcome){
            const choices=dive().options;
            assert(choices.length);
            moves.push(choices.at(-1).action);
        }
        outcomes.add(dive().reason);
        assert.equal(diveState(seed,moves.concat('ride')),null);
        assert.equal(diveState(seed,['pick','bank']).outcome,'safe');
    }
    assert(outcomes.has('blocked')&&outcomes.has('reef')&&outcomes.has('deep'));
});
