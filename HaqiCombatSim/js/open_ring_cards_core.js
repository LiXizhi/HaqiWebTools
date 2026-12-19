// open_ring_cards_core.js — Pure curated first-30-min bonus combo card pack per school & voluntary bilingual golden chant enchantment (+12%).
import { hashSeed } from './rng_core.js';

/**
 * Iconic, visually exciting 0-3 pip native kids spells loaned into open-ring battles
 * during the first 30 minutes (heroLevel <= 5) so players immediately feel MagicHaqi's
 * tactical combo depth (blade/shield/trap + 2-pip signature + 3-pip summon/ultimate)
 * without altering saved decks or breaking original chapter progression.
 */
export const OPEN_RING_BONUS_PACKS = Object.freeze({
    fire: Object.freeze([
        { key: 'Fire_FireDamageBlade', count: 1 },
        { key: 'Ice_GlobalShield', count: 1 },
        { key: 'Fire_SingleAttackWithDOT_Level2', count: 1 },
        { key: 'Fire_SingleAttackWithDOT_Level3', count: 1 },
    ]),
    ice: Object.freeze([
        { key: 'Ice_IceDamageBlade', count: 1 },
        { key: 'Ice_GlobalShield', count: 1 },
        { key: 'Ice_SingleAttack_Level2', count: 1 },
        { key: 'Ice_SingleAttack_Level3', count: 1 },
    ]),
    storm: Object.freeze([
        { key: 'Storm_StormDamageBlade', count: 1 },
        { key: 'Ice_GlobalShield', count: 1 },
        { key: 'Storm_SingleAttack_Level2', count: 1 },
        { key: 'Storm_SingleAttack_Level3', count: 1 },
    ]),
    life: Object.freeze([
        { key: 'Life_LifeDamageBlade', count: 1 },
        { key: 'Life_SingleHealWithHOT_Level1', count: 1 },
        { key: 'Life_SingleAttack_Level2', count: 1 },
        { key: 'Life_SingleAttack_Level3', count: 1 },
    ]),
    death: Object.freeze([
        { key: 'Death_DeathDamageBlade', count: 1 },
        { key: 'Ice_GlobalShield', count: 1 },
        { key: 'Death_SingleAttackWithLifeTap_Level2', count: 1 },
        { key: 'Death_SingleAttack_Level3', count: 1 },
    ]),
});

/** Flashy showcase cards mixed into ambient open-ring AI decks so outside spectating looks thrilling. */
export const OPEN_RING_SHOWCASE_CARDS = Object.freeze({
    fire: Object.freeze(['Fire_SingleAttackWithDOT_Level2', 'Fire_SingleAttackWithDOT_Level3', 'Fire_FireDamageBlade']),
    ice: Object.freeze(['Ice_SingleAttack_Level2', 'Ice_SingleAttack_Level3', 'Ice_GlobalShield']),
    storm: Object.freeze(['Storm_SingleAttack_Level2', 'Storm_SingleAttack_Level3', 'Storm_StormDamageBlade']),
    life: Object.freeze(['Life_SingleAttack_Level2', 'Life_SingleAttack_Level3', 'Life_SingleHealWithHOT_Level1']),
    death: Object.freeze(['Death_SingleAttackWithLifeTap_Level2', 'Death_SingleAttack_Level3', 'Death_DeathDamageBlade']),
});

/** Return the curated native bonus cards for an open-ring battle (filtered by cards present in resolved dataset). */
export function openRingBonusCards(school = 'fire', cards = {}, { heroLevel = 1, maxBonusLevel = 5 } = {}) {
    if (heroLevel > maxBonusLevel) return [];
    const list = OPEN_RING_BONUS_PACKS[school] || OPEN_RING_BONUS_PACKS.fire;
    return list.filter(row => row && cards[row.key]).map(row => ({ key: row.key, count: row.count || 1 }));
}

/**
 * Natural, kid-friendly everyday & magic English/Chinese chant phrases printed on selected cards
 * for voluntary golden enchantment (+12% quality upgrade). Strictly zero emojis.
 */
