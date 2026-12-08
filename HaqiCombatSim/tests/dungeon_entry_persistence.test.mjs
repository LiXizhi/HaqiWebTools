import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';

const source=fs.readFileSync(new URL('../js/adventure/dungeon_controller.js',import.meta.url),'utf8');
const entrySource=source.match(/    async function loadAndEnterDungeon\(id, restart = false\) \{[\s\S]*?(?=\n    function exitDungeon)/)?.[0];
assert.ok(entrySource);
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function harness({panel='dungeons',waitWorld=false,partyError=false}={}){
 const load=deferred(),worldReady=deferred();
 const save={zone:'town',position:{x:1,y:2},dungeonRuns:{},dungeonLanguageBuff:{power:2},coins:5};
 const state={save,roleEpoch:1,roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'hero'}},stage:'world',panel,world:{isCityDungeon:false},assets:{content:{},dataset:{}}};
 const effects={writes:[],cloud:0,entered:0,closed:0,stories:0,toasts:[],party:0,renders:0};let fail=false;
 state.setSave=value=>{state.save=value;};state.setPanel=value=>{state.panel=value;};
 state.renderer={render:()=>effects.renders++};
 state.assets.dungeons={load:()=>load.promise};
 const dungeon={id:'journey:test',kind:'elite',story:['intro']};
 const commitSave=createSaveCommitter({getContext:()=>state,saveLocal:next=>{if(fail)throw Error('storage full');effects.writes.push(structuredClone(next));},queueCloudSave:()=>effects.cloud++}).commitSave;
 const context=vm.createContext({structuredClone,performance,crypto:globalThis.crypto,dungeonLoading:null,
  getContext:()=>state,dungeonFor:(_content,id)=>id===dungeon.id?dungeon:null,confirm:()=>true,tr:x=>x,paintPanel(){},
  islandSocial:()=>({team:[],actors:[],pickPartyDungeon:()=>effects.party++}),localPlay:()=>({active:false}),
  A:{playerSpec:()=>({})},journeyCoopParty:()=>null,journeyPetParty:()=>[{},{}],journeyParty(){if(partyError)throw Error('需要出战单位');},
  enterDungeon:(next,_content,id)=>{next.zone=id;next.dungeonRuns[id]={cleared:[]};delete next.dungeonLanguageBuff;},
  saveCommitter:{commitSave},enterWorld:async next=>{assert.equal(effects.writes.length,1);effects.entered++;state.save=next;state.panel=null;if(waitWorld)await worldReady.promise;},
  queueCloudSave:()=>effects.cloud++,close:()=>{effects.closed++;state.panel=null;},toast:(message,args)=>effects.toasts.push({message,args}),
  nodes:{hud:{hidden:false}},dungeonStory:{open:()=>effects.stories++},
 });
 vm.runInContext(entrySource+'\nthis.enter=loadAndEnterDungeon;',context);
 return {state,effects,load,worldReady,fail:value=>{fail=value;},enter:()=>context.enter(dungeon.id)};
}
test('dungeon entrance saves before switching the scene and retries after storage failure',async()=>{
 const h=harness(),before=structuredClone(h.state.save),identity=h.state.save;h.fail(true);
 const first=h.enter();h.load.resolve();await first;
 assert.deepEqual(h.state.save,before);assert.equal(h.state.save,identity);assert.equal(h.effects.entered,0);assert.equal(h.effects.cloud,0);assert.equal(h.effects.stories,0);
 assert.equal(h.effects.toasts.length,1);h.fail(false);await h.enter();
 assert.equal(h.effects.writes.length,1);assert.equal(h.state.save,identity);assert.equal(h.state.save.zone,'journey:test');
 assert.equal('dungeonLanguageBuff' in h.state.save,false);assert.equal('dungeonLanguageBuff' in h.effects.writes[0],false);
 assert.equal(h.effects.entered,1);assert.equal(h.effects.stories,1);
});
function change(h,reason){
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='title';
 if(reason==='panel')h.state.panel='social-party';
 if(reason==='zone')h.state.save.zone='camp';
}
for(const reason of ['save','epoch','owner','role','storage','stage','panel','zone'])test('pending dungeon entrance ignores '+reason+' changes',async()=>{
 const h=harness(),pending=h.enter();change(h,reason);const before=structuredClone(h.state.save);h.load.resolve();await pending;
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes.length,0);assert.equal(h.effects.entered,0);assert.equal(h.effects.cloud,0);assert.equal(h.effects.toasts.length,0);
});
for(const reason of ['save','owner','storage','stage','panel'])test('late dungeon load failure is silent after '+reason+' changes',async()=>{
 const h=harness(),pending=h.enter();change(h,reason);h.load.reject(Error('需要出战单位'));await pending;
 assert.equal(h.effects.toasts.length,0);assert.equal(h.effects.party,0);
});
for(const reason of ['owner','role','storage','stage'])test('scene completion does not open a story for changed '+reason,async()=>{
 const h=harness({panel:'social-party',waitWorld:true}),pending=h.enter();h.load.resolve();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(h.effects.entered,1);change(h,reason);h.state.panel='settings';h.worldReady.resolve();await pending;
 assert.equal(h.state.panel,'settings');assert.equal(h.effects.closed,0);assert.equal(h.effects.stories,0);
});
test('scene completion preserves a newer panel for the same character',async()=>{
 const h=harness({panel:'social-party',waitWorld:true}),pending=h.enter();h.load.resolve();await new Promise(resolve=>setImmediate(resolve));
 h.state.panel='settings';h.worldReady.resolve();await pending;
 assert.equal(h.state.panel,'settings');assert.equal(h.effects.closed,0);assert.equal(h.effects.stories,0);
});
test('party requirements still open the party room without entering or saving',async()=>{
 const h=harness({partyError:true}),before=structuredClone(h.state.save),pending=h.enter();h.load.resolve();await pending;
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes.length,0);assert.equal(h.effects.entered,0);assert.equal(h.effects.party,1);assert.equal(h.effects.toasts.length,1);
});
test('resuming a dungeon does not replay its introduction',async()=>{
 const h=harness();h.state.save.dungeonRuns['journey:test']={cleared:[]};const pending=h.enter();h.load.resolve();await pending;
 assert.equal(h.effects.entered,1);assert.equal(h.effects.stories,0);
});
