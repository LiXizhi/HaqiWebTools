import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {defaultParams,resolveParams} from '../js/combat_params_core.js';
import {createArena,startCombat} from '../js/combat_arena_core.js';
import {useCard} from '../js/combat_cards_core.js';
import * as U from '../js/combat_unit_core.js';
import {eventLabel} from '../js/views/adventure/view_battle_layer.js';
const dataset=await loadDataset('data/kids',p=>JSON.parse(fs.readFileSync(p)));
const key='Life_SingleHealWithHOT_Level1';
for(const forced of [false,true])test(`${forced?'school dispel':'natural miss'} retries conserve original deck size and actual pip cost`,()=>{
 const arena=createArena({resolved:resolveParams(dataset,defaultParams('kids')),near:[{school:'life',level:50,deck:[{key,count:1}]}],far:[{school:'fire',level:50,deck:[]}],seed:51,firstSide:'near'});
 startCombat(arena);
 const actor=arena.sides.near[0],card=arena.resolved.cards[key];
 actor.pips={normal:7,power:0};actor.hp-=200;const hp=actor.hp;
 // Controlled accuracy isolates both original miss paths without changing real card data.
 arena.resolved.fairPlay={forceAccuracy:forced?100:-1};
 for(let i=0;i<6;i++){
  U.prepareCard(actor);
  const hand=U.cardsInHand(actor);assert.equal(hand.length,1);
  if(forced)actor.charms=[22];
  assert.equal(useCard(arena,actor,card,actor,hand[0].seq).fizzled,true);
  const event=arena.events.findLast(e=>e.type==='fizzle');
  const label=eventLabel(event,arena,{dataset:{cards:{[key]:{name:'回春术'}}}});
  assert.ok(label.includes('回春术'));
  assert.match(label,forced?/被驱散打断/:/未消耗魔力/);
  if(forced)assert.doesNotMatch(label,/未消耗魔力/);
  assert.equal(actor.hp,hp);assert.equal(actor.hots.length,0);
  assert.equal(actor.pips.normal,forced?6-i:7);
  const counts=U.deckCounts(actor);
  assert.equal(counts.total,1);assert.equal(counts.remaining,1);assert.equal(counts.fizzled,i+1);
  assert.equal(U.deckSize(actor),1);assert.equal(U.isDeckExhausted(actor),false);
 }
 actor.charms=[];arena.resolved.fairPlay.forceAccuracy=100;U.prepareCard(actor);
 assert.equal(useCard(arena,actor,card,actor,U.cardsInHand(actor)[0].seq).ok,true);
 assert.equal(actor.pips.normal,forced?0:6);assert.equal(actor.hp,hp+80);
 assert.equal(actor.totals.casts,7);assert.equal(actor.totals.fizzles,6);
 assert.equal(actor.totals.healDone,80);assert.equal(arena.cardStats[key],1);
 assert.equal(U.deckCounts(actor).total,1);assert.equal(U.deckCounts(actor).used,1);
 assert.equal(U.deckRemaining(actor),0);assert.equal(U.isDeckExhausted(actor),true);
});
