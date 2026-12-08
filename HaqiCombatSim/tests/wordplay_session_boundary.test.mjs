import test from 'node:test';
import assert from 'node:assert/strict';
import {createOpeningController} from '../js/adventure/opening_controller.js';

function harness(){
 const ctx={save:{zone:'camp',openingJourney:{version:1,phase:'done',wordplay:{practices:[]}}},roleEpoch:1,roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'hero'}},stage:'world',panel:null,assets:{content:{}}};
 const effects={writes:0,closes:0,tracked:0,disposed:0,records:0};let options,outcome='success';
 ctx.setSave=value=>{ctx.save=value;};ctx.setPanel=value=>{ctx.panel=value;};ctx.clearMovementPath=()=>{};ctx.setStorageWarning=()=>{};
 const controller=createOpeningController({getContext:()=>ctx,nodes:{overlay:{},world:{}},model:()=>({save:ctx.save}),
  close:()=>{ctx.panel=null;effects.closes++;controller.closeAll();},createLearningVoiceFn:()=>({}),
  openCompanionWordplayFn:opts=>{options=opts;assert.equal(opts.getState().active,true);return {dispose:()=>effects.disposed++};},
  commitSave:undefined,saveLocal:()=>effects.writes++,queueCloudSave(){},paintHud(){},track:()=>effects.tracked++,toast(){},
  persistRewardFn:save=>{if(outcome==='throw')throw Error('storage full');const next=structuredClone(save);next.completed=(next.completed||0)+1;effects.writes++;return {save:next,result:{accepted:outcome==='success'}};},
  recordWordPracticeFn:async()=>{effects.records++;return {persisted:true};},
 });
 controller.startCompanionWordplay();
 return {ctx,controller,effects,get options(){return options;},outcome:value=>{outcome=value;}};
}
const changes={save:h=>{h.ctx.save=structuredClone(h.ctx.save);},storage:h=>{h.ctx.roleStorage={};},owner:h=>{h.ctx.roleStore.owner='two';},role:h=>{h.ctx.roleStore.catalog.activeId='other';},epoch:h=>{h.ctx.roleEpoch++;},stage:h=>{h.ctx.stage='battle';},panel:h=>{h.ctx.panel='pets';},zone:h=>{h.ctx.save.zone='town';},battle:h=>{h.ctx.save.pendingEncounter={id:'fight'};}};
for(const [reason,change] of Object.entries(changes))test('wordplay controller ignores '+reason+' changes',()=>{
 const h=harness(),options=h.options,closes=h.effects.closes;change(h);
 assert.equal(options.getState().active,false);assert.equal(options.commit({type:'test'}),false);options.onClose();options.onDone();
 assert.equal(h.effects.writes,0);assert.equal(h.effects.closes,closes);assert.equal(h.effects.tracked,0);
});
test('replaced wordplay session callbacks cannot close or reward the newer round',()=>{
 const h=harness(),old=h.options;h.controller.startCompanionWordplay();const closes=h.effects.closes;
 assert.equal(old.getState().active,false);assert.equal(h.options.getState().active,true);assert.equal(old.commit({}),false);old.onClose();old.onDone();
 assert.equal(h.effects.closes,closes);assert.equal(h.effects.writes,0);assert.equal(h.effects.tracked,0);
});
test('wordplay stays active across its own saves and vocabulary receipt cleanup',async()=>{
 const h=harness(),options=h.options;assert.equal(options.commit({}).accepted,true);assert.equal(options.getState().active,true);
 h.ctx.save.openingJourney.wordplay.practices.push({id:'one',word:'hello',language:'en'});await options.drain();
 assert.equal(h.effects.records,1);assert.equal(h.ctx.save.openingJourney.wordplay.practices.length,0);assert.equal(options.getState().active,true);
 assert.equal(options.commit({}).accepted,true);assert.equal(h.ctx.save.completed,2);options.onDone();options.onDone();assert.equal(h.effects.tracked,1);assert.equal(h.effects.disposed,1);
});
test('failed and rejected wordplay commits leave the current session retryable',()=>{
 const h=harness(),before=structuredClone(h.ctx.save);h.outcome('throw');assert.throws(()=>h.options.commit({}),/storage full/);assert.equal(h.options.getState().active,true);assert.deepEqual(h.ctx.save,before);
 h.outcome('reject');assert.equal(h.options.commit({}),false);assert.equal(h.options.getState().active,true);assert.deepEqual(h.ctx.save,before);
 h.outcome('success');assert.equal(h.options.commit({}).accepted,true);assert.equal(h.options.getState().active,true);
});
