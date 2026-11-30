import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {restorePveBattle,playPveRound} from '../js/combat_pve_core.js';
import {appendStandingWard,selectableCards} from '../js/combat_unit_core.js';
import {applyDamage} from '../js/combat_damage_pipeline_core.js';
const dataset=JSON.parse(fs.readFileSync(new URL('../data/adventure/combat.json',import.meta.url)));
const content=JSON.parse(fs.readFileSync(new URL('../data/adventure/chapter.json',import.meta.url)));
function damage(ward,version=1,{player=false,expired=false}={}){
 const arena=restorePveBattle(dataset,content,{encounterId:'numeric-storm',monster:structuredClone(content.monsters['fire-scout']),player:{id:'hero',school:'storm',level:20,hp:500,stats:{critPct:-100,accuracyPct:1000},deck:[]},seed:51,decisions:[],standingWardRulesVersion:version});
 const actor=arena.sides.near[0],mob=arena.sides.far[0];
 assert.equal(mob.isMob,true);
 if(player)mob.isMob=false;
 if(ward)appendStandingWard(mob,ward,expired?0:2);
 return applyDamage(arena,actor,mob,dataset.cards.Storm_SingleAttack_Level1,{baseDamage:100,damageSchool:'storm',baseHit:1000}).damage;
}
test('kids mob storm charging standing wards do not contribute absolute resistance',()=>{
 const base=damage();
 for(const ward of [93,94,95,96,97])assert.equal(damage(ward),base,`ward ${ward}: mob_server.lua:2096 excludes standing stats162`);
});
for(const version of [0,1])test(`charging stacking, expiry and JSON decision replay preserve rule ${version}`,()=>{
 const key='Storm_SingleAttack_Level1';
 // Real template and card, with inert/high-HP opponent to isolate the status lifecycle.
 const checkpoint={encounterId:'numeric-charge-replay',monster:{...structuredClone(content.monsters['fire-scout']),hp:2000,pool:[],sequences:[]},player:{id:'hero',school:'storm',level:20,hp:500,stats:{startupPower:7,accuracyPct:1000,critPct:-100},deck:[{key,count:4}]},seed:51,decisions:[],standingWardRulesVersion:version};
 const arena=restorePveBattle(dataset,content,checkpoint);
 for(const ward of [93,94]){
  const card=selectableCards(arena.sides.near[0]).find(c=>c.key===key);
  assert.ok(card);
  playPveRound(arena,{seq:card.seq,key,targetId:arena.sides.far[0].id});
  checkpoint.decisions.push(arena.lastDecision);
  assert.deepEqual(arena.sides.far[0].standingWards.map(w=>w.id),[ward]);
  const restored=restorePveBattle(dataset,content,JSON.parse(JSON.stringify(checkpoint)));
  assert.deepEqual(restored.events,arena.events);
  assert.equal(restored.sides.far[0].hp,arena.sides.far[0].hp);
 }
 for(let i=0;i<2;i++)playPveRound(arena,{pass:true});
 assert.equal(arena.sides.far[0].standingWards.length,0);
});
test('legacy mob charging absolute damage remains replay compatible',()=>{
 const base=damage(undefined,0);
 for(const [i,ward] of [93,94,95,96,97].entries())assert.equal(damage(ward,0),Math.ceil(base*((100+3*(i+1))/100)));
});
test('storm charging exclusion leaves player wards and expiry intact',()=>{
 const base=damage(undefined,1,{player:true});
 for(const [i,ward] of [93,94,95,96,97].entries()){
  assert.equal(damage(ward,1,{player:true}),Math.ceil(base*((100+3*(i+1))/100)));
  assert.equal(damage(ward,1,{player:true,expired:true}),base);
  assert.equal(damage(ward,0,{expired:true}),damage(undefined,0));
 }
});
