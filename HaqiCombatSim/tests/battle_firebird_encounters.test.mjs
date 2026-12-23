import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import {addPet} from '../js/adventure_pets_core.js';
import {firebirdLines} from '../js/firebird_story_core.js';
import {sparkProtected} from '../js/adventure/renderer/control_spark.js';
import {noteCatalogKills,catalogObjectiveLabel} from '../js/adventure_catalog_quests_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installIslandEncounters} from '../js/adventure_island_encounters_core.js';
import {installCatalogQuests,catalogQuestReady,catalogGoalRows} from '../js/adventure_catalog_quests_core.js';
import {fieldMentorOffer,fieldMentorResult,checkedFieldSpell,fieldSpellTitle} from '../js/field_mentor_core.js';
import {showTrapComparison,fieldMentorPrompt} from '../js/views/adventure/view_field_mentor.js';
import {puppetMoveEffect,puppetReceipts,puppetTrap,puppetTriggerText,fireTrapInHand,trapChoiceCue,trapMatchLabels} from '../js/adventure/presenters/puppet_tactics.js';
import {isRingShield,avoidBlockedAttack} from '../js/open_ring_ai_core.js';
import {recordTacticalStatus} from '../js/tactical_encounter_core.js';
import {processDamageAgainstWards} from '../js/combat_unit_core.js';
import {restorePveBattle,playPveRound} from '../js/combat_pve_core.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file+'.json',import.meta.url)));
const {content:c,dataset}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
installIslandEncounters(c,dataset,read('adventure/island-encounters'),read('kids/cards'));
installCatalogQuests(c,read('adventure/quest-runtime'));
const q=c.catalogQuests.byId;
const arena=i=>'island:fire:arena:FlamingPhoenixIsland.Arenas_Mobs:'+i;
import {cardsInHand} from '../js/combat_unit_deck_core.js';
import {afterIslandSpell,islandReturnQuest,islandCue,islandObjective} from '../js/firebird_encounter_core.js';
import {companionBattleAdvice} from '../js/companion_battle_advice_core.js';
function arrive(ring,id,progress={},route,traits){
 const s=A.createAdventure(c,{seed:21,school:'fire',starter:'dragon_green'});
 Object.assign(s,{zone:'fire',xp:c.progression.xpThresholds[13],graduated:true,openingJourney:{version:1,phase:'done'}});
 A.syncProgression(s,c);
 for(const chapter of c.quests){
  const x=s.quests[chapter.id]={accepted:true,claimed:true,progress:{}};
  for(const g of chapter.goals||[])x.progress[g.kind+':'+g.id]=g.count;
 }
 for(const n of [63014,...Array.from({length:id-62101},(_,j)=>62101+j)])if(q[n])s.quests[n]={accepted:true,claimed:true,progress:{}};
 s.quests[id]={accepted:true,claimed:false,progress};
 if(route)s.firebirdRescue=route;
 if(traits){
  const mob=c.encounters.find(e=>e.id===arena(ring)).monsterIds[0];
  s.petTraitEncounters={[arena(ring)]:{seed:35,byMonster:{[mob+':0']:traits}}};
 }
 const {checkpoint}=A.beginEncounter(s,c,arena(ring));
 return {s,p:checkpoint,b:restorePveBattle(dataset,c,checkpoint)};
}
const scenes=[[31,62102,'shell'],[0,62103,'chase'],[19,62105,'spell'],[23,62106,'claw'],[16,62107,'swarm'],[3,62108,'ice'],[8,62112,'nest',{first:'tracks',phase:'guard',safe:0,methods:[]}],[21,62112,'tentacle',{first:'call',phase:'guard',safe:0,methods:[]}],[20,62113,'tide',{first:'tracks',phase:'done',safe:2,methods:['rope','guide']}],[28,62126,'chief'],[12,62119,'snow'],[7,62122,'wings'],[10,62124,'puppet']];

function oneRound({s,b},idx=0,target=0,borrow=false){
 const offer=borrow&&fieldMentorOffer(b);
 const {key,seq}=cardsInHand(b.sides.near[0])[idx];
 const decision=offer?{mentorId:offer.id,key:offer.key,targetId:offer.target.id}:{key,seq,targetId:b.sides.far[target].id};
 playPveRound(b,{...decision,aiVersion:1});
 A.recordDecision(s,b.lastDecision,b);
 const copy=A.parseSave(JSON.stringify(s),c);
 const replay=restorePveBattle(dataset,c,copy.pendingEncounter);
 assert.deepEqual(replay.events,b.events);
 assert.equal(replay.islandResult,b.islandResult);
 assert.equal(replay.winner,b.winner);
}

