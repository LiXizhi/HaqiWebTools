import { castBlockedFeedback, readyFieldAttack } from './adventure_cast_feedback_core.js';
// Resolve a UI swipe using the existing casting/target rules; never guess a target.
import { selectableCards } from './combat_unit_core.js';
import { validTargets } from './combat_arena_core.js';
import { runeCardsInHand } from './combat_pve_core.js';

export function resolveHandSwipe(battle, hand, discarded=[]) {
    if(!battle||battle.finished||!hand)return null;
    const hero=battle.sides.near[0];
    if(![...selectableCards(hero),...runeCardsInHand(battle)].some(h=>h.seq===hand.seq&&h.key===hand.key&&h.runeId===hand.runeId))return null;
    const card=battle.resolved.cards[hand.key];
    if(discarded.includes(hand.seq))return {message:'这张卡牌已弃掉'};
    const feedback=castBlockedFeedback(hero,card,battle.resolved);
    if(feedback)return {message:feedback.message,feedback};
    const targets=validTargets(battle,hero,card);
    if(targets.length!==1)return {message:targets.length?'请选择施法目标':'当前没有可用的施法目标'};
    return {decision:{...hand,targetId:targets[0].id,discardSeqs:[...discarded]}};
}

// A second way to select a real card, never a deal, a free cast or a new
// decision type. Use the same affordability and target checks as the hand.
export function fieldHandBackup(battle, playerHand, petHand) {
    if (battle.mode !== 'pve' || battle.finished || battle.redMushroom || battle.tacticsField ||
        battle.localHumans || battle.localHumanIds?.length ||
        (battle.tacticalEncounter && battle.tacticalEncounter.id !== 'elite')) return null;
    const hero = battle.sides.near[0], { cards, wards } = battle.resolved;
    const readyTargets = card => castBlockedFeedback(hero, card, battle.resolved) ? [] : validTargets(battle, hero, card);
    const attack = h => readyFieldAttack(battle, h);
    if (playerHand.some(attack)) return null;
    const cost = h => Number(cards[h.key].pipcost);
    const pet = petHand.filter(attack).sort((a,b) => cost(a) - cost(b))[0];
    if (pet) return { hand:pet, pet:true, badge:'宠物接力' };

    // Setting a free trap or ward can save a turn. Don't highlight a
    // duplicate effect or recommend a card without a matching live target.
    for (const h of playerHand) {
        const card = cards[h.key];
        if (card?.type !== 'Wards' || cost(h) !== 0) continue;
        const id = Number(card.params?.wards), bonus = Number(wards?.[id]?.boost_damage);
        if (!bonus) continue;
        const fresh = readyTargets(card).some(u => (u.side === hero.side) === (bonus < 0) &&
            !u.wards.some(w => Number(w.id ?? w) % 1000 === id % 1000));
        if (fresh) return { hand:h, pet:false, badge:bonus > 0 ? '零费设陷' : '零费防护' };
    }
    return null;
}
