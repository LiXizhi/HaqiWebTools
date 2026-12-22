// Read-only operation guidance for the opening lessons; never selects or plays a card.
import {examShield} from './camp_deck_coach_core.js';
import { castBlockedMessage } from './adventure_cast_feedback_core.js';
import { validTargets } from './combat_arena_core.js';
import { cardTargetKind, isAttackCard } from './combat_cards_core.js';
import * as U from './combat_unit_core.js';

import { SCHOOL_NAMES } from './adventure_quests_core.js';
import { openingEnemyIntentInfo } from './opening_training_core.js';
import { chatSupportPreview } from './battle_chat_core.js';

function schoolBlade(battle, hero, card) {
    const charm = card?.type === 'Charms' && battle.resolved.charms?.[card.params?.charms];
    return charm?.school === hero.school && Number(charm.boost_damage) > 0 ? charm : null;
}

function schoolTrap(battle, hero, id) {
    const ward = battle.resolved.wards?.[id];
    return ward?.school === hero.school && Number(ward.boost_damage) > 0 ? ward : null;
}

// Advise only on legal, visible plays. No hand sorting or simulated rolls here.
function openingChoice(battle, hero, entries, ring, planned) {
    const cards = entries.map(entry => battle.resolved.cards[entry.key]);
    const attacks = cards.filter(card => ['SingleAttack', 'SingleAttackWithDOT'].includes(card.type) && card.params?.damage_school === hero.school);
    const small = attacks.some(card => Number(card.pipcost) === 0);
    const big = attacks.some(card => Number(card.pipcost) > 0);
    const blade = cards.some(card => schoolBlade(battle, hero, card));
    const armed = hero.charms?.some(id => {
        const charm = battle.resolved.charms?.[id];
        return charm?.school === hero.school && Number(charm.boost_damage) > 0;
    });
    const foes = battle.sides.far.filter(U.isAlive);
    const trapped = foes.length === 1 && foes[0].wards?.some(ward => schoolTrap(battle, hero, ward.id));
    const trap = cards.some(card => card.type === 'Wards' && schoolTrap(battle, hero, card.params?.wards));
    if (battle.examOpening && battle.turn===1) {
        const index=cards.findIndex(card=>card.type==='Wards'&&schoolTrap(battle,hero,card.params?.wards));
        const shield=cards.findIndex(card=>examShield(card,battle.resolved));
        if(shield>=0&&(battle.examPlan==='shield'||index<0))
            return {step:'card',seq:entries[shield].seq,badge:'保护',text:'对手会吸血。护住自己或伙伴，减少它的恢复。'};
        if(index>=0)return {step:'card',seq:entries[index].seq,badge:'埋伏',text:'先放陷阱，下一次同系攻击更重。'};
    }
    const intent = openingEnemyIntentInfo(battle);
    if (!armed && !trapped) {
        const example = cooperationExample(battle, entries, intent, big);
        if (example) return example;
    }
    if (intent?.kind === 'guard' && !armed) {
        if (blade && chatSupportPreview(battle, 'attack').responses.length) return '① 可以先强化自己，喊伙伴进攻破盾。';
        if (small && big) return '① 小招能破盾，把大招留到下一回合。';
    }
    if (!planned && intent?.kind === 'charge' && battle.turn === 2 && foes.length === 1 &&
        battle.monsterTemplates[0].id === 'fire-scout' && chatSupportPreview(battle, 'heal').responses.length &&
        chatSupportPreview(battle, 'attack').responses.length) return ring
            ? '① 点「配合」，喊伙伴加血或一起进攻。'
            : '① 点“伙伴配合”，让伙伴加血或继续进攻。';
    if (armed && trapped && attacks.length) return '① 强化和陷阱都在，同系攻击会一起触发。';
    if ((armed && trap && !trapped) || (trapped && blade && !armed)) return '① 可以叠加强化和陷阱，也可以现在出手。';
    if (trapped && attacks.length) return '① 陷阱只用一次，谁先打中同系魔法谁受益。';
    if (armed && small && big) return '① 强化只用一次，小招也会消耗它。';
    if (armed && attacks.length) return '① 你的下一张同系攻击有强化。';
    if (blade && attacks.length) return '① 直接出招，或先给下一击加成。';
    return '① 先选一张亮着的牌，再选择施法目标。';
}

