import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {restorePveBattle,playPveRound} from '../js/combat_pve_core.js';
import {cardsInHand,canCast} from '../js/combat_unit_core.js';
const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f+'.json',import.meta.url)));
const {content,dataset}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
const json=v=>JSON.parse(JSON.stringify(v));
const dot='Fire_SingleAttackWithDOT_Level2',attack='Ice_SingleAttack_Level4';
const digest=a=>({turn:a.turn,finished:a.finished,winner:a.winner,rng:a.rng.state(),events:a.events,units:Object.values(a.unitsById).map(u=>({id:u.id,hp:u.hp,maxHp:u.maxHp,pips:u.pips,dots:u.dots,hots:u.hots,wards:u.wards,totals:u.totals}))});
for(const current of [false,true])test(`three real monster templates preserve DOT checkpoint and terminal replay: ${current?'current':'missing legacy flags'}`,()=>{
 // Controlled composition and high accuracy isolate replay; this is not a natural acquisition route.
 const cp={encounterId:'life-scout',dungeonMonsterIds:['life-scout','life-scout','life-scout'],dungeonMonsterSlots:[0,1,3],seed:51,decisions:[],player:{id:'hero',school:'fire',level:50,stats:{hpFlat:10000,startupPower:7,powerPipPct:100,accuracyPct:1000,critPct:-100},deckCapacity:10,deckEachCapacity:3,deck:[{key:dot,count:1},{key:attack,count:3}]}};
 if(current)Object.assign(cp,{standingWardRulesVersion:1,webHpBuffRulesVersion:1,magicStarHpRulesVersion:1});
 const battle=restorePveBattle(dataset,content,cp);
 const step=decision=>{playPveRound(battle,decision);cp.decisions.push(json(decision));assert.deepEqual(digest(restorePveBattle(dataset,content,json(cp))),digest(battle));};
 const pick=(key,targetId)=>({key,seq:cardsInHand(battle.unitsById.hero).find(c=>c.key===key).seq,targetId});
 step(pick(dot,'mob1'));
 assert.ok(battle.unitsById.mob1.dots.length,'save occurs while the real card DOT remains active');
 for(let i=0;i<3;i++)step({pass:true});
 const ticks=battle.events.filter(e=>e.type==='dot'&&e.caster==='hero');
 assert.equal(ticks.length,3);assert.ok(ticks.every(e=>e.target==='mob1'),'single-target DOT never spills into adjacent or gapped slots');
 for(const id of ['mob0','mob1','mob2']){
  if(battle.unitsById[id].hp<=0)continue;
  let waits=0;
  while(!canCast(battle.unitsById.hero,battle.resolved.cards[attack],battle.resolved)){assert.ok(++waits<=8,'card becomes available in bounded turns');step({pass:true});}
  step(pick(attack,id));
 }
 assert.equal(battle.finished,true);assert.equal(battle.winner,'near');
 for(const unit of battle.sides.far){assert.equal(unit.hp,0);assert.equal(unit.totals.damageTaken,unit.maxHp);}
 assert.equal(battle.events.filter(e=>e.type==='combat_end').length,1);
});
