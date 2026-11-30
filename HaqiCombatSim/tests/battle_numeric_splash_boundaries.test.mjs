import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {defaultParams,resolveParams} from '../js/combat_params_core.js';
import {createArena,startCombat} from '../js/combat_arena_core.js';
import {useCard,tickDots} from '../js/combat_cards_core.js';
import {takeDamage} from '../js/combat_unit_core.js';
const dataset=await loadDataset('data/kids',p=>JSON.parse(fs.readFileSync(p)));
const dot='Fire_DOTAttackWithSplash_Level6',shield='Life_Absorb_Level3';
function fixture(){
 const spec=id=>({id,school:'fire',level:50,stats:{accuracyPct:1000,critPct:-100},deck:[]});
 const a=createArena({resolved:resolveParams(structuredClone(dataset),defaultParams('kids')),near:[spec('caster')],far:Array.from({length:4},(_,i)=>spec(`target${i}`)),seed:51,firstSide:'near'});
 startCombat(a);
 for(const unit of Object.values(a.unitsById)){unit.hp=unit.maxHp=10000;unit.pips={normal:0,power:7};}
 return a;
}
for(const scenario of ['lethal-center','dead-gap','edge'])test(`real splash DOT ${scenario} preserves independent adjacent damage`,()=>{
 const a=fixture(),caster=a.sides.near[0],targets=a.sides.far;
 const center=scenario==='edge'?0:1,protectedIndex=scenario==='edge'?1:0;
 const protectedUnit=targets[protectedIndex];
 assert.equal(useCard(a,protectedUnit,a.resolved.cards[shield],protectedUnit).ok,true);
 assert.equal(protectedUnit.wards.find(w=>w.absorb).pts,600);
 if(scenario==='lethal-center')targets[center].hp=1;
 if(scenario==='dead-gap')takeDamage(targets[2],10000);
 const before=targets.map(u=>u.hp),taken=targets.map(u=>u.totals.damageTaken);
 assert.equal(useCard(a,caster,a.resolved.cards[dot],targets[center]).ok,true);
 a.events=[];tickDots(a,targets[center]);
 const affected=targets.filter(u=>before[u.slot]>0&&Math.abs(u.slot-center)<=1);
 assert.deepEqual(a.events.filter(e=>e.type==='dot').map(e=>e.target).sort(),affected.map(u=>u.id).sort());
 for(const unit of targets){
  const amount=affected.includes(unit)?(unit===protectedUnit?200:800):0;
  assert.equal(unit.hp,Math.max(0,before[unit.slot]-amount),unit.id);
  assert.equal(unit.totals.damageTaken-taken[unit.slot],Math.min(before[unit.slot],amount),unit.id);
 }
 assert.equal(protectedUnit.wards.find(w=>w.absorb).pts,0);
 assert.equal(targets[3].hp,10000,'damage never jumps across an empty slot or reaches nonadjacent target');
 assert.equal(caster.totals.damageDealt,affected.reduce((sum,u)=>sum+(u===protectedUnit?200:800),0));
 if(scenario==='lethal-center')assert.deepEqual(targets[center].dots,[]);
});
