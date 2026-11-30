import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {dungeonFirstReward,grantDungeonFirstReward} from '../js/dungeon_first_rewards_core.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f,import.meta.url)));
const {content}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
const reward=(id,school='fire')=>dungeonFirstReward(content,'journey:'+id,school);
test('first-clear equipment descriptions use actual exported defensive and power-pip stats',()=>{
 const crown=reward('frozen-letter');assert.equal(crown.itemId,1345);assert.match(crown.purpose,/全系防御 \+2%/);assert.doesNotMatch(crown.purpose,/暴击/);
 for(const [id,hp,attack,pip] of [['tide:elite-1',1500,7,7],['float:elite-1',2000,10,9]]){
  const r=reward(id);for(const text of [`生命值 +${hp}`,`全系攻击 +${attack}%`,'全系防御 +2%',`超级魔力率 +${pip}%`])assert.ok(r.purpose.includes(text),text);
 }
 const armor=reward('float:elite-2');assert.equal(armor.itemId,2414);
 for(const text of ['生命值 +2000','超级魔力率 +4%','全系防御 +4%','固定防御 +3','治疗加成 +5%','全系韧性 +3%'])assert.ok(armor.purpose.includes(text),text);
 assert.doesNotMatch(armor.purpose,/攻击|暴击|固定防御 \+3%/);
 assert.doesNotMatch(reward('storm-compass').purpose,/暴击/);
});
test('each school previews and receives its exact first-clear shield once',()=>{
 for(const [school,id,hp,attack] of [['fire',2212,1080,21],['ice',2213,1200,17],['storm',2214,1020,22],['death',2216,1320,19],['life',2215,1380,17]]){
  const r=reward('tide:elite-2',school);assert.equal(r.itemId,id);
  for(const text of [`生命值 +${hp}`,`全系攻击 +${attack}%`,'超级魔力率 +10%','固定攻击 +4','固定防御 +3','装备附加牌 2 张'])assert.ok(r.purpose.includes(text),school+': '+text);
  assert.doesNotMatch(r.purpose,/全系防御/);
  const dungeon='journey:tide:elite-2',s={school,inventory:{},dungeonChallengeRecords:{[dungeon]:{}}};
  assert.deepEqual(grantDungeonFirstReward(s,content,dungeon,{complete:true,rewarded:true}),{itemId:id,count:1});
  assert.equal(grantDungeonFirstReward(s,content,dungeon,{complete:true,rewarded:true}),null);assert.equal(s.inventory[id],1);
 }
});
test('reward preview follows content attributes and card capacity without mutating content',()=>{
 const c=structuredClone(content),item=c.items[1345];item.stats[119]=8;
 assert.match(dungeonFirstReward(c,'journey:frozen-letter','fire').purpose,/全系防御 \+8%/);
 const bag=reward('first-watch');assert.match(bag.purpose,/卡包容量 \+18张/);assert.match(bag.purpose,/同卡上限 \+3张/);
 assert.equal(content.items[1345].stats[119],2);
});
