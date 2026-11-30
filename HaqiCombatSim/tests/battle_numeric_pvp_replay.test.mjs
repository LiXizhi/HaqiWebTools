import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {startSocialPvp,playSocialPvp,restoreSocialPvp} from '../js/adventure_social_pvp_core.js';
import {startRedMushroom,playRedMushroom,restoreRedMushroom} from '../js/adventure_red_mushroom_core.js';
import {makeSocialSnapshot} from '../js/adventure_social_core.js';
import {cardsInHand} from '../js/combat_unit_core.js';
import {castableCards,validTargets} from '../js/combat_arena_core.js';
const dataset=await loadDataset(new URL('../data/kids',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1'),p=>JSON.parse(fs.readFileSync(p)));
const json=v=>JSON.parse(JSON.stringify(v));
const heal='Life_SingleHeal_ForNonLife_Level2',trap='Death_Rune_HealTrap_Standing',hit='Ice_SingleAttack_Level4';
// Boundary specifications use real cards; high accuracy isolates replay semantics.
const player={school:'life',level:50,stats:{startupPower:7,accuracyPct:1000,critPct:-100},deck:[{key:heal,count:2},{key:trap,count:2},{key:hit,count:2}]};
const opponent={name:'numeric-rival',kind:'companion',snapshot:makeSocialSnapshot({...player,school:'ice',deck:[{key:trap,count:1},{key:hit,count:1}]},dataset)};
const digest=a=>({turn:a.turn,winner:a.winner,events:a.events,units:Object.values(a.unitsById).map(u=>({id:u.id,hp:u.hp,maxHp:u.maxHp,pips:u.pips,standingWards:u.standingWards}))});
const effectDigest=a=>({...digest(a),finished:a.finished,aura:a.aura,units:Object.values(a.unitsById).map(u=>({id:u.id,hp:u.hp,maxHp:u.maxHp,pips:u.pips,wards:u.wards,reflectAmount:u.reflectAmount,dots:u.dots,hots:u.hots,totals:u.totals}))});
test('real arena attacks end mutual knockout as one replayable PvP draw',()=>{
 const key='Fire_ArenaAttack_Level8_Purple';
 const spec={school:'fire',level:50,stats:{startupPower:7,powerPipPct:100,accuracyPct:1000,critPct:-100},deck:[{key,count:2}]};
 const state=startSocialPvp(dataset,spec,{name:'mutual-rival',kind:'companion',snapshot:makeSocialSnapshot(spec,dataset)},51);state.reviewSession=null;
 const next=id=>{const unit=state.arena.unitsById[id],card=cardsInHand(unit).find(c=>c.key===key);return {key,seq:card?.seq??unit.deckSeq.indexOf(key),targetId:id==='hero'?'rival':'hero'};};
 playSocialPvp(state,{...next('hero'),rivalPick:next('rival')});
 assert.ok(state.arena.sides.near[0].hp>0);assert.ok(state.arena.sides.far[0].hp>0);
 assert.deepEqual(effectDigest(restoreSocialPvp(dataset,json(state.replay)).arena),effectDigest(state.arena));
 playSocialPvp(state,{pass:true,rivalPick:{pass:true}});
 playSocialPvp(state,{...next('hero'),rivalPick:{pass:true}});
 assert.equal(state.arena.finished,true);assert.equal(state.arena.winner,null);
 for(const unit of Object.values(state.arena.unitsById)){assert.equal(unit.hp,0);assert.equal(unit.totals.damageTaken,unit.maxHp);}
 assert.equal(state.arena.events.filter(e=>e.type==='combat_end').length,1);
 assert.deepEqual(effectDigest(restoreSocialPvp(dataset,json(state.replay)).arena),effectDigest(state.arena));
});
for(const guardianId of ['hero','rival'])test(`real fatal DOT revives ${guardianId} once and replays the interrupted action`,()=>{
 const guard='Death_SingleGuardianWithImmolate_Level8',dot='Fire_DOTAttackWithSplash_Level6',attack='Ice_SingleAttack_Level4';
 const build=(school,hpFlat,keys)=>({school,level:50,stats:{hpFlat,startupPower:7,accuracyPct:1000,critPct:-100},deck:keys.map(key=>({key,count:2}))});
 const guarded=build('death',850,[guard,attack]),attacker=build('fire',1000,[dot,attack]);
 const specs=guardianId==='hero'?[guarded,attacker]:[attacker,guarded];
 const state=startSocialPvp(dataset,specs[0],{name:'guardian-rival',kind:'companion',snapshot:makeSocialSnapshot(specs[1],dataset)},51);state.reviewSession=null;
 const pick=(id,key,targetId)=>({key,seq:state.arena.unitsById[id].deckSeq.indexOf(key),targetId});
 const step=(near,far)=>{playSocialPvp(state,{...near,rivalPick:far});assert.deepEqual(effectDigest(restoreSocialPvp(dataset,json(state.replay)).arena),effectDigest(state.arena));};
 const victim=state.arena.unitsById[guardianId];assert.equal(victim.maxHp,2500);
 if(guardianId==='hero'){
  step(pick('hero',guard,'hero'),pick('rival',dot,'hero'));
  assert.equal(victim.hp,500);assert.equal(victim.guardian,true);
  step(pick('hero',attack,'rival'),{pass:true});
 }else{
  step({pass:true},pick('rival',guard,'rival'));
  assert.equal(victim.hp,500);assert.equal(victim.guardian,true);
  step(pick('hero',dot,'rival'),pick('rival',attack,'hero'));
 }
 assert.equal(victim.hp,2000);assert.equal(victim.guardian,false);assert.equal(victim.dots.length,0);
 assert.equal(victim.totals.damageTaken,2500);
 assert.equal(state.arena.events.filter(e=>e.revived&&e.target===guardianId).length,1);
 assert.equal(state.arena.events.filter(e=>e.caster===guardianId&&e.card===attack).length,0);
 assert.equal(state.arena.finished,false);
});
for(const swap of [false,true])test(`both sides damage, healing, shields and aura replay with roles ${swap?'reversed':'normal'}`,()=>{
 const build=(school,keys)=>({school,level:50,stats:{startupPower:7,accuracyPct:1000,critPct:-100},deck:keys.map(key=>({key,count:1}))});
 const fire=build('fire',['Fire_FireGlobalAura','Fire_DOTAttackWithHOT_Level2','Ice_ReflectionShield','Ice_SingleAttack_Level4']);
 const life=build('life',['Life_Absorb_Level3','Life_SingleHealWithHOT_Level1','Death_DeathGlobalAura','Ice_SingleAttack_Level4']);
 const units=swap?[life,fire]:[fire,life];
 const state=startSocialPvp(dataset,units[0],{name:'effect-rival',kind:'companion',snapshot:makeSocialSnapshot(units[1],dataset)},51);state.reviewSession=null;
 const pick=(id,key)=>{
  const u=state.arena.unitsById[id],c=id==='rival'?{key,seq:u.deckSeq.indexOf(key)}:cardsInHand(u).find(c=>c.key===key);
  assert.ok(c,`${id} has ${key}`);const targets=validTargets(state.arena,u,state.arena.resolved.cards[key]);
  assert.ok(targets.length);return {key:c.key,seq:c.seq,targetId:targets[0].id};
 };
 for(let i=0;i<4;i++){
  const choice=pick('hero',units[0].deck[i].key),rivalPick=pick('rival',units[1].deck[i].key);
  playSocialPvp(state,{...choice,rivalPick});
  assert.deepEqual(effectDigest(restoreSocialPvp(dataset,json(state.replay)).arena),effectDigest(state.arena));
 }
 for(let i=0;i<3&&!state.arena.finished;i++)playSocialPvp(state,{pass:true,rivalPick:{pass:true}});
 assert.deepEqual(effectDigest(restoreSocialPvp(dataset,json(state.replay)).arena),effectDigest(state.arena));
 assert.ok(state.arena.events.some(e=>e.type==='heal'));
 assert.ok(state.arena.events.some(e=>e.type==='hot'));
 assert.ok(state.arena.events.some(e=>e.type==='dot'));
 for(const u of Object.values(state.arena.unitsById)){assert.equal(u.dots.length,0);assert.equal(u.hots.length,0);assert.ok(u.hp>=0&&u.hp<=u.maxHp);}
});
for(const version of [1,2])for(const legacy of [false,true])test(`social v${version} ${legacy?'missing legacy':'new'} standing rule survives JSON actions`,()=>{
 const state=startSocialPvp(dataset,player,opponent,51,{version,standingWardRulesVersion:legacy?0:1});state.reviewSession=null;
 if(legacy)delete state.replay.standingWardRulesVersion;
 else assert.equal(state.replay.standingWardRulesVersion,1);
 const rivalSeq=key=>state.arena.unitsById.rival.deckSeq.indexOf(key);
 playSocialPvp(state,{pass:true,rivalPick:{key:hit,seq:rivalSeq(hit),targetId:'hero'}});
 playSocialPvp(state,{pass:true,rivalPick:{key:trap,seq:rivalSeq(trap),targetId:'hero'}});
 const card=cardsInHand(state.arena.unitsById.hero).find(c=>c.key===heal);
 playSocialPvp(state,{...card,targetId:'hero',rivalPick:{pass:true}});
 const restored=restoreSocialPvp(dataset,json(state.replay));
 assert.equal(restored.arena.standingWardRulesVersion,legacy?0:1);
 assert.deepEqual(digest(restored.arena),digest(state.arena));
 if(version===2)assert.equal(state.arena.events.filter(e=>e.type==='heal').at(-1).amount,legacy?400:200);
});
function decision(arena,id,round){
 const unit=arena.unitsById[id],preferred=[hit,trap,heal][round%3];
 const cards=castableCards(arena,unit),card=cards.find(c=>c.key===preferred)||cards[0];
 if(!card)return {pass:true};
 const targets=validTargets(arena,unit,card.card);
 return targets.length?{key:card.key,seq:card.seq,targetId:targets[0].id}:{pass:true};
}
for(const version of [3,4])for(const legacy of [false,true])test(`red mushroom v${version} ${legacy?'missing legacy':'new'} standing rule survives JSON and bot replay`,()=>{
 const seats=version===3?[player]:[{...player,id:'hero',localOwner:0,slot:0},{...player,id:'local2',localOwner:1,slot:1}];
 let state=startRedMushroom(dataset,seats,seats.length,51,{scale:1});
 assert.equal(state.replay.version,version);assert.equal(state.replay.standingWardRulesVersion,1);
 if(legacy){delete state.replay.standingWardRulesVersion;state=restoreRedMushroom(dataset,json(state.replay));}
 for(let round=0;round<4&&!state.arena.finished;round++){
  const pick=version===3?decision(state.arena,'hero',round):{humanDecisions:Object.fromEntries(state.arena.localHumanIds.map(id=>[id,decision(state.arena,id,round)]))};
  playRedMushroom(state,pick);
 }
 const restored=restoreRedMushroom(dataset,json(state.replay));
 assert.equal(restored.arena.standingWardRulesVersion,legacy?0:1);
 assert.deepEqual(digest(restored.arena),digest(state.arena));
 assert.deepEqual(restored.replay.actions,state.replay.actions);
});
