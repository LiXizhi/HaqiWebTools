import test from 'node:test';
import assert from 'node:assert/strict';
import {partyHitReport, impactSource, signedImpact} from '../js/adventure/presenters/party_hits.js';
import {placeImpact} from '../js/adventure/renderer/party_effects.js';
import {partyImpact} from '../js/battle_party_presentation_core.js';

const unitsById=Object.fromEntries(['小火苗','咕噜噜','小火蟹','小火蟹','烈火蟹首领'].map((name,i)=>[
    i,{id:String(i),name,side:i<2?'near':'far',hp:i<2?80:0}
]));
const all=Object.values(unitsById);
const sides={near:all.slice(0,2),far:all.slice(2)};
const cards={rock:{name:'火魔掷石'}};
const rock={type:'damage',turn:2,card:'rock',caster:'0',target:'4',amount:91};
const battle={unitsById,sides,finished:true,islandScene:'swarm',events:[
    {type:'cast',turn:1}, {...rock,turn:1,amount:0}, rock,
    {...rock,caster:'1',target:'2',amount:52,card:'other'},
    {...rock,caster:'1',target:'3',amount:37,card:'other'},
    {...rock,caster:'1',amount:102,card:'other',mark:'c'},
    {type:'heal',turn:2,target:'1',caster:'0',amount:78,effective:9},
]};

test('the last target has a short receipt while the detail keeps order, source, spell and duplicate names',()=>{
    const before=structuredClone(battle.events);
    const {rows,values,last}=partyHitReport(battle,cards);
    assert.deepEqual(values,['−91','−102']);
    assert.equal(last.name,'烈火蟹首领');
    assert.equal(last.source,'咕噜噜 · 暴击');
    assert.deepEqual(rows.map(row=>row.value),['0','−91','−52','−37','−102','+9']);
    assert.equal(rows[1].source,'你 · 火魔掷石');
    assert.deepEqual(rows.slice(2,4).map(row=>row.name),['小火蟹 · 1','小火蟹 · 2']);
    assert.deepEqual(battle.events,before);
    for(const extra of [{finished:false},{localHumans:{0:{}}},{islandScene:null},{events:[rock]}])
        assert.equal(partyHitReport({...battle,...extra},cards),null);
});

test('tick, reflection and zero effective heal labels agree with the animation',()=>{
    for(const [extra,label,value] of [
        [{periodic:true},'持续伤害','−91'],[{type:'hot',effective:0},'持续治疗','0'],
        [{label:'reflection'},'反弹伤害','−91'],[{caster:'1'},'咕噜噜','−91']
    ]){
        const hit=partyImpact({...rock,...extra});
        assert.equal(impactSource(battle,hit),label);
        assert.equal(signedImpact(hit),value);
    }
    assert.equal(partyImpact({type:'ally_join'}),null);
});

test('three concurrent hits stack alongside one crab, avoid a bubble and flip at screen edges',()=>{
    for(const [width,height] of [[568,320],[844,390],[1280,800],[390,844]]){
        const row={x:width*.60,y:height*.54,side:'far',gap:25,w:110,h:25};
        const boxes=[{x:row.x+25,y:row.y-12,w:108,h:24,penalty:500}];
        for(let i=0;i<3;i++){
            const next=placeImpact(row,width,height,boxes);
            assert.ok(next.x>row.x && next.x+next.w<width);
            assert.ok(next.y>=height*.2 || next.y>=84);
            assert.ok(next.y+next.h<height);
            assert.ok(boxes.every(r=>next.y+next.h<r.y||r.y+r.h<next.y));
            boxes.push(next);
        }
        assert.ok(placeImpact({...row,x:width-14},width,height,[]).x<width-14-row.w);
        assert.ok(placeImpact({...row,x:10,side:'near'},width,height,[]).x>10);
    }
});

test('collapsed report links actual aid to the hero with the final hit',()=>{
    const heal={type:'heal',turn:2,target:'0',caster:'1',amount:110,effective:72};
    const report=events=>partyHitReport({...battle,events:[...events,rock]},cards);
    assert.equal(report([heal]).recovery,'咕噜噜 +72');
    for(const extra of [{effective:0},{target:'1'},{turn:1}])assert.equal(report([{...heal,...extra}]).recovery,'');
});
