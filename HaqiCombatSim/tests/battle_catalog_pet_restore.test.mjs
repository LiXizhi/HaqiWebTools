import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installIslandEncounters} from '../js/adventure_island_encounters_core.js';
import {installModelPets,monsterCaptureSpecies,stampBattleMonsters} from '../js/adventure_monster_pets_core.js';
import {createAdventure,playerSpec} from '../js/adventure_core.js';
import {addPet,petParams} from '../js/adventure_pets_core.js';
import {createPveBattle,playPveRound} from '../js/combat_pve_core.js';
import {createPetInstance} from '../js/adventure_pet_interactions_core.js';
import {packPetFilesSync,openPetFiles} from '../js/pets/adventure_pet_files.js';
import {installCatalogQuests,catalogGoalRows,catalogQuestStatus} from '../js/adventure_catalog_quests_core.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n+'.json',import.meta.url)));
const {content,dataset}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
installIslandEncounters(content,dataset,read('adventure/island-encounters'),read('kids/cards'));
content.monsterArt=read('adventure/monster-art');
installModelPets(content,content.monsterArt,dataset.cards);
installCatalogQuests(content,read('adventure/quest-runtime'));
for(const [questId,name,expectedSpecies] of [[63047,'火鸟战士'],[63048,'炫冰穿天兽','yogurt_armadillo_fish'],[63049,'小米粒','longan_marten_shrimp'],[63050,'雪狼首领'],[63051,'沙漠巨蜥','molten_chestnut_raptor'],[63052,'火岩甲虫统帅']])test(`${name} capture goal survives unloaded pet files`,async()=>{
 const save=createAdventure(content),files=new Map();let serial=0;
 save.petInstanceVersion=1;save.petOwnerId='hero';
 const monster=Object.values(content.monsters).find(m=>m.name===name);assert.ok(monster);
 const species=monsterCaptureSpecies(monster,content.monsterArt)?.id;assert.ok(content.pets[species]);
 if(expectedSpecies)assert.equal(species,expectedSpecies);
 const make=(id,speciesId)=>createPetInstance(content,{id,speciesId,ownerId:'hero',xp:0});
 save.pets={starter:make('starter','dragon_green'),captured:make('captured',species)};
 save.formation=['starter',null,null,null];save.quests[questId]={accepted:true,claimed:false,progress:{}};
 const quest=content.catalogQuests.byId[questId];
 assert.equal(catalogGoalRows(save,content,quest)[0].value,1);
 const status=catalogQuestStatus(save,content,quest);
 const io={read:path=>files.get(path),write:(path,value)=>files.set(path,value)};
 const restored=await openPetFiles(packPetFilesSync(save,'role',content,()=>String(++serial),io),'role',content,io);
 assert.equal(restored.pets.captured,undefined);
 assert.equal(catalogGoalRows(restored,content,quest)[0].value,1);
 assert.equal(catalogQuestStatus(restored,content,quest),status);
 delete restored.petFileRefs.captured;
 assert.equal(catalogGoalRows(restored,content,quest)[0].value,0);
});

for(const [questId,name,source,expected] of [
 [63048,'炫冰穿天兽','FireLand/MobTemplate_IcePangolin.xml','yogurt_armadillo_fish'],
 [63049,'小米粒','IceLand/MobTemplate_IceShrimpWarrior.xml','longan_marten_shrimp'],
 [63051,'沙漠巨蜥','StormLand/MobTemplate_LizardMonk.xml','molten_chestnut_raptor'],
])test(`${name} real capture identity completes its original quest target`,()=>{
 const monster=Object.values(content.monsters).find(m=>m.name===name&&m.source?.toLowerCase().endsWith(source.toLowerCase()));
 assert.ok(monster);
 assert.ok(content.encounters.some(e=>!e.legacyOnly&&!e.blocked?.length&&(e.monsterIds||[e.monsterId]).includes(monster.id)));
 const save=createAdventure(content,{seed:9}),quest=content.catalogQuests.byId[questId];
 save.quests[questId]={accepted:true,claimed:false,progress:{}};
 assert.equal(catalogGoalRows(save,content,quest)[0].value,0);
 const battle=createPveBattle({dataset,player:playerSpec(save,content),monsters:stampBattleMonsters([monster],content,dataset),seed:3,
  captureStock:1,heroLevel:50,adventureParams:{...petParams(content),captureBase:1,captureWounded:0}});
 playPveRound(battle,{capture:true,targetId:'mob0'});
 assert.deepEqual(battle.captured,[expected]);
 addPet(save,content,battle.captured[0],0,{captured:true});
 assert.equal(catalogGoalRows(save,content,quest)[0].value,1);
});
