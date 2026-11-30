import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {loadDataset} from '../js/data_core.js';
import {defaultParams,resolveParams} from '../js/combat_params_core.js';
import {createArena,startCombat} from '../js/combat_arena_core.js';
import {unitSpec} from '../js/combat_presets_core.js';
import {applyHeal,tickHots} from '../js/combat_damage_pipeline_core.js';
import {appendStandingWard,appendHoT} from '../js/combat_unit_core.js';

const dataset=await loadDataset('data/kids',p=>JSON.parse(fs.readFileSync(p)));
function fixture(){
 const arena=createArena({resolved:resolveParams(structuredClone(dataset),defaultParams('kids')),near:[unitSpec(dataset,'fire',{level:20})],far:[unitSpec(dataset,'ice',{level:20})],seed:17,firstSide:'near'});
 startCombat(arena);
 const caster=arena.sides.near[0],target=arena.sides.far[0];
 target.hp=100;target.stats.inputHealPct=0;
 assert.equal(arena.resolved.wards[55].stats,'(183,-50)');
 return {arena,caster,target};
}
test('real standing heal trap halves direct healing until its rounds expire',()=>{
 const {arena,caster,target}=fixture(),card={key:'numeric-probe',type:'SingleHeal'};
 assert.equal(applyHeal(arena,caster,target,card,100,[]),100);
 appendStandingWard(target,55,4);
 assert.equal(applyHeal(arena,caster,target,card,100,[]),50);
 assert.equal(target.standingWards[0].rounds,4,'healing does not consume a standing ward');
 target.standingWards[0].rounds=0;
 assert.equal(applyHeal(arena,caster,target,card,100,[]),100);
});
test('real standing heal trap also halves a HOT tick',()=>{
 const {arena,caster,target}=fixture();
 appendStandingWard(target,55,4);
 appendHoT(target,{cardKey:'numeric-hot-probe',casterId:caster.id,ticks:[100]});
 const before=target.hp;
 tickHots(arena,target);
 assert.equal(target.hp-before,50);
});
