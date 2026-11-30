import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import * as A from '../js/adventure_core.js';
import {specMaxHp,tickCare,petParams} from '../js/adventure_pets_core.js';
import {createPveBattle,restorePveBattle,playPveRound} from '../js/combat_pve_core.js';
import {dungeonLanguageBaseHp} from '../js/adventure_dungeon_language_core.js';
import {settleCoopHealth} from '../js/adventure_coop_core.js';
import {equipmentSummary,previewEquipment,previewNewEquipment} from '../js/adventure_equipment_core.js';

const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f+'.json',import.meta.url)));
const {content,dataset}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
content.magicStar=read('adventure/magic-star');
const now=Date.parse('2026-11-30T00:00:00Z');
const access={keepworkVip:true,now,expiresAt:'2028-01-01T00:00:00Z'};
function setup(hp=null,member=access){
 const save=A.createAdventure(content,{school:'fire',seed:47,starter:'dragon_green'});
 save.formation[1]=save.formation[0];save.formation[0]=null;save.heroHp=hp;
 A.beginEncounter(save,content,'fire-scout',member);
 return {save,battle:restorePveBattle(dataset,content,save.pendingEncounter)};
}
const health=b=>b.sides.near.map(u=>({hp:u.hp,maxHp:u.maxHp,base:u.languageBaseMaxHp}));

for(const starLevel of [0,1,10])test(`equipment HP and previews match actual battle at magic star ${starLevel}`,()=>{
 const save=A.createAdventure(content,{school:'fire',seed:47});
 const hp=rows=>rows.find(row=>row.key==='hp');
 const actualHp=s=>createPveBattle({dataset,player:A.playerSpec(s,content,starLevel),monsters:[content.monsters['fire-scout']],seed:47}).unitsById.hero.maxHp;
 assert.equal(hp(equipmentSummary(save,content,starLevel)).value,actualHp(save));
 assert.equal(actualHp(save),[415,436,457][[0,1,10].indexOf(starLevel)]);
 save.xp=content.progression.xpThresholds[7];A.syncProgression(save,content);
 save.inventory[919802]=1;
 const action={type:'equip',itemId:919802};
 const before=JSON.stringify(save),preview=previewEquipment(save,content,action,starLevel),fresh=previewNewEquipment(save,content,919802,starLevel);
 assert.equal(JSON.stringify(save),before,'both previews are read-only');
 const equipped=structuredClone(save);A.applyAction(equipped,content,action);
 assert.equal(hp(preview.rows).before,actualHp(save));
 assert.equal(hp(preview.rows).value,actualHp(equipped));
 assert.equal(hp(fresh.rows).value,actualHp(equipped));
 assert.equal(hp(preview.rows).delta,actualHp(equipped)-actualHp(save));
 const removed=previewEquipment(equipped,content,{type:'unequip',slot:2},starLevel);
 assert.equal(hp(removed.rows).value,actualHp(save));
});

for(const hp of [null,415,207,1,0,457])test(`magic star maps stored base HP on entry: ${hp}`,()=>{
 const {save,battle}=setup(hp),hero=battle.unitsById.hero;
 assert.equal(save.pendingEncounter.magicStarLevel,10);
 assert.equal(save.pendingEncounter.magicStarHpRulesVersion,1);
 assert.equal(hero.maxHp,457);assert.equal(hero.languageBaseMaxHp,415);
 assert.equal(hero.hp,Math.floor(Math.min(hp??415,415)*457/415));
 assert.ok(dungeonLanguageBaseHp(hero)<=415);
 const loaded=A.parseSave(JSON.stringify(save),content);
 assert.deepEqual(health(restorePveBattle(dataset,content,loaded.pendingEncounter)),health(battle));
});

test('star, tower and soup retain their own advertised percentages and share the stored HP base',()=>{
 const {save}=setup();
 // Boundary composition snapshot; this does not claim a tower blessing can be earned in camp.
 save.pendingEncounter.towerBlessings={version:1,picks:{'vital-spring':1}};
 save.pendingEncounter.campfireBuff={version:1,id:'warm-fish-soup'};
 const hero=restorePveBattle(dataset,content,save.pendingEncounter).unitsById.hero;
 assert.equal(hero.maxHp,569,'ceil((457 + ceil(457 * .15)) * 1.08)');
 assert.equal(hero.hp,569);assert.equal(hero.languageBaseMaxHp,415);
 assert.equal(dungeonLanguageBaseHp(hero),415);
});

