// Compare the immediate hit on a real hand card. Printed values deliberately
// exclude later burns, charms, dodge and crits. This is never a promised KO.
import { canCast, isAlive } from './combat_unit_core.js';
import { validTargets } from './combat_arena_core.js';
import { crabProtectsMedic } from './firebird_encounter_core.js';

function crabFight(battle) {
    return battle.mode === 'pve' && !battle.finished && !battle.localHumans && !battle.localHumanIds?.length &&
        (battle.islandScene === 'claw' || battle.islandScene === 'swarm');
}

function directHit(battle, unit, hand, target) {
    const choices = [];
    for (const h of hand) {
        const card = battle.resolved.cards[h.key];
        if (!card || !['SingleAttack', 'SingleAttackWithDOT', 'SingleAttackWithLifeTap'].includes(card.type) ||
            unit.wordCards?.[h.seq] || !(card.pipcost >= 0 && card.pipcost < 114)) continue;
        const min = Number(card.params?.damage_min), max = Number(card.params?.damage_max ?? min);
        if (!(min > 0 && max >= min) || !canCast(unit, card, battle.resolved) ||
            !validTargets(battle, unit, card).includes(target)) continue;
        choices.push({ hand:h, target, min, max, cost:Number(card.pipcost) });
    }
    // Save mana if several printed hits cover the remaining HP. Otherwise
    // prefer a bigger first hit to a larger three-turn total.
    return choices.sort((a,b) => a.min >= target.hp && b.min >= target.hp
        ? a.cost - b.cost || b.min - a.min : b.min - a.min || a.cost - b.cost)[0] || null;
}

function protectedTarget(battle, target) {
    return target.reflectAmount > 0 || target.absorbs?.length ||
        target.wards?.some(w => w.id && (w.absorb || battle.resolved.wards[w.id]?.positive));
}

export function crabStrike(battle, hand) {
    if (!crabFight(battle) || battle.turn < 2) return null;
    const [hero] = battle.sides.near;
    const foes = battle.sides.far.filter(isAlive);
    if (!isAlive(hero) || hero.stunned || hero.freezeRounds > 0 ||
        (foes.length !== 1 && !crabProtectsMedic(battle))) return null;
    const target = foes[0];
    if (protectedTarget(battle, target)) return null;
    const hit = directHit(battle, hero, hand, target);
    // The medic can be at 85/85 against a printed 84–92. Show that
    // choice with the full range. Only autonomous rescue uses the low end.
    return hit && (target.hp <= target.maxHp / 2 || target.hp <= hit.max) ? hit : null;
}

// Read the actual preceding heal, never a command, failed cast or prior HoT.
// Preserve emergency triage, explicit assignments and other encounters.
export function crabFollowUp(battle, unit, hand, order) {
    if (!crabFight(battle) || order?.allyId) return null;
    const intent = typeof order === 'string' ? order : order?.intent;
    if (intent && intent !== 'heal') return null;
    const [hero] = battle.sides.near;
    if (!isAlive(hero)) return null;
    const foes = battle.sides.far.filter(isAlive);
    if (foes.length !== 1 || protectedTarget(battle, foes[0])) return null;
    const recovered = battle.events.some(e =>
        e.turn === battle.turn && e.type === 'heal' && e.effective > 0 && e.target === hero.id &&
        e.caster !== unit.id && battle.sides.near.slice(1).some(u => u.id === e.caster));
    if (intent === 'heal' && !recovered) return null;
    // Keep the usual 55% triage threshold for everyone except a hero already
    // treated this turn. Even then leave both healers available below half.
    if (battle.sides.near.some(u => isAlive(u) && u.hp < u.maxHp * (u === hero && recovered ? .5 : .55))) return null;
    const hit = directHit(battle, unit, hand, foes[0]);
    if (!hit || hit.min < hit.target.hp) return null;
    return { seq:hit.hand.seq, key:hit.hand.key, targetId:hit.target.id, reason:'finisher' };
}