// Mark one legal example on the first turn. Later, let the player choose
// without a marker unless they passed without asking anyone to attack.
function cooperationExample(battle, entries, intent, big) {
    if (battle.openingCooperationVersion !== 1) return null;
    const previous = battle.lastDecision;
    const command = previous?.squadIntent?.intent ?? previous?.squadIntent;
    const skipped = previous?.pass && previous.chatRequest !== 'attack' && !['focus', 'combo'].includes(command);
    if (battle.turn !== 1 && !skipped) return null;
    const attacks = entries.filter(entry => isAttackCard(battle.resolved.cards[entry.key]));
    if (!attacks.length) return null;
    const partner = chatSupportPreview(battle, 'attack').responses.length > 0;
    const small = attacks.find(entry => Number(battle.resolved.cards[entry.key].pipcost) === 0);
    if (small && (partner || big) && intent?.kind === 'guard') {
        return { step: 'card', seq: small.seq, badge: '破盾', text: partner
            ? '① 小招能破盾，伙伴可以接着打。'
            : '① 小招能破盾，把大招留到下一回合。' };
    }
    const text = !partner ? '① 点「出击」牌，再点亮起的对手。'
        : skipped ? '① 只跳过，伙伴不会主动进攻。试试「出击」。'
        : '① 点「出击」牌，再点对手。伙伴也能进攻。';
    return { step: 'card', seq: attacks[0].seq, badge: '出击', text };
}

export function openingTurnGuidance({ battle, hero, selected, visibleHand = [], discarded = [], animating = false, ring = false, planned = false }) {
    if ((!battle?.monsterTemplates?.some(monster => monster.openingTrainingVersion) && !battle?.examOpening) || battle.finished || animating || !hero) return null;
    if (!U.isAlive(hero)) return { step: 'watch', text: '你已倒下，伙伴还在战斗。可以观看，也可以撤退。' };
    if (hero.stunned || hero.freezeRounds > 0) return { step: 'pass', text: '这一回合暂时无法行动。点“跳过本回合”，继续观察对手。' };
    const available = entry => {
        const card = battle.resolved.cards[entry.key];
        return !discarded.includes(entry.seq) && U.canCast(hero, card, battle.resolved) && validTargets(battle, hero, card).length > 0;
    };
    if (selected) {
        const card = battle.resolved.cards[selected.key];
        const blocked = castBlockedMessage(hero, card, battle.resolved);
        if (blocked) return { step: 'blocked', text: blocked };
        if (discarded.includes(selected.seq)) return { step: 'blocked', text: '这张牌已准备弃掉。点“重新选择”，换一张牌。' };
        const targets = validTargets(battle, hero, card);
        if (!targets.length) return { step: 'blocked', text: '这张牌没有可选目标。点“重新选择”，换一张牌。' };
        const blade = schoolBlade(battle, hero, card);
        if (blade && targets.some(target => target.id === hero.id)) {
            return { step: 'target', text: `② 点自己，下一次${SCHOOL_NAMES[hero.school]}攻击 +${blade.boost_damage}%。` };
        }
        const trap = card.type === 'Wards' && schoolTrap(battle, hero, card.params?.wards);
        if (trap && targets.every(target => target.side !== hero.side)) {
            return { step: 'target', text: `② 点对手，谁先用${SCHOOL_NAMES[hero.school]}攻击，谁就加 ${trap.boost_damage}%。` };
        }
        const kind = cardTargetKind(card);
        const text = kind === 'all'
            ? '② 点亮起的角色，确认施放群体魔法。'
            : targets.every(target => target.id === hero.id)
              ? '② 点自己施法，也可以点“对自己施法”。'
              : kind === 'friendly'
                ? '② 点亮起的自己或伙伴，给它施法。'
                : '② 点亮起的对手出招。选错牌可以重新选择。';
        return { step: 'target', text };
    }
    const playable = visibleHand.filter(available);
    if (playable.length) {
        const choice = openingChoice(battle, hero, playable, ring, planned);
        return typeof choice === 'string' ? { step: 'card', text: choice } : choice;
    }
    const otherHand = [...U.cardsInHand(hero), ...U.petCardsInHand(hero)].filter(entry => !visibleHand.some(visible => visible.seq === entry.seq));
    if (otherHand.some(available)) return { step: 'switch', text: '这一页暂时没有能用的牌。切换玩家手牌或宠物卡，也可以跳过本回合。' };
    return { step: 'pass', text: '暂时没有能用的牌。点“跳过本回合”，等下一回合再选。' };
}
