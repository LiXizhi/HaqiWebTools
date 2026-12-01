import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {createAdventure,beginEncounter,syncProgression,parseSave} from '../js/adventure_core.js';
import {cookCampfireRecipe} from '../js/campfire_cooking_core.js';
import {createLocalFormation,localParty,localHumanResources,settleLocalBattle} from '../js/adventure_local_coop_core.js';
import {restorePveBattle} from '../js/combat_pve_core.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
const {content,dataset}=installExpansion(read('adventure/chapter.json'),read('adventure/combat.json'),read('adventure/pets.json'),read('adventure/shop-candidates.json'),read('kids/cards.json'),read('kids/charms.json'));
import {installFishing} from '../js/adventure_fishing_core.js';
installFishing(content,read('adventure/fishing.json'));
function setup(meals,{encounter='fire-scout',seed=11}={}){
 const saves=[seed,22].map(seed=>createAdventure(content,{name:String(seed),seed,starter:'dragon_green'}));
 saves.forEach((s,i)=>{if(meals[i]){s.inventory[17107]=2;s.inventory[17111]=2;s.inventory[100]=1000;cookCampfireRecipe(s,content,meals[i]);s.campfireBuff.remainingBattles=i+2;}});
 const formation=createLocalFormation(['a','b'],saves),party=localParty(formation,saves,content);
 if(encounter==='water-bubble'){saves[0].zone='town';saves[0].xp=content.progression.xpThresholds[9];syncProgression(saves[0],content);}
 beginEncounter(saves[0],content,encounter);
 const checkpoint={...structuredClone(saves[0].pendingEncounter),party,player:party[0],localHumans:localHumanResources(saves,content)};
 const pending=JSON.parse(JSON.stringify({base:saves[0].pendingEncounter,second:saves[1],checkpoint,receipt:'local:meal-test'}));
 const battle=restorePveBattle(dataset,content,pending.checkpoint);battle.finished=true;battle.winner='near';
 return {saves,formation,pending,battle};
}
for(const meals of [['warm-fish-soup',null],[null,'warm-fish-soup'],['warm-fish-soup','crown-feast'],['warm-fish-soup','warm-fish-soup']])test(`local reward meals belong to each role: ${meals}`,()=>{
 const {saves,formation,pending,battle}=setup(meals),before=structuredClone(saves);
 const next=settleLocalBattle(saves,formation,content,battle,pending,{now:1});
 next.forEach((s,i)=>{const bonus=meals[i]==='warm-fish-soup'?25:meals[i]==='crown-feast'?35:0;
 assert.equal(s.xp-before[i].xp,Math.ceil(battle.monsterTemplates[0].xp*(100+bonus)/100));
 assert.equal(s.campfireBuff?.remainingBattles,meals[i]?i+1:undefined);
 });
 assert.deepEqual(saves,before);
 assert.deepEqual(settleLocalBattle(next,formation,content,battle,pending,{now:1}),next);
});
for(const outcome of ['far','draw','retreat'])test(`local ${outcome} preserves both personal meals`,()=>{
 const {saves,formation,pending,battle}=setup(['warm-fish-soup','crown-feast']);battle.winner=outcome;
 const next=settleLocalBattle(saves,formation,content,battle,pending,{retreat:outcome==='retreat',now:1});
 next.forEach((s,i)=>{assert.equal(s.xp,saves[i].xp);assert.deepEqual(s.campfireBuff,saves[i].campfireBuff);});
});


test('legacy local checkpoint without second snapshot uses the second role meal, never leader meal',()=>{
 const {saves,formation,pending,battle}=setup([null,'warm-fish-soup']);delete pending.second;
 const next=settleLocalBattle(saves,formation,content,battle,pending,{now:1});
 assert.equal(next[1].xp-saves[1].xp,Math.ceil(battle.monsterTemplates[0].xp*1.25));
 assert.equal(next[1].campfireBuff.remainingBattles,2);
});

