import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as runtime from '../hanzi/runtime/index.js';
import { provideHanziPaths } from './helpers/hanzi_paths.mjs';

provideHanziPaths();
const { characters } = JSON.parse(readFileSync(new URL('../hanzi/data/characters.json', import.meta.url)));
const dir = new URL('../hanzi/stories/', import.meta.url);

test('direct entry restores each chapter without triggering playback or completing skipped writing', async () => {
  const files = readdirSync(dir).filter(f => /^story_.*\.mjs$/.test(f));
  for (const file of files) {
    const { default: build, meta } = await import(new URL(file, dir));
    const story = build(runtime, characters[meta.glyph]);
    const { scenes, writing } = story;
    // A preview must preserve permanent handlers and never install temporary
    // listeners on the actual scenes.
    const handlers = scenes.map(s => s.onPointer);
    const ids = mode => runtime.planScenes(scenes, writing.scene, mode).map(s => s.id);
    assert.deepEqual(ids('glyph'), ['sGlyph']);
    assert.deepEqual(ids('write'), [writing.scene]);
    assert.deepEqual(ids('story'), ids('auto'));
    assert.ok(!ids('review').includes(writing.scene));
    const camera = runtime.createCamera(story.layout);
    for (const [width, height] of [[667, 320], [390, 844]]) {
      camera.resize(null, width, height, 2);
      for (const target of scenes.slice(1)) {
        const ctx = {
          state: story.createState(), sound: { NOTE: runtime.NOTE, PENTA: runtime.PENTA },
          flags: { motionScale: 1, FAST: 1 }, camera, portrait: camera.portrait, layout: camera.layout,
          rand: runtime.mulberry32(42), writeStage: {}, action: assert.fail, hint: assert.fail,
          runWritingScene: assert.fail, speak: assert.fail, caption: assert.fail,
        };
        await runtime.prepareChapter(scenes, target, writing.scene, ctx, { dead: false }, story.update);
        assert.deepEqual(ctx.writeStage, {});
        assert.ok(!Object.values(ctx.state).some(Number.isNaN), file + ' before ' + target.id);
        scenes.forEach((s, i) => assert.equal(s.onPointer, handlers[i], file + ' changed ' + s.id));
      }
    }
  }
});

test('silent chapter reconstruction runs update steps, promise continuations and a fresh frame budget per scene', async () => {
  const ctx = { state: { elapsed: 0 }, flags: { FAST: 1 }, sound: {}, writeStage: {} };
  const scene = id => ({
    id,
    async enter(c, tk) {
      const start = c.state.elapsed;
      for (let i = 0; i < 300; i++) await c.frame(tk);
      assert.equal(c.state.elapsed - start, 15000);
      await c.wait(250, tk).then(() => c.tween(1000, t => { c.state.t = t; }, tk))
        .then(() => { c.state.last = id; });
    },
  });
  const end = { id: 'end' };
  await runtime.prepareChapter([scene('a'), scene('b'), end], end, 'write', ctx, {},
    (preview, dt) => { preview.state.elapsed += dt; });
  assert.deepEqual(ctx.state, { elapsed: 30000, t: 1, last: 'b' });
  const stuck = { id: 'stuck', async enter(c, tk) { for (;;) await c.frame(tk); } };
  await assert.rejects(runtime.prepareChapter([stuck, end], end, 'write', ctx, {}), /Unresolved chapter/);
});
