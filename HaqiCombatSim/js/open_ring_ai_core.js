// open_ring_ai_core.js — Pure human-IQ complementary ally selection, proactive mid-battle drop-in, and smart tactical card picking.
import { selectableCards, canCast, isAlive, countWards, processDamageAgainstWards } from './combat_unit_core.js';
import { isAttackCard as dealsDamage, splitCardList } from './combat_card_targeting_core.js';
import { validTargets } from './combat_arena_core.js';
import { isHealCard, isAreaCard, cardTargetKind } from './combat_cards_core.js';
import { ReasoningBot } from './battle_ai/policy_core.js';
import { chatSupportPick } from './battle_chat_core.js';
import { crabFollowUp } from './crab_finish_core.js';
import { OPEN_RING_DEFAULTS } from './open_ring_core.js';

// Complementary 5-school pairing weights so solo players organically attract supportive squadmates.
const COMPLEMENT_ORDER = {
    fire: ['life', 'ice', 'storm', 'death', 'fire'],
    storm: ['ice', 'life', 'fire', 'death', 'storm'],
    ice: ['fire', 'life', 'storm', 'death', 'ice'],
    life: ['fire', 'storm', 'ice', 'death', 'life'],
    death: ['life', 'ice', 'fire', 'storm', 'death'],
};

/** Select the best complementary social actor profile not already in the battle. */
export function selectComplementaryAlly(candidates = [], existingIds = [], heroSchool = 'fire', rng = null, { needsHeal = false, needsShield = false } = {}) {
    const taken = new Set(existingIds.filter(Boolean));
    const available = candidates.filter(p => p && p.id && !taken.has(p.id) && p.snapshot?.unit);
    if (!available.length) return null;
    const baseOrder = COMPLEMENT_ORDER[heroSchool] || COMPLEMENT_ORDER.fire;
    const order = needsHeal
        ? ['life', ...baseOrder.filter(s => s !== 'life')]
        : needsShield
            ? ['ice', 'life', ...baseOrder.filter(s => s !== 'ice' && s !== 'life')]
            : baseOrder;
    const rankOf = school => {
        const idx = order.indexOf(school);
        return idx < 0 ? order.length : idx;
    };
    const scored = available.map((profile, index) => ({
        profile,
        schoolRank: rankOf(profile.school),
        tie: rng ? rng.float() : index / Math.max(1, available.length),
    }));
    scored.sort((a, b) => a.schoolRank - b.schoolRank || a.tie - b.tie);
    return scored[0].profile;
}

/** Decide whether an AI adventurer should proactively step into the player's open battle ring. */
export function shouldTriggerMidBattleJoin(battle, params = OPEN_RING_DEFAULTS, { manualRequest = false, elapsedMs = 0, isQuestTarget = false } = {}) {
    if (!battle || battle.finished) return false;
    const maxSize = Math.min(4, Math.max(2, params.aiMaxPartySize || OPEN_RING_DEFAULTS.aiMaxPartySize));
    const near = battle.sides?.near || [];
    const nearCount = near.length;
    if (nearCount >= maxSize) return false;
    if (manualRequest) return true;
    const hero = near[0];
    if (!hero || !isAlive(hero)) return false;
    // Count actual human/AI adventurer allies (with arenaProfile), NOT the player's own battle pets!
    const allyCount = near.slice(1).filter(u => u && u.arenaProfile).length;
    const hpRatio = hero.maxHp > 0 ? hero.hp / hero.maxHp : 1;
    // Proactive Round 1 bystander drop-in: a nearby island adventurer spots a player fighting without a teammate and runs in to help.
    const proactiveDelayMs = params.proactiveJoinMs ?? 2200;
    if (allyCount === 0 && battle.turn === 1 && elapsedMs >= proactiveDelayMs) return true;
    // Round 2+ automatic solo reinforcement (even if player brought a pet).
    if (allyCount === 0 && battle.turn >= (params.aiJoinRound || 2)) return true;
    // Quest-line late drop-in: a slightly-behind peer on the same quest/boss spots your live ring and dashes in on Round 2!
    if (isQuestTarget && allyCount === 1 && battle.turn >= 2 && elapsedMs >= 1600) return true;
    // Crisis rescue: if hero HP dips or fight gets tough, a 2nd/3rd buddy rushes in to back you up.
    if (allyCount < 2 && hpRatio <= (params.aiJoinHpRatio || 0.72) && battle.turn >= 2) return true;
    if (allyCount < 3 && hpRatio <= 0.48 && battle.turn >= 3) return true;
    return false;
}

