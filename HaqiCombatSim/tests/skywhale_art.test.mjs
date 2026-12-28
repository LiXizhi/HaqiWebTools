import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { drawWhale, drawPod, drawVista } from '../js/adventure/renderer/skywhale_art.js';

const previous = globalThis.Path2D;
before(() => {
    globalThis.Path2D = class { constructor(d) { this.d = d; } };
});
after(() => {
    if (previous) globalThis.Path2D = previous;
    else delete globalThis.Path2D;
});

// Record actual drawing operations and catch malformed transforms without a DOM or image loader.
function frame(draw, args, time, options) {
    const ops = [], stack = [];
    const c = new Proxy({ fillStyle: 'initial' }, {
        get(target, key) {
            if (Object.hasOwn(target, key)) return target[key];
            return (...a) => {
                if (key === 'save') stack.push({ ...target });
                if (key === 'restore') {
                    assert.ok(stack.length > 0);
                    for (const name of Object.keys(target)) delete target[name];
                    Object.assign(target, stack.pop());
                }
                if (key === 'ellipse') assert.ok(a[2] > 0 && a[3] > 0);
                for (const n of a) if (typeof n === 'number') assert.ok(Number.isFinite(n));
                ops.push([key, ...a]);
                if (/Gradient$/.test(key)) return { addColorStop: (...values) => ops.push(['stop', ...values]) };
            };
        },
        set(target, key, value) {
            target[key] = value;
            ops.push([key, value]);
            return true;
        },
    });
    draw(c, ...args, time, Object.freeze(options));
    assert.equal(stack.length, 0);
    assert.deepEqual({ ...c }, { fillStyle: 'initial' });
    return JSON.stringify(ops);
}

const cases = [
    [drawWhale, [50, 60, 64]],
    [drawPod, [12, 19, 330, 169]],
    [drawVista, [350, 172]],
];
test('the three landmark silhouettes and each return of the pod remain distinct at rest', () => {
    for (const [draw, args] of cases) {
        const stamps = new Set();
        for (const sky of ['flood', 'gust', 'glow']) for (let bond = 0; bond <= 3; bond++) {
            const opt = { sky, seed: 0xffffabcd, bond, reduce: true };
            const stamp = frame(draw, args, 1150, opt);
            assert.ok(stamp === frame(draw, args, 9409, opt));
            stamps.add(stamp);
        }
        assert.equal(stamps.size, 12);
    }
});

test('a visit animates from a reproducible phase, supports mirroring and clips within the supplied stage', () => {
    for (const [draw, args] of cases) {
        const opts = { seed: 3, sky: 'glow', bond: 3 };
        const stamp = frame(draw, args, 920, opts);
        assert.ok(stamp === frame(draw, args, 920, opts));
        assert.ok(stamp !== frame(draw, args, 1160, opts));
        assert.ok(stamp !== frame(draw, args, 920, { ...opts, flip: true }));
        if (draw !== drawWhale) {
            const ops = JSON.parse(stamp);
            assert.deepEqual(ops.find(r => r[0] === 'rect'), ['rect', 0, 0, ...args.slice(-2)]);
            assert.ok(ops.findIndex(r => r[0] === 'clip') < ops.findIndex(r => r[0] === 'fill'));
        }
        assert.equal(frame(draw, [...args.slice(0, -1), 0], 920, opts), '[]');
    }
});

test('preserved markings and sky remember which trip a photo came from without needing a clock', () => {
    for (const [draw, args] of [[drawWhale, [0, 0, 260]], [drawVista, [320, 200]]]) {
        const print = seed => frame(draw, args, 0, { seed, reduce: true, sky: 'flood', bond: 2 });
        assert.ok(print(511) !== print(512));
    }
});

test('the fish guide, a quiet rest, a lost trail, wind and star showers read differently in stills', () => {
    for (const [draw, args] of cases.slice(1)) {
        const images = new Set();
        for (const style of ['lost', 'rest', 'wild', 'calm']) for (const fish of [false, true]) {
            const opts = { style, fish, bond: 1, reduce: true };
            const prior = frame(draw, args, 14, opts);
            assert.ok(prior === frame(draw, args, 843, opts));
            images.add(prior);
        }
        assert.equal(images.size, 8);
    }
});
