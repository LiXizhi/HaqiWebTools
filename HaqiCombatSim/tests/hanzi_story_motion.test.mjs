import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import * as RT from '../hanzi/runtime/index.js';

const { characters } = JSON.parse(readFileSync(new URL('../hanzi/data/characters.json', import.meta.url)));
const directory = new URL('../hanzi/stories/', import.meta.url);
const examples = {
  yi: ['split', 260, 0],
  bu: ['shield', 0, -102],
  cheng: ['set', 0, 65],
  sheng: ['grow', 0, -158],
  yao_herb: ['gathered', 109, 48],
};

async function load(id) {
  const { default: build, meta } = await import(new URL('story_' + id + '.mjs', directory));
  const data = characters[meta.glyph];
  return { story: build(RT, data), medians: RT.prepareMedians(data.medians).local };
}

test('ground and courtyard backdrops reach the bottom through portrait zooms and rotation', () => {
  const camera = RT.createCamera();
  for (const [w, h] of [[390, 844], [844, 390], [1280, 720]]) {
    camera.resize(null, w, h, 2);
    for (const zoom of [0.8, 1, 1.35]) {
      camera.cam.z = zoom;
      camera.updateView();
      for (const parallax of [0.72, 0.85, 1]) {
        const bottom = camera.bottomEdge(1080, parallax);
        assert.ok(bottom >= 1080 && camera.toScreen(0, bottom, parallax).y > h);
      }
      let rect;
      camera.fillGround({ fillRect(...args) { rect = args; } }, 620);
      const [x, y, width, height] = rect;
      assert.equal(y, 620);
      assert.ok(camera.toScreen(x, y).x < 0);
      const edge = camera.toScreen(x + width, y + height);
      assert.ok(edge.x > w && edge.y > h);
    }
  }
});

// Record the paths in glyph coordinates, before the camera and device scaling.
function fixture(story, portrait) {
  const camera = RT.createCamera(story.layout);
  camera.resize(null, ...(portrait ? [390, 844] : [1440, 900]), 2);
  let depth = 0;
  const paths = [], arcs = [], pens = [];
  const ctx = {
    save() { depth++; }, restore() { assert.ok(--depth >= 0); },
    setTransform() {}, translate() {}, scale() {}, rotate() {}, setLineDash() {}, fill() {},
    arc(...args) { arcs.push(args); },
    beginPath() {}, moveTo(x, y) { paths.push([[x, y]]); },
    lineTo(x, y) { paths.at(-1).push([x, y]); },
    stroke() { pens.push([this.strokeStyle, this.lineWidth]); },
  };
  return {
    ctx, paths, arcs, pens, camera, layout: camera.layout, portrait, state: story.createState(),
    clock: 0, flags: { motionScale: 1, AUTO: false, reduceMotion: false },
    sound: { NOTE: RT.NOTE, pluck() {}, bell() {} },
    rand: RT.mulberry32(53), mode() {}, hint() {}, caption() {}, bg() {}, camTo() {},
    tween(ms, fn) { fn(0.5); fn(1); },
    action(label, fn) { this.activate = fn; },
    frame() { return new Promise(resolve => { this.tick = resolve; }); },
    balanced() { assert.equal(depth, 0); },
  };
}

test('every story with a glyph transition uses finite stroke paths in both layouts', async () => {
  for (const file of readdirSync(directory).filter(f => /^story_(?!pilot_).*\.mjs$/.test(f))) {
    const id = file.slice(6, -4);
    const { story, medians } = await load(id);
    const morph = RT.createStoryMorph(story, medians);
    for (const portrait of [false, true]) {
      const c = fixture(story, portrait);
      c.state.kaiAlpha = 0.35;
      const field = 'sealAlpha' in c.state ? 'sealAlpha' : 'oracleAlpha';
      c.state[field] = 0.65;
      morph.draw(c);
      c.balanced();
      assert.equal(c.paths.length, medians.length, file);
      assert.ok(c.paths.flat(2).every(Number.isFinite), file);
      if (id in examples) {
        const { rows } = story.morphSource(c);
        assert.equal(rows.length, medians.length);
        c.paths.length = 0;
        c.state.kaiAlpha = 0;
        c.state[field] = 1;
        morph.draw(c);
        const sketch = c.paths.splice(0);
        assert.deepEqual(sketch.map(line => line[0]), rows.map(row => row[1].slice(0, 2)));
        c.state[field] = 0.45;
        morph.draw(c);
        assert.notDeepEqual(c.paths, sketch);
        c.paths.length = 0;
        c.flags.reduceMotion = true;
        morph.draw(c);
        assert.deepEqual(c.paths, sketch);
        c.balanced();
      }
    }
  }
});

