import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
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
 const save=A.createAdventure(content,{name:'追踪保存'});
 save.xp=content.progression.xpThresholds.at(-1);A.syncProgression(save,content);save.zone='town';
 const quest=content.catalogQuests.byId[61099];
 assert.equal(catalogAcceptBlock(save,content,quest,A.catalogStatSnapshot(save,content)),'');
 assert.equal(content.npcs[quest.startNpc].hidden,true);
 if(pinned)A.applyAction(save,content,{type:'track-catalog',questId:quest.id});
 const world=createWorld('town',content,save);
 assert.equal(world.npcs.some(n=>n.id===quest.startNpc),false);
 const state={stage:'world',save,assets:{content},world,storageWarning:false};
 const snapshots=[],messages=[];
 let failSave=fail;
 const persist=()=>{state.storageWarning=failSave;if(!failSave)snapshots.push(structuredClone(save));};
 const controller=createQuestDialogueController({getContext:()=>state,close(){},persist,paintHud(){},toast:(...args)=>messages.push(args),safely:fn=>fn(),travel(){throw Error('unexpected travel');},walkTo(){throw Error('hidden NPC cannot be walked to');}});
 return {controller,state,snapshots,messages,persist,retry:()=>{failSave=false;persist();}};
}
for(const pinned of [false,true])test(`hidden NPC quest acceptance is persisted after ${pinned?'existing':'first'} pin`,()=>{
 const f=fixture({pinned});f.controller.track(61099);
 assert.equal(f.state.save.quests[61099].accepted,true);
 assert.equal(f.snapshots.at(-1)?.quests[61099]?.accepted,true);
 assert.equal(f.messages.at(-1)?.[0],'已接取：{title}');
});
test('failed acceptance save does not announce success and retained state can be saved again',()=>{
 const f=fixture({pinned:true,fail:true});f.controller.track(61099);
 assert.equal(f.state.storageWarning,true);
 assert.equal(f.state.save.quests[61099].accepted,true);
 assert.equal(f.snapshots.length,0);
 assert.equal(f.messages.some(row=>row[0]==='已接取：{title}'),false);
 f.retry();assert.equal(f.state.storageWarning,false);
 assert.equal(f.snapshots.at(-1).quests[61099].accepted,true);
});
