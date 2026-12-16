// Public avatar emblems. No typed text, recordings, account ids or learner records.
import {trailRound, TRAIL_LANGUAGES} from './star_trail_core.js';

export const TRAIL_GREETINGS = [
    {en:'Hi! Want to play?', zh:'你好！一起玩吗？', ja:'こんにちは！一緒に遊ぶ？', ko:'안녕하세요! 같이 놀까요?'},
    {en:"I'm ready!", zh:'我准备好了！', ja:'準備できたよ！', ko:'준비됐어요!'},
    {en:'One more time, please.', zh:'请再说一遍。', ja:'もう一度お願いします。', ko:'한 번 더 말해 주세요.'},
    {en:'Can you help me?', zh:'能帮帮我吗？', ja:'手伝ってくれる？', ko:'도와줄래요?'},
    {en:'Take your time.', zh:'慢慢来。', ja:'ゆっくりでいいよ。', ko:'천천히 해도 돼요.'},
    {en:'Great job!', zh:'真棒！', ja:'よくできたね！', ko:'잘했어요!'},
    {en:'Thank you!', zh:'谢谢你！', ja:'ありがとう！', ko:'고마워요!'},
    {en:'See you soon!', zh:'下次见！', ja:'またね！', ko:'또 만나요!'},
];

const sessionKey = value => typeof value === 'string' && /^[a-f0-9]{12}$/.test(value);
const playerId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(value);

// Eight shared greetings, eight walking phrases, one request and one reply
// for each of 24 objects, then 16 follow-ups. Only indices travel.
export const REQUEST_CARD=16, RESPONSE_CARD=40, CHAT_CARD=64, CARD_LIMIT=80;
const ROUTES=4;

// The invitation is an explicit action. Saying a place name alone never
// changes a destination or accepts an invite on behalf of a player.
export function suggestedTrail(remote) {
    if (remote?.phase!=='open' || !remote.seq) return null;
    switch (remote.card) {
    case 73:return {route:0,label:'邀去森林'};
    case 74:return {route:2,label:'邀去海边'};
    case 79:return {route:1,label:'邀去学校'};
    default:return null;
    }
}

export function trailBadge(value) {
    if (!value || value.v !== 1 || !sessionKey(value.key)) return null;
    const {key, phase, to, other, route, moves, seq, say, language} = value;
    if (!['open','ask','duo'].includes(phase) || typeof language!=='string' || !Object.hasOwn(TRAIL_LANGUAGES,language)
        || !Number.isInteger(route) || route < 0 || route >= ROUTES
        || !Number.isSafeInteger(seq) || seq < 0 || !Number.isInteger(say)
        || say < 0 || say >= TRAIL_GREETINGS.length) return null;
    const badge = {v:1, key, phase, route, seq, say, language};
    if (value.chat===1 && phase!=='duo') badge.chat=1;
    if (value.card!==undefined) {
        const {card,reply}=value;
        if (phase==='duo' || !seq || !Number.isInteger(card) || card<TRAIL_GREETINGS.length || card>=CARD_LIMIT) return null;
        badge.card=card;
        if (card>=CHAT_CARD && !badge.chat) return null;
        if (card>=RESPONSE_CARD && card<CHAT_CARD) {
            if (!sessionKey(reply?.key) || !Number.isSafeInteger(reply.seq) || reply.seq<1) return null;
            badge.reply={key:reply.key,seq:reply.seq};
        }
    }
    if (phase === 'open') return badge;
    if (!playerId(to) || !sessionKey(other)) return null;
    if (typeof moves !== 'string' || !/^[0-5+]{0,9}$/.test(moves) || (phase === 'ask' && moves)) return null;
    // Optional bitset keeps the journal backwards compatible. Never send the
    // submitted text or the order of the learner's attempts.
    const letters = value.letters;
    if (letters!==undefined && (!Number.isInteger(letters) || letters < 0 || letters > 63 || phase!=='duo')) return null;
    // Missing round means a client with no rematch support. Preserve its
    // original one-game invitation, without displaying a dead ready button.
    if (value.round!==undefined) {
        if (phase!=='duo' || !Number.isSafeInteger(value.round) || value.round<0) return null;
        badge.round=value.round;
    }
    if (value.ready!==undefined) {
        if (value.ready!==true || badge.round===undefined || !/^([0-5]\+){3}\+{3}$/.test(moves)) return null;
        badge.ready=true;
    }
    return {...badge, to, other, moves, ...(letters ? {letters} : {})};
}

export function nextTrailRoute(route) {
    return (route+1)%ROUTES;
}

// The other player can see both votes first. A newer round is itself
// confirmation of their vote, but can never replace our own consent.
export function compareTrailRounds(mine,peer) {
    const a=mine.round??0,b=peer.round??0;
    if (a===b && mine.route===peer.route) {
        if (mine.ready && peer.ready && mine.moves===peer.moves) return 'next';
        return 'current';
    }
    if (mine.ready && b===a+1 && peer.route===nextTrailRoute(mine.route)) return 'next';
    if (peer.ready && b===a-1 && mine.route===nextTrailRoute(peer.route)) return 'wait';
    return 'end';
}

export function addressedTo(badge, selfId, key) {
    return !!badge && badge.to === selfId && badge.other === key;
}

// The inviter chooses first. Every find changes hands, including the three relay legs.
export function trailTurn(run) {
    const round = trailRound(run);
    if (round.phase === 'won') return -1;
    return round.phase === 'choose' ? round.speaker : 1 - round.speaker;
}

// Replay only the next action. A presence snapshot can include more than one
// action when the same player finds an item and then gives the next clue.
export function nextTrailMove(run, history, incoming, actor) {
    if (trailTurn(run) !== actor || typeof incoming !== 'string' || !incoming.startsWith(history)) return null;
    const token = incoming[history.length];
    if (!token) return null;
    const round = trailRound(run);
    if (round.phase === 'choose') {
        const id = run.trail.items[Number(token)];
        if (/^[0-5]$/.test(token) && round.choices.includes(id)) return {kind:'wish', id, token};
    }
    if (round.phase === 'find' && token === '+') return {kind:'find', id:round.target, token};
    return null;
}