test('the bridge reuses the authored sketch, matches by position and direction, then lands on the medians', async () => {
  const { story } = await load('he');
  let calls = 0;
  story.drawSketch = (g, w) => {
    calls++;
    assert.equal(w.ancientStage, 1);
    g.lineWidth = 4;
    g.strokeStyle = '#1a9';
    g.beginPath();
    g.moveTo(82, 17);
    g.quadraticCurveTo(84, 41, 81, 74);
    g.stroke();
    g.strokeStyle = '#f70';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(19, 80);
    g.lineTo(19, 11);
    g.stroke();
  };
  const medians = [[[15, 14], [12, 76]], [[80, 11], [79, 72]]];
  const morph = RT.createStoryMorph(story, medians);
  for (const portrait of [false, true]) {
    const c = fixture(story, portrait);
    Object.assign(c.state, { sealAlpha: 0.92, kaiAlpha: 0.08 });
    morph.draw(c);
    assert.deepEqual(c.paths.map(path => path[0]), [[19, 11], [82, 17]]);
    assert.deepEqual(c.pens, [['#f70', 3], ['#1a9', 4]]);
    assert.ok(c.paths[1][16][0] > 82);
    c.paths.length = 0;
    Object.assign(c.state, { sealAlpha: 0.15, kaiAlpha: 0.85 });
    morph.draw(c);
    assert.deepEqual(c.paths.map(path => [path[0], path.at(-1)]), medians);
    c.paths.length = 0;
    c.flags.reduceMotion = true;
    morph.draw(c);
    assert.equal(c.paths.length, 0);
  }
  assert.equal(calls, 1);
});

test('one sketch box can supply a vertical, a turn, a baseline, and a repeated vertical', async () => {
  const { story } = await load('he');
  story.drawSketch = g => {
    g.beginPath();
    g.rect(20, 15, 60, 70);
    g.stroke();
  };
  const morph = RT.createStoryMorph(story, [
    [[20, 15], [20, 85]], [[20, 15], [80, 15], [80, 85]],
    [[20, 85], [80, 85]], [[23, 15], [23, 85]],
  ]);
  const c = fixture(story, true);
  Object.assign(c.state, { sealAlpha: 0.92, kaiAlpha: 0.08 });
  morph.draw(c);
  assert.deepEqual(c.paths.map(path => [path[0], path.at(-1)]), [
    [[20, 15], [20, 85]], [[20, 15], [80, 85]], [[20, 85], [80, 85]], [[20, 15], [20, 85]],
  ]);
});

test('multistep progress tracks the live story state, including counts, arrays and nonzero baselines', async () => {
  for (const file of readdirSync(directory).filter(f => /^story_(?!pilot_).*\.mjs$/.test(f))) {
    const { story } = await load(file.slice(6, -4));
    if (!story.interactionProgress) continue;
    const c = fixture(story, true);
    assert.equal(story.interactionProgress(c), 0, file);
  }
  for (const [id, change] of [['ge', { dewCount: 1 }], ['jin', { heat: 0.56 }], ['er_and', { cords: [1, 0, 1, 0] }]]) {
    const { story } = await load(id);
    const c = fixture(story, false);
    const guide = RT.createStoryInteraction(story);
    guide.reset('step', 0);
    Object.assign(c.state, change);
    guide.draw(c);
    assert.ok(Math.abs(story.interactionProgress(c) - 0.5) < 1e-8);
    const arc = c.arcs.at(-1);
    assert.ok(Math.abs(arc[4] - arc[3] - Math.PI) < 1e-8);
    c.arcs.length = 0;
    guide.reset(null, 0);
    guide.draw(c);
    assert.equal(c.arcs.length, 0);
    c.balanced();
  }
});

test('a cancelled chapter cannot clear the new drag guide on replay', async () => {
  const { story } = await load('yi');
  const c = fixture(story, true);
  const first = { ...story.scenes[1] }, second = { ...story.scenes[1] };
  const token = { dead: false };
  let cancel;
  c.frame = () => new Promise((resolve, reject) => { c.tick = resolve; cancel = reject; });
  const initial = first.enter(c, token);
  await Promise.resolve();
  token.dead = true;
  cancel(new RT.Cancelled());
  const replay = second.enter(c, {});
  await assert.rejects(initial, RT.Cancelled);
  const guide = RT.createStoryInteraction(story);
  guide.reset('replay', 0);
  guide.draw(c);
  assert.ok(c.paths.length > 0);
  assert.equal(first.onPointer, null);
  second.onPointer(c, { type: 'down', world: { x: 940, y: 540 } });
  second.onPointer(c, { type: 'up', world: { x: 940, y: 540 } });
  c.tick();
  await replay;
  assert.equal(c.state.split, 1);
});

for (const [id, [key, dx, dy]] of Object.entries(examples)) {
  test(id + ': drag, cancel, resume by button, automatic demonstration', async () => {
    const { story } = await load(id);
    const scene = story.scenes[1];
    const c = fixture(story, true);
    const guide = RT.createStoryInteraction(story);
    const playing = scene.enter(c, {});
    await Promise.resolve();
    assert.equal(c.state[key], 0);
    guide.reset('active', 0);
    guide.draw(c);
    c.balanced();
    assert.ok(c.paths.length > 0);
    const point = (type, x, y) => scene.onPointer(c, { type, world: { x: 945 + x, y: 510 + y } });
    point('down', 0, 0);
    point('move', dx, dy);
    const partial = c.state[key];
    assert.ok(partial > 0 && partial < 1);
    point('cancel', dx, dy);
    point('move', dx * 2, dy * 2);
    assert.equal(c.state[key], partial);
    c.activate();
    c.activate();
    c.tick();
    await playing;
    assert.equal(c.state[key], 1);
    assert.equal(scene.onPointer, null);
    const auto = fixture(story, false);
    auto.flags.AUTO = true;
    await scene.enter(auto, {});
    assert.equal(auto.state[key], 1);
    assert.equal(scene.onPointer, null);
  });
}
