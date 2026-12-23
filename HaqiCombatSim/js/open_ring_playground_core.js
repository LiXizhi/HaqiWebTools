// open_ring_playground_core.js — Pure lively multiplayer playground chatter, duo banter & natural plaza team-up invites (foreign-language first, zero emojis).

import { peerLine } from './open_ring_dialogue_core.js';

const PLAZA_DUO_BANTER = Object.freeze([
    {
        id: 'duo_team_fire',
        a: { en: 'yo wanna help me beat that fire guy?', zh: '嘿，帮我打下前面那只火怪呗？', ja: '火の敵を一緒に倒そう？', ko: '불 몬스터 같이 잡을래?' },
        b: { en: 'sure, lemme put shield on first', zh: '行啊，我先给你套个盾', ja: 'うん、先に盾を出すね。', ko: '응, 먼저 방패를 펼칠게.' },
    },
    {
        id: 'duo_watch_ring',
        a: { en: 'whoa look at that phoenix spell', zh: '哇你看那边那个火凤大招', ja: '見て、あの火の鳥！', ko: '저 불새 좀 봐!' },
        b: { en: 'wait that hit so hard lol', zh: '哇这一下伤害好高哈哈', ja: 'すごい一撃だね！', ko: '정말 세다!' },
    },
    {
        id: 'duo_sunny_snacks',
        a: { en: 'anyone else keep drawing only buffs lol', zh: '只有我老抽到一堆增益牌吗哈哈', ja: '強化カードばかり出ない？', ko: '강화 카드만 나오지 않아?' },
        b: { en: 'haha yeah my deck hates me today', zh: '哈哈我也是，今天手气太差了', ja: '私も！今日はついてないな。', ko: '나도! 오늘 운이 없네.' },
    },
    {
        id: 'duo_dragon_pet',
        a: { en: 'omg your green dragon is so round', zh: '天呐你的小绿龙圆滚滚的', ja: '緑のドラゴン、まんまるだね！', ko: '초록 용이 동글동글해!' },
        b: { en: 'haha right? i just fed it snacks', zh: '哈哈对吧，刚喂完它零食', ja: 'おやつをあげたばかりだよ。', ko: '방금 간식을 줬어.' },
    },
    {
        id: 'duo_fishing_spot',
        a: { en: 'i almost caught a huge fish by the shore', zh: '我刚才在海边差点钓到一条大鱼', ja: '海で大きな魚を逃がしちゃった。', ko: '바다에서 큰 물고기를 놓쳤어.' },
        b: { en: 'no way! show me the spot later', zh: '真的假的？一会儿带我去看看', ja: 'ほんと？あとで案内して！', ko: '정말? 이따 데려가 줘!' },
    },
    {
        id: 'duo_golden_card',
        a: { en: 'wait how did your card turn gold??', zh: '等下你的卡怎么变金色的了？？', ja: 'どうして金のカードになったの？', ko: '어떻게 금색 카드가 됐어?' },
        b: { en: 'oh click the chant thing, it hits way harder', zh: '点那个念咒就行，打得更疼', ja: '呪文を唱えると強くなるよ。', ko: '주문을 외우면 더 세져.', zhHint: 'click the chant thing, it hits way harder' },
    },
    {
        id: 'duo_combo_plan',
        a: { en: 'if you buff me i can one-shot it', zh: '你帮我加个攻，我直接秒了它', ja: '強化してくれたら一撃で倒せるよ。', ko: '강화해 주면 한 번에 잡을 수 있어.' },
        b: { en: 'bet, dont fizzle tho haha', zh: '行，别放空了就行哈哈', ja: 'いいよ、外さないでね！', ko: '좋아, 빗나가면 안 돼!' },
    },
    {
        id: 'duo_hungry_camp',
        a: { en: 'kinda wanna just chill and fish today', zh: '今天有点想摸鱼去海边钓鱼', ja: '今日は海で釣りがしたいな。', ko: '오늘은 바다에서 낚시하고 싶어.' },
        b: { en: 'same, one quick fight first?', zh: '我也是，先打完一场再去？', ja: '私も！先に一戦する？', ko: '나도! 먼저 한 판 할까?' },
    },
]);

