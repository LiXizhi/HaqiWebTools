import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installIslandEncounters} from '../js/adventure_island_encounters_core.js';
import {installFishing} from '../js/adventure_fishing_core.js';
import {applyHanziForge} from '../js/hanzi_forge_core.js';
import * as A from '../js/adventure_core.js';
import * as Pets from '../js/adventure_pets_core.js';
import {restorePveBattle} from '../js/combat_pve_core.js';
import {dungeonLanguageBaseHp} from '../js/adventure_dungeon_language_core.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f,import.meta.url)));
const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
installIslandEncounters(content,dataset,read('adventure/island-encounters.json'),read('kids/cards.json'));
installFishing(content,read('adventure/fishing.json'));
function createCheckpointSave({soup=false,guardian=false,seal=null,duplicateLife=false,heroHp}={}){
 const save=A.createAdventure(content,{school:'fire',seed:17});
 save.xp=content.progression.xpThresholds[19];A.syncProgression(save,content);save.zone='fire';save.deck=A.recommendedDeck(save,content);
 if(soup){save.inventory[17107]=1;save.gatherPantry={herb:2};A.applyAction(save,content,{type:'campfire-cook',recipeId:'warm-fish-soup'});}
 if(guardian)for(const [slot,school]of [[1,'ice'],[2,'life']]){const species=Object.values(content.pets).find(p=>p.school===school&&!p.legacy&&((duplicateLife&&school==='life')||!Object.values(save.pets).some(owned=>owned.speciesId===p.id)));assert.ok(species,`${school} fixture`);const pet=Pets.addPet(save,content,species.id,0,{traits:{}});save.formation[slot]=save.petInstanceVersion===1?pet.id:pet.speciesId;}
 if(seal){save.zone='hanzi';assert.equal(applyHanziForge(save,content,{parts:seal.parts}).ok,true);A.applyAction(save,content,{type:'equip-hanzi-seal',sealId:seal.id});save.zone='fire';}
 if(heroHp!==undefined)save.heroHp=heroHp;
 A.beginEncounter(save,content,content.encounters.find(e=>e.zone==='fire'&&!e.blocked?.length).id);
 return save;
}
const checkpoint=options=>createCheckpointSave(options).pendingEncounter;
const hpState=b=>b.sides.near.map(u=>({id:u.id,hp:u.hp,max:u.maxHp,base:u.languageBaseMaxHp}));
function restored(cp){const battle=restorePveBattle(dataset,content,cp);assert.deepEqual(hpState(battle),hpState(restorePveBattle(dataset,content,JSON.parse(JSON.stringify(cp)))));return battle;}
for(const legacy of [true,false])for(const guardian of [false,true])for(const tower of [false,true])test(`party HP exact soup/guardian=${guardian}/tower=${tower}, ${legacy?'legacy missing':'new version 1'}`,()=>{
 const cp=checkpoint({soup:true,guardian});assert.equal(cp.webHpBuffRulesVersion,1);
 if(legacy)delete cp.webHpBuffRulesVersion;
 // Tower snapshot isolates composition; obtaining a tower blessing in a field encounter is not asserted.
 if(tower)cp.towerBlessings={version:1,picks:{'vital-spring':1}};
 const battle=restored(cp),hero=battle.sides.near[0];assert.equal(hero.languageBaseMaxHp,836);
 const expected=legacy?(tower?(guardian?1507:1204):(guardian?1311:1047)):(tower?(guardian?1123:1039):(guardian?976:903));
 assert.equal(hero.maxHp,expected);assert.equal(hero.hp,expected);assert.equal(dungeonLanguageBaseHp(hero),836);
 for(const unit of battle.sides.near)assert.equal(unit.hp,unit.maxHp);
});
for(const legacy of [true,false])for(const seal of [{id:'xiu',parts:['ren','mu'],old:1047,new:903},{id:'lin',parts:['mu','mu'],old:968,new:878},{id:'sen',parts:['mu','mu','mu'],old:1047,new:903}])test(`forged ${seal.id} HP preserves ${legacy?'legacy missing':'new version 1'} replay`,()=>{
 const cp=checkpoint({seal});if(legacy)delete cp.webHpBuffRulesVersion;
 const hero=restored(cp).sides.near[0];assert.equal(hero.maxHp,legacy?seal.old:seal.new);assert.equal(dungeonLanguageBaseHp(hero),836);
});
test('combined Web HP buffs preserve dead and wounded pets across JSON restoration',()=>{
 const cp=checkpoint({soup:true,guardian:true,seal:{id:'xiu',parts:['ren','mu']}});
 cp.party[1].hp=0;cp.party[2].hp=1;
 const battle=restored(cp);assert.equal(battle.sides.near[1].hp,0);assert.equal(dungeonLanguageBaseHp(battle.sides.near[1]),0);
 const wounded=battle.sides.near[2];assert.equal(dungeonLanguageBaseHp(wounded),1);
 assert.equal(battle.sides.near[0].maxHp,1055);
});
for(const legacy of [true,false])test(`duplicate-pet level increase keeps its existing wound under ${legacy?'legacy':'new'} HP buffs`,()=>{
 const cp=checkpoint({soup:true,guardian:true,duplicateLife:true});
 assert.equal(cp.party[2].speciesId,'dragon_green');assert.equal(cp.party[2].level,2);assert.equal(cp.party[2].hp,460);
 if(legacy)delete cp.webHpBuffRulesVersion;
 const pet=restored(cp).sides.near[2];assert.equal(pet.languageBaseMaxHp,488);
 assert.equal(pet.maxHp,legacy?765:571);assert.equal(pet.hp,legacy?721:538);
 if(!legacy)assert.equal(dungeonLanguageBaseHp(pet),460);
});

test('temporary HP buffs do not heal a wounded hero who retreats and re-enters',()=>{
 let save=createCheckpointSave({soup:true,heroHp:420});
 const encounterId=save.pendingEncounter.encounterId;
 for(let cycle=0;cycle<5;cycle++){
  const battle=restored(save.pendingEncounter);
  A.settleParty(save,content,battle,{retreat:true});
  A.applyAction(save,content,{type:'retreat'});
  assert.equal(save.heroHp,420,`cycle ${cycle+1}`);
  save=A.parseSave(JSON.stringify(save),content);
  A.beginEncounter(save,content,encounterId);
 }
});