import {buildLocalBattleResults} from '../js/adventure/presenters/local_battle_view_model.js';
import {createRng} from '../js/rng_core.js';
import {encounterStaminaCost,localDayKey} from '../js/adventure_stamina_core.js';
test('local legacy preview at RNG state zero preserves both next water rolls',()=>{
 const {saves,formation,pending,battle}=setup([null,'warm-fish-soup'],{encounter:'water-bubble'});
 delete pending.second;
 battle.rng=createRng((-0x6d2b79f5)>>>0);battle.rng.int(1,100);
 assert.equal(battle.rng.state(),0);
 const before=JSON.stringify(saves),args={saves,battle,pending,assets:{content},now:1};
 const results=buildLocalBattleResults(args);
 assert.deepEqual(buildLocalBattleResults(args),results);
 assert.equal(battle.rng.state(),0);assert.equal(JSON.stringify(saves),before);
 const next=settleLocalBattle(saves,formation,content,battle,pending,{now:1});
 next.forEach((s,i)=>{
  assert.equal(s.xp-saves[i].xp,results[i].xp);
  assert.equal((s.inventory[17114]||0)-(saves[i].inventory[17114]||0),results[i].droppedItems.filter(d=>d.itemId===17114).reduce((n,d)=>n+d.count,0));
 });
});
for(const stamina of [[1,1],[0,1],[1,0],[0,0]])test(`local controlled-cost preview matches personal rewards and sequential water rolls, stamina ${stamina}`,()=>{
 const outcomes=new Set(),now=Date.UTC(2026,10,30,3);
 // Town Water Bubble has no stamina cost. Inject cost only to cover the reward gate matrix.
 const c={...content,encounters:content.encounters.map(e=>e.id==='water-bubble'?{...e,staminaCost:1}:e)};
 for(let seed=1;seed<=32;seed++){
  const {saves,formation,pending,battle}=setup(['warm-fish-soup','crown-feast'],{encounter:'water-bubble',seed});
  saves.forEach((s,i)=>{s.stamina=stamina[i];s.staminaRefillDay=localDayKey(now);});
  pending.base.magicStarExperiencePercent=155;
  const before=JSON.stringify(saves),rng=battle.rng.state();
  const args={saves,battle,pending,assets:{content:c},now};
  const preview=buildLocalBattleResults(args);
  assert.deepEqual(buildLocalBattleResults(args),preview);assert.equal(JSON.stringify(saves),before);assert.equal(battle.rng.state(),rng);
  const next=settleLocalBattle(saves,formation,c,battle,pending,{now});
  next.forEach((s,i)=>{
   assert.equal(s.xp-saves[i].xp,preview[i].xp);
   assert.equal((s.inventory[100]||0)-(saves[i].inventory[100]||0),preview[i].coins);
   const water=preview[i].droppedItems.filter(d=>d.itemId===17114).reduce((n,d)=>n+d.count,0);
   assert.equal((s.inventory[17114]||0)-(saves[i].inventory[17114]||0),water);
   assert.equal(s.campfireBuff.remainingBattles,i+1);
   assert.equal(parseSave(JSON.stringify(s),content).xp,s.xp);
   outcomes.add(`${i}:${water}`);
  });
 }
 stamina.forEach((n,i)=>{assert.ok(outcomes.has(`${i}:0`));if(n)assert.ok(outcomes.has(`${i}:1`));});
});



test('real town Water Bubble rewards both exhausted roles and previews sequential rolls without mutation',()=>{
 const seen=new Set(),now=Date.UTC(2026,10,30,3);
 assert.equal(encounterStaminaCost(content,'water-bubble'),0);
 for(let seed=1;seed<=32;seed++){
  const {saves,formation,pending,battle}=setup([null,'warm-fish-soup'],{encounter:'water-bubble',seed});
  saves.forEach(s=>{s.stamina=0;s.staminaRefillDay=localDayKey(now);});
  const state=battle.rng.state(),before=JSON.stringify(saves);
  const results=buildLocalBattleResults({saves,battle,pending,assets:{content},now});
  assert.equal(battle.rng.state(),state);assert.equal(JSON.stringify(saves),before);
  const next=settleLocalBattle(saves,formation,content,battle,pending,{now});
  next.forEach((s,i)=>{assert.equal(s.xp-saves[i].xp,results[i].xp);assert.equal(results[i].rewardExhausted,false);
   assert.equal((s.inventory[17114]||0)-(saves[i].inventory[17114]||0),results[i].droppedItems.filter(d=>d.itemId===17114).reduce((n,d)=>n+d.count,0));
   assert.equal(parseSave(JSON.stringify(s),content).xp,s.xp);
  });
  seen.add(results.map(r=>r.droppedItems.some(d=>d.itemId===17114)).join(','));
 }
 assert.ok(seen.has('true,false'));assert.ok(seen.has('false,true'));
});

test('same explicit time refills both roles on new day for preview and settlement',()=>{
 const {saves,formation,pending,battle}=setup(['warm-fish-soup','crown-feast']);
 const now=Date.UTC(2026,10,30,3),c={...content,encounters:content.encounters.map(e=>e.id==='fire-scout'?{...e,staminaCost:1}:e)};
 saves.forEach(s=>{s.stamina=0;s.staminaRefillDay=localDayKey(now-86400000);});
 const results=buildLocalBattleResults({saves,battle,pending,assets:{content:c},now});
 const next=settleLocalBattle(saves,formation,c,battle,pending,{now});
 next.forEach((s,i)=>{assert.equal(results[i].rewardExhausted,false);assert.equal(s.xp-saves[i].xp,results[i].xp);assert.equal(s.staminaRefillDay,localDayKey(now));assert.equal(s.stamina,99);});
});

test('only the role with personal tea receives post-victory full recovery',()=>{
 for(const owner of [0,1]){
  const meals=[null,null];meals[owner]='herbal-dew-tea';
  const {saves,formation,pending,battle}=setup(meals);
  for(const id of Object.keys(battle.localHumans))battle.unitsById[id].hp=1;
  const next=settleLocalBattle(saves,formation,content,battle,pending,{now:1});
  assert.ok(next[owner].heroHp>1);assert.equal(next[1-owner].heroHp,1);
  assert.equal(next[owner].campfireBuff.remainingBattles,owner+1);
 }
});


test('local defeat rune summaries use each player resources instead of shared battle usage',()=>{
 const {saves,pending,battle}=setup([null,null]);battle.winner='far';battle.runeUsed={23104:9};
 const ids=battle.localHumanIds||Object.keys(battle.localHumans);
 battle.localHumans[ids[0]].runeUsed={};battle.localHumans[ids[1]].runeUsed={23104:1};
 const before=JSON.stringify({saves,pending,battle});
 const results=buildLocalBattleResults({saves,battle,pending,assets:{content},now:1});
 assert.deepEqual(results.map(row=>row.usedRuneCount),[0,1]);
 assert.equal(JSON.stringify({saves,pending,battle}),before);
});
