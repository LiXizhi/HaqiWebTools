import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import * as P from '../js/combat_pve_core.js';
import {SimpleBot} from '../js/combat_policy_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {openingJourneyTarget,openingJourneyWon,openingJourneyMilestones,openingFriendAnswer,openingJourneyScene,openingCompanionEvent,openingGuideAnchor,openingPetDeployed} from '../js/opening_journey_core.js';
import {checkedProgress} from '../js/adventure_cloud_core.js';
import {persistReward} from '../js/adventure_reward_persistence.js';
import {initializePetWorld} from '../js/adventure_pet_world_core.js';
import {addPet} from '../js/adventure_pets_core.js';
import {openingResultGuidance} from '../js/opening_result_guidance_core.js';
import {petCapacity,validatePetDeck} from '../js/adventure_pet_rules_core.js';
import {selectableCards} from '../js/combat_unit_core.js';
const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file,import.meta.url)));
test('guide leads toward Moni only during the outdoor guide step without changing the save',()=>{
 const save={zone:'camp',position:{x:0,y:0},openingJourney:{version:1,phase:'guide'}};
 assert.deepEqual(openingGuideAnchor(save,{x:300,y:0}),{x:96,y:0});
 assert.deepEqual(save.position,{x:0,y:0});
 assert.equal(openingGuideAnchor(save,{x:100,y:0}),null);
 save.openingJourney.phase='done';assert.equal(openingGuideAnchor(save,{x:300,y:0}),null);
});
test('English explanation does not count as a fire victory and old saves keep their original objectives',()=>{
 const save=fresh();guide(save,'talk');
 act(save,'explain',{text:'We are friends.',receipt:'credit-choice',at:1,choice:true});act(save,'rescue',{join:true});
 const q=content.quests.find(q=>q.id===63002);
 assert.equal(A.questProgress(save,q)[0].value,0);
 delete save.openingJourney;
 assert.equal(A.questProgress(save,content.quests.find(q=>q.id===63001)).find(g=>g.id===36201).value,0);
});
test('supplied English reply advances the story without claiming typed practice',()=>{
 const save=fresh();guide(save,'talk');
 act(save,'explain',{text:'We are friends.',receipt:'choice',at:1,choice:true});
 assert.equal(save.openingJourney.phase,'rescue');
 assert.equal(save.openingJourney.practice,undefined);
});
test('legacy opening saves retain their previous training progress rules',()=>{
 const save=fresh();guide(save,'battle');fight(save,'fire-scout');act(save,'rescue',{join:true});fight(save,'ice-scout');
 delete save.openingJourney.firstCardKey;
 const before=JSON.stringify(save.inventory);
 for(const id of [63002,63003]){
  const q=content.quests.find(q=>q.id===id);
  assert.equal(A.questReady(save,q),false);
  assert.ok(A.questProgress(save,q).every(g=>g.value===0));
  save.quests[id]={accepted:true,claimed:true,progress:{}};
  assert.ok(A.questProgress(save,q).every(g=>g.value===g.count));
  delete save.quests[id];
 }
 assert.equal(JSON.stringify(save.inventory),before);
 const q=content.quests.find(q=>q.id===63001),progress=A.questProgress(save,q);
 assert.equal(progress.find(g=>g.id===36201).value,1);
 assert.equal(progress.find(g=>g.id!==36201).value,0);
 for(const id of [63000,63001,63002])save.quests[id]={accepted:true,claimed:true,progress:{}};
 save.quests[63003]={accepted:true,claimed:false,progress:{}};
 const ice=content.quests.find(row=>row.id===63003);
 assert.equal(A.questReady(save,ice),false);
 assert.throws(()=>A.applyAction(save,content,{type:'claim',questId:63003,npcId:36211}),/任务尚未完成/);
 assert.equal(fight(save,'ice-scout',1031000).winner,'near');
 assert.equal(A.questReady(save,ice),true);
});

