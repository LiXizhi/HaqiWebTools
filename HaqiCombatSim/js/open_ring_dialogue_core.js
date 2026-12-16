// open_ring_dialogue_core.js — Bilingual squadmate dialogue selection, anti-repeat ring buffer & forgiving command parser.
import { createRng, hashSeed } from './rng_core.js';

export const OPEN_RING_COMMANDS = Object.freeze([
    {
        id: 'heal',
        intent: 'heal',
        en: 'Heal me!',
        enHint: '给我加血',
        zh: '给我加血！',
        zhHint: 'gěi wǒ jiāxuè · Heal me!',
        words: { en: ['heal', 'help'], zh: ['加血'] },
    },
    {
        id: 'shield',
        intent: 'shield',
        en: 'Shield up!',
        enHint: '开启护盾',
        zh: '开启护盾！',
        zhHint: 'kāiqǐ hùdùn · Shield up!',
        words: { en: ['shield', 'protect'], zh: ['护盾'] },
    },
    {
        id: 'focus',
        intent: 'focus',
        en: 'Hit together!',
        enHint: '一起集火',
        zh: '一起进攻！',
        zhHint: 'yìqǐ jìngōng · Hit together!',
        words: { en: ['hit', 'together', 'attack'], zh: ['一起', '进攻'] },
    },
    {
        id: 'combo',
        intent: 'combo',
        en: 'Combo now!',
        enHint: '大招配合',
        zh: '准备配合！',
        zhHint: 'zhǔnbèi pèihé · Combo now!',
        words: { en: ['combo', 'ready'], zh: ['配合'] },
    },
    {
        id: 'cheer',
        intent: 'cheer',
        en: 'Nice spell!',
        enHint: '好帅的魔法',
        zh: '好帅的魔法！',
        zhHint: 'hǎo shuài de mófǎ · Nice spell!',
        words: { en: ['nice', 'spell'], zh: ['魔法'] },
    },
]);

/** Resolve target foreign language for open-ring AI squadmates (defaults to natural English per user confirmation). */
export function resolveOpenRingLanguage(save) {
    const raw = save?.languageLearning?.target || 'en';
    const normalized = String(raw).toLowerCase();
    if (normalized === 'zh' || normalized === 'zh-cn') {
        return { lang: 'zh', voiceLocale: 'zh-CN' };
    }
    return { lang: 'en', voiceLocale: 'en-US' };
}

/** Forgiving parser for spoken or typed tactical commands (English keywords, Chinese, and pinyin). Never fails harshly. */
export function parseOpenRingCommand(transcript = '') {
    const text = String(transcript || '').trim().toLowerCase();
    if (!text) return null;
    if (/\b(heal|help|cure|hp|low|save|medicine)\b|加血|治疗|救命|救我|jia\s*xue|jiu/.test(text)) {
        return OPEN_RING_COMMANDS.find(c => c.id === 'heal');
    }
    if (/\b(shield|block|guard|protect|defend|defense|ice)\b|护盾|盾|保护|挡|hu\s*dun|dun/.test(text)) {
        return OPEN_RING_COMMANDS.find(c => c.id === 'shield');
    }
    if (/\b(hit|attack|focus|fire|left|right|strike|together|go)\b|进攻|集火|一起打|攻击|打它|jin\s*gong|yi\s*qi/.test(text)) {
        return OPEN_RING_COMMANDS.find(c => c.id === 'focus');
    }
    if (/\b(combo|boost|power|big|super|blade|magic)\b|连招|配合|大招|放大|pei\s*he/.test(text)) {
        return OPEN_RING_COMMANDS.find(c => c.id === 'combo');
    }
    if (/\b(nice|cool|awesome|great|good|wow|whoa|thanks|thank)\b|漂亮|厉害|谢谢|太帅|加油|xie\s*xie|jia\s*you/.test(text)) {
        return OPEN_RING_COMMANDS.find(c => c.id === 'cheer');
    }
    return null;
}

/**
 * Pick a persona-matched bilingual line from the corpus using an anti-repetition ring buffer.
 * Mutates `recentIds` in place (or returns updated array when omitted).
 */
export function pickRingLine(bank, {
    slot,
    school = 'any',
    tag = null,
    lang = 'en',
    recentIds = [],
    antiRepeatWindow = 12,
    rng = null,
    seed = 1,
} = {}) {
    const langPack = bank?.[lang] || bank?.en;
    const pool = langPack?.[slot];
    if (!Array.isArray(pool) || !pool.length) return null;

    const byTag = tag ? pool.filter(row => row.tag === tag) : pool;
    const taggedPool = byTag.length ? byTag : pool;
    const bySchool = school && school !== 'any'
        ? taggedPool.filter(row => row.school === school || row.school === 'any')
        : taggedPool;
    const candidates = bySchool.length ? bySchool : taggedPool;

    const recentSet = new Set(recentIds);
    const fresh = candidates.filter(row => !recentSet.has(row.id));
    const exactSchoolFresh = school && school !== 'any' ? fresh.filter(row => row.school === school) : [];
    const finalPool = exactSchoolFresh.length ? exactSchoolFresh : fresh.length ? fresh : candidates;

    const picker = rng || createRng(hashSeed(`${seed}:${slot}:${school}:${tag || ''}:${recentIds.length}`));
    const chosen = finalPool[picker.int(0, finalPool.length - 1)];
    if (!chosen) return null;

    recentIds.push(chosen.id);
    while (recentIds.length > Math.max(1, antiRepeatWindow)) recentIds.shift();

    return {
        id: chosen.id,
        text: chosen.text,
        hint: chosen.hint || '',
        words: Array.isArray(chosen.words) ? [...chosen.words] : [],
        voiceLocale: lang === 'zh' ? 'zh-CN' : 'en-US',
    };
}
