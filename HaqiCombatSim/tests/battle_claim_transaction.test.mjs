import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installCatalogQuests,projectQuestRuntime} from '../js/adventure_catalog_quests_core.js';
import {installFishing} from '../js/adventure_fishing_core.js';
import * as A from '../js/adventure_core.js';
import {migratePetInstances} from '../js/adventure_pet_interactions_core.js';
import {FOOD_ID,nutritionStock} from '../js/adventure_pets_core.js';
import {createActionRewardController} from '../js/adventure/action_reward_controller.js';
import {createQuestDialogueController} from '../js/adventure/quest_dialogue_controller.js';
import {dailyBountySummary,recordDailyBountyProgress} from '../js/daily_bounties_core.js';
import {cookCampfireRecipe} from '../js/campfire_cooking_core.js';
import {installMountCatalog} from '../js/adventure_mounts_core.js';
import {installNpcCatalog} from '../js/adventure_npc_core.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
const {content,dataset}=installExpansion(read('adventure/chapter.json'),read('adventure/combat.json'),read('adventure/pets.json'),read('adventure/shop-candidates.json'),read('kids/cards.json'),read('kids/charms.json'));
installCatalogQuests(content,projectQuestRuntime(read('adventure/quest-catalog.json'),content.quests.map(q=>q.id)));
installNpcCatalog(content,read('adventure/npc-catalog.json'));
installFishing(content,read('adventure/fishing.json'));
installMountCatalog(content,read('adventure/mount-catalog.json'));
content.gemCatalog=read('adventure/gems.json');Object.assign(content.items,content.gemCatalog.items);
function harness(save){
 const disk=new Map(),feedback=[];let fail=true;
 const roleStorage={getItem:key=>disk.get(key)??null,setItem:(key,value)=>{if(fail)throw Error('quota');disk.set(key,value);}};
 const state={save,assets:{content,dataset},roleStorage,storageWarning:false,stage:'world',setSave:next=>state.save=next,setStorageWarning:value=>state.storageWarning=value};
 const controller=createActionRewardController({nodes:{},getContext:()=>state,
  persist:()=>{state.storageWarning=true;},safely:fn=>{try{return fn();}catch(error){if(!fail)throw error;return false;}},queueCloudSave(){feedback.push('cloud');},paintHud(){feedback.push('hud');},paintPanel(){feedback.push('panel');},toast(message){feedback.push(message);},
  languageAdventure:()=>({emit(){}}),islandSocial:()=>({activity(){}}),globalReward:{show(){}},spellSound:{play(){}},rewardSoundFn:()=>null,firstCompanionRewardFn:()=>null,
 });
 return {state,disk,controller,feedback,allowWrite:()=>{fail=false;}};
}