test('only an active story ring gets extra seats, the same save replays, and legacy rings stay solo',()=>{
 for(const [ring,id,scene,route] of scenes){
  const game=arrive(ring,id,{},route),{s,p,b}=game;
  assert.equal(p.islandScene,scene);
  assert.equal(islandReturnQuest(scene),id===62112?null:id);
  assert.equal(b.sides.far.length,scene==='swarm'?3:['spell','claw','tentacle','chief'].includes(scene)?2:1);
  for(const helper of b.sides.far.slice(1)) {
    assert.equal(helper.template.xp,0);
    assert.equal(helper.template.captureDisabled,true);
  }
  const older=structuredClone(s);
  delete older.pendingEncounter.islandScene;
  const before=restorePveBattle(dataset,c,A.parseSave(JSON.stringify(older),c).pendingEncounter);
  assert.equal(before.sides.far.length,1);
  assert.equal(before.islandScene,undefined);
  older.pendingEncounter.islandScene='unexpected';
  assert.throws(()=>A.parseSave(JSON.stringify(older),c),/战况/);
  oneRound(game,0,0,['swarm','ice','nest','tide'].includes(scene));
  if(scene==='swarm')assert.ok(b.sides.far.slice(1).every(u=>u.hp===0));
  if(scene==='ice'||scene==='nest')assert.match(b.islandResult,/冻住|撞晕/);
  if(scene==='tide'){
   assert.equal(b.tideEscaped,true);
   assert.ok(!b.events.some(e=>e.type==='cast'&&e.card==='Ice_Rune_AreaAttack_Level2'));
  }
 }
 assert.equal(arrive(31,62103).p.islandScene,undefined);
 assert.equal(arrive(31,62102,{'loot:70008':1}).p.islandScene,undefined);
});
test('zero pip and heavy attacks get different shell results, the tide is a real group attack',()=>{
 const light=arrive(31,62102),single=arrive(31,62102),heavy=arrive(31,62102);
 oneRound(light);
 const hint=companionBattleAdvice(single.b,[1,3],{});
 assert.deepEqual(hint.seqs,[1]);
 oneRound(single,1);
 assert.match(light.b.islandResult,/敲开/);
 assert.match(single.b.islandResult,/敲开/);
 const target=heavy.b.sides.far[0];
 heavy.b.events.push({type:'damage',target:target.id,amount:0});
 afterIslandSpell(heavy.b,{pipcost:2},target,0,true);
 assert.match(heavy.b.islandResult,/挡住/);
 const tide=arrive(20,62113,{},scenes.find(row=>row[2]==='tide')[3]);
 oneRound(tide);
 assert.ok(tide.b.events.some(e=>e.type==='cast'&&e.card==='Ice_Rune_AreaAttack_Level2'));
});
test('the crab and the companion only warn about a living medic with its original ward',()=>{
 const {b}=arrive(23,62106);
 const [crab,medic]=b.sides.far;
 const advice=()=>companionBattleAdvice(b,[1,3],{}).text;
 assert.match(advice(),/医师的盾/);
 assert.match(islandCue(b),/医师/);
 b.turn=2;
 const hp=medic.hp;
 medic.hp=0;
 assert.doesNotMatch(advice(),/医师/);
 assert.equal(islandCue(b),'');
 medic.hp=hp;
 const ward=medic.wards.find(w=>w.id===45);
 ward.id=0;
 assert.doesNotMatch(advice(),/医师/);
 assert.equal(islandCue(b),'');
 ward.id=45;
 crab.hp=0;
 islandObjective(b);
 assert.equal(ward.id,0);
 assert.match(islandCue(b),/失去了保护/);
 assert.doesNotMatch(advice(),/医师的盾/);
});
test('killing the controlling spark wins with the warrior alive and grants the story fruit once',()=>{
 const game=arrive(19,62105);
 oneRound(game,1,1);
 const {s,b}=game;
 assert.equal(b.winner,'near');
 assert.ok(b.warriorFreed&&b.sides.far[0].hp===310);
 A.settleEncounter(s,c,b);
 assert.deepEqual(s.quests[62105].progress,{'loot:70010':1});
 assert.equal(s.pendingEncounter,null);
 assert.throws(()=>A.settleEncounter(s,c,b));
});
test('chief: a light hit sheds the ward, the next hit frees a living chief without ever recording a kill',()=>{
 const game=arrive(28,62126),{s,b}=game;
 const [chief,spark]=b.sides.far;
 assert.equal(spark.name,'控心火种');
 assert.ok(sparkProtected(spark));
 assert.match(islandCue(b),/破.*盾/);
 assert.match(catalogObjectiveLabel(catalogGoalRows(s,c,q[62126])[0]),/净化/);
 assert.equal(companionBattleAdvice(b,cardsInHand(b.sides.near[0]).map(h=>h.seq)).targetId,spark.id);
 oneRound(game,0,1);
 assert.ok(!b.finished&&spark.hp===spark.maxHp&&!sparkProtected(spark));
 assert.ok(sparkProtected(spark,[{stackKey:'ward:45:false'}]));
 assert.match(islandCue(b),/再打火种/);
 oneRound(game,0,1);
 assert.equal(b.winner,'near');
 assert.ok(b.chiefFreed&&chief.hp===chief.maxHp&&spark.hp===0);
 assert.match(b.islandResult,/你扑灭.*首领清醒/);
 A.settleEncounter(s,c,b);
 const record=A.parseSave(JSON.stringify(s),c);
 assert.deepEqual(record.quests[62126].progress,{chiefFreed:1});
 assert.equal(catalogQuestReady(record,c,q[62126]),true);
 assert.match(catalogObjectiveLabel(catalogGoalRows(record,c,q[62126])[0]),/已救下/);
 assert.match(firebirdLines(record,q[62126],true)[0].text,/认得我/);
 noteCatalogKills(record,c,[c.monsters[c.encounters.find(e=>e.id===arena(28)).monsterId]]);
 assert.deepEqual(record.quests[62126].progress,{chiefFreed:1});
 assert.throws(()=>A.settleEncounter(record,c,b));
 const claim=()=>A.applyAction(record,c,{type:'claim-catalog',questId:62126,npcId:30511});
 assert.equal(claim().changed,true);
 assert.equal(claim().changed,false);
});
test('only a requested single-target follow-up hits the spark, AI never solves it on a pass or a wrong target',()=>{
 for(const action of ['pass','chief','spark','team']){
  const {s}=arrive(28,62126);s.pendingEncounter=null;
  const pet=addPet(s,c,'legacy_gululu');
  s.formation[s.heroSlot===0?1:0]=s.petInstanceVersion===1?pet.id:'legacy_gululu';
  const {checkpoint}=A.beginEncounter(s,c,arena(28));
  const b=restorePveBattle(dataset,c,checkpoint),[hero,ally]=b.sides.near,[chief,spark]=b.sides.far;
  const targetId=action==='chief'?chief.id:spark.id;
  const move=action==='pass'?{pass:true}:{...cardsInHand(hero)[0],targetId};
  playPveRound(b,{...move,aiVersion:1,...action==='spark'?{}:{squadIntent:{intent:'focus',targetId}}});
  A.recordDecision(s,b.lastDecision,b);
  const replay=restorePveBattle(dataset,c,A.parseSave(JSON.stringify(s),c).pendingEncounter);
  assert.deepEqual(replay.events,b.events);
  assert.equal(replay.islandResult,b.islandResult);
  if(action==='team'){
   assert.equal(b.lastDecision.aiPicks[ally.id].targetId,spark.id);
   assert.equal(chief.hp,chief.maxHp);
   assert.ok(b.chiefFreed);
   assert.match(b.islandResult,/咕噜噜扑灭/);
  }else{
   assert.notEqual(b.lastDecision.aiPicks[ally.id].targetId,spark.id);
   assert.ok(!b.chiefFreed&&spark.hp>0);
  }
 }
});
test('the alternate objective excludes a fallen chief, the snowman and already cleared quests',()=>{
 const {b}=arrive(28,62126);
 b.sides.far.forEach(u=>u.hp=0);
 assert.equal(islandObjective(b),false);
 assert.ok(!b.chiefFreed);
 assert.equal(arrive(24,62119).b.sides.far.length,1);
 for(const progress of [{chiefFreed:1},{'kill:40112':1}]){
  const {p,s}=arrive(28,62126,progress);
  assert.equal(p.islandScene,undefined);
  assert.ok(catalogQuestReady(s,c,q[62126]));
 }
});
test('the echo counter is earned by breaking the tentacle, lasts one turn and replays',()=>{
 const game=arrive(21,62112,{},scenes.find(row=>row[2]==='tentacle')[3]);
 const {b}=game;
 assert.equal(fieldMentorOffer(b),null);
 oneRound(game,1,1);
 assert.equal(b.sides.far[1].hp,0);
 const offer=fieldMentorOffer(b);
 assert.equal(offer?.action,'回声引雷');
 assert.equal(offer.target,b.sides.far[0]);
 oneRound(game,0,0,true);
 assert.equal(b.fieldCast.mentorId,'rescue:echo');
 const ev=b.events.find(e=>e.type===(b.fieldCast.ok?'cast':'fizzle')&&e.caster===b.sides.near[0].id&&e.card===offer.key);
 assert.equal(fieldSpellTitle(b,ev),offer.action);
 assert.equal(fieldSpellTitle(b,{...ev,card:'Fire_SingleAttack_Level0_45'}),null);
 assert.equal(fieldMentorOffer(b),null);
});
test('the fork needs a matching quest and a win, can be picked once and never creates an ice pop',()=>{
 const game=arrive(0,62103,{clawTrail:1});
 const {s,b}=game;
 assert.equal(s.quests[62103].progress.gourdPrint,undefined);
 for(let i=0;i<4&&!b.finished;i++)oneRound(game,i?0:1);
 assert.equal(b.winner,'near');
 A.settleEncounter(s,c,b);
 assert.equal(s.quests[62103].progress.gourdPrint,1);
 const future=arrive(3,62108).s;
 future.pendingEncounter=null;
 const iceReady=()=>catalogQuestReady(future,c,q[62108]);
 assert.equal(iceReady(),false);
 future.quests[62103]=structuredClone(s.quests[62103]);
 assert.equal(iceReady(),false);
 future.quests[62103].claimed=true;
 assert.equal(iceReady(),true);
 assert.equal(catalogGoalRows(future,c,q[62108])[0].evidence,true);
 assert.equal(future.quests[62108].progress['loot:70047'],undefined);
 assert.equal(future.inventory[70047],undefined);
 delete future.quests[62103].progress['loot:70046'];
 assert.equal(iceReady(),false);
 for(const choice of ['sugar','claw']){
  const player=arrive(0,62103).s;
  player.pendingEncounter=null;
  const pick=(value,ring=0)=>A.applyAction(player,c,{type:'gourd-track',encounterId:arena(ring),choice:value});
  assert.throws(()=>pick(choice,31));
  assert.throws(()=>pick('other'));
  assert.ok(pick(choice).changed);
  assert.throws(()=>pick(choice==='sugar'?'claw':'sugar'));
  const copy=A.parseSave(JSON.stringify(player),c);
  const {checkpoint}=A.beginEncounter(copy,c,arena(0));
  assert.equal(checkpoint.islandScene,choice==='sugar'?'ambush':'chase');
 }
});

