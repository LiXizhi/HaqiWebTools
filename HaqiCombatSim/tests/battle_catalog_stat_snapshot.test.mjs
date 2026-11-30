import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {catalogQuestStatus,catalogGoalRows} from '../js/adventure_catalog_quests_core.js';
import {syncEquipmentInstances} from '../js/adventure_equipment_instances_core.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f,import.meta.url)));
function setup(){
 const {content}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 const save=A.createAdventure(content,{school:'fire'});save.level=60;save.inventory[1907]=1;syncEquipmentInstances(save,content);
 A.applyAction(save,content,{type:'equip',itemId:1907});return {save,content};
}
test('actual advanced crystal trousers contribute attack and maximum resistance to stat quest goals',()=>{
 const {save,content}=setup(),snapshot=A.catalogStatSnapshot(save,content);
 assert.equal(snapshot[79033],10);assert.equal(snapshot[79034],2);assert.equal(snapshot[79032],9);
 for(const [id,count] of [[79033,10],[79034,2]]){
  const quest={id,groups:[{kind:'custom',condition:0,items:[{id,count,name:String(id)}]}]};
  save.quests[id]={accepted:true,claimed:false,progress:{}};
  assert.equal(catalogQuestStatus(save,content,quest,{[id]:0}),'进行中');
  assert.equal(catalogQuestStatus(save,content,quest,snapshot),'可交付');
  assert.equal(catalogGoalRows(save,content,quest,snapshot)[0].value,count);
 }
});
test('authored stat quests use all-school plus own attack and the strongest school resistance',()=>{
 const {save,content}=setup();
 // Boundary fixture changes equipment only; original quest thresholds remain 100 and 45.
 content.items[1907].stats[111]=95;content.items[1907].stats[112]=5;
 content.items[1907].stats[119]=40;content.items[1907].stats[121]=5;
 const snapshot=A.catalogStatSnapshot(save,content);
 assert.equal(snapshot[79033],100);assert.equal(snapshot[79034],45);
 const quests=read('adventure/quest-runtime.json').quests.filter(q=>[62760,62761].includes(q.id));
 for(const q of quests){
  const progress=Object.fromEntries(q.groups.filter(g=>g.kind==='talk').flatMap(g=>g.items.map(r=>['talk:'+r.id,r.count])));
  save.quests[q.id]={accepted:true,claimed:false,progress};
  assert.equal(catalogQuestStatus(save,content,q,{79033:0,79034:0}),'进行中');
  assert.equal(catalogQuestStatus(save,content,q,snapshot),'可交付');
 }
});
