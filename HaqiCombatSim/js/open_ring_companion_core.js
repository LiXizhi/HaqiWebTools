// open_ring_companion_core.js — Pure human-like persona memory, post-battle dialogue, natural intent parsing & island co-op activity planner.
import { createRng, hashSeed } from './rng_core.js';
import { fishingSpot } from './adventure_fishing_spot_core.js';
import { walkable, distance } from './adventure_world_core.js';
import { assignPeerVibe } from './open_ring_quest_core.js';

export const COMPANION_PERSONAS = Object.freeze({
    life: {
        trait: '暖心治愈搭子',
        enStyle: 'warm',
        favActivity: 'fish',
        phraseOfDay: { en: 'Take a deep breath!', zh: '深呼吸，稳住节奏！', words: ['breath', 'deep'] },
    },
    ice: {
        trait: '稳重战术队长',
        enStyle: 'calm',
        favActivity: 'hunt',
        phraseOfDay: { en: 'Stay sharp, partner!', zh: '保持警惕，搭档！', words: ['sharp', 'partner'] },
    },
    storm: {
        trait: '热血冲锋玩伴',
        enStyle: 'hyped',
        favActivity: 'jump',
        phraseOfDay: { en: 'Let us go big!', zh: '来一波大的！', words: ['big', 'go'] },
    },
    fire: {
        trait: '元气冒险搭档',
        enStyle: 'playful',
        favActivity: 'hunt',
        phraseOfDay: { en: 'You are on fire!', zh: '你今天状态火热！', words: ['fire'] },
    },
    death: {
        trait: '冷静策略伙伴',
        enStyle: 'cool',
        favActivity: 'explore',
        phraseOfDay: { en: 'Smart move, friend.', zh: '很聪明的一步，朋友。', words: ['smart', 'move', 'friend'] },
    },
});

export function companionPersona(school = 'life') {
    return COMPANION_PERSONAS[school] || COMPANION_PERSONAS.life;
}

const INTENT_RULES = [
    { id: 'learn_phrase', patterns: [/\bteach\b/i, /\benglish\b/i, /\bword\b/i, /\bphrase\b/i, /\bpractice\b/i, /\bspeak\b/i, /\bhow\s*do\s*(u|you)\s*say\b/i, /教我|英语|外语|短语|单词|练口语|怎么说/i] },
    { id: 'boss', patterns: [/\bboss\b/i, /\bexam\b/i, /\bstrongest\b/i, /\bshadow\s*exam\b/i, /\blife\s*scout\b/i, /打\s*boss|挑战\s*boss|主线\s*boss|强敌|最终考核|死亡侦察兵|生命侦察兵|要不要挑战/i] },
    { id: 'quest', patterns: [/\bquest\b/i, /\bmission\b/i, /\bmain\s*story\b/i, /\bstory\b/i, /\bnext\s*step\b/i, /主线|任务|接下来做什么|下一步|剧情|去哪交/i] },
    { id: 'fish', patterns: [/\bfish/i, /\bwater\b/i, /\bocean\b/i, /\bsea\b/i, /钓鱼|钓会儿|海边|水边|diaoyu/i] },
    { id: 'hunt', patterns: [/\bfight\b/i, /\bbattle\b/i, /\bmonster/i, /\bmore\b/i, /\bnext\b/i, /\battack\b/i, /打怪|再打|开战|挑战|继续打|法阵|打.{0,4}怪|下.{0,2}只怪|dagua/i] },
    { id: 'jump', patterns: [/\bdance\b/i, /\bjump\b/i, /\bhop\b/i, /\bparty\b/i, /\bcelebrate/i, /\bplay\b/i, /跳舞|跳一跳|庆祝|一起跳|玩一下|tiaowu/i] },
    { id: 'explore', patterns: [/\bexplore/i, /\bwalk\b/i, /\blook\s*around/i, /\btour\b/i, /逛逛|探索|走走|看一看|去哪/i] },
    { id: 'pet', patterns: [/\bpet\b/i, /\bdragon\b/i, /\bcute\b/i, /宠物|抱抱龙|小绿龙|可爱/i] },
    { id: 'magic', patterns: [/\bmagic\b/i, /\bspell\b/i, /\bcard\b/i, /\bschool\b/i, /\bheal\b/i, /\bshield\b/i, /\bcombo\b/i, /魔法|卡牌|学系|技能|配卡|连招/i] },
    { id: 'tired', patterns: [/\btired\b/i, /\brest\b/i, /\bbreak\b/i, /\bsleepy\b/i, /累了|休息|歇会儿/i] },
    { id: 'bored', patterns: [/\bbored\b/i, /\bnothing\s*to\s*do\b/i, /无聊|干嘛呢|没意思/i] },
    { id: 'scared', patterns: [/\bscared\b/i, /\bhard\b/i, /\bafraid\b/i, /\blose\b/i, /害怕|打不过|好难|怂/i] },
    { id: 'laugh', patterns: [/^\s*(haha+|lol+|lmao|hehe|xd)\b/i, /哈哈|笑死|好玩/i] },
    { id: 'clap', patterns: [/\bhigh\s*five/i, /\bclap\b/i, /\bcheer\b/i, /\bgood\s*job/i, /\bawesome\b/i, /\bcool\b/i, /\bnice\b/i, /\bthank/i, /\bty\b/i, /击掌|鼓掌|厉害|太棒|谢谢|真帅|你好聪明/i] },
    { id: 'greet', patterns: [/^\s*(hi|hello|hey|yo|sup|morning|evening)\b/i, /你好|嗨|哈喽|早上好|晚上好|在吗/i] },
];

