import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createAdventure} from '../js/adventure_core.js';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';
import {installCityDungeons,enterCityDungeon} from '../js/adventure_city_dungeons_core.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));
const source=fs.readFileSync(new URL('../js/adventure/dungeon_controller.js',import.meta.url),'utf8');
const entrySource=source.match(/    async function loadAndEnterCityDungeon\(id, city = null\) \{[\s\S]*?(?=\n    function openCityHotspot)/)?.[0];
assert.ok(entrySource);
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
const turn=()=>new Promise(resolve=>setImmediate(resolve));
function harness({waitWarm=false,waitWorld=false}={}){
 const content=read('data/adventure/chapter.json');content.worldMaps={camp:read(content.worldMapIndex.islands.camp.file)};content.dungeons=[];
 installCityDungeons(content,read('data/adventure/earth/cities/shenzhen.json'));
 const save=createAdventure(content),id='city:shenzhen:shekou';save.zone='earth';save.position={x:7057390,y:1618965};save.cityFallback={obsolete:true};
 const state={save,stage:'world',panel:'earth',roleEpoch:1,roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'hero'}},assets:{content}};
 state.setPanel=value=>{state.panel=value;};state.setSave=value=>{state.save=value;};
 const load=deferred(),warm=deferred(),world=deferred(),effects={loads:0,writes:[],entered:0,teleports:0,closed:0,views:[]};let fail=false,ticket=0,loadOptions;
 state.assets.dungeons={load:(_id,options)=>{effects.loads++;loadOptions=options;return load.promise;}};
 state.assets.warmNearby=async()=>{if(waitWarm)await warm.promise;};
 const commitSave=createSaveCommitter({getContext:()=>state,saveLocal:next=>{if(fail)throw Error('storage full');effects.writes.push(structuredClone(next));}}).commitSave;
 const context=vm.createContext({structuredClone,crypto:globalThis.crypto,dungeonLoading:null,getContext:()=>state,
  close:()=>{effects.closed++;state.panel=null;ticket++;},earth:{nextTicket:()=>++ticket,currentTicket:()=>ticket},
  nodes:{overlay:{}},renderEarthLoading:(_node,view)=>effects.views.push(view),islandSocial:()=>({team:[]}),
  enterCityDungeon,W:{createWorld:()=>({})},saveCommitter:{commitSave},
  enterWorld:async next=>{assert.equal(effects.writes.length,1);effects.entered++;state.save=next;state.panel=null;ticket++;if(waitWorld)await world.promise;},
  showTeleportEffect:()=>effects.teleports++,
 });
 vm.runInContext(entrySource+'\nthis.enter=loadAndEnterCityDungeon;',context);
 return {state,effects,load,warm,world,enter:()=>context.enter(id),fail:value=>{fail=value;},invalidate:()=>ticket++,isCurrent:()=>loadOptions.isCurrent()};
}
test('city entry preserves the original location on failed save and allows retry',async()=>{
 const h=harness(),identity=h.state.save,before=structuredClone(identity);h.fail(true);const pending=h.enter();h.load.resolve();await pending;
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.entered,0);assert.equal(h.effects.teleports,0);assert.equal(h.effects.writes.length,0);
 assert.match(h.effects.views.at(-1).message,/storage full/);assert.equal(typeof h.effects.views.at(-1).retry,'function');
 h.fail(false);h.effects.views.at(-1).retry();await turn();assert.equal(h.state.save,identity);assert.equal(h.state.save.zone,'city:shenzhen:shekou');
 assert.equal('cityFallback' in h.state.save,false);assert.equal('cityFallback' in h.effects.writes[0],false);
 assert.equal(h.effects.entered,1);assert.equal(h.effects.teleports,1);
});
test('closing the active city loader cancels its pending entrance',async()=>{
 const h=harness(),before=structuredClone(h.state.save),pending=h.enter();h.effects.views[0].close();h.load.resolve();await pending;
 assert.equal(h.state.panel,null);assert.deepEqual(h.state.save,before);assert.equal(h.effects.entered,0);assert.equal(h.effects.writes.length,0);
});
function change(h,reason){
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='title';
 if(reason==='zone')h.state.save.zone='town';
 if(reason==='panel')h.state.panel='settings';
 if(reason==='ticket')h.invalidate();
}
for(const phase of ['load','warm'])for(const reason of ['save','epoch','owner','role','storage','stage','zone','panel','ticket'])test('city '+phase+' ignores changed '+reason,async()=>{
 const h=harness({waitWarm:phase==='warm'}),pending=h.enter();
 if(phase==='warm'){h.load.resolve();await turn();}
 change(h,reason);const before=structuredClone(h.state.save);assert.equal(h.isCurrent(),false);
 h.load.resolve();h.warm.resolve();await pending;
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes.length,0);assert.equal(h.effects.entered,0);assert.equal(h.effects.teleports,0);
});
test('stale city loading close and retry callbacks preserve the new panel',async()=>{
 const h=harness(),pending=h.enter(),initial=h.effects.views[0];h.load.reject(Error('offline'));await pending;
 const retry=h.effects.views.at(-1).retry;h.state.panel='settings';const closes=h.effects.closed,loads=h.effects.loads;
 initial.close();retry();await turn();
 assert.equal(h.state.panel,'settings');assert.equal(h.effects.closed,closes);assert.equal(h.effects.loads,loads);
});
for(const reason of ['owner','role','storage','stage','panel'])test('late city failure does not replace the UI after '+reason,async()=>{
 const h=harness(),pending=h.enter();change(h,reason);h.load.reject(Error('offline'));await pending;
 assert.equal(h.effects.views.length,1);assert.equal(h.effects.writes.length,0);
});
for(const reason of ['owner','role','storage','stage','panel'])test('city scene completion ignores changed '+reason,async()=>{
 const h=harness({waitWorld:true}),pending=h.enter();h.load.resolve();await turn();assert.equal(h.effects.entered,1);
 change(h,reason);h.world.resolve();await pending;assert.equal(h.effects.teleports,0);
});