test('earned opening victories count toward later chapters without granting unaccepted quest rewards',()=>{
 const save=fresh();guide(save,'battle');fight(save,'fire-scout');act(save,'rescue',{join:true});fight(save,'ice-scout');
 assert.ok(save.openingJourney.firstCardKey);
 const inventory=JSON.stringify(save.inventory),xp=save.xp;
 for(const id of [63002,63003]){
  const quest=content.quests.find(row=>row.id===id);
  assert.ok(A.questProgress(save,quest).every(goal=>goal.value===goal.count));
  assert.equal(A.questReady(save,quest),false);
  save.quests[id]={accepted:true,claimed:false,progress:{}};
  assert.equal(A.questReady(save,quest),true);
 }
 assert.equal(JSON.stringify(save.inventory),inventory);assert.equal(save.xp,xp);
});
test('friend answer accepts equivalent beginner expressions but never negations or unrelated answers',()=>{
 for(const text of ['We are friends.','Yes, WE’RE friends!',' we  are friends ','He is my friend.',"He's my friend!",'This is my friend.','Yes, he is our friend.'])assert.equal(openingFriendAnswer(text).accepted,true,text);
 for(const text of ['', 'We are not friends', 'We are friend', 'friends', 'no','He is not my friend.','Is he my friend?','He is my friend but we are enemies.','I have a lamp.'])assert.equal(openingFriendAnswer(text).accepted,false,text);
 assert.match(openingFriendAnswer('We are friend').message,/加 s/);
 assert.doesNotMatch(openingFriendAnswer('My friend is kind.').message,/加 s/);
});
test('scene companion responds to earned progress and disappears once a real pet exists',()=>{
 const save={zone:'camp',openingJourney:{version:1,phase:'offer'}},npc={x:100,y:100};
 assert.equal(openingJourneyScene(save,npc).free,false);
 save.openingJourney.phase='guide';const waiting=openingJourneyScene(save,npc);assert.equal(waiting.free,false);
 save.openingJourney.phase='rescue';const freed=openingJourneyScene(save,npc);assert.equal(freed.free,true);assert.notEqual(freed.x,waiting.x);
 save.openingJourney.petId='real-pet';assert.equal(openingJourneyScene(save,npc),null);
});
test('companion feedback comes only from its actual battle events',()=>{
 const save={openingJourney:{version:1,phase:'showcase'}},battle={unitsById:{pet:{speciesId:'legacy_gululu'},hero:{}}};
 assert.equal(openingCompanionEvent(save,battle,{type:'damage',caster:'hero',amount:90}),'');
 assert.match(openingCompanionEvent(save,battle,{type:'damage',caster:'pet',amount:28}),/28/);
 assert.match(openingCompanionEvent(save,battle,{type:'fizzle',caster:'pet'}),/失误/);
 assert.equal(openingCompanionEvent(save,battle,{type:'damage',caster:'pet',amount:0}),'');
 save.openingJourney.phase='done';assert.equal(openingCompanionEvent(save,battle,{type:'cast',caster:'pet'}),'');
});
const {content,dataset}=installExpansion(read('adventure/chapter.json'),read('adventure/combat.json'),read('adventure/pets.json'),read('adventure/shop-candidates.json'),read('kids/cards.json'),read('kids/charms.json'));
content.worldMaps={camp:read('adventure/maps/camp.json')};
function fresh(school='fire',seed=812){
 const save=A.createAdventure(content,{starter:'dragon_green',school,seed});
 save.openingJourney={version:1,phase:'offer'};
 return save;
}
function act(save,step,extra={}){
 const id={accept:36211,meet:36201,route:36201,explain:36201,rescue:36201}[step];
 if(id){const [x,y]=content.worldMaps.camp.npcPositions[id];save.position={x,y};}
 return A.applyAction(save,content,{type:'opening-journey',step,...extra});
}
function guide(save,route){
 act(save,'accept');act(save,'meet');act(save,'route',{route});
}
test('the first visible Gululu can start the introduction near Moni, but not remotely',()=>{
 const save=fresh(),[x,y]=content.worldMaps.camp.npcPositions[36201];
 save.position={x:0,y:0};
 assert.throws(()=>A.applyAction(save,content,{type:'opening-journey',step:'accept'}),/走到这位居民/);
 save.position=openingJourneyScene(save,{x,y});
 A.applyAction(save,content,{type:'opening-journey',step:'accept'});
 assert.equal(save.openingJourney.phase,'guide');
});
function fight(save,id,now=1000000){
 A.beginEncounter(save,content,id,{now});
 const battle=P.restorePveBattle(dataset,content,save.pendingEncounter),bot=new SimpleBot();
 let rounds=0;
 while(!battle.finished&&rounds++<120){
  const pick=bot.pick(battle,battle.sides.near[0]);
  P.playPveRound(battle,pick);A.recordDecision(save,pick,battle);
 }
 assert.equal(battle.finished,true);
 const guidance=openingResultGuidance(save,battle);
 A.settleEncounter(save,content,battle,{now});
 return {winner:battle.winner,rounds,guidance};
}
test('a real fire win before the first quest leads straight to Moni and counts once for both chapters',()=>{
 let save=fresh();
 const result=fight(save,'fire-scout');
 assert.equal(result.winner,'near');
 assert.match(result.guidance.body,/莫尼/);
 assert.equal(save.openingJourney.phase,'rescue');
 assert.equal(save.openingJourney.route,'battle');
 assert.equal(save.quests[63000],undefined);
 assert.equal(save.quests[63002],undefined);
 save=checkedProgress(JSON.stringify(save),content,dataset).save;
 assert.equal(openingJourneyTarget(save).id,36201);
 const [x,y]=content.worldMaps.camp.npcPositions[36201];
 save.position={x,y};
 const rescue={type:'opening-journey',step:'rescue',join:true};
 const before=structuredClone(save);
 assert.throws(()=>persistReward(save,content,rescue,{},{},()=>{throw Error('quota');}),/quota/);
 assert.deepEqual(save,before);
 let writes=0;
 save=persistReward(save,content,rescue,{},{},()=>writes++).save;
 assert.equal(writes,1);
 assert.equal(save.quests[63000].claimed,true);
 assert.equal(save.inventory[17213],(before.inventory[17213]||0)+100);
 assert.equal(openingJourneyTarget(save).id,'ice-scout');
 const after=structuredClone(save);
 assert.throws(()=>A.applyAction(save,content,rescue),/先帮/);
 assert.equal(A.applyAction(save,content,{type:'claim',questId:63000,npcId:36211}).changed,false);
 assert.deepEqual(save,after);
 assert.equal(fight(save,'ice-scout').winner,'near');
 save=checkedProgress(JSON.stringify(save),content,dataset).save;
 A.applyAction(save,content,{type:'accept',questId:63001,npcId:36211});
 assert.equal(A.questReady(save,A.currentQuest(save,content)),false);
 A.applyAction(save,content,{type:'talk',npcId:36200});
 A.applyAction(save,content,{type:'claim',questId:63001,npcId:36211});
 const claim={type:'claim',questId:63002,npcId:36211,openingCredit:true};
 assert.ok(A.canClaimOpeningVictory(save,A.currentQuest(save,content)));
 assert.ok(A.applyAction(save,content,claim).changed);
 assert.equal(A.applyAction(save,content,claim).changed,false);
 assert.equal(A.currentQuest(save,content).id,63003);
});