/** Classify natural free-text player input (English, Chinese, or Pinyin) into a conversational & co-op intent. */
export function parseCompanionIntent(text = '') {
    const raw = String(text || '').trim();
    if (!raw) return 'idle';
    for (const rule of INTENT_RULES) {
        if (rule.patterns.some(re => re.test(raw))) return rule.id;
    }
    return 'chat';
}

/** Extract clean English/Chinese words from player chat input to feed WordTree local practice. */
export function extractPracticedWords(text = '', lang = 'en') {
    const raw = String(text || '').trim();
    if (!raw) return [];
    if (lang === 'zh') {
        const matches = raw.match(/[\u4e00-\u9fff]{2,4}/g) || [];
        return [...new Set(matches)].slice(0, 3);
    }
    const stop = new Set(['the', 'and', 'for', 'you', 'are', 'was', 'can', 'let', 'this', 'that', 'with', 'have', 'want']);
    const matches = (raw.toLowerCase().match(/[a-z]{3,14}/g) || []).filter(w => !stop.has(w));
    return [...new Set(matches)].slice(0, 3);
}

/** Build a natural, human-like post-battle remark right when returning to the island together. */
export function buildSquadGreeting({ partner, memory = {}, lang = 'en', won = true, questCtx = null }) {
    const monster = memory.lastMonsterName || '那只怪';
    const wins = memory.winsTogether || 0;
    const bossCn = questCtx?.bossName || '';
    const bossEn = questCtx?.bossEn || '';
    const nextCn = (questCtx?.aheadMonsterName && questCtx.aheadMonsterName !== monster)
        ? questCtx.aheadMonsterName
        : (questCtx?.currentMonsterName && questCtx.currentMonsterName !== monster ? questCtx.currentMonsterName : '');
    const nextEn = (questCtx?.aheadMonsterName && questCtx.aheadMonsterName !== monster)
        ? questCtx.aheadMonsterEn
        : (questCtx?.currentMonsterName && questCtx.currentMonsterName !== monster ? questCtx.currentMonsterEn : '');
    if (lang === 'zh') {
        if (!won) {
            return {
                text: `好吧${monster}打人真有点疼哈哈，等下回满血再去！`,
                hint: `ok that guy hit hard lol, rematch after we heal?`,
                voiceLocale: 'zh-CN',
            };
        }
        if (bossCn && wins >= 2) {
            return {
                text: `连赢 ${wins} 场啦！要不要去试试打${bossCn}？`,
                hint: `${wins} wins already! wanna go try ${bossEn}?`,
                voiceLocale: 'zh-CN',
            };
        }
        if (nextCn) {
            return {
                text: `哈哈赢啦！下个要不要去打${nextCn}？`,
                hint: `nice!! wanna try ${nextEn} next?`,
                voiceLocale: 'zh-CN',
            };
        }
        return wins >= 2
            ? {
                text: `连赢 ${wins} 场啦哈哈，接下来想去钓鱼还是再打？`,
                hint: `${wins} wins in a row haha, fish or fight next?`,
                voiceLocale: 'zh-CN',
            }
            : {
                text: `刚刚打得真爽哈哈，接下来干嘛去？`,
                hint: `that was fun haha, what should we do next?`,
                voiceLocale: 'zh-CN',
            };
    }
    if (!won) {
        return {
            text: `oof that was close haha, rematch after we heal?`,
            hint: `差一点哈哈，回口血一会儿再报仇？`,
            voiceLocale: 'en-US',
        };
    }
    if (bossEn && wins >= 2) {
        return {
            text: `${wins} wins already haha! wanna go try ${bossEn}?`,
            hint: `连赢 ${wins} 场啦哈哈！要不要去试试打${bossCn}？`,
            voiceLocale: 'en-US',
        };
    }
    if (questCtx?.turnInReady && questCtx?.targetNpc?.name && bossEn) {
        return {
            text: `oh we finished it! talk to ${questCtx.targetNpc.name} or try ${bossEn}?`,
            hint: `任务达标啦！先找${questCtx.targetNpc.name}还是去打${bossCn}？`,
            voiceLocale: 'en-US',
        };
    }
    if (nextEn) {
        return {
            text: `nice!! wanna go try ${nextEn} next?`,
            hint: `漂亮！下个要不要去打${nextCn}？`,
            voiceLocale: 'en-US',
        };
    }
    if (bossEn) {
        return {
            text: `gg!! feel like trying ${bossEn} next?`,
            hint: `打得漂亮！接下来要不要试试打${bossCn}？`,
            voiceLocale: 'en-US',
        };
    }
    if (wins >= 2) {
        return {
            text: `${wins} wins in a row haha! wanna fish or find another fight?`,
            hint: `连赢 ${wins} 场啦哈哈！去钓鱼还是再打一场？`,
            voiceLocale: 'en-US',
        };
    }
    return {
        text: `gg! that was fun haha, what next?`,
        hint: `打得漂亮哈哈，接下来干嘛去？`,
        voiceLocale: 'en-US',
    };
}

