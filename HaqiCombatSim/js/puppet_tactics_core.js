// Solo quest 62124. Reconstruct choices from locked intents, current hands
// and the preceding cast. Only the chosen key and target enter the journal.
import {canCast, isAlive, selectableCards} from './combat_unit_core.js';
import {validTargets} from './combat_arena_core.js';
import {readyFieldAttack} from './adventure_cast_feedback_core.js';

const spark = {key:'Fire_SingleAttack_Level0_45', action:'借火助攻', spellTitle:'安格斯的小火球'};
const guard = {key:'Ice_GlobalShield', action:'挡下重击'};
const mark = {key:'Death_GlobalDamageTrap', action:'合力设陷'};
const strike = {key:'Fire_SingleAttack_Level6_low_level', action:'借力掷石'};
const mentor = 30517;

export function puppetSpellTitle(cast) {
    if (cast?.mentorId !== mentor) return null;
    return [spark,guard,mark,strike].find(move => move.key === cast.key)?.action ?? null;
}

// Only the current attack can be intercepted. Never offer to protect a
// defeated actor or suggest a second shield of the same kind.
function threatenedUnit(battle, enemy) {
    if (battle.firstActingSide === 'far') return null;
    const row = battle.tacticalEncounter?.intents?.find(intent =>
        intent.caster === enemy.id && intent.kind === 'attack' && intent.scope === 'single' &&
        battle.resolved.cards[intent.key]?.pipcost >= 2);
    return row && battle.sides.near.find(unit => unit.id === row.targetId && isAlive(unit));
}

export function puppetOffer(battle, targetId, key) {
    if (battle?.islandScene !== 'puppet' || ![1,2].includes(battle.angusHelpVersion) ||
        battle.mode !== 'pve' || battle.localHumanIds?.length || battle.localHumans ||
        battle.finished || battle.tacticsField || battle.redMushroom ||
        battle.fieldCast?.turn === battle.turn) return null;
    const hero = battle.sides.near[0], enemy = battle.sides.far.find(isAlive);
    if (!enemy || !isAlive(hero) || hero.stunned || hero.freezeRounds > 0 ||
        selectableCards(hero).some(h => readyFieldAttack(battle, h))) return null;

    function prepare(move, target) {
        const card = battle.resolved.cards[move.key];
        if (!target || !card || !canCast(hero, card, battle.resolved) ||
            !validTargets(battle, hero, card).includes(target)) return null;
        if (card.type === 'Wards' && target.wards.some(w =>
            Number(w.id ?? w) % 1000 === Number(card.params.wards) % 1000)) return null;
        return {...move, id:mentor, card, target};
    }

    const fire = prepare(spark, enemy);
    // Version one allowed unlimited sparks. Older saves must replay the
    // same decisions and never gain a new paid cast during restoration.
    if (battle.angusHelpVersion === 1) {
        return fire && {...fire, cue:'先用我的小火球，留住魔力！'};
    }

    const shield = prepare(guard, threatenedUnit(battle, enemy));
    const setup = shield || prepare(mark, enemy);
    const rock = prepare(strike, enemy);
    const previous = battle.fieldCast;
    const last = previous?.turn === battle.turn - 1 && previous.mentorId === mentor ? previous.key : null;
    // Give each tactic a turn to rest, but never take the player's last
    // zero-cost move away merely because the ally could not use the trap.
    const moves = [fire, setup, rock].filter(Boolean).filter(move =>
        move.key !== last || (move === fire && !setup));
    if (!moves.length && fire) moves.push(fire);
    const offer = moves.find(m => (key === undefined || m.key === key) &&
        (targetId === undefined || m.target.id === targetId));
    return offer ? {...offer, moves} : null;
}