test('older first-card checkpoints recover without granting anything on read or mistaking a collected card for a win',()=>{
 const won=fresh();
 fight(won,'fire-scout');
 for(const phase of ['offer','guide','route','explain','challenge']){
  const save=structuredClone(won);
  save.openingJourney={version:1,phase,firstCardKey:won.openingJourney.firstCardKey};
  if(phase==='explain')save.openingJourney.route='talk';
  const old=checkedProgress(JSON.stringify(save),content,dataset).save;
  const snapshot=structuredClone(old);
  assert.equal(openingJourneyTarget(old).id,36201);
  assert.deepEqual(openingJourneyMilestones(old).map(m=>m.complete),[true,false,false]);
  assert.deepEqual(old,snapshot);
  act(old,'rescue',{join:true});
  assert.equal(old.quests[63000].claimed,true);
  assert.equal(old.openingJourney.route,'battle');
  assert.equal(old.openingJourney.phase,'showcase');
 }
 const unrelated=fresh();
 unrelated.cards[won.openingJourney.firstCardKey]=1;
 openingJourneyWon(unrelated,{encounterId:'fire-scout',openingTrainingVersion:5});
 assert.equal(unrelated.openingJourney.phase,'offer');
 assert.equal(openingJourneyMilestones(unrelated)[0].complete,false);
 assert.throws(()=>act(unrelated,'rescue',{join:true}),/先帮/);
 assert.equal(unrelated.quests[63000],undefined);
});

