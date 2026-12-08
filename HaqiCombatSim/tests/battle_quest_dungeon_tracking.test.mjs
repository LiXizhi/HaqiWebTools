import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installIslandEncounters,catalogGoalEncounter} from '../js/adventure_island_encounters_core.js';
import {installDungeonIndex,installDungeons} from '../js/adventure_dungeons_core.js';
import {installCatalogQuests,catalogAcceptBlock,catalogGoalRows,catalogQuestStatus} from '../js/adventure_catalog_quests_core.js';
import {createQuestDialogueController} from '../js/adventure/quest_dialogue_controller.js';
const read=name=>JSON.parse(fs.readFileSync(new URL(`../data/${name}.json`,import.meta.url)));
function fixture(questId=62857){
 const content=read('adventure/chapter'),dataset=read('adventure/combat'),cards=read('kids/cards');
 content.worldMaps={camp:read('adventure/maps/camp')};
 installExpansion(content,dataset,read('adventure/pets'),read('adventure/shop-candidates'),cards,read('kids/charms'));
 installIslandEncounters(content,dataset,read('adventure/island-encounters'),cards);
 content.dungeonJourneys=read('adventure/dungeon-journeys');
 installDungeonIndex(content,read('adventure/dungeon-index'));installCatalogQuests(content,read('adventure/quest-runtime'));
 let save=A.createAdventure(content,{name:'导航'});save.xp=content.progression.xpThresholds.at(-1);A.syncProgression(save,content);save.zone='town';
 const quest=content.catalogQuests.byId[questId];assert.equal(catalogAcceptBlock(save,content,quest,A.catalogStatSnapshot(save,content)),'');
 A.applyAction(save,content,{type:'accept-catalog',questId:quest.id,npcId:quest.startNpc});
 const goal=()=>catalogGoalRows(save,content,quest,A.catalogStatSnapshot(save,content))[0];
 assert.equal(catalogGoalEncounter(content,goal(),save.zone,quest.region),undefined);
 let resolve,reject,loads=0;
 let pending;
 const resetLoad=()=>{pending=new Promise((yes,no)=>{resolve=yes;reject=no;});};resetLoad();
 const install=()=>installDungeons(content,dataset,read('adventure/dungeons'),cards);
 const state={save,roleStorage:{getItem:()=>null,setItem(){}},setSave:next=>{save=next;state.save=next;},stage:'world',roleEpoch:1,panel:null,dialog:null,world:{encounters:[]},assets:{content,dungeons:{async preload(){loads++;await pending;install();}}}};
 const panels=[],messages=[],walks=[];
 const controller=createQuestDialogueController({nodes:{overlay:{}},getContext:()=>state,model:()=>state,close(){state.panel=null;state.dialog=null;},persist(){},paintHud(){},
  toast:(...args)=>messages.push(args),openPanel:(...args)=>panels.push(args),safely:fn=>fn(),walkTo:(...args)=>walks.push(args),opening:{},rewardFeedback:{hasPendingItems:false},
 });
 return {state,get save(){return save;},content,quest,goal,controller,panels,messages,walks,resolve:()=>resolve(),reject:error=>reject(error),resetLoad,install,get loads(){return loads;}};
}
test('first dungeon objective loads the real encounter and opens its exact dungeon without advancing progress',async()=>{
 const f=fixture(),pending=f.controller.track(62857);assert.equal(f.loads,1);assert.equal(f.panels.length,0);
 f.resolve();await pending;
 assert.deepEqual(f.panels,[['dungeons',{dungeonId:'dungeon:CrazyTower_1_to_5'}]]);
 assert.equal(f.goal().value,0);assert.equal(f.save.quests[62857].claimed,false);
 assert.equal(f.goal().supply,'playable');assert.equal(catalogQuestStatus(f.save,f.content,f.quest),'进行中');
});
test('unavailable real loot target keeps its quest and hides internal combat blockers after loading',async()=>{
 const f=fixture(62712),before=structuredClone(f.save.quests[62712]);
 const pending=f.controller.track(62712);assert.equal(f.loads,1);assert.equal(f.messages.length,0);
 f.resolve();await pending;
 const blocked=catalogGoalEncounter(f.content,f.goal(),f.save.zone,f.quest.region,true);
 assert.ok(blocked.blocked.length);assert.equal(catalogGoalEncounter(f.content,f.goal(),f.save.zone,f.quest.region),undefined);
 assert.equal(f.messages.at(-1)[0],'目前还无法挑战这个目标。可以保留任务，先做其他任务。');
 assert.deepEqual(f.save.quests[62712],before);assert.equal(f.panels.length,0);assert.equal(f.walks.length,0);
 assert.equal(f.goal().supply,'blocked');assert.equal(catalogQuestStatus(f.save,f.content,f.quest),'无法推进');
 delete f.save.quests[62712];
 assert.equal(catalogAcceptBlock(f.save,f.content,f.quest,A.catalogStatSnapshot(f.save,f.content)),'这个目标目前还无法挑战');
});
test('playable match wins over a nearby blocked match and unknown targets retain distinct feedback',()=>{
 const f=fixture(62712);f.install();
 const blocked=catalogGoalEncounter(f.content,f.goal(),f.save.zone,f.quest.region,true);
 const playable={...structuredClone(blocked),id:'fixture-playable',blocked:[],zone:'town'};
 f.content.encounters.push(playable);f.state.world.encounters.push(playable);
 f.controller.track(62712);assert.equal(f.walks.at(-1)[0].id,playable.id);assert.equal(f.messages.length,0);
 f.content.encounters=[];f.controller.track(62712);
 assert.equal(f.messages.at(-1)[0],'{name}不在当前已开放的遭遇里。');
});
test('cancelled or superseded dungeon navigation cannot open a panel or emit late feedback',async()=>{
 for(const change of [
  f=>f.controller.cancelRewardFollow(),f=>{f.state.save=structuredClone(f.save);},f=>{f.state.roleEpoch++;},
  f=>{f.state.stage='title';},f=>{f.save.zone='camp';},f=>{f.state.panel='inventory';},
  f=>{f.state.path=[{x:1,y:1}];},f=>{f.state.destination={x:1,y:1};},
  f=>{f.save.quests[62857].progress['kill:40147']=1;},
  f=>f.controller.untrack(62857),
  f=>{f.state.panel='inventory';f.controller.cancelRewardFollow();f.state.panel=null;},
 ]){
  const f=fixture(),pending=f.controller.track(62857);change(f);f.resolve();await pending;
  assert.equal(f.panels.length,0);assert.equal(f.messages.length,0);
 }
});
test('failed loading reports retry and already loaded tracking stays synchronous',async()=>{
 const f=fixture(),pending=f.controller.track(62857);f.reject(Error('offline'));await pending;
 assert.equal(f.messages.at(-1)[0],'副本加载失败：{message}，请重试。');assert.equal(f.panels.length,0);
 f.resetLoad();const retry=f.controller.track(62857);assert.equal(f.loads,2);f.resolve();await retry;
 assert.equal(f.panels.length,1);
 const loaded=f.controller.track(62857);assert.equal(loaded,undefined);assert.equal(f.panels.length,2);assert.equal(f.loads,2);
});
