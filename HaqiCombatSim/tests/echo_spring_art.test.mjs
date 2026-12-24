import test from 'node:test';
import assert from 'node:assert/strict';
import { drawEchoSpring } from '../js/adventure/renderer/echo_spring_art.js';
import { echoBeat } from '../js/echo_spring_core.js';

const toys = [
    { id: 'bells', x: 1390, y: 1580 },
    { id: 'spring', x: 1370, y: 1390 },
    { id: 'fireflies', x: 1324, y: 1520 },
];

// Compare the actual drawing commands. Hiding a label alone must never be
// enough to pass the phone if a private clue is still visible on the map.
function render(beat, props = {}, now = 500, reduced = false, rows = toys) {
    const calls = [];
    let depth = 0;
    const ctx = new Proxy({ globalAlpha: 1 }, {
        get(target, key) {
            if (key in target) return target[key];
            return (...args) => {
                if (key === 'save') depth++;
                if (key === 'restore') assert.ok(--depth >= 0);
                for (const value of args) if (typeof value === 'number') assert.ok(Number.isFinite(value));
                calls.push([key, ...args]);
                if (key.endsWith('Gradient')) return { addColorStop: (...stop) => calls.push(stop) };
            };
        },
    });
    drawEchoSpring(ctx, rows, { beat, since: 0, stepAt: 0, near: true, clue: 'bells',
        flashes: 2, shape: 'moon', count: 2, ...props }, now, reduced);
    assert.equal(depth, 0);
    return calls;
}

test('hand-off and guesses do not show a private reflection or count', () => {
    const compare = (phase, hand, changed, props = {}) => {
        const beat = echoBeat({ phase, hand });
        return [render(beat, props), render(beat, { ...props, ...changed })];
    };
    const tree = { clue: 'fireflies' };
    const one = { flashes: 1 };
    assert.notDeepEqual(...compare('watch', false, tree));
    assert.notDeepEqual(...compare('reeds', false, one));
    assert.deepEqual(...compare('watch', true, tree));
    assert.deepEqual(...compare('reeds', true, one));
    assert.deepEqual(...compare('seek', false, tree));
    assert.deepEqual(...compare('reply', false, one, { taps: 1 }));
    assert.notDeepEqual(render('reply'), render('reply', { taps: 1 }));
});

test('reduced motion retains distinguishable cues in a stable frame', () => {
    for (const beat of ['idle', 'touch', 'third', 'watch', 'seek', 'miss', 'leaf', 'return', 'reeds',
        'reply', 'wrong', 'reveal', 'shore', 'sail', 'home', 'sign', 'revisit', 'memory']) {
        const props = { boat: true, light: true, taps: 1 };
        assert.deepEqual(render(beat, props, 0, true), render(beat, props, 9100, true), beat);
    }
    const still = (beat, props) => render(beat, props, 0, true);
    assert.notDeepEqual(still('reeds'), still('reeds', { flashes: 1 }));
    assert.notDeepEqual(still('sign'), still('sign', { shape: 'star' }));
    assert.notDeepEqual(still('memory'), still('memory', { count: 3 }));
    assert.notDeepEqual(still('revisit'), still('sign'));
});

test('a ripple precedes the reflection and the landmark is clear within half a second', () => {
    const tree = { clue: 'fireflies' };
    assert.deepEqual(render('watch', tree, 65), render('watch', {}, 65));
    assert.notDeepEqual(render('watch', tree, 425), render('watch', {}, 425));
    assert.notDeepEqual(render('watch', tree, 0, true), render('watch', {}, 0, true));
});

test('either partner can inspect both rows of footprints without waiting for motion', () => {
    const scale = ops => Math.max(...ops.filter(([op]) => op === 'scale').map(([, x]) => x));
    const lights = ops => ops.filter(([op]) => op === 'createRadialGradient').length;
    for (const place of ['bells', 'fireflies']) {
        const inspect = { place, inspect: true };
        const normal = render('leaf', { place });
        const first = render('leaf', inspect, 900);
        const both = render('leaf', inspect, 1800);
        assert.ok(scale(first) >= scale(normal) * 2);
        assert.equal(lights(first) - lights(normal), 4);
        assert.equal(lights(both) - lights(first), 4);
        const still = render('leaf', inspect, 0, true);
        assert.equal(scale(still), scale(both));
        assert.equal(lights(still), lights(both));
        assert.deepEqual(still, render('leaf', inspect, 4000, true));
        assert.deepEqual(render('return', inspect), render('return', { place }));
    }
});

test('uses current toy positions and only adds the extra light after the agreed count', () => {
    const relocated = toys.map(p => p.id === 'fireflies' ? { ...p, x: p.x + 64 } : p);
    assert.notDeepEqual(render('sail', {}, 3600), render('sail', {}, 3600, false, relocated));
    assert.deepEqual(render('sail', {}, 3600, false, toys.slice(1)), []);
    for (const count of [1, 2, 3]) {
        const before = count * 760;
        assert.deepEqual(render('sign', { count }, before), render('revisit', { count }, before));
        assert.notDeepEqual(render('sign', { count }, before + 450), render('revisit', { count }, before + 450));
    }
});

const mail = { place: 'fireflies', side: 'left', count: 3, shape: 'moon' };
const otherSide = { ...mail, side: 'right' };
const otherPlace = { ...otherSide, place: 'bells' };
const mailBeats = ['post', 'hide', 'find', 'peek', 'empty', 'letter', 'thanks'];

