import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {defaultParams,resolveParams} from '../js/combat_params_core.js';
import {createArena,startCombat} from '../js/combat_arena_core.js';
import {observeBattle,haqiRulesAdapter} from '../js/battle_ai/haqi_adapter_core.js';
import {appendHoT} from '../js/combat_unit_core.js';

const dataset=await loadDataset('data/kids',p=>JSON.parse(fs.readFileSync(p)));
function evidence(key,prepare=()=>{}){
 const card=dataset.cards[key];
 const arena=createArena({resolved:resolveParams(structuredClone(dataset),defaultParams('kids')),near:[{school:card.spellSchool,level:50,deck:[{key,count:1}]}],far:[{school:'ice',level:50,deck:[]}],seed:1,firstSide:'near'});
 startCombat(arena);
 const actor=arena.sides.near[0];actor.pips={normal:0,power:7};prepare(arena,actor);
 const observation=observeBattle(arena,actor.id);
 const action=haqiRulesAdapter.actions(observation).find(row=>!row.pass);
 assert.ok(action);
 const result=haqiRulesAdapter.evaluate(observation,action,{...arena.resolved.battleAI,branches:3,difficulty:'easy'});
 return result.evidence.find(row=>row.code==='effective_result');
}
test('AI effective healing evidence counts restored HP rather than overhealing',()=>{
 const row=evidence('Life_SingleHeal_ForNonLife_Level2',(_a,actor)=>{actor.hp=actor.maxHp-1;});
 assert.equal(row.heal,1);
});

test('AI effective damage excludes overkill on a one-HP target',()=>{
 const row=evidence('Fire_SingleAttack_Level0_45',(a,actor)=>{
  actor.stats.accuracyPct={all:100};a.sides.far[0].hp=1;
 });
 assert.equal(row.damage,1);
});

test('AI effective healing includes HOT capped by remaining HP',()=>{
 const row=evidence('Fire_SingleAttack_Level0_45',(_a,actor)=>{
  actor.hp=actor.maxHp-3;
  appendHoT(actor,{cardKey:'Life_SingleHealWithHOT_Level1',casterId:actor.id,ticks:[80]});
 });
 assert.equal(row.heal,3);
});

test('AI lifetap healing survives simultaneous reflected HP loss',()=>{
 const row=evidence('Death_SingleAttackWithLifeTap_Level2',(a,actor)=>{
  actor.hp=actor.maxHp-500;actor.stats.accuracyPct={all:100};actor.stats.critPct={all:-100};
  a.reflectionRulesVersion=1;a.sides.far[0].reflectAmount=100;
 });
 assert.ok(row.heal>0,`reflection must not net out lifetap healing: ${row.heal}`);
 assert.ok(row.damage>0);
});
test('AI damage evidence includes the DOT tick used by its evaluation',()=>{
 const row=evidence('Fire_DOTAttackWithSplash_Level6');
 assert.ok(row.damage>0,`a damaging DOT must not be presented as zero damage: ${row.damage}`);
});

test('AI effective healing includes guardian revival after lethal DOT',()=>{
 let expected;
 const row=evidence('Fire_SingleAttack_Level0_45',(a,actor)=>{
  actor.hp=1;actor.guardian=true;a.specialCardRulesVersion=1;
  actor.dots.push({cardKey:'Fire_SingleAttackWithDOT_Level1',casterId:a.sides.far[0].id,damageSchool:'fire',ticks:[{dmg:20}],spellPenetration:0});
  expected=Math.min(actor.maxHp,a.resolved.global.guardianReviveHp);
 });
 assert.equal(row.heal,expected);
 assert.equal(row.damage,0,'lethal pre-action DOT consumes this action even after guardian revives');
});