test('Quest 62124 caps vitality in new fights only, preserving rare rolls, wild HP and old saves',()=>{
 const traits={vitality:7,attack:2};
 const game=arrive(10,62124,{},null,traits);
 const {p,s,b}=game;
 assert.equal(p.islandScene,'puppet');
 assert.equal(b.sides.far[0].maxHp,1261);
 assert.deepEqual(b.sides.far[0].passiveTraits,traits);
 assert.deepEqual(p.monsterTraits,[traits]);
 assert.deepEqual(Object.values(s.petTraitEncounters[arena(10)].byMonster),[traits]);
 const wild=arrive(10,62124,{'kill:40047':1},null,traits);
 assert.equal(wild.p.islandScene,undefined);
 assert.equal(wild.b.sides.far[0].maxHp,2598);
 const prior=structuredClone(p);
 assert.deepEqual(prior.petTraitParams,wild.p.petTraitParams);
 delete prior.adventureParams.islandVitalityCap;
 delete prior.angusHelpVersion;
 assert.equal(restorePveBattle(dataset,c,prior).sides.far[0].maxHp,2598);
 assert.equal(arrive(10,62124,{},null,{}).b.sides.far[0].maxHp,1120);
 assert.equal(arrive(10,62124,{},null,{vitality:9}).b.sides.far[0].maxHp,1261);
 oneRound(game);
 A.applyAction(s,c,{type:'retreat'});
 const retry=A.beginEncounter(s,c,arena(10)).checkpoint;
 assert.deepEqual(retry.monsterTraits,[traits]);
 assert.equal(restorePveBattle(dataset,c,retry).sides.far[0].maxHp,1261);
});

