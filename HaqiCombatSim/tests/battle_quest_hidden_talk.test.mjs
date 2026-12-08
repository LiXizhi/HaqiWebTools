import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import {createWorld} from '../js/adventure_world_core.js';
import {installCatalogQuests,catalogAcceptBlock,catalogGoalRows} from '../js/adventure_catalog_quests_core.js';
import {installNpcCatalog} from '../js/adventure_npc_core.js';
import {createQuestDialogueController} from '../js/adventure/quest_dialogue_controller.js';
const read=name=>JSON.parse(fs.readFileSync(new URL(`../data/adventure/${name}.json`,import.meta.url)));
function fixture(){
 const content=read('chapter');content.worldMaps={town:read('maps/town')};
 installCatalogQuests(content,read('quest-runtime'));installNpcCatalog(content,read('npc-catalog'));
 let save=A.createAdventure(content,{name:'小信使'});
 save.xp=content.progression.xpThresholds.at(-1);A.syncProgression(save,content);save.zone='town';
 const state={stage:'world',save,assets:{content},world:createWorld('town',content,save),dialog:null};
 state.roleStorage={getItem:()=>null,setItem(){}};state.setSave=next=>{save=next;state.save=next;};
 state.setDialog=value=>{state.dialog=value;};state.setDialogDone=value=>{state.dialogDone=value;};
 const messages=[],walks=[],snapshots=[];
 const controller=createQuestDialogueController({nodes:{overlay:{}},getContext:()=>state,model:()=>state,
  close(){state.dialog=null;state.dialogDone=null;},persist(){snapshots.push(structuredClone(save));},queueCloudSave(){},paintHud(){},
  toast:(...args)=>messages.push(args),safely:fn=>fn(),travel(){throw Error('unexpected travel');},walkTo:(...args)=>walks.push(args),
  renderDialogue(){},opening:{},missingRewardPets:()=>[],loadPet(){},petScene:()=>({dialogue(){}}),rewardFeedback:{hasPendingItems:false},onTrack(){},
 });
 const accept=id=>{const quest=content.catalogQuests.byId[id];assert.equal(catalogAcceptBlock(save,content,quest,A.catalogStatSnapshot(save,content)),'');A.applyAction(save,content,{type:'accept-catalog',questId:id,npcId:quest.startNpc});return quest;};
 const progress=quest=>catalogGoalRows(save,content,quest,A.catalogStatSnapshot(save,content))[0].value;
 return {state,content,get save(){return save;},controller,messages,walks,snapshots,accept,progress};
}
test('messenger original hidden NPC dialogue advances only when read to completion, including the next letter',async()=>{
 const f=fixture();
 for(const id of [61129,61130]){
  const q=f.accept(id),talk=q.talks[0];
  assert.equal(f.content.npcs[talk.npcId].hidden,true);
  assert.equal(f.state.world.npcs.some(n=>n.id===talk.npcId),false);
  f.controller.track(id);
  assert.equal(f.state.dialog?.npcId,talk.npcId);
  assert.deepEqual(f.state.dialog.lines,talk.dialog);
  assert.equal(f.progress(q),0);
  await f.controller.nextDialogue();assert.equal(f.state.dialog.index,1);assert.equal(f.progress(q),0);
  await f.controller.nextDialogue();assert.equal(f.progress(q),1);
  assert.equal(f.snapshots.at(-1).quests[id].progress[`talk:${talk.npcId}`],1);
  A.applyAction(f.save,f.content,{type:'claim-catalog',questId:id,npcId:q.endNpc});
  assert.equal(f.save.quests[id].claimed,true);
 }
 assert.equal(f.walks.length,0);
});
test('missing authored talk retains existing incomplete-goal feedback',()=>{
 const f=fixture(),q=f.accept(61129);q.talks=[];
 f.controller.track(q.id);assert.equal(f.state.dialog,null);assert.equal(f.progress(q),0);
 assert.equal(f.messages.at(-1)[0],'{name}需要在冒险中继续完成。');
});
test('a placed goal NPC continues to require walking to its original identity',()=>{
 const f=fixture(),q=f.accept(61129),id=q.talks[0].npcId;
 f.state.world.npcs.push({...f.content.npcs[id],x:12,y:15});
 f.controller.track(q.id);assert.equal(f.state.dialog,null);assert.equal(f.progress(q),0);
 assert.equal(f.walks.length,1);assert.equal(f.walks[0][0].id,id);assert.equal(f.walks[0][0].questDialogue,true);
});