function isProtectionCard(arena, card) {
    return card?.type === 'SingleStealth' || isRingShield(arena, card);
}

// Hostile traps use the same Wards card type as allied shields.
export function isRingShield(arena, card) {
    if (!card) return false;
    if (/^(Absorb|AreaAbsorb)$/.test(card.type)) return true;
    if (card.type === 'Wards' || card.type === 'AreaWard') {
        const ids = String(card.params?.wards || '').split(',').filter(Boolean);
        return ids.length > 0 && ids.every(id => arena.resolved.wards[id]?.positive === true);
    }
    return false;
}

// Only a single ally's damage shield can answer “Shield me!”. A trap,
// stun immunity or team-wide effect must not suggest a particular seat.
export function isSingleTargetShield(arena, key) {
    const card = arena.resolved.cards[key];
    if (card?.type !== 'Wards') return false;
    const ids = splitCardList(card.params.wards ?? card.params.ward);
    return ids.length > 0 && ids.every(id => {
        const ward = arena.resolved.wards[id];
        return ward?.positive === true && ward.boost_damage < 0;
    });
}

// Use the same one-based choices as the spectator buttons, after truncation.
export function requestedShieldIndex(arena, options) {
    return 1 + options.findIndex(({key, targetId}) => {
        const ally = arena.unitsById[targetId];
        return ally?.arenaProfile && ally !== arena.sides.near[0] && ally.side === 'near'
            && isAlive(ally) && isSingleTargetShield(arena, key)
            && !countWards(ally, arena.resolved, 'shield')
            && !ally.wards.some(w => w.absorb && w.pts > 0);
    });
}

function isBoostCard(arena, card, targetSchool) {
    if (!card || (card.type !== 'Charms' && card.type !== 'AreaCharm')) return false;
    const ids = String(card.params?.charms || '').split(',').filter(Boolean);
    return ids.length > 0 && ids.every(id => {
        const charm = arena.resolved.charms[id];
        return charm?.positive && Number(charm.boost_damage) > 0 && ['all', targetSchool].includes(charm.school);
    });
}

// The caster's school alone says little about the card in play. In
// particular, a Life teammate can attack, heal or cast a borrowed shield.
export function ambientCastTag(arena, key) {
    const card = arena.resolved.cards[key];
    if (!card) return 'magic';
    if (dealsDamage(card)) return 'attack';
    if (isHealCard(card)) return 'heal';
    if (isSingleTargetShield(arena, key) || card.type === 'Absorb' || card.type === 'AreaAbsorb') return 'shield';
    if (isBoostCard(arena, card, card.spellSchool)) return 'boost';
    return 'magic';
}

function isAttackCard(card) {
    if (!card) return false;
    return cardTargetKind(card) === 'hostile' && !/^(Wards|Charms|Remove|Dispel|Steal|Stun|SingleFreeze)/.test(card.type);
}

function cardPipCost(card) {
    const raw = Number(card?.pipcost);
    return Number.isFinite(raw) && raw >= 0 && raw !== 114 ? raw : 0;
}

function unitHasPositiveShield(arena, unit) {
    if (!unit) return false;
    if ((unit.absorbs || []).length > 0) return true;
    return (unit.wards || []).some(w => {
        const def = w?.def || arena.resolved?.wards?.[w?.id];
        return def?.positive === true;
    });
}

function enemyLooksDangerous(arena) {
    return (arena.sides?.far || []).some(mob => {
        if (!isAlive(mob)) return false;
        const hasBoost = (mob.charms || []).some(ch => {
            const def = ch?.def || arena.resolved?.charms?.[ch?.id];
            return def?.positive && Number(def.boost_damage) > 0;
        });
        const highPips = ((mob.pips?.normal || 0) + (mob.pips?.power || 0) * 2) >= 3;
        return hasBoost || highPips;
    });
}

function targetHasHeroSchoolTrap(arena, target, heroSchool) {
    if (!target || !heroSchool) return false;
    return (target.wards || []).some(w => {
        const def = w?.def || arena.resolved?.wards?.[w?.id];
        return def && def.positive === false && (def.school === heroSchool || def.school === 'all');
    });
}