const CHANT_BANK = Object.freeze({
    fire: [
        { en: 'The soup is too hot!', enHint: '这碗汤太烫啦！', zh: '红红的火光！', zhHint: 'hónghóng de huǒguāng · Bright red flame!', wordsEn: ['soup', 'hot'], wordsZh: ['火', '光'] },
        { en: 'Light up the sky!', enHint: '点亮整片天空！', zh: '烈火照亮天空！', zhHint: 'lièhuǒ zhàoliàng tiānkōng · Fire lights the sky!', wordsEn: ['light', 'sky'], wordsZh: ['烈火', '天空'] },
        { en: 'Sunny day, warm flame!', enHint: '晴朗一天，温暖火焰！', zh: '温暖的太阳真耀眼！', zhHint: 'wēnnuǎn de tàiyáng · Warm shining sun!', wordsEn: ['sunny', 'warm', 'flame'], wordsZh: ['温暖', '太阳'] },
        { en: 'Fire phoenix, fly high!', enHint: '火凤凰，高高飞起！', zh: '火凤飞上云端！', zhHint: 'huǒfèng fēi shàng yúnduān · Phoenix flies high!', wordsEn: ['fire', 'fly', 'high'], wordsZh: ['飞', '云'] },
    ],
    ice: [
        { en: 'Watch out for the ice!', enHint: '小心脚下的冰块！', zh: '清清的冰雪护盾！', zhHint: 'bīngxuě hùdùn · Cool ice shield!', wordsEn: ['watch', 'ice'], wordsZh: ['冰', '护盾'] },
        { en: 'Put on a warm coat!', enHint: '快穿上暖和的外套！', zh: '下雪啦，注意保暖！', zhHint: 'xiàxuě la · It is snowing, stay warm!', wordsEn: ['warm', 'coat'], wordsZh: ['雪', '保暖'] },
        { en: 'Strong shield, block it!', enHint: '坚固护盾，挡住它！', zh: '冰霜结界保护大家！', zhHint: 'bīngshuāng jiéjiè · Frost barrier protects us!', wordsEn: ['strong', 'shield', 'block'], wordsZh: ['保护', '大家'] },
        { en: 'Cold wind, freeze now!', enHint: '寒风吹来，瞬间冰封！', zh: '寒风呼呼吹过来！', zhHint: 'hánfēng chuī guòlái · Cold wind blows!', wordsEn: ['cold', 'wind', 'freeze'], wordsZh: ['寒风', '吹'] },
    ],
    storm: [
        { en: 'Bring an umbrella today!', enHint: '今天记得带把雨伞！', zh: '大雨来啦，快带伞！', zhHint: 'dàyǔ lái la · Big rain, bring an umbrella!', wordsEn: ['bring', 'umbrella', 'today'], wordsZh: ['雨', '伞'] },
        { en: 'Fast as lightning!', enHint: '像闪电一样快！', zh: '闪电一瞬间劈下！', zhHint: 'shǎndiàn pīxià · Lightning strikes fast!', wordsEn: ['fast', 'lightning'], wordsZh: ['闪电', '快'] },
        { en: 'Big storm is coming!', enHint: '大风暴要来啦！', zh: '乌云里藏着雷声！', zhHint: 'wūyún léishēng · Thunder inside dark clouds!', wordsEn: ['big', 'storm', 'coming'], wordsZh: ['云', '雷'] },
        { en: 'Sparkling sky, strike now!', enHint: '闪耀夜空，立刻出击！', zh: '风起云涌，全力出招！', zhHint: 'fēngqǐ yúnyǒng · Rising storm, full power!', wordsEn: ['sky', 'strike', 'now'], wordsZh: ['风', '云'] },
    ],
    life: [
        { en: 'Water the green flowers!', enHint: '给绿叶和花朵浇浇水！', zh: '嫩芽在阳光下长大！', zhHint: 'nènyá zhǎngdà · Green sprouts grow in the sun!', wordsEn: ['water', 'green', 'flowers'], wordsZh: ['阳光', '长大'] },
        { en: 'Take a deep breath!', enHint: '深呼吸，稳住状态！', zh: '森林微风让人好舒服！', zhHint: 'sēnlín wēifēng · Forest breeze feels great!', wordsEn: ['deep', 'breath'], wordsZh: ['森林', '舒服'] },
        { en: 'Fresh fruit and sweet tea!', enHint: '新鲜水果配甜甜的茶！', zh: '喝口花茶恢复精神！', zhHint: 'huīfù jīngshén · Drink floral tea to recover!', wordsEn: ['fresh', 'fruit', 'sweet'], wordsZh: ['恢复', '精神'] },
        { en: 'Healing light, help my friend!', enHint: '治愈之光，帮帮我的朋友！', zh: '生命之光照亮伙伴！', zhHint: 'shēngmìng zhī guāng · Light of life heals friends!', wordsEn: ['healing', 'light', 'friend'], wordsZh: ['生命', '伙伴'] },
    ],
    death: [
        { en: 'Check the secret map!', enHint: '快看看那张神秘地图！', zh: '星空下藏着神秘线索！', zhHint: 'shénmì xiànsuǒ · Secret clues under the stars!', wordsEn: ['check', 'secret', 'map'], wordsZh: ['星空', '神秘'] },
        { en: 'Brave heart in the dark!', enHint: '在黑夜里保持勇敢！', zh: '点亮提灯穿过夜色！', zhHint: 'diǎnliàng tídēng · Light the lantern in the night!', wordsEn: ['brave', 'heart', 'dark'], wordsZh: ['勇敢', '夜'] },
        { en: 'Shadow power, return to me!', enHint: '暗影能量回到我身边！', zh: '暗影力量为我所用！', zhHint: 'ànyǐng lìliàng · Shadow power at my command!', wordsEn: ['shadow', 'power', 'return'], wordsZh: ['力量', '暗影'] },
        { en: 'Smart plan, smooth win!', enHint: '聪明计划，稳稳获胜！', zh: '看准时机一举拿下！', zhHint: 'kànzhǔn shíjī · Spot the right timing!', wordsEn: ['smart', 'plan', 'win'], wordsZh: ['时机', '赢'] },
    ],
});

