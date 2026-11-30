import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {defaultParams,resolveParams} from '../js/combat_params_core.js';
import {createArena,startCombat} from '../js/combat_arena_core.js';
import {expectedBaseDamage,useCard} from '../js/combat_cards_core.js';
import {expectedBaseHeal,previewBaseAbsorb,previewBaseDamage,previewBaseHeal} from '../js/combat_card_targeting_core.js';
import {schoolCardCatalog} from '../js/combat_presets_core.js';
import {applyDamage} from '../js/combat_damage_pipeline_core.js';
import {describeCard} from '../js/card_description_core.js';
const dataset=await loadDataset('data/kids',p=>JSON.parse(fs.readFileSync(p)));
const absorbKey='Life_Absorb_Level3',mirrorKey='Ice_ReflectionShield';
test('Wild Bolt previews the mean of its ten equally likely hit counts in every quality',()=>{
 const catalog=schoolCardCatalog(dataset,'storm');
 for(const [suffix,perHit] of [['',180],['_Blue',280],['_Green',220],['_Purple',360]]){
  const key='Storm_SingleAttack_WildBolt_Level2'+suffix,card=dataset.cards[key];
  assert.equal(expectedBaseDamage(card),perHit);
  assert.deepEqual(previewBaseDamage(card),{amount:5.5*perHit,perPip:false});
  assert.equal(catalog.find(row=>row.key===key)?.dmg,5.5*perHit);
 }
});
test('shield preview separates healing and shows the X-pip value per pip',()=>{
 const resolved=resolveParams(dataset,defaultParams('kids'));
 for(const [key,heal,amount,perPip] of [
  [absorbKey,0,600,false],
  [absorbKey+'_Blue',0,660,false],
  [absorbKey+'_Green',0,630,false],
  [absorbKey+'_Purple',0,690,false],
  ['Life_AreaHealWithAbsorb_Level7',650,400,false],
  ['Ice_AreaAbsorb_LevelX',0,550,true],
  ['Ice_AreaAbsorb_LevelX_Blue',0,650,true],
  ['Ice_AreaAbsorb_LevelX_Green',0,600,true],
  ['Ice_AreaAbsorb_LevelX_Purple',0,700,true],
 ]){
  const card=resolved.cards[key];
  assert.deepEqual(previewBaseHeal(card),{amount:heal,perPip:false},key);
  assert.deepEqual(previewBaseAbsorb(card),{amount,perPip},key);
  assert.equal(expectedBaseHeal(card),heal+amount*(perPip?14:1),key);
  const arena=createArena({
   resolved,near:[{school:card.spellSchool,level:50,deck:[],stats:{hpFlat:10000}}],
   far:[{school:'fire',level:50,deck:[]}],seed:51,firstSide:'near'
  });
  startCombat(arena);
  arena.rng.probability=chance=>chance>=0.4;
  const caster=arena.sides.near[0];
  caster.hp=caster.maxHp-5000;
  caster.pips={normal:7,power:0};
  assert.equal(useCard(arena,caster,card,caster).ok,true,key);
  assert.equal(caster.hp,caster.maxHp-5000+heal,key);
  assert.equal(caster.totals.healDone,heal,key);
  assert.equal(caster.wards.find(ward=>ward.absorb)?.pts,amount*(perPip?7:1),key);
 }
});
test('Teen advanced shield preview uses its base absorb value',async()=>{
 const teen=await loadDataset('data/teen',p=>JSON.parse(fs.readFileSync(p)));
 const card=teen.cards.Ice_Absorb_LevelX;
 assert.deepEqual(previewBaseAbsorb(card),{amount:1200,perPip:false});
 assert.deepEqual(previewBaseHeal(card),{amount:0,perPip:false});
 assert.equal(expectedBaseHeal(card),0);
});
test('X-pip damage and healing previews use one paid pip across qualities',()=>{
 const resolved=resolveParams(dataset,defaultParams('kids'));
 for(const [suffix,dot,damage,heal] of [['',125,100,200],['_Blue',138,140,220],['_Green',131,120,210],['_Purple',144,160,230]]){
  const fire=resolved.cards['Fire_DOTAttack_LevelX'+suffix];
  const storm=resolved.cards['Storm_AreaAttack_LevelX'+suffix];
  const life=resolved.cards['Life_SingleHeal_LevelX'+suffix];
  assert.deepEqual(previewBaseDamage(fire),{amount:dot,perPip:true},fire.key);
  assert.deepEqual(previewBaseDamage(storm),{amount:damage,perPip:true},storm.key);
  assert.deepEqual(previewBaseHeal(life),{amount:heal,perPip:true},life.key);
  assert.equal(expectedBaseDamage(fire),dot);
  assert.equal(expectedBaseDamage(storm),14*damage);
  assert.equal(expectedBaseHeal(life),14*heal);
  const row=schoolCardCatalog(dataset,'storm').find(card=>card.key===storm.key);
  assert.equal(row.dmg,damage);
  assert.equal(row.dmgPerPip,true);
 }
 for(const [key,effect,amount] of [
  ['Fire_DOTAttack_LevelX','dot',125],
  ['Storm_AreaAttack_LevelX','damage',100],
  ['Life_SingleHeal_LevelX','heal',200],
 ]){
  const card=resolved.cards[key];
  for(const [normal,power,cost] of [[1,0,1],[0,7,14]]){
   const arena=createArena({
    resolved,near:[{school:card.spellSchool,level:50,deck:[],stats:{hpFlat:10000}}],
    far:[{school:'ice',level:50,deck:[],stats:{hpFlat:10000}}],seed:51,firstSide:'near'
   });
   startCombat(arena);
   arena.rng.probability=chance=>chance>=0.4;
   const caster=arena.sides.near[0];
   const enemy=arena.sides.far[0];
   caster.hp=caster.maxHp-5000;
   caster.pips={normal,power};
   assert.equal(useCard(arena,caster,card,effect==='heal'?caster:enemy).ok,true,key);
   const result={
    dot:enemy.dots[0]?.ticks.reduce((sum,tick)=>sum+Math.abs(tick.dmg),0),
    damage:enemy.maxHp-enemy.hp,
    heal:caster.hp-caster.maxHp+5000,
   };
   assert.equal(result[effect],amount*cost,key);
  }
 }
});
function setup(reverse=false){
 const a=createArena({resolved:resolveParams(structuredClone(dataset),defaultParams('kids')),near:[{school:'fire',level:50,deck:[]}],far:[{school:'ice',level:50,deck:[]}],seed:51,firstSide:'near'});
 startCombat(a);a.reflectionRulesVersion=1;a.rng.int=(min,max)=>Math.floor((min+max)/2);
 const attacker=a.sides.near[0],target=a.sides.far[0];
 attacker.hp=attacker.maxHp=10000;target.hp=target.maxHp=10000;
 for(const key of reverse?[mirrorKey,absorbKey]:[absorbKey,mirrorKey]){
  target.pips={normal:0,power:7};useCard(a,target,a.resolved.cards[key],target);
 }
 assert.equal(target.wards.filter(w=>w.absorb).reduce((sum,w)=>sum+w.pts,0),600);
 assert.equal(target.reflectAmount,350);
 a.events=[];return {a,attacker,target};
}
// Real protection cards; deliberately injected exact damage values isolate capacity boundaries.
for(const reverse of [false,true])for(const incoming of [599,600,601,949,950,951])test(`real shields ${reverse?'mirror first':'absorb first'} at incoming ${incoming}`,()=>{
 const {a,attacker,target}=setup(reverse);
 const result=applyDamage(a,attacker,target,{key:'capacity-boundary',params:{}},{baseDamage:incoming,damageSchool:'fire'});
 const afterAbsorb=Math.max(0,incoming-600),hpLoss=Math.max(0,afterAbsorb-350);
 assert.equal(result.damage,hpLoss);assert.equal(target.hp,10000-hpLoss);
 assert.equal(target.reflectAmount,Math.max(0,350-afterAbsorb));
 assert.equal(target.wards.filter(w=>w.absorb).reduce((sum,w)=>sum+w.pts,0),Math.max(0,600-incoming));
 assert.equal(attacker.hp,10000-afterAbsorb);
 assert.equal(a.events.filter(e=>e.label==='reflection').reduce((s,e)=>s+e.amount,0),afterAbsorb);
 assert.equal(target.totals.damageTaken,hpLoss);assert.equal(attacker.totals.damageTaken,afterAbsorb);
});