test('private letter choices and the location of a missed letter stay off the searcher’s map', () => {
    for (const beat of mailBeats) {
        const hand = { ...mail, hand: true };
        assert.deepEqual(render(beat, hand), render(beat, { ...otherPlace, hand: true }), beat);
        assert.notDeepEqual(render(beat, hand), render(beat, mail), beat);
    }
    assert.notDeepEqual(render('hide', mail), render('hide', otherSide));
    assert.deepEqual(render('find', mail), render('find', otherPlace));
    assert.deepEqual(render('peek', mail), render('peek', otherSide));
    assert.deepEqual(render('peek', mail), render('hide', { ...mail, side: null }));
    assert.notDeepEqual(render('empty', mail), render('empty', otherSide));
    for (const beat of ['find', 'peek', 'empty']) {
        assert.deepEqual(render(beat, mail), render(beat, { ...mail, clue: 'fireflies', flashes: 1 }));
    }
});

test('both selectable bushes move with the actual landmark and only the opened leaf carries the sign', () => {
    const shifted = toys.map(row => row.id === 'bells' ? { ...row, x: row.x + 32 } : row);
    for (const beat of ['find', 'peek', 'hide', 'empty', 'letter']) {
        const shiftedFrame = render(beat, otherPlace, 500, false, shifted);
        assert.notDeepEqual(render(beat, otherPlace), shiftedFrame, beat);
    }
    assert.deepEqual(render('peek', mail), render('peek', mail, 500, false, shifted));
    const star = { ...mail, shape: 'star', count: 1 };
    assert.deepEqual(render('letter', mail, 800), render('letter', star, 800));
    for (const beat of ['post', 'letter', 'thanks']) {
        const done = render(beat, mail, 4500);
        assert.notDeepEqual(done, render(beat, { ...mail, shape: 'star' }, 4500));
        assert.notDeepEqual(done, render(beat, { ...mail, count: 1 }, 4500));
    }
});

test('mail effects hold their final frames and reduced motion shows the whole folded-paper story at once', () => {
    for (const beat of mailBeats) {
        assert.deepEqual(render(beat, mail, 0, true), render(beat, mail, 9500, true), beat);
    }
    for (const [beat, end] of [['letter', 4500], ['thanks', 3500]]) {
        const done = render(beat, mail, end);
        assert.notDeepEqual(done, render(beat, mail, end / 2));
        assert.deepEqual(done, render(beat, mail, end + 3500));
        assert.notDeepEqual(render(beat, mail, 0, true), render(beat, { ...mail, count: 1 }, 0, true));
    }
});

const meeting = { place: 'bells', shape: 'star', count: 3 };
const together = { ...meeting, warm: true, cool: true };

test('the meeting, lamps and bridge follow only the agreed landmark, including on a moved map', () => {
    for (const place of ['bells', 'fireflies']) {
        const props = { ...together, place };
        const moved = toys.map(p => p.id === place ? { ...p, x: p.x - 31, y: p.y + 11 } : p);
        for (const beat of ['meeting', 'weave', 'bridge']) {
            const still = render(beat, props, 0, true);
            assert.deepEqual(still, render(beat, props, 9100, true), beat);
            assert.notDeepEqual(still, render(beat, props, 0, true, moved), beat);
            const other = { ...props, place: place === 'bells' ? 'fireflies' : 'bells' };
            assert.deepEqual(render(beat, other), render(beat, other, 500, false, moved), beat);
        }
        assert.notDeepEqual(render('meeting', props, 0), render('meeting', props, 920));
        for (const alt of [{ shape: 'moon' }, { count: 1 }]) {
            const changed = { ...props, ...alt };
            assert.notDeepEqual(render('meeting', props, 0, true), render('meeting', changed, 0, true));
            assert.deepEqual(render('bridge', props, 2500), render('bridge', changed, 2500));
            assert.notDeepEqual(render('bridge', props, 6000), render('bridge', changed, 6000));
        }
    }
});

test('each partner can light and withdraw a distinct lamp without starting the arch', () => {
    for (const reduced of [false, true]) {
        const weave = props => render('weave', { ...meeting, ...props }, 800, reduced);
        const dark = weave({}), warm = weave({ warm: true }), cool = weave({ cool: true });
        const both = weave(together);
        assert.notDeepEqual(warm, cool);
        for (const one of [warm, cool]) {
            assert.notDeepEqual(one, dark);
            assert.notDeepEqual(one, both);
        }
        assert.deepEqual(warm, weave({ ...together, cool: false }));
        assert.deepEqual(cool, weave({ ...together, warm: false }));
        assert.deepEqual(dark, weave({ warm: false, cool: false }));
        assert.notDeepEqual(both, render('bridge', together, 6000, reduced));
    }
});

test('the joined lights meet, weave back to opposite banks and hold the agreed sign after six seconds', () => {
    const frame = ms => render('bridge', together, ms);
    const stitches = ops => ops.filter(([op]) => op === 'lineTo').length;
    assert.deepEqual(frame(0), render('weave', together, 0));
    assert.ok(stitches(frame(2500)) > stitches(frame(500)));
    assert.ok(stitches(frame(3400)) > stitches(frame(2500)));
    const final = frame(6000);
    assert.notDeepEqual(frame(4100), final);
    assert.deepEqual(frame(12500), final);
    assert.deepEqual(render('bridge', together, 0, true), final);
});
