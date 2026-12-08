import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createAdventure} from '../js/adventure_core.js';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';
import {locationSnapshot} from '../js/adventure_coordinates_core.js';
import {dungeonFor} from '../js/adventure_dungeons_core.js';

const content=JSON.parse(fs.readFileSync(new URL('../data/adventure/chapter.json',import.meta.url),'utf8'));
const source=fs.readFileSync(new URL('../js/adventure/earth_controller.js',import.meta.url),'utf8');
const travel=source.match(/    async function travelEarth\(geo\) \{[\s\S]*?(?=\n    async function practiceEarth)/)?.[0];
assert.ok(travel);
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function harness(){
 const state={save:createAdventure(content),roleStorage:{},roleEpoch:1,roleStore:{owner:'one',catalog:{activeId:'hero'}},stage:'world',panel:'earthmap',assets:{content:structuredClone(content)}};
 state.setSave=value=>{state.save=value;};
 const loading=deferred(),started=deferred(),world=deferred(),effects={writes:0,enters:0,toasts:[],loads:[],visits:0,teleports:0};let fail=false;
 const saveCommitter=createSaveCommitter({getContext:()=>state,saveLocal:()=>{if(fail)throw Error('storage full');effects.writes++;},queueCloudSave(){},paintHud(){}});
 const service={prepare:()=>{started.resolve();return loading.promise;}};
 const context=vm.createContext({structuredClone,getContext:()=>state,earthTraveling:false,earthViewTicket:0,earthOwner:null,earthView:{busy(){},error(){}},
  dungeonFor,locationSnapshot,saveCommitter,getEarth:async()=>service,toast:text=>effects.toasts.push(text),
  showEarthSceneLoading:(data,actions)=>effects.loads.push({data,actions}),showTitle(){},bindWorldObjectsChanged(){},
  enterWorld:async()=>{effects.enters++;await world.promise;},earthPlaces:{visit:async()=>{effects.visits++;}},showTeleportEffect:()=>effects.teleports++});
 vm.runInContext(travel+'\nthis.travel=travelEarth;',context);
 return {state,effects,context,loading,world,ready:started.promise,fail:value=>{fail=value;},start:()=>context.travel({id:'city',name:'City'}),
  async prepare(){await Promise.resolve();await Promise.resolve();loading.resolve({position:{x:12,y:34},world:{isEarth:true}});await new Promise(resolve=>setImmediate(resolve));}};
}
function change(h,reason){
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='title';
 if(reason==='panel')h.state.panel='settings';
 if(reason==='ticket')h.context.earthViewTicket++;
}
for(const reason of ['save','epoch','owner','role','storage','stage','panel','ticket'])for(const failure of [false,true])test('pending earth travel ignores '+reason+(failure?' error':' result'),async()=>{
 const h=harness();h.world.resolve();const pending=h.start();await h.ready;change(h,reason);const before=structuredClone(h.state.save),loadCount=h.effects.loads.length;
 if(failure)h.loading.reject(Error('old request'));else h.loading.resolve({position:{x:12,y:34},world:{isEarth:true}});
 await pending;assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes,0);assert.equal(h.effects.enters,0);assert.equal(h.effects.loads.length,loadCount);assert.deepEqual(h.effects.toasts,[]);
});
test('earth travel saves before moving and retries storage failure',async()=>{
 const h=harness(),original=h.state.save,before=structuredClone(original);h.world.resolve();h.fail(true);const first=h.start();await h.prepare();await first;
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.enters,0);assert.equal(h.effects.loads.at(-1).data.phase,'error');
 h.fail(false);h.world.resolve();await h.start();assert.equal(h.state.save,original);assert.equal(h.state.save.zone,'earth');assert.deepEqual(h.state.save.position,{x:12,y:34});assert.ok(h.state.save.earthReturn);assert.equal(h.effects.writes,1);assert.equal(h.effects.enters,1);assert.equal(h.effects.teleports,1);
});
for(const reason of ['save','epoch','owner','role','storage','stage','panel'])for(const failure of [false,true])test('earth world return ignores '+reason+(failure?' error':' result'),async()=>{
 const h=harness(),pending=h.start();await h.prepare();assert.equal(h.effects.enters,1);change(h,reason);
 if(failure)h.world.reject(Error('old world'));else h.world.resolve();await pending;
 assert.equal(h.effects.teleports,0);assert.equal(h.effects.visits,0);assert.deepEqual(h.effects.toasts,[]);
});
test('normal world closing the map still completes travel',async()=>{
 const h=harness(),pending=h.start();await h.prepare();h.context.earthViewTicket++;h.state.panel=null;h.world.resolve();await pending;
 assert.equal(h.effects.teleports,1);assert.equal(h.effects.visits,1);assert.equal(h.effects.writes,1);
});