for(const catalog of [false,true])test(`NPC ${catalog?'catalog delivery':'chapter reward'} dialogue preserves its claim after failed storage`,async()=>{
 const target=catalog?content.catalogQuests.byId[61153]:content.quests.find(q=>q.id===63003);
 const save=A.createAdventure(content);
 if(catalog){
  save.xp=content.progression.xpThresholds[39];A.syncProgression(save,content);save.inventory[17107]=1;
  A.applyAction(save,content,{type:'accept-catalog',questId:target.id,npcId:target.startNpc});
 }else for(const q of content.quests.filter(q=>q.id<=target.id))save.quests[q.id]={accepted:true,claimed:q.id<target.id,progress:Object.fromEntries(q.goals.map(g=>[`${g.kind}:${g.id}`,g.count]))};
 const disk=new Map(),events=[];let fail=true,callbacks;
 const roleStorage={getItem:key=>disk.get(key)??null,setItem:(key,value)=>{if(fail)throw Error('quota');disk.set(key,value);}};
 const state={save,assets:{content,dataset},roleStorage,stage:'world',dialog:{npcId:target.endNpc},dialogDone:null,
  setSave:next=>state.save=next,setDialog:value=>state.dialog=value,setDialogDone:value=>state.dialogDone=value,setStorageWarning(){}};
 const controller=createQuestDialogueController({nodes:{overlay:{}},getContext:()=>state,model:()=>({}),
  renderDialogue:(a,b,c,cb)=>callbacks=cb,close:()=>{events.push('close');state.dialog=null;},
  persist:()=>{try{A.saveLocal(state.save,roleStorage);}catch{}},queueCloudSave:()=>events.push('cloud'),paintHud(){},
  safely:fn=>{try{return fn();}catch(error){if(!fail)throw error;events.push('error');return false;}},
  toast:()=>events.push('toast'),showRewards:()=>events.push('reward'),islandSocial:()=>({activity:()=>events.push('social')}),
  petScene:()=>({dialogue(){}}),dialogueVoice:{speak(){}},missingRewardPets:()=>[],loadPet(){},
  rewardFeedback:{hasPendingItems:false},opening:{},wordLearning:{refreshWordGoals(){}},languageAdventure:{open(){}},
 });
 controller.paintDialogue();callbacks[catalog?'finishCatalog':'finishQuest'](target);
 for(let step=0;state.dialog.index+1<state.dialog.lines.length;step++){
  assert.ok(step<100,'dialogue must advance within its finite lines');await controller.nextDialogue();
 }
 const before=structuredClone(state.save),dialog=state.dialog;
 await controller.nextDialogue();
 assert.deepEqual(state.save,before);assert.equal(disk.size,0);assert.equal(state.dialog,dialog);
 assert.equal(typeof state.dialogDone,'function');assert.deepEqual(events,['error']);
 fail=false;events.length=0;await controller.nextDialogue();
 assert.equal(state.save.quests[target.id].claimed,true);assert.equal(state.dialog,null);
 assert.equal(events.filter(e=>e==='reward').length,1);assert.equal(events.filter(e=>e==='social').length,1);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 assert.ok(persisted);assert.equal(persisted.quests[target.id].claimed,true);
 assert.deepEqual(persisted.inventory,state.save.inventory);
 const restored=A.parseSave(JSON.stringify(persisted),content),claimed=structuredClone(restored);
 A.applyAction(restored,content,{type:catalog?'claim-catalog':'claim',questId:target.id,npcId:target.endNpc});
 assert.deepEqual(restored,claimed);
});

for(const type of ['accept','accept-catalog','talk'])test(`NPC ${type} keeps progress and dialogue retryable after failed storage`,async()=>{
 const save=A.createAdventure(content),target=type==='accept'?content.quests.find(q=>q.id===63000):content.catalogQuests.byId[type==='talk'?61129:61153];
 if(type!=='accept'){save.xp=content.progression.xpThresholds.at(-1);A.syncProgression(save,content);}
 if(type==='talk')A.applyAction(save,content,{type:'accept-catalog',questId:target.id,npcId:target.startNpc});
 const disk=new Map(),events=[];let fail=true,callbacks;
 const state={save,assets:{content,dataset},stage:'world',roleStorage:{getItem:key=>disk.get(key)??null,setItem:(key,value)=>{if(fail)throw Error('quota');disk.set(key,value);}},dialog:{npcId:type==='talk'?target.talks[0].npcId:target.startNpc},
  setSave:next=>state.save=next,setDialog:value=>state.dialog=value,setDialogDone:value=>state.dialogDone=value,setStorageWarning(){}};
 const controller=createQuestDialogueController({nodes:{overlay:{}},getContext:()=>state,model:()=>({}),
  renderDialogue:(a,b,c,cb)=>callbacks=cb,close:()=>{events.push('close');state.dialog=null;},
  persist:()=>{try{A.saveLocal(state.save,state.roleStorage);}catch{}},queueCloudSave:()=>events.push('cloud'),paintHud(){},
  safely:fn=>{try{return fn();}catch(error){if(!fail)throw error;events.push('error');return false;}},
  toast:()=>events.push('toast'),petScene:()=>({dialogue(){}}),dialogueVoice:{speak(){}},missingRewardPets:()=>[],loadPet(){},
  rewardFeedback:{hasPendingItems:false},opening:{},wordLearning:{refreshWordGoals(){}},languageAdventure:{open(){}},onTrack(){},
 });
 controller.paintDialogue();
 if(type==='talk')callbacks.questTalk(target,target.talks[0]);else callbacks[type==='accept'?'startQuest':'startCatalog'](target);
 for(let step=0;state.dialog?.index+1<state.dialog?.lines.length;step++){
  assert.ok(step<100,'dialogue must advance within its finite lines');await controller.nextDialogue();
 }
 const before=structuredClone(state.save),dialog=state.dialog;
 await controller.nextDialogue();
 assert.deepEqual(state.save,before);assert.equal(disk.size,0);assert.equal(state.dialog,dialog);
 assert.equal(typeof state.dialogDone,'function');assert.deepEqual(events,['error']);
 fail=false;events.length=0;await controller.nextDialogue();
 assert.equal(state.save.quests[target.id].accepted,true);
 if(type==='talk')assert.equal(state.save.quests[target.id].progress[`talk:${target.talks[0].npcId}`],1);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 assert.ok(persisted);assert.deepEqual(persisted.quests,state.save.quests);
 assert.equal(events.filter(e=>e==='error').length,0);
});