const PLAZA_SOLO_LINES = Object.freeze([
    { id: 'solo_1', school: 'life', en: 'anybody need heals? kinda bored rn', zh: '有人缺奶吗？我现在有点无聊', ja: '誰か回復しようか？', ko: '누구 치료해 줄까?' },
    { id: 'solo_2', school: 'ice', en: 'ice shield saved me at 10 hp earlier lol', zh: '刚才剩10血全靠冰盾救命哈哈', ja: '残り体力10で氷の盾に救われたよ！', ko: '체력이 10일 때 얼음 방패가 살렸어!' },
    { id: 'solo_3', school: 'fire', en: 'i really wanna unlock more fire cards', zh: '好想快点解锁更多火系卡啊', ja: 'もっと炎のカードが欲しいな。', ko: '불 카드가 더 필요해.' },
    { id: 'solo_4', school: 'storm', en: 'storm fizzled twice in a row ugh', zh: '风暴连着空了两次，气死我了', ja: '嵐の魔法、二度も外れたよ。', ko: '폭풍 마법이 두 번이나 빗나갔어.' },
    { id: 'solo_5', school: 'death', en: 'haha shadow heals while hitting, kinda op', zh: '暗影边打边吸血，感觉有点强哈哈', ja: '闇の魔法は攻撃しながら回復できるよ。', ko: '어둠 마법은 공격하면서 회복해.' },
    { id: 'solo_6', school: 'any', en: 'wait where did everyone go? oh over at the ring', zh: '人都跑哪去了？哦都在法阵那边', ja: 'みんなどこ？あ、魔法陣だ！', ko: '다들 어디 있지? 아, 마법진에 있네!', zhHint: 'where did everyone go? oh over at the ring' },
    { id: 'solo_7', school: 'any', en: 'hey cool pet', zh: '嘿，宠物挺可爱的', ja: 'かわいいペットだね！', ko: '펫이 귀엽다!' },
    { id: 'solo_8', school: 'any', en: 'gotta remember to feed my dragon later', zh: '一会儿别忘了给抱抱龙喂食', ja: 'あとでドラゴンにご飯をあげなきゃ。', ko: '이따 용한테 밥 줘야지.' },
    { id: 'solo_9', school: 'any', en: 'ugh storm scout hits way harder than i thought', zh: '风暴侦察兵比我想的打人疼多了', ja: 'ストームスカウト、思ったより強い！', ko: '스톰 스카우트가 생각보다 세네!', zhHint: 'storm scout hits way harder than i thought' },
    { id: 'solo_10', school: 'any', en: 'anyone going to Haqi Town after camp?', zh: '打完营地有人一起去哈奇小镇吗？', ja: 'あとで一緒に町に行く？', ko: '이따 같이 마을에 갈래?' },
]);

const RING_CROWD_CHEERS = Object.freeze([
    { id: 'crowd_1', en: 'whoa nice hit!', zh: '哇这下打得漂亮！', ja: 'わあ、いい一撃！', ko: '와, 잘 맞혔어!' },
    { id: 'crowd_2', en: 'oof that looked like it hurt', zh: '哎哟看着都疼', ja: 'うわ、痛そう！', ko: '아, 아프겠다!' },
    { id: 'crowd_3', en: 'oh good call on that card', zh: '这张牌出得挺聪明的', ja: 'いいカードを選んだね！', ko: '카드 잘 골랐어!' },
    { id: 'crowd_4', en: 'yooo finish it!!', zh: '快快收掉它！', ja: 'あと少しだよ！', ko: '조금만 더!' },
]);

const WELCOME_INVITES = Object.freeze({
    life: {
        en: 'hey i play life, wanna team up?', zh: '嘿我玩生命系，一起组队吗？', ja: '回復できるよ。一緒にどう？', ko: '치료해 줄게. 같이 할래?',
    },
    ice: {
        en: 'yo want an ice tank? team up?', zh: '要冰系帮你抗伤害吗，一起组队？', ja: '氷の盾で守るよ。組まない？', ko: '얼음 방패로 지켜 줄게. 같이 할래?',
    },
    fire: {
        en: 'hey double fire squad? wanna team up?', zh: '双火组队刷怪吗？', ja: '二人で炎の魔法を使おう！', ko: '둘이 불 마법을 써 보자!',
    },
    storm: {
        en: 'yo wanna run a few fights together?', zh: '嘿，一起打几场吗？', ja: '一緒に何回か戦わない？', ko: '같이 몇 판 할래?',
    },
    death: {
        en: 'hey fights go way faster with two, team up?', zh: '两人打怪快多了，组个队？', ja: '二人なら早いよ。組まない？', ko: '둘이면 빨라. 같이 할래?', zhHint: 'fights go way faster with two, team up?',
    },
});

const QUEST_REPLIES = {
    wait: {en:'wait up, i still need that one too', zh:'等等我，我也还没打完那个', ja:'待って、私もまだだよ！', ko:'기다려 줘, 나도 아직이야!'},
    join: {en:'bet, im in if u go', zh:'行呀，你去的话算我一个', ja:'行くなら私も！', ko:'네가 가면 나도 갈게!'},
};

export function plazaQuestReply(pace, lang, native) {
    return peerLine(QUEST_REPLIES[pace === 'behind' ? 'wait' : 'join'], lang, native);
}

/** Pick a fresh two-player foreign-language banter exchange for two nearby visible plaza actors. */
export function pickPlazaDuoBanter({ lang = 'en', native, recentIds = [], rng = null } = {}) {
    const recent = new Set(recentIds.slice(-12));
    const fresh = PLAZA_DUO_BANTER.filter(row => !recent.has(row.id));
    const pool = fresh.length ? fresh : PLAZA_DUO_BANTER;
    const chosen = pool[Math.floor((rng ? rng.float() : 0) * pool.length) % pool.length];
    recentIds.push(chosen.id);
    while (recentIds.length > 24) recentIds.shift();
    return {
        id: chosen.id,
        first: {id:chosen.id, ...peerLine(chosen.a, lang, native)},
        second: {id:chosen.id, ...peerLine(chosen.b, lang, native)},
    };
}

/** Pick a fresh solo strolling or ring-crowd foreign-language line. */
export function pickPlazaSoloLine({ school = 'any', crowd = false, lang = 'en', native, recentIds = [], rng = null } = {}) {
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
    return {id:chosen.id, ...peerLine(chosen, lang, native)};
}

/** Build a warm foreign-language first-meeting plaza invite from a complementary AI buddy. */
export function buildPlazaWelcomeInvite({ partner, lang = 'en', native }) {
    const school = partner?.school || 'life';
    const row = WELCOME_INVITES[school] || WELCOME_INVITES.life;
    return {id:'', ...peerLine(row, lang, native)};
}
