import test from 'node:test';
import assert from 'node:assert/strict';
import { drawRoam } from '../js/adventure/renderer/roam_art.js';
import { gifts, ways, guests } from '../js/roam_gift_core.js';
import { roamPlaces } from '../js/roam_places_core.js';

const place = roamPlaces[0];
const names = Object.keys(gifts);
const routes = Object.keys(ways);
const kinds = Object.keys(guests);
const site = { ...place, kind: 'duck', phase: 'live', taken: [true, false] };
const giftsAndRoutes = names.flatMap(gift => routes.map(way => ({ gift, way })));

// Capture actual world-space drawing calls, including the first translation
// for the destination circle, the actor and the final celebration.
function picture(s, { promise, t = 2, reduced = false, pass = 'all', peer, hero } = {}) {
    const commands = [];
    let depth = 0;
    const c = new Proxy({}, {
        set(_, k, value) { commands.push([k, value]); return true; },
        get(_, k) {
            return (...args) => {
                if (k === 'save') depth++;
                if (k === 'restore') assert.ok(--depth >= 0);
                if (k === 'scale') assert.ok(args[0] && args[1]);
                for (const n of args) if (typeof n === 'number') assert.ok(Number.isFinite(n));
                commands.push([k, ...args]);
                if (k.endsWith('Gradient')) return { addColorStop: (...a) => commands.push(['stop', ...a]) };
            };
        },
    });
    const scene = Object.freeze({ sites: s ? [Object.freeze(s)] : [], promise: Object.freeze(promise), peer });
    const active = drawRoam(c, scene, t, reduced, pass, null, hero);
    assert.equal(depth, 0);
    const first = op => commands.find(([k]) => k === op)?.slice(1);
    return { active, image: JSON.stringify(commands), anchor: first('translate'), angle: first('rotate')?.[0] };
}

test('the sender’s gift cannot be inferred before opening the book', () => {
    const base = { ...place, kind: 'kite', clue: 'sprout', move: .55 };
    for (const phase of ['waiting', 'together', 'letter', 'open']) {
        const frames = names.map(gift => picture(null, { promise: { ...base, phase, gift } }).image);
        frames.push(picture(null, { promise: { ...base, phase } }).image);
        assert.equal(new Set(frames).size, phase === 'open' ? 5 : 1);
    }
    for (const gift of names) {
        const promise = { ...base, phase: 'open', gift };
        const still = picture(null, { promise, reduced: true });
        const final = picture(null, { promise: { ...promise, move: 1 }, t: 50 });
        assert.ok(!still.active && !final.active && still.image === final.image);
    }
});

test('twelve hidden signs distinguish the gift and response but never the guest or second gift', () => {
    const hidden = new Set();
    for (const route of giftsAndRoutes) {
        const stub = { ...place, phase: 'hidden', kind: null, ...route };
        const image = picture(stub).image;
        hidden.add(image);
        for (const kind of kinds) {
            assert.ok(image === picture({ ...stub, kind, cross: 'seed' }).image);
        }
        for (const phase of ['found', 'live']) {
            const visible = { ...site, phase, ...route };
            assert.ok(picture(visible).image === picture({ ...visible, cross: 'shell' }).image);
        }
    }
    assert.equal(hidden.size, 12);
});

test('all guests follow the letter from A and B to the same final circle and keepsake', () => {
    for (const kind of kinds) for (const route of giftsAndRoutes) {
        const s = { ...site, kind, ...route, stage: 1, progress: .33 };
        const dest = s.way === 'light' ? s : s.way === 'listen' ? s.a : s.b;
        const from = s.way === 'listen' ? s.b : s.a;
        const ground = picture(s, { pass: 'ground' });
        assert.deepEqual(ground.anchor, [dest.x, dest.y]);
        assert.equal(ground.angle, Math.atan2(dest.y - from.y, dest.x - from.x));
        assert.deepEqual(picture(s, { pass: 'objects' }).anchor, ground.anchor);
        assert.deepEqual(picture({ ...s, stage: 0 }, { pass: 'ground' }).anchor, [s.a.x, s.a.y]);
        assert.deepEqual(picture({ ...s, stage: 0 }, { pass: 'objects' }).anchor, [s.x, s.y]);
        for (const move of [0, .45, 1]) {
            const frame = picture({ ...s, phase: 'done', stage: undefined, move });
            assert.deepEqual(frame.anchor, ground.anchor);
            assert.equal(frame.active, move < 1);
        }
    }
});

test('each reply celebrates separately, with a second gift only at the finish', () => {
    const frames = new Set();
    for (const route of giftsAndRoutes) {
        const s = { ...site, ...route, phase: 'done', move: .5 };
        // The independent peer ring keeps pulsing on the ground layer.
        const options = { hero: place.a, peer: place.b, pass: 'objects' };
        frames.add(picture(s, options).image);
        const variants = new Set([undefined, ...names].map(cross => {
            const still = picture({ ...s, cross }, { ...options, reduced: true });
            const final = picture({ ...s, cross, move: 1 }, { ...options, t: 81 });
            assert.ok(!still.active && !final.active && still.image === final.image);
            return still.image;
        }));
        assert.equal(variants.size, 5);
    }
    assert.equal(frames.size, 12);
});

test('partial and unknown marks leave the ordinary encounter untouched', () => {
    for (const phase of ['hidden', 'found', 'live', 'done']) {
        const s = { ...site, phase, stage: 1, move: .35 };
        const normal = picture(s).image;
        for (const partial of [{ gift: 'shell' }, { way: 'listen' }, { gift: 'shell', way: 'unknown' },
            { gift: 'toString', way: 'sail' }, { cross: 'feather' }]) {
            assert.ok(normal === picture({ ...s, ...partial }).image);
        }
    }
});