for(const claim of [false,true])for(const missing of [false,true])test(`tracker ${claim?'claim':'accept'} with ${missing?'missing':'unplaced'} NPC retries a failed write`,()=>{
 const c=structuredClone(content),target=c.catalogQuests.byId[61153],save=A.createAdventure(c);
 save.xp=c.progression.xpThresholds.at(-1);A.syncProgression(save,c);save.inventory[17107]=1;
 if(claim)A.applyAction(save,c,{type:'accept-catalog',questId:target.id,npcId:target.startNpc});
 const npcId=claim?target.endNpc:target.startNpc;
 if(missing)delete c.npcs[npcId];else c.npcs[npcId]={...c.npcs[npcId],id:npcId,zone:save.zone};
 const disk=new Map(),events=[];let fail=true;
 const state={save,assets:{content:c,dataset},world:{npcs:[]},stage:'world',
  roleStorage:{getItem:key=>disk.get(key)??null,setItem:(key,value)=>{if(fail)throw Error('quota');disk.set(key,value);}},
  setSave:next=>state.save=next,setStorageWarning:value=>state.storageWarning=value};
 const controller=createQuestDialogueController({nodes:{},getContext:()=>state,close(){},paintHud(){},
  persist:()=>{try{A.saveLocal(state.save,state.roleStorage);}catch{state.storageWarning=true;}},queueCloudSave:()=>events.push('cloud'),
  safely:fn=>{try{return fn();}catch(error){if(!fail)throw error;events.push('error');return false;}},
  toast:()=>events.push('toast'),showRewards:()=>events.push('reward'),
 });
 const before=structuredClone(save);controller.track(target.id,{pin:false});
 assert.deepEqual(state.save,before);assert.equal(disk.size,0);assert.deepEqual(events,['error']);
 fail=false;events.length=0;controller.track(target.id,{pin:false});
 assert.equal(state.save.quests[target.id].accepted,true);assert.equal(!!state.save.quests[target.id].claimed,claim);
 assert.equal(events.filter(e=>e==='reward').length,claim?1:0);assert.equal(events.filter(e=>e==='toast').length,1);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 assert.ok(persisted);assert.deepEqual(persisted.quests,state.save.quests);assert.deepEqual(persisted.inventory,state.save.inventory);
});

