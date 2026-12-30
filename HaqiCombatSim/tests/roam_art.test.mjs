import assert from 'node:assert/strict';
import test from 'node:test';
import { newRoam, roamView, wonders } from '../js/roam_core.js';
import { echoOf } from '../js/roam_echo_core.js';
import { roamPlaces } from '../js/roam_places_core.js';
import { drawRoam } from '../js/adventure/renderer/roam_art.js';

const here = roamPlaces[0];
const kinds = Object.keys(wonders);
const live = { ...here, kind: 'duck', phase: 'live', progress: 0, taken: [false, false] };

// The map already has its camera transform and style applied. Record paths
// and paints, checking these survive two independent render passes.
function picture(site, { time = 3, reduced = false, pass = 'all', view, peer, hero, note, promise } = {}) {
    const paths = [], stack = [];
    const style = { globalAlpha: .9, lineCap: 'butt', lineJoin: 'bevel' };
    let state = { ...style };
    const scene = Object.freeze({ sites: Object.freeze([Object.freeze(site)]), peer, note, promise: Object.freeze(promise) });
    const c = new Proxy({}, {
        get(_, key) {
            if (Object.hasOwn(state, key)) return state[key];
            return (...args) => {
                if (key === 'save') stack.push({ ...state });
                if (key === 'restore') {
                    assert.ok(stack.length);
                    state = stack.pop();
                }
                if (key === 'ellipse') assert.ok(args[2] > 0 && args[3] > 0);
                if (key === 'scale') assert.ok(args[0] && args[1]);
                for (const a of args) if (typeof a === 'number') assert.ok(Number.isFinite(a));
                paths.push([key, ...args]);
                if (key.endsWith('Gradient')) return { addColorStop: (...args) => paths.push(['color', ...args]) };
            };
        },
        set(_, key, value) {
            paths.push([key, value]);
            state[key] = value;
            return true;
        },
    });
    const active = drawRoam(c, scene, time, reduced, pass, view, hero);
    assert.equal(stack.length, 0);
    assert.deepEqual(state, style);
    return { active, art: JSON.stringify(paths), painted: paths.some(([key]) => key === 'fill') };
}

test('the real hidden snapshot (kind withheld) has a glint but never spoils the discovery', () => {
    const hidden = { ...here, ...roamView(newRoam(17), 0).sites[0] };
    const clue = picture(hidden);
    assert.equal(clue.painted, true);
    assert.equal(clue.active, false);
    const found = new Set();
    for (const kind of kinds) {
        assert.ok(picture({ ...hidden, kind }).art === clue.art);
        found.add(picture({ ...hidden, kind, phase: 'found' }).art);
    }
    assert.equal(found.size, 6);
    assert.ok(!found.has(clue.art));
});

test('pads, rendezvous, partner marker and progress respond on their own layers', () => {
    const ground = { pass: 'ground' }, objects = { pass: 'objects' };
    for (const kind of ['duck', 'sprout']) {
        const stages = [0, 1].map(stage => {
            const site = { ...live, kind, stage };
            const pads = new Set([[false, false], [true, false], [false, true], [true, true]]
                .map(taken => picture({ ...site, taken }, ground).art));
            assert.equal(pads.size, 4);
            assert.ok(picture(site, ground).art !== picture(site, { ...ground, peer: here.a }).art);
            assert.ok(picture(site, objects).art === picture(site, { ...objects, peer: here.a }).art);
            assert.ok(picture(site, objects).art !== picture({ ...site, progress: .6 }, objects).art);
            return picture(site, ground).art;
        });
        assert.ok(stages[0] !== stages[1]);
    }
    const one = { ...live, taken: [true, false], circles: [1, 0] };
    const both = { ...one, circles: [1, 1] };
    for (const reduced of [true, false]) {
        assert.notEqual(picture(one, { ...ground, reduced }).art, picture(both, { ...ground, reduced }).art);
        assert.equal(picture(one, { ...objects, reduced }).art, picture(both, { ...objects, reduced }).art);
    }
    assert.equal(picture(live).active, true);
    assert.equal(picture({ ...live, phase: 'done' }, ground).painted, false);
    const offscreen = picture(live, { view: { x: 0, y: 0, w: 200, h: 200 } });
    assert.equal(offscreen.painted, false);
    assert.equal(offscreen.active, false);
});

