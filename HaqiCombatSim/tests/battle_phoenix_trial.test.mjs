import fs from 'node:fs';
import test from 'node:test';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installIslandEncounters} from '../js/adventure_island_encounters_core.js';
import {addPet} from '../js/adventure_pets_core.js';
import {companionLessonDeck} from '../js/combat_presets_core.js';
import {makeSocialSnapshot} from '../js/adventure_social_core.js';
import {buildRingAllySpec} from '../js/open_ring_core.js';
import {ringPartnerOpening} from '../js/open_ring_cards_core.js';
import {restorePveBattle,playPveRound} from '../js/combat_pve_core.js';
import {installCatalogQuests} from '../js/adventure_catalog_quests_core.js';
import * as A from '../js/adventure_core.js';
import assert from 'node:assert/strict';
import {fieldMentorOffer,checkedFieldSpell,fieldSpellTitle} from '../js/field_mentor_core.js';
import {islandEncounter,islandReturnQuest} from '../js/firebird_encounter_core.js';
import {phoenixIntent} from '../js/phoenix_trial_core.js';
import {createOpenRingController} from '../js/adventure/open_ring_controller.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file+'.json',import.meta.url)));
const {content:c,dataset:d}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
installIslandEncounters(c,d,read('adventure/island-encounters'),read('kids/cards'));
installCatalogQuests(c,read('adventure/quest-runtime'));
function partner(level,school){
 const deck=companionLessonDeck(d,c,school,level);
 const name='队员',id='companion:0:0';
 const snapshot=makeSocialSnapshot({id,name,school,level,isBot:true,deck,stats:{}},d);
 const spec=buildRingAllySpec({id,name,snapshot,school,kind:'companion',level},d,{id:'ring_ally_1',slot:1});
 spec.fixedCards=[...ringPartnerOpening(school,d.cards),...(spec.fixedCards||[])];
 return spec;
}
const ring='island:fire:config/Aries/Mob/MobTemplate_ShadowOfPhoenix.xml';
function trial(seed=28,solo=false,goal=62129){
 const nest=goal===62112,level=nest?13:20;
 const s=A.createAdventure(c,{seed,school:'fire',starter:'dragon_green'});
 Object.assign(s,{zone:'fire',xp:c.progression.xpThresholds[level-1],graduated:true,openingJourney:{version:1,phase:'done'}});
 A.syncProgression(s,c);

 for(const chapter of c.quests){
  const x=s.quests[chapter.id]={accepted:true,claimed:true,progress:{}};
  for(const g of chapter.goals||[])x.progress[g.kind+':'+g.id]=g.count;
 }
 if(nest)s.firebirdRescue={first:'tracks',phase:'guard',safe:0,methods:[]};
 for(const n of [63014,...Array.from({length:goal-62101},(_,j)=>62101+j)])if(c.catalogQuests.byId[n])s.quests[n]={accepted:true,claimed:true,progress:{}};
 s.quests[goal]={accepted:true,claimed:false,progress:{}};
 if(!solo){
  const pet=addPet(s,c,'legacy_gululu');
  s.formation[s.heroSlot===0?1:0]=s.petInstanceVersion===1?pet.id:'legacy_gululu';
 }
 const id=nest?'island:fire:arena:FlamingPhoenixIsland.Arenas_Mobs:8':ring;
 const {x,y}=c.encounters.find(e=>e.id===id);
 const {checkpoint}=A.beginEncounter(s,c,id,{openRingAnchor:{x,y},openRingAllies:solo?[]:[partner(level,nest?'life':'storm')]});
 return {s,b:restorePveBattle(d,c,checkpoint),checkpoint};
}

function cast({s,b},targetId){
 const offer=fieldMentorOffer(b,targetId);
 playPveRound(b,{key:offer.key,mentorId:offer.id,targetId:offer.target.id,aiVersion:1});
 A.recordDecision(s,b.lastDecision,b);
 const copy=restorePveBattle(d,c,A.parseSave(JSON.stringify(s),c).pendingEncounter);
 assert.deepEqual(copy.events,b.events);
 assert.deepEqual(copy.phoenixMark,b.phoenixMark);
 assert.deepEqual(copy.phoenixGuard,b.phoenixGuard);
 assert.equal(copy.islandResult,b.islandResult);
}

test('the tell, protected ally, incoming hit and follow-up agree after every reload',()=>{
 const sample=trial(),{b,s}=sample;
 const intent=phoenixIntent(b);
 const offer=fieldMentorOffer(b);
 assert.equal(offer.target,undefined);
 assert.equal(offer.choices.length,2);
 assert.equal(islandReturnQuest(b.islandScene),62129);
 cast(sample,intent.targetId);
 const hit=b.events.find(e=>e.type==='damage'&&e.caster==='mob0');
 assert.equal(hit.card,intent.cardKey);
 assert.equal(hit.target,intent.targetId);
 assert.equal(b.phoenixGuard.targetId,intent.targetId);
 assert.match(b.islandResult,/护住了/);
 assert.ok(b.islandResult.includes(intent.labelMessage.vars.target));
 assert.equal(phoenixIntent(b),null);
 const reply=fieldMentorOffer(b);
 assert.equal(reply.name,intent.labelMessage.vars.target);
 assert.equal(reply.target,b.sides.far[0]);
 cast(sample);
 assert.equal(fieldSpellTitle(b,b.events.find(e=>e.caster==='hero'&&e.turn===2&&e.type==='cast')),reply.action);
 assert.equal(b.winner,'near');
 A.settleEncounter(s,c,b);
 assert.equal(s.quests[62129].progress['kill:40021'],1);
 assert.equal(islandEncounter(s,c,ring),undefined);
});