/** Natural kid-like quick reply bubbles shown inside the companion chat drawer. */
export function companionQuickReplies(lang = 'en', questCtx = null) {
    const bossCn = questCtx?.bossName || '';
    const bossEn = questCtx?.bossEn || '';
    const questTitle = questCtx?.questTitle || '';
    if (lang === 'zh') {
        const list = [];
        if (bossCn) list.push({ label: `要不要一起去打${bossCn}？`, hint: `wanna fight ${bossEn}?` });
        if (questTitle) list.push({ label: '你现在做到哪个主线啦？', hint: `当前主线：${questTitle}` });
        list.push(
            { label: '要不要去海边钓会儿鱼？', hint: 'wanna go fish?' },
            { label: '教我一句好玩的中文！', hint: 'teach me a fun phrase!' },
        );
        if (!bossCn) list.push({ label: '一起跳两下哈哈', hint: 'jump with me haha' });
        if (!questTitle) list.push({ label: '再去打一只怪？', hint: 'another fight?' });
        return list.slice(0, 4);
    }
    const list = [];
    if (bossEn) list.push({ label: `Wanna fight ${bossEn}?`, hint: `要不要去打${bossCn}？` });
    if (questTitle) list.push({ label: 'What quest are you on?', hint: `当前主线：${questTitle}` });
    list.push(
        { label: 'Wanna go fish?', hint: '要不要去海边钓鱼？' },
        { label: 'How do you say that in English?', hint: '教我一句好玩的英语' },
    );
    if (!bossEn) list.push({ label: 'Jump with me haha!', hint: '一起跳两下哈哈' });
    if (!questTitle) list.push({ label: 'Another fight?', hint: '再去打一场？' });
    return list.slice(0, 4);
}

