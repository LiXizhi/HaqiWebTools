import assert from 'node:assert/strict';
import test, { before, after } from 'node:test';
import { drawWildlife } from '../js/adventure/renderer/wildlife_art.js';
import { drawHabitat, drawPostcard } from '../js/adventure/renderer/wildlife_landscape.js';
import { coats, wildlife, wildName, habitats } from '../js/wildlife_core.js';

const nativePath = globalThis.Path2D;
before(() => {
    globalThis.Path2D = class { constructor(d) { this.d = d; } };
});
after(() => {
    if (nativePath === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = nativePath;
});

function picture(draw, data) {
    const ops = [];
    let depth = 0;
    function numbers(...args) {
        for (const n of args) assert.ok(Number.isFinite(n), 'invalid canvas coordinate ' + n);
    }
    const canvas = new Proxy({}, {
        set(_, k, v) {
            if (k === 'fillStyle' || k === 'strokeStyle') assert.ok(typeof v === 'string' || v?.addColorStop);
            ops.push([k, v]);
            return true;
        },
        get(_, k) {
            return (...args) => {
                ops.push([k, ...args]);
                if (k === 'save') depth++;
                else if (k === 'restore') assert.ok(--depth >= 0);
                else if (k === 'fill' || k === 'stroke') {
                    if (args.length) assert.ok(args[0].d.startsWith('M'));
                } else if (k === 'fillText' || k === 'measureText') {
                    assert.equal(typeof args[0], 'string');
                    numbers(...args.slice(1));
                    return { width: args[0].length * 15 };
                } else {
                    numbers(...args);
                    if (k === 'ellipse') assert.ok(args[2] > 0 && args[3] > 0);
                    if (k === 'scale') assert.ok(args[0] && args[1]);
                    if (k.endsWith('Gradient')) return { addColorStop: (...a) => ops.push(['gradient', ...a]) };
                }
            };
        },
    });
    draw(canvas, Object.freeze(data));
    assert.equal(depth, 0);
    return { ops, image: JSON.stringify(ops) };
}

const kinds = Object.keys(wildlife);
const themes = [...new Set(habitats.map(p => p.theme))];

test('each species has one clear track that conceals its coat, and separate hiding and album poses', () => {
    const tracks = new Set(), poses = new Set();
    for (const kind of kinds) {
        const track = v => picture(drawWildlife, { kind, stage: 'track', variant: v, size: 35 }).image;
        assert.equal(new Set(coats.map((_, i) => track(i))).size, 1);
        tracks.add(track(0));
        for (const stage of ['hide', 'animal']) {
            for (let variant = 0; variant < coats.length; variant++) {
                const args = { kind, stage, variant, x: 80, y: 80, size: 160 };
                const first = picture(drawWildlife, args);
                const still = picture(drawWildlife, { ...args, now: 0 });
                assert.ok(first.image === still.image);
                assert.ok(first.image !== picture(drawWildlife, { ...args, now: 1400 }).image);
                const back = picture(drawWildlife, { ...args, face: -1 });
                assert.deepEqual(back.ops.find(op => op[0] === 'scale'), ['scale', -1.6, 1.6]);
                poses.add(first.image);
            }
        }
    }
    assert.equal(tracks.size, kinds.length);
    assert.equal(poses.size, kinds.length * 2 * coats.length);
    for (const bad of [{ kind: 'constructor' }, { size: 0 }, { x: NaN }])
        assert.equal(picture(drawWildlife, bad).ops.length, 0);
});

test('every habitat has three distinct shutter frames including a visible action in reduced motion', () => {
    const frames = new Set();
    for (const kind of kinds) for (const theme of themes) for (const pose of [0, 1, 2]) {
        const frame = picture(drawHabitat, { kind, theme, pose, now: 0 });
        assert.deepEqual(frame.ops.find(op => op[0] === 'rect'), ['rect', 0, 0, 320, 185]);
        assert.ok(frame.ops.some(op => op[0] === 'clip'));
        frames.add(frame.image);
    }
    assert.equal(frames.size, kinds.length * themes.length * 3);
});

test('a returning companion keeps its spot as the subject crosses the viewfinder', () => {
    const other = Object.freeze({ kind: 'turtle', variant: 1 });
    for (const lane of [0, 1, 2]) for (const flip of [0, 1]) {
        const companion = new Set();
        for (const x of [68, 159, 161, 252]) {
            const data = { kind: 'bird', lane, flip, x, other };
            const frame = picture(drawHabitat, data);
            const move = frame.ops.find(op => op[0] === 'translate' && op[2] === 119);
            assert.ok(move);
            companion.add(move[1]);
            assert.ok(frame.image !== picture(drawHabitat, { ...data, other: null }).image);
        }
        assert.equal(companion.size, 1);
    }
});

test('postcards retain the photographed pose and the bilingual note without private values or camera controls', () => {
    for (const [i, kind] of kinds.entries()) {
        const [zh, en] = wildlife[kind].note;
        const data = { kind, theme: themes[i], pose: 2, variant: i % coats.length,
            lane: 2, other: { kind, variant: 1 }, place: '观星台前', date: '2026.12.28', zh, en, privateId: 'private' };
        data.name = wildName(data);
        const card = picture(drawPostcard, data);
        const scene = picture(drawHabitat, data);
        assert.ok(card.image.includes(scene.image.slice(1, -1)));
        assert.ok(!card.image.includes('private'));
        const text = card.ops.filter(op => op[0] === 'fillText').map(op => op[1]).join(' ');
        for (const value of [data.name, zh, en, data.date, data.place]) assert.ok(text.includes(value));
    }
});