test('cooking and its daily bounty survive failed writes, reload and duplicate claim',()=>{
 const save=A.createAdventure(content,{seed:51});Object.assign(save.inventory,{17107:1,100:100});
 let now=Date.UTC(2026,10,30,4);
 for(let day=0;day<30&&!dailyBountySummary(save,content,now).tasks.some(t=>t.id==='campfire-cook');day++)now+=86400000;
 assert.ok(dailyBountySummary(save,content,now).tasks.some(t=>t.id==='campfire-cook'));
 const cook={type:'campfire-cook',recipeId:'warm-fish-soup',now};
 const first=harness(save),before=structuredClone(save);
 assert.equal(first.controller.action(cook),false);assert.deepEqual(first.state.save,before);assert.equal(first.disk.size,0);
 first.allowWrite();assert.ok(first.controller.action(cook));
 assert.equal(first.state.save.inventory[100],70);assert.equal(first.state.save.inventory[17107]||0,0);
 assert.equal(dailyBountySummary(first.state.save,content,now).tasks.find(t=>t.id==='campfire-cook').claimable,true);
 const diskSave=h=>[...h.disk.values()].map(v=>{try{return JSON.parse(v);}catch{return null;}}).find(v=>v?.inventory);
 const restored=A.parseSave(JSON.stringify(diskSave(first)),content);
 const second=harness(restored),beforeClaim=structuredClone(restored),claim={type:'daily-bounty-claim',targetId:'campfire-cook',now};
 assert.equal(second.controller.action(claim),false);assert.deepEqual(second.state.save,beforeClaim);assert.equal(second.disk.size,0);
 second.allowWrite();assert.ok(second.controller.action(claim));
 assert.equal(second.state.save.inventory[100],160);
 assert.equal(second.state.save.inventory[17213],(beforeClaim.inventory[17213]||0)+2);
 const reloaded=A.parseSave(JSON.stringify(diskSave(second)),content),third=harness(reloaded);third.allowWrite();
 const claimed=structuredClone(reloaded);assert.ok(third.controller.action(claim));assert.deepEqual(third.state.save,claimed);
});
function verifyTransaction(save,action,verify){
 const before=structuredClone(save),{state,disk,controller,allowWrite}=harness(save);
 assert.equal(controller.action(action),false);
 assert.deepEqual(state.save,before,'failed write must preserve materials, reward and claim state');
 assert.equal(disk.size,0);
 allowWrite();
 assert.equal(controller.action(action),true);
 verify(state.save,before);
 const committed=structuredClone(state.save);
 assert.equal(controller.action(action),true);
 assert.deepEqual(state.save,committed,'retry after success must not consume or award twice');
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.quests?.[action.questId]?.claimed);
 assert.ok(persisted);
 verify(persisted,before);
}

for(const [recipeId,fish,output] of [['boot-rune-alchemy',17106,17113],['crystal-blessing-brew',17110,FOOD_ID],['seafood-pet-banquet',17107,FOOD_ID]])test(`${recipeId} refuses overflowing output before consuming or feeding`,()=>{
 const save=A.createAdventure(content,{seed:64});Object.assign(save.inventory,{[fish]:1,[output]:Number.MAX_SAFE_INTEGER,100:50,17213:1});
 const before=structuredClone(save);
 assert.throws(()=>cookCampfireRecipe(save,content,recipeId),/数量超出上限/);assert.deepEqual(save,before);
 const h=harness(save);h.allowWrite();assert.throws(()=>h.controller.action({type:'campfire-cook',recipeId,now:0}),/数量超出上限/);
 assert.deepEqual(h.state.save,before);assert.equal(h.disk.size,0);
});

