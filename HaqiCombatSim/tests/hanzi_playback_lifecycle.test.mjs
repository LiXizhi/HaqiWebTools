import test from 'node:test';
import assert from 'node:assert/strict';
import { createLifecycle } from '../hanzi/runtime/lifecycle.js';
import { createPerfSampler } from '../hanzi/runtime/perf.js';
import { createSound } from '../hanzi/runtime/audio.js';

function playback() {
  const win = new EventTarget();
  const doc = new EventTarget();
  const callbacks = new Map();
  let id = 0;
  win.requestAnimationFrame = cb => { callbacks.set(id, cb); return id++; };
  win.cancelAnimationFrame = key => callbacks.delete(key);
  const frames = [];
  const visibility = [];
  const loop = createLifecycle({
    win, doc,
    onRender: (clock, dt) => frames.push([clock, dt]),
    onVisibilityChange: v => visibility.push(v),
  });
  loop.startLoop();
  return {
    loop, frames, visibility, callbacks,
    tick(now) {
      for (const [key, cb] of [...callbacks]) {
        callbacks.delete(key);
        cb(now);
      }
    },
    page(type, persisted) {
      win.dispatchEvent(Object.assign(new Event(type), { persisted }));
    },
    hide(hidden) {
      doc.hidden = hidden;
      doc.dispatchEvent(new Event('visibilitychange'));
    },
  };
}

test('pause cancels even animation frame 0, resize can still repaint once, and resume has no time jump', () => {
  const { loop, tick, callbacks, frames } = playback();
  loop.setPaused(true);
  assert.equal(callbacks.size, 0);
  for (let i = 0; i < 600; i++) tick(i * 16);
  assert.deepEqual(frames, []);
  loop.step(10000);
  assert.deepEqual(frames, [[0, 0]]);
  loop.setPaused(false);
  loop.startLoop();
  assert.equal(callbacks.size, 1);
  tick(11000);
  tick(11017);
  assert.equal(loop.clock, 17);
  loop.setPaused(true);
  loop.setPaused(false);
  tick(20000);
  assert.equal(loop.clock, 17);
  loop.dispose();
  assert.equal(callbacks.size, 0);
});

test('back-forward cache freezes the same scene and only starts a single loop once visible', () => {
  const { loop, hide, page, callbacks, visibility, tick } = playback();
  tick(10);
  tick(30);
  page('pagehide', true);
  hide(true);
  hide(false);
  assert.equal(callbacks.size, 0);
  assert.equal(loop.disposed, false);
  page('pageshow', true);
  assert.equal(callbacks.size, 1);
  tick(5000);
  assert.equal(loop.clock, 20);
  assert.deepEqual(visibility, [false, true]);
  loop.setPaused(true);
  hide(true);
  page('pagehide', true);
  page('pageshow', true);
  hide(false);
  assert.equal(callbacks.size, 0);
  loop.setPaused(false);
  assert.equal(callbacks.size, 1);
  page('pagehide', false);
  page('pageshow', true);
  assert.equal(loop.disposed, true);
  assert.equal(callbacks.size, 0);
});

test('performance sampling counts long foreground stalls and excludes suspension', () => {
  const perf = createPerfSampler();
  perf.recordFrame(0);
  perf.recordFrame(640);
  perf.resetClock();
  perf.recordFrame(8000);
  perf.recordFrame(8016);
  assert.equal(perf.snapshot().frames, 2);
  assert.equal(perf.snapshot().droppedFrames, 1);
  assert.equal(perf.snapshot().p95FrameMs, 640);
});

function voices() {
  const phrases = [];
  const voice = { lang: 'zh-CN' };
  const synth = {
    cancels: 0,
    cancel() { this.cancels++; },
    getVoices: () => [{ lang: 'en-US' }, voice],
    speak: u => phrases.push(u),
  };
  const win = {
    speechSynthesis: synth,
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  };
  return { win, voice, synth, phrases };
}

test('new polyphones get a phrase for the lesson reading only', async () => {
  const { win } = voices();
  const sound = createSound({ win });
  for (const [glyph, pinyin, expected] of [
    ['只', 'zhī', '一只鸟'], ['都', 'dōu', '全都'], ['么', 'me', '什么'],
    ['长', 'zhǎng', '长大'], ['重', 'zhòng', '轻重'], ['应', 'yīng', '应该'],
  ]) {
    assert.equal((await sound.narrate(glyph, { kind: 'glyph', pinyin })).text, expected);
  }
  assert.equal((await sound.narrate('古都', { kind: 'word' })).text, '古都');
  sound.close();
});

