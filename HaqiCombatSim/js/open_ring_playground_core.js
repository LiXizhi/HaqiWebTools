// open_ring_playground_core.js — Pure lively multiplayer playground chatter, duo banter & natural plaza team-up invites (foreign-language first, zero emojis).

/**
 * Ironclad rule: AI island players ALWAYS speak the target foreign language as the primary bold line
 * (English by default, or Chinese when target === 'zh'), with a gentle secondary hint underneath.
 */
const PLAZA_DUO_BANTER = Object.freeze([
    {
        id: 'duo_team_fire',
        a: { en: 'yo wanna help me beat that fire guy?', enHint: '嘿，帮我打下前面那只火怪呗？', zh: '嘿，帮我打下前面那只火怪呗？', zhHint: 'yo wanna help me beat that fire guy?' },
        b: { en: 'sure, lemme put shield on first', enHint: '行啊，我先给你套个盾', zh: '行啊，我先给你套个盾', zhHint: 'sure, lemme put shield on first' },
    },
    {
        id: 'duo_watch_ring',
        a: { en: 'whoa look at that phoenix spell', enHint: '哇你看那边那个火凤大招', zh: '哇你看那边那个火凤大招', zhHint: 'whoa look at that phoenix spell' },
        b: { en: 'wait that hit so hard lol', enHint: '哇这一下伤害好高哈哈', zh: '哇这一下伤害好高哈哈', zhHint: 'wait that hit so hard lol' },
    },
    {
        id: 'duo_sunny_snacks',
        a: { en: 'anyone else keep drawing only buffs lol', enHint: '只有我老抽到一堆增益牌吗哈哈', zh: '只有我老抽到一堆增益牌吗哈哈', zhHint: 'anyone else keep drawing only buffs lol' },
        b: { en: 'haha yeah my deck hates me today', enHint: '哈哈我也是，今天手气太差了', zh: '哈哈我也是，今天手气太差了', zhHint: 'haha yeah my deck hates me today' },
    },
    {
        id: 'duo_dragon_pet',
        a: { en: 'omg your green dragon is so round', enHint: '天呐你的小绿龙圆滚滚的', zh: '天呐你的小绿龙圆滚滚的', zhHint: 'omg your green dragon is so round' },
        b: { en: 'haha right? i just fed it snacks', enHint: '哈哈对吧，刚喂完它零食', zh: '哈哈对吧，刚喂完它零食', zhHint: 'haha right? i just fed it snacks' },
    },
    {
        id: 'duo_fishing_spot',
        a: { en: 'i almost caught a huge fish by the shore', enHint: '我刚才在海边差点钓到一条大鱼', zh: '我刚才在海边差点钓到一条大鱼', zhHint: 'i almost caught a huge fish by the shore' },
        b: { en: 'no way! show me the spot later', enHint: '真的假的？一会儿带我去看看', zh: '真的假的？一会儿带我去看看', zhHint: 'no way! show me the spot later' },
    },
    {
        id: 'duo_golden_card',
        a: { en: 'wait how did your card turn gold??', enHint: '等下你的卡怎么变金色的了？？', zh: '等下你的卡怎么变金色的了？？', zhHint: 'wait how did your card turn gold??' },
        b: { en: 'oh click the chant thing, it hits way harder', enHint: '点那个念咒就行，打得更疼', zh: '点那个念咒就行，打得更疼', zhHint: 'click the chant thing, it hits way harder' },
    },
    {
        id: 'duo_combo_plan',
        a: { en: 'if you buff me i can one-shot it', enHint: '你帮我加个攻，我直接秒了它', zh: '你帮我加个攻，我直接秒了它', zhHint: 'if you buff me i can one-shot it' },
        b: { en: 'bet, dont fizzle tho haha', enHint: '行，别放空了就行哈哈', zh: '行，别放空了就行哈哈', zhHint: 'bet, dont fizzle tho haha' },
    },
    {
        id: 'duo_hungry_camp',
        a: { en: 'kinda wanna just chill and fish today', enHint: '今天有点想摸鱼去海边钓鱼', zh: '今天有点想摸鱼去海边钓鱼', zhHint: 'kinda wanna just chill and fish today' },
        b: { en: 'same, one quick fight first?', enHint: '我也是，先打完一场再去？', zh: '我也是，先打完一场再去？', zhHint: 'same, one quick fight first?' },
    },
]);