test('daily grand reward rejects overflowing later items without partial currency or claim',()=>{
 const save=A.createAdventure(content,{seed:62}),now=Date.UTC(2026,10,30,4);
 for(const task of dailyBountySummary(save,content,now).tasks)recordDailyBountyProgress(save,task.id,task.goal,now);
 save.inventory[17487]=Number.MAX_SAFE_INTEGER;
 assert.ok(A.parseSave(JSON.stringify(save),content));
 const h=harness(save),before=structuredClone(save),action={type:'daily-bounty-claim',targetId:'bonus',now};
 const direct=structuredClone(save);
 assert.throws(()=>A.applyAction(direct,content,action),/数量超出上限/);assert.deepEqual(direct,before);
 h.allowWrite();
 assert.throws(()=>h.controller.action(action));
 assert.deepEqual(h.state.save,before);assert.equal(h.disk.size,0);
 h.state.save.inventory[17487]=Number.MAX_SAFE_INTEGER-1;
 assert.ok(h.controller.action(action));
 assert.equal(h.state.save.inventory[100],(before.inventory[100]||0)+150);
 assert.equal(h.state.save.inventory[17487],Number.MAX_SAFE_INTEGER);
 assert.equal(h.state.save.inventory[23439],(before.inventory[23439]||0)+1);
 const restored=A.parseSave(JSON.stringify(h.state.save),content);
 assert.equal(restored.dailyBounties.bonusClaimed,true);
 const retry=harness(restored);retry.allowWrite();assert.ok(retry.controller.action(action));assert.deepEqual(retry.state.save,restored);
});

