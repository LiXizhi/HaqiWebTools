import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {restorePveBattle,playPveRound} from '../js/combat_pve_core.js';
import {selectableCards} from '../js/combat_unit_core.js';
import {observeBattle,haqiRulesAdapter} from '../js/battle_ai/haqi_adapter_core.js';
const dataset=await loadDataset('data/kids',p=>JSON.parse(fs.readFileSync(p)));
const content=JSON.parse(fs.readFileSync(new URL('../data/adventure/chapter.json',import.meta.url)));
const heal='Life_SingleHeal_ForNonLife_Level2',trap='Death_Rune_HealTrap_Standing';
function fixture(version){
 // A controlled script isolates two real card definitions; it is not a natural encounter balance fixture.
 const monster={...structuredClone(content.monsters['fire-scout']),school:'death',hp:1000,pool:[],sequences:[[{round:'1',card:trap,accuracy_boost:'1000',target_hostile:'threat_highest',target_friendly:'self'}]]};
 return {encounterId:'numeric-replay',monster,player:{id:'hero',school:'life',level:50,hp:100,stats:{startupPower:7,accuracyPct:100},deck:[{key:heal,count:2}],deckCapacity:40,deckEachCapacity:4},seed:51,decisions:[],equipmentStatsVersion:2,...(version===undefined?{}:{standingWardRulesVersion:version})};
}
for(const [label,version,expected] of [['legacy missing',undefined,500],['legacy explicit',0,500],['current',1,300]])test(`${label} standing-heal rule stays stable after recorded actions and JSON restore`,()=>{
 const checkpoint=fixture(version),arena=restorePveBattle(dataset,content,checkpoint);
 playPveRound(arena,{pass:true});checkpoint.decisions.push(arena.lastDecision);
 assert.equal(arena.sides.near[0].standingWards.length,1);
 const observation=observeBattle(arena,'hero');
 assert.equal(observation.standingWardRulesVersion,version??0);
 const action=haqiRulesAdapter.actions(observation).find(row=>!row.pass);
 const forecast=haqiRulesAdapter.evaluate(observation,action,{...arena.resolved.battleAI,branches:3,difficulty:'easy'});
 assert.equal(forecast.evidence.find(row=>row.code==='effective_result').heal,expected-100);
 const hand=selectableCards(arena.sides.near[0])[0];
 playPveRound(arena,{seq:hand.seq,key:hand.key,targetId:'hero'});checkpoint.decisions.push(arena.lastDecision);
 assert.equal(arena.sides.near[0].hp,expected);
 const restored=restorePveBattle(dataset,content,JSON.parse(JSON.stringify(checkpoint)));
 assert.equal(restored.sides.near[0].hp,expected);
 assert.deepEqual(restored.sides.near[0].standingWards,arena.sides.near[0].standingWards);
 assert.deepEqual(restored.events,arena.events);
});