function wouldWasteHeroTrap(arena, unit, card, target, hero) {
    if (!hero || unit.id === hero.id || !card || !target) return false;
    if (!isAttackCard(card)) return false;
    if (cardPipCost(card) > 0) return false; // Stronger paid spells are worth triggering a trap.
    const attackSchool = card.spellSchool || card.school || unit.school;
    if (!targetHasHeroSchoolTrap(arena, target, hero.school)) return false;
    return attackSchool === hero.school || (target.wards || []).some(w => {
        const def = w?.def || arena.resolved?.wards?.[w?.id];
        return def && def.positive === false && (def.school === attackSchool || def.school === 'all');
    });
}

// Preview only the ward stack. Reuse the combat order (prisms, school,
// consumed slots) on detached rows, without spending a shield or rolling RNG.
function fullyWarded(arena, target, school) {
    if (!target.wards?.some(w => w.id && !w.absorb)) return false;
    const buffs = [];
    processDamageAgainstWards({wards: target.wards.map(w => ({...w}))}, arena.resolved, buffs, school);
    return buffs.some(value => value <= -100);
}

// Recheck after the preceding actor. Even a one-HP medic is not a
// finisher while the crab's ward still covers the incoming spell.
export function avoidBlockedAttack(arena, unit, pick) {
    if (!pick?.key || arena.sides.far.length < 2 || arena.islandScene === 'chief' || arena.islandScene === 'spell') return pick;
    const card = arena.resolved.cards[pick.key];
    if (!card || !dealsDamage(card) || isAreaCard(card) || cardTargetKind(card) !== 'hostile') return pick;
    const chosen = arena.sides.far.find(u => u.id === pick.targetId);
    const school = card.spellSchool || card.school || unit.school;
    if (!chosen || !fullyWarded(arena, chosen, school)) return pick;
    const alternatives = validTargets(arena, unit, card).filter(t => t !== chosen && !fullyWarded(arena, t, school));
    if (!alternatives.length) return pick; // Breaking the last shield is useful.
    const hero = arena.sides.near[0];
    const alternative = alternatives.find(t => !wouldWasteHeroTrap(arena, unit, card, t, hero)) || alternatives[0];
    return { ...pick, targetId: alternative.id, reason: 'avoid_barrier' };
}

/**
 * Human-IQ tactical AI card picker for open-ring squadmates.
 * 1. Honors explicit player commands ('heal' | 'shield' | 'focus' | 'combo').
 * 2. Even without commands, reads the board like a real MagicHaqi player:
 *    - Emergency triage heal when hero/ally drops below 55% HP
 *    - Proactive shield when enemy is charged/dangerous and hero is unshielded
 *    - Smart lethal finisher on low-HP enemies
 *    - Trap etiquette: refuses to pop the hero's school trap with a tiny 0-pip hit
 *    - Proactive blade/charm setup when hero has pips ready for a big spell
 */
export function pickOpenRingAllyAction(arena, unit, squadIntent = null, options = {}) {
    const pick = chooseRingMove(arena, unit, squadIntent, options);
    if (options.supportOnly || options.commandOnly) return pick;
    return avoidBlockedAttack(arena, unit, pick);
}

