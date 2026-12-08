import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {createTacticsChallenge} from '../js/tactics_challenge_core.js';
import {playPveRound} from '../js/combat_pve_core.js';
import {tacticalEnemyIntents} from '../js/tactical_encounter_core.js';
import {eventLabel} from '../js/views/adventure/view_battle_layer.js';
import {parseLocaleFile} from '../js/locale_core.js';
import {setTranslator} from '../js/locale_runtime.js';

const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f,import.meta.url)));
const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));

for(const language of ['zh','en','ja','ko'])test(`tactical event logs retain combat details and translate complete sentences in ${language}`,t=>{
 t.after(()=>setTranslator(value=>value));
 const table=language==='zh'?{}:parseLocaleFile(fs.readFileSync(new URL(`../data/adventure/locale/${language}.txt`,import.meta.url),'utf8'));
 const missing=new Set();
 setTranslator(value=>{if(language!=='zh'&&!Object.hasOwn(table,value))missing.add(value);return table[value]||value;});
 const battle=createTacticsChallenge(dataset,content,{id:'normal',seed:17});
 battle.resolved.fairPlay={...battle.resolved.fairPlay,forceAccuracy:100};
 for(const unit of Object.values(battle.unitsById))unit.name=unit.id;
 playPveRound(battle,{pass:true});
 const intent=tacticalEnemyIntents(battle)[0],target=battle.unitsById[intent.targetId];
 for(const unit of battle.sides.near){unit.wards=[];if(unit!==battle.sides.near[0])unit.stunned=1;}
 target.wards.push({id:Number(battle.resolved.cards.Ice_GlobalShield.params.wards)});
 playPveRound(battle,{pass:true});
 const counter=battle.events.find(e=>e.type==='tactic_counter_window');
 assert.ok(counter,'native shield consumption must open a counterattack');
 const assets={dataset:{cards:Object.fromEntries(Object.keys(dataset.cards).map(key=>[key,{name:key}]))}};
 const displayedTactics=new Set(['tactic_charge','tactic_block','tactic_shield_break','tactic_phase','tactic_counter_window','tactic_prepare_guard','tactic_clue_ward']);
 const native=battle.events.filter(e=>displayedTactics.has(e.type));
 const preparation=battle.events.find(e=>e.type==='cast'&&battle.events.some(row=>row.type==='tactic_intent'&&!row.upcoming&&row.turn===e.turn&&row.caster===e.caster&&row.key===e.card&&row.effect==='蓄力'));
 assert.ok(preparation,'native preparation must be rendered as charging');
 const examples=[...native,preparation,
  {type:'tactic_phase',caster:'mob0'},
  {type:'tactic_prepare_guard',caster:'mob0'},
  {type:'tactic_counter_window',caster:'mob0',boost:35},
  {type:'tactic_charge',caster:'mob0'},
  {type:'tactic_clue_ward',target:target.id},
  {type:'tactic_counter_window',kind:'charm',targetId:'missing',boost:35},
  ...['dot','direct'].flatMap(segment=>['tactic_block','tactic_shield_break'].map(type=>({type,segment,targetId:target.id}))),
  {type:'tactic_shield_break',targetId:'missing'}];
 for(const event of examples){
  const label=eventLabel(event,battle,assets);
  assert.ok(label,event.type);assert.doesNotMatch(label,/\{\w+\}|undefined|NaN/);
  if(event.type==='tactic_counter_window')assert.ok(label.includes(`${event.boost}%`));
  if(language==='en'||language==='ko')assert.doesNotMatch(label,/[\u3400-\u9fff]/u);
 }
 assert.ok(eventLabel(counter,battle,assets).includes(target.id));
 assert.ok(eventLabel(preparation,battle,assets).includes(preparation.card));
 assert.notEqual(eventLabel({type:'tactic_block',segment:'dot',targetId:target.id},battle,assets),eventLabel({type:'tactic_block',segment:'direct',targetId:target.id},battle,assets));
 assert.deepEqual([...missing],[],'every displayed sentence must have a complete dictionary entry');
});
