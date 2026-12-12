import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {defaultParams,resolveParams} from '../js/combat_params_core.js';
import {createArena,startCombat} from '../js/combat_arena_core.js';
import {useCard} from '../js/combat_cards_core.js';
import {tickDots,tickHots} from '../js/combat_damage_pipeline_core.js';
const dataset=await loadDataset('data/kids',p=>JSON.parse(fs.readFileSync(p)));
function setup(){
 const a=createArena({resolved:resolveParams(structuredClone(dataset),defaultParams('kids')),near:[{school:'fire',level:50,deck:[]}],far:[{school:'life',level:50,deck:[]}],seed:51,firstSide:'near'});
 startCombat(a);a.rng.probability=p=>p>=0.4;a.rng.int=(min,max)=>Math.floor((min+max)/2);
 for(const u of [...a.sides.near,...a.sides.far]){u.maxHp=10000;u.hp=5000;}
 return a;
}
function cast(a,u,key,target=u){u.pips={normal:0,power:7};assert.equal(useCard(a,u,a.resolved.cards[key],target).ok,true);}
// Real cards with controlled HP/pips and deterministic success, not a progression playthrough.
test('replacing death aura clears its immediate and already-scheduled HOT healing penalty',()=>{
 const a=setup(),caster=a.sides.near[0],target=a.sides.far[0];
 cast(a,caster,'Death_DeathGlobalAura');
 cast(a,target,'Life_SingleHealWithHOT_Level1');
 assert.equal(target.hp,5068);tickHots(a,target);assert.equal(target.hp,5136);
 cast(a,caster,'Fire_FireGlobalAura');
 assert.equal(a.aura.boostHeal,null);tickHots(a,target);assert.equal(target.hp,5216);
 assert.equal(target.totals.healDone,216);
});
test('scheduled real DOT and HOT use the currently active global aura after replacement',()=>{
 const a=setup(),caster=a.sides.near[0],target=a.sides.far[0];
 cast(a,caster,'Fire_FireGlobalAura');
 cast(a,caster,'Fire_DOTAttackWithHOT_Level2',target);
 tickDots(a,target);tickHots(a,caster);
 assert.equal(target.hp,4988);assert.equal(caster.hp,5100);
 cast(a,target,'Death_DeathGlobalAura');
 assert.equal(a.aura.boostDamage,null);assert.equal(a.aura.boostSchool,null);
 tickDots(a,target);tickHots(a,caster);
 assert.equal(target.hp,4978);assert.equal(caster.hp,5185);
 assert.equal(caster.totals.damageDealt,22);assert.equal(caster.totals.healDone,185);
 assert.equal(target.dots.length,0);assert.equal(caster.hots.length,0);
});

test('direct and periodic heals report actual HP restored separately from the rolled amount',()=>{
 const a=setup(),target=a.sides.far[0];
 target.hp=target.maxHp-12;
 cast(a,target,'Life_SingleHealWithHOT_Level1');
 assert.equal(target.hp,target.maxHp);
 tickHots(a,target);
 const events=a.events.filter(event=>['heal','hot'].includes(event.type));
 assert.deepEqual(events.map(event=>[event.type,event.amount,event.effective]),[['heal',80,12],['hot',80,0]]);
 assert.equal(target.totals.healDone,12);
});
