import test from 'node:test';
import assert from 'node:assert/strict';
import { createStrokeTracer, densify, drawMmahGlyph, drawTraceGuide } from '../hanzi/runtime/writing.js';

test('demo follows arc length continuously, with shorter dots and a pause at a turn', async () => {
  const paths = [
    [[0, 0], [10, 0]],
    [[0, 0], [2, 0], [40, 0]],
    densify([[0, 0], [20, 0], [20, 20]], 1),
  ];
  const tracer = createStrokeTracer({ localMedians: paths });
  const durations = [], positions = [];
  await tracer.runDemo({
    async wait() {},
    async tween(ms, update) {
      durations.push(ms);
      const points = [];
      for (const t of [0, 0.4, 0.5, 0.6, 1]) {
        update(t);
        points.push(tracer.pen);
      }
      positions.push(points);
    },
  });
  assert.ok(durations[0] < durations[1] && durations[1] < durations[2]);
  assert.ok(Math.abs(positions[1][2][0] - 20) < 1e-9);
  assert.deepEqual(positions[2][2], [20, 0]);
  assert.ok(positions[2][1][0] > 16 && positions[2][3][1] < 4);
  for (const [i, points] of positions.entries()) {
    assert.deepEqual(points[0], paths[i][0]);
    assert.deepEqual(points.at(-1), paths[i].at(-1));
  }
  assert.equal(tracer.pen, null);
});

test('handwriting keeps the tip between sparse samples and clears it on cancellation', () => {
  const tracer = createStrokeTracer({ localMedians: [[[10, 10], [70, 10]]] });
  tracer.pointerDown({ x: 10, y: 10 });
  tracer.pointerMove({ x: 33, y: 10 });
  assert.deepEqual(tracer.pen, [33, 10]);
  tracer.pointerUp({ cancel: true });
  assert.equal(tracer.pen, null);
  assert.deepEqual(tracer.progress, [0]);
});

test('ink stays close to the tip on a short stroke and fills the exact outline when finished', () => {
  const outline = {}, filled = [], front = [];
  const ctx = {
    save() {}, restore() {}, scale() {}, translate() {}, beginPath() {}, moveTo() {},
    clip(p) { assert.equal(p, outline); },
    arc(x, y, radius) { front.push(x + radius); },
    fill(p) { filled.push(p); },
  };
  const line = densify([[0, 0], [120, 0]]);
  for (const progress of [0.01, 0.25, 0.5, 0.85]) {
    front.length = 0;
    drawMmahGlyph(ctx, [outline], [line], [progress]);
    const lead = Math.max(...front) - 120 * progress;
    assert.ok(lead >= 0 && lead <= 18);
  }
  drawMmahGlyph(ctx, [outline], [line], [1]);
  assert.equal(filled.at(-1), outline);
});

test('the guide trims its dashes at the current crossing and reduced motion stops the idle pulse', () => {
  const line = [[0, 0], [20, 10], [20, 20], [20, 10], [30, 10]];
  const guide = options => {
    const dashes = [], circles = [];
    let dashed;
    const ctx = {
      globalAlpha: 1,
      save() {}, restore() {}, beginPath() {}, closePath() {}, translate() {}, rotate() {},
      stroke() {}, fill() {}, fillRect() {}, createRadialGradient: () => ({ addColorStop() {} }),
      setLineDash(pattern) { dashed = !!pattern.length; },
      moveTo(x, y) { if (dashed) dashes.push([x, y]); },
      lineTo(x, y) { if (dashed) dashes.push([x, y]); },
      arc(x, y, r) { circles.push([x, y, r]); },
    };
    drawTraceGuide(ctx, line, options);
    return { dashes, circles };
  };
  const active = guide({ pen: line[3], progress: 0.75 });
  assert.deepEqual(active.dashes, line.slice(3));
  assert.deepEqual(guide({ clock: 10, reduceMotion: true }), guide({ clock: 640, reduceMotion: true }));
});