import {fieldHandBackup,resolveHandSwipe} from '../js/adventure_hand_core.js';
import {petCardsInHand,PET_CARD_SEQ_BASE} from '../js/combat_unit_deck_core.js';
function lowMana(){
 const {b}=arrive(10,62124);
 const hero=b.sides.near[0];
 hero.deckSeq=['Fire_FireDamageTrap','Ice_AreaAttack_Level4'];
 hero.deckMap=[1,1];
 hero.petDeckSeq=['Life_SingleAttack_Level1','Life_SingleAttack_Level1'];
 hero.petDeckMap=[1,1];
 hero.pips={normal:2,power:0};
 const pick=()=>fieldHandBackup(b,cardsInHand(hero),petCardsInHand(hero));
 return {b,hero,pick};
}
test('A real pet attack bridges both low-mana turns. Preview is free, swipe pays and consumes each pet card once',()=>{
 const {b,hero,pick}=lowMana(),before=JSON.stringify(b);
 const first=pick();
 assert.deepEqual(first.hand,{key:'Life_SingleAttack_Level1',seq:PET_CARD_SEQ_BASE});
 assert.equal(first.pet,true);
 assert.equal(JSON.stringify(b),before);
 const attempt=resolveHandSwipe(b,first.hand);
 assert.equal(attempt.decision.targetId,b.sides.far[0].id);
 playPveRound(b,{...attempt.decision,aiVersion:1});
 assert.equal(hero.petDeckMap[0],-1);
 assert.ok(b.events.some(e=>e.type==='cast'&&e.caster===hero.id&&e.card===first.hand.key&&e.realcost===1));
 assert.equal(resolveHandSwipe(b,first.hand),null);
 assert.equal(pick().hand.seq,PET_CARD_SEQ_BASE+1);
 playPveRound(b,{...resolveHandSwipe(b,pick().hand).decision,aiVersion:1});
 assert.equal(petCardsInHand(hero).length,0);
 assert.equal(pick()?.badge,'零费设陷');
});
test('No false backup on an affordable attack, control, missing targets, duplicate trap or a restricted mode',()=>{
 const {b,hero,pick}=lowMana();
 hero.pips.normal=4;
 assert.equal(pick(),null);
 hero.pips.normal=3;
 assert.equal(pick().pet,true);
 for(const [field,value] of Object.entries({stunned:true,freezeRounds:1,hp:0})){
  const old=hero[field];hero[field]=value;assert.equal(pick(),null);hero[field]=old;
 }
 for(const [field,value] of Object.entries({redMushroom:true,tacticsField:{},tacticalEncounter:{id:'hunt'},localHumans:{hero:{}},localHumanIds:['hero'],finished:true,mode:'pvp'})){
  const old=b[field];b[field]=value;assert.equal(pick(),null);b[field]=old;
 }
 const target=b.sides.far[0],hp=target.hp;
 target.hp=0;assert.equal(pick(),null);target.hp=hp;
 hero.cooldowns[b.resolved.cards[hero.petDeckSeq[0]].spellName]=1;
 assert.equal(pick().badge,'零费设陷');
 target.wards.push({id:21});assert.equal(pick(),null);
 hero.deckSeq[0]='Ice_GlobalShield';assert.equal(pick().badge,'零费防护');
 hero.deckMap[0]=-1;assert.equal(pick(),null);
});

test('Angus waits for empty attack options, spends a real turn and leaves the hand and pips alone',()=>{
 const {b,hero}=lowMana(),foe=b.sides.far[0];
 assert.equal(b.angusHelpVersion,2);
 assert.equal(fieldMentorOffer(b),null,'a real pet attack is ready');
 hero.petDeckMap=[-1,-1];
 const offer=fieldMentorOffer(b);
 assert.equal(offer?.id,30517);
 assert.equal(offer.target,foe);
 assert.equal(offer.card.pipcost,0);
 const action={mentorId:offer.id,key:offer.key,targetId:foe.id,aiVersion:1};
 for(const patch of [{seq:1},{pass:true},{targetId:hero.id},{key:hero.deckSeq[1]},{mentorId:36210}])
   assert.throws(()=>checkedFieldSpell(b,{...action,...patch}));
 hero.pips.normal=4;
 assert.equal(fieldMentorOffer(b),null);
 assert.throws(()=>checkedFieldSpell(b,action));
 hero.pips.normal=2;
 for(const patch of [{localHumans:{}},{localHumanIds:['hero']},{angusHelpVersion:0},{tacticsField:{}},{islandScene:'snow'},{finished:true}])
  assert.notEqual(fieldMentorOffer({...b,...patch})?.id,30517);
 for(const [key,v] of Object.entries({stunned:true,freezeRounds:1,hp:0})){
  const old=hero[key];hero[key]=v;assert.equal(fieldMentorOffer(b),null);hero[key]=old;
 }
 playPveRound(b,action);
 const cast=b.events.find(e=>e.type==='cast'&&e.caster===hero.id);
 assert.equal(b.turn,2);
 assert.equal(cast.realcost,0);
 assert.equal(fieldSpellTitle(b,cast),'借火助攻');
 assert.deepEqual(hero.deckMap,[1,1]);
 assert.ok(hero.pips.normal+hero.pips.power>=3);
 const next=fieldMentorOffer(b);
 assert.equal(next?.id,30517);
 assert.notEqual(next.key,action.key);
 assert.throws(()=>checkedFieldSpell(b,action));
 assert.equal(next.card.pipcost,0);
 playPveRound(b,{mentorId:next.id,key:next.key,targetId:next.target.id,aiVersion:1});
 assert.equal(b.turn,3);
 assert.equal(fieldMentorOffer(b),null,'four pips bring the original spell back');
});

