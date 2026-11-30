import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {defaultParams,resolveParams} from '../js/combat_params_core.js';
import {createArena,startCombat} from '../js/combat_arena_core.js';
import {useCard} from '../js/combat_cards_core.js';
import {applyDamage} from '../js/combat_damage_pipeline_core.js';
import * as U from '../js/combat_unit_core.js';
import {restorePveBattle,playPveRound} from '../js/combat_pve_core.js';
const dataset=await loadDataset('data/kids',p=>JSON.parse(fs.readFileSync(p)));
const content=JSON.parse(fs.readFileSync(new URL('../data/adventure/chapter.json',import.meta.url)));
function arena(n=1){
 const a=createArena({resolved:resolveParams(structuredClone(dataset),defaultParams('kids')),near:[{school:'death',level:50,deck:[]}],far:Array.from({length:n},()=>({school:'ice',level:50,deck:[]})),seed:51,firstSide:'near'});
 startCombat(a);a.rng.int=(min,max)=>Math.floor((min+max)/2);return a;
}
for(const school of ['fire','ice','storm','life','death'])test(`${school}: resistance applies before finite absorb capacity`,()=>{
 const a=arena(),actor=a.sides.near[0],target=a.sides.far[0];
 target.stats.resistPct={all:41};U.appendAbsorb(target,60,33);
 const hp=target.hp;
 const hit=()=>applyDamage(a,actor,target,{key:'numeric-base',params:{}},{baseDamage:100,damageSchool:school});
 assert.equal(hit().damage,0);assert.equal(target.hp,hp);
 assert.equal(target.wards.find(w=>w.absorb).pts,1);
 assert.equal(hit().damage,58);assert.equal(target.hp,hp-58);
 assert.equal(target.totals.damageTaken,58);
});
for(const shield of ['Life_Absorb_Level3','Ice_ReflectionShield'])test(`${shield} and subsequent lifetap survive JSON decision replay`,()=>{
 const key='Death_SingleAttackWithLifeTap_Level4';
 const monster={...structuredClone(content.monsters['fire-scout']),school:'ice',hp:5000,pool:[],sequences:[[{round:'1',card:shield,accuracy_boost:'1000',target_hostile:'threat_highest',target_friendly:'self'}]]};
 const checkpoint={encounterId:'numeric-shield-replay',monster,player:{id:'hero',school:'death',level:50,hp:300,stats:{startupPower:7,accuracyPct:100},deck:[{key,count:3}],deckCapacity:40,deckEachCapacity:4},seed:51,decisions:[],equipmentStatsVersion:2,reflectionRulesVersion:1};
 const a=restorePveBattle(dataset,content,checkpoint);
 playPveRound(a,{pass:true});checkpoint.decisions.push(a.lastDecision);
 assert.ok(shield.startsWith('Life')?a.sides.far[0].wards.some(w=>w.absorb):a.sides.far[0].reflectAmount>0);
 for(let round=0;round<2;round++){
  const hand=U.selectableCards(a.sides.near[0]).find(c=>c.key===key);assert.ok(hand);
  playPveRound(a,{seq:hand.seq,key,targetId:a.sides.far[0].id});checkpoint.decisions.push(a.lastDecision);
  const b=restorePveBattle(dataset,content,JSON.parse(JSON.stringify(checkpoint)));
  const state=x=>[...x.sides.near,...x.sides.far].map(u=>({hp:u.hp,wards:u.wards,standingWards:u.standingWards,reflectAmount:u.reflectAmount,totals:u.totals,pips:u.pips}));
  assert.deepEqual(state(b),state(a));assert.deepEqual(b.events,a.events);
 }
});
for(const targetHp of [1,2025])test(`one HP caster survives real lifetap reflection against ${targetHp} HP target`,()=>{
 const a=arena(),actor=a.sides.near[0],target=a.sides.far[0];
 actor.hp=1;actor.pips={normal:0,power:7};target.hp=targetHp;target.reflectAmount=100;
 const key='Death_SingleAttackWithLifeTap_Level4';
 assert.equal(useCard(a,actor,a.resolved.cards[key],target).ok,true);
 const dealt=a.events.find(e=>e.type==='damage'&&e.caster===actor.id).amount;
 const reflected=a.events.find(e=>e.label==='reflection');
 assert.ok(dealt>0);assert.equal(reflected.amount,0);assert.equal(actor.totals.damageTaken,0);
 // Lua caps reflection at caster HP - 1; lifetap then uses post-shield damage,
 // including overkill, rather than the victim's capped damageTaken statistic.
 const healing=Math.ceil(dealt*.4);
 assert.equal(actor.hp,1+healing);assert.equal(actor.totals.healDone,healing);
 assert.equal(target.totals.damageTaken,Math.min(targetHp,dealt));
 assert.equal(target.hp,Math.max(0,targetHp-dealt));assert.equal(target.reflectAmount,0);
});
for(const count of [1,3])for(const protection of ['none','absorb','reflect'])test(`${count} target lifetap accounting with ${protection}`,()=>{
 const a=arena(count),actor=a.sides.near[0];actor.hp=actor.maxHp-1000;actor.pips={normal:0,power:7};
 const before=actor.hp;
 for(const target of a.sides.far){if(protection==='absorb')U.appendAbsorb(target,600,33);if(protection==='reflect')target.reflectAmount=100;}
 const key=count===1?'Death_SingleAttackWithLifeTap_Level4':'Death_AreaAttackWithLifeTap_Level7';
 useCard(a,actor,a.resolved.cards[key],a.sides.far[0]);
 const damages=a.events.filter(e=>e.type==='damage'&&e.caster===actor.id);
 assert.equal(damages.length,count);
 const total=damages.reduce((s,e)=>s+e.amount,0),reflected=a.events.filter(e=>e.label==='reflection').reduce((s,e)=>s+e.amount,0);
 const rate=count===1?.4:.5,heal=Math.ceil(total*rate);
 assert.equal(actor.totals.healDone,Math.min(heal,actor.maxHp-before+reflected));
 assert.equal(actor.hp,before-reflected+actor.totals.healDone);
 assert.equal(actor.totals.damageTaken,reflected);
 assert.equal(actor.totals.damageDealt,total);
 for(const target of a.sides.far){assert.equal(target.maxHp-target.hp,target.totals.damageTaken);assert.ok(target.wards.every(w=>!w.absorb||w.pts>=0));}
 if(protection==='absorb')assert.equal(total,0);
});
