import test from 'node:test';
import assert from 'node:assert/strict';
import {TOWER_BLESSINGS,applyTowerBlessingChoice,rollTowerBlessingOffer,validateTowerBlessingsSnapshot,recordTowerBlessingOffer} from '../js/tower_blessings_core.js';

// Boundary fixtures isolate public choice validation, not naturally completed tower runs.
const dungeon={id:'journey:tower-fire',kind:'tower',floors:30};
function fixture(meta,n){return {seed:77,revision:0,zone:dungeon.id,heroHp:50,formation:[],pets:{},towerRunBlessings:{version:1,dungeonId:dungeon.id,picks:n?{[meta.id]:n}:{},pendingFloor:5,offered:[meta.id]}};}
for(const meta of TOWER_BLESSINGS){
 test(`${meta.id}: last legal stack is single use across JSON reload`,()=>{
  const save=fixture(meta,meta.maxStacks-1);
  const result=applyTowerBlessingChoice(save,{}, {blessingId:meta.id},{heroMaxHp:100});
  assert.equal(result.stacks,meta.maxStacks);assert.equal(save.revision,1);
  const restored=JSON.parse(JSON.stringify(save)),before=JSON.stringify(restored);
  assert.throws(()=>applyTowerBlessingChoice(restored,{}, {blessingId:meta.id},{heroMaxHp:100}),/没有待挑选/);
  assert.equal(JSON.stringify(restored),before);
  assert.ok(!rollTowerBlessingOffer(restored,dungeon.id,10).includes(meta.id));
 });
 test(`${meta.id}: stale capped offer cannot mutate HP, stacks or revision`,()=>{
  const save=fixture(meta,meta.maxStacks),before=JSON.stringify(save);
  assert.throws(()=>applyTowerBlessingChoice(save,{}, {blessingId:meta.id},{heroMaxHp:100}),/叠加上限/);
  assert.equal(JSON.stringify(save),before);
  for(const invalid of [meta.maxStacks+1,0,-1,1.5])assert.throws(()=>validateTowerBlessingsSnapshot({version:1,picks:{[meta.id]:invalid}}));
 });
}
test('fully capped blessings produce no candidate; cooperative tower generates no offer',()=>{
 const save=fixture(TOWER_BLESSINGS[0],0);
 save.towerRunBlessings.picks=Object.fromEntries(TOWER_BLESSINGS.map(m=>[m.id,m.maxStacks]));
 assert.deepEqual(rollTowerBlessingOffer(save,dungeon.id,25),[]);
 save.coopRun={};const before=JSON.stringify(save);
 assert.equal(recordTowerBlessingOffer(save,dungeon,5),null);assert.equal(JSON.stringify(save),before);
});