const PLAZA_SOLO_LINES = Object.freeze([
    { id: 'solo_1', school: 'life', en: 'anybody need heals? kinda bored rn', enHint: '有人缺奶吗？我现在有点无聊', zh: '有人缺奶吗？我现在有点无聊', zhHint: 'anybody need heals? kinda bored rn' },
    { id: 'solo_2', school: 'ice', en: 'ice shield saved me at 10 hp earlier lol', enHint: '刚才剩10血全靠冰盾救命哈哈', zh: '刚才剩10血全靠冰盾救命哈哈', zhHint: 'ice shield saved me at 10 hp earlier lol' },
    { id: 'solo_3', school: 'fire', en: 'i really wanna unlock more fire cards', enHint: '好想快点解锁更多火系卡啊', zh: '好想快点解锁更多火系卡啊', zhHint: 'i really wanna unlock more fire cards' },
    { id: 'solo_4', school: 'storm', en: 'storm fizzled twice in a row ugh', enHint: '风暴连着空了两次，气死我了', zh: '风暴连着空了两次，气死我了', zhHint: 'storm fizzled twice in a row ugh' },
    { id: 'solo_5', school: 'death', en: 'haha shadow heals while hitting, kinda op', enHint: '暗影边打边吸血，感觉有点强哈哈', zh: '暗影边打边吸血，感觉有点强哈哈', zhHint: 'haha shadow heals while hitting, kinda op' },
    { id: 'solo_6', school: 'any', en: 'wait where did everyone go? oh over at the ring', enHint: '人都跑哪去了？哦都在法阵那边', zh: '人都跑哪去了？哦都在法阵那边', zhHint: 'where did everyone go? oh over at the ring' },
    { id: 'solo_7', school: 'any', en: 'hey cool pet', enHint: '嘿，宠物挺可爱的', zh: '嘿，宠物挺可爱的', zhHint: 'hey cool pet' },
    { id: 'solo_8', school: 'any', en: 'gotta remember to feed my dragon later', enHint: '一会儿别忘了给抱抱龙喂食', zh: '一会儿别忘了给抱抱龙喂食', zhHint: 'gotta remember to feed my dragon later' },
    { id: 'solo_9', school: 'any', en: 'ugh storm scout hits way harder than i thought', enHint: '风暴侦察兵比我想的打人疼多了', zh: '风暴侦察兵比我想的打人疼多了', zhHint: 'storm scout hits way harder than i thought' },
    { id: 'solo_10', school: 'any', en: 'anyone going to Haqi Town after camp?', enHint: '打完营地有人一起去哈奇小镇吗？', zh: '打完营地有人一起去哈奇小镇吗？', zhHint: 'anyone going to Haqi Town after camp?' },
]);

const RING_CROWD_CHEERS = Object.freeze([
    { id: 'crowd_1', en: 'whoa nice hit!', enHint: '哇这下打得漂亮！', zh: '哇这下打得漂亮！', zhHint: 'whoa nice hit!' },
    { id: 'crowd_2', en: 'oof that looked like it hurt', enHint: '哎哟看着都疼', zh: '哎哟看着都疼', zhHint: 'oof that looked like it hurt' },
    { id: 'crowd_3', en: 'oh good call on that card', enHint: '这张牌出得挺聪明的', zh: '这张牌出得挺聪明的', zhHint: 'oh good call on that card' },
    { id: 'crowd_4', en: 'yooo finish it!!', enHint: '快快收掉它！', zh: '快快收掉它！', zhHint: 'yooo finish it!!' },
]);

const WELCOME_INVITES = Object.freeze({
    life: {
        en: 'hey i play life, wanna team up?',
        enHint: '嘿我玩生命系，一起组队吗？',
        zh: '嘿我玩生命系，一起组队吗？',
        zhHint: 'hey i play life, wanna team up?',
    },
    ice: {
        en: 'yo want an ice tank? team up?',
        enHint: '要冰系帮你抗伤害吗，一起组队？',
        zh: '要冰系帮你抗伤害吗，一起组队？',
        zhHint: 'yo want an ice tank? team up?',
    },
    fire: {
        en: 'hey double fire squad? wanna team up?',
        enHint: '双火组队刷怪吗？',
        zh: '双火组队刷怪吗？',
        zhHint: 'hey double fire squad? wanna team up?',
    },
    storm: {
        en: 'yo wanna run a few fights together?',
        enHint: '嘿，一起打几场吗？',
        zh: '嘿，一起打几场吗？',
        zhHint: 'yo wanna run a few fights together?',
    },
    death: {
        en: 'hey fights go way faster with two, team up?',
        enHint: '两人打怪快多了，组个队？',
        zh: '两人打怪快多了，组个队？',
        zhHint: 'fights go way faster with two, team up?',
    },
});

function formatLine(row, lang = 'en') {
    const isZh = lang === 'zh';
    return {
        id: row.id || '',
        text: isZh ? row.zh : row.en,
        hint: isZh ? row.zhHint : row.enHint,
        voiceLocale: isZh ? 'zh-CN' : 'en-US',
    };
}

/** Pick a fresh two-player foreign-language banter exchange for two nearby visible plaza actors. */
export function pickPlazaDuoBanter({ lang = 'en', recentIds = [], rng = null } = {}) {
    const recent = new Set(recentIds.slice(-12));
    const fresh = PLAZA_DUO_BANTER.filter(row => !recent.has(row.id));
    const pool = fresh.length ? fresh : PLAZA_DUO_BANTER;
    const chosen = pool[Math.floor((rng ? rng.float() : 0) * pool.length) % pool.length];
    recentIds.push(chosen.id);
    while (recentIds.length > 24) recentIds.shift();
    return {
        id: chosen.id,
        first: formatLine({ ...chosen.a, id: chosen.id }, lang),
        second: formatLine({ ...chosen.b, id: chosen.id }, lang),
    };
}

/** Pick a fresh solo strolling or ring-crowd foreign-language line. */
export function pickPlazaSoloLine({ school = 'any', crowd = false, lang = 'en', recentIds = [], rng = null } = {}) {
    const source = crowd ? RING_CROWD_CHEERS : PLAZA_SOLO_LINES;
    const recent = new Set(recentIds.slice(-12));
    const matching = crowd
        ? source
        : source.filter(row => row.school === school || row.school === 'any');
    const fresh = matching.filter(row => !recent.has(row.id));
    const pool = fresh.length ? fresh : matching.length ? matching : source;
    const chosen = pool[Math.floor((rng ? rng.float() : 0) * pool.length) % pool.length];
    recentIds.push(chosen.id);
    while (recentIds.length > 24) recentIds.shift();
    return formatLine(chosen, lang);
}

/** Build a warm foreign-language first-meeting plaza invite from a complementary AI buddy. */
export function buildPlazaWelcomeInvite({ partner, lang = 'en' }) {
    const school = partner?.school || 'life';
    const row = WELCOME_INVITES[school] || WELCOME_INVITES.life;
    return formatLine(row, lang);
}