test('English route recruits one usable companion and a real second fight completes the journey',()=>{
 const save=fresh();guide(save,'talk');
 assert.throws(()=>act(save,'explain',{text:'We are enemies.',receipt:'bad',at:1}),/We are friends/);
 assert.throws(()=>act(save,'explain',{text:'We are not friends.',receipt:'bad',at:1}),/We are friends/);
 assert.equal(save.openingJourney.phase,'explain');
 act(save,'explain',{text:'We are friends.',receipt:'friend-one',at:1});
 const before=Object.keys(save.pets).length;
 act(save,'rescue',{join:true});
 assert.equal(Object.keys(save.pets).length,before+1);
 assert.ok(save.formation.includes('legacy_gululu'));
 assert.equal(save.quests[63000].claimed,true);
 const count=save.inventory[17213];
 assert.throws(()=>act(save,'rescue',{join:true}),/先帮/);
 assert.equal(save.inventory[17213],count);
 assert.equal(openingJourneyTarget(save).id,'ice-scout');
 const result=fight(save,'ice-scout');
 assert.equal(result.winner,'near');
 assert.equal(result.guidance.title,'第一次搭档挑战成功');
 assert.equal(save.openingJourney.phase,'done');
});
test('support companion must move to an independent slot before the opening challenge',()=>{
 const save=fresh();guide(save,'talk');
 act(save,'explain',{text:'We are friends.',receipt:'support-companion',at:1});
 act(save,'rescue',{join:true});
 const petId=save.openingJourney.petId,petSlot=save.formation.indexOf(petId);
 A.applyAction(save,content,{type:'formation',slots:[...save.formation],heroSlot:petSlot});
 assert.equal(openingPetDeployed(save),false);
 assert.equal(openingJourneyTarget(save).id,36201);
 A.beginEncounter(save,content,'ice-scout',{now:1000000});
 assert.equal(save.pendingEncounter.party.some(p=>p.speciesId==='legacy_gululu'),false);
 openingJourneyWon(save,save.pendingEncounter);
 assert.equal(save.openingJourney.phase,'showcase');
 A.applyAction(save,content,{type:'retreat'});
 const others=save.formation.filter(id=>id&&id!==petId);
 act(save,'join');
 assert.equal(save.formation[petSlot],null);
 assert.equal(save.formation.filter(id=>id===petId).length,1);
 assert.deepEqual(save.formation.filter(id=>id&&id!==petId),others);
 assert.equal(openingPetDeployed(save),true);
 assert.equal(openingJourneyTarget(save).id,'ice-scout');
 const slots=[...save.formation];act(save,'join');assert.deepEqual(save.formation,slots);
 const result=fight(save,'ice-scout',1031000);
 assert.equal(result.winner,'near');assert.equal(save.openingJourney.phase,'done');
 save.formation[save.formation.indexOf(petId)]=null;
 assert.equal(openingJourneyTarget(save),null);
});
test('individual companion in a full support formation stays intact until a separate slot is freed',()=>{
 const save=fresh();initializePetWorld(save,content);guide(save,'talk');
 act(save,'explain',{text:'We are friends.',receipt:'full-support',at:1});
 act(save,'rescue',{join:true});
 const petId=save.openingJourney.petId,petSlot=save.formation.indexOf(petId);
 const ids=[...Object.keys(save.pets)];
 for(const species of Object.keys(content.pets)){
  if(ids.length>=save.formation.length)break;
  if(Object.values(save.pets).some(p=>p.speciesId===species))continue;
  ids.push(addPet(save,content,species).id);
 }
 const slots=[...save.formation];
 for(let i=0;i<slots.length;i++)if(slots[i]===null)slots[i]=ids.find(id=>!slots.includes(id));
 A.applyAction(save,content,{type:'formation',slots,heroSlot:petSlot});
 const before=[...save.formation];
 assert.equal(openingJourneyTarget(save).id,36201);
 assert.throws(()=>act(save,'join'),/队伍满/);
 assert.deepEqual(save.formation,before);
 const freed=slots.findIndex((id,index)=>index!==petSlot);slots[freed]=null;
 A.applyAction(save,content,{type:'formation',slots,heroSlot:petSlot});
 act(save,'join');
 assert.equal(save.formation[petSlot],null);assert.equal(save.formation[freed],petId);
 assert.equal(openingPetDeployed(save),true);
 const unloaded=[...save.formation];unloaded[freed]=null;
 A.applyAction(save,content,{type:'formation',slots:unloaded,heroSlot:petSlot});
 assert.equal(openingPetDeployed(save),false);assert.equal(openingJourneyTarget(save).id,36201);
 act(save,'join');assert.equal(openingPetDeployed(save),true);
});
test('battle route requires an actual matching victory and survives a saved checkpoint',()=>{
 let save=fresh();guide(save,'battle');
 assert.throws(()=>act(save,'rescue'),/先帮/);
 assert.throws(()=>A.applyAction(save,content,{type:'claim',questId:63000,npcId:36211}),/先和莫尼/);
 const victory=fight(save,'fire-scout');
 assert.equal(victory.winner,'near');
 assert.match(victory.guidance.body,/回去找莫尼/);
 assert.equal(save.openingJourney.phase,'rescue');
 save=checkedProgress(JSON.stringify(save),content,dataset).save;
 act(save,'rescue',{join:false});
 assert.equal(save.formation.includes('legacy_gululu'),false);
 assert.equal(openingJourneyTarget(save).id,36201);
 assert.match(openingJourneyTarget(save).objective,/上场/);
 act(save,'join');assert.ok(save.formation.includes('legacy_gululu'));
 assert.equal(openingJourneyTarget(save).id,'ice-scout');
});
test('retreating from either opening fight preserves the route and resumes a real retry after reload',()=>{
 for(const phase of ['challenge','showcase']){
  let save=fresh();guide(save,'battle');
  if(phase==='showcase'){fight(save,'fire-scout');act(save,'rescue',{join:true});}
  const encounterId=phase==='challenge'?'fire-scout':'ice-scout';
  const before={journey:JSON.stringify(save.openingJourney),pets:JSON.stringify(save.pets),inventory:JSON.stringify(save.inventory),quests:JSON.stringify(save.quests)};
  A.beginEncounter(save,content,encounterId,{now:1000000});
  const battle=P.restorePveBattle(dataset,content,save.pendingEncounter);
  const pick=new SimpleBot().pick(battle,battle.sides.near[0]);
  P.playPveRound(battle,pick);A.recordDecision(save,pick,battle);
  assert.equal(battle.finished,false);
  assert.equal(A.applyAction(save,content,{type:'retreat'}).changed,true);
  assert.equal(save.pendingEncounter,null);
  for(const [key,value]of Object.entries(before))assert.equal(JSON.stringify(save[key==='journey'?'openingJourney':key]),value,key);
  save=checkedProgress(JSON.stringify(save),content,dataset).save;
  assert.equal(save.openingJourney.phase,phase);
  assert.equal(openingJourneyTarget(save).id,encounterId);
  const result=fight(save,encounterId,1031000);
  assert.equal(result.winner,'near');
  assert.equal(save.openingJourney.phase,phase==='challenge'?'rescue':'done');
 }
});

