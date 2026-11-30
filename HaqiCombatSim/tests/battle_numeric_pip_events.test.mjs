import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {defaultParams,resolveParams} from '../js/combat_params_core.js';
import {createArena,startCombat} from '../js/combat_arena_core.js';
import {useCard} from '../js/combat_cards_core.js';

// Real card parameters; controlled pre-cast slots isolate event accounting.
// GainPips keeps the current pips fallback: this does not infer missing Lua rules.
for(const version of ['kids','teen']){
 const dataset=await loadDataset(`data/${version}`,p=>JSON.parse(fs.readFileSync(p)));
 const keys=version==='kids'?['Balance_Rune_GainPips','Life_Rune_AreaPowerPipBoost']:['Balance_Rune_BoostPowerPipChance_Standing','Balance_Rune_AreaPowerPipBoost'];
 const maxPips=resolveParams(dataset,defaultParams(version)).global.maxPips;
 for(const key of keys)for(const occupied of [0,maxPips-1,maxPips])test(`${version} ${key}: ${occupied} occupied slots report actual gain`,()=>{
  const arena=createArena({resolved:resolveParams(dataset,defaultParams(version)),near:[{school:'life',level:50,deck:[]},{school:'ice',level:50,deck:[]}],far:[{school:'ice',level:50,deck:[]}],seed:51});
  startCombat(arena);arena.rng.int=(lo,hi)=>Math.floor((lo+hi)/2);
  const [caster,ally]=arena.sides.near,card=arena.resolved.cards[key];
  assert.ok(card);caster.pips={normal:7,power:0};
  const target=card.type==='GainPips'?caster:ally;
  target.pips={normal:occupied,power:0};
  const before=structuredClone(target.pips);
  useCard(arena,caster,card,target);
  const event=arena.events.find(e=>e.type==='pips'&&e.target===target.id);
  assert.ok(event,'real card successfully casts');
  const count=card.type==='GainPips'?Number(card.params.pips||1):Number(card.params.powerpips||1)*(version==='teen'?2:1);
  const expected=Math.min(maxPips-occupied,count);
  const kind=card.type==='AreaPowerPipBoost'&&version==='kids'?'power':'normal';
  assert.deepEqual(target.pips,{...before,[kind]:before[kind]+expected});
  assert.equal(event.amount,expected,'event amount matches actual pips added');
  assert.ok(target.pips.normal+target.pips.power<=maxPips);
 });
}