for(const [key,hits,remainingAbsorb,remainingMirror,reflected,hpLoss] of [
 ['Storm_Pet_SingleAttack_Level5',2,0,50,300,0],
 ['Storm_SingleAttack_WildBolt_Level2',1,420,350,0,0],
 ['Storm_SingleAttack_WildBolt_Level2',10,0,0,480,850],
])test(`${key}: ${hits} actual hits consume shields across segment boundaries`,()=>{
 const {a,attacker,target}=setup();
 // Controlled success/no-critical RNG isolates real card damage and segment endpoints.
 a.rng.probability=p=>p>=0.4;
 a.rng.int=(min,max)=>min===1&&max===10?hits:Math.floor((min+max)/2);
 attacker.pips={normal:0,power:7};
 assert.equal(useCard(a,attacker,a.resolved.cards[key],target).ok,true);
 assert.equal(target.hp,10000-hpLoss);
 assert.equal(attacker.hp,10000-reflected);
 assert.equal(target.reflectAmount,remainingMirror);
 assert.equal(target.wards.filter(w=>w.absorb).reduce((sum,w)=>sum+w.pts,0),remainingAbsorb);
 assert.equal(a.events.filter(e=>/^hit\d+$/.test(e.label)).length,hits);
 assert.equal(target.totals.damageTaken,hpLoss);
 assert.equal(attacker.totals.damageTaken,reflected);
});
test('real prism converts reflected damage before an earlier matching school shield',()=>{
 const {a,attacker,target}=setup();
 const shield=a.resolved.cards.Ice_IceGreatShield,prism=a.resolved.cards.Fire_FirePrism;
 attacker.pips={normal:0,power:7};useCard(a,attacker,shield,attacker);
 target.pips={normal:0,power:7};useCard(a,target,prism,attacker);
 assert.ok(attacker.wards.some(w=>w.id===Number(shield.params.wards)));
 assert.ok(attacker.wards.some(w=>w.id===Number(prism.params.wards)));
 a.events=[];
 applyDamage(a,attacker,target,{key:'reflected-conversion-boundary',params:{}},{baseDamage:1000,damageSchool:'fire'});
 assert.equal(target.hp,9950);
 assert.equal(attacker.hp,9920);
 assert.equal(attacker.totals.damageTaken,80);
 const event=a.events.find(e=>e.label==='reflection');
 assert.equal(event.school,'ice');assert.equal(event.amount,80);
 assert.ok(attacker.wards.every(w=>!w.id));
});

