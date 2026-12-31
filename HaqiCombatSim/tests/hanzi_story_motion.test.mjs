import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import * as RT from '../hanzi/runtime/index.js';
import { photography } from '../hanzi/stories/photography.mjs';
import { provideHanziPaths } from './helpers/hanzi_paths.mjs';

provideHanziPaths();
const { characters } = JSON.parse(readFileSync(new URL('../hanzi/data/characters.json', import.meta.url)));
const directory = new URL('../hanzi/stories/', import.meta.url);
const examples = {
  yi: ['split', 260, 0],
  bu: ['shield', 0, -102],
  cheng: ['set', 0, 65],
  sheng: ['grow', 0, -158],
  yao_herb: ['gathered', 109, 48],
};

// These stories paint their own final form, without a generic sketch overlay.
// Assert each actual landing, so losing a normal morph cannot pass.
const customGlyph = {
  dao: ['shape', 'knife'], di: ['shape', 'now'], duo: ['shape', 'now'], er_and: ['shape', 'now'],
  fang: ['shape', 'now'], feng_wind: ['hold', 1], guan_view: ['hold', 1], he: ['shape', 'now'],
  ke: ['big', 1], li_inside: ['board', 1], mai: ['bare', 1], qi: ['shape', 'now'],
  shi_time: ['shape', 'now'], yi_med: ['pic', 'now'], zhong_seed: ['shape', 'now'],
};

async function load(id) {
  const { default: build, meta } = await import(new URL('story_' + id + '.mjs', directory));
  const data = characters[meta.glyph];
  return { story: build(RT, data), medians: RT.prepareMedians(data.medians).local };
}

test('the sketch settles before the first stroke, then the pen lifts between short and long strokes', async () => {
  const timing = RT.penTiming([[[0,0], [6,3]], [[0,0], [24,0], [94,0]]]);
  const state = { kaiProg: [0, 0], kaiAlpha: 0, sealAlpha: 1 };
  const calls = [], drawing = [0, 0];
  await RT.formGlyph({
    state, flags: {}, penTiming: timing,
    tween(ms, update, tk, ease) {
      assert.equal(ease, RT.ease.lin);
      const before = [0, 0];
      for (let frame = 0; frame <= 200; frame++) {
        update(ease(frame / 200));
        const [first, second] = state.kaiProg;
        if (first > 0) assert.equal(state.kaiAlpha, 1);
        if (second > 0) assert.equal(first, 1);
        state.kaiProg.forEach((p, i) => {
          assert.ok(p >= before[i] && p <= 1);
          if (p > 0 && p < 1) drawing[i]++;
          before[i] = p;
        });
      }
    },
    holdGlyph() { calls.push('hold'); },
    captionDone() { calls.push('caption'); },
  }, {});
  assert.ok(drawing[0] > 0 && drawing[1] > drawing[0] * 1.5);
  assert.deepEqual(calls, ['hold', 'caption']);
  assert.deepEqual(state, { kaiAlpha: 1, sealAlpha: 0, kaiProg: [1,1] });
});

test('inked strokes have no guide over them and reduced motion fades in the complete glyph', async () => {
  const { story, medians } = await load('xue');
  const c = fixture(story, false);
  const morph = RT.createStoryMorph(story, medians);
  Object.assign(c.state, { kaiAlpha: 1, sealAlpha: 1 });
  c.state.kaiProg[0] = 1;
  morph.draw(c);
  assert.equal(c.paths.length, medians.length - 1);
  assert.deepEqual(c.paths[0][0], medians[1][0]);
  c.flags.reduceMotion = true;
  c.tween = (ms, update) => {
    update(0.5);
    assert.equal(c.state.kaiAlpha, 0.5);
    assert.ok(c.state.kaiProg.every(p => p === 1));
    update(1);
  };
  c.holdGlyph = c.captionDone = () => {};
  await RT.formGlyph(c, {});
  assert.equal(c.state.sealAlpha, 0);
  c.balanced();
});

