import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';
import {awardDailySpeech,DAILY_BUFF_NAMES} from '../js/language_daily_buff_core.js';

const source=fs.readFileSync(new URL('../js/adventure/conversation_learning_controller.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'').replaceAll('export function ','function ');
function harness({duo=false,refused=false}={}){
 const calls={writes:0,cloud:0,hud:0,rewards:0},conversations=[];let failure=false;
 const make=seed=>({seed,revision:0,zone:'camp',position:{x:0,y:0},languageLearning:{enabled:true,native:'zh-CN',target:'en'}});
 const state={save:make(1),stage:'world',roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'a'}},assets:{content:{}}};
 state.setSave=next=>{state.save=next;};
 const local={active:duo,second:make(2),commitRole(owner,next){calls.writes++;if(failure)throw Error('quota');if(owner)this.second=next;else state.save=next;calls.hud++;}};
 const context={structuredClone,Date,createSaveCommitter,awardDailySpeech,DAILY_BUFF_NAMES,setGlossAligner(){},createTutor:()=>({}),createCharacterConversation:options=>{conversations.push(options);return {};},createLanguageAdventure:()=>({})};
 vm.createContext(context);vm.runInContext(source,context);
 const controller=context.createConversationLearningController({getContext:()=>state,membership:()=>({}),localPlay:()=>local,
  persist(){calls.writes++;state.storageWarning=failure;},saveLocal(){calls.writes++;if(failure)throw Error('quota');},queueCloudSave(){calls.cloud++;},paintHud(){calls.hud++;},globalReward:{show(){calls.rewards++;}},
  ...(refused?{commitSave:()=>null,commitReward:()=>null}:{})});
 return{controller,state,local,calls,conversations,fail(value){failure=value;}};
}
for(const [name,duo,owner] of [['solo',false,0],['duo first',true,0],['duo second',true,1]]){
 test(`${name} speech save failure preserves both roles and permits the same event to retry`,()=>{
  const h=harness({duo}),before=JSON.stringify([h.state.save,h.local.second]);h.fail(true);
  assert.throws(()=>h.controller.awardLanguageSpeech('line-one','attack',owner),/quota/);
  assert.equal(JSON.stringify([h.state.save,h.local.second]),before);assert.equal(h.calls.rewards,0);assert.equal(h.calls.hud,0);assert.equal(h.calls.cloud,0);
  h.fail(false);const result=h.controller.awardLanguageSpeech('line-one','attack',owner);
  assert.equal(result.key,'attack');assert.equal(result.total,1);assert.equal((owner?h.local.second:h.state.save).dailyLanguageBuff.counts.attack,1);
  assert.equal(h.calls.writes,2);assert.equal(h.calls.rewards,1);assert.equal(h.calls.hud,1);assert.equal(h.calls.cloud,1);
 });
 test(`${name} duplicate speech neither saves nor displays another reward`,()=>{
  const h=harness({duo});h.controller.awardLanguageSpeech('line-one','attack',owner);const before={...h.calls};
  assert.equal(h.controller.awardLanguageSpeech('line-one','attack',owner),null);assert.deepEqual(h.calls,before);
  assert.equal((owner?h.local.second:h.state.save).dailyLanguageBuff.counts.attack,1);
 });
}
test('inactive second player cannot receive or save a speech reward',()=>{
 const h=harness(),before=JSON.stringify([h.state.save,h.local.second]);
 assert.equal(h.controller.awardLanguageSpeech('old-second','hp',1),null);assert.equal(JSON.stringify([h.state.save,h.local.second]),before);assert.equal(h.calls.writes,0);
});
test('refused speech commit cannot advertise or consume an award',()=>{
 const h=harness({refused:true}),before=JSON.stringify(h.state.save);
 assert.throws(()=>h.controller.awardLanguageSpeech('line-one','attack'),/保存/);assert.equal(JSON.stringify(h.state.save),before);assert.equal(h.calls.rewards,0);
});

for(const [name,duo,owner] of [['solo',false,0],['duo first',true,0],['duo second',true,1]])test(`${name} gift saves through the owning role and retains both saves on failure`,()=>{
 const h=harness({duo});if(owner)h.controller.createRoleConversation(owner);
 const commit=h.conversations.at(-1).commit,before=JSON.stringify([h.state.save,h.local.second]);
 const next=structuredClone(owner?h.local.second:h.state.save);next.giftMarker=true;
 h.fail(true);assert.throws(()=>commit(next),/quota/);assert.equal(JSON.stringify([h.state.save,h.local.second]),before);assert.equal(h.calls.cloud,0);
 h.fail(false);commit(next);assert.equal((owner?h.local.second:h.state.save).giftMarker,true);
 assert.equal((owner?h.state.save:h.local.second).giftMarker,undefined);assert.equal(h.calls.cloud,1);assert.equal(h.calls.hud,1);
});

test('inactive second-player gift cannot replace the first player save',()=>{
 const h=harness({duo:true});h.controller.createRoleConversation(1);const commit=h.conversations.at(-1).commit;
 h.local.active=false;const before=JSON.stringify([h.state.save,h.local.second]);
 assert.throws(()=>commit({...h.local.second,giftMarker:true}),/第二位玩家/);
 assert.equal(JSON.stringify([h.state.save,h.local.second]),before);assert.equal(h.calls.writes,0);
});

test('refused gift commit reports failure before the conversation confirms a gift',()=>{
 const h=harness({refused:true}),before=JSON.stringify(h.state.save);
 assert.throws(()=>h.conversations[0].commit({...h.state.save,giftMarker:true}),/保存/);
 assert.equal(JSON.stringify(h.state.save),before);assert.equal(h.calls.cloud,0);
});