/** Generate a natural, in-character kid-player bilingual reply + optional world co-op action. */
export function generateCompanionReply({ partner, input = '', memory = {}, lang = 'en', rng = null, questCtx = null }) {
    const school = partner?.school || 'life';
    const persona = companionPersona(school);
    const vibe = assignPeerVibe(partner, hashSeed(`${partner?.id || 'p'}:chat`));
    const intent = parseCompanionIntent(input);
    const pick = arr => arr[Math.floor((rng ? rng.float() : 0) * arr.length) % arr.length];
    const monster = memory.lastMonsterName || '那只怪';
    const wins = memory.winsTogether || 0;
    const isZh = lang === 'zh';
    const voiceLocale = isZh ? 'zh-CN' : 'en-US';
    const practicedWords = extractPracticedWords(input, lang);
    const bossCn = questCtx?.bossName || '大怪';
    const bossEn = questCtx?.bossEn || 'the boss';
    const bossLv = questCtx?.bossLevel >= 5 ? `lv${questCtx.bossLevel} ` : '';
    const bossLvCn = questCtx?.bossLevel >= 5 ? `${questCtx.bossLevel}级` : '';
    const curCn = questCtx?.currentMonsterName || bossCn;
    const curEn = questCtx?.currentMonsterEn || bossEn;
    const nextCn = questCtx?.aheadMonsterName || curCn;
    const nextEn = questCtx?.aheadMonsterEn || curEn;
    const questTitle = questCtx?.questTitle || '主线任务';

    const make = (enText, enHint, zhText, zhHint, action = null, extraWords = []) => ({
        intent,
        action,
        voiceLocale,
        text: isZh ? zhText : enText,
        hint: isZh ? zhHint : enHint,
        words: [...new Set([...practicedWords, ...extraWords])].slice(0, 4),
        quickReplies: companionQuickReplies(lang, questCtx),
    });

    if (intent === 'boss') {
        const byVibe = {
            hyped: [
                `bet!! lets go try ${bossEn}, ill cover u`,
                `走！去干${bossLvCn}${bossCn}，我掩护你`,
            ],
            shy: [
                `wait ${bossEn} is ${bossLv}right? kinda scary haha... ok lets try!`,
                `等等${bossCn}好像${bossLvCn}吧？有点怕哈哈…行，去试试！`,
            ],
            joker: [
                `lol ok lets go poke ${bossEn}, if we lose im blaming my cards`,
                `哈哈走，去惹一下${bossCn}，打不过就怪手牌太差`,
            ],
            chill: [
                `sure, lets head over to ${bossEn}, follow me`,
                `行呀，过去试试打${bossCn}，跟我来`,
            ],
        };
        const [enText, enHint] = byVibe[vibe] || byVibe.chill;
        return make(
            enText,
            enHint,
            enHint,
            enText,
            'boss',
            isZh ? ['挑战', '大怪'] : ['boss', 'fight'],
        );
    }
    if (intent === 'quest') {
        if (questCtx?.turnInReady && questCtx?.targetNpc?.name) {
            return make(
                `oh we finished it! lets walk back to ${questCtx.targetNpc.name}`,
                `咱们做完「${questTitle}」啦，回去找${questCtx.targetNpc.name}交任务吧`,
                `咱们做完「${questTitle}」啦，回去找${questCtx.targetNpc.name}交任务吧`,
                `oh we finished it! lets go back to ${questCtx.targetNpc.name}`,
                'quest',
                isZh ? ['主线', '任务'] : ['quest', 'back'],
            );
        }
        if (questCtx?.hasPendingDefeatGoal && questCtx?.currentEncounter) {
            return make(
                `im on ${curEn} right now too! wanna walk over?`,
                `我也正好在做「${questTitle}」要打${curCn}，一起走过去？`,
                `我也正好在做「${questTitle}」要打${curCn}，一起走过去？`,
                `im on ${curEn} right now too! wanna go?`,
                'quest',
                isZh ? ['主线', '打怪'] : ['quest', 'walk'],
            );
        }
        if (questCtx?.targetNpc?.name) {
            return make(
                `i think ${questCtx.targetNpc.name} has our next step, follow me!`,
                `好像得去找${questCtx.targetNpc.name}推进「${questTitle}」，跟我来！`,
                `好像得去找${questCtx.targetNpc.name}推进「${questTitle}」，跟我来！`,
                `i think ${questCtx.targetNpc.name} has our quest, follow me!`,
                'quest',
                isZh ? ['主线', '青龙'] : ['quest', 'follow'],
            );
        }
        return make(
            `im heading to ${nextEn} next, wanna come with?`,
            `我下个要去打${nextCn}（${questTitle}），一起吗？`,
            `我下个要去打${nextCn}（${questTitle}），一起吗？`,
            `heading to ${nextEn} next, wanna come?`,
            'quest',
            isZh ? ['主线', '任务'] : ['quest', 'next'],
        );
    }

    if (intent === 'fish') {
        return make(
            'ooh yes! lets walk to the water, bet i catch a bigger one haha',
            '好呀好呀！去水边，赌一把谁先钓到大鱼哈哈',
            '好呀！去水边钓鱼，看谁先钓到大鱼哈哈',
            'ooh yes! lets go fish, bet i catch a big one haha',
            'fish',
            isZh ? ['钓鱼'] : ['fish', 'water'],
        );
    }
    if (intent === 'hunt') {
        const huntTargetEn = nextEn !== monster ? nextEn : curEn;
        const huntTargetCn = nextCn !== monster ? nextCn : curCn;
        return make(
            questCtx
                ? `bet, lets go find ${huntTargetEn}`
                : `ok im down, lets go find a fight`,
            questCtx
                ? `走呀，去找${huntTargetCn}打一场`
                : '行呀，前面找场架打去',
            questCtx
                ? `走呀，去找${huntTargetCn}打一场`
                : '走，前面找只怪打打',
            `bet, lets go fight ${huntTargetEn}`,
            'hunt',
            isZh ? ['打怪'] : ['fight', 'find'],
        );
    }
    if (intent === 'jump') {
        return make(
            'haha ok jump on three! 1 2 3!',
            '哈哈行，数到三一起跳！一二三！',
            '哈哈行，数到三一起跳！一二三！',
            'haha ok jump on three! 1 2 3!',
            'jump',
            isZh ? ['一起跳'] : ['jump', 'three'],
        );
    }
    if (intent === 'clap') {
        return make(
            'haha ty!! high five',
            '哈哈谢啦！击个掌',
            '哈哈谢啦！击个掌',
            'haha ty!! high five',
            'clap',
            isZh ? ['击掌'] : ['thanks', 'high'],
        );
    }
    if (intent === 'explore') {
        return make(
            'sure, lets just wander around for a bit',
            '行呀，随便在岛上晃悠一会儿',
            '行呀，随便在岛上晃悠一会儿',
            'sure, lets just wander around for a bit',
            'explore',
            isZh ? ['逛逛'] : ['wander', 'around'],
        );
    }
    if (intent === 'learn_phrase') {
        const phrases = [
            { en: 'oh u can say "watch my back!" when a monster is about to hit u', hint: '快挨打的时候可以说 “watch my back!”（帮我挡一下！）', words: ['watch', 'back'] },
            { en: 'when a fight is super easy we say "piece of cake!" haha', hint: '打得很轻松可以说 “piece of cake!”（小菜一碟哈哈）', words: ['piece', 'cake'] },
            { en: 'if u want a quick heal just yell "heal me pls!" lol', hint: '想让队友奶一口就喊 “heal me pls!” 哈哈', words: ['heal', 'please'] },
            { en: `i always say "${persona.phraseOfDay.en}" right before a big spell`, hint: `我放大招前老爱说 “${persona.phraseOfDay.en}”（${persona.phraseOfDay.zh}）`, words: persona.phraseOfDay.words },
        ];
        const chosen = pick(phrases);
        return make(
            chosen.en,
            chosen.hint,
            `打得轻松可以说“小菜一碟”哈哈，意思就是 piece of cake`,
            'when a fight is easy u can say "xiao cai yi die", means piece of cake haha',
            null,
            chosen.words,
        );
    }
    if (intent === 'pet') {
        return make(
            'omg your little dragon is so round haha, did u feed it already?',
            '天呐你的小抱抱龙圆滚滚的哈哈，刚喂完它吗？',
            '天呐你的小抱抱龙圆滚滚的哈哈，刚喂完它吗？',
            'omg your little dragon is so round haha, did u feed it?',
            'clap',
            isZh ? ['宠物'] : ['dragon', 'round'],
        );
    }
    if (intent === 'magic') {
        const bySchool = {
            life: ['life heals come in so clutch when someone gets crit', '生命系救场超稳的，队友被暴击一口就抬回来'],
            ice: ['ice shield is kinda broken tbh, blocks half the hit', '冰盾说实话挺赖皮的，直接挡一半伤害'],
            storm: ['storm hits like a truck when it actually lands haha', '风暴只要不放空，伤害真的炸哈哈'],
            fire: ['fire burn adds up fast, especially with a blade first', '烈火先垫攻再灼烧，伤害叠得飞快'],
            death: ['shadow steals hp while hitting, i barely ever die lol', '暗影边打边吸血，基本死不了哈哈'],
        };
        const [enLine, zhHint] = bySchool[school] || bySchool.life;
        return make(enLine, zhHint, zhHint, enLine, null, isZh ? ['魔法'] : ['magic', 'spell']);
    }
    if (intent === 'tired') {
        return make(
            'same lol lets just chill on the grass for a sec',
            '我也累了哈哈，在草地上发会儿呆吧',
            '我也累了哈哈，在草地上发会儿呆吧',
            'same lol lets just chill on the grass for a sec',
            null,
            isZh ? ['休息'] : ['chill', 'grass'],
        );
    }
    if (intent === 'bored') {
        return make(
            questCtx?.bossEn
                ? `kinda bored too lol, wanna go poke ${bossEn} or fish?`
                : `same lol wanna go fish or mess with a monster?`,
            questCtx?.bossName
                ? `我也有点无聊哈哈，去惹下${bossCn}还是去钓鱼？`
                : `我也有点无聊哈哈，去钓鱼还是打只怪？`,
            questCtx?.bossName
                ? `我也有点无聊哈哈，去惹下${bossCn}还是去钓鱼？`
                : `我也有点无聊哈哈，去钓鱼还是打只怪？`,
            `kinda bored too lol, wanna go fish or fight?`,
            null,
            isZh ? ['无聊'] : ['bored', 'fish'],
        );
    }
    if (intent === 'scared') {
        return make(
            'dont worry haha if it gets scary ill heal or shield u',
            '别怕哈哈，真要翻车了我给你奶和套盾',
            '别怕哈哈，真要翻车了我给你奶和套盾',
            'dont worry haha ill heal or shield u if it hurts',
            null,
            isZh ? ['别怕'] : ['worry', 'shield'],
        );
    }
    if (intent === 'laugh') {
        return make(
            'haha right?? this island is way more fun with a buddy',
            '哈哈对吧？有人一起玩比自己刷怪好玩多了',
            '哈哈对吧？有人一起玩比自己刷怪好玩多了',
            'haha right?? way more fun with a buddy',
            'clap',
            isZh ? ['哈哈'] : ['haha', 'fun'],
        );
    }
    if (intent === 'greet') {
        return make(
            `yo! im ${partner?.name || 'here'}, where we going?`,
            `嘿！我是${partner?.name || '你搭档'}，咱们往哪走？`,
            `嘿！我是${partner?.name || '你搭档'}，咱们往哪走？`,
            `yo! im ${partner?.name || 'here'}, where we going?`,
            'clap',
            isZh ? ['你好'] : ['hey', 'going'],
        );
    }

    // Natural kid-like casual replies (zero AI-assistant phrasing!)
    const fallbacks = [
        [
            questCtx?.bossEn
                ? `haha wait wanna try ${bossEn} in a bit?`
                : `haha nice, wanna go fish or fight something?`,
            questCtx?.bossName
                ? `哈哈对了，一会儿要不要去试试打${bossCn}？`
                : `哈哈行，一会儿去钓鱼还是打怪？`,
        ],
        [
            wins > 0
                ? `still laughing at how fast we beat ${monster} earlier lol`
                : `honestly walking around with a friend beats grinding solo`,
            wins > 0
                ? `刚才打赢${monster}那把好顺啊哈哈`
                : `说实话找个人一起逛比自己单刷有意思多了`,
        ],
        [
            `oh btw my cards are ready whenever u wanna jump into a ring`,
            `对了我的牌都配好了，你想进法阵随时喊我`,
        ],
    ];
    const [enLine, enHint] = pick(fallbacks);
    return make(enLine, enHint, enHint, enLine, null, []);
}

