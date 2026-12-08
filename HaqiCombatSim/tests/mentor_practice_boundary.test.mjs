import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createOpeningController} from '../js/adventure/opening_controller.js';
import {installExpansion} from '../js/adventure_expansion_core.js';

const read=name=>JSON.parse(fs.readFileSync(new URL('../data/'+name,import.meta.url),'utf8'));
const {dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function harness(){
 const animation=deferred(),speech=deferred(),effects={stops:0,errors:[],writes:0,renders:0};let actions;
 const ctx={save:{seed:41,languageLearning:{target:'en',native:'zh-CN'}},roleEpoch:1,roleStorage:{},
  roleStore:{owner:'one',catalog:{activeId:'hero'}},stage:'world',panel:null,assets:{dataset,content:{npcs:{}}}};
 ctx.setSave=value=>{ctx.save=value;};ctx.setPanel=value=>{ctx.panel=value;};
 const controller=createOpeningController({getContext:()=>ctx,nodes:{overlay:{querySelector:()=>({})}},model:()=>({}),
  close:()=>{ctx.panel=null;},currentQuestFn:()=>({id:63010}),
  renderMentorPractice:(_root,_model,_lesson,cb)=>{actions=cb;effects.renders++;},
  playMentorPracticeCastFn:()=>animation.promise,dialogueVoice:()=>({speak:()=>speech.promise}),
  spellSound:{play(){},track(){},stopCast:()=>effects.stops++},
  safely:async fn=>{try{return await fn();}catch(error){effects.errors.push(error.message);return false;}},
  commitSave(){},commitReward:()=>{effects.writes++;},paintHud(){},track(){},
 });
 controller.openMentorPractice(36209);
 return {ctx,controller,effects,animation,speech,get actions(){return actions;}};
}
const changes={owner:h=>{h.ctx.roleStore.owner='two';},role:h=>{h.ctx.roleStore.catalog.activeId='other';},
 storage:h=>{h.ctx.roleStorage={};},epoch:h=>{h.ctx.roleEpoch++;},save:h=>{h.ctx.save=structuredClone(h.ctx.save);},
 panel:h=>{h.ctx.panel='pets';},stage:h=>{h.ctx.stage='title';},language:h=>{h.ctx.save.languageLearning.target='ja';}};
for(const [name,change]of Object.entries(changes)){
 test('mentor callbacks cannot advance a stale '+name+' session',async()=>{
  const h=harness(),session=h.controller.getMentorPractice(),before=JSON.stringify(session.lesson),renders=h.effects.renders;
  change(h);h.actions.select('Life_SingleHeal_Level0');h.animation.resolve();h.speech.resolve();await h.actions.target('companion');
  h.actions.retry();await h.actions.listen();session.lesson.done=true;await h.actions.complete();
  session.lesson.done=false;assert.equal(JSON.stringify(session.lesson),before);
  assert.equal(h.effects.writes,0);assert.equal(h.effects.renders,renders);
 });
 for(const reject of [false,true])test(`mentor animation ${reject?'failure':'completion'} is quiet after ${name} changes`,async()=>{
  const h=harness();h.actions.select('Life_SingleHeal_Level0');
  const previous=globalThis.matchMedia;globalThis.matchMedia=()=>({matches:false});
  try{
   const pending=h.actions.target('companion');assert.equal(h.controller.getMentorPractice().busy,true);
   change(h);const renders=h.effects.renders;
   if(reject)h.animation.reject(Error('old animation'));else h.animation.resolve();await pending;
   assert.equal(h.effects.stops,0);assert.equal(h.effects.renders,renders);assert.deepEqual(h.effects.errors,[]);
  }finally{globalThis.matchMedia=previous;}
 });
 test('mentor speech failure is quiet after '+name+' changes',async()=>{
  const h=harness(),pending=h.actions.listen();change(h);h.speech.reject(Error('old speech'));await pending;
  assert.deepEqual(h.effects.errors,[]);
 });
}
test('current mentor animation and speech failures remain visible and allow retry',async()=>{
 const h=harness(),previous=globalThis.matchMedia;globalThis.matchMedia=()=>({matches:false});
 try{
  h.actions.select('Life_SingleHeal_Level0');const cast=h.actions.target('companion');h.animation.reject(Error('animation failed'));await cast;
  assert.equal(h.controller.getMentorPractice().busy,false);assert.deepEqual(h.effects.errors,['animation failed']);assert.equal(h.effects.stops,1);
  const say=h.actions.listen();h.speech.reject(Error('speech failed'));await say;assert.deepEqual(h.effects.errors,['animation failed','speech failed']);
  h.actions.retry();assert.equal(h.controller.getMentorPractice().lesson.done,false);
 }finally{globalThis.matchMedia=previous;}
});