test('real two-segment pet attack stops after lethal first segment',()=>{
 const {a,attacker,target}=setup();
 target.wards=[];target.reflectAmount=0;target.hp=100;
 a.rng.probability=p=>p>=0.4;attacker.pips={normal:0,power:7};
 assert.equal(useCard(a,attacker,a.resolved.cards.Storm_Pet_SingleAttack_Level5,target).ok,true);
 assert.equal(target.hp,0);assert.equal(target.totals.damageTaken,100);
 assert.deepEqual(a.events.filter(e=>/^hit\d+$/.test(e.label)).map(e=>[e.label,e.amount]),[['hit1',450]]);
});

test('real shield capacity descriptions agree with resolved cards and distinguish full retaliation',()=>{
 const ordinary=describeCard(dataset.cards[absorbKey],{dataset});
 const mirror=describeCard(dataset.cards[mirrorKey],{dataset});
 assert.match(ordinary.summary,/600/);assert.match(mirror.summary,/350/);
 assert.match(mirror.lines.join(''),/普通吸收盾结算后的整次伤害/);
 assert.match(mirror.lines.join(''),/持续伤害只消耗魔镜容量，不会反弹/);
});
for(const [key,school,incoming,afterWard,consumed] of [
 ['Ice_GlobalShield','fire',2000,1000,true],
 ['Ice_GlobalShield_VIP','fire',2000,900,true],
 ['Fire_FireGreatShield','fire',5000,1000,true],
 ['Fire_FireGreatShield','ice',1000,1000,false],
])test(`${key} against ${school}: percentage ward precedes absorb and reflection`,()=>{
 const {a,attacker,target}=setup();
 const card=a.resolved.cards[key],id=Number(card.params.wards);
 target.pips={normal:0,power:7};useCard(a,target,card,target);
 assert.ok(target.wards.some(w=>w.id===id));
 applyDamage(a,attacker,target,{key:'percentage-boundary',params:{}},{baseDamage:incoming,damageSchool:school});
 const reflection=afterWard-600;
 assert.equal(target.hp,10000-Math.max(0,reflection-350));
 assert.equal(attacker.hp,10000-reflection);
 assert.equal(target.reflectAmount,Math.max(0,350-reflection));
 assert.equal(target.wards.some(w=>w.id===id),!consumed);
});
