import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as A from '../js/adventure_core.js';
import * as P from '../js/combat_pve_core.js';
import {settleFinishedEncounter} from '../js/adventure/encounter_settlement.js';
const content=JSON.parse(fs.readFileSync(new URL('../data/adventure/chapter.json',import.meta.url)));
const dataset=JSON.parse(fs.readFileSync(new URL('../data/adventure/combat.json',import.meta.url)));
const source=fs.readFileSync(new URL('../js/adventure/battle_controller.js',import.meta.url),'utf8');
const fn=source.slice(source.indexOf('    async function finishBattle('),source.indexOf('    function paintBattle()'));
function harness(phase='language'){
 let resolve,reject,worldFail=false;
 const wait=new Promise((yes,no)=>{resolve=yes;reject=no;});
 const save=A.createAdventure(content);A.beginEncounter(save,content,'fire-scout');
 const battle=P.restorePveBattle(dataset,content,save.pendingEncounter);battle.finished=true;battle.winner='near';
 if(phase==='load'){
  save.pets={};
  save.petFileRefs={captured:{group:'pets',summary:{id:'captured',speciesId:99}}};battle.captured=[99];
 }else if(phase==='language')save.pendingEncounter.languageTask={id:'lesson'};
 const state={save,battle,stage:'battle',panel:null,roleEpoch:1,roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'hero'}},assets:{content},world:{}};
 const effects={world:0,hanzi:0,social:0,activity:0,rewards:0,events:0,panels:[],toasts:[]};
 const sandbox=vm.createContext({getContext:()=>state,finishingBattles:new WeakSet(),settledBattleOutcomes:new WeakMap(),settleFinishedEncounter,
  loadPet:()=>phase==='load'?wait:Promise.resolve(),getLanguageTasks:()=>({won:()=>phase==='language'?wait:Promise.resolve()}),
  getHanziMemory:()=>({won:()=>effects.hanzi++}),islandSocial:()=>({settled:()=>effects.social++,activity:()=>effects.activity++}),
  enterWorld:async()=>{effects.world++;if(worldFail)throw Error('world unavailable');state.stage='world';state.battle=null;if(phase==='world')await wait;},
  bus:{emit:event=>{if(event==='rewards:show')effects.rewards++;if(event==='battle:settled')effects.events++;return true;}},
  openPanel:kind=>{state.panel=kind;effects.panels.push(kind);},toast:msg=>effects.toasts.push(msg),towerBlessingPendingOffer:()=>null,HUNT_ID:'hunt',
 });
 vm.runInContext(fn+'\nthis.finish=finishBattle;',sandbox);
 return {state,battle,effects,resolve,reject,finish:()=>sandbox.finish(battle,'equipment'),failWorld:value=>{worldFail=value;}};
}
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
function change(h,reason){
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='home';
 if(reason==='panel')h.state.panel='settings';
 if(reason==='zone')h.state.save.zone='ice';
 if(reason==='battle')h.state.battle={};
}
for(const phase of ['load','language','world']){
 test('current battle completes once through '+phase,async()=>{
  const h=harness(phase),pending=h.finish();await flush();await h.finish();
  if(phase==='load')h.state.save.pets.captured={id:'captured',speciesId:99};
  h.resolve();await pending;
  assert.deepEqual(h.effects.toasts,[]);
  assert.equal(h.state.save.pendingEncounter,null);assert.equal(h.effects.world,1);assert.equal(h.effects.hanzi,1);
  assert.equal(h.effects.rewards,1);assert.equal(h.effects.events,1);assert.deepEqual(h.effects.panels,['equipment']);
 });
 for(const reason of ['save','epoch','owner','role','storage','stage','panel','zone',...(phase==='world'?[]:['battle'])]){
  for(const fails of [false,true])test(phase+' ignores stale '+(fails?'failure':'completion')+' after '+reason,async()=>{
   const h=harness(phase),pending=h.finish();await flush();change(h,reason);
   const before=JSON.stringify(h.state.save);fails?h.reject(Error('offline')):h.resolve();await pending;
   assert.equal(JSON.stringify(h.state.save),before);assert.equal(h.effects.rewards,0);assert.equal(h.effects.events,0);
   assert.deepEqual(h.effects.panels,[]);assert.deepEqual(h.effects.toasts,[]);
   if(phase!=='world'){assert.equal(h.effects.world,0);assert.equal(h.effects.hanzi,0);}
  });
 }
}
test('failed return retries the settled battle without granting or notifying twice',async()=>{
 const h=harness('none');h.failWorld(true);await h.finish();const settled=JSON.stringify(h.state.save);
 assert.equal(h.state.save.pendingEncounter,null);assert.equal(h.effects.hanzi,1);assert.equal(h.effects.rewards,0);
 h.failWorld(false);await h.finish();assert.equal(h.effects.hanzi,1);assert.equal(h.effects.social,1);assert.equal(h.effects.rewards,1);
 const saved=JSON.parse(settled);delete saved.careAt;const latest=structuredClone(h.state.save);delete latest.careAt;assert.deepEqual(latest,saved);
});
