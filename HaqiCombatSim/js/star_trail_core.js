// A trail is a short exchange, followed by a relay with the players' three choices.
import {createRng} from './rng_core.js';
import {normalizeLearningAnswer} from './learning_language_core.js';
import {wordLanguage} from './word_lexicon_core.js';

export const WISHES = 3;
export const TRAIL_LANGUAGES = {
    zh:{name:'中文', label:'中文', voice:'zh-CN', ask:'你想要什么？'},
    en:{name:'English', label:'英文', voice:'en-US', ask:'What would you like?'},
    ja:{name:'日本語', label:'日文', voice:'ja-JP', ask:'何がほしい？'},
    ko:{name:'한국어', label:'韩文', voice:'ko-KR', ask:'무엇을 원해요?'},
};

export function trailLanguages(native, target) {
    const known = value=>Object.hasOwn(TRAIL_LANGUAGES,wordLanguage(value)) && wordLanguage(value);
    const language = known(target) || 'en';
    const first = known(native);
    return {language, native:first && first!==language ? first : language==='zh' ? 'en' : 'zh'};
}

export function trailLine(data, id, language) {
    const [word, request, authored] = data.items[id][language];
    // An authored array groups words or phrases in scripts without spaces.
    const parts = Array.isArray(authored) ? [...authored] : authored.split(' ');
    const joiner = Array.isArray(authored) ? '' : ' ';
    return {word, request, reply:parts.join(joiner), parts, joiner};
}

export function startReply(line, seed) {
    const order = createRng(seed).shuffle(line.parts.map((_,i)=>i));
    if (order.every((n,i)=>line.parts[n]===line.parts[i])) order.push(order.shift());
    return {line, order, picked:[], mistakes:0, assisted:false};
}

export function replyStep(state) {
    const {parts,joiner} = state.line;
    const phrase = state.picked.map(index=>parts[index]).join(joiner);
    const ready = state.picked.length === parts.length && phrase===state.line.reply;
    return {phrase, ready, next:parts[state.picked.length]};
}

export function pickReplyPart(state, index) {
    if (!state.order.includes(index) || state.picked.includes(index)) return state;
    if (state.line.parts[index] !== replyStep(state).next) {
        return {...state, mistakes:state.mistakes+1, assisted:true};
    }
    return {...state, picked:[...state.picked,index]};
}

export function startTrail(trail, seed, mode, review = [], stickers = [], swap = false) {
    const order = createRng(seed).shuffle([...trail.items]);
    if (mode === 'solo') {
        // Bring back a missed word first. The other two discoveries still vary.
        order.sort((a,b) => Number(stickers.includes(a)) - Number(stickers.includes(b)));
        const due = review.find(id => order.includes(id));
        if (due) order.unshift(...order.splice(order.indexOf(due), 1));
    }
    return {trail, seed, mode, order, swap:mode==='family' && swap, wishes: [], step: 0, misses: [], combo: 0, best: 0, spells: 0, letters:0};
}

// The plaza guest takes the first three distinct finds home. Online and
// independently started trails still play the whole relay.
export const trailLength=run=>run.visitor && run.mode!=='online' && !run.relayRequested ? WISHES : WISHES*2;
export const trailSpeaker = run => (run.step + (run.swap ? 1 : 0)) % 2;

export function trailRound(run) {
    const {step, wishes, order, mode, seed} = run;
    if (step >= trailLength(run)) return {phase: 'won'};
    const relay = step >= WISHES;
    const speaker=trailSpeaker(run);
    const target = relay ? wishes[step - WISHES] : mode === 'solo' ? order[step] : wishes[step];
    const rng = createRng(seed + (step + 1) * 1777);
    if (!target) {
        const available = order.filter(id => !wishes.includes(id));
        return {phase: 'choose', choices: available, speaker};
    }
    const distractors = rng.shuffle(order.filter(id => id !== target));
    const choices = rng.shuffle([target, ...distractors.slice(0, relay ? 5 : 2 + step)]);
    return {phase: 'find', choices, target, relay, speaker};
}

export function chooseWish(run, id) {
    const round = trailRound(run);
    if (round.phase !== 'choose' || !round.choices.includes(id)) return run;
    return {...run, wishes: [...run.wishes, id]};
}

export function collectWish(run, id, spell = false, letter = false) {
    const round = trailRound(run);
    if (round.phase !== 'find' || !round.choices.includes(id)) return run;
    if (id !== round.target) return {...run, misses: [...new Set([...run.misses, round.target])], combo: 0};
    const wishes = round.relay || run.wishes.length > run.step ? run.wishes : [...run.wishes, id];
    const combo = run.combo + 1;
    return {...run, wishes, step: run.step + 1, combo, best: Math.max(combo, run.best),
        spells: run.spells + Number(spell), letters:run.letters+Number(letter)};
}

export function matchesSpell(text, line, language) {
    const clean = value => normalizeLearningAnswer(value, language);
    const value = clean(text);
    return !!value && [line.word, line.request, line.reply].some(part => value === clean(part));
}

export function finishTrail(album, run, id) {
    if (trailRound(run).phase !== 'won') return false;
    const key = run.trail.id, previous = album[key];
    if (previous?.id === id) return false;
    album[key] = {
        id, trips: (previous?.trips || 0) + 1,
        best: Math.max(previous?.best || 0, run.best),
        stickers: [...new Set([...(previous?.stickers || []), ...run.wishes])],
        review: [...new Set([...(previous?.review || []).filter(item => !run.wishes.includes(item)), ...run.misses])],
    };
    return true;
}