test('losing either opening fight grants no victory reward and preserves a reloadable retry',()=>{
 for(const phase of ['challenge','showcase']){
  let save=fresh();guide(save,'battle');
  if(phase==='showcase'){fight(save,'fire-scout');act(save,'rescue',{join:true});}
  const encounterId=phase==='challenge'?'fire-scout':'ice-scout';
  const before={xp:save.xp,cards:JSON.stringify(save.cards),inventory:JSON.stringify(save.inventory),journey:JSON.stringify(save.openingJourney),formation:JSON.stringify(save.formation),pets:Object.keys(save.pets)};
  A.beginEncounter(save,content,encounterId,{now:1000000});
  const battle=P.restorePveBattle(dataset,content,save.pendingEncounter);
  let rounds=0;
  while(!battle.finished&&rounds++<120){
   const decision={pass:true,aiVersion:1,aiPicks:Object.fromEntries(battle.sides.near.slice(1).map(unit=>[unit.id,{pass:true}]))};
   P.playPveRound(battle,decision);A.recordDecision(save,decision,battle);
  }
  assert.equal(battle.finished,true);assert.equal(battle.winner,'far');
  A.settleEncounter(save,content,battle,{now:1000000});
  assert.equal(save.pendingEncounter,null);assert.ok(save.heroHp>0);
  assert.equal(save.xp,before.xp);assert.equal(JSON.stringify(save.cards),before.cards);
  const inventoryBefore=JSON.parse(before.inventory);
  for(const id of new Set([...Object.keys(save.inventory),...Object.keys(inventoryBefore)]))assert.equal(save.inventory[id]||0,inventoryBefore[id]||0);
  assert.equal(JSON.stringify(save.openingJourney),before.journey);
  assert.equal(JSON.stringify(save.formation),before.formation);assert.deepEqual(Object.keys(save.pets),before.pets);
  save=checkedProgress(JSON.stringify(save),content,dataset).save;
  assert.equal(openingJourneyTarget(save).id,encounterId);
  A.beginEncounter(save,content,encounterId,{now:1031000});
  const retry=P.restorePveBattle(dataset,content,save.pendingEncounter);
  assert.equal(retry.finished,false);assert.equal(save.pendingEncounter.encounterId,encounterId);
  const pick=new SimpleBot().pick(retry,retry.sides.near[0]);
  P.playPveRound(retry,pick);A.recordDecision(save,pick,retry);
  assert.ok(save.pendingEncounter.decisions.length>0);
  assert.equal(save.openingJourney.phase,phase);
 }
});

test('unrelated encounters do not finish a journey and interactions require proximity',()=>{
 const save=fresh();
 assert.throws(()=>A.applyAction(save,content,{type:'opening-journey',step:'accept'}),/走到/);
 guide(save,'battle');
 openingJourneyWon(save,{encounterId:'ice-scout',party:[]});
 assert.equal(save.openingJourney.phase,'challenge');
});
test('failed reward storage leaves both recruitment and quest rewards untouched',()=>{
 const save=fresh();guide(save,'talk');
 act(save,'explain',{text:"We're friends!",receipt:'friend-two',at:2});
 const [x,y]=content.worldMaps.camp.npcPositions[36201];save.position={x,y};
 const before=JSON.stringify(save);
 assert.throws(()=>persistReward(save,content,{type:'opening-journey',step:'rescue',join:true},{},{getItem:()=>null,setItem:()=>{throw Error('quota');}}),/quota/);
 assert.equal(JSON.stringify(save),before);
});
test('live individual-pet roles recruit a saved individual and field it in the next battle',()=>{
 let save=fresh();initializePetWorld(save,content);
 guide(save,'talk');act(save,'explain',{text:'We are friends.',receipt:'individual',at:3});
 act(save,'rescue',{join:true});
 const petId=save.openingJourney.petId;
 assert.equal(save.pets[petId].speciesId,'legacy_gululu');
 assert.ok(save.formation.includes(petId));
 save=checkedProgress(save,content,dataset).save;
 assert.equal(save.openingJourney.petId,petId);
 assert.equal(fight(save,'ice-scout').winner,'near');
 assert.equal(save.openingJourney.phase,'done');
});