test('A real short deck can run dry. Each emergency cast can be restored from a new checkpoint, never an old one',()=>{
 const {p}=arrive(10,62124);
 const blank=structuredClone(p);
 const hero=blank.party[0];
 hero.deck=[{key:'Fire_SingleAttack_Level0_120_adv',count:1}];
 hero.petCards=[];
 const old=structuredClone(blank);
 delete old.angusHelpVersion;
 const legacy={...structuredClone(blank),angusHelpVersion:1};
 for(const checkpoint of [old,legacy,blank]){
  const b=restorePveBattle(dataset,c,checkpoint);
  const targetId=b.sides.far[0].id;
  const play=decision=>{
   playPveRound(b,{...decision,aiVersion:1});
   checkpoint.decisions.push(structuredClone(b.lastDecision));
  };
  play({...cardsInHand(b.sides.near[0])[0],targetId});
  if(checkpoint===old){assert.equal(fieldMentorOffer(b),null);continue;}
  for(let i=0;i<2;i++){
    const offer=fieldMentorOffer(b);
    assert.equal(offer?.id,30517);
    if(checkpoint===legacy)assert.equal(offer.key,'Fire_SingleAttack_Level0_45');
    if(checkpoint===blank&&i===1)assert.notEqual(offer.key,'Fire_SingleAttack_Level0_45');
    play({key:offer.key,mentorId:offer.id,targetId:offer.target.id});
    assert.deepEqual(restorePveBattle(dataset,c,checkpoint).events,b.events);
  }
 }
});

import {haqiRulesAdapter,observeBattle} from '../js/battle_ai/haqi_adapter_core.js';
test('A setup-only vitality limit never reseeds helper decisions on unchanged boards',()=>{
 const {b,p}=arrive(10,62124,{},null,{vitality:1});
 const unit=b.sides.near[0];
 const observation=observeBattle(b,unit.id);
 const legacy={...observation,resolved:{...observation.resolved,adventure:{...observation.resolved.adventure}}};
 delete legacy.resolved.adventure.islandVitalityCap;
 assert.equal(haqiRulesAdapter.stateId(observation),haqiRulesAdapter.stateId(legacy));
 assert.equal(observation.resolved.adventure.islandVitalityCap,4);
 assert.equal(p.adventureParams.islandVitalityCap,4);
 p.adventureParams.islandVitalityCap=0;
 assert.equal(restorePveBattle(dataset,c,p).sides.far[0].maxHp,1120);
});

function emptyAttackHands(){
 const {b,hero}=lowMana();
 hero.petDeckMap=[-1,-1];
 const enemy=b.sides.far[0];
 const find=action=>fieldMentorOffer(b)?.moves?.find(m=>m.action===action);
 const play=move=>playPveRound(b,{mentorId:move.id,key:move.key,targetId:move.target.id,aiVersion:1});
 return {b,hero,enemy,find,play};
}

test('Puppet tactics use the locked target, existing 50% shield and an actual counter window',()=>{
 const {b,hero,enemy,find,play}=emptyAttackHands();
 const intent={caster:enemy.id,kind:'attack',scope:'single',targetId:hero.id,key:'Ice_SingleAttack_Level2',effect:'重击'};
 assert.equal(b.tacticalEncounter.id,'elite');
 b.tacticalEncounter.intents=[intent];
 b.firstActingSide='near';
 const shield=find('挡下重击');
 assert.equal(shield.target,hero);
 assert.equal(shield.card.pipcost,0);
 assert.equal(b.resolved.wards[shield.card.params.wards].boost_damage,-50);
 assert.equal(find('合力设陷'),undefined);
 const action={mentorId:shield.id,key:shield.key,targetId:hero.id};
 assert.throws(()=>checkedFieldSpell(b,{...action,targetId:enemy.id}));
 hero.wards.push({id:27});
 assert.equal(find('挡下重击'),undefined);
 assert.throws(()=>checkedFieldSpell(b,action));
 hero.wards=[];
 b.firstActingSide='far';
 assert.equal(find('挡下重击'),undefined);
 b.firstActingSide='near';
 enemy.pips={normal:4,power:0};
 play(shield);
 assert.equal(b.fieldCast.targetId,hero.id);
 assert.ok(b.events.some(e=>e.type==='cast'&&e.card===shield.key&&e.realcost===0));
 assert.ok(b.events.some(e=>e.type==='tactic_counter_window'&&e.targetId===hero.id&&e.boost===25));
});

test('The shared trap is a real one-hit ward and a second one cannot be stacked',()=>{
 const {b,hero,enemy,find,play}=emptyAttackHands();
 b.tacticalEncounter.intents=[];
 const trap=find('合力设陷');
 assert.equal(trap.target,enemy);
 assert.equal(b.resolved.wards[trap.card.params.wards].boost_damage,20);
 const before=JSON.stringify(b);
 assert.equal(checkedFieldSpell(b,{mentorId:30517,targetId:enemy.id,key:trap.key}).pipcost,0);
 assert.equal(JSON.stringify(b),before);
 play(trap);
 assert.equal(hero.deckMap[1],1);
 assert.equal(b.fieldCast.key,trap.key);
 assert.ok(enemy.wards.some(w=>w.id===42));
 assert.equal(find('合力设陷'),undefined);
 const changes=[];
 b.onStatusEffect=e=>changes.push(e);
 play(find('借火助攻'));
 assert.ok(changes.some(e=>e.type==='effect_used'&&e.kind==='ward'&&e.id===42));
 assert.ok(!enemy.wards.some(w=>w.id===42));
 assert.deepEqual(puppetReceipts(b),['第2回合 · 你触发合力设陷 +20%']);
 assert.deepEqual(puppetReceipts(b,1),[]);
 assert.deepEqual(puppetReceipts(b,2),puppetReceipts(b));
});

