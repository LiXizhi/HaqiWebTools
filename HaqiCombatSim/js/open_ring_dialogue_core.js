// open_ring_dialogue_core.js — Bilingual squadmate dialogue selection, anti-repeat ring buffer & forgiving command parser.
import { speechCode } from './locale_core.js';
import { WORD_LANGUAGES, wordLanguage, normalizeWord } from './word_lexicon_core.js';
import { createRng, hashSeed } from './rng_core.js';

export const OPEN_RING_COMMANDS = Object.freeze([
    {
        id: 'heal',
        intent: 'heal',
        ja: '回復して！',
        ko: '치료해 줘!',
        homeHint: '下次入阵，受伤了我来治疗。',
        en: 'Heal me!',
        hint: '给我加血',
        zh: '给我加血！',
        pinyin: 'gěi wǒ jiāxuè',
        practice: { en: 'heal', zh: '血', ja: '回復', ko: '치료해' },
    },
    {
        id: 'shield',
        intent: 'shield',
        ja: '守って！',
        ko: '지켜 줘!',
        homeHint: '下次入阵，我先给你加护盾。',
        en: 'Shield up!',
        hint: '开启护盾',
        zh: '开启护盾！',
        pinyin: 'kāiqǐ hùdùn',
        practice: { en: 'shield', zh: '开', ja: '守って', ko: '지켜' },
    },
    {
        id: 'focus',
        intent: 'focus',
        ja: '一緒に攻撃！',
        ko: '같이 공격!',
        homeHint: '下次入阵，我们一起集火。',
        en: 'Hit together!',
        hint: '一起集火',
        zh: '一起进攻！',
        pinyin: 'yìqǐ jìngōng',
        practice: { en: 'hit', zh: '进攻', ja: '攻撃', ko: '공격' },
    },
    {
        id: 'combo',
        intent: 'combo',
        ja: '今だ、コンボ！',
        ko: '지금 콤보!',
        en: 'Combo now!',
        hint: '大招配合',
        zh: '准备配合！',
        pinyin: 'zhǔnbèi pèihé',
        practice: { en: 'now', zh: '配合', ja: '今', ko: '지금' },
    },
    {
        id: 'cheer',
        intent: 'cheer',
        ja: '見事な魔法！',
        ko: '마법 최고!',
        en: 'Nice spell!',
        hint: '好帅的魔法',
        zh: '好帅的魔法！',
        pinyin: 'hǎo shuài de mófǎ',
        practice: { en: 'nice', zh: '好', ja: '見事', ko: '최고' },
    },
]);

export function ringCommandHint(cmd,lang,translate) {
    const hint = translate(cmd.hint);
    return lang === 'zh' ? cmd.pinyin + ' · ' + hint : hint;
}

export function ringCommandLanguage(target) {
    const lang = wordLanguage(String(target || '').toLowerCase());
    return WORD_LANGUAGES.includes(lang) ? lang : 'en';
}

export function resolveOpenRingLanguage(save) {
    const lang = ringCommandLanguage(save?.languageLearning?.target);
    return { lang, voiceLocale: speechCode(lang) };
}

// Whitespace varies across speech engines. Only a full target phrase earns
// practice credit, even when a synonym is enough to direct the squad.
const phraseKey = text => normalizeWord(text).replace(/[\p{P}\s]/gu, '');
export function spokenCommandWord(cmd, lang, text) {
    return cmd?.[lang] && phraseKey(text) === phraseKey(cmd[lang]) ? cmd.practice[lang] : null;
}

const phrases = new Map(OPEN_RING_COMMANDS.flatMap(cmd =>
    WORD_LANGUAGES.map(lang => [phraseKey(cmd[lang]), cmd])));

/** Forgiving parser for spoken or typed tactical commands (English keywords, Chinese, and pinyin). Never fails harshly. */
export function parseOpenRingCommand(transcript = '') {
    const text = String(transcript || '').trim().toLowerCase();
    if (!text) return null;
    const exact = phrases.get(phraseKey(text));
    if (exact) return exact;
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

// Spoken lines are independent of the interface language. Some older
// English/Chinese exchanges have a shorter gloss for the opposite direction.
export function peerLine(row, lang, native) {
    const spoken = WORD_LANGUAGES.includes(lang) ? lang : 'en';
    const fallback = spoken === 'zh' ? 'en' : 'zh';
    const gloss = native !== spoken && WORD_LANGUAGES.includes(native) ? native : fallback;
    const hint = gloss === fallback ? row[spoken + 'Hint'] ?? row[gloss] : row[gloss];
    return {text:row[spoken], hint, voiceLocale:speechCode(spoken)};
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
    native = null,
    recentIds = [],
    antiRepeatWindow = 12,
    rng = null,
    seed = 1,
} = {}) {
    // Explicit pairs must not fall back to an unrelated voice or hint.
    // Ambient callers without a pair can still use the English bank.
    const spoken = native != null || bank?.[lang]?.[slot]?.length ? lang : 'en';
    const pool = bank?.[spoken]?.[slot];
    if (!Array.isArray(pool) || !pool.length) return null;

    const byTag = tag ? pool.filter(row => row.tag === tag) : pool;
    // An older bank has school-based lines only. Never announce a heal
    // for an attack just because the caster belongs to the Life school.
    if (slot === 'ambient_cast' && tag && !byTag.length) return null;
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

    const line = localizedRingLine(chosen, spoken, native);
    if (!line) return null;
    recentIds.push(chosen.id);
    while (recentIds.length > Math.max(1, antiRepeatWindow)) recentIds.shift();
    return line;
}

// Keep the same utterance across a settings change without another roll
// or a new entry in the recent-line history. Language IDs need not align.
export function translateAmbientCast(bank, cue, lang, native) {
    const row = cue && bank?.[lang]?.ambient_cast?.find(r => r.cue === cue);
    return row ? localizedRingLine(row, lang, native) : null;
}

function localizedRingLine(chosen, spoken, native) {
    // The original hint is Chinese, or pinyin + English for Chinese speech.
    const defaultHint = spoken === 'zh' ? 'en' : 'zh';
    const translated = WORD_LANGUAGES.includes(native) && native !== spoken && native !== defaultHint;
    const hint = translated ? chosen.hints?.[native] : chosen.hint;
    if (native != null && !hint) return null;

    return {
        id: chosen.id,
        ...(chosen.cue && {cue:chosen.cue}),
        text: chosen.text,
        hint: hint || '',
        words: Array.isArray(chosen.words) ? [...chosen.words] : [],
        voiceLocale: speechCode(spoken),
    };
}