function chooseRingMove(arena, unit, squadIntent, { supportOnly = false, commandOnly = false, singleOnly = false }) {
    if (!arena || !unit || !isAlive(unit)) return { pass: true };
    const hero = arena.sides.near[0];
    const castable = selectableCards(unit).filter(h => {
        const card = arena.resolved.cards[h.key];
        return card && canCast(unit, card, arena.resolved);
    });
    const livingEnemies = (arena.sides.far || []).filter(isAlive);

    // A home rehearsal belongs to the partner who practiced it. Other allies
    // still read the board and can change course after the first ally acts.
    if (squadIntent?.allyId && squadIntent.allyId!==unit.id) squadIntent=null;
    const intent = typeof squadIntent === 'string' ? squadIntent : squadIntent?.intent;
    const focusTargetId = typeof squadIntent === 'object' ? squadIntent?.targetId : null;

    if (!supportOnly && !commandOnly) {
        const finish = crabFollowUp(arena, unit, castable, squadIntent);
        if (finish) return finish;
    }

    // --- 1. Explicit player tactical commands ---
    if (intent === 'heal' && hero && isAlive(hero)) {
        const injured = [...arena.sides.near].filter(isAlive).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
        const healTarget = hero.hp < hero.maxHp ? hero : injured[0];
        if (healTarget && healTarget.hp<healTarget.maxHp) {
            const healPick = castable.find(h => {
                const card = arena.resolved.cards[h.key];
                return isHealCard(card) && validTargets(arena, unit, card).some(t => t.id === healTarget.id);
            });
            if (healPick) return { seq: healPick.seq, key: healPick.key, targetId: healTarget.id, reason: 'command_heal' };
        }
    }

    if (intent === 'shield' && hero && isAlive(hero) && !unitHasPositiveShield(arena,hero)) {
        const shieldPick = castable.find(h => {
            const card = arena.resolved.cards[h.key];
            return isProtectionCard(arena, card) && validTargets(arena, unit, card).some(t => t.id === hero.id || t.id === unit.id);
        });
        if (shieldPick) {
            const card = arena.resolved.cards[shieldPick.key];
            const targets = validTargets(arena, unit, card);
            const target = targets.find(t => t.id === hero.id) || targets[0];
            if (target) return { seq: shieldPick.seq, key: shieldPick.key, targetId: target.id, reason: 'command_shield' };
        }
    }

    // The opening scouts let the player set the pace. Reuse the defensive
    // choices for "charging" and never fall through to an autonomous finisher.
    if (supportOnly) return chatSupportPick(arena, unit, 'charge') || { pass: true };

    if (intent === 'focus') {
        const preferred = livingEnemies.find(e => e.id === focusTargetId)
            || [...livingEnemies].sort((a, b) => a.hp - b.hp)[0];
        if (preferred) {
            const attackChoices = castable
                .filter(h => {
                    const card = arena.resolved.cards[h.key];
                    return isAttackCard(card) && (!singleOnly || !isAreaCard(card)) && validTargets(arena, unit, card).some(t => t.id === preferred.id);
                })
                .sort((a, b) => cardPipCost(arena.resolved.cards[b.key]) - cardPipCost(arena.resolved.cards[a.key]));
            if (attackChoices.length) {
                return { seq: attackChoices[0].seq, key: attackChoices[0].key, targetId: preferred.id, reason: 'command_focus' };
            }
        }
    }

    if (intent === 'combo' && hero && isAlive(hero)) {
        const boostPick = castable.find(h => {
            const card = arena.resolved.cards[h.key];
            return isBoostCard(arena, card, hero.school) && validTargets(arena, unit, card).some(t => t.id === hero.id);
        });
        if (boostPick) return { seq: boostPick.seq, key: boostPick.key, targetId: hero.id, reason: 'blade_setup' };
        const target = livingEnemies.find(e => e.id === focusTargetId) || livingEnemies[0];
        if (target) {
            const attack = castable
                .filter(h => isAttackCard(arena.resolved.cards[h.key]) && validTargets(arena, unit, arena.resolved.cards[h.key]).some(t => t.id === target.id))
                .sort((a, b) => cardPipCost(arena.resolved.cards[b.key]) - cardPipCost(arena.resolved.cards[a.key]))[0];
            if (attack) return { seq: attack.seq, key: attack.key, targetId: target.id, reason: 'command_focus' };
        }
    }

    // The rescue prompt can inspect the same legal options without running
    // the autonomous policy, spending a card or advancing the random stream.
    if(commandOnly)return null;
    // --- 2. Autonomous Human-IQ Board Reading (no player command required!) ---
    // 2a. Emergency triage heal when hero or any teammate is below 55% HP
    const injuredTeam = [...arena.sides.near]
        .filter(u => isAlive(u) && u.maxHp > 0 && (u.hp / u.maxHp) < 0.55)
        .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
    if (injuredTeam.length) {
        const urgentTarget = injuredTeam[0];
        const emergencyHeal = castable.find(h => {
            const card = arena.resolved.cards[h.key];
            return isHealCard(card) && validTargets(arena, unit, card).some(t => t.id === urgentTarget.id);
        });
        if (emergencyHeal) {
            return { seq: emergencyHeal.seq, key: emergencyHeal.key, targetId: urgentTarget.id, reason: 'emergency_heal' };
        }
    }

    // 2b. Proactive shield when enemy is charged/dangerous and hero is unshielded
    if (hero && isAlive(hero) && !unitHasPositiveShield(arena, hero)) {
        const heroHpRatio = hero.maxHp > 0 ? hero.hp / hero.maxHp : 1;
        if (enemyLooksDangerous(arena) || heroHpRatio < 0.72) {
            const shieldPick = castable.find(h => {
                const card = arena.resolved.cards[h.key];
                return isProtectionCard(arena, card) && validTargets(arena, unit, card).some(t => t.id === hero.id);
            });
            if (shieldPick) {
                return { seq: shieldPick.seq, key: shieldPick.key, targetId: hero.id, reason: 'proactive_shield' };
            }
        }
    }

    // 2c. Smart lethal finisher on a weakened enemy (avoid wasting buffs when enemy can be finished cleanly)
    const weakEnemy = [...livingEnemies].filter(e => e.hp <= 115).sort((a, b) => a.hp - b.hp)[0];
    if (weakEnemy) {
        const finisher = castable
            .filter(h => {
                const card = arena.resolved.cards[h.key];
                return isAttackCard(card) && validTargets(arena, unit, card).some(t => t.id === weakEnemy.id);
            })
            .sort((a, b) => cardPipCost(arena.resolved.cards[b.key]) - cardPipCost(arena.resolved.cards[a.key]))[0];
        if (finisher) {
            return { seq: finisher.seq, key: finisher.key, targetId: weakEnemy.id, reason: 'finisher' };
        }
    }

    // 2d. Proactive blade/charm setup when hero has pips ready for a big hit
    const heroPips = hero ? (hero.pips?.normal || 0) + (hero.pips?.power || 0) * 2 : 0;
    if (hero && isAlive(hero) && heroPips >= 2) {
        const bladePick = castable.find(h => {
            const card = arena.resolved.cards[h.key];
            return isBoostCard(arena, card, hero.school) && validTargets(arena, unit, card).some(t => t.id === hero.id);
        });
        if (bladePick) {
            return { seq: bladePick.seq, key: bladePick.key, targetId: hero.id, reason: 'blade_setup' };
        }
    }

    // 2e. Fallback to ReasoningBot — with MagicHaqi Trap Etiquette guard!
    const botPick = new ReasoningBot().pick(arena, unit, { periodicsApplied: true });
    if (botPick?.key && hero && isAlive(hero)) {
        const card = arena.resolved.cards[botPick.key];
        const target = botPick.targetId ? arena.unitsById?.[botPick.targetId] : livingEnemies[0];
        if (wouldWasteHeroTrap(arena, unit, card, target, hero)) {
            // Try a helpful non-popping alternative: boost hero, shield hero, or hit a different un-trapped enemy
            const safeBoost = castable.find(h => {
                const c = arena.resolved.cards[h.key];
                return isBoostCard(arena, c, hero.school) && validTargets(arena, unit, c).some(t => t.id === hero.id);
            });
            if (safeBoost) return { seq: safeBoost.seq, key: safeBoost.key, targetId: hero.id, reason: 'preserve_trap' };

            const safeShield = castable.find(h => {
                const c = arena.resolved.cards[h.key];
                return isProtectionCard(arena, c) && validTargets(arena, unit, c).some(t => t.id === hero.id);
            });
            if (safeShield) return { seq: safeShield.seq, key: safeShield.key, targetId: hero.id, reason: 'preserve_trap' };

            const otherEnemy = livingEnemies.find(e => e.id !== target?.id && !wouldWasteHeroTrap(arena, unit, card, e, hero));
            if (otherEnemy && validTargets(arena, unit, card).some(t => t.id === otherEnemy.id)) {
                return { ...botPick, targetId: otherEnemy.id, reason: 'preserve_trap' };
            }

            const paidAttack = castable
                .filter(h => {
                    const c = arena.resolved.cards[h.key];
                    return isAttackCard(c) && !wouldWasteHeroTrap(arena, unit, c, target, hero) && validTargets(arena, unit, c).some(t => t.id === target?.id);
                })
                .sort((a, b) => cardPipCost(arena.resolved.cards[b.key]) - cardPipCost(arena.resolved.cards[a.key]))[0];
            if (paidAttack) return { seq: paidAttack.seq, key: paidAttack.key, targetId: target.id, reason: 'preserve_trap' };
        }
    }
    return botPick;
}

/** Classify a completed or chosen ally play into a human-friendly tactical commentary tag. */
export function diagnoseAllyPlay(arena, unit, pick) {
    if (!arena || !unit || !pick) return null;
    if (pick.reason) return pick.reason;
    const card = pick.key ? arena.resolved?.cards?.[pick.key] : null;
    if (!card) return null;
    if (isHealCard(card)) return 'emergency_heal';
    if (isProtectionCard(arena, card)) return 'proactive_shield';
    if (isBoostCard(arena, card, arena.sides?.near?.[0]?.school)) return 'blade_setup';
    return null;
}
