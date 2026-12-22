import {chatSupportPreview} from './battle_chat_core.js';

// A one-round order for the scripted scout only. No changes to card costs,
// damage or initiative. A human pilot and a replay retain their own picks.
export function stormLesson(battle) {
    return battle?.openingCooperationVersion === 1 &&
        battle.monsterTemplates?.some(m => m.id === 'storm-scout' && m.openingTrainingVersion);
}

export function stormChoices(battle) {
    if (!stormLesson(battle) || battle.finished || battle.turn > 12 || battle.sides.near[0].hp <= 0 ||
        !battle.sides.near.slice(1).some(u => u.hp > 0)) return null;
    const canAttack = chatSupportPreview(battle,'attack').reason === 'ready';
    const canHelp = chatSupportPreview(battle,'help').reason === 'ready';
    const canBoost = chatSupportPreview(battle,'charge').reason === 'ready';
    return {canAttack, cover:canHelp ? '先治疗或护盾' : canBoost ? '帮我强化' : '保留伙伴的牌'};
}

export function stormReport(battle) {
    if (!stormLesson(battle) || !battle.finished || battle.winner !== 'near') return '';
    const hit = battle.events?.some(e => e.type === 'damage' && e.amount > 0 && e.turn <= 12 && e.turn % 3 === 0 &&
        battle.sides.far.some(unit => unit.id === e.caster) && battle.sides.near.some(unit => unit.id === e.target));
    if (hit) return '扛住了风暴的重击，伙伴们可以回营了！';
    if (battle.turn < 3) return '重击还没来得及出手，你们就赢了！';
    return '风暴的重击没能伤到你们！';
}

// Use consumed wards from the saved tactics journal, never the requested order.
// The emblem is a souvenir, independent of the quest reward and chosen color.
export function stormEmblem(battle, pending) {
    if (!stormLesson(battle) || !battle.finished || battle.winner !== 'near' || pending?.encounterId !== 'storm-scout') return null;
    if (battle.turn < 3) return 'bolt';
    if (pending.tactics?.shield > 0) return 'shield';
    return 'star';
}

export function stormMemento(emblem) {
    if (emblem === 'bolt') return '我们抢在重击前赢了！把闪电纹挂到灯上吧。';
    if (emblem === 'shield') return '护盾帮我们挡过攻击！给灯挂上盾牌纹吧。';
    if (emblem === 'star') return '穿过风暴啦！把星星挂到灯上，给伙伴指路吧。';
    return '风停啦。路口还黑着，我们点一盏什么颜色的灯？';
}
