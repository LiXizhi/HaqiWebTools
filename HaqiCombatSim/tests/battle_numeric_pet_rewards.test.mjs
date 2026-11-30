import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installDungeons,enterDungeon} from '../js/adventure_dungeons_core.js';
import {createAdventure,beginEncounter,settleEncounter,applyAction,playerSpec} from '../js/adventure_core.js';
import {restorePveBattle} from '../js/combat_pve_core.js';
import {buildBattleResultViewModel} from '../js/adventure/presenters/battle_view_model.js';
import {localDayKey} from '../js/adventure_stamina_core.js';
import {petMaxHp,specMaxHp} from '../js/adventure_pets_core.js';

const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const {content,dataset}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
content.worldMaps=Object.fromEntries(Object.entries(content.worldMapIndex.islands).map(([id,row])=>[id,JSON.parse(fs.readFileSync(new URL('../'+row.file,import.meta.url)))]));
installDungeons(content,dataset,read('adventure/dungeons'),read('kids/cards'));

for(const [label,stamina,cost,rewarded] of [['exhausted',0,20,false],['last stamina',1,20,true],['free battle',0,0,true]]){
 test(`battle pet experience follows the stamina gate: ${label}`,()=>{
  const c=structuredClone(content),s=createAdventure(c,{starter:'dragon_green'});
  const dungeonId='dungeon:HaqiTown_Christmas_Colorful_World';
  const encounter=c.encounters.find(e=>e.zone===dungeonId&&!e.blocked?.length);
  assert.ok(encounter);encounter.staminaCost=cost;
  s.stamina=stamina;s.staminaRefillDay=localDayKey();
  enterDungeon(s,c,dungeonId);beginEncounter(s,c,encounter.id);
  const pet=s.pets[s.pendingEncounter.petIds[0]],xp=pet.xp;
  const battle=restorePveBattle(dataset,c,s.pendingEncounter);
  const reward=battle.monsterTemplates.reduce((sum,m)=>sum+m.xp,0);
  assert.ok(reward>0,'use a real dungeon with positive pet experience');
  battle.finished=true;battle.winner='near';battle.unitsById.hero.hp=123;
  const result=settleEncounter(s,c,battle);
  assert.equal(result.insufficientStamina,!rewarded);
  assert.equal(pet.xp-xp,rewarded?reward:0);
  assert.equal(s.heroHp,123,'health still settles without rewards');
 });
}

for(const [label,refillOffsetMs,rewarded] of [['same day',0,false],['next day',-2000,true]]){
 test(`battle stamina uses the settlement day: ${label}`,()=>{
  const c=structuredClone(content),s=createAdventure(c,{starter:'dragon_green'});
  const now=new Date(2025,4,15,0,0,1).getTime();
  const dungeonId='dungeon:HaqiTown_Christmas_Colorful_World';
  const encounter=c.encounters.find(e=>e.zone===dungeonId&&!e.blocked?.length);
  encounter.staminaCost=20;
  s.stamina=0;
  s.staminaRefillDay=localDayKey(now+refillOffsetMs);
  enterDungeon(s,c,dungeonId);
  beginEncounter(s,c,encounter.id,{now});
  const battle=restorePveBattle(dataset,c,s.pendingEncounter);
  battle.finished=true;
  battle.winner='near';
  const result=settleEncounter(s,c,battle,{now});
  assert.equal(s.staminaRefillDay,localDayKey(now));
  assert.equal(result.insufficientStamina,!rewarded);
  assert.equal(s.stamina,rewarded?80:0);
 });
}

test('pet banquet fills the new maximum HP after its experience levels up the pet',()=>{
 const s=createAdventure(content,{starter:'dragon_green'}),pet=s.pets[s.formation.find(Boolean)];
 s.inventory[17107]=1;s.inventory[100]=100;pet.hp=1;pet.hunger=1;
 const oldLevel=pet.level;
 applyAction(s,content,{type:'campfire-cook',recipeId:'seafood-pet-banquet'});
 assert.ok(pet.level>oldLevel,'the feast must cross an actual level threshold');
 assert.equal(pet.hp,petMaxHp(pet,content));
 assert.equal(pet.hunger,100);
 assert.equal(pet.xp,150);
});