test('six reveals settle on distinct still souvenirs and reduced motion skips the flight', () => {
    const album = new Set();
    for (const kind of kinds) {
        const done = { ...here, phase: 'done', kind };
        const frames = [0, .16, .43, .79, 1].map(move => picture({ ...done, move }));
        assert.equal(new Set(frames.map(f => f.art)).size, frames.length);
        assert.deepEqual(frames.map(f => f.active), [true, true, true, true, false]);
        const end = frames.at(-1).art;
        assert.ok(end === picture({ ...done, move: 1 }, { time: 80 }).art);
        assert.ok(end === picture({ ...done, move: .06 }, { reduced: true }).art);
        album.add(end);
    }
    assert.equal(album.size, 6);
    for (const stage of [0, 1]) {
        const opts = { peer: here.a, reduced: true };
        const scene = { ...live, stage, taken: [true, false] };
        assert.equal(picture(scene, opts).active, false);
        assert.ok(picture(scene, opts).art === picture(scene, { ...opts, time: 103 }).art);
    }
});

test('the envelope is drawn only when shared, can sit by a keepsake and respects reduced motion', () => {
    const options = { note: here, hero: here };
    const site = { ...live, phase: 'done', move: 1 };
    const still = { ...options, reduced: true };
    assert.ok(picture(site).art === picture(site, { hero: here }).art);
    assert.ok(picture(site, options).art !== picture(site).art);
    assert.ok(picture(site, options).art !== picture(site, { ...options, time: 2 }).art);
    assert.ok(picture(site, still).art === picture(site, { ...still, time: 2 }).art);
    assert.equal(picture(site, { ...options, pass: 'ground' }).painted, false);
    assert.equal(picture({}, options).painted, true);
});

test('the book shows yesterday’s illustration, two arrivals, sealed letter and individual clues', () => {
    const album = new Set();
    for (const kind of [...kinds, null]) {
        const phases = new Set();
        for (const phase of ['waiting', 'together', 'letter', 'open']) {
            const promise = { ...here, kind, phase, move: 1 };
            const frame = picture({}, { promise, reduced: true });
            assert.ok(frame.painted && !frame.active);
            assert.ok(frame.art === picture({}, { promise, reduced: true, time: 44 }).art);
            phases.add(frame.art);
            album.add(frame.art);
            if (!kind) continue;
            const clues = [0, 1].map(side => {
                const clue = echoOf(kind, side).next;
                return picture({}, { promise: { ...promise, clue }, reduced: true }).art;
            });
            assert.equal(new Set([frame.art, ...clues]).size, 3);
        }
        assert.equal(phases.size, 4);
    }
    assert.equal(album.size, 28);
});

test('the pop-up animates only during opening and never exposes a hidden site underneath', () => {
    const promise = { ...here, kind: 'kite', clue: 'sprout', phase: 'open', move: .34 };
    const shots = [0, .19, .32, .57, 1].map(move => picture({}, { promise: { ...promise, move } }));
    assert.equal(new Set(shots.map(s => s.art)).size, 5);
    assert.deepEqual(shots.map(s => s.active), [true, true, true, true, false]);
    assert.ok(shots.at(-1).art === picture({}, { promise, time: 95, reduced: true }).art);
    assert.equal(picture({}, { promise, pass: 'ground' }).painted, false);
    const away = picture({}, { promise, view: { x: 0, y: 0, w: 200, h: 200 } });
    assert.ok(!away.active && !away.painted);
    const hidden = { ...here, kind: null, phase: 'hidden' };
    assert.ok(picture(hidden, { promise }).art === picture({ ...hidden, kind: 'star' }, { promise }).art);
});

test('a reunion on a busy trail leaves the original find and both faces visible', () => {
    const promise = { ...here, kind: 'duck', clue: 'boat', phase: 'letter' };
    for (const side of [-1, 1]) {
        const hero = { x: here.x - 45 * side, y: here.y };
        const peer = { x: here.x + 45 * side, y: here.y };
        const scene = { hero, peer, note: here, reduced: true, pass: 'objects' };
        const before = JSON.parse(picture(live, scene).art);
        const after = JSON.parse(picture(live, { ...scene, promise }).art);
        // The book has its own frame of reference after the site and letter.
        assert.deepEqual(after.slice(0, before.length - 1), before.slice(0, -1));
        const [, x, y] = after.slice(before.length - 1).find(([op]) => op === 'translate');
        assert.ok(y > here.y + 36 && y < here.y + 72);
        assert.ok((x - here.x) * side < 0 && Math.abs(x - here.x) < 40);
    }
});
