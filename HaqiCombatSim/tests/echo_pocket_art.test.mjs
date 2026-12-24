import test from 'node:test';
import assert from 'node:assert/strict';
import { drawEchoSpring } from '../js/adventure/renderer/echo_spring_art.js';
import { toys } from '../js/echo_pocket_core.js';

const landmarks = [
    { id: 'spring', x: 1370, y: 1390 },
    { id: 'fireflies', x: 1324, y: 1520 },
    { id: 'bells', x: 1390, y: 1580 },
];
const items = Object.keys(toys);
const trail = Object.freeze({
    kind: 'bunny', gift: 'sun', secret: 'flower', place: 'bells', side: 'left', choice: 'left',
    shape: 'star', count: 3, guide: 0,
});
const packet = Object.freeze({ place: 'bells', owner: 0, seen: [true,true], item: 'kite' });

// Record styles and geometry as well as drawing order. The recorder has a
// real save/restore stack, including opacity and the outgoing stroke width.
function frame(beat, pocket = packet, ms = 0, { reduced = false, hand = false, rows = landmarks, gift } = {}) {
    const calls = [], stack = [];
    let styles = { globalAlpha: 1 };
    const c = new Proxy({}, {
        set(_, prop, value) {
            if (prop === 'globalAlpha') assert.ok(value >= 0 && value <= 1);
            calls.push([prop, value]);
            styles[prop] = value;
            return true;
        },
        get(_, prop) {
            if (Object.hasOwn(styles, prop)) return styles[prop];
            return (...args) => {
                if (prop === 'save') stack.push({ ...styles });
                if (prop === 'restore') {
                    assert.ok(stack.length);
                    styles = stack.pop();
                }
                if (prop === 'ellipse') assert.ok(args[2] > 0 && args[3] > 0);
                for (const n of args) if (typeof n === 'number') assert.ok(Number.isFinite(n));
                calls.push([prop, ...args]);
                if (prop.endsWith('Gradient')) return { addColorStop: (...stop) => calls.push(stop) };
            };
        },
    });
    const scene = { beat, phase: beat, since: 840, pocket: Object.freeze(pocket), hand };
    if (beat.startsWith('pocket')) scene.trail = gift || trail;
    drawEchoSpring(c, rows, Object.freeze(scene), ms + 840, reduced);
    assert.deepEqual(styles, { globalAlpha: 1 });
    assert.equal(stack.length, 0);
    return JSON.stringify(calls);
}

test('each clasp can light independently without giving away either the toy or the dedication', () => {
    for (const beat of ['pocketGuess', 'noteGuess']) {
        const states = new Set();
        for (const seen of [[false,false], [false,true], [true,false], [true,true]]) {
            const closed = { ...packet, seen };
            const expected = frame(beat, closed, 320);
            states.add(expected);
            for (const item of items) {
                assert.equal(frame(beat, { ...closed, item, wish:'pSmile', guesses:[item,item] }, 320), expected);
            }
            const unreadable = { ...closed, get item() { throw new Error('toy read while sealed'); } };
            assert.equal(frame(beat, unreadable, 320), expected);
            assert.equal(frame(beat, unreadable, 0, {reduced:true}), frame(beat, closed, 9100, {reduced:true}));
        }
        assert.equal(states.size, 4);
    }
});

test('holding up the paper requires both clasps and never alters a cover or the full reveal', () => {
    for (const beat of ['pocketGuess','noteGuess']) {
        const lit = { ...packet, lit:true };
        const reveal = beat.replace('Guess','Open');
        for (const seen of [[false,false],[false,true],[true,false]]) {
            const privateToy = { ...lit, seen, get item() { throw new Error('premature hint'); } };
            assert.equal(frame(beat,privateToy,450),frame(beat,{...packet,seen},450));
        }
        const details = new Set();
        for (const item of items) {
            const p = { ...lit, item };
            const still = frame(beat,p,0,{reduced:true});
            details.add(still);
            assert.equal(still,frame(beat,p,3200,{reduced:true}));
            assert.notEqual(still,frame(beat,packet,0,{reduced:true}));
            assert.notEqual(frame(beat,p,0),frame(beat,p,380));
            assert.equal(frame(beat,p,300,{hand:true}),frame('none'));
            assert.equal(frame(reveal,p,280),frame(reveal,{...packet,item},280));
            assert.equal(frame(reveal,p,3600),frame(reveal,{...packet,item},3600));
        }
        assert.equal(details.size,8);
    }
});

test('each hand-folded toy opens over time, settles by 3600 ms, and has the same still in reduced motion', () => {
    assert.equal(items.length, 8);
    for (const beat of ['pocketOpen','noteOpen']) {
        const finished = new Set();
        for (const item of items) {
            const p = { ...packet, item };
            const final = frame(beat, p, 3600);
            finished.add(final);
            assert.equal(final, frame(beat, p, 10000));
            assert.equal(final, frame(beat, p, 0, { reduced:true }));
            assert.equal(frame(beat,p,0),frame(beat,packet,0));
            let previous = frame(beat, p, 0);
            for (const ms of [160, 430, 520, 740, 910, 1240, 1650, 2270, 3140, 3600]) {
                const shot = frame(beat, p, ms);
                assert.notEqual(shot, previous, item + ' at ' + ms);
                previous = shot;
            }
        }
        assert.equal(finished.size, 8);
    }
});

test('the note shows the recipient colours at their landmark without requiring an existing trail', () => {
    for (const beat of ['pocketGuess','pocketOpen','noteGuess','noteOpen']) {
        const shot = frame(beat, packet, 3600);
        assert.notEqual(shot, frame(beat, { ...packet, owner:1 }, 3600));
        const shifted = id => landmarks.map(p => p.id === id ? { ...p, x:p.x+35, y:p.y-20 } : p);
        assert.notEqual(shot, frame(beat, packet, 3600, {rows:shifted('bells')}));
        assert.equal(shot, frame(beat, packet, 3600, {rows:shifted('fireflies')}));
        const tree = { ...packet, place:'fireflies' }, gift = { ...trail, place:'fireflies' };
        assert.notEqual(shot, frame(beat, tree, 3600, {gift}));
        assert.notEqual(frame(beat, tree, 3600, {gift}),frame(beat, tree, 3600, {gift,rows:shifted('fireflies')}));
    }
});

test('the first gift remains on the map with its sign, friend and chosen side', () => {
    for (const beat of ['pocketGuess', 'pocketOpen']) {
        const original = frame(beat, packet);
        for (const patch of [{kind:'whale'}, {gift:'drop'}, {secret:'wheel'}, {shape:'moon'}, {count:1}, {choice:'right'}]) {
            assert.notEqual(original, frame(beat, packet, 0, {gift:{...trail,...patch}}));
        }
    }
});

test('a handoff conceals both stories and unrecognized landmarks never draw on the wrong spot', () => {
    const normal = frame('none');
    for (const beat of ['pocketGuess','pocketOpen','noteGuess','noteOpen']) {
        assert.equal(normal,frame(beat,packet,3800,{hand:true}));
        assert.equal(normal,frame(beat,null));
        assert.equal(normal,frame(beat,{...packet,place:'other'},1900,{gift:{...trail,place:'other'}}));
    }
});
