import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as A from '../js/adventure_core.js';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';
import {installCityDungeons,enterCityDungeon,leaveCityDungeon} from '../js/adventure_city_dungeons_core.js';
import {dungeonFor,leaveDungeon,installDungeons,enterDungeon} from '../js/adventure_dungeons_core.js';
import {travelStatus,islandName} from '../js/adventure_world_map_core.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));
const source=fs.readFileSync(new URL('../js/adventure/dungeon_controller.js',import.meta.url),'utf8');
const departureSource=source.match(/    function exitDungeon\(\) \{[\s\S]*?(?=\n    function getState)/)?.[0];
assert.ok(departureSource);
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
const turn=()=>new Promise(resolve=>setImmediate(resolve));
function harness({city=true,nested=false,normal=false,confirmation=false,waitWorld=false}={}){
 const content=read('data/adventure/chapter.json');content.worldMaps={camp:read(content.worldMapIndex.islands.camp.file)};content.dungeons=[];
 installCityDungeons(content,read('data/adventure/earth/cities/shenzhen.json'));
 const save=A.createAdventure(content);
 if(normal){installDungeons(content,read('data/adventure/combat.json'),read('data/adventure/dungeons.json'),read('data/kids/cards.json'));enterDungeon(save,content,'dungeon:HaqiTown_FireCavern');save.dungeonLanguageBuff={power:2};}
 else if(city){save.zone='earth';save.position={x:7057390,y:1618965};if(nested)enterCityDungeon(save,content,'city:shenzhen:overview');enterCityDungeon(save,content,'city:shenzhen:shekou');save.cityFallback={obsolete:true};}
 const state={save,stage:'world',panel:null,roleEpoch:1,roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'hero'}},assets:{content},world:{isCityDungeon:city&&!normal}};
 state.setSave=value=>{state.save=value;};
 const confirm=deferred(),world=deferred(),effects={writes:[],entered:0,cloud:0,resets:0,teleports:0,toasts:[],errors:[]};let fail=false;
 const commitSave=createSaveCommitter({getContext:()=>state,saveLocal:next=>{if(fail)throw Error('storage full');effects.writes.push(structuredClone(next));}}).commitSave;
 const context=vm.createContext({structuredClone,getContext:()=>state,leaveCityDungeon,leaveDungeon,dungeonFor,A,islandName,tr:x=>x,
  travelStatus:(...args)=>({...travelStatus(...args),requiresConfirmation:confirmation}),askAdventureConfirm:()=>confirm.promise,
  saveCommitter:{commitSave},safely:fn=>{try{return Promise.resolve(fn()).catch(error=>{effects.errors.push(error.message);return false;});}catch(error){effects.errors.push(error.message);return false;}},
  enterWorld:async next=>{effects.entered++;state.save=next;state.panel=null;if(waitWorld)await world.promise;},
  queueCloudSave:()=>effects.cloud++,earth:{resetSession:()=>effects.resets++},showTeleportEffect:()=>effects.teleports++,toast:message=>effects.toasts.push(message),
 });
 vm.runInContext(departureSource+'\nthis.exit=exitDungeon;this.go=travel;',context);
 return {state,effects,confirm,world,exit:()=>context.exit(),go:zone=>context.go(zone),fail:value=>{fail=value;}};
}
for(const action of ['exit','travel'])test(action+' keeps the original city and return stack after failed storage, then retries',async()=>{
 const h=harness(),identity=h.state.save,before=structuredClone(identity);h.fail(true);
 await (action==='exit'?h.exit():h.go('camp'));
 assert.deepEqual(h.state.save,before);assert.equal(h.state.save,identity);assert.equal(h.effects.entered,0);assert.equal(h.effects.cloud,0);assert.equal(h.effects.resets,0);assert.equal(h.effects.teleports,0);
 assert.deepEqual(h.effects.errors,['storage full']);h.fail(false);await (action==='exit'?h.exit():h.go('camp'));
 assert.equal(h.effects.writes.length,1);assert.equal(h.effects.entered,1);assert.equal(h.state.save,identity);assert.equal(h.state.save.zone,action==='exit'?'earth':'camp');
 assert.equal('cityReturnStack' in h.state.save,false);assert.equal('cityFallback' in h.state.save,false);assert.deepEqual(h.effects.writes[0].position,h.state.save.position);
});
test('invalid destination does not leave a city or persist partial travel',async()=>{
 const h=harness(),before=structuredClone(h.state.save);await h.go('unknown');assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes.length,0);assert.equal(h.effects.entered,0);assert.equal(h.effects.errors.length,1);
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
 if(reason==='world')h.state.world={isCityDungeon:false};
}
for(const reason of ['save','epoch','owner','role','storage','stage','zone','panel','world'])test('travel confirmation ignores changed '+reason,async()=>{
 const h=harness({confirmation:true}),pending=h.go('camp');change(h,reason);const before=structuredClone(h.state.save);h.confirm.resolve(true);await pending;
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes.length,0);assert.equal(h.effects.entered,0);assert.equal(h.effects.resets,0);assert.equal(h.effects.errors.length,0);
});
test('declining travel preserves city state',async()=>{
 const h=harness({confirmation:true}),before=structuredClone(h.state.save),pending=h.go('camp');h.confirm.resolve(false);await pending;assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes.length,0);
});
for(const action of ['exit','travel'])test(action+' waits for scene completion and catches scene failure',async()=>{
 const h=harness({waitWorld:true}),pending=action==='exit'?h.exit():h.go('camp');await turn();
 assert.equal(h.effects.entered,1);assert.equal(h.effects.writes.length,1);assert.equal(h.effects.teleports,0);assert.equal(h.effects.cloud,0);
 h.world.reject(Error('scene unavailable'));await pending;assert.deepEqual(h.effects.errors,['scene unavailable']);assert.equal(h.effects.toasts.length,0);assert.equal(h.effects.cloud,0);
});
for(const action of ['exit','travel'])for(const reason of ['save','epoch','owner','role','storage','stage','zone','panel'])test(action+' completion ignores changed '+reason,async()=>{
 const h=harness({waitWorld:true}),pending=action==='exit'?h.exit():h.go('camp');await turn();change(h,reason);h.world.resolve();await pending;assert.equal(h.effects.teleports,0);assert.equal(h.effects.toasts.length,0);assert.equal(h.effects.cloud,0);
});
for(const action of ['exit','travel'])for(const reason of ['save','epoch','owner','role','storage','stage','zone','panel'])test(action+' late scene failure ignores changed '+reason,async()=>{
 const h=harness({waitWorld:true}),pending=action==='exit'?h.exit():h.go('camp');await turn();change(h,reason);h.world.reject(Error('old scene unavailable'));await pending;assert.equal(h.effects.errors.length,0);assert.equal(h.effects.toasts.length,0);
});
for(const action of ['exit','travel'])test(action+' cannot change a character outside world stage',async()=>{
 const h=harness(),before=structuredClone(h.state.save);h.state.stage='title';await (action==='exit'?h.exit():h.go('camp'));assert.deepEqual(h.state.save,before);assert.equal(h.effects.entered,0);assert.equal(h.effects.writes.length,0);
});
test('successful overworld travel persists before announcing arrival',async()=>{
 const h=harness({city:false});await h.go('camp');assert.equal(h.effects.writes.length,1);assert.equal(h.effects.entered,1);assert.equal(h.effects.resets,1);assert.equal(h.effects.teleports,1);assert.equal(h.effects.toasts.length,1);
});
for(const action of ['exit','travel'])test(action+' atomically preserves a real normal dungeon on failed storage',async()=>{
 const h=harness({normal:true}),before=structuredClone(h.state.save);h.fail(true);await (action==='exit'?h.exit():h.go('camp'));
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.entered,0);assert.deepEqual(h.effects.errors,['storage full']);h.fail(false);await (action==='exit'?h.exit():h.go('camp'));
 assert.equal(h.state.save.zone,'camp');assert.equal(h.state.save.dungeonReturn,null);assert.equal('dungeonLanguageBuff' in h.state.save,false);assert.equal('dungeonLanguageBuff' in h.effects.writes[0],false);
});
test('nested city exit returns to its overview and travel leaves both city levels',async()=>{
 const h=harness({nested:true});await h.exit();assert.equal(h.state.save.zone,'city:shenzhen:overview');assert.equal(h.state.save.dungeonReturn.zone,'earth');
 await h.go('camp');assert.equal(h.state.save.zone,'camp');assert.equal(h.state.save.dungeonReturn,null);assert.equal('cityReturnStack' in h.state.save,false);assert.equal(h.effects.writes.length,2);
});
for(const action of ['exit','travel'])test(action+' preserves a pending city encounter',async()=>{
 const h=harness();h.state.save.pendingEncounter={id:'test'};const before=structuredClone(h.state.save);await (action==='exit'?h.exit():h.go('camp'));assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes.length,0);assert.equal(h.effects.entered,0);assert.equal(h.effects.errors.length,1);
});
