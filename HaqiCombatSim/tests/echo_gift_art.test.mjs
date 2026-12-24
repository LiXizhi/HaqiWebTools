import test from 'node:test';
import assert from 'node:assert/strict';
import { drawEchoSpring } from '../js/adventure/renderer/echo_spring_art.js';

const toys = [
    { id: 'spring', x: 1370, y: 1390 },
    { id: 'fireflies', x: 1324, y: 1520 },
    { id: 'bells', x: 1390, y: 1580 },
];
const animals = ['whale', 'fox', 'owl', 'bunny', 'kitten', 'turtle'];
const gifts = ['sun', 'drop'];
const stages = ['trailLook', 'trailPick', 'trailGuess', 'trailBloom'];
const trail = {
    kind: 'owl', gift: 'sun', place: 'fireflies', side: 'left', beats: 2, secret: 'flower', guide: 0,
    shape: 'star', count: 3, seen: [false, false], choice: null, power: 0, miss: null, guesses: [null, null],
};

// Compare all public drawing commands, not just the presence of a symbol.
// A hidden side, count or outcome must not affect colour or timing either.
function frame(beat, props = {}, age = 1000, reduced = false, rows = toys, hand = false) {
    const calls = [];
    let depth = 0;
    const ctx = new Proxy({ globalAlpha: 1 }, {
        set(obj, key, value) {
            calls.push([key, typeof value === 'object' ? 'gradient' : value]);
            obj[key] = value;
            return true;
        },
        get(obj, key) {
            if (key in obj) return obj[key];
            return (...args) => {
                if (key === 'save') depth++;
                if (key === 'restore') assert.ok(--depth >= 0);
                if (key === 'ellipse') assert.ok(args[2] > 0 && args[3] > 0);
                if (key === 'arc') assert.ok(args[2] > 0);
                for (const arg of args) if (typeof arg === 'number') assert.ok(Number.isFinite(arg));
                calls.push([key, ...args]);
                if (key.endsWith('Gradient')) return { addColorStop: (...stop) => calls.push(stop) };
            };
        },
    });
    const scene = { beat, phase: beat, trail: Object.freeze({ ...trail, ...props }), hand, since: 300 };
    drawEchoSpring(ctx, rows, Object.freeze(scene), age + 300, reduced);
    assert.equal(depth, 0);
    return calls;
}

test('both trail clues can be opened independently. Unread clues and the surprise stay private', () => {
    for (const gift of gifts) for (const age of [0, 210, 2200]) {
        const look = props => frame('trailLook', { gift, ...props }, age);
        assert.deepEqual(look({}), look({ side: 'right', beats: 3, secret: 'wheel', shape: 'moon', count: 1 }));
        const seen = [true, false];
        assert.notDeepEqual(look({ seen }), look({}));
        assert.deepEqual(look({ seen }), look({ seen, beats: 1, secret: 'wheel' }));
        assert.notDeepEqual(look({ seen }), look({ seen, side: 'right' }));
        const count = { seen: [false, true] };
        assert.deepEqual(look(count), look({ ...count, side: 'right', secret: 'wheel' }));
        for (const beats of [1, 2, 3]) {
            const tokens = look({ ...count, beats }).filter(([op, , , rx, ry]) => op === 'ellipse' && rx === 13 && ry === 14);
            assert.equal(tokens.length, beats);
        }
        assert.deepEqual(look({ seen: [true, true] }), look({ seen: [true, true], secret: 'wheel' }));
    }
});

test('aim and power can be entered in either order without revealing the recipe or the final plant', () => {
    for (const gift of gifts) {
        const pick = props => frame('trailPick', { gift, seen: [true, true], ...props }, 440);
        assert.notDeepEqual(pick({}), pick({ power: 1 }));
        assert.notDeepEqual(pick({ choice: 'right' }), pick({ choice: 'left' }));
        const aim = { power: 2, choice: 'right' };
        assert.notDeepEqual(pick(aim), pick({ ...aim, power: 3 }));
        assert.notDeepEqual(pick(aim), pick({ ...aim, miss: 'side' }));
        assert.notDeepEqual(pick(aim), pick({ ...aim, miss: 'power' }));
        assert.notDeepEqual(pick({ ...aim, miss: 'side' }), pick({ ...aim, miss: 'power' }));
        for (const miss of [null, 'side', 'power']) {
            assert.deepEqual(pick({ ...aim, miss }), pick({ ...aim, miss, secret: 'wheel', side: 'right', beats: 1 }));
        }
    }
});

test('only the moving tip hints at the plant before opening, never the votes or the old sign', () => {
    for (const gift of gifts) for (const choice of ['left', 'right']) {
        const hint = { gift, choice, side: choice };
        assert.notDeepEqual(frame('trailGuess', hint), frame('trailGuess', { ...hint, secret: 'wheel' }));
        assert.notDeepEqual(frame('trailGuess', hint, 300), frame('trailGuess', hint, 1800));
        assert.deepEqual(frame('trailGuess', hint), frame('trailGuess', {
            ...hint, shape: 'moon', count: 1, guesses: ['wheel', 'flower'], guide: 1,
        }));
    }
});

test('the four outcomes grow on the chosen side and carry the agreed sign after five seconds', () => {
    const views = new Set();
    for (const gift of gifts) for (const secret of ['flower', 'wheel']) {
        const bloom = { gift, secret, choice: 'left' };
        const final = frame('trailBloom', bloom, 5000);
        views.add(JSON.stringify(final));
        assert.deepEqual(final, frame('trailBloom', bloom, 0, true));
        assert.deepEqual(final, frame('trailBloom', bloom, 10000));
        assert.notDeepEqual(final, frame('trailBloom', { ...bloom, choice: 'right', side: 'right' }, 5000));
        assert.notDeepEqual(final, frame('trailBloom', { ...bloom, count: 1 }, 5000));
        assert.notDeepEqual(final, frame('trailBloom', { ...bloom, shape: 'moon' }, 5000));
        let last = frame('trailBloom', bloom, 0);
        for (const ms of [650, 1250, 2070, 3100, 3990, 5000]) {
            const next = frame('trailBloom', bloom, ms);
            assert.notDeepEqual(last, next, gift + ' ' + secret + ' at ' + ms);
            last = next;
        }
    }
    assert.equal(views.size, 4);
});

test('all six friends return to the actual landmark. Reduced motion and privacy covers stay stable', () => {
    const empty = frame('none');
    const moved = toys.map(p => p.id === 'bells' ? { ...p, x: p.x + 71, y: p.y - 45 } : p);
    for (const beat of stages) {
        const props = { place: 'bells', seen: [true, true], choice: 'left', power: 2 };
        const variants = animals.map(kind => JSON.stringify(frame(beat, { ...props, kind }, 0, true)));
        assert.equal(new Set(variants).size, 6);
        assert.deepEqual(frame(beat, props, 0, true), frame(beat, props, 11111, true));
        assert.notDeepEqual(frame(beat, props, 0, true), frame(beat, props, 0, true, moved));
        assert.deepEqual(frame(beat, {}, 0, true), frame(beat, {}, 0, true, moved));
        assert.deepEqual(frame(beat, props, 0, true, toys, true), empty);
        assert.deepEqual(frame(beat, { kind: 'unknown' }), empty);
        assert.deepEqual(frame(beat, { place: 'unknown' }), empty);
    }
});
