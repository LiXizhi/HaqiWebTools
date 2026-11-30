import {equipmentBaseAttributes} from './equipment_attributes_core.js';
import {equipmentRequirements} from './adventure_item_rules_core.js';

// New Web journey rewards. Item identities and stats remain the exported Kids data;
// these guaranteed drops are not represented as original Lua loot tables.
const schools=['fire','ice','storm','death','life'];
const rewards={
 'journey:first-watch':{itemId:24002},
 'journey:lost-spark':{items:[1430,1431,1432,1433,1434]},
 'journey:ember-night':{items:[1829,1825,1842,1854,1850]},
 'journey:hanzi:stele-trial':{items:[1272,1273,1274,1276,1275]},
 'journey:vault-lamp':{itemId:1453},
 'journey:dream-feather':{items:[1445,1446,1447,1449,1448]},
 'journey:gold-bell':{itemId:24012},
 'journey:frozen-letter':{itemId:1345},
 'journey:storm-compass':{items:[1534,1535,1536,1537,1538]},
 'journey:sand-echo':{itemId:1532},
 'journey:oasis-key':{itemId:24015},
 'journey:night-promise':{itemId:1788},
 'journey:marsh-beacon':{itemId:24021},
 'journey:tide:elite-1':{itemId:1906},
 'journey:tide:elite-2':{items:[2212,2213,2214,2216,2215]},
 'journey:float:elite-1':{itemId:1907},
 'journey:float:elite-2':{itemId:2414},
 'journey:sail:elite-1':{itemId:2223},
 'journey:sail:elite-2':{items:[2304,2305,2306,2308,2307]}
};
function rewardPurpose(item,content){
 const attributes=equipmentBaseAttributes(item).filter(row=>row.value!==0).map(row=>row.label+' '+(row.value>0?'+':'')+row.value+row.unit);
 const cards=[139,140,141].filter(id=>content.cardItems?.[item.stats?.[id]]).length;
 if(cards)attributes.push('装备附加牌 '+cards+' 张');
 return equipmentRequirements(item).level+' 级装备'+(attributes.length?'：'+attributes.join('、'):'')+'。在背包中比较后穿戴。';
}
export function dungeonFirstReward(content,id,school){
 const row=rewards[id];if(!row)return null;
 const itemId=row.itemId??row.items[schools.indexOf(school)],item=content.items[itemId];
 if(!item)return null;
 return {itemId,item,purpose:rewardPurpose(item,content),level:equipmentRequirements(item).level};
}
export function dungeonFirstRewardSources(content,itemId,school){
 return Object.keys(rewards).flatMap(id=>{
  const reward=dungeonFirstReward(content,id,school),dungeon=content.dungeons?.find(d=>d.id===id);
  return reward?.itemId===itemId&&dungeon?[dungeon.name+' · 完整通关奖励']:[];
 });
}
export function grantDungeonFirstReward(save,content,id,{complete=false,rewarded=false}={}){
 const record=save.dungeonChallengeRecords?.[id],reward=dungeonFirstReward(content,id,save.school);
 if(save.coopRun||!complete||!rewarded||!record||record.firstRewarded||!reward)return null;
 save.inventory[reward.itemId]=(save.inventory[reward.itemId]||0)+1;
 record.firstRewarded=true;
 return {itemId:reward.itemId,count:1};
}
