// combat_card_targeting_core.js — 卡牌目标类型判定与期望伤害/治疗数值读取（纯核心，无状态）。

/** card_server.lua L1246-1263 GetNumericalValueFromSection：数字或 "600p"（每费） */
export function numericFromSection(section, realcost) {
    if (section === undefined || section === null || section === '') return 0;
    const n = Number(section);
    if (!Number.isNaN(n)) return n;
    const m = /^(\d+)p$/.exec(String(section).trim());
    if (m) return Number(m[1]) * (realcost || 0);
    return 0;
}

export function splitCardList(str) {
    if (str === undefined || str === null) return [];
    return String(str).split(',').map(s => s.trim()).filter(s => s !== '');
}

/** 卡牌目标类型：hostile（默认） / friendly / self / all */
export function cardTargetKind(card) {
    const t = card.type;
    if (card.target) return card.target;
    if (/^Single(Heal|Cleanse|Stealth|Guardian)|^Area(Heal|Cleanse|Ward|Absorb|Charm|PowerPipBoost)|^Absorb|^Charms$|^Wards$|^StandingWards$|^ReflectionShield$|^GainPips$|^Revive$|^HoT$|^SymmetryWards$/.test(t)) {
        // AreaCharm 在数据中实际是敌方减益（weakness），特殊处理
        if (t === 'AreaCharm') return 'hostile';
        return 'friendly';
    }
    // CatchPet targets the mob (card_server.lua L2388). It is resolved by the PvE catch rune, not a generic handler.
    if (/^(Global|Stance|MiniAura|Pass|Fizzle|PickPet)$/.test(t)) return 'self';
    if (t === 'ArenaAttack') return 'all';
    return 'hostile';
}

export function isAreaCard(card) {
    return /^Area|^Arena|^DoT$/.test(card.type) || card.type === 'Global';
}

export function isAttackCard(card) {
    return /Attack|^DoT$|^DOTAttack/.test(card.type) && card.type !== 'Fizzle';
}

export function isHealCard(card) {
    return /Heal|^HoT$|^Revive$/.test(card.type);
}

export function canTargetStealth(card, target) {
    return !target.stealth || /area|arena|singleheal/i.test(card.key);
}

export function randomDamageRepeatRange(card) {
    const randomTimes = card.params?.random_times;
    if (!randomTimes) return null;
    const repeat = /(\d+)\s*,\s*(\d+)/.exec(String(randomTimes));
    return repeat ? [Number(repeat[1]), Number(repeat[2])] : null;
}

function baseDamage(card, repeats, cost = Math.abs(card.pipcost), dotCost = card.pipcost < 0 ? 1 : cost) {
    const p = card.params || {};
    let v = 0;
    if (p.damage_min !== undefined) {
        v = (numericFromSection(p.damage_min, cost) + numericFromSection(p.damage_max, cost)) / 2;
        v *= repeats;
    }
    for (const d of splitCardList(p.dots)) v += Math.abs(numericFromSection(d, dotCost)) || 0;
    return v;
}

/** 历史策略使用的伤害估计，保留固定段数。 */
export function expectedBaseDamage(card) {
    // 历史策略将 X 费的直接伤害按最大费用、持续伤害按 1 点估算。
    return baseDamage(card, Number(card.params?.times) || 1);
}

function scalesWithPips(card, values) {
    if (!(card.pipcost < 0)) return false;
    const effects = values.filter(value => value != null && value !== '' && Number(value) !== 0);
    return effects.length > 0 && effects.every(value => /^\d+p$/.test(String(value).trim()));
}

/** 命中后、未考虑目标属性的伤害预览。 */
export function previewBaseDamage(card) {
    const p = card.params || {};
    const repeat = randomDamageRepeatRange(card);
    const repeats = repeat ? (repeat[0] + repeat[1]) / 2 : Number(p.times) || 1;
    const perPip = scalesWithPips(card, [p.damage_min, p.damage_max, ...splitCardList(p.dots)]);
    const cost = perPip ? 1 : Math.abs(card.pipcost);
    return { amount: baseDamage(card, repeats, cost, cost), perPip };
}

function baseHeal(card, cost, hots) {
    const p = card.params || {};
    let v = 0;
    if (p.heal_min !== undefined) {
        v += (numericFromSection(p.heal_min, cost) + numericFromSection(p.heal_max, cost)) / 2;
    }
    return v + hots;
}

/** 命中后、未考虑战斗修正及目标缺血量的治疗预览。 */
export function previewBaseHeal(card) {
    const p = card.params || {};
    const hots = splitCardList(p.hots);
    const perPip = scalesWithPips(card, [p.heal_min, p.heal_max, ...hots]);
    const cost = perPip ? 1 : Math.abs(card.pipcost);
    const hotTotal = hots.reduce((sum, hot) => sum + numericFromSection(hot, cost), 0);
    return { amount: baseHeal(card, cost, hotTotal), perPip };
}

/** X 费的按点吸收显示每点数值，固定吸收显示每个目标的基础值。 */
export function previewBaseAbsorb(card) {
    const p = card.params || {};
    const perPip = scalesWithPips(card, [p.absorb_pts]);
    const amount = card.type === 'Absorb_Adv'
        ? Number(p.base_absorb_pts || 0)
        : numericFromSection(p.absorb_pts, perPip ? 1 : Math.abs(card.pipcost));
    return { amount, perPip };
}

/** 历史策略把吸收计入防护收益。 */
export function expectedBaseHeal(card) {
    const p = card.params || {};
    const cost = Math.abs(card.pipcost);
    const hots = splitCardList(p.hots).reduce((sum, hot) => sum + (Number(hot) || 0), 0);
    return baseHeal(card, cost, hots) + numericFromSection(p.absorb_pts, cost);
}
