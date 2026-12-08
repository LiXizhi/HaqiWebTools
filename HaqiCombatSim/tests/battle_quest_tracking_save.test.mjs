import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import {saveLocal} from '../js/adventure_assets.js';
import {createWorld} from '../js/adventure_world_core.js';
import {installCatalogQuests,catalogAcceptBlock} from '../js/adventure_catalog_quests_core.js';
import {installNpcCatalog} from '../js/adventure_npc_core.js';
import {createQuestDialogueController} from '../js/adventure/quest_dialogue_controller.js';
const read=name=>JSON.parse(fs.readFileSync(new URL(`../data/adventure/${name}.json`,import.meta.url)));
function fixture({pinned=false,fail=false}={}){
 const content=read('chapter');
 content.worldMaps={town:read('maps/town')};
 installCatalogQuests(content,read('quest-runtime'));
 installNpcCatalog(content,read('npc-catalog'));
 let save=A.createAdventure(content,{name:'追踪保存'});
 save.xp=content.progression.xpThresholds.at(-1);A.syncProgression(save,content);save.zone='town';
 const quest=content.catalogQuests.byId[61099];
 assert.equal(catalogAcceptBlock(save,content,quest,A.catalogStatSnapshot(save,content)),'');
 assert.equal(content.npcs[quest.startNpc].hidden,true);
 if(pinned)A.applyAction(save,content,{type:'track-catalog',questId:quest.id});
 const world=createWorld('town',content,save);
 assert.equal(world.npcs.some(n=>n.id===quest.startNpc),false);
 const state={stage:'world',save,assets:{content},world,storageWarning:false,setSave:next=>{save=next;state.save=next;},setStorageWarning:value=>{state.storageWarning=value;}};
 const snapshots=[],messages=[],disk=new Map();
 let failSave=fail;
 state.roleStorage={getItem:key=>disk.get(key)??null,setItem:(key,value)=>{if(failSave)throw Error('quota');disk.set(key,value);if(value.startsWith('{'))snapshots.push(JSON.parse(value));}};
 const persist=()=>saveLocal(state.save,state.roleStorage);
 const controller=createQuestDialogueController({getContext:()=>state,close(){},persist,paintHud(){},toast:(...args)=>messages.push(args),safely:fn=>{try{return fn();}catch(error){if(!failSave)throw error;state.storageWarning=true;return false;}},travel(){throw Error('unexpected travel');},walkTo(){throw Error('hidden NPC cannot be walked to');}});
 return {controller,state,snapshots,messages,persist,allowWrite:()=>{failSave=false;},retry:()=>{failSave=false;controller.track(61099);}};
}
for(const pinned of [false,true])test(`hidden NPC quest acceptance is persisted after ${pinned?'existing':'first'} pin`,()=>{
 const f=fixture({pinned});f.controller.track(61099);
 assert.equal(f.state.save.quests[61099].accepted,true);
 assert.equal(f.snapshots.at(-1)?.quests[61099]?.accepted,true);
 assert.equal(f.messages.at(-1)?.[0],'已接取：{title}');
});
test('failed acceptance save keeps the quest unaccepted and allows a clean retry',()=>{
 const f=fixture({pinned:true,fail:true});f.controller.track(61099);
 assert.equal(f.state.storageWarning,true);
 assert.notEqual(f.state.save.quests[61099]?.accepted,true);
 assert.equal(f.snapshots.length,0);
 assert.equal(f.messages.some(row=>row[0]==='已接取：{title}'),false);
 f.retry();assert.equal(f.state.storageWarning,false);
 assert.equal(f.snapshots.at(-1).quests[61099].accepted,true);
});

test('a failed first pin leaves the active save unchanged and can be retried',()=>{
 const f=fixture({fail:true}),before=structuredClone(f.state.save);
 f.controller.track(61099);
 assert.deepEqual(f.state.save,before);assert.equal(f.snapshots.length,0);
 f.retry();assert.ok(f.state.save.trackedQuestIds.includes(61099));
 assert.deepEqual(f.snapshots.at(-1).trackedQuestIds,f.state.save.trackedQuestIds);
});
for(const all of [false,true])test('untracking '+(all?'all quests':'one quest')+' saves atomically and survives reload',()=>{
 const f=fixture({pinned:true,fail:true}),before=structuredClone(f.state.save);
 f.controller.untrack(all?undefined:61099);
 assert.deepEqual(f.state.save,before);assert.equal(f.snapshots.length,0);
 f.allowWrite();f.controller.untrack(all?undefined:61099);
 assert.equal(f.state.save.trackedQuestIds?.includes(61099)??false,false);
 assert.ok(f.snapshots.length>0);assert.deepEqual(f.snapshots.at(-1).trackedQuestIds,f.state.save.trackedQuestIds);
});
