import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {createAdventure,applyAction,parseSave,syncProgression} from '../js/adventure_core.js';
import {shopOffer} from '../js/adventure_shop_catalog_core.js';
import {syncEquipmentInstances} from '../js/adventure_equipment_instances_core.js';
const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p+'.json',import.meta.url)));
const {content:c}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
const fresh=()=>{const s=createAdventure(c,{school:'ice',seed:812});s.xp=c.progression.xpThresholds[59];syncProgression(s,c);s.inventory[100]=1000000;return s;};
test('automatic gear with missing source level or explicit obsolete suffix cannot charge a player',()=>{
 for(const id of [2213,1266,2184,1812]){
  const product=c.shop.find(p=>p.itemId===id),s=fresh(),before=structuredClone(s);
  assert.ok(product,`historical catalog identity ${id}`);assert.ok(c.items[id]);
  assert.equal(shopOffer(s,product,c,{isVip:true}).canBuy,false,String(id));
  assert.throws(()=>applyAction(s,c,{type:'buy',productId:product.id},{keepworkVip:true}),/购买配置|作废/);
  assert.deepEqual(s,before);
 }
});
test('explicit catalog offers and genuine level-bound equipment remain purchasable',()=>{
 const s=fresh(),normal=c.shop.find(p=>p.itemId===1488),before=s.inventory[100];
 assert.equal(normal.level,10);assert.equal(shopOffer(s,normal,c).price,180);
 applyAction(s,c,{type:'buy',productId:normal.id});assert.equal(s.inventory[100],before-180);
 const explicit={...c.shop.find(p=>p.itemId===1266),id:'manual:1266'};delete explicit.purchaseUnavailable;
 const configured={...c,shop:[...c.shop,explicit]};
 assert.equal(shopOffer(s,explicit,configured,{isVip:true}).canBuy,true);
 applyAction(s,configured,{type:'buy',productId:explicit.id},{keepworkVip:true});assert.equal(s.inventory[1266],1);
});
test('historical low-price purchases and existing equipment GUIDs survive JSON save migration',()=>{
 const s=fresh();s.inventory[2213]=1;s.inventory[100]-=45;s.transactions.push({id:1,productId:'gear:2213',cost:45});
 syncEquipmentInstances(s,c);const instances=structuredClone(s.equipmentInstances);
 const restored=parseSave(JSON.stringify(s),c);
 assert.equal(restored.inventory[2213],1);assert.equal(restored.inventory[100],s.inventory[100]);
 assert.deepEqual(restored.transactions,s.transactions);assert.deepEqual(restored.equipmentInstances,instances);
});

test('all generated unavailable offers retain their data and disappear from actual UI filter',async t=>{
 const vm=await import('node:vm');
 const source=fs.readFileSync(new URL('../js/views/adventure/view_adventure_shop.js',import.meta.url),'utf8');
 const start=source.indexOf('const rows=c.shop.filter('),end=source.indexOf('\n            .sort(',start);
 const rows=vm.runInNewContext(source.slice(start,end).replace('const rows=',''),{c,matches:()=>true,category:{id:'all',subcategories:[{}]},sub:0,q:'',ownership:{value:''},level:{value:''},school:{value:''}});
 const hidden=c.shop.filter(p=>p.purchaseUnavailable),missing=hidden.filter(p=>p.purchaseUnavailable==='missing-equipment-level'),obsolete=hidden.filter(p=>p.purchaseUnavailable==='obsolete-equipment');
 assert.ok(missing.length>300);assert.ok(obsolete.some(p=>p.itemId===1812));
 for(const p of hidden){assert.ok(c.items[p.itemId]);assert.ok(!rows.some(row=>row.id===p.id));assert.equal(shopOffer(fresh(),p,c,{isVip:true}).canBuy,false);}
 assert.ok(rows.some(p=>p.itemId===1488));
 const validBags=rows.filter(p=>p.kind==='gear'&&p.slot===24);assert.ok(validBags.length>0);
 t.diagnostic(`Unavailable ${hidden.length}: missing source level ${missing.length}, obsolete ${obsolete.length}; visible valid bags ${validBags.length}`);
});
