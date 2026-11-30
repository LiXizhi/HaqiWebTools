import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {createAdventure} from '../js/adventure_core.js';
import {createPetInstance} from '../js/adventure_pet_interactions_core.js';
import {packPetFilesSync,openPetFiles,hydratePetFile} from '../js/pets/adventure_pet_files.js';
import {rewardSnapshot,rewardChanges,firstCompanionReward} from '../js/adventure_reward_feedback_core.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n+'.json',import.meta.url)));
const {content}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
async function restored(){
 const save=createAdventure(content),files=new Map();let serial=0;
 save.petInstanceVersion=1;save.petOwnerId='hero';
 const make=(id,speciesId)=>createPetInstance(content,{id,speciesId,ownerId:'hero',xp:0});
 save.pets={starter:make('starter','dragon_green'),companion:make('companion','legacy_gululu')};
 save.formation=['starter',null,null,null];
 const io={read:path=>files.get(path),write:(path,value)=>files.set(path,value)};
 const packed=packPetFilesSync(save,'role',content,()=>String(++serial),io);
 return {save:await openPetFiles(packed,'role',content,io),files,make};
}
test('hydrating an already owned companion never announces a new reward',async()=>{
 const {save,files}=await restored();assert.equal(save.pets.companion,undefined);
 const before=rewardSnapshot(save);
 hydratePetFile(save,'companion','role',path=>files.get(path),content);
 assert.deepEqual(rewardChanges(before,save,content).items,[]);
});
test('an unloaded earlier companion prevents replaying the first-companion ceremony',async()=>{
 const {save,make}=await restored(),before=rewardSnapshot(save);
 const species=Object.keys(content.pets).find(id=>!id.startsWith('dragon_')&&id!=='legacy_gululu');
 assert.ok(species);save.pets.newcomer=make('newcomer',species);
 const event=rewardChanges(before,save,content);
 assert.equal(event.items.find(row=>row.kind==='pet')?.id,'newcomer');
 assert.equal(firstCompanionReward(before,save,event),null);
});
