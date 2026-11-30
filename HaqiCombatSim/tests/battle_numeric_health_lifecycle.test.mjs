import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import * as A from '../js/adventure_core.js';
import * as P from '../js/adventure_pets_core.js';
import * as B from '../js/combat_pve_core.js';
import {initializePetWorld} from '../js/adventure_pet_world_core.js';
import {durableSave,runtimeValues,restoreRuntime} from '../js/adventure_storage_core.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f,import.meta.url)));
const {content:c,dataset:d}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
const reload=s=>A.parseSave(restoreRuntime(JSON.parse(JSON.stringify(durableSave(s))),c,JSON.parse(JSON.stringify(runtimeValues(s)))),c);
// Boundary fixtures inject wounds/outcomes; these are not naturally played victories.
for(const instances of [false,true])for(const outcome of ['far','draw','retreat'])for(const hp of [0,1])test(`${instances?'instance':'legacy'} ${outcome}: dead/wounded pet HP ${hp} survives local save and next battle`,()=>{
 const s=A.createAdventure(c,{seed:812});
 if(instances)initializePetWorld(s,c);
 const pet=P.addPet(s,c,'dragon_purple',0,{traits:{}});s.formation[1]=s.petInstanceVersion===1?pet.id:pet.speciesId;
 A.beginEncounter(s,c,'trial:1');const b=B.restorePveBattle(d,c,s.pendingEncounter);
 b.unitsById.hero.hp=0;b.unitsById[pet.id].hp=hp;b.winner=outcome==='retreat'?null:outcome;
 A.settleParty(s,c,b,{retreat:outcome==='retreat'});
 A.applyAction(s,c,{type:'retreat'});
 const restored=reload(s);assert.equal(restored.pets[s.petInstanceVersion===1?pet.id:pet.speciesId].hp,hp);
 assert.ok(restored.heroHp>0&&restored.heroHp<=P.specMaxHp(A.playerSpec(restored,c)));
 assert.equal(restored.heroHp,s.heroHp);
 A.beginEncounter(restored,c,'trial:1');const next=B.restorePveBattle(d,c,restored.pendingEncounter);
 assert.equal(next.unitsById[pet.id].hp,hp);
 assert.equal(next.unitsById.hero.hp,restored.heroHp);
});
for(const hp of [0,1])test(`feeding level-up preserves pet HP ${hp} through reload`,()=>{
 const s=A.createAdventure(c,{seed:812}),[petId,pet]=Object.entries(s.pets)[0];
 const food=Object.keys(c.petFoods).map(Number).find(id=>P.foodInfo(c,id)?.xp>0);
 assert.ok(food);const oldMax=P.petMaxHp(pet,c);pet.hp=hp;pet.hunger=0;
 pet.xp=P.petParams(c).petXpStep-1;pet.level=1;s.petFoodSlots=[{itemId:food,count:1},null];
 P.petAction(s,c,{type:'pet-food-feed',petId,slot:0});
 assert.ok(pet.level>1);assert.ok(P.petMaxHp(pet,c)>oldMax);assert.equal(pet.hp,hp);
 const restored=reload(s);assert.equal(restored.pets[s.petInstanceVersion===1?pet.id:pet.speciesId].hp,hp);
 assert.equal(P.petMaxHp(restored.pets[s.petInstanceVersion===1?pet.id:pet.speciesId],c),P.petMaxHp(pet,c));
});

