import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createStrokeTracer, prepareMedians } from '../hanzi/runtime/writing.js';

const { characters } = JSON.parse(readFileSync(new URL('../hanzi/data/characters.json', import.meta.url), 'utf8'));
const stories = new URL('../hanzi/stories/', import.meta.url);
const strokes = [];
for (const name of readdirSync(stories).filter(name => /^story_.*\.mjs$/.test(name))) {
  const { meta } = await import(new URL(name, stories));
  if (!meta.output?.startsWith('hanzi/hanzi_')) continue;
  const { local } = prepareMedians(characters[meta.glyph].medians);
  local.forEach((points, i) => strokes.push({ id: meta.glyph + (i + 1), points }));
}

const point = ([x, y]) => ({ x, y });
const horizontal = [[10, 50], [90, 50]];
const demo = {
  async tween(ms, update) { update(0.5); update(1); },
  async wait() {},
};

function straight(points, end, steps) {
  const tracer = createStrokeTracer({ localMedians: [points] });
  const [x, y] = points[0];
  tracer.pointerDown({ x, y });
  for (let s = 1; s <= steps; s++) {
    tracer.pointerMove({ x: x + (end[0] - x) * s / steps, y: y + (end[1] - y) * s / steps });
  }
  return tracer.pointerUp();
}

test('V2: the same swipe is judged independently of pointer sampling frequency', () => {
  assert.ok(strokes.length > 0);
  for (const { id, points } of strokes) {
    const short = points[Math.floor((points.length - 1) * 0.33)];
    const sparse = straight(points, short, 1);
    assert.equal(sparse.accepted, false, id);
    for (const n of [3, 30]) {
      const dense = straight(points, short, n);
      assert.equal(dense.accepted, false, id);
      assert.ok(Math.abs(sparse.rollbackFrom - dense.rollbackFrom) < 1e-6, id);
    }
    // A straight shortcut through a turn need not pass, but the verdict
    // must not depend on how often the device delivered the same segment.
    const end = points.at(-1);
    assert.equal(straight(points, end, 1).accepted, straight(points, end, 120).accepted, id);
  }
});

test('V2: standard trajectories pass at all difficulties, reversed starts never do', () => {
  for (const difficulty of ['easy', 'normal', 'strict']) {
    for (const { id, points } of strokes) {
      const tracer = createStrokeTracer({ localMedians: [points], difficulty });
      assert.equal(tracer.pointerDown(point(points.at(-1))), false, id);
      assert.equal(tracer.pointerDown(point(points[0])), true, id);
      for (let s = 1; s < 10; s++) tracer.pointerMove(point(points[Math.round(s / 10 * (points.length - 1))]));
      assert.equal(tracer.pointerUp({ point: point(points.at(-1)) }).accepted, true, id + ' ' + difficulty);
      assert.equal(tracer.stats[0].attempts, 2);
    }
  }
});

test('V2: check start, direction, coverage and release while allowing a corrected excursion', () => {
  const tracer = createStrokeTracer({ localMedians: [horizontal] });
  assert.equal(tracer.pointerDown({ x: 50, y: 50 }), false);
  const attempt = (moves, cancel = false) => {
    assert.ok(tracer.pointerDown({ x: 10, y: 50 }));
    for (const p of moves) tracer.pointerMove(point(p));
    return tracer.pointerUp({ cancel }).accepted;
  };
  assert.equal(attempt([[-30, 50]]), false);
  assert.equal(attempt([[90, 50], [25, 50]]), false);
  assert.equal(attempt([[10, 10], [90, 10], [90, 50]]), false);
  assert.equal(attempt([[90, 50]], true), false);
  assert.equal(attempt([[35, 52], [35, 14], [35, 51], [82, 52]]), true);
  assert.equal(tracer.mode, 'manual');
  assert.equal(tracer.stats[0].usedDemo, false);
});

test('V2: one-stroke preview requires a retry and reports assisted handwriting separately', async () => {
  const events = [];
  const tracer = createStrokeTracer({ localMedians: [horizontal, horizontal], onProgressEvent: stat => events.push(stat) });
  tracer.pointerDown(point(horizontal[0]));
  tracer.pointerUp({ point: point(horizontal[1]) });
  assert.equal(await tracer.runStrokeDemo(demo), true);
  assert.deepEqual(tracer.progress, [1, 0]);
  assert.equal(tracer.pen, null);
  assert.equal(tracer.stroke, 1);
  assert.equal(events.length, 1);
  assert.equal(tracer.done, false);
  tracer.pointerDown(point(horizontal[0]));
  assert.ok(tracer.pointerUp({ point: point(horizontal[1]) }).accepted);
  assert.equal(tracer.mode, 'assisted');
  assert.deepEqual(events.map(e => [e.mode, e.usedDemo]), [['manual', false], ['assisted', true]]);
  tracer.reset();
  assert.equal(tracer.mode, 'manual');
  assert.deepEqual(tracer.stats, []);
  await tracer.runDemo(demo);
  assert.ok(tracer.done);
  assert.equal(tracer.mode, 'demo');
  assert.deepEqual(tracer.stats.map(e => [e.mode, e.usedDemo]), [['demo', true], ['demo', true]]);
});

test('V2: a late demo callback or finalizer cannot alter the next attempt after replay', async () => {
  for (const method of ['runStrokeDemo', 'runDemo']) {
    const tracer = createStrokeTracer({ localMedians: [horizontal] });
    const pending = [];
    const options = { tween: (_, update) => new Promise(resolve => pending.push({ update, resolve })) };
    const previous = tracer[method](options);
    tracer.reset();
    const next = tracer.runStrokeDemo(options);
    pending[1].update(0.5);
    pending[0].update(1);
    pending[0].resolve();
    assert.equal(await previous, false);
    assert.equal(tracer.demoing, true);
    assert.equal(tracer.progress[0], 0.5);
    assert.equal(tracer.stroke, 0);
    pending[1].resolve();
    assert.equal(await next, true);
    assert.equal(tracer.demoing, false);
    assert.deepEqual(tracer.progress, [0]);
  }
});