/** Pick a deterministic, card-matched bilingual chant phrase for voluntary golden card enchantment. */
export function cardChantFor(card, { seq = 0, lang = 'en' } = {}) {
    if (!card) return null;
    const school = card.spellSchool || card.school || 'fire';
    const list = CHANT_BANK[school] || CHANT_BANK.fire;
    const idx = hashSeed(`${card.key || 'card'}:${seq}`) % list.length;
    const row = list[idx];
    const isZh = lang === 'zh';
    return {
        text: isZh ? row.zh : row.en,
        hint: isZh ? row.zhHint : row.enHint,
        voiceLocale: isZh ? 'zh-CN' : 'en-US',
        words: isZh ? row.wordsZh : row.wordsEn,
    };
}

/**
 * Apply gentle +12% golden enchantment scaling to a cloned card definition at cast time.
 * Never mutates combat_formulas_core.js or the base dataset card.
 */
export function applyGoldenEnchantToCard(card, boostPct = 12) {
    if (!card || !(boostPct > 0)) return card;
    const factor = 1 + boostPct / 100;
    const next = structuredClone(card);
    const p = next.params;
    if (!p) return next;
    const scaleNum = value => (Number.isFinite(Number(value)) && Number(value) > 0 ? Math.round(Number(value) * factor) : value);
    if (p.damage_min !== undefined) p.damage_min = scaleNum(p.damage_min);
    if (p.damage_max !== undefined) p.damage_max = scaleNum(p.damage_max);
    if (p.heal_min !== undefined) p.heal_min = scaleNum(p.heal_min);
    if (p.heal_max !== undefined) p.heal_max = scaleNum(p.heal_max);
    if (typeof p.dots === 'string' && p.dots) {
        p.dots = p.dots.split(',').map(v => scaleNum(v.trim())).join(',');
    } else if (Number.isFinite(Number(p.dots)) && Number(p.dots) > 0) {
        p.dots = scaleNum(p.dots);
    }
    if (typeof p.hots === 'string' && p.hots) {
        p.hots = p.hots.split(',').map(v => scaleNum(v.trim())).join(',');
    } else if (Number.isFinite(Number(p.hots)) && Number(p.hots) > 0) {
        p.hots = scaleNum(p.hots);
    }
    if (Number.isFinite(Number(p.absorb)) && Number(p.absorb) > 0) {
        p.absorb = scaleNum(p.absorb);
    }
    return next;
}

// Borrow native low-cost cards for this encounter only. Social snapshots sometimes
// contain exclusively late-game spells, leaving both AI and visitors idle for turns.
export function ringPartnerOpening(school,cards,healer=false) {
    const first={fire:'Fire_SingleAttackWithDOT_Level1',ice:'Ice_SingleAttack_Level1',
        storm:'Storm_SingleAttack_Level1',death:'Death_SingleAttack_Level1',life:'Life_SingleAttack_Level1'};
    return [first[school],'Ice_GlobalShield',(school==='life'||healer)?'Life_SingleHealWithHOT_Level1':null]
        .filter(key=>key && cards[key]).map(key=>({key,count:1}));
}