test('narration uses the selected reading in context, preserves whole words, and has an independent mute', async () => {
  const { win, synth, voice, phrases } = voices();
  const sound = createSound({ win });
  await sound.narrate('行', { kind: 'glyph', pinyin: 'xíng' });
  assert.equal(phrases[0].text, '行走');
  assert.equal(phrases[0].lang, 'zh-CN');
  assert.equal(phrases[0].voice, voice);
  await sound.narrate('行业', { kind: 'word' });
  assert.equal(phrases[1].text, '行业');
  phrases[0].onend(); // A late callback cannot release the new utterance.
  sound.setNarrationMuted(true);
  assert.equal(synth.cancels, 2);
  assert.equal(sound.muted, false);
  assert.equal((await sound.narrate('横')).played, false);
  sound.reset();
  assert.equal(sound.narrationMuted, true);
  sound.setNarrationMuted(false);
  await sound.narrate('横折钩', { kind: 'stroke' });
  assert.equal(phrases[2].text, '横折钩');
  sound.setSuspended(true);
  assert.equal(synth.cancels, 3);
  assert.equal((await sound.narrate('你')).played, false);
  sound.setSuspended(false);
  sound.setMuted(true);
  assert.equal((await sound.narrate('你')).played, false);
  sound.close();
  assert.equal((await createSound({ win: {} }).narrate('你')).played, false);
});

test('a recording wins over synthesis and a cancelled request cannot speak after replay', async () => {
  const { win, phrases } = voices();
  let reject;
  const paused = [];
  win.Audio = class {
    async play() {
      if (this.src === 'pending') return new Promise((_, fail) => { reject = fail; });
      if (this.src === 'bad') throw Error('missing');
    }
    pause() { paused.push(this.src); }
  };
  const sound = createSound({ win });
  const clip = await sound.narrate('好', { src: 'ok' });
  assert.equal(clip.url, 'ok');
  assert.deepEqual(phrases, []);
  const loading = sound.narrate('好', { src: 'pending' });
  sound.reset();
  reject(Error('aborted'));
  assert.equal((await loading).reason, 'cancelled');
  assert.deepEqual(paused, ['ok', 'pending']);
  assert.deepEqual(phrases, []);
  await sound.narrate('好', { src: 'bad' });
  assert.equal(phrases[0].text, '好');
  sound.close();
});

test('ambience and effects keep their own levels through mute and replay', () => {
  const levels = [];
  const win = { AudioContext: class {
    sampleRate = 8;
    currentTime = 0;
    createGain() {
      const gain = { setTargetAtTime(v) { this.value = v; } };
      levels.push(gain);
      return { gain, connect() {} };
    }
    createBuffer() { return { getChannelData: () => new Float32Array(16) }; }
    close() { return Promise.resolve(); }
  } };
  const sound = createSound({ win, masterVolume: 0.5 });
  sound.setChannel('ambience', false);
  sound.init();
  assert.deepEqual(levels.map(g => g.value), [0.5, 1, 0]);
  sound.setChannel('effects', false);
  sound.setChannel('ambience', true);
  sound.setMuted(true);
  assert.deepEqual(levels.map(g => g.value), [0, 0, 1]);
  sound.reset();
  sound.setMuted(false);
  assert.deepEqual(levels.map(g => g.value), [0.5, 0, 1]);
  assert.equal(sound.narrationMuted, false);
  sound.close();
});

test('replay stops ringing oscillators and noise sources but reuses the unlocked audio context', () => {
  const sources = [];
  const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  function source() {
    const s = {
      connect() {}, start() {}, frequency: param,
      stop(when) { if (when === undefined) this.stopped = true; },
    };
    sources.push(s);
    return s;
  }
  const win = { AudioContext: class {
    currentTime = 0;
    sampleRate = 8;
    createOscillator = source;
    createBufferSource = source;
    createGain() { return { gain: param, connect() {} }; }
    createBuffer() { return { getChannelData: () => new Float32Array(16) }; }
    createBiquadFilter() { return { frequency: param, Q: {}, connect() {} }; }
    close() { return Promise.resolve(); }
  } };
  const sound = createSound({ win });
  sound.init();
  const ctx = sound.ctx;
  sound.bell();
  sound.wind();
  assert.equal(sources.length, 5);
  sources[0].onended();
  sound.reset();
  assert.ok(!sources[0].stopped);
  assert.ok(sources.slice(1).every(s => s.stopped));
  assert.equal(sound.ctx, ctx);
  sound.close();
});
