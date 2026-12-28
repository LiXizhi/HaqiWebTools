import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { drawBeacon, drawFieldPrint, drawFront } from '../js/adventure/renderer/weather_art.js';
import { fronts, trailName, trailWords } from '../js/weather_trails_core.js';

const oldPath = globalThis.Path2D;
before(() => {
    globalThis.Path2D = class { constructor(path) { this.path = path; } };
});
after(() => {
    if (oldPath === undefined) delete globalThis.Path2D;
    else globalThis.Path2D = oldPath;
});

function trace(draw, args) {
    const stack = [], ops = [], text = [];
    // Record vector commands without rasterizing or requiring a native canvas.
    const context = new Proxy({ globalAlpha: .8 }, {
        set(o, k, v) {
            if (k === 'globalAlpha') assert.ok(v >= 0 && v <= 1);
            ops.push([k, v]);
            o[k] = v;
            return true;
        },
        get(o, key) {
            if (key in o) return o[key];
            return (...params) => {
                ops.push([key, ...params]);
                if (key === 'save') stack.push({ ...o });
                if (key === 'restore') {
                    assert.ok(stack.length);
                    for (const k of Object.keys(o)) delete o[k];
                    Object.assign(o, stack.pop());
                }
                if (key === 'measureText') return { width: params[0].length * 11 };
                if (key === 'fillText') text.push(params.shift());
                if (key === 'fill' || key === 'stroke') {
                    if (params.length) assert.ok(params[0].path.startsWith('M'));
                } else {
                    assert.ok(params.every(Number.isFinite), String(key));
                    if (key === 'ellipse') assert.ok(params[2] > 0 && params[3] > 0);
                }
                if (key.endsWith('Gradient')) {
                    return { addColorStop: (pos, color) => {
                        assert.ok(pos >= 0 && pos <= 1);
                        ops.push([pos, color]);
                    } };
                }
            };
        }
    });
    draw(context, Object.freeze(args));
    assert.equal(stack.length, 0);
    assert.equal(context.globalAlpha, .8);
    assert.ok(!ops.some(([key]) => ['clearRect', 'drawImage', 'getImageData'].includes(key)));
    return { bytes: JSON.stringify(ops), text: text.join('').replaceAll(' ', '') };
}

test('weather leaves the underlying map intact, animates, and supports a still when motion is reduced', () => {
    const frames = new Set();
    for (const type of Object.keys(fronts)) {
        const args = { type, w: 390, h: 844, rare: true };
        const still = trace(drawFront, args);
        assert.ok(still.bytes === trace(drawFront, { ...args, now: 0 }).bytes);
        assert.ok(still.bytes !== trace(drawFront, { ...args, now: 2170 }).bytes);
        assert.ok(still.bytes !== trace(drawFront, { ...args, power: .38 }).bytes);
        assert.ok(still.bytes !== trace(drawFront, { ...args, rare: false }).bytes);
        assert.equal(trace(drawFront, { ...args, power: 0 }).bytes, '[]');
        assert.equal(trace(drawFront, { ...args, w: 0 }).bytes, '[]');
        frames.add(still.bytes);
    }
    assert.equal(frames.size, 3);
});

test('each relic, completed landmark and returning landmark has its own world pin', () => {
    const pins = new Set();
    for (const type of Object.keys(fronts)) {
        for (const rare of [true, false]) for (const restored of [true, false]) {
            const args = { type, size: 54, rare, restored };
            const pin = trace(drawBeacon, args);
            assert.ok(pin.bytes !== trace(drawBeacon, { ...args, now: 940 }).bytes);
            pins.add(pin.bytes);
        }
    }
    assert.equal(pins.size, 12);
});

test('keepsakes remember their date, reward, bilingual caption, repair stage and local wildlife', () => {
    for (const type of Object.keys(fronts)) {
        const prints = new Set();
        for (const depth of [1, 2]) for (const rare of [true, false]) {
            const args = { type, day: 20815, place: '小镇广场南侧', kind: 'turtle', variant: 2,
                depth, rare, seed: 928, privateId: 'never-print-this' };
            const [zh, en] = trailWords(args);
            const name = trailName(args);
            for (let stage = 0; stage < 4; stage++) {
                const data = { ...args, stage, zh, en, name };
                const shot = trace(drawFieldPrint, data);
                for (const part of [data.place, name, zh, en, '2026.12.28']) {
                    assert.ok(shot.text.includes(part.replaceAll(' ', '')));
                }
                assert.ok(!shot.bytes.includes(data.privateId));
                assert.ok(shot.bytes === trace(drawFieldPrint, data).bytes);
                assert.ok(shot.bytes !== trace(drawFieldPrint, { ...data, kind: 'fox' }).bytes);
                assert.ok(shot.bytes !== trace(drawFieldPrint, { ...data, seed: 929 }).bytes);
                prints.add(shot.bytes);
            }
        }
        assert.equal(prints.size, 16);
    }
});

