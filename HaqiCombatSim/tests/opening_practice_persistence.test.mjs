import test from 'node:test';
import assert from 'node:assert/strict';
import {createOpeningController} from '../js/adventure/opening_controller.js';

function harness(kind){
 const event={id:'practice-one',language:'en',word:'hello',valid:true,at:100};
 const ctx={save:{openingJourney:{version:1,phase:'explain'}},roleEpoch:1,roleStorage:{},
  roleStore:{owner:'one',catalog:{activeId:'hero'}},storageWarning:false};
 if(kind==='opening')ctx.save.openingJourney.practice=event;
 if(kind==='wordplay')ctx.save.openingJourney.wordplay={practices:[event]};
 if(kind==='forest')ctx.save.forestCommission={practice:event};
 if(kind==='forge')ctx.save.forgeCommission={practice:[event]};
 ctx.setSave=value=>{ctx.save=value;};ctx.setStorageWarning=value=>{ctx.storageWarning=value;};
 let resolve,reject,started,fail=false,mode='throw',first=true;
 const ready=new Promise(done=>{started=done;});
 const pending=new Promise((a,b)=>{resolve=a;reject=b;}),effects={records:[],writes:0,toasts:[]};
 const persist=()=>{if(fail){ctx.storageWarning=true;if(mode==='throw')throw Error('storage full');return;}ctx.storageWarning=false;effects.writes++;};
 const controller=createOpeningController({getContext:()=>ctx,nodes:{overlay:{}},
  recordWordPracticeFn:async(event,valid)=>{effects.records.push({event,valid});started();if(first){first=false;return pending;}return {persisted:valid()};},
  persist,saveLocal:persist,queueCloudSave(){},paintHud(){},toast:message=>effects.toasts.push(message),
 });
 const run=()=>kind==='opening'?controller.drainOpeningPractice():kind==='wordplay'?controller.drainWordplayPractice():controller.drainForestPractice();
 const queued=save=>kind==='opening'?save.openingJourney?.practice:kind==='wordplay'?save.openingJourney?.wordplay?.practices?.[0]:kind==='forest'?save.forestCommission?.practice:save.forgeCommission?.practice?.[0];
 return {ctx,effects,event,run,queued,resolve,reject,fail:(value,nextMode='throw')=>{fail=value;mode=nextMode;},
  async begin(){const task=run();await ready;assert.equal(effects.records.length,1);return {task};}};
}
const changes={owner:h=>{h.ctx.roleStore.owner='two';},role:h=>{h.ctx.roleStore.catalog.activeId='other';},
 storage:h=>{h.ctx.roleStorage={};},epoch:h=>{h.ctx.roleEpoch++;},save:h=>{h.ctx.save={};}};
for(const kind of ['opening','wordplay','forest','forge']){
 for(const [name,change]of Object.entries(changes))for(const failed of [false,true])test(`${kind}: ${name} switch invalidates ${failed?'failed':'completed'} practice recording`,async()=>{
  const h=harness(kind),original=h.ctx.save,{task}=await h.begin();change(h);
  assert.equal(h.effects.records[0].valid(),false);
  if(failed)h.reject(Error('old record failed'));else h.resolve({persisted:true});await task;
  assert.equal(h.queued(original),h.event);assert.equal(h.effects.writes,0);assert.deepEqual(h.effects.toasts,[]);
 });
 for(const mode of (kind==='forest'||kind==='forge'?['throw','warning']:['throw']))test(`${kind}: ${mode} storage failure retains receipt and retry clears it once`,async()=>{
  const h=harness(kind),{task}=await h.begin();h.fail(true,mode);h.resolve({persisted:true});await task;
  assert.equal(h.queued(h.ctx.save)?.id,h.event.id);assert.equal(h.effects.writes,0);
  h.fail(false);await h.run();assert.equal(h.queued(h.ctx.save),undefined);assert.equal(h.effects.writes,1);
  await h.run();assert.equal(h.effects.writes,1);
 });
 test(kind+': unsuccessful vocabulary storage leaves pending receipt for retry',async()=>{
  const h=harness(kind),{task}=await h.begin();h.resolve({persisted:false});await task;
  assert.equal(h.queued(h.ctx.save)?.id,h.event.id);assert.equal(h.effects.writes,0);
  await h.run();assert.equal(h.queued(h.ctx.save),undefined);assert.equal(h.effects.writes,1);
 });
}
test('wordplay clears several receipts even when successful commits replace the save',async()=>{
 const h=harness('wordplay');h.ctx.save.openingJourney.wordplay.practices.push({...h.event,id:'practice-two',word:'jump'});
 const {task}=await h.begin();h.resolve({persisted:true});await task;
 assert.equal(h.ctx.save.openingJourney.wordplay.practices.length,0);assert.equal(h.effects.writes,2);assert.equal(h.effects.records.length,2);
});

for(const rejected of [false,true])test('wordplay hands a replaced save to the next drain after the old record '+(rejected?'fails':'finishes'),async()=>{
 const h=harness('wordplay'),old=h.ctx.save,{task}=await h.begin();
 h.ctx.save=structuredClone(old);h.ctx.roleEpoch++;h.ctx.roleStorage={};h.ctx.roleStore.catalog.activeId='new-hero';
 const retry=h.run();
 if(rejected)h.reject(Error('old record failed'));else h.resolve({persisted:true});
 await Promise.all([task,retry]);
 assert.equal(h.queued(old),h.event);assert.equal(h.queued(h.ctx.save),undefined);
 assert.equal(h.effects.records.length,2);assert.equal(h.effects.writes,1);assert.deepEqual(h.effects.toasts,[]);
});

test('wordplay remembers one explicit retry during a pending unsuccessful write',async()=>{
 const h=harness('wordplay'),{task}=await h.begin();const retry=h.run();
 h.resolve({persisted:false});await Promise.all([task,retry]);
 assert.equal(h.queued(h.ctx.save),undefined);assert.equal(h.effects.records.length,2);assert.equal(h.effects.writes,1);
});
