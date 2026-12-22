// Firebird Island, task 62129. Each tell and its cast share the same target ID.
// A missed read earns one more attempt with the other spell in the shadow's pool.
import {isAlive} from './combat_unit_core.js';
import {hashSeed} from './rng_core.js';
import {battleUnitDisplayName} from './battle_unit_labels_core.js';

const tests = [
    {attack:'Ice_SingleAttack_Level2', shield:'Ice_IceGreatShield', name:'陨落冰石'},
    {attack:'Life_SingleAttack_Level2', shield:'Life_LifeGreatShield', name:'灵木刺阵'},
];
const reply = {id:'phoenix:reply', key:'Storm_SingleAttack_Level4_gold', action:'并肩引雷'};

export function lockPhoenixTarget(battle) {
    if (battle.islandScene !== 'shadow') return;
    const previous = battle.phoenixMark;
    battle.phoenixMark = null;
    const test = tests[battle.turn-1];
    if (!test || battle.phoenixGuard || battle.tacticalEncounter) return;
    const allies = battle.sides.near.slice(1).filter(isAlive);
    if (!allies.length) return;
    const first = hashSeed('phoenix:'+battle.seed) % allies.length;
    const unit = previous ? allies.find(u=>u.id!==previous.targetId) || allies[0] : allies[first];
    battle.phoenixMark = {...test, turn:battle.turn, targetId:unit.id};
}

export function phoenixIntent(battle,display=battleUnitDisplayName) {
    const mark = battle.phoenixMark;
    if (!mark || battle.finished || mark.turn!==battle.turn) return null;
    const target = display(battle,battle.unitsById[mark.targetId]);
    return {
        kind:'attack',cardKey:mark.attack,targetId:mark.targetId,
        labelMessage:{source:'{spell} → {target}',vars:{spell:mark.name,target}},
        detail:'影子只打预告中的同伴。护盾挡下这一击，你们下回合就能一起引雷。',
    };
}

export function phoenixPick(battle,unit,phase) {
    const mark = battle.phoenixMark;
    if (!mark || mark.turn!==battle.turn || unit!==battle.sides.far[0]) return undefined;
    if (phase!=='normal') return null;
    return {key:mark.attack,targetId:mark.targetId,phoenix:true,scripted:true,force_pip_cost:0};
}

export function phoenixLoan(battle) {
    const mark = battle.phoenixMark;
    if (mark && mark.turn===battle.turn) {
        return {id:30513,key:mark.shield,chooseAlly:true,
            cue: battle.turn===1 ? '看影子的预告。护住谁，才能一起反击？' : '影子又出招了！看清这次瞄准了谁。'};
    }
    const guard = battle.phoenixGuard;
    if (!guard || guard.turn+1!==battle.turn || !isAlive(battle.unitsById[guard.targetId])) return null;
    const name = battleUnitDisplayName(battle,battle.unitsById[guard.targetId]);
    return {...reply,route:'shadow',name,cue:'“Thanks!” 你替我挡住了！趁现在，一起引雷。'};
}

// Track the actual ward layer cast by the hero. A pet's earlier/later shield,
// a different element or a miss cannot count as the player's successful read.
export function notePhoenixShield(battle,card,target) {
    const mark = battle.phoenixMark;
    if (!mark || target.id!==mark.targetId || card.type!=='Wards') return;
    const ward = battle.resolved.wards[card.params.wards];
    const layer = target.wards.at(-1);
    if (ward?.boost_damage<0 && layer?.id===ward.id) mark.layer = layer;
}

export function resolvePhoenixHit(battle,target,start) {
    const mark = battle.phoenixMark;
    const hit = battle.events.slice(start).find(e=>e.type==='damage' && e.target===mark.targetId &&
        e.card===mark.attack && e.caster===battle.sides.far[0].id);
    const name = battleUnitDisplayName(battle,target);
    if (hit && isAlive(target) && mark.layer?.id===0) {
        battle.phoenixGuard = {turn:battle.turn,targetId:target.id};
        battle.islandResult = '你护住了'+name+'！'+mark.name+'被盾挡下，只受到 '+hit.amount+' 点伤害。';
    } else {
        battle.islandResult = hit ? mark.name+'击中了'+name+'。护盾要给预告里被点名的同伴。' :
            '影子没有击中'+name+'，这次没能借力反击。';
    }
}

export function phoenixReplyTitle(cast) {
    return cast.mentorId===reply.id && cast.key===reply.key ? reply.action : null;
}
