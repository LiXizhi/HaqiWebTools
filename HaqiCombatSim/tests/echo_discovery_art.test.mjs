import assert from 'node:assert/strict';
import test from 'node:test';
import { drawEchoSpring } from '../js/adventure/renderer/echo_spring_art.js';

const rows = [
    { id: 'fireflies', x: 1324, y: 1520 },
    { id: 'bells', x: 1390, y: 1580 },
    { id: 'spring', x: 1370, y: 1390 },
];
const animals = ['whale', 'fox', 'owl', 'bunny', 'kitten', 'turtle'];
const signals = ['tap', 'blow', 'splash'];
const places = ['bells', 'fireflies'];
const shifted = id => rows.map(r => r.id === id ? { ...r, x: r.x + 12, y: r.y - 31 } : r);

// Compare paths, fills and gradients as well as the order of drawing. A
// private answer must not leak even through a different colour or timing.
function frame(props, elapsed = 1200, reduced = false, map = rows) {
    const trace = [];
    let stack = 0;
    const finite = values => {
        for (const n of values) if (typeof n === 'number') assert.ok(Number.isFinite(n));
    };
    const c = new Proxy({ globalAlpha: 1 }, {
        set(obj, key, value) {
            finite([value]);
            trace.push([key, typeof value === 'object' ? 'gradient' : value]);
            obj[key] = value;
            return true;
        },
        get(obj, key) {
            if (key in obj) return obj[key];
            return (...args) => {
                finite(args);
                if (key === 'save') stack++;
                if (key === 'restore') assert.ok(--stack >= 0);
                if (key === 'arc') assert.ok(args[2] > 0);
                if (key === 'ellipse') assert.ok(args[2] > 0 && args[3] > 0);
                trace.push([key, ...args]);
                if (key.endsWith('Gradient')) return { addColorStop: (...args) => trace.push(['stop', ...args]) };
            };
        },
    });
    drawEchoSpring(c, map, { since: 200, ...props }, 200 + elapsed, reduced);
    assert.equal(stack, 0);
    return trace;
}

test('two leaves drift in at the actual spring and can be uncovered in either order', () => {
    const scout = { beat: 'scout', site: 'fireflies', trick: 'tap' };
    const closed = frame(scout);
    assert.notDeepEqual(closed, frame(scout, 100));
    assert.notDeepEqual(closed, frame(scout, 1200, false, shifted('spring')));
    const left = frame({ ...scout, seen: [true, false] });
    const right = frame({ ...scout, seen: [false, true] });
    for (const site of places) for (const trick of signals) {
        const s = { beat: 'scout', site, trick };
        assert.deepEqual(closed, frame({ ...s, seen: [false, false] }));
        const l = frame({ ...s, seen: [true, false] });
        const r = frame({ ...s, seen: [false, true] });
        if (site === scout.site) assert.deepEqual(left, l);
        else assert.notDeepEqual(left, l);
        if (trick === scout.trick) assert.deepEqual(right, r);
        else assert.notDeepEqual(right, r);
        const open = { ...s, seen: [true, true] };
        assert.notDeepEqual(frame(open), l);
        assert.notDeepEqual(frame(open), r);
        assert.deepEqual(frame(open, 0, true), frame(open, 9000, true));
    }
    const symbols = signals.map(trick => frame({ ...scout, trick, seen: [false, true] }, 0, true));
    assert.equal(new Set(symbols.map(v => JSON.stringify(v))).size, 3);
});

test('the traces only move with the chosen landmark and never disclose a trick, site or animal', () => {
    for (const place of places) {
        const props = { beat: 'discover', place };
        const plain = frame(props);
        assert.notDeepEqual(plain, frame(props, 470));
        assert.deepEqual(frame(props, 0, true), frame(props, 8400, true));
        assert.notDeepEqual(plain, frame(props, 1200, false, shifted(place)));
        assert.deepEqual(plain, frame(props, 1200, false, shifted(places.find(p => p !== place))));
        for (const site of places) for (const trick of signals) for (const kind of animals) {
            assert.deepEqual(plain, frame({ ...props, site, trick, kind }));
        }
    }
});

test('six different stories move, finish on their landmark and hold their last frame in reduced motion', () => {
    for (const place of places) {
        const poses = new Set();
        for (const kind of animals) {
            const s = { beat: 'surprise', kind, place };
            const done = frame(s, 4500);
            poses.add(JSON.stringify(done));
            assert.deepEqual(done, frame(s, 12000));
            assert.deepEqual(done, frame(s, 0, true));
            assert.deepEqual(done, frame(s, 7000, true));
            assert.notDeepEqual(done, frame(s, 4500, false, shifted(place)));
            let previous = frame(s, 0);
            for (const t of [430, 1150, 2310, 3080, 3990, 4500]) {
                const next = frame(s, t);
                assert.notDeepEqual(previous, next, kind + ' at ' + t);
                previous = next;
            }
        }
        assert.equal(poses.size, 6);
    }
});

