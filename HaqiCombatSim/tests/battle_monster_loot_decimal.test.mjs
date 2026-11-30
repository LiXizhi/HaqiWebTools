import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseLootTable,rollMonsterDrops} from '../js/monster_loot_core.js';
import {createRng,hashSeed} from '../js/rng_core.js';
const raw=JSON.parse(fs.readFileSync(new URL('../data/adventure/dungeons.json',import.meta.url)));
const simple={items:Object.fromEntries([26001,26002,17172,17213].map(id=>[id,{name:String(id),stats:{41:1}}]))};
test('decimal loot percentages retain the actual exported precision',()=>{
 const mob=raw.monsters['config/Aries/Mob/CrazyTowerMobs/MobTemplate_GhostOctopus_BossTowerLvl25to35.xml'];
 const parsed=parseLootTable(mob.attributes.loot1);
 assert.equal(parsed.filter(r=>r.chance===0.3).length,16);
 assert.equal(parseLootTable(mob.attributes.loot1,{legacy:true}).filter(r=>r.chance===0.3).length,0);
 assert.deepEqual(parseLootTable('{[26001,1]=0.3,[26002,2]=1.5}').map(r=>r.chance),[0.3,1.5]);
 assert.deepEqual(parseLootTable('{[26001,1]=0.3,[26002,2]=1.5}',{legacy:true}).map(r=>r.chance),[1]);
});
test('version 1 preserves original filtering, RNG consumption and fixed-seed rewards',()=>{
 const monsters=[{level:17,hp:10000,attributes:{loot1:'{[26001,1]=0.3,[26002,2]=1.5,[17172,1]=35}'}}];
 const expected=[[[17172,1],[17213,20]],[[17172,1]],[[17172,1],[17213,20]],[[17213,20]],[[17213,20]],[[17213,20]],[[17213,20]],[[17172,1]]];
 for(let seed=1;seed<=8;seed++)assert.deepEqual(rollMonsterDrops({seed,zone:'dark'},simple,{id:seed+':1',monsterLootVersion:1},monsters).map(r=>[r.itemId,r.count]),expected[seed-1]);
});
test('version 2 decimal thresholds use a full RNG draw and integer thresholds preserve every outcome',()=>{
 const counts={0.3:0,1.5:0};
 for(let seed=1;seed<=20000;seed++){
  const save={seed,zone:'dark'},pending={id:seed+':1',monsterLootVersion:2};
  const sample=createRng(hashSeed(`${seed}:monster-loot:${pending.id}`)).float()*100;
  for(const chance of [0.3,1.5,7,35,100]){
   const monsters=[{level:12,hp:1,attributes:{loot1:`{[26001,1]=${chance}}`}}];
   const actual=rollMonsterDrops(save,simple,pending,monsters).some(r=>r.itemId===26001);
   assert.equal(actual,sample<chance);
   if(chance in counts)counts[chance]+=Number(actual);
   else assert.deepEqual(rollMonsterDrops(save,simple,{...pending,monsterLootVersion:1},monsters),rollMonsterDrops(save,simple,pending,monsters));
  }
 }
 assert.ok(counts[0.3]>30&&counts[0.3]<100,JSON.stringify(counts));
 assert.ok(counts[1.5]>230&&counts[1.5]<370,JSON.stringify(counts));
});