test('every stored HP point survives a star and temporary-buff round trip without healing',()=>{
 const {save}=setup(),checkpoint=save.pendingEncounter;
 for(const stacked of [false,true]){
  if(stacked){
   checkpoint.towerBlessings={version:1,picks:{'vital-spring':1}};
   checkpoint.campfireBuff={version:1,id:'warm-fish-soup'};
  }
  for(let hp=0;hp<=415;hp++){
   checkpoint.party.find(unit=>unit.id==='hero').hp=hp;
   const hero=restorePveBattle(dataset,content,checkpoint).unitsById.hero;
   assert.equal(dungeonLanguageBaseHp(hero),hp,`stacked=${stacked}, stored HP=${hp}`);
  }
 }
});

test('repeated star entry, settlement and JSON reload preserve one-point wounds',()=>{
 for(const hp of [0,1,207,414,415]){
  let {save,battle}=setup(hp);
  for(let cycle=0;cycle<8;cycle++){
   battle.finished=true;battle.winner='near';
   A.settleParty(save,content,battle,{rewardBattleXp:false});save.pendingEncounter=null;
   assert.equal(save.heroHp,hp,`HP=${hp}, cycle=${cycle}`);
   save=A.parseSave(JSON.stringify(save),content);
   A.beginEncounter(save,content,'fire-scout',access);
   battle=restorePveBattle(dataset,content,save.pendingEncounter);
  }
 }
});

for(const winner of ['near','far',null])test(`star HP settles to the saved base after ${winner??'draw'}`,()=>{
 const {save,battle}=setup();battle.finished=true;battle.winner=winner;battle.unitsById.hero.hp=137;
 A.settleParty(save,content,battle,{rewardBattleXp:false});
 const min=winner==='near'?0:Math.ceil(415*petParams(content).defeatHp);
 assert.ok(save.heroHp>=min);assert.ok(save.heroHp<=415);
 assert.equal(save.heroHp,Math.max(Math.ceil(137*415/457),min));
});

test('star health keeps the defeat floor on retreat and strips the bonus for coop partners',()=>{
 const {save,battle}=setup();battle.unitsById.hero.hp=0;
 A.settleParty(save,content,battle,{retreat:true});
 assert.ok(save.heroHp>0&&save.heroHp<415);
 const ally=battle.sides.near[1];ally.maxHp=550;ally.hp=275;ally.languageBaseMaxHp=500;
 const coop={coopRun:{members:[{unit:{id:ally.id}}]}};
 settleCoopHealth(coop,battle);
 assert.equal(coop.heroHp,0);assert.equal(coop.coopRun.members[0].unit.hp,250);
});

test('full star health survives map care and membership expiry without extra stored HP',()=>{
 const {save,battle}=setup();A.settleParty(save,content,battle,{rewardBattleXp:false});save.pendingEncounter=null;
 assert.equal(save.heroHp,415);save.careAt=now-1000;
 tickCare(save,content,A.playerSpec(save,content),now,true);
 assert.equal(save.heroHp,415);assert.equal(specMaxHp(A.playerSpec(save,content)),415);
 A.beginEncounter(save,content,'fire-scout',{});
 const nonMember=restorePveBattle(dataset,content,save.pendingEncounter).unitsById.hero;
 assert.equal(nonMember.hp,415);assert.equal(nonMember.maxHp,415);
});

test('old star checkpoints retain their original HP and replay after decisions',()=>{
 for(const legacy of [false,true]){
  const {save}=setup();if(legacy)delete save.pendingEncounter.magicStarHpRulesVersion;
  let battle=restorePveBattle(dataset,content,save.pendingEncounter);
  assert.equal(battle.unitsById.hero.hp,legacy?415:457);
  assert.equal(battle.unitsById.hero.languageBaseMaxHp,legacy?undefined:415);
  for(let i=0;i<2&&!battle.finished;i++){
   const action={pass:true};playPveRound(battle,action);A.recordDecision(save,action,battle);
   const replay=restorePveBattle(dataset,content,JSON.parse(JSON.stringify(save.pendingEncounter)));
   assert.deepEqual(health(replay),health(battle));assert.deepEqual(replay.events,battle.events);battle=replay;
  }
 }
 const {save}=setup();save.pendingEncounter.magicStarHpRulesVersion=2;
 assert.throws(()=>A.parseSave(save,content),/魔法星生命规则/);
});
