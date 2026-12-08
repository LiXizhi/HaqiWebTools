import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';

const source=fs.readFileSync(new URL('../js/adventure/earth_controller.js',import.meta.url),'utf8');
const practiceSource=source.match(/    async function practiceEarth\(npc, learning\) \{[\s\S]*?(?=\n    async function openEarthNpc)/)?.[0];
assert.ok(practiceSource);
function harness(){
 const state={save:{zone:'earth',languageLearning:{enabled:true,target:'en',showChinese:true}},roleEpoch:1,roleStorage:{},
  roleStore:{owner:'one',catalog:{activeId:'hero'}},stage:'world',panel:'earthstory',assets:{content:{}}};
 state.setPanel=value=>{state.panel=value;};state.setSave=value=>{state.save=value;};
 const effects={closed:0,writes:0,cloud:0,options:[],opened:0,free:0,panels:[]};let fail=false;
 const context=vm.createContext({earthPractice:null,earthViewTicket:0,getContext:()=>state,
  close:()=>{effects.closed++;state.panel=null;context.earthViewTicket++;context.earthPractice?.close();},
  createStoryChat:options=>{effects.options.push(options);return {open:()=>effects.opened++,close:()=>options.onClosed()};},
  createLearningVoice:()=>({}),awardLanguageSpeech:()=>{state.save=structuredClone(state.save);return {amount:1};},paintHud(){},openPanel:panel=>effects.panels.push(panel),openFreeTalk:()=>effects.free++,toast(){},
  persist:()=>{if(fail)throw Error('storage full');effects.writes++;},
  saveCommitter:createSaveCommitter({getContext:()=>state,saveLocal:()=>{if(fail)throw Error('storage full');effects.writes++;},queueCloudSave:()=>effects.cloud++}),
 });
 vm.runInContext(practiceSource+'\nthis.practice=practiceEarth;',context);
 return {state,effects,fail:value=>{fail=value;},cancel:()=>{context.earthViewTicket++;},
  open:()=>context.practice({id:'npc',cityId:'shenzhen'},{id:'help',prompts:[]})};
}
test('earth practice settings keep the saved value on failure and allow retry',async()=>{
 const h=harness();await h.open();const actions=h.effects.options.at(-1);h.fail(true);
 assert.throws(()=>actions.saveSettings({showChinese:false}),/storage full/);
 assert.equal(h.state.save.languageLearning.showChinese,true);assert.equal(h.effects.cloud,0);
 h.fail(false);actions.saveSettings({showChinese:false});assert.equal(h.state.save.languageLearning.showChinese,false);
 assert.equal(h.effects.writes,1);assert.equal(h.effects.cloud,1);
});
function change(h,reason){
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='title';
 if(reason==='closed')h.state.panel=null;
 if(reason==='cancelled')h.cancel();
}
for(const reason of ['save','epoch','owner','role','storage','stage','closed','cancelled']){
 test('pending earth practice ignores '+reason+' changes',async()=>{
  const h=harness(),pending=h.open();change(h,reason);await pending;
  assert.equal(h.effects.closed,0);assert.equal(h.effects.opened,0);
 });
 test('old earth practice settings ignore '+reason+' changes',async()=>{
  const h=harness();await h.open();const actions=h.effects.options.at(-1);change(h,reason);
  const before=structuredClone(h.state.save);actions.saveSettings({showChinese:false});
  assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes,0);assert.equal(h.effects.cloud,0);
 });
}
test('an old practice closing cannot close the newer practice panel',async()=>{
 const h=harness();await h.open();const old=h.effects.options.at(-1);await h.open();old.onClosed();
 assert.equal(h.state.panel,'earthpractice');
});
test('concurrent practice opens create one current conversation',async()=>{
 const h=harness();await Promise.all([h.open(),h.open()]);assert.equal(h.effects.opened,1);
});
test('current practice can open settings after closing its chat',async()=>{
 const h=harness();await h.open();const actions=h.effects.options.at(-1);actions.onClosed();actions.openSettings();
 assert.deepEqual(h.effects.panels,['settings']);
});
test('a speech award replacing the save keeps current practice settings usable',async()=>{
 const h=harness();await h.open();const actions=h.effects.options.at(-1);
 assert.equal(actions.onSpeech('line').amount,1);actions.saveSettings({showChinese:false});
 assert.equal(h.state.save.languageLearning.showChinese,false);assert.equal(h.effects.writes,1);
});
