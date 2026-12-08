import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createAdventure} from '../js/adventure_core.js';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';
import {installCityDungeons,enterCityDungeon,cityDungeonState,cityActionStatus,applyCityInteraction} from '../js/adventure_city_dungeons_core.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));
const city=read('data/adventure/earth/cities/shenzhen.json');
const source=fs.readFileSync(new URL('../js/adventure/dungeon_controller.js',import.meta.url),'utf8');
const hotspotSource=source.match(/    function openCityHotspot\(target\) \{[\s\S]*?(?=\n    async function loadAndEnterDungeon)/)?.[0];
assert.ok(hotspotSource);
function harness(){
 const content=read('data/adventure/chapter.json');content.worldMaps={camp:read(content.worldMapIndex.islands.camp.file)};
 content.dungeons=[];installCityDungeons(content,city);
 const save=createAdventure(content),id='city:shenzhen:shekou',dungeon=content.dungeons.find(row=>row.id===id);
 save.zone='earth';save.position={x:7057390,y:1618965};
 enterCityDungeon(save,content,id);
 const action=dungeon.scene.actions.find(row=>row.id===id+':ask'),target={cityHotspot:action.hotspot};
 const world={isCityDungeon:true,dungeon,npcs:[],city};
 const state={save,stage:'world',panel:null,roleEpoch:1,roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'hero'}},assets:{content},world};
 state.setPanel=value=>{state.panel=value;};state.setSave=value=>{state.save=value;};state.setWorld=value=>{state.world=value;};
 const effects={writes:0,cloud:0,hud:0,scenes:0,closed:0,toasts:[],renders:[]};let fail=false;
 state.renderer={prepareScene:()=>effects.scenes++};
 const commitSave=createSaveCommitter({getContext:()=>state,saveLocal:()=>{if(fail)throw Error('storage full');effects.writes++;},queueCloudSave:()=>effects.cloud++,paintHud:()=>effects.hud++}).commitSave;
 const context=vm.createContext({cityViewTicket:0,getContext:()=>state,nodes:{overlay:{}},cityDungeonState,cityActionStatus,applyCityInteraction,
  close:()=>{state.panel=null;effects.closed++;},renderCityInteraction:(node,data,actions)=>effects.renders.push({data,actions}),
  persist:()=>{if(fail)throw Error('storage full');effects.writes++;},queueCloudSave:()=>effects.cloud++,paintHud:()=>effects.hud++,
  saveCommitter:{commitSave},toast:message=>effects.toasts.push(message),safely:fn=>{try{return fn();}catch(e){effects.toasts.push(e.message);}},
  W:{createWorld:()=>({...world})},dialogueVoice:()=>({speak(){}}),earth:{practiceEarth(){}},
 });
 vm.runInContext(hotspotSource+'\nthis.open=openCityHotspot;',context);
 return {state,effects,action,target,fail:value=>{fail=value;},open:()=>{context.open(target);return effects.renders.at(-1).actions;}};
}
test('city interaction preserves progress on storage failure and can retry once',()=>{
 const h=harness(),actions=h.open(),before=structuredClone(h.state.save);h.fail(true);actions.apply(h.action.id);
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.cloud,0);assert.equal(h.effects.scenes,0);assert.equal(h.effects.renders.length,1);
 assert.deepEqual(h.effects.toasts,['storage full']);h.fail(false);actions.apply(h.action.id);
 assert.equal(h.effects.writes,1);assert.equal(h.effects.cloud,1);assert.equal(h.effects.scenes,1);
 const progress=cityDungeonState(h.state.save,'shenzhen','city:shenzhen:shekou');assert.ok(progress.done.includes(h.action.id));
 actions.apply(h.action.id);assert.equal(h.effects.writes,1);
});
test('translation visibility survives failed storage and retries without rebuilding the scene',()=>{
 const h=harness(),actions=h.open(),before=h.state.save.languageLearning.showChinese;h.fail(true);
 assert.doesNotThrow(()=>actions.toggleChinese());assert.equal(h.state.save.languageLearning.showChinese,before);
 assert.equal(h.effects.renders.length,1);assert.equal(h.effects.cloud,0);h.fail(false);actions.toggleChinese();
 assert.equal(h.state.save.languageLearning.showChinese,before===false);assert.equal(h.effects.writes,1);assert.equal(h.effects.cloud,1);
 assert.equal(h.effects.scenes,0);assert.equal(h.effects.renders.length,2);
});
test('completed city actions do not save, sync or rebuild again',()=>{
 const h=harness();h.open().apply(h.action.id);
 const before=structuredClone(h.state.save),writes=h.effects.writes,cloud=h.effects.cloud,scenes=h.effects.scenes;
 h.open().apply(h.action.id);
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes,writes);assert.equal(h.effects.cloud,cloud);assert.equal(h.effects.scenes,scenes);
});
for(const reason of ['save','epoch','owner','role','storage','stage','closed','world'])test('old city interaction ignores '+reason+' changes',()=>{
 const h=harness(),actions=h.open();
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='title';
 if(reason==='closed')h.state.panel=null;
 if(reason==='world')h.state.world={...h.state.world};
 const before=structuredClone(h.state.save);actions.apply(h.action.id);actions.toggleChinese();
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes,0);assert.equal(h.effects.cloud,0);assert.equal(h.effects.scenes,0);
});