test('Stone spends two pips with the real affordability, cooldown and replay checks',()=>{
 const {b,hero,enemy,find,play}=emptyAttackHands();
 const rock=find('借力掷石'),action={key:rock.key,mentorId:rock.id,targetId:enemy.id};
 assert.equal(rock.card.pipcost,2);
 hero.pips.normal=1;
 assert.throws(()=>checkedFieldSpell(b,action));
 assert.equal(find('借力掷石'),undefined);
 assert.ok(find('借火助攻'));
 hero.pips.normal=2;
 hero.cooldowns[rock.card.spellName]=1;
 assert.throws(()=>checkedFieldSpell(b,action));
 delete hero.cooldowns[rock.card.spellName];
 assert.throws(()=>checkedFieldSpell({...b,angusHelpVersion:1},action));
 const before=JSON.stringify(b);
 assert.equal(checkedFieldSpell(b,action).pipcost,2);
 assert.equal(JSON.stringify(b),before);
 play(rock);
 const cast=b.events.find(e=>e.type==='cast'&&e.caster===hero.id&&e.card===rock.key);
 assert.equal(cast.realcost,2);
 assert.equal(fieldSpellTitle(b,cast),'借力掷石');
 assert.deepEqual(hero.deckMap,[1,1]);
 hero.pips={normal:3,power:0};
 assert.equal(find('借力掷石'),undefined);
 assert.throws(()=>checkedFieldSpell(b,action));
});

test('Resting a spark never forces a paid action or a pass when the shared trap is still active',()=>{
 const {b,hero,enemy,find}=emptyAttackHands();
 b.tacticalEncounter.intents=[];
 const spark=find('借火助攻'),trap=find('合力设陷');
 b.turn++;
 b.fieldCast={turn:b.turn-1,mentorId:spark.id,key:spark.key,targetId:enemy.id};
 const again={mentorId:spark.id,key:spark.key,targetId:enemy.id};
 assert.equal(find('借火助攻'),undefined);
 assert.throws(()=>checkedFieldSpell(b,again));
 enemy.wards.push({id:trap.card.params.wards});
 assert.equal(find('合力设陷'),undefined);
 assert.equal(checkedFieldSpell(b,again).pipcost,0);
 assert.ok(find('借力掷石'));
 hero.pips={normal:0,power:0};
 assert.deepEqual(fieldMentorOffer(b).moves.map(move=>move.key),[spark.key]);
 assert.equal(checkedFieldSpell(b,again).pipcost,0);
 enemy.wards.pop();
 assert.equal(fieldMentorOffer(b).key,trap.key);
 assert.throws(()=>checkedFieldSpell(b,again));
});

test('Puppet comparisons show costs separately from base damage and use the resolved ward school',()=>{
 const {b,find}=emptyAttackHands();
 b.tacticalEncounter.intents=[];
 const before=JSON.stringify(b);
 assert.equal(puppetMoveEffect(b,find('借火助攻').card),'基础45');
 assert.equal(puppetMoveEffect(b,find('借力掷石').card),'基础120');
 assert.equal(puppetMoveEffect(b,find('合力设陷').card),'全系+20%');
 assert.equal(puppetMoveEffect(b,b.resolved.cards.Ice_GlobalShield),'减伤50%');
 assert.equal(puppetTrap(b,b.resolved.cards.Fire_FireDamageTrap.params.wards).label,'火系+40%');
 assert.equal(JSON.stringify(b),before);
 b.angusHelpVersion=1;
 assert.equal(puppetTrap(b,42),null);
});

test('Only an actual matching hit credits the trigger, including a different ally’s delayed hit',()=>{
 const {b,hero,enemy}=emptyAttackHands();
 const ally={id:'test-life',side:'near',name:'青芽'};
 b.sides.near.push(ally);
 b.unitsById[ally.id]=ally;
 b.events.push({type:'cast',caster:hero.id});
 b.onStatusEffect=event=>recordTacticalStatus(b,event);
 enemy.wards=[{id:21},{id:42}];
 const hit=(caster,school,segment)=>{
  const buffs=[];
  processDamageAgainstWards(enemy,b.resolved,buffs,school,{caster:caster.id,segment});
  return buffs;
 };
 assert.deepEqual(puppetReceipts(b),[]);
 assert.deepEqual(hit(ally,'life','dot'),[20]);
 assert.deepEqual(hit(ally,'life','immediate'),[]);
 assert.deepEqual(puppetReceipts(b),['第1回合 · 青芽触发合力设陷 +20%']);
 assert.deepEqual(hit(hero,'fire','immediate'),[40]);
 assert.deepEqual(puppetReceipts(b),['第1回合 · 青芽触发合力设陷 +20%','第1回合 · 你触发烈火陷阱 +40%']);
 const prior=puppetReceipts(b);
 const row={kind:'ward',target:enemy.id,id:42};
 for(const event of [{...row,type:'remove_ward',caster:hero.id},{...row,type:'effect_used'},{...row,type:'effect_used',caster:enemy.id}]){
  recordTacticalStatus(b,event);
 }
 assert.deepEqual(puppetReceipts(b),prior);
 assert.equal(puppetTriggerText(b,row),'');
 b.sides.near.push({...ally,id:'second'});
 assert.match(puppetReceipts(b)[0],/青芽 · 1/);
 b.islandScene='other';
 assert.deepEqual(puppetReceipts(b),[]);
});

