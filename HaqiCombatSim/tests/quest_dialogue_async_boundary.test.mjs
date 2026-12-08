import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuestDialogueController} from '../js/adventure/quest_dialogue_controller.js';
function harness(){
 let resolve,reject;
 let task;
 const defer=()=>{task=new Promise((yes,no)=>{resolve=yes;reject=no;});};defer();
 const effects={done:0,saved:0,cloud:0,painted:0,pet:0,toasts:[]};
 const state={stage:'world',roleEpoch:1,roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'hero'}},
  save:{zone:'town'},world:{},panel:'dialogue',assets:{content:{}},dialog:{npcId:1,lines:[{}],index:0}};
 state.dialogDone=()=>{effects.done++;return 'practice';};
 state.setDialog=value=>{state.dialog=value;};state.setDialogDone=value=>{state.dialogDone=value;};
 const controller=createQuestDialogueController({getContext:()=>state,nodes:{overlay:{}},model:()=>({}),renderDialogue:()=>effects.painted++,
  missingRewardPets:()=>['pet'],loadPet:()=>task,currentQuestFn:()=>null,opening:{},
  petScene:()=>({dialogue:()=>effects.pet++}),safely:fn=>fn(),toast:msg=>effects.toasts.push(msg),
  persist:()=>effects.saved++,queueCloudSave:()=>effects.cloud++,paintHud(){},close(){state.dialog=null;},rewardFeedback:{hasPendingItems:false},
 });
 return {state,effects,controller,resolve:()=>resolve({id:'pet'}),reject:()=>reject(Error('offline')),defer,start:()=>controller.nextDialogue()};
}
function change(h,reason){
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='title';
 if(reason==='panel')h.state.panel=null;
 if(reason==='zone')h.state.save.zone='ice';
 if(reason==='world')h.state.world={};
 if(reason==='dialogue')h.state.dialog={...h.state.dialog};
 if(reason==='lines')h.state.dialog.lines=[{}];
 if(reason==='callback')h.state.dialogDone=()=>{h.effects.done++;return 'practice';};
}
for(const reason of ['save','epoch','owner','role','storage','stage','panel','zone','world','dialogue','lines','callback']){
 test('dialogue does not finish after '+reason,async()=>{
  const h=harness(),pending=h.start();change(h,reason);h.resolve();await pending;
  assert.equal(h.effects.done,0);assert.equal(h.effects.saved,0);assert.equal(h.effects.pet,0);assert.equal(h.effects.toasts.length,0);
 });
 test('dialogue suppresses stale load errors after '+reason,async()=>{
  const h=harness(),pending=h.start();change(h,reason);h.reject();await pending;
  assert.equal(h.effects.toasts.length,0);assert.equal(h.effects.done,0);
 });
}
test('double clicking a practice confirmation runs it once',async()=>{
 const h=harness(),first=h.start(),second=h.start();h.resolve();await Promise.all([first,second]);assert.equal(h.effects.done,1);
});
test('a current pet load failure leaves the dialogue available for retry',async()=>{
 const h=harness(),first=h.start();h.reject();await first;assert.deepEqual(h.effects.toasts,['offline']);assert.equal(h.effects.done,0);
 h.defer();const second=h.start();h.resolve();await second;assert.equal(h.effects.done,1);
});
test('an ordinary completed dialogue still persists and returns to NPC choices',async()=>{
 const h=harness();h.state.dialogDone=()=>{h.effects.done++;};const pending=h.start();h.resolve();await pending;
 assert.equal(h.effects.done,1);assert.equal(h.effects.pet,1);assert.equal(h.effects.saved,1);assert.equal(h.effects.cloud,1);
 assert.deepEqual(h.state.dialog,{npcId:1});assert.equal(h.effects.painted,1);
});