test('completion handoff requires a win, persists acknowledgement and never awards twice',()=>{
 let save=fresh();guide(save,'talk');
 assert.throws(()=>act(save,'continue'),/先和新伙伴/);
 act(save,'explain',{text:'We are friends.',receipt:'handoff',at:4});
 act(save,'rescue',{join:true});fight(save,'ice-scout');
 const inventory=structuredClone(save.inventory),pets=structuredClone(save.pets);
 act(save,'continue');act(save,'continue');
 assert.deepEqual(save.inventory,inventory);assert.deepEqual(save.pets,pets);
 save=checkedProgress(save,content,dataset).save;
 assert.equal(save.openingJourney.celebrated,true);
 assert.equal(A.currentQuest(save,content).startNpc,36211);
});

test('failed completion handoff storage keeps the completion screen eligible on re-entry',()=>{
 const save=fresh();guide(save,'talk');
 act(save,'explain',{text:'We are friends.',receipt:'handoff-quota',at:5});
 act(save,'rescue',{join:true});fight(save,'ice-scout');
 const before=JSON.stringify(save);
 assert.throws(()=>persistReward(save,content,{type:'opening-journey',step:'continue'},{},{getItem:()=>null,setItem:()=>{throw Error('quota');}}),/quota/);
 assert.equal(JSON.stringify(save),before);
 assert.equal(save.openingJourney.celebrated,undefined);
});

test('visible milestones follow earned progress and survive save restore without rewarding inspection',()=>{
 const save=fresh(),before=JSON.stringify(save);
 assert.deepEqual(openingJourneyMilestones(save).map(x=>x.complete),[false,false,false]);
 assert.equal(JSON.stringify(save),before);
 guide(save,'talk');
 assert.throws(()=>act(save,'explain',{text:'wrong',receipt:'wrong',at:1}));
 assert.equal(openingJourneyMilestones(save).filter(x=>x.complete).length,0);
 act(save,'explain',{text:'We are friends.',receipt:'milestone',at:1});
 assert.deepEqual(openingJourneyMilestones(save).map(x=>x.complete),[true,false,false]);
 act(save,'rescue',{join:true});
 const restored=checkedProgress(JSON.stringify(save),content,dataset).save;
 assert.deepEqual(openingJourneyMilestones(restored).map(x=>x.complete),[true,true,false]);
 openingJourneyWon(restored,{encounterId:'ice-scout',party:[]});
 assert.equal(openingJourneyMilestones(restored)[2].complete,false);
 assert.equal(fight(restored,'ice-scout').winner,'near');
 assert.ok(openingJourneyMilestones(restored).every(x=>x.complete));
});

for(const school of ['fire','ice','storm','life','death'])for(const seed of [41,812])test(`native opening ${school}/${seed}: usable support book, earned card and healing request survive replay`,()=>{
 const save=fresh(school,seed);guide(save,'battle');
 assert.equal(fight(save,'fire-scout').winner,'near');
 assert.equal(save.level,2);assert.ok(save.openingJourney.firstCardKey);
 // The first new card stays out of the book until the player equips it.
 assert.ok(!save.deck.some(row=>row.key===save.openingJourney.firstCardKey));
 act(save,'rescue',{join:true});
 const pet=save.pets[save.openingJourney.petId];
 assert.equal(petCapacity(pet,content),4);validatePetDeck(pet,content,pet.deck);
 A.beginEncounter(save,content,'ice-scout',{now:1031000});
 let battle=P.restorePveBattle(dataset,content,save.pendingEncounter);
 assert.equal(battle.sides.far[0].maxHp,300);
 for(let turn=0;turn<2;turn++){
  const decision={pass:true,aiVersion:1,chatRequest:'attack'};
  P.playPveRound(battle,decision);A.recordDecision(save,battle.lastDecision,battle);
 }
 const hero=battle.sides.near[0],ally=battle.sides.near[1];
 assert.ok(hero.hp<hero.maxHp,'enemy creates a genuine recovery decision');
 const before=hero.hp;
 const decision={pass:true,aiVersion:1,chatRequest:'heal'};
 P.playPveRound(battle,decision);A.recordDecision(save,battle.lastDecision,battle);
 assert.equal(battle.lastDecision.aiPicks[ally.id].key,'Life_SingleHeal_Level0');
 assert.equal(battle.lastDecision.aiPicks[ally.id].targetId,hero.id);
 assert.ok(battle.events.some(e=>e.type==='heal'&&e.target===hero.id&&e.amount>0));
 assert.ok(battle.sides.near[0].hp>before);
 const live=JSON.stringify({units:battle.unitsById,winner:battle.winner});
 battle=P.restorePveBattle(dataset,content,save.pendingEncounter);
 assert.equal(JSON.stringify({units:battle.unitsById,winner:battle.winner}),live);
 assert.ok(selectableCards(battle.sides.near[1]).length>0,'support has a legal fourth action left');
 const bot=new SimpleBot();let turns=0;
 while(!battle.finished&&turns++<15){const pick={...bot.pick(battle,battle.sides.near[0]),aiVersion:1};P.playPveRound(battle,pick);A.recordDecision(save,battle.lastDecision||pick,battle);}
 assert.equal(battle.winner,'near');A.settleEncounter(save,content,battle,{now:1031000});
 assert.equal(save.openingJourney.phase,'done');
});