for(const recipe of [
 {id:'boot-rune-alchemy',fish:17106,pantry:{stone:1,ore:1},currency:100,cost:25,outputs:[[23439,1],[17113,1]]},
 {id:'crystal-blessing-brew',fish:17110,pantry:{ore:1,stone:2},currency:17213,cost:1,outputs:[[17487,1],[FOOD_ID,3]]},
])for(const usePantry of [false,true])test(`${recipe.id} ${usePantry?'split pantry':'currency'} persists all inputs and outputs together`,()=>{
 const save=A.createAdventure(content,{seed:63});save.inventory[recipe.fish]=1;save.inventory[recipe.currency]=recipe.cost;
 if(usePantry)save.gatherPantry={...recipe.pantry};
 const before=structuredClone(save),h=harness(save),action={type:'campfire-cook',recipeId:recipe.id,now:0};
 assert.equal(h.controller.action(action),false);assert.deepEqual(h.state.save,before);assert.equal(h.disk.size,0);
 h.allowWrite();assert.ok(h.controller.action(action));
 assert.equal(h.state.save.inventory[recipe.fish]||0,0);
 assert.equal(h.state.save.inventory[recipe.currency]||0,usePantry?recipe.cost:0);
 if(usePantry)for(const key of Object.keys(recipe.pantry))assert.equal(h.state.save.gatherPantry[key]||0,0);
 for(const [id,count] of recipe.outputs)assert.equal(id===FOOD_ID?nutritionStock(h.state.save):h.state.save.inventory[id],(id===FOOD_ID?nutritionStock(before):(before.inventory[id]||0))+count);
 const restored=A.parseSave(JSON.stringify(h.state.save),content),retry=harness(restored);retry.allowWrite();
 const committed=structuredClone(restored);assert.throws(()=>retry.controller.action(action),/渔获/);assert.deepEqual(retry.state.save,committed);
});
test('actual chapter claim rolls back failed storage and retries once through the controller',()=>{
 const target=content.quests.find(q=>q.id===63003),save=A.createAdventure(content);
 for(const q of content.quests.filter(q=>q.id<=target.id))save.quests[q.id]={accepted:true,claimed:q.id<target.id,progress:Object.fromEntries(q.goals.map(g=>[`${g.kind}:${g.id}`,g.count]))};
 verifyTransaction(save,{type:'claim',questId:target.id,npcId:target.endNpc},next=>{
  assert.equal(next.quests[target.id].claimed,true);assert.equal(next.inventory[16103],1);
 });
});
test('actual fishing delivery atomically consumes jellyfish, grants rewards and marks its claim',()=>{
 const target=content.catalogQuests.byId[61153],save=A.createAdventure(content);
 save.xp=content.progression.xpThresholds[39];A.syncProgression(save,content);
 save.inventory[17107]=1;
 A.applyAction(save,content,{type:'accept-catalog',questId:target.id,npcId:target.startNpc});
 verifyTransaction(save,{type:'claim-catalog',questId:target.id,npcId:target.endNpc},(next,before)=>{
  assert.equal(next.quests[target.id].claimed,true);
  assert.equal(next.inventory[17107]||0,0);
  assert.equal(next.inventory[17111],(before.inventory[17111]||0)+2);
  assert.equal(next.xp,before.xp+2000);
 });
});
for(const type of ['starter','formation','pet-deck','pet-appearance'])test(`actual ${type} preserves companion state after a rejected write and commits on retry`,()=>{
 const save=A.createAdventure(content,{starter:type==='starter'?null:'dragon_green'});
 const petId=Object.keys(save.pets)[0];
 if(type==='pet-appearance')save.pets[petId].level=20;
 const action=type==='starter'?{type,petId:'dragon_green'}:
  type==='formation'?{type,slots:[null,null,null,petId],heroSlot:3}:
  type==='pet-deck'?{type,petId,deck:[{...save.pets[petId].deck[0],count:1}]}:{type,petId,stage:1};
 const before=structuredClone(save),expected=structuredClone(save);
 A.applyAction(expected,content,action);assert.notDeepEqual(expected,before);
 const {state,disk,controller,allowWrite}=harness(save);
 assert.equal(controller.action(action),false);assert.deepEqual(state.save,before);assert.equal(disk.size,0);
 allowWrite();assert.equal(controller.action(action),true);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 assert.ok(persisted);
 for(const key of ['pets','formation','heroSlot','starterChosen']){
  assert.deepEqual(state.save[key],expected[key],key);
  assert.deepEqual(persisted[key],expected[key],`persisted ${key}`);
 }
});
for(const type of ['equip','unequip','ride','dismount'])test(`actual ${type} preserves the active loadout after a rejected write and commits on retry`,()=>{
 const save=A.createAdventure(content);save.xp=4654;A.syncProgression(save,content);
 save.inventory[1912]=1;
 const mountId=Number(Object.keys(content.mountByItem).find(id=>content.mountByItem[id].art?.cdn));
 assert.ok(mountId);save.inventory[mountId]=1;
 if(type==='unequip')A.applyAction(save,content,{type:'equip',itemId:1912});
 if(type==='dismount')A.applyAction(save,content,{type:'ride',itemId:mountId});
 const action=type==='equip'?{type,itemId:1912}:type==='unequip'?{type,slot:content.items[1912].slot}:type==='ride'?{type,itemId:mountId}:{type};
 const before=structuredClone(save),expected=structuredClone(save);
 A.applyAction(expected,content,action);
 const {state,disk,controller,allowWrite}=harness(save);
 assert.equal(controller.action(action),false);
 assert.deepEqual(state.save,before);
 assert.equal(disk.size,0);
 allowWrite();assert.ok(controller.action(action));
 for(const key of ['equipment','equipmentGuids','equipmentInstances','deck','mountId'])assert.deepEqual(state.save[key],expected[key],key);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 assert.ok(persisted);
 for(const key of ['equipment','equipmentGuids','equipmentInstances','deck','mountId'])assert.deepEqual(persisted[key],expected[key],`persisted ${key}`);
});

