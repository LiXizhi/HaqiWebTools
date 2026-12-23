// open_ring_companion_core.js — Pure human-like persona memory, post-battle dialogue, natural intent parsing & island co-op activity planner.
import { peerLine } from './open_ring_dialogue_core.js';
import { normalizeWord } from './word_lexicon_core.js';
import { createRng, hashSeed } from './rng_core.js';
import { fishingSpot } from './adventure_fishing_spot_core.js';
import { walkable, distance } from './adventure_world_core.js';
import { assignPeerVibe, buildQuestAwarePeerLine } from './open_ring_quest_core.js';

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

// Short shared exchanges use the learner's language pair. Keep the spoken
// phrase independent of the UI dictionary (including Chinese as a target).
const CHAT = {
    invite: {zh:'你好！一起组队吗？', en:'Hi! Want to team up?', ja:'こんにちは！一緒に遊ぼう！', ko:'안녕! 같이 팀을 짤까?'},
    welcome: {zh:'你好！我们是队友啦！', en:"Hello! We're a team now!", ja:'こんにちは！もう仲間だね！', ko:'안녕! 이제 우린 한 팀이야!'},
    greet: {zh:'你好！', en:'Hello!', ja:'こんにちは！', ko:'안녕!'},
    jump: {zh:'一起跳吧！', en:'Jump with me!', ja:'一緒にジャンプ！', ko:'같이 점프하자!'},
    greetReply: {zh:'你好！想一起跳吗？', en:'Hi! Want to jump together?', ja:'やっほー！一緒に跳ぶ？', ko:'반가워! 같이 뛸래?'},
    jumpReply: {zh:'一、二、三，跳！', en:'One, two, three, jump!', ja:'いち、に、さん、ジャンプ！', ko:'하나, 둘, 셋, 점프!'},
    won: {zh:'赢啦！一起跳吗？', en:'We won! Want to jump?', ja:'勝ったね！一緒に跳ぶ？', ko:'이겼다! 같이 뛸래?'},
    lost: {zh:'差一点！休息一下吧。', en:'So close! Let’s rest.', ja:'惜しかったね！少し休もう。', ko:'아깝다! 좀 쉬자.'},
    bye: {zh:'待会儿见！', en:'See you later!', ja:'またね！', ko:'또 만나!'},
    boss: {zh:'一起打首领吗？', en:'Fight the boss?', ja:'ボスに挑む？', ko:'보스 잡으러 갈까?'},
    quest: {zh:'一起做任务吗？', en:'Do a quest?', ja:'クエストに行く？', ko:'같이 퀘스트 할까?'},
    fish: {zh:'去钓鱼吗？', en:'Go fishing?', ja:'釣りに行く？', ko:'낚시하러 갈까?'},
    learn_phrase: {zh:'教我一句吧！', en:'Teach me a phrase!', ja:'一言教えて！', ko:'한마디 알려 줘!'},
    clap: {zh:'击个掌吧！', en:'High five!', ja:'ハイタッチ！', ko:'하이 파이브!'},
    hunt: {zh:'再打一场吗？', en:'Another fight?', ja:'もう一戦しよう？', ko:'한 판 더 할까?'},
    bossReply: {zh:'走，我来掩护你！', en:'Let’s go! I’ll cover you!', ja:'行こう！私が守るよ！', ko:'가자! 내가 지켜 줄게!'},
    questReply: {zh:'好，一起去吧！', en:'Sure, let’s go together!', ja:'うん、一緒に行こう！', ko:'좋아, 같이 가자!'},
    fishReply: {zh:'你会钓到什么呢？', en:'What will you catch?', ja:'何が釣れるかな？', ko:'뭐가 잡힐까?'},
    missedPull: {zh:'按金色箭头！', en:'Press the gold arrow!', ja:'金色の矢印を押してね！', ko:'금색 화살표를 눌러 봐!'},
    guidePull: {zh:'我来指方向！', en:"I'll show you!", ja:'方向を教えるね！', ko:'방향을 알려 줄게!'},
    pull_up: {zh:'向上！', en:'Up!', ja:'上！', ko:'위!'},
    pull_right: {zh:'右边！', en:'Right!', ja:'右！', ko:'오른쪽!'},
    pull_down: {zh:'向下！', en:'Down!', ja:'下！', ko:'아래!'},
    pull_left: {zh:'左边！', en:'Left!', ja:'左！', ko:'왼쪽!'},
    ambient_cast: {zh:'看这招！', en:'Watch this!', ja:'見ててね！', ko:'이거 봐!'},
    cheerTogether: {zh:'一起喝彩吗？', en:'Cheer with me?', ja:'一緒に応援しない？', ko:'같이 응원할까?'},
    spectator_cheer: {zh:'加油！', en:'Go team!', ja:'頑張って！', ko:'힘내!'},
    spectator_reply: {zh:'谢谢！一起加油！', en:"Thanks! Let's do this!", ja:'ありがとう！一緒に頑張ろう！', ko:'고마워! 같이 힘내자!'},
    shieldRequest: {zh:'用盾保护我！', en:'Shield me!', ja:'守って！', ko:'지켜 줘!'},
    shieldThanks: {zh:'谢谢你给我加盾！', en:'Thanks for the shield!', ja:'守ってくれてありがとう！', ko:'지켜 줘서 고마워!'},
    helpPick: {zh:'听你的，{card}！', en:'Good call!', ja:'いいね！', ko:'좋은 생각이야!'},
    helpMiss: {zh:'差一点！下次再来。', en:'Almost!', ja:'惜しい！', ko:'아깝다!'},
    catchCheer: {zh:'钓得好！', en:'Nice catch!', ja:'やったね！', ko:'잘 잡았어!'},
    catchAgain: {zh:'钓得好！再来一竿？', en:'Nice catch! One more?', ja:'やったね！もう一回？', ko:'잘 잡았어! 한 번 더?'},
    bigCatchAgain: {zh:'好大呀！再来一竿？', en:'So big! One more?', ja:'大きいね！もう一回？', ko:'크다! 한 번 더?'},
    castAgain: {zh:'再来一竿！', en:'One more!', ja:'もう一回！', ko:'한 번 더!'},
    rest: {zh:'歇会儿吧。', en:"Let's rest.", ja:'休もう。', ko:'쉬자.'},
    learn_phraseReply: {zh:'想夸队友就说「好厉害！」', en:'Try “Great job!” to cheer me on.', ja:'仲間をほめるときは「すごい！」', ko:'친구를 칭찬할 땐 “잘했어!”'},
    clapReply: {zh:'耶！好搭档！', en:'Yay! Great teamwork!', ja:'やった！息ぴったり！', ko:'신난다! 우린 잘 맞아!'},
    huntReply: {zh:'走，去找下一只！', en:'Let’s find another one!', ja:'次の相手を探そう！', ko:'다음 상대를 찾자!'},
    exploreReply: {zh:'一起散步吧！', en:'Let’s take a walk!', ja:'一緒に散歩しよう！', ko:'같이 산책하자!'},
    shore: {zh:'在这里钓鱼吗？', en:'Fish here?', ja:'ここで釣ってみる？', ko:'여기서 낚시할까?'},
    ring: {zh:'要看他们打吗？', en:'Watch the fight?', ja:'戦いを見てみる？', ko:'싸우는 거 볼까?'},
    npc: {zh:'去打个招呼吗？', en:'Shall we say hello?', ja:'あいさつしようか？', ko:'인사하러 갈까?'},
    chat: {zh:'我们接下来玩什么？', en:'What should we play next?', ja:'次は何して遊ぶ？', ko:'다음엔 뭐 하고 놀까?'},
};
const CHAT_WORDS = {
    greet: {zh:'你好', en:'hello', ja:'こんにちは', ko:'안녕'},
    jump: {zh:'跳', en:'jump', ja:'ジャンプ', ko:'점프'},
};
const chatKey = value => normalizeWord(value).trim().replace(/[!?.。]+$/u,'').replace(/\s+/gu,' ');
const chatIntents = new Map(['greet','jump','boss','quest','fish','learn_phrase','clap','hunt']
    .flatMap(id => Object.values(CHAT[id]).map(text => [chatKey(text), id])));