import {openingVictoryXp,awardOpeningCard} from '../js/first_journey_core.js';

function firstPair(school){
 const s=fresh(school);guide(s,'talk');
 act(s,'explain',{text:'We are friends.',receipt:'a',at:1,choice:true});
 act(s,'rescue',{join:true});
 return s;
}
test('first paired win gives each school its own blade once, separate from deck and unplayed quests',()=>{
 for(const school of Object.keys(content.learn)){
  const s=firstPair(school);
  const key=content.learn[school].find(row=>row.key.endsWith('DamageBlade')).key;
  const original=structuredClone(s.deck);
  assert.equal(fight(s,'ice-scout').winner,'near');
  const saved=checkedProgress(JSON.stringify(s),content,dataset).save;
  assert.equal(saved.level,2);assert.equal(saved.xp,content.progression.xpThresholds[1]);
  assert.equal(saved.openingJourney.firstCardKey,key);assert.equal(saved.cards[key],1);
  assert.deepEqual(saved.deck,original);
  for(const [id,value] of [[63002,0],[63003,1]]){
   const quest=content.quests.find(q=>q.id===id);
   assert.equal(A.questReady(saved,quest),false);
   assert.equal(A.questProgress(saved,quest)[0].value,value);
  }
  assert.equal(fight(saved,'fire-scout',1031000).winner,'near');
  assert.equal(saved.cards[key],1);
 }
});
test('paired blade respects the actual party and only lands after a successful retry',()=>{
 const s=firstPair('storm'),priorXp=s.xp;
 A.beginEncounter(s,content,'ice-scout',{now:1000000});
 const solo={...s.pendingEncounter,party:[]};
 assert.equal(openingVictoryXp(s,content,solo,10),10);
 assert.equal(awardOpeningCard(s,content,solo),null);
 assert.equal(openingVictoryXp(s,content,s.pendingEncounter,10),content.progression.xpThresholds[1]-priorXp);
 const battle=P.restorePveBattle(dataset,content,s.pendingEncounter);
 for(let i=0;!battle.finished&&i<120;i++){
  const pick={pass:true,aiVersion:1,aiPicks:Object.fromEntries(battle.sides.near.slice(1).map(u=>[u.id,{pass:true}]))};
  P.playPveRound(battle,pick);A.recordDecision(s,pick,battle);
 }
 assert.equal(battle.winner,'far');
 A.settleEncounter(s,content,battle,{now:1000000});
 const retry=A.parseSave(s,content);
 assert.equal(retry.heroHp,battle.unitsById.hero.maxHp);
 const pal=battle.sides.near.find(u=>u.speciesId);
 assert.equal(retry.pets[retry.openingJourney.petId].hp,pal.maxHp);
 assert.equal(retry.xp,priorXp);assert.equal(retry.openingJourney.phase,'showcase');
 assert.equal(retry.openingJourney.firstCardKey,undefined);
 assert.equal(fight(retry,'ice-scout',1031000).winner,'near');
 assert.equal(retry.cards[retry.openingJourney.firstCardKey],1);
});