test('a gift keeps the finished animal in view and the heart goes back to the sender', () => {
    for (const kind of animals) {
        const plain = { beat: 'surprise', place: 'bells', kind };
        const rest = frame(plain, 4500);
        const outlines = ops => ops.filter(([key]) => key === 'ellipse').length;
        for (const gift of ['sun', 'drop']) {
            const s = { ...plain, gift };
            const start = frame(s, 0);
            assert.ok(outlines(start) >= outlines(rest), kind);
            assert.notDeepEqual(start, frame(s, 780));
            const done = frame(s, 2200);
            assert.notDeepEqual(done, frame(s, 1100));
            assert.deepEqual(done, frame(s, 9900));
            assert.deepEqual(done, frame(s, 0, true));
            const heart = done.findIndex(([op, color]) => op === 'fillStyle' && color === '#ff6684');
            assert.ok(heart >= 0, 'a heart appears after the gift');
            const [, x] = done.slice(0, heart).findLast(([op]) => op === 'translate');
            assert.ok(gift === 'sun' ? x < -85 : x > 85, 'the heart clears the props');
        }
        assert.notDeepEqual(frame({ ...plain, gift: 'sun' }, 0, true), frame({ ...plain, gift: 'drop' }, 0, true));
    }
});

test('handoff, missing rows and unknown encounters never reuse a previous discovery', () => {
    const empty = frame({ beat: 'unrelated' });
    for (const beat of ['scout', 'discover', 'surprise']) {
        const s = { beat, hand: true, place: 'bells', seen: [true, true], site: 'bells', trick: 'blow', kind: 'fox' };
        assert.deepEqual(frame(s), empty);
        assert.deepEqual(frame(s, 200, false, rows.slice(1)), []);
    }
    assert.deepEqual(frame({ beat: 'surprise', kind: 'owl' }), empty);
    for (const kind of ['unknown', 'toString']) assert.deepEqual(frame({ beat: 'surprise', place: 'bells', kind }), empty);
});

test('only an arrived appointment brings a guest to the completed bridge', () => {
    const bridge = { beat: 'bridge', place: 'bells', shape: 'moon', count: 2, warm: true, cool: true };
    const guest = { kind: 'fox', gift: 'sun' };
    const returned = { ...bridge, arrived: true, guest };
    for (const beat of ['meeting', 'weave']) {
        assert.deepEqual(frame({ ...returned, beat }), frame({ ...bridge, beat }));
    }
    for (const props of [{ guest }, { arrived: true }, { ...returned, hand: true },
        { ...returned, guest: { kind: 'toString', gift: 'sun' } }, { ...returned, guest: { kind: 'fox' } }]) {
        assert.deepEqual(frame({ ...bridge, ...props }, 6000), frame(bridge, 6000));
    }
    assert.deepEqual(frame(returned, 4900), frame(bridge, 4900));
    assert.notDeepEqual(frame(returned, 5400), frame(bridge, 5400));
    const drop = { ...returned, guest: { ...guest, gift: 'drop' } };
    assert.deepEqual(frame(returned, 5400), frame(drop, 5400));
    assert.notDeepEqual(frame(returned, 6000), frame(drop, 6000));
    assert.notDeepEqual(frame(returned, 6000), frame({ ...returned, count: 1 }, 6000));
    assert.notDeepEqual(frame(returned, 6000), frame({ ...returned, shape: 'star' }, 6000));
});

test('the matching miniature and its keepsake hold in place at either bridge, including reduced motion', () => {
    for (const place of places) {
        const poses = new Set();
        for (const kind of animals) {
            const visit = { beat: 'bridge', place, arrived: true, shape: 'star', count: 3, guest: { kind, gift: 'drop' } };
            const still = frame(visit, 6000);
            poses.add(JSON.stringify(still));
            assert.deepEqual(still, frame(visit, 10000));
            assert.deepEqual(still, frame(visit, 0, true));
            assert.notDeepEqual(still, frame(visit, 6000, false, shifted(place)));
        }
        assert.equal(poses.size, 6);
    }
});

test('the old gift stays on its ribbon when the new gift arrives, even for two identical gifts', () => {
    for (const kind of animals) {
        const visitor = { beat: 'surprise', place: 'fireflies', kind };
        const plain = frame(visitor, 4500);
        assert.deepEqual(frame({ ...visitor, remembered: 'other' }, 4500), plain);
        for (const remembered of ['sun', 'drop']) {
            const known = { ...visitor, remembered };
            assert.deepEqual(frame(known, 1200), frame(visitor, 1200));
            assert.notDeepEqual(frame(known, 4500), plain);
            assert.deepEqual(frame(known, 4500), frame(known, 0, true));
            for (const gift of ['sun', 'drop']) {
                const scene = { ...known, gift };
                const final = frame(scene, 2200);
                assert.deepEqual(final, frame(scene, 0, true));
                assert.notDeepEqual(final, frame({ ...visitor, gift }, 2200));
                assert.notDeepEqual(final, frame({ ...scene, remembered: remembered === 'sun' ? 'drop' : 'sun' }, 2200));
                assert.ok(final.some(([op, color]) => op === 'fillStyle' && color === '#ff6684'));
            }
        }
    }
});
