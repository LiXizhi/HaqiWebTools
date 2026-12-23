import {SCHOOL_NAMES} from '../../adventure_quests_core.js';
import {battleUnitDisplayName} from '../../battle_unit_labels.js';
import {fill, tr} from '../../locale_runtime.js';

// These are the two actual wards in the puppet duel. The trigger depends on
// the school of the damage, not the school of the card that laid the trap.
export function puppetTrap(battle, id) {
    if (battle.islandScene !== 'puppet' || battle.angusHelpVersion !== 2 || !id) return null;
    return trapInfo(battle, id);
}

// The equipped fire card can be learned before the puppet quest. A loan
// must never appear just because its definition is in the shared dataset.
export function fireTrapInHand(battle) {
    const id = battle.resolved.cards.Fire_FireDamageTrap?.params?.wards;
    return id ? trapInfo(battle, id) : null;
}

function trapInfo(battle, id) {
    const {cards, wards} = battle.resolved;
    const ward = wards?.[id];
    if (!(ward?.boost_damage > 0)) return null;
    const fire = Number(cards.Fire_FireDamageTrap?.params.wards) === Number(id);
    const shared = Number(cards.Death_GlobalDamageTrap?.params.wards) === Number(id);
    if (!fire && !shared) return null;
    const value = Number(ward.boost_damage);
    const name = tr(fire ? '烈火陷阱' : '合力设陷');
    const label = fill(ward.school === 'fire' ? '火系+{value}%' : '全系+{value}%', {value}).text;
    const detail = fill(ward.school === 'fire'
        ? '下次火系伤害加 {value}%，队友也能触发。'
        : '下次任意系伤害加 {value}%，队友也能触发。', {value}).text;
    const trigger = fill(ward.school === 'fire'
        ? '只等火伤 +{value}%'
        : '下次任意伤害 +{value}%', {value}).text;
    const lesson = fill('下次火伤 +{value}%，队友也算。其他系不消耗。', {value}).text;
    return {value, name, label, detail, trigger, lesson:fire ? lesson : detail};
}

// Refer only to an actual hit on this target, never to a teammate's
// private deck or predicted actions. A missed attack is not an example.
export function trapExamples(battle, enemy) {
    const hits = new Map();
    for (const e of battle.events || []) {
        if (e.turn !== battle.turn - 1 || e.type !== 'damage' || e.target !== enemy.id ||
            !(e.amount > 0) || !SCHOOL_NAMES[e.school] ||
            e.label === 'reflection' || e.sourceType === 'reflection') continue;
        const ally = battle.sides.near.slice(1).find(u => u.id === e.caster && u.hp > 0);
        if (!ally) continue;
        // Keep the latest example per ally, in hit order. The damage
        // school can differ from the caster's school and from the card.
        hits.delete(ally.id);
        hits.set(ally.id, {who:battleUnitDisplayName(battle, ally), school:e.school});
    }
    return [...hits.values()];
}

export function trapChoiceCue(battle, enemy) {
    const last = trapExamples(battle, enemy).at(-1);
    if (last) {
        const {who, school} = last;
        if (school === 'fire') return fill('若{who}再打火伤，烈火加得多。拿不准就选合力。', {who}).text;
        return fill('若{who}再用{school}攻击，选合力。等火伤选烈火。', {who, school:tr(SCHOOL_NAMES[school])}).text;
    }
    return tr('等火伤选烈火，下一击属性不确定就选合力。');
}

// Examples describe eligibility, not simultaneous bonuses. A teammate
// who healed or missed last turn has no confirmed hit to illustrate.
export function trapMatchLabels(battle, enemy) {
    return trapExamples(battle, enemy).map(({who, school}) => ({
        fire:school === 'fire',
        text:fill(school === 'fire' ? '{who}·{school} → 两种' : '{who}·{school} → 合力',
            {who, school:tr(SCHOOL_NAMES[school])}).text,
    }));
}

export function puppetMoveEffect(battle, card) {
    const ward = battle.resolved.wards?.[card.params.wards];
    if (!ward) return fill('基础{value}', {value:card.params.damage_min}).text;
    return puppetTrap(battle, card.params.wards)?.label || fill('减伤{value}%', {value:-ward.boost_damage}).text;
}

export function puppetTriggerText(battle, event) {
    const trap = puppetTrap(battle, event.id);
    const unit = battle.unitsById[event.caster];
    if (!trap || unit?.side !== 'near' || battle.unitsById[event.target]?.side !== 'far') return '';
    const who = unit === battle.sides.near[0] ? tr('你') : battleUnitDisplayName(battle, unit);
    return fill('{who}触发{trap} +{value}%', {who, trap:trap.name, value:trap.value}).text;
}

export function puppetReceipts(battle, turn) {
    const triggers = battle.tacticalEncounter?.trapTriggers || [];
    return triggers.filter(e => turn === undefined || e.turn === turn).map(e => {
        const text = puppetTriggerText(battle, e);
        return text && fill('第{turn}回合 · {text}', {turn:e.turn, text}).text;
    }).filter(Boolean);
}
