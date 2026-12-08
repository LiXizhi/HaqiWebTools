import test from 'node:test';
import assert from 'node:assert/strict';
import {createEarthController} from '../js/adventure/earth_controller.js';

const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function harness(){
 const state={save:{zone:'earth',position:{x:180,y:90},pendingEncounter:{id:'unfinished'}},roleStorage:{},roleEpoch:1,roleStore:{owner:'one',catalog:{activeId:'hero'}},stage:'title',panel:null,world:{},assets:{content:{}}};
 state.setPanel=value=>{state.panel=value;};
 const service=deferred(),prepared=deferred(),started=deferred(),effects={loads:[],entered:0,titles:0,prepare:0};let progress;
 const earth={rules:{unitsPerDegree:1},prepare:(_geo,options)=>{effects.prepare++;progress=options.onProgress;started.resolve();return prepared.promise;}};
 const controller=createEarthController({nodes:{overlay:{},entry:{hidden:false}},getContext:()=>state,getEarthFn:()=>service.promise,
  showEarthSceneLoadingFn:(data,actions)=>effects.loads.push({data,actions}),enterWorld:()=>effects.entered++,showTitle:()=>effects.titles++});
 return {state,effects,controller,service,prepared,earth,ready:started.promise,progress:()=>progress?.({done:1,total:2}),run:()=>controller.restoreEarthWorld(state.save,{id:'battle'},{announceBeans:true})};
}
const reasons=['save','epoch','owner','role','storage','stage','panel','zone','ticket'];
function change(h,reason){
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='battle';
 if(reason==='panel')h.state.panel='settings';
 if(reason==='zone')h.state.save.zone='town';
 if(reason==='ticket')h.controller.nextTicket();
}
for(const phase of ['service','prepare'])for(const reason of reasons)for(const failure of [false,true])test('earth restore '+phase+' ignores '+reason+(failure?' error':' result'),async()=>{
 const h=harness(),pending=h.run();
 if(phase==='prepare'){h.service.resolve(h.earth);await h.ready;}
 change(h,reason);const before=structuredClone(h.state.save),count=h.effects.loads.length;
 if(phase==='service'){
  h.prepared.resolve({world:{id:'old'},position:{x:1,y:2}});
  if(failure)h.service.reject(Error('old service'));else h.service.resolve(h.earth);
 }else{
  h.progress();
  if(failure)h.prepared.reject(Error('old preparation'));else h.prepared.resolve({world:{id:'old'},position:{x:1,y:2}});
 }
 assert.equal(await pending,false);assert.deepEqual(h.state.save,before);assert.equal(h.state.assets.content.earthWorld,undefined);assert.equal(h.effects.loads.length,count);
 if(phase==='service')assert.equal(h.effects.prepare,0);
});
for(const reason of reasons)test('old earth restore retry and exit ignore '+reason,async()=>{
 const h=harness(),pending=h.run();h.service.resolve(h.earth);await h.ready;h.prepared.reject(Error('offline'));assert.equal(await pending,false);
 const actions=h.effects.loads.find(row=>row.actions?.retry).actions;change(h,reason);actions.retry();actions.exit();
 assert.equal(h.effects.entered,0);assert.equal(h.effects.titles,0);
});
test('current service failure keeps save and exposes retry and exit',async()=>{
 const h=harness(),before=structuredClone(h.state.save),pending=h.run();h.service.reject(Error('offline'));
 assert.equal(await pending,false);assert.deepEqual(h.state.save,before);assert.equal(h.effects.loads.at(-1).data.phase,'error');
 const actions=h.effects.loads.find(row=>row.actions?.retry).actions;actions.retry();actions.exit();assert.equal(h.effects.entered,1);assert.equal(h.effects.titles,1);
});
test('current preparation restores position and unfinished battle remains',async()=>{
 const h=harness(),pending=h.run();h.service.resolve(h.earth);await h.ready;h.progress();const world={id:'current'};
 h.prepared.resolve({world,position:{x:181,y:89}});assert.equal(await pending,true);assert.equal(h.state.assets.content.earthWorld,world);assert.deepEqual(h.state.save.position,{x:181,y:89});assert.deepEqual(h.state.save.pendingEncounter,{id:'unfinished'});
});
