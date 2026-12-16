// A trail is a short exchange, followed by a relay with the players' three choices.
import {createRng} from './rng_core.js';
import {normalizeLearningAnswer} from './learning_language_core.js';

export const WISHES = 3;
export function trailLine(data, id, language) {
    const [word, request, reply] = data.items[id][language];
    return {word, request, reply};
}

export function startTrail(trail, seed, mode, review = [], stickers = []) {
    const order = createRng(seed).shuffle([...trail.items]);
    if (mode === 'solo') {
        // Bring back a missed word first. The other two discoveries still vary.
        order.sort((a,b) => Number(stickers.includes(a)) - Number(stickers.includes(b)));
        const due = review.find(id => order.includes(id));
        if (due) order.unshift(...order.splice(order.indexOf(due), 1));
    }
    return {trail, seed, mode, order, wishes: [], step: 0, misses: [], combo: 0, best: 0, spells: 0};
}

export function trailRound(run) {
    const {step, wishes, order, mode, seed} = run;
    if (step >= WISHES * 2) return {phase: 'won'};
    const relay = step >= WISHES;
    const target = relay ? wishes[step - WISHES] : mode === 'solo' ? order[step] : wishes[step];
    const rng = createRng(seed + (step + 1) * 1777);
    if (!target) {
        const available = order.filter(id => !wishes.includes(id));
        return {phase: 'choose', choices: available, speaker: step % 2};
    }
    const distractors = rng.shuffle(order.filter(id => id !== target));
    const choices = rng.shuffle([target, ...distractors.slice(0, relay ? 5 : 2 + step)]);
    return {phase: 'find', choices, target, relay, speaker: step % 2};
}

export function chooseWish(run, id) {
    const round = trailRound(run);
    if (round.phase !== 'choose' || !round.choices.includes(id)) return run;
    return {...run, wishes: [...run.wishes, id]};
}

export function collectWish(run, id, spell = false) {
    const round = trailRound(run);
    if (round.phase !== 'find' || !round.choices.includes(id)) return run;
    if (id !== round.target) return {...run, misses: [...new Set([...run.misses, round.target])], combo: 0};
    const wishes = round.relay || run.wishes.length > run.step ? run.wishes : [...run.wishes, id];
    const combo = run.combo + 1;
    return {...run, wishes, step: run.step + 1, combo, best: Math.max(combo, run.best), spells: run.spells + Number(spell)};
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