export function companionLine(id, lang, native) {
    return peerLine(CHAT[id], lang, native);
}

function chatChip(intent, lang, native) {
    const {text, hint} = companionLine(intent, lang, native);
    return {label:text, hint, intent};
}

export function companionGreetings(lang, native) {
    return [chatChip('greet', lang, native), chatChip('jump', lang, native)];
}

// A conversational match can be loose. Practice needs the complete displayed
// target, and only the player's own single focus word is ever submitted.
export function typedCompanionWord(text, lang) {
    const key = chatKey(text);
    const id = chatIntents.get(key);
    return CHAT_WORDS[id] && key === chatKey(CHAT[id][lang]) ? CHAT_WORDS[id][lang] : null;
}

const INTENT_RULES = [
    { id: 'greet', patterns: [/^(こんにちは|やっほー|안녕하세요|안녕)[！!。,.、?？\s]*$/u] },
    { id: 'clap', patterns: [/^(すごい|ありがとう|잘했어|고마워)[！!。,.、\s]*$/u] },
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

/** Prefer a whole authored phrase over loose conversational keywords. */
export function parseCompanionIntent(text = '') {
    const raw = String(text || '').trim();
    if (!raw) return 'idle';
    const exact = chatIntents.get(chatKey(raw));
    if (exact) return exact;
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
export function buildSquadGreeting({ partner, memory = {}, lang = 'en', native, won = true, questCtx = null }) {
    if (lang === 'ja' || lang === 'ko') return companionLine(won ? 'won' : 'lost', lang, native);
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
export function companionQuickReplies(lang = 'en', questCtx = null, native) {
    if (lang === 'ja' || lang === 'ko' || native === 'ja' || native === 'ko') {
        return [questCtx?.bossName ? 'boss' : 'clap', questCtx?.questTitle ? 'quest' : 'hunt', 'fish', 'learn_phrase']
            .map(id => chatChip(id, lang, native));
    }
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
        if (!bossCn) list.push(chatChip('clap', lang, native));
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
    if (!bossEn) list.push(chatChip('clap', lang, native));
    if (!questTitle) list.push({ label: 'Another fight?', hint: '再去打一场？' });
    return list.slice(0, 4);
}

/** Generate a natural, in-character kid-player bilingual reply + optional world co-op action. */
export function generateCompanionReply({ partner, input = '', memory = {}, lang = 'en', native, rng = null, questCtx = null }) {
    const intent = parseCompanionIntent(input);
    if (intent === 'greet' || intent === 'jump' || lang === 'ja' || lang === 'ko'
        || native === 'ja' || native === 'ko') {
        const id = intent + 'Reply';
        const action = ['greet','jump','clap','quest','boss','fish','hunt','explore'].includes(intent) ? intent : null;
        return {
            ...companionLine(CHAT[id] ? id : 'chat', lang, native), intent, action,
            quickReplies: companionQuickReplies(lang, questCtx, native),
        };
    }
    const school = partner?.school || 'life';
    const persona = companionPersona(school);
    const vibe = assignPeerVibe(partner, hashSeed(`${partner?.id || 'p'}:chat`));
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
        const {text, hint} = companionLine('fishReply', lang, native);
        return make(text, hint, text, hint, 'fish', isZh ? ['钓鱼'] : ['fish', 'water']);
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

// Pick the meaning once, then read both sides of the same invitation.
// A nearby ring need not contain the monster from the tracked quest.
const STROLL_LINES = {
    shore: [CHAT.shore, {zh:'水里有大鱼吗？', en:'Any big fish here?', ja:'大きな魚、いるかな？', ko:'여기 큰 물고기가 있을까?'}],
    ring: [CHAT.ring, {zh:'一起去看看？', en:'Want to go watch?', ja:'一緒に見に行く？', ko:'같이 보러 갈까?'}],
    monster: [
        {zh:'小心，前面有怪！', en:'Look out! A monster!', ja:'気をつけて！敵だよ！', ko:'조심해! 몬스터야!'},
        {zh:'一起打这只怪吗？', en:'Fight this monster together?', ja:'一緒にこの敵を倒す？', ko:'이 몬스터 같이 잡을까?'},
    ],
    npc: [CHAT.npc, {zh:'去听听看？', en:'Want to hear what they say?', ja:'話を聞いてみる？', ko:'무슨 얘기인지 들어 볼까?'}],
    quest_boss: [CHAT.boss],
    idle: [CHAT.chat, {zh:'一起散步真好！', en:'I like walking with you!', ja:'一緒に歩くと楽しいね！', ko:'같이 걸으니 좋다!'}],
};

export function pickAmbientStrollLine({ cue = 'idle', lang = 'en', native, rng = null, questCtx = null, translate }) {
    if (cue === 'quest_boss' && questCtx?.bossName) {
        return buildQuestAwarePeerLine({slot:'boss_invite', lang, native, rng, questCtx, translate});
    }
    const lines = STROLL_LINES[cue] || STROLL_LINES.idle;
    return peerLine(lines[Math.floor((rng?.float() ?? 0) * lines.length)], lang, native);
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
