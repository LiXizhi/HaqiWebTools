import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { drawRelayMark } from '../js/adventure/renderer/relay_art.js';
import { drawFieldPrint } from '../js/adventure/renderer/weather_art.js';
import { relayName, relayWords, relayQuestion } from '../js/weather_relay_core.js';

const original = globalThis.Path2D;
before(() => {
    globalThis.Path2D = class { constructor(d) { this.d = d; } };
});
after(() => {
    if (original) globalThis.Path2D = original;
    else delete globalThis.Path2D;
});

const types = ['flood', 'gust', 'glow'];
const modes = ['bank', 'deep', 'guide'];
const relay = Object.freeze({
    source: '金色山谷东口', fromType: 'glow', mode: 'guide', stage: 2, hops: 12, star: true,
});
const card = {
    relay, type: 'gust', place: '小镇广场南侧', day: 20816, stage: 1, kind: 'bird', variant: 2, depth: 2,
    seed: 77, name: '乘风萤蝶', zh: '孵出了一只发光的蝴蝶。', en: 'What would you name this little one?',
};

function record(draw, options) {
    const stack = [], vector = [], text = [];
    const context = new Proxy({}, {
        set(c, key, value) {
            c[key] = value;
            vector.push([key, value]);
            return true;
        },
        get(c, op) {
            if (Object.hasOwn(c, op)) return c[op];
            return (...args) => {
                if (op === 'save') stack.push({ ...c });
                if (op === 'restore') {
                    assert.ok(stack.length > 0);
                    for (const k of Object.keys(c)) delete c[k];
                    Object.assign(c, stack.pop());
                }
                if (op === 'measureText') return { width: args[0].length * 11 };
                if (op === 'fillText') {
                    const [word, x, y, bound] = args;
                    assert.ok(x > 0 && y > 0 && y < 400 && bound > 0 && x < 320);
                    text.push(word);
                    return;
                }
                if (op === 'fill' || op === 'stroke') {
                    if (args.length) assert.ok(args[0].d.startsWith('M'));
                } else assert.ok(args.every(Number.isFinite), op + ' ' + args);
                vector.push([op, ...args]);
                if (op.endsWith('Gradient')) {
                    return { addColorStop: (pos, color) => vector.push([pos, color]) };
                }
            };
        },
    });
    draw(context, Object.freeze(options));
    assert.equal(stack.length, 0);
    assert.deepEqual(Object.keys(context), []);
    return { text: text.join('').replaceAll(' ', ''), image: JSON.stringify(vector) };
}

test('nine different cargos can be recognized on the road and carry a visible star', () => {
    const pins = new Set();
    for (const fromType of types) for (const mode of modes) {
        const args = { fromType, mode, size: 44 };
        const base = record(drawRelayMark, args).image;
        assert.ok(base !== record(drawRelayMark, { ...args, now: 1243 }).image);
        assert.ok(base === record(drawRelayMark, { ...args, now: 0 }).image);
        pins.add(base);
        pins.add(record(drawRelayMark, { ...args, star: true }).image);
    }
    assert.equal(pins.size, 18);
    assert.equal(record(drawRelayMark, { size: 0, fromType: 'glow', mode: 'deep' }).image, '[]');
});

test('all 27 postcards differ even with writing excluded and keep both stops when swapping captions', () => {
    const drawings = new Set();
    for (const fromType of types) for (const mode of modes) for (const type of types) {
        const data = { ...card, type, relay: Object.freeze({ ...relay, fromType, mode }) };
        const name = relayName(data);
        for (const [zh, en] of [relayWords(data), relayQuestion(data)]) {
            const { image, text } = record(drawFieldPrint, { ...data, name, zh, en });
            assert.ok(text.includes(name));
            assert.ok(text.includes('第12站'));
            assert.ok(text.includes('金色山谷东口→小镇广场南侧'));
            assert.ok(text.includes('2026.12.29'));
            assert.ok(text.includes(zh));
            assert.ok(text.includes(en.replaceAll(' ', '')));
            drawings.add(image);
        }
    }
    assert.equal(drawings.size, 27);
});

test('a saved print is stable and remembers both construction stages, detour, star and local animal', () => {
    const base = record(drawFieldPrint, card).image;
    assert.ok(base === record(drawFieldPrint, { ...card }).image);
    for (const delta of [{ stage: 2 }, { depth: 1 }, { kind: 'turtle' }, { variant: 1 }, { seed: 78 },
        { relay: { ...relay, stage: 3 } }, { relay: { ...relay, star: false } }]) {
        assert.ok(base !== record(drawFieldPrint, { ...card, ...delta }).image);
    }
    const plain = record(drawFieldPrint, { ...card, relay: null });
    assert.ok(plain.image !== base);
    assert.ok(!plain.text.includes(relay.source));
});