/** Ambient stroll commentary triggered naturally while walking past real island landmarks together. */
export function pickAmbientStrollLine({ partner, cue = 'idle', lang = 'en', rng = null, questCtx = null }) {
    const pick = arr => arr[Math.floor((rng ? rng.float() : 0) * arr.length) % arr.length];
    const bossEn = questCtx?.bossEn || '';
    const bossCn = questCtx?.bossName || '';
    const curEn = questCtx?.currentMonsterEn || '';
    const curCn = questCtx?.currentMonsterName || '';
    const bank = {
        shore: [
            ['ooh water looks clear, wanna fish for a bit?', '哇水好清，要不要钓会儿鱼？'],
            ['bet theres a huge fish right there', '我赌那边水里肯定有大鱼'],
        ],
        ring: [
            ['oh someone is fighting in that ring, wanna watch?', '哎前面有人在打架，过去看看？'],
            ['wanna jump into that ring or keep walking?', '要踩进那个法阵还是继续逛？'],
            ...(curEn ? [[`hey thats ${curEn} in there, wanna jump in?`, `里面正好在打${curCn}耶，要进去吗？`]] : []),
        ],
        monster: [
            ['careful monster right there, wanna take it?', '小心前面有怪，要上吗？'],
            ...(bossEn
                ? [[`wait wanna go try ${bossEn} together?`, `等等，要不要一起去试试打${bossCn}？`]]
                : [['wanna jump that monster ahead?', '要不要一起把前面那只怪打了？']]),
        ],
        npc: [
            ...(questCtx?.targetNpc?.name
                ? [[`oh ${questCtx.targetNpc.name} is right there, gotta talk to him?`, `哎${questCtx.targetNpc.name}就在前面，要过去对话吗？`]]
                : [['wonder what that npc says', '不知道那个居民会说啥']]),
        ],
        quest_boss: [
            [
                bossEn ? `hey kinda wanna try ${bossEn}, u down?` : 'hey wanna try the boss?',
                bossCn ? `嘿有点想去试试打${bossCn}，你敢吗？` : '嘿要不要去试试打大怪？',
            ],
            [
                curEn ? `u still need ${curEn} right? wanna go?` : 'what are we doing next?',
                curCn ? `你好像还要打${curCn}吧？去不去？` : '咱们接下来去哪呀？',
            ],
        ],
        idle: [
            ['kinda nice just walking around here tbh', '在这岛上瞎逛还挺舒服的'],
            ...(bossEn
                ? [[`think we can beat ${bossEn} right now?`, `你觉得咱俩现在打得过${bossCn}吗？`]]
                : [['my dragon keeps staring at yours haha', '我宠物老盯着你的看哈哈']]),
        ],
    };
    const [enText, enHint] = pick(bank[cue] || bank.idle);
    if (lang === 'zh') {
        return { text: enHint, hint: enText, voiceLocale: 'zh-CN' };
    }
    return { text: enText, hint: enHint, voiceLocale: 'en-US' };
}