test('A friendly shield may trigger the shield cheer, but offensive traps never do',()=>{
 const {b}=emptyAttackHands();
 const {Ice_GlobalShield,Fire_FireDamageTrap,Death_GlobalDamageTrap}=b.resolved.cards;
 assert.equal(isRingShield(b,Fire_FireDamageTrap),false);
 assert.equal(isRingShield(b,Death_GlobalDamageTrap),false);
 assert.equal(isRingShield(b,Ice_GlobalShield),true);
 assert.equal(isRingShield(b,{type:'AreaWard',params:{wards:'27,42'}}),false);
 assert.equal(isRingShield(b,{type:'SingleStealth'}),false);
 assert.equal(isRingShield(b,{type:'Absorb'}),true);
});

function mockMentorDom(t){
 class Element {
  dataset={};style={};classList={add(){},remove(){}};childNodes=[];isConnected=true;
  focus(){}
  append(...nodes){this.childNodes.push(...nodes)}
  replaceChildren(...nodes){this.childNodes=nodes}
  setAttribute(name,value){this[name]=value}
  removeAttribute(name){delete this[name]}
  getContext(){return {}}
  querySelector(sel){return this.childNodes.find(n=>n.className===sel.slice(1))}
 }
 const previous={Node:globalThis.Node,document:globalThis.document};
 t.after(()=>{
  for(const [k,v] of Object.entries(previous)){
   if(v===undefined)delete globalThis[k];else globalThis[k]=v;
  }
 });
 globalThis.Node=Element;
 globalThis.document={createElement:()=>new Element(),createTextNode:text=>({text})};
}

test('Trap choices are adjacent, use the real hand slot and never confirm a discarded preview',t=>{
 mockMentorDom(t);
 const {b,hero,enemy,find}=emptyAttackHands();
 b.tacticalEncounter.intents=[];
 const ally={id:'ice-peer',side:'near',school:'ice',name:'伊芙',hp:80};
 b.sides.near.push(ally);
 b.unitsById[ally.id]=ally;
 b.events.push({turn:b.turn-1,type:'damage',caster:ally.id,target:enemy.id,amount:103,school:'ice'});
 const shared=find('合力设陷');
 const card=cardsInHand(hero).find(h=>h.key==='Fire_FireDamageTrap');
 assert.ok(card);
 const model={assets:{content:{npcs:{[shared.id]:{name:'安格斯'}}},draw(){}},battle:b};
 const selected=[],borrowed=[],cb={select:h=>selected.push(h),borrow:(...args)=>borrowed.push(args)};
 const snapshot=JSON.stringify(b);
 const menu=fieldMentorPrompt(model,cb,card);
 const options=menu.querySelector('.field-actions').childNodes;
 const purple=options.findIndex(n=>n.dataset.move===shared.key);
 const fire=options[purple-1];
 assert.equal(fire.childNodes[0].childNodes[0].text,'烈火陷阱');
 assert.match(fire.childNodes[1].childNodes[0].text,/火系\+40%/);
 const detail=menu.querySelector('.field-tip').childNodes[1];
 assert.equal(detail.childNodes[1].childNodes[0].text,'伊芙·寒冰 → 合力');
 options[purple].onclick();
 const pending=menu.querySelector('.puppet-confirm').childNodes[0];
 fire.onclick();
 pending.onclick();
 assert.deepEqual(selected,[card]);
 assert.deepEqual(borrowed,[]);
 assert.equal(JSON.stringify(b),snapshot);
 fire.isConnected=false;
 fire.onclick();
 fire.isConnected=true;
 b.turn++;
 fire.onclick();
 assert.equal(selected.length,1);
});

test('The red hand card can open Angus’s shared trap directly without spending a turn or retaining a stale confirmation',t=>{
 const {b,find}=emptyAttackHands();
 b.tacticalEncounter.intents=[];
 const fire=puppetTrap(b,b.resolved.cards.Fire_FireDamageTrap.params.wards);
 const shared=find('合力设陷'), snapshot=JSON.stringify(b);
 mockMentorDom(t);
 const npcs={[shared.id]:{name:'安格斯'}};
 const model={assets:{content:{npcs},draw(){}},battle:b};
 const inputs=[],cb={borrow:(...args)=>inputs.push(args)};
 const render=()=>fieldMentorPrompt(model,cb);
 let switches=0;
 const open=()=>{
  const tip=document.createElement('span');
  showTrapComparison(tip,fire,shared,b,()=>switches++);
  const [red,purple]=tip.childNodes;
  assert.equal(red.childNodes[1].childNodes[0].text,'只等火伤 +40%');
  assert.equal(purple.childNodes[1].childNodes[0].text,'下次任意伤害 +20%');
  return purple;
 };
 const first=open();
 first.onclick();
 assert.equal(switches,1);
 const prompt=render();
 const choice=prompt.querySelector('.field-actions').childNodes.find(n=>n['aria-pressed']==='true');
 assert.equal(choice.dataset.move,shared.key);
 const stale=prompt.querySelector('.puppet-confirm').childNodes[0];
 assert.equal(fieldMentorPrompt({...model,selected:{seq:4}},cb),null);
 stale.onclick();
 assert.deepEqual(inputs,[]);
 assert.equal(JSON.stringify(b),snapshot);
 open().onclick();
 const confirm=render().querySelector('.puppet-confirm').childNodes[0];
 confirm.onclick();
 confirm.onclick();
 assert.deepEqual(inputs,[[shared.id,b.turn,shared.target.id,shared.key]]);
 const detached=open();
 detached.isConnected=false;
 detached.onclick();
 const expired=open();
 b.turn++;
 expired.onclick();
 assert.equal(switches,2);
});

