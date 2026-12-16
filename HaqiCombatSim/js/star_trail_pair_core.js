// Public avatar emblems. No typed text, recordings, account ids or learner records.
import {trailRound} from './star_trail_core.js';

export const TRAIL_GREETINGS = [
    {en:'Hi! Want to play?', zh:'你好！一起玩吗？'},
    {en:"I'm ready!", zh:'我准备好了！'},
    {en:'One more time, please.', zh:'请再说一遍。'},
    {en:'Can you help me?', zh:'能帮帮我吗？'},
    {en:'Take your time.', zh:'慢慢来。'},
    {en:'Great job!', zh:'真棒！'},
    {en:'Thank you!', zh:'谢谢你！'},
    {en:'See you soon!', zh:'下次见！'},
];

const sessionKey = value => typeof value === 'string' && /^[a-f0-9]{12}$/.test(value);
const playerId = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,96}$/.test(value);

export function trailBadge(value) {
    if (!value || value.v !== 1 || !sessionKey(value.key)) return null;
    const {key, phase, to, other, route, moves, seq, say, language} = value;
    if (!['open','ask','duo'].includes(phase) || !['en','zh'].includes(language)
        || !Number.isInteger(route) || route < 0 || route > 3
        || !Number.isSafeInteger(seq) || seq < 0 || !Number.isInteger(say)
        || say < 0 || say >= TRAIL_GREETINGS.length) return null;
    const badge = {v:1, key, phase, route, seq, say, language};
    if (phase === 'open') return badge;
    if (!playerId(to) || !sessionKey(other)) return null;
    if (typeof moves !== 'string' || !/^[0-5+]{0,9}$/.test(moves) || (phase === 'ask' && moves)) return null;
    return {...badge, to, other, moves};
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