/** Locate the nearest reachable island activity target ('boss' | 'quest' | 'hunt' | 'fish' | 'explore') for the squad. */
export function findNearestWorldActivity(world, heroPos, { kind = 'hunt', activeRings = [], questCtx = null } = {}) {
    if (!world || !heroPos) return null;
    const findRingByEncounterId = encId => (activeRings || [])
        .find(r => r && !r.isPlayerRing && r.joinable && !r.battle?.finished && r.encounterId === encId) || null;
    const liveEncounters = (world.encounters || [])
        .filter(e => e && !e.hidden && !e.blocked?.length && !e.legacyOnly && Number.isFinite(e.x) && Number.isFinite(e.y));

    if (kind === 'fish') {
        let best = null;
        let bestDist = Infinity;
        for (let i = 0; i < 12; i++) {
            const angle = (i * Math.PI * 2) / 12;
            const probe = { x: heroPos.x + Math.cos(angle) * 2600, y: heroPos.y + Math.sin(angle) * 2600 };
            const spot = fishingSpot(world, heroPos, probe);
            if (!spot) continue;
            const d = distance(heroPos, spot.shore);
            if (d < bestDist) {
                bestDist = d;
                best = { kind: 'fish', x: spot.shore.x, y: spot.shore.y, shore: spot.shore, water: spot.water };
            }
        }
        return best;
    }
    if (kind === 'boss') {
        const bossEnc = questCtx?.bossEncounter
            ? (liveEncounters.find(e => e.id === questCtx.bossEncounter.id) || questCtx.bossEncounter)
            : [...liveEncounters].sort((a, b) => (b.monster?.level ?? 1) - (a.monster?.level ?? 1))[0];
        if (bossEnc) {
            const bossRing = findRingByEncounterId(bossEnc.id);
            if (bossRing) return { kind: 'ring', x: bossRing.x, y: bossRing.y, ring: bossRing, encounter: bossEnc };
            return { kind: 'encounter', x: bossEnc.x, y: bossEnc.y, encounter: bossEnc };
        }
    }
    if (kind === 'quest') {
        if ((questCtx?.turnInReady || !questCtx?.hasPendingDefeatGoal) && questCtx?.targetNpc) {
            const npc = (world.npcs || []).find(n => String(n.id) === String(questCtx.targetNpc.id)) || questCtx.targetNpc;
            if (npc) {
                const standY = walkable(world, npc.x, npc.y + 36) ? npc.y + 36 : npc.y;
                return { kind: 'npc', x: npc.x, y: standY, npc };
            }
        }
        const qEnc = questCtx?.currentEncounter
            ? (liveEncounters.find(e => e.id === questCtx.currentEncounter.id) || questCtx.currentEncounter)
            : null;
        if (qEnc) {
            const qRing = findRingByEncounterId(qEnc.id);
            if (qRing) return { kind: 'ring', x: qRing.x, y: qRing.y, ring: qRing, encounter: qEnc };
            return { kind: 'encounter', x: qEnc.x, y: qEnc.y, encounter: qEnc };
        }
    }
    if (kind === 'hunt' || kind === 'boss' || kind === 'quest') {
        // Prefer an active joinable ring on the player's questline (ahead or current) before generic nearest
        const preferredIds = [questCtx?.aheadEncounter?.id, questCtx?.currentEncounter?.id, questCtx?.bossEncounter?.id].filter(Boolean);
        for (const pid of preferredIds) {
            const preferredRing = findRingByEncounterId(pid);
            if (preferredRing) return { kind: 'ring', x: preferredRing.x, y: preferredRing.y, ring: preferredRing };
        }
        const joinableRing = (activeRings || [])
            .filter(r => r && !r.isPlayerRing && r.joinable && !r.battle?.finished)
            .sort((a, b) => distance(heroPos, a) - distance(heroPos, b))[0];
        if (joinableRing) {
            return { kind: 'ring', x: joinableRing.x, y: joinableRing.y, ring: joinableRing };
        }
        for (const pid of preferredIds) {
            const preferredMob = liveEncounters.find(e => e.id === pid);
            if (preferredMob) return { kind: 'encounter', x: preferredMob.x, y: preferredMob.y, encounter: preferredMob };
        }
        const mob = liveEncounters.sort((a, b) => distance(heroPos, a) - distance(heroPos, b))[0];
        if (mob) return { kind: 'encounter', x: mob.x, y: mob.y, encounter: mob };
        return null;
    }
    if (kind === 'explore') {
        const npc = (world.npcs || [])
            .filter(n => n && !n.hidden && Number.isFinite(n.x) && Number.isFinite(n.y) && distance(heroPos, n) > 120)
            .sort((a, b) => distance(heroPos, a) - distance(heroPos, b))[0];
        if (npc && walkable(world, npc.x, npc.y + 36)) {
            return { kind: 'npc', x: npc.x, y: npc.y + 36, npc };
        }
        if (npc) return { kind: 'npc', x: npc.x, y: npc.y, npc };
    }
    return null;
}