test('static scenery follows the lens without repainting and refreshes on rotation or a new set', () => {
  const original = globalThis.OffscreenCanvas;
  const blits = [];
  let paints = 0;
  try {
    globalThis.OffscreenCanvas = class {
      constructor(width, height) { this.width = width; this.height = height; }
      getContext() { return { canvas: this, setTransform() {} }; }
    };
    const camera = RT.createCamera();
    const lens = photography(RT, { rank: 64 }, () => ({}));
    const g = { drawImage(...args) { blits.push(args); } };
    const draw = (name = 'cove') => lens.still(g, camera, name, () => { paints++; }, { distance: .4 });
    camera.resize(null, 1440, 900, 2);
    draw();
    camera.cam.x += 50;
    camera.updateView();
    draw();
    assert.equal(paints, 1);
    assert.equal(blits[0][0], blits[1][0]);
    assert.equal(blits[1][1] - blits[0][1], 20);
    camera.resize(null, 390, 844, 2);
    draw();
    draw();
    assert.equal(paints, 2);
    assert.notEqual(blits[2][0], blits[0][0]);
    draw('pier');
    assert.equal(paints, 3);
    assert.ok(blits.every(([layer]) => layer.width * layer.height < 4300000));
  } finally {
    if (original === undefined) delete globalThis.OffscreenCanvas;
    else globalThis.OffscreenCanvas = original;
  }
});

test('a held gesture freezes the shot at contact until the next move, including after release', async () => {
  const { story } = await load('xue');
  const camera = RT.createCamera(story.layout);
  camera.resize(null, 1440, 900, 2);
  const initial = { ...camera.cam };
  let held = false, contact;
  await camera.camTo('close', 1080, {}, (_, step) => {
    step(.25);
    camera.updateView();
    contact = { ...camera.cam };
    assert.notDeepEqual(contact, initial);
    const finger = camera.toScreen(1130, 504);
    for (const t of [.5, .8, 1]) {
      held = t === .5;
      step(t);
      camera.updateView();
      assert.deepEqual(camera.cam, contact);
      assert.deepEqual(camera.toScreen(1130, 504), finger);
    }
  }, RT.ease.lin, () => held);
  await camera.camTo('detail', 1560, {}, (_, step) => {
    step(0);
    assert.deepEqual(camera.cam, contact);
    step(1);
    assert.deepEqual(camera.cam, { ...camera.view('detail'), orbitX: 0 });
  });
});

test('rotating during a move selects the matching view and rejects stale landscape frames', async () => {
  const { story } = await load('xue');
  const camera = RT.createCamera(story.layout);
  camera.resize(null, 844, 390, 2);
  await camera.camTo('detail', 1560, {}, (_, step) => {
    step(.3);
    const mid = { ...camera.cam };
    camera.resize(null, 780, 360, 2);
    assert.deepEqual(camera.cam, mid);
    step(.4);
    assert.notDeepEqual(camera.cam, mid);
    camera.resize(null, 390, 844, 2);
    const portrait = { ...story.layout.viewsTall.detail, orbitX: 0 };
    assert.deepEqual(camera.cam, portrait);
    step(1);
    assert.deepEqual(camera.cam, portrait);
    camera.resize(null, 844, 390, 2);
    assert.deepEqual(camera.cam, { ...story.layout.viewsWide.detail, orbitX: 0 });
  });
});