test('Christmas battle previews and grants exactly 220 XP with level 7 Magic Star and a crown feast',()=>{
 const c=structuredClone(content),s=createAdventure(c,{starter:'dragon_green'});
 c.magicStar=read('adventure/magic-star');
 const now=Date.UTC(2026,0,1);
 s.inventory[17111]=1;
 s.inventory[100]=80;
 applyAction(s,c,{type:'campfire-cook',recipeId:'crown-feast'});
 const dungeonId='dungeon:HaqiTown_Christmas_Colorful_World';
 const encounter=c.encounters.find(e=>e.zone===dungeonId);
 enterDungeon(s,c,dungeonId);
 beginEncounter(s,c,encounter.id,{now,keepworkVip:true,expiresAt:'2026-08-01T00:00:00.000Z'});
 assert.equal(s.pendingEncounter.magicStarExperiencePercent,185);
 const battle=restorePveBattle(dataset,c,s.pendingEncounter);
 assert.deepEqual(battle.monsterTemplates.map(m=>m.xp),[100]);
 battle.finished=true;
 battle.winner='near';
 const xpBefore=s.xp;
 const preview=buildBattleResultViewModel({save:s,battle,assets:{content:c},now});
 settleEncounter(s,c,battle,{now});
 assert.equal(preview.xp,220);
 assert.equal(s.xp-xpBefore,preview.xp);
});

for(const [label,stamina,winner,tea] of [
 ['level-up victory',100,'near',true],['exhausted victory',0,'near',true],
 ['defeat',100,'far',true],['no tea',100,'near',false],
])test(`campfire victory recovery uses final levels: ${label}`,()=>{
 const c=structuredClone(content),s=createAdventure(c,{starter:'dragon_green'});
 const dungeonId='dungeon:HaqiTown_Christmas_Colorful_World';
 const encounter=c.encounters.find(e=>e.zone===dungeonId&&!e.blocked?.length);
 encounter.staminaCost=20;s.stamina=stamina;s.staminaRefillDay=localDayKey();
 s.xp=c.progression.xpThresholds[1]-1;
 const pet=s.pets[s.formation.find(Boolean)],oldPetLevel=pet.level;
 if(tea){s.gatherPantry={herb:3};applyAction(s,c,{type:'campfire-cook',recipeId:'herbal-dew-tea'});s.campfireBuff.remainingBattles=1;}
 enterDungeon(s,c,dungeonId);beginEncounter(s,c,encounter.id);
 const battle=restorePveBattle(dataset,c,JSON.parse(JSON.stringify(s.pendingEncounter)));
 battle.finished=true;battle.winner=winner;battle.unitsById.hero.hp=123;pet.hp=1;
 const result=settleEncounter(s,c,battle);
 if(tea&&winner==='near'){
  assert.equal(s.heroHp,specMaxHp(playerSpec(s,c)),'tea heals the final hero maximum');
  assert.equal(pet.hp,petMaxHp(pet,c),'tea heals the final pet maximum');
  assert.equal(s.campfireBuff,undefined,'the final charge is consumed once');
 }else{
  assert.ok(s.heroHp<specMaxHp(playerSpec(s,c)),'recovery only belongs to a tea victory');
  if(tea)assert.equal(s.campfireBuff.remainingBattles,1,'defeat does not consume a victory charge');
 }
 if(winner==='near'&&stamina>0){assert.ok(s.level>1);assert.ok(pet.level>oldPetLevel);}
 else{assert.equal(s.level,1);assert.equal(pet.level,oldPetLevel);}
 assert.equal(result.insufficientStamina,winner==='near'&&stamina===0);
});