test('guarding the other ally costs a turn, deals real unshielded damage, and changes the next tell',()=>{
 const sample=trial(),{b}=sample,good=trial();
 const first=phoenixIntent(b),other=fieldMentorOffer(b).choices.find(u=>u.id!==first.targetId);
 cast(good,first.targetId);
 cast(sample,other.id);
 const damage=b=>b.events.find(e=>e.type==='damage'&&e.target===first.targetId).amount;
 assert.ok(damage(b)>damage(good.b));
 assert.equal(b.phoenixGuard,undefined);
 assert.doesNotMatch(b.islandResult,/护住了/);
 const next=phoenixIntent(b);
 assert.equal(next.targetId,other.id);
 assert.notEqual(first.cardKey,next.cardKey);
 cast(sample,next.targetId);
 assert.equal(b.phoenixGuard.targetId,other.id);
 assert.equal(fieldMentorOffer(b).action,'并肩引雷');
});

test('the loan cannot be forged or reused, and an unrelated ward cannot earn the reply',()=>{
 const sample=trial(),{b}=sample;
 const {key,id}=fieldMentorOffer(b),targetId=b.phoenixMark.targetId;
 const spell={key,mentorId:id,targetId};
 for(const change of [{targetId:undefined},{targetId:'hero'},{targetId:'mob0'},{key:'Ice_GlobalShield'},
   {mentorId:'phoenix:reply',key:'Storm_SingleAttack_Level4_gold',targetId:'mob0'},{seq:1},{pass:true},{runeId:1}]){
   assert.throws(()=>checkedFieldSpell(b,{...spell,...change}),/借招/);
 }
 b.unitsById[targetId].wards.push({id:32});
 playPveRound(b,{pass:true,aiVersion:1});
 assert.equal(b.phoenixGuard,undefined);
 assert.throws(()=>checkedFieldSpell(b,spell),/借招/);
});

test('seeded tells vary, names disambiguate, and a lost target cannot redirect the strike',()=>{
 const slots=new Set();
 for(const seed of [1,2,3,4,8,9,21,28]){
   const {b}=trial(seed);
   const target=b.unitsById[b.phoenixMark.targetId];
   for(const u of b.sides.near.slice(1))u.name='小青';
   slots.add(target.slot);
   assert.match(phoenixIntent(b).labelMessage.vars.target,/小青 · [12]/);
   target.hp=0;
   playPveRound(b,{pass:true,aiVersion:1});
   assert.ok(!b.events.some(e=>e.caster==='mob0'&&e.type==='damage'));
   assert.equal(b.phoenixGuard,undefined);
 }
 assert.equal(slots.size,2);
});

test('solo, legacy, other regions, snow and previously completed quests never get a fake target',()=>{
 const {s,checkpoint}=trial(),solo=trial(28,true);
 assert.equal(phoenixIntent(solo.b),null);
 assert.equal(fieldMentorOffer(solo.b),null);
 const old=restorePveBattle(d,c,{...checkpoint,islandScene:undefined});
 assert.equal(phoenixIntent(old),null);
 assert.equal(fieldMentorOffer(old),null);
 for(const diff of [{openingJourney:undefined},{zone:'dark'},{coopRun:{}},{quests:{}},{quests:{62129:{accepted:true,claimed:true}}}]){
  assert.equal(islandEncounter({...s,...diff},c,ring),undefined);
 }
 assert.equal(islandEncounter(s,c,ring.replace(':fire:',':dark:')),undefined);
 assert.equal(islandEncounter(s,c,'island:fire:arena:FlamingPhoenixIsland.Arenas_Mobs:12'),undefined);
});

test('the third nest turn still accepts the same call after playback and only submits it once',()=>{
 const {s,b,checkpoint}=trial(28,false,62112);
 assert.equal(b.islandScene,'nest');
 b.openWorldRing={encounterId:checkpoint.encounterId};
 const ctx={stage:'battle',save:s,battle:b,assets:{content:c,dataset:d}};
 const ctrl=createOpenRingController({getContext:()=>ctx,localPlay:()=>({active:false})});
 const model=()=>ctrl.battleUiModel(b);
 const call=(turn,order)=>ctrl.planOpeningRound(b,turn,order);
 assert.deepEqual(model().plans,[]);
 // Keep this seeded encounter going past the third round with normal moves.
 for(let n=1;n<=3;n++)playPveRound(b,{pass:true,aiVersion:1});
 assert.equal(b.turn,4);
 ctx.animation={turn:3};
 const choices=model().plans;
 assert.ok(choices.includes('focus'));
 assert.ok(call(3,'focus'));
 ctx.animation=null;
 assert.deepEqual(model().plans,choices);
 assert.equal(model().planned,'focus');
 assert.equal(call(2,null),false);
 assert.ok(call(3,null));
 assert.equal(model().planned,null);
 assert.equal(call(3,'invalid'),false);
 assert.equal(call(2,'focus'),false);
 assert.equal(ctrl.planOpeningRound({...b},3,'focus'),false);
 assert.ok(call(3,'focus'));
 assert.equal(model().planned,'focus');
 const pick={targetId:b.sides.far[0].id};
 assert.deepEqual(ctrl.decorateRoundDecision(b,pick).squadIntent,{intent:'focus',targetId:pick.targetId});
 assert.equal(ctrl.decorateRoundDecision(b,pick).squadIntent,undefined);
 assert.equal(model().planned,null);
 ctx.stage='world';
 assert.equal(call(3,'focus'),false);
});