test('later camera moves and replay invalidate outstanding frames', async () => {
  const { story } = await load('xue');
  const camera = RT.createCamera(story.layout);
  camera.resize(null, 1440, 900, 1);
  await camera.camTo('approach', 3100, {}, async (_, earlier) => {
    earlier(.3);
    await camera.camTo('close', 1080, {}, (_, later) => {
      later(.6);
      const latest = { ...camera.cam };
      earlier(.9);
      assert.deepEqual(camera.cam, latest);
      camera.reset();
      later(1);
      earlier(1);
      assert.deepEqual(camera.cam, { ...camera.view('intro'), orbitX: 0 });
    });
  });
});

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
    clock: 0, flags: { motionScale: 1, FAST: 1, AUTO: false, reduceMotion: false },
    sound: { NOTE: RT.NOTE, PENTA: RT.PENTA, pluck() {}, bell() {} },
    rand: RT.mulberry32(53), mode() {}, hint() {}, caption() {}, bg() {}, camTo() {},
    tween(ms, fn) { fn(0.5); fn(1); },
    action(label, fn) { this.activate = fn; },
    frame() { return new Promise(resolve => { this.tick = resolve; }); },
    balanced() { assert.equal(depth, 0); },
  };
}

test('去 takes all five strokes from the landed boat in each layout, with a shared glyph destination', async () => {
  const { story } = await load('qu');
  const wide = story.morphSource({ portrait: false });
  const tall = story.morphSource({ portrait: true });
  assert.equal(wide.rows.length, 5);
  for (const [i, [source, target]] of wide.rows.entries()) {
    const [portraitSource, portraitTarget] = tall.rows[i];
    assert.deepEqual(portraitTarget, target);
    // Portrait shortens the voyage by 100 world units without changing the waterline.
    assert.equal(portraitSource.length, source.length);
    source.forEach((v, j) => assert.ok(Math.abs(v - portraitSource[j] - (j % 2 ? 0 : 100)) < 1e-6));
  }
  // At the end of the voyage the canopy is scaled with the hull.
  const [x, y] = wide.rows[0][0];
  assert.ok(Math.abs(x - (280 - 26 * .66)) < 1e-6);
  assert.ok(Math.abs(y - (55 - 134 * .66)) < 1e-6);
});