test('actual equipment upgrade preserves beans and enhancement when storage rejects, then commits both',()=>{
 const save=A.createAdventure(content);save.xp=4654;A.syncProgression(save,content);
 save.inventory[1912]=1;save.inventory[17213]=500;
 A.applyAction(save,content,{type:'equip',itemId:1912});
 const before=structuredClone(save),{state,disk,controller,allowWrite}=harness(save);
 const action={type:'upgrade',itemId:1912};
 assert.equal(controller.action(action),false);
 assert.deepEqual(state.save,before);
 assert.equal(disk.size,0);
 allowWrite();assert.equal(controller.action(action),true);
 assert.equal(state.save.inventory[17213],430);
 assert.equal(state.save.equipmentInstances.find(row=>row.gsid===1912).serverdata.addlel,1);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 assert.equal(persisted.inventory[17213],430);
 assert.equal(persisted.equipmentInstances.find(row=>row.gsid===1912).serverdata.addlel,1);
});
for(const type of ['mount-gem','remove-gems','hatch','feed'])test(`actual ${type} transaction preserves resources on quota failure`,()=>{
 const save=A.createAdventure(content);let action={type};
 if(type==='hatch'||type==='feed'){
  save.inventory[17307]=1;
  if(type==='feed'){A.applyAction(save,content,{type:'hatch'});const migrated=migratePetInstances(save,content,{ownerId:'claim-test'});save.petInstanceVersion=1;save.petOwnerId='claim-test';save.pets=Object.fromEntries(migrated.pets.map(p=>[p.id,p]));save.formation=migrated.formation;save.inventory[content.pet.foodId]=2;}
 }else{
  save.xp=content.progression.xpThresholds[19];A.syncProgression(save,content);
  Object.assign(save.inventory,{1231:1,26001:1,17179:1,100:50000});
  A.applyAction(save,content,{type:'equip',itemId:1231});
  const guid=save.equipmentInstances.find(row=>row.gsid===1231).guid;
  action={type,guid,...(type==='mount-gem'?{gemId:26001}:{gemIds:[26001]})};
  if(type==='remove-gems')A.applyAction(save,content,{type:'mount-gem',guid,gemId:26001});
 }
 const before=structuredClone(save),expected=structuredClone(save);
 A.applyAction(expected,content,action);
 const {state,disk,controller,allowWrite}=harness(save);
 assert.equal(controller.action(action),false);assert.deepEqual(state.save,before);assert.equal(disk.size,0);
 allowWrite();assert.ok(controller.action(action));
 for(const key of ['inventory','equipmentInstances','pet','pets'])assert.deepEqual(state.save[key],expected[key],key);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 for(const key of ['inventory','equipmentInstances','pet','pets'])assert.deepEqual(persisted[key],expected[key],`persisted ${key}`);
});

test('paid deck lesson commits training points and learned card only after storage accepts',()=>{
 const save=A.createAdventure(content);save.xp=content.progression.xpThresholds[3];A.syncProgression(save,content);
 const key=content.cardItems[22139],action={type:'deck-layouts',layouts:save.deckLayouts,active:0,learnedKeys:[key]};
 const before=structuredClone(save),{state,disk,controller,allowWrite}=harness(save);
 assert.equal(controller.action(action),false);assert.deepEqual(state.save,before);assert.equal(disk.size,0);
 allowWrite();assert.equal(controller.action(action),true);assert.equal(state.save.trainingPointsSpent,1);assert.ok(state.save.cards[key]>0);
 const committed=structuredClone(state.save);assert.equal(controller.action(action),true);assert.equal(state.save.trainingPointsSpent,committed.trainingPointsSpent);assert.deepEqual(state.save.cards,committed.cards);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.cards?.[key]);
 assert.equal(persisted.trainingPointsSpent,1);
});

for(const type of ['pet-food-put','pet-food-feed','pet-food-take'])test(type+' persists stock, trough and pet effects atomically',()=>{
 const save=A.createAdventure(content),petId=save.formation[0];save.inventory[17172]=5;save.pets[petId].hunger=100;
 if(type!=='pet-food-put')A.applyAction(save,content,{type:'pet-food-put',slot:0,itemId:17172,count:3});
 if(type==='pet-food-feed')save.pets[petId].hunger=20;
 const action={type,slot:0,itemId:17172,count:3,petId},before=structuredClone(save),expected=structuredClone(save);
 A.applyAction(expected,content,action);
 const {state,disk,controller,allowWrite}=harness(save);assert.equal(controller.action(action),false);assert.deepEqual(state.save,before);assert.equal(disk.size,0);
 allowWrite();assert.equal(controller.action(action),true);assert.deepEqual(state.save,expected);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 assert.deepEqual(persisted.inventory,expected.inventory);assert.deepEqual(persisted.petFoodSlots,expected.petFoodSlots);assert.deepEqual(persisted.pets,expected.pets);
});