test('Qinglong exchanges each earned scout victory once in a single persisted claim',()=>{
 let save=fresh();guide(save,'battle');fight(save,'fire-scout');act(save,'rescue',{join:true});fight(save,'ice-scout');
 save.quests[63001]={accepted:true,claimed:true,progress:{}};
 for(const id of [63002,63003]){
  const quest=A.currentQuest(save,content);
  assert.equal(quest.id,id);
  assert.ok(A.canClaimOpeningVictory(save,quest));
  const action={type:'claim',questId:id,npcId:quest.endNpc,openingCredit:true};
  const before=structuredClone(save);
  assert.throws(()=>A.applyAction(save,content,{...action,npcId:36201}),/任务尚未完成/);
  assert.throws(()=>persistReward(save,content,action,{},{},()=>{throw Error('quota');}),/quota/);
  assert.deepEqual(save,before);
  let writes=0;
  save=persistReward(save,content,action,{},{},()=>writes++).save;
  assert.equal(writes,1);
  assert.equal(save.quests[id].claimed,true);
  const after=structuredClone(save);
  assert.equal(A.applyAction(save,content,action).changed,false);
  assert.deepEqual(save,after);
  assert.equal(A.canClaimOpeningVictory(save,quest),false);
 }
 assert.equal(A.currentQuest(save,content).id,63004);
 assert.throws(()=>A.applyAction(save,content,{type:'claim',questId:63004,npcId:36211,openingCredit:true}),/任务尚未完成/);
});
test('talk route must fight the fire scout before collecting the hat',()=>{
 const save=fresh();guide(save,'talk');act(save,'explain',{text:'We are friends.',receipt:'r',at:1,choice:true});act(save,'rescue',{join:true});fight(save,'ice-scout');
 save.quests[63001]={accepted:true,claimed:true,progress:{}};
 const q=A.currentQuest(save,content);
 assert.equal(q.id,63002);
 assert.equal(A.canClaimOpeningVictory(save,q),false);
 assert.throws(()=>A.applyAction(save,content,{type:'claim',questId:q.id,npcId:q.endNpc,openingCredit:true}),/任务尚未完成/);
 assert.equal(save.quests[q.id],undefined);
});

import {openingEnemyIntentInfo} from '../js/opening_training_core.js';

test('paired fire gives each school a real round-two choice and replays the recorded support',()=>{
 for(const school of ['fire','ice','life','death','storm']){
  const s=fresh(school);guide(s,'talk');
  act(s,'explain',{text:'We are friends.',receipt:'a',at:1,choice:true});
  act(s,'rescue',{join:true});fight(s,'ice-scout');
  const k=s.openingJourney.firstCardKey;s.deck.push({key:k,count:1});
  A.beginEncounter(s,content,'fire-scout',{now:1031000});
  assert.equal(s.pendingEncounter.openingTrainingVersion,5);
  const legacy=P.restorePveBattle(dataset,content,{...s.pendingEncounter,openingTrainingVersion:4});
  assert.equal(openingEnemyIntentInfo(legacy).cardKey,'Fire_FireDamageBlade');
  const totals={};
  for(const command of ['heal','attack']){
   const copy=structuredClone(s);
   const b=P.restorePveBattle(dataset,content,copy.pendingEncounter),[h,a]=b.sides.near,f=b.sides.far[0];
   const start=h.hp,op=selectableCards(h).find(item=>b.resolved.cards[item.key].pipcost==1);
   assert.equal(openingEnemyIntentInfo(b).cardKey,'Fire_SingleAttackWithDOT_Level1');
   const play=pick=>{
    P.playPveRound(b,pick);A.recordDecision(copy,b.lastDecision,b);
   };
   play({seq:op.seq,key:op.key,targetId:f.id,aiVersion:1,chatRequest:'attack'});
   assert.ok(h.hp<start);
   assert.equal(openingEnemyIntentInfo(b).kind,'charge');
   play({seq:h.deckSeq.indexOf(k),key:k,targetId:h.id,aiVersion:1,chatRequest:command});
   const response=b.lastDecision.aiPicks[a.id];
   assert.equal(response.targetId,command==='heal'?h.id:f.id);
   const event=b.events.findLast(e=>e.caster===a.id&&e.type===(command==='heal'?'heal':'damage'));
   assert.match(openingCompanionEvent(copy,b,event),command==='heal'?/给你补了/:/一起打/);
   assert.equal(openingCompanionEvent(copy,b,{...event,target:a.id}),'');
   assert.equal(openingCompanionEvent(copy,b,{...event,label:'reflection'}),'');
   if(command==='heal'){
    assert.equal(openingCompanionEvent(copy,b,{...event,effective:0}),'');
    assert.match(openingCompanionEvent(copy,b,{...event,effective:6}),/补了 6 点/);
   }
   totals[command]=[h.hp,a.hp,f.hp];
   const restored=P.restorePveBattle(dataset,content,checkedProgress(JSON.stringify(copy),content,dataset).save.pendingEncounter);
   assert.deepEqual([...restored.sides.near,...restored.sides.far].map(u=>u.hp),totals[command]);
  }
  assert.ok(totals.heal[0]>totals.attack[0]);
  assert.ok(totals.heal[2]>totals.attack[2]);
 }
});