test('every story with a glyph transition uses finite stroke paths in both layouts', async () => {
  for (const file of readdirSync(directory).filter(f => /^story_(?!pilot_).*\.mjs$/.test(f))) {
    const id = file.slice(6, -4);
    const { story, medians } = await load(id);
    const morph = RT.createStoryMorph(story, medians);
    for (const portrait of [false, true]) {
      const c = fixture(story, portrait);
      if (Object.hasOwn(customGlyph, id)) {
        assert.ok(medians.length > 0 && medians.every(line => line.length > 1 && line.flat().every(Number.isFinite)), file);
        const [key, expected] = customGlyph[id];
        const writing = story.scenes.find(scene => scene.id === story.writing.scene);
        assert.equal(story.scenes[story.scenes.indexOf(writing) - 1].id, 'sGlyph', file);
        assert.notEqual(c.state[key], expected, file);
        await RT.prepareChapter(story.scenes, writing, story.writing.scene, c, {}, story.update);
        assert.equal(c.state[key], expected, file);
        morph.draw(c);
        assert.equal(c.paths.length, 0, file);
        c.balanced();
        continue;
      }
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
  for (const [id, change] of [['ge', { dewCount: 1 }], ['jin', { heat: 0.56 }], ['zi', { chimes: [1, .5, 0] }]]) {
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

test('scroll gestures fit the phone and automatic playback completes each beat in both orientations', async () => {
  for (const file of readdirSync(directory).filter(f => /^story_.*\.mjs$/.test(f))) {
    const { meta } = await import(new URL(file, directory));
    if (!meta.acts) continue;
    const { story } = await load(meta.id);
    for (const [width, height] of [[320, 780], [667, 320]]) {
      const c = fixture(story, width < height);
      c.camera.resize(null, width, height, 2);
      c.camera.reset();
      c.flags.AUTO = true;
      c.captionDone = c.wait = () => {};
      c.frame = () => assert.fail(file + ' waited for input in auto mode');
      c.camTo = (target, ms, tk) => c.camera.camTo(target, ms, tk, c.tween);
      for (const [i, act] of story.acts.entries()) {
        const notes = [];
        c.sound.bell = c.sound.pluck = pitch => notes.push(pitch);
        const scene = { ...story.scenes[i + 1] };
        await scene.enter(c, {});
        assert.equal(c.state[i ? 'b' : 'a'], 1, file);
        assert.equal(scene.onPointer, null, file);
        assert.equal(notes.length, act[4] ?? 1, file);
        assert.ok(notes.every(Number.isFinite), file);
        c.camera.updateView();
        const { cx, cy } = c.layout.stage;
        for (const j of [0, 2]) {
          const p = c.camera.toScreen(cx + act[3][j], cy + act[3][j + 1]);
          // Keep the full 20px guide ring visible, including on narrow phones.
          assert.ok(Math.min(p.x, width - p.x, p.y, height - p.y) >= 20,
            file + ' action ' + i + ' clips its guide at ' + width + 'x' + height);
        }
      }
    }
  }
});

test('a brush dragged across the plum blossom plays all four beats once, just like four taps', async () => {
  const { story } = await load('dian');
  const scene = story.scenes[2];
  for (const mode of ['drag', 'tap', 'auto']) {
    const c = fixture(story, true);
    const notes = [];
    c.sound.bell = pitch => notes.push(pitch);
    c.captionDone = c.wait = () => {};
    c.flags.AUTO = mode === 'auto';
    const playing = scene.enter(c, {});
    await Promise.resolve();
    if (mode === 'drag') {
      const [x, y, u, v] = story.acts[1][3];
      const point = (type, p) => scene.onPointer(c, {
        type, world: { x: 1200 + x + (u - x) * p, y: 480 + y + (v - y) * p },
      });
      point('down', 0);
      point('move', 0.48);
      point('move', 0.1);
      assert.equal(notes.length, 2);
      point('up', 1);
      c.tick();
    } else if (mode === 'tap') {
      for (let i = 0; i < 4; i++) c.activate();
      c.tick();
    }
    await playing;
    assert.equal(c.state.b, 1);
    assert.equal(notes.length, 4);
    assert.ok(notes.every(Number.isFinite));
    assert.equal(scene.onPointer, null);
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

test('neighbouring sketch strokes keep their order when the closest individual match would cross', async () => {
  const { story } = await load('he');
  story.drawSketch = g => {
    for (const [y, color] of [[18, '#b42'], [44, '#732']]) {
      g.strokeStyle = color;
      g.beginPath();
      g.moveTo(88, y);
      g.lineTo(12, y);
      g.stroke();
    }
  };
  const morph = RT.createStoryMorph(story, [[[12, 42], [88, 42]], [[88, 54], [12, 54]]]);
  const c = fixture(story, false);
  Object.assign(c.state, { sealAlpha: 0.92, kaiAlpha: 0.08 });
  morph.draw(c);
  assert.deepEqual(c.paths.map(path => path[0]), [[12, 18], [88, 44]]);
  assert.deepEqual(c.pens.map(([color]) => color), ['#b42', '#732']);
});

test('得 keeps the stacked horizontals near their destinations in both layouts', async () => {
  const { story, medians } = await load('de_gain');
  const morph = RT.createStoryMorph(story, medians);
  for (const portrait of [false, true]) {
    const c = fixture(story, portrait);
    Object.assign(c.state, { sealAlpha: 0.92, kaiAlpha: 0.08 });
    morph.draw(c);
    assert.equal(c.paths.length, medians.length);
    c.paths.forEach((path, i) => {
      const target = RT.resamplePoly(medians[i], path.length - 1);
      const distance = path.reduce((sum, [x, y], j) =>
        sum + Math.hypot(x - target[j][0], y - target[j][1]), 0);
      assert.ok(distance / path.length < 20, 'stroke ' + (i + 1) + ' travels over a fifth of the glyph');
    });
  }
});