for(const kind of ['accept','accept-catalog','talk','abandon-chapter','abandon-catalog','pin','unpin'])test(kind+' through the shared action route preserves progress after failed storage',()=>{
 const save=A.createAdventure(content);save.xp=content.progression.xpThresholds.at(-1);A.syncProgression(save,content);
 const chapter=content.quests.find(q=>q.id===63000),catalog=content.catalogQuests.byId[kind==='talk'?61129:61153];
 let action;
 if(kind==='accept')action={type:'accept',questId:chapter.id,npcId:chapter.startNpc};
 else if(kind==='accept-catalog')action={type:kind,questId:catalog.id,npcId:catalog.startNpc};
 else if(kind==='abandon-chapter'){
  A.applyAction(save,content,{type:'accept',questId:chapter.id,npcId:chapter.startNpc});
  action={type:'abandon-quest',questId:chapter.id};
 }else{
  if(kind!=='pin')A.applyAction(save,content,{type:'accept-catalog',questId:catalog.id,npcId:catalog.startNpc});
  if(kind==='talk')action={type:'talk',npcId:catalog.talks[0].npcId};
  if(kind==='abandon-catalog')action={type:'abandon-quest',questId:catalog.id};
  if(kind==='pin'){delete save.trackedQuestIds;action={type:'track-catalog',questId:catalog.id};}
  if(kind==='unpin'){save.trackedQuestIds=[catalog.id];action={type:'track-catalog',questId:catalog.id,remove:true};}
 }
 const before=structuredClone(save),expected=structuredClone(save);A.applyAction(expected,content,action);
 assert.notDeepEqual(expected,before,'fixture changes real quest progress or pins');
 const {state,disk,controller,allowWrite}=harness(save);
 assert.equal(controller.action(action),false);assert.deepEqual(state.save,before);assert.equal(disk.size,0);
 allowWrite();assert.ok(controller.action(action));assert.deepEqual(state.save,expected);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 assert.deepEqual(persisted.quests,expected.quests);assert.deepEqual(persisted.trackedQuestIds,expected.trackedQuestIds);
});

for(const kind of ['magic-star-follow','mount-visibility','teachDeck','teachUpgrade'])test(kind+' setting only changes after successful storage',()=>{
 const save=A.createAdventure(content),before=structuredClone(save),{state,disk,controller,feedback,allowWrite}=harness(save);
 const invoke=()=>kind==='magic-star-follow'?controller.action({type:kind,follow:false}):kind==='mount-visibility'?controller.action({type:kind,hidden:true}):controller.seenGuide(kind);
 assert.equal(invoke(),false);assert.deepEqual(state.save,before);assert.equal(disk.size,0);assert.deepEqual(feedback,[]);
 allowWrite();assert.equal(invoke(),true);
 const expected=structuredClone(before);
 if(kind==='magic-star-follow')expected.magicStarFollow=false;
 else if(kind==='mount-visibility')expected.mountHidden=true;
 else expected.tips[kind]=true;
 assert.deepEqual(state.save,expected);
 const persisted=[...disk.values()].map(value=>{try{return JSON.parse(value);}catch{return null;}}).find(value=>value?.inventory);
 assert.ok(persisted);
 for(const key of ['magicStarFollow','mountHidden','tips'])assert.deepEqual(persisted[key],expected[key]);
 assert.equal(feedback.filter(row=>row==='cloud').length,1);
});
