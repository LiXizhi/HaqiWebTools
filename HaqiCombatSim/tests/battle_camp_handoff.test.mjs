import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import * as A from '../js/adventure_core.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const {content:c,dataset}=installExpansion(read('adventure/chapter'),read('adventure/combat'),read('adventure/pets'),read('adventure/shop-candidates'),read('kids/cards'),read('kids/charms'));
import {campHandoff,completeHandoff,campLamp} from '../js/camp_handoff_core.js';
import {dealExamOpening,createCampDeckCoach} from '../js/camp_deck_coach_core.js';
import {restorePveBattle} from '../js/combat_pve_core.js';
import {companionBattleAdvice} from '../js/companion_battle_advice_core.js';
import {openingTurnGuidance} from '../js/opening_turn_guidance_core.js';
import {cardsInHand} from '../js/combat_unit_deck_core.js';
import {persistSaveChange} from '../js/adventure_reward_persistence.js';
c.worldMaps={camp:read('adventure/maps/camp')};
function field(id){
 const s=A.createAdventure(c,{seed:12,school:'fire',starter:'dragon_green'});
 s.openingJourney={version:1,phase:'rescue',route:'battle',fieldMentors:1,firstCardKey:s.deck[0].key};
 const [x,y]=c.worldMaps.camp.npcPositions[36201];s.position={x,y};
 A.applyAction(s,c,{type:'opening-journey',step:'rescue',join:true});
 s.openingJourney.phase='done';
 s.xp=c.progression.xpThresholds[8];A.syncProgression(s,c);
 const q=c.quests.find(row=>row.id===id);
 for(const row of c.quests){
  if(row.id===id)break;
  s.quests[row.id]={accepted:true,claimed:true,progress:{}};
 }
 if(id!==63002)s.quests[id]={accepted:true,claimed:false,progress:Object.fromEntries(q.goals.map(g=>[g.kind+':'+g.id,g.count]))};
 const pos=c.worldMaps.camp.npcPositions[q.endNpc];
 s.position={x:pos[0],y:pos[1]};
 s.trackedQuestIds=[id];
 return {s,q};
}

test('every tracked handoff keeps the original claims and requirements, and cannot pay twice',()=>{
 for(const [id,next] of [[63002,null],[63004,null],[63005,63006],[63006,63007],[63007,63008],[63008,63009],[63009,63011],[63011,63012],[63012,63013]]){
  const {s,q}=field(id);
  const stop=campHandoff(s,c,q);
  assert.ok(stop);
  const advance=state=>completeHandoff(state,c,id,A.applyAction);
  const before=structuredClone(s);
  assert.throws(()=>persistSaveChange(s,{},advance,()=>{throw Error('storage full');}),/storage full/);
  assert.deepEqual(s,before);
  assert.equal(advance(s),next);
  if(next)assert.ok(s.quests[next].accepted&&!s.quests[next].claimed);
  for(const row of stop.claims)assert.ok(s.quests[row.id].claimed);
  for(const gear of stop.gear)assert.equal(s.equipment[gear.slot],gear.id);
  assert.throws(()=>advance(s),/任务变了/);
 }
});
test('a missing win, meal, upgrade or deck save never grants credit',()=>{
 for(const id of [63002,63004,63005,63007,63008,63009,63011,63012]){
  const {s,q}=field(id);
  if(id===63002)delete s.openingJourney.firstCardKey;
  else s.quests[id].progress={};
  assert.equal(campHandoff(s,c,q),null);
 }
});
test('other pins, legacy saves, duplicate gear and individual loadouts keep their usual interaction',()=>{
 for(const id of [63002,63004,63006,63011]){
  const {s,q}=field(id),{gear}=campHandoff(s,c,q);
  assert.ok(gear.length);
  const item=gear[0];
  for(const patch of [{openingJourney:{...s.openingJourney,fieldMentors:undefined}},
   {pendingEncounter:{}},{trackedQuestIds:[id,62000]},{inventory:{[item.id]:1}},{equipment:{[item.slot]:991}}])
   assert.equal(campHandoff({...s,...patch},c,q),null);
 }
 assert.equal(campLamp({}).target,'gold');
 assert.match(campLamp({tips:{campVisits:1}}).found,/野餐篮/);
 const other=campLamp({tips:{campVisits:2,campLight:'blue'}});
 assert.equal(other.target,'blue');
 assert.match(other.found,/书包/);
});
test('the exam deals only cards that were actually packed and preserves the deck and the original draw size',()=>{
 const keys=c.learn.fire.filter(row=>[4,6].includes(row.level)).map(row=>row.key);
 const hero={school:'fire',deckSeq:[...Array(8).fill('attack'),...keys.slice(0,2)],deckMap:[1,1,1,1,1,1,1,0,0,0]};
 const cards=[...hero.deckSeq].sort();
 dealExamOpening(hero,c);
 assert.deepEqual(hero.deckSeq.slice(0,7).filter(x=>x!=='attack').sort(),keys.slice(0,2).sort());
 assert.deepEqual([...hero.deckSeq].sort(),cards);
 assert.equal(hero.deckMap.filter(Boolean).length,7);
});
test('the exam remembers the preferred equipment card, and only recommends a shield that blocks death damage',()=>{
 for(const examPlan of ['shield','trap']){
  const {s}=field(63012);
  for(const key of [1240,1250,1260,1912,24003]){
   s.inventory[key]=1;
   s.equipment[c.items[key].slot]=key;
  }
  const coach=createCampDeckCoach(s,c,dataset);
  assert.equal(coach.examRole('Fire_FireGreatShield'),null);
  assert.equal(coach.examRole('Ice_GlobalShield'),'shield');
  assert.equal(coach.examRole('Fire_FireDamageTrap'),'trap');
  const attached=A.playerSpec(s,c).fixedCards;
  assert.ok(attached.some(row=>coach.examRole(row.key)===examPlan),JSON.stringify(attached));
  A.syncDeckLayouts(s,c);
  const before=structuredClone(s.deck);
  A.applyAction(s,c,{type:'deck-layouts',layouts:s.deckLayouts,active:s.activeDeckLayout,examPlan});
  assert.equal(s.quests[63012].examPlan,examPlan);
  assert.deepEqual(s.deck,before);
  completeHandoff(s,c,63012,A.applyAction);
  const {checkpoint}=A.beginEncounter(s,c,'death-scout');
  const battle=restorePveBattle(dataset,c,checkpoint);
  const hero=battle.sides.near[0],visibleHand=cardsInHand(hero);
  const hint=openingTurnGuidance({battle,hero,visibleHand});
  const advice=companionBattleAdvice(battle,visibleHand.map(h=>h.seq));
  assert.equal(battle.examPlan,examPlan);
  assert.equal(coach.examRole(hero.deckSeq[hint.seq]),examPlan);
  assert.equal(advice.text,hint.text);
  assert.deepEqual(advice.seqs,[hint.seq]);
 }
});
