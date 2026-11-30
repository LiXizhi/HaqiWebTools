import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {createAdventure,applyAction,parseSave} from '../js/adventure_core.js';
import {rewardSnapshot,rewardChanges} from '../js/adventure_reward_feedback_core.js';
import {FOOD_ID} from '../js/adventure_pets_core.js';
const read=n=>JSON.parse(fs.readFileSync(new URL('../data/'+n+'.json',import.meta.url)));
const {content}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));

test('real purchased food remains visible as a reward after automatic stocking and reload',()=>{
 const save=createAdventure(content);save.inventory[100]=1000;save.petFoodSlots=[null,null];
 const before=rewardSnapshot(save),item=content.shop.find(row=>row.itemId===FOOD_ID);
 applyAction(save,content,{type:'buy',productId:item.id,count:3});
 assert.equal(save.petFoodSlots[0].count,3);
 const reloaded=parseSave(JSON.parse(JSON.stringify(save)),content);
 for(const actual of [save,reloaded])assert.equal(rewardChanges(before,actual,content).items.find(row=>row.id===FOOD_ID)?.count,3);
});

test('moving existing food between inventory and trays never announces a reward',()=>{
 const save=createAdventure(content);save.inventory[17172]=5;save.petFoodSlots=[null,null];
 for(const action of [{type:'pet-food-put',slot:0,itemId:17172,count:3},{type:'pet-food-take',slot:0}]){
  const before=rewardSnapshot(save);applyAction(save,content,action);
  assert.deepEqual(rewardChanges(before,save,content).items,[]);
 }
});

test('alchemy reports only newly produced food across existing inventory and matching trays',()=>{
 const save=createAdventure(content);save.inventory[17110]=1;save.inventory[17213]=1;
 save.inventory[FOOD_ID]=5;save.petFoodSlots=[{itemId:FOOD_ID,count:2},{itemId:FOOD_ID,count:4}];
 const before=rewardSnapshot(save),snapshot=structuredClone(before);
 applyAction(save,content,{type:'campfire-cook',recipeId:'crystal-blessing-brew',now:0});
 const actual=rewardChanges(before,save,content).items;
 assert.equal(actual.find(row=>row.id===FOOD_ID)?.count,3);
 assert.equal(actual.find(row=>row.id===17487)?.count,1);
 assert.equal(actual.some(row=>row.id===17110||row.id===17213),false);
 assert.deepEqual(before,snapshot);
 assert.equal(save.inventory[FOOD_ID],8);
 assert.deepEqual(save.petFoodSlots,[{itemId:FOOD_ID,count:2},{itemId:FOOD_ID,count:4}]);
});