test('A player can learn fire traps before Angus appears, without granting a borrowed card',()=>{
 const {b,find}=emptyAttackHands();
 const id=b.resolved.cards.Fire_FireDamageTrap.params.wards;
 const ordinary={...b,islandScene:'chase',angusHelpVersion:undefined};
 assert.equal(puppetTrap(ordinary,id),null);
 const fire=fireTrapInHand(ordinary);
 assert.equal(fire.trigger,'只等火伤 +40%');
 assert.match(fire.lesson,/队友也算。其他系不消耗/);
 assert.equal(fieldMentorOffer(ordinary),null);
 b.tacticalEncounter.intents=[];
 const mark=find('合力设陷');
 assert.equal(puppetTrap(b,mark.card.params.wards).trigger,'下次任意伤害 +20%');
 const changed={...ordinary,resolved:{...b.resolved,wards:{...b.resolved.wards,[id]:{...b.resolved.wards[id],boost_damage:35}}}};
 assert.match(fireTrapInHand(changed).lesson,/35%/);
});
test('Trap advice follows the previous teammate hit on this foe and does not predict a private action',()=>{
 const {b,hero,enemy}=emptyAttackHands();
 const ally={id:'life-friend',side:'near',name:'青芽',school:'life',hp:100};
 b.sides.near.push(ally);
 b.unitsById[ally.id]=ally;
 const hit={turn:b.turn-1,type:'damage',caster:ally.id,target:enemy.id,amount:86,school:'life'};
 const generic=trapChoiceCue({...b,events:[]},enemy);
 for(const extra of [{caster:hero.id},{target:hero.id},{turn:b.turn-2},{amount:0},{label:'reflection'},{school:null}]){
    assert.equal(trapChoiceCue({...b,events:[{...hit,...extra}]},enemy),generic);
 }
 b.events.push(hit);
 const before=JSON.stringify(b);
 assert.match(trapChoiceCue(b,enemy),/若青芽再用生命攻击，选合力/);
 assert.equal(JSON.stringify(b),before);
 b.events.push({...hit,school:'fire'});
 assert.match(trapChoiceCue(b,enemy),/若青芽再打火伤，烈火加得多/);
 ally.hp=0;
 assert.equal(trapChoiceCue(b,enemy),generic);
});

test('Two legal traps show one actual hit per living teammate, including namesakes and off-school damage',()=>{
 const {b,hero,enemy}=emptyAttackHands();
 const [one,two]=['first','next'].map(id=>({id,side:'near',name:'青芽',school:'life',hp:100}));
 b.sides.near.push(one,two);
 Object.assign(b.unitsById,{[one.id]:one,[two.id]:two});
 const hit={turn:b.turn-1,type:'damage',caster:one.id,target:enemy.id,amount:86,school:'life'};
 b.events=[hit,{...hit,caster:two.id,school:'ice'},{...hit,school:'fire'}];
 for(const extra of [{type:'heal'},{caster:hero.id},{target:hero.id},{turn:b.turn},{amount:0},
    {sourceType:'reflection'},{label:'reflection'},{school:'unknown'}])b.events.push({...hit,...extra});
 const snapshot=JSON.stringify(b);
 assert.deepEqual(trapMatchLabels(b,enemy),[
    {fire:false,text:'青芽 · 2·寒冰 → 合力'},
    {fire:true,text:'青芽 · 1·烈火 → 两种'},
 ]);
 assert.equal(JSON.stringify(b),snapshot);
 one.hp=0;
 assert.deepEqual(trapMatchLabels(b,enemy),[{fire:false,text:'青芽 · 2·寒冰 → 合力'}]);
 two.hp=0;
 assert.deepEqual(trapMatchLabels(b,enemy),[]);
});

test('an autonomous single hit reads the medic ward without spending it, then respects the exposed target',()=>{
 const {b}=arrive(23,62106);
 const [crab,medic]=b.sides.far,hero=b.sides.near[0];
 const unit={...hero,id:'ally',school:'life'};
 const pick=Object.freeze({key:'Life_SingleAttack_Level1',seq:9,targetId:medic.id});
 const snapshot=JSON.stringify([medic.wards,crab.wards,b.events]);
 assert.deepEqual(avoidBlockedAttack(b,unit,pick),{...pick,targetId:crab.id,reason:'avoid_barrier'});
 assert.equal(JSON.stringify([medic.wards,crab.wards,b.events]),snapshot);
 assert.equal(avoidBlockedAttack(b,unit,{pass:true}).pass,true);
 for(const islandScene of ['chief','spell'])assert.equal(avoidBlockedAttack({...b,islandScene},unit,pick),pick);
 const old=crab.wards;
 crab.wards=[{id:45}];
 assert.equal(avoidBlockedAttack(b,unit,pick),pick);
 crab.wards=old;
 crab.hp=0;
 assert.equal(avoidBlockedAttack(b,unit,pick),pick);
 crab.hp=1;
 medic.wards.find(w=>w.id===45).id=0;
 assert.equal(avoidBlockedAttack(b,unit,pick),pick);
});

test('only a full applicable ward blocks a single shot, including prism order',()=>{
 const {b}=arrive(23,62106);
 const [crab,medic]=b.sides.far,unit={...b.sides.near[0],id:'ally',school:'life'};
 b.resolved={...b.resolved,wards:{...b.resolved.wards,
    951:{school:'ice',boost_damage:-100},952:{prism_from:'life',prism_to:'ice'},953:{school:'life',boost_damage:-80}}};
 const pick={key:'Life_SingleAttack_Level1',targetId:medic.id};
 for(const stack of [[{id:951}],[{id:953}],[{id:45,absorb:45}],[{id:952},{id:951}]]){
    medic.wards=stack;
    assert.equal(avoidBlockedAttack(b,unit,pick),pick);
 }
 medic.wards=[{id:951},{id:952}];
 assert.equal(avoidBlockedAttack(b,unit,pick).targetId,crab.id);
 assert.deepEqual(medic.wards,[{id:951},{id:952}]);
});
