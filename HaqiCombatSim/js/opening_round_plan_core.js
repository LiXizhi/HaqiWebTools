import {chatSupportPreview} from './battle_chat_core.js';
import {stormLesson} from './storm_lesson_core.js';

// A suggestion for the next call, never a cast. The next turn's normal ring
// logic rechecks the hand, target and any changes earlier in the action order.
export function openingRoundPlans(battle, playingTurn) {
    const island = battle?.openWorldRing?.encounterId?.startsWith('island:fire:');
    const lesson = battle?.openingCooperationVersion === 1 && battle.monsterTemplates?.some(m => m.openingTrainingVersion);
    if (!battle?.openWorldRing || (!lesson && !island) || battle.finished ||
        !Number.isInteger(playingTurn) || playingTurn < 1 || playingTurn > 12 ||
        battle.turn !== playingTurn + 1 || battle.localHumans || battle.localHumanIds?.length ||
        battle.sides.near[0].hp <= 0 || !battle.sides.near.slice(1).some(u => u.hp > 0)) return [];
    const orders = [];
    if (chatSupportPreview(battle,'attack').reason === 'ready') orders.push('focus');
    const help = chatSupportPreview(battle,'help');
    const boost = chatSupportPreview(battle,'charge').responses.some(p => battle.resolved.cards[p.key]?.type === 'Charms');
    if (stormLesson(battle)) {
        if (help.responses.length || boost) orders.push('cover');
    } else if (chatSupportPreview(battle,'heal').reason === 'ready') orders.push('heal');
    else if (help.responses.length) orders.push('shield');
    else if (boost) orders.push('combo');
    return orders;
}
