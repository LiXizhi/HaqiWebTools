import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as runtime from '../hanzi/runtime/index.js';

const { characters } = JSON.parse(readFileSync(new URL('../hanzi/data/characters.json', import.meta.url)));
const dir = new URL('../hanzi/stories/', import.meta.url);

test('direct entry restores each chapter without triggering playback or completing skipped writing', async () => {
  const files = readdirSync(dir).filter(f => /^story_.*\.mjs$/.test(f));
  for (const file of files) {
    const { default: build, meta } = await import(new URL(file, dir));
    const story = build(runtime, characters[meta.glyph]);
    const { scenes, writing } = story;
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
          flags: { motionScale: 1 }, camera, portrait: camera.portrait, layout: camera.layout,
          rand: runtime.mulberry32(42), writeStage: {}, action: assert.fail, hint: assert.fail,
          runWritingScene: assert.fail, speak: assert.fail, caption: assert.fail,
        };
        await runtime.prepareChapter(scenes, target, writing.scene, ctx, { dead: false });
        assert.deepEqual(ctx.writeStage, {});
        assert.ok(!Object.values(ctx.state).some(Number.isNaN), file + ' before ' + target.id);
        assert.equal(target.onPointer, undefined);
      }
    }
  }
});
