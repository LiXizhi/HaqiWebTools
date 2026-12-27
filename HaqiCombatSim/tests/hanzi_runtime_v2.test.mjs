import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

import {
  createLifecycle,
  createCamera,
  createStrokeTracer,
  prepareMedians,
  drawWritingBoard,
  BOARD_STYLES,
  createSound,
  createPerfSampler,
  evaluateBudget,
  PERF_BUDGET,
} from '../hanzi/runtime/index.js';
import { connectHanziAnimation } from '../js/hanzi/hanzi_animation_bridge.js';
import {
  checkAllPages,
  extractAndCheckLocales,
  listFormalHanziPages,
  getCanonicalProtocolTag,
} from '../scripts/hanzi_runtime_build.mjs';
import {
  buildCharacterDataset,
  applyStrokeOrderOverride,
} from '../scripts/prepare_hanzi_data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

function runProtocolVm({ search = '', standalone = false, referrer = 'https://game.example/Haqi.html' } = {}) {
  const code = read('hanzi/runtime/protocol.js');
  const messages = [];
  const handlers = {};
  const parent = { postMessage: (message, origin) => messages.push({ message, origin }) };
  const body = { dataset: {} };
  const context = {
    URL,
    URLSearchParams,
    Map,
    Set,
    setTimeout: () => 1,
    clearTimeout() {},
    location: { search, pathname: '/hanzi/hanzi_sun.html' },
    document: {
      readyState: 'complete',
      title: '孙 sūn · 一根丝',
      body,
      referrer,
      querySelector: () => null,
      querySelectorAll: () => [],
      getElementById: () => null,
      createElement: () => ({ className: '', textContent: '', dataset: {}, replaceChildren() {}, appendChild() {}, prepend() {}, remove() {} }),
    },
    parent,
    addEventListener: (type, fn) => { handlers[type] = fn; },
  };
  context.window = context;
  if (standalone) context.parent = context;
  vm.runInNewContext(code, context);
  const send = (data, source = parent, origin = 'https://game.example') =>
    handlers.message?.({ source, origin, data });
  return { context, messages, send };
}

test('A1/A2/D1: all formal hanzi_*.html share byte-identical runtime@2.0.0 protocol and pass anti-drift check', async () => {
  const res = await checkAllPages({ baseDir: root });
  assert.equal(res.ok, true, `Drift/check failures: ${res.failures.join('; ')}`);
  assert.ok(res.pagesChecked >= 40, `Expected >=40 formal pages, got ${res.pagesChecked}`);
  assert.ok(res.v2StoriesChecked >= 1, 'Expected at least 1 v2 pilot story checked');
  const canonical = getCanonicalProtocolTag(root).replace(/\r\n/g, '\n');
  for (const file of listFormalHanziPages(root)) {
    const html = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    assert.ok(html.includes(canonical), `${path.basename(file)} does not embed canonical protocol block`);
    assert.ok(Buffer.byteLength(html, 'utf8') <= PERF_BUDGET.maxHtmlBytes, `${path.basename(file)} exceeds 150KB budget`);
  }
});

test('A1/A6/A10: unified protocol handles init difficulty, progress events, legacy host compatibility, and backward signatures', () => {
  const f = runProtocolVm();
  assert.equal(f.messages.length, 1);
  assert.equal(f.messages[0].message.type, 'ready');
  assert.equal(f.context.haqiHanziConfig().difficulty, 'normal');

  let observedCfg = null;
  f.context.haqiHanziOnInit(cfg => { observedCfg = cfg; });

  // Reject wrong source / origin
  f.send({ channel: 'haqi-hanzi', version: 1, type: 'init', entryId: 'sun', sessionId: 's1', locale: 'en', difficulty: 'strict' }, {});
  f.send({ channel: 'haqi-hanzi', version: 1, type: 'init', entryId: 'sun', sessionId: 's1', locale: 'en', difficulty: 'strict' }, undefined, 'https://evil.example');
  assert.equal(observedCfg, null);

  // Accept valid init with difficulty: strict
  f.send({ channel: 'haqi-hanzi', version: 1, type: 'init', entryId: 'sun', sessionId: 's1', locale: 'en', subtitleLocale: 'en', difficulty: 'strict' });
  assert.equal(observedCfg?.difficulty, 'strict');
  assert.equal(f.context.haqiHanziConfig().difficulty, 'strict');

  // A10 progress event
  f.context.haqiHanziProgress({ stroke: 0, strokeCount: 6, attempts: 2, usedDemo: false, elapsedMs: 850 });
  const progMsg = f.messages.find(m => m.message.type === 'progress');
  assert.ok(progMsg);
  assert.equal(progMsg.message.stroke, 0);
  assert.equal(progMsg.message.attempts, 2);

  // Verify existing host bridge ignores unknown `progress` cleanly without firing written/completed
  const target = new EventTarget();
  const child = { postMessage() {} };
  const frame = { src: 'https://cdn.keepwork.com/hanzi/hanzi_sun.html', contentWindow: child, addEventListener() {}, removeEventListener() {} };
  let written = 0, completed = 0;
  const stop = connectHanziAnimation(frame, {
    entryId: 'sun',
    sessionId: 's1',
    onWritten: () => written++,
    onComplete: () => completed++,
    eventTarget: target,
  });
  const emit = data => {
    const ev = new Event('message');
    Object.assign(ev, { data: { channel: 'haqi-hanzi', version: 1, sessionId: 's1', entryId: 'sun', ...data }, source: child, origin: 'https://cdn.keepwork.com' });
    target.dispatchEvent(ev);
  };
  emit({ type: 'ready' });
  emit({ type: 'progress', stroke: 0, attempts: 1, usedDemo: false, elapsedMs: 500 });
  assert.equal(written, 0);
  assert.equal(completed, 0);
  emit({ type: 'written' });
  emit({ type: 'completed' });
  assert.equal(written, 1);
  assert.equal(completed, 1);
  stop();
});

test('A3/D3: window.__hanzi adapts legacy globals and custom registrations cleanly', () => {
  const f = runProtocolVm({ standalone: true });
  f.context.__sun = {
    scene: 'sWrite',
    finished: false,
    strokes: ['M0 0', 'M1 1'],
    medians: [[[100, 800], [500, 800]], [[500, 800], [500, 200]]],
    tracePoints: [[[10, 10], [50, 10]], [[50, 10], [50, 70]]],
    localToScreen: (x, y) => ({ x: x * 2, y: y * 2 }),
    toScreen: (x, y) => ({ x, y }),
    state: { step: 1 },
    completeCurrentStroke: () => 'ok-legacy',
  };
  const h = f.context.__hanzi;
  assert.equal(h.version, '2.0.0');
  assert.equal(h.id, 'sun');
  assert.equal(h.glyph, '孙');
  assert.equal(h.scene, 'sWrite');
  assert.equal(h.strokes.length, 2);
  assert.equal(h.strokeNames.length, 2);
  assert.deepEqual(h.strokeScreenPoints(0), [{ x: 20, y: 20 }, { x: 100, y: 20 }]);
  assert.equal(h.completeCurrentStroke(), 'ok-legacy');

  // Custom registration overrides legacy
  f.context.__hanziRegister({
    id: 'custom',
    glyph: '山',
    scene: 'sCustom',
    finished: true,
    strokes: ['M0 0'],
    medians: [[[0, 0], [10, 10]]],
    strokeNames: ['竖'],
    toScreen: (x, y) => ({ x: x + 1, y: y + 2 }),
    completeCurrentStroke: () => true,
    state: { ok: true },
  });
  assert.equal(h.id, 'custom');
  assert.equal(h.glyph, '山');
  assert.equal(h.scene, 'sCustom');
  assert.equal(h.finished, true);
  assert.deepEqual(h.strokeNames, ['竖']);
  assert.deepEqual(h.toScreen(3, 4), { x: 4, y: 6 });
});

test('A4: lifecycle freezes on pause & background visibility, resets cleanly across consecutive replays', async () => {
  const docHandlers = {};
  const doc = { hidden: false, addEventListener: (t, fn) => { docHandlers[t] = fn; }, removeEventListener() {} };
  let rafCount = 0, lastRaf = null, disposed = false;
  const win = {
    location: { search: '?auto=1' },
    matchMedia: () => ({ matches: false }),
    addEventListener() {},
    requestAnimationFrame: fn => { rafCount++; lastRaf = fn; return rafCount; },
    cancelAnimationFrame() { lastRaf = null; },
  };
  const lc = createLifecycle({ seed: 42, doc, win, onDispose: () => { disposed = true; } });
  assert.equal(lc.flags.AUTO, true);
  lc.startLoop();
  assert.equal(lc.rafActive, true);
  lc.step(100);
  lc.step(120);
  assert.equal(lc.clock, 20);

  // Pause freezes virtual clock
  lc.setPaused(true);
  lc.step(200);
  assert.equal(lc.clock, 20);
  lc.setPaused(false);
  lc.step(216);
  lc.step(232);
  assert.equal(lc.clock, 36);

  // Background hides & stops rAF loop
  doc.hidden = true;
  docHandlers.visibilitychange();
  assert.equal(lc.visible, false);
  assert.equal(lc.rafActive, false);
  const beforeHidden = lc.clock;
  lc.step(500);
  assert.equal(lc.clock, beforeHidden);

  // Resume visibility
  doc.hidden = false;
  docHandlers.visibilitychange();
  assert.equal(lc.visible, true);

  // Two consecutive replays reset clock and RNG identically
  lc.resetClock();
  const seq1 = [lc.rand(), lc.rand(), lc.rand()];
  assert.equal(lc.clock, 0);
  lc.step(1000);
  lc.step(1040);
  assert.equal(lc.clock, 40);
  lc.resetClock();
  const seq2 = [lc.rand(), lc.rand(), lc.rand()];
  assert.equal(lc.clock, 0);
  assert.deepEqual(seq1, seq2);

  lc.dispose();
  assert.equal(disposed, true);
  assert.equal(lc.disposed, true);
});

test('A5/A6: stroke tracer supports easy/normal/strict difficulties, rejects reversals, and renders all 4 writing boards', () => {
  const chars = JSON.parse(read('hanzi/data/characters.json'));
  const shan = chars.characters['山'];
  const prepared = prepareMedians(shan.medians);

  for (const difficulty of ['easy', 'normal', 'strict']) {
    let allDone = false;
    const progressEvents = [];
    const tracer = createStrokeTracer({
      localMedians: prepared.local,
      strokeNames: shan.strokeNames,
      difficulty,
      baseTol: () => 20,
      onProgressEvent: e => progressEvents.push(e),
      onAllComplete: () => { allDone = true; },
    });
    assert.equal(tracer.difficulty, difficulty);

    // Reversed first stroke must be rejected
    const s0 = prepared.local[0];
    const revStart = s0[s0.length - 1];
    assert.equal(tracer.pointerDown({ x: revStart[0], y: revStart[1] }), false);
    assert.equal(tracer.stroke, 0);

    // Real forward trajectory across all 3 strokes must pass
    for (let i = 0; i < prepared.local.length; i++) {
      const pts = prepared.local[i];
      assert.equal(tracer.pointerDown({ x: pts[0][0], y: pts[0][1] }), true, `${difficulty} stroke ${i} start`);
      for (const p of pts.slice(1)) tracer.pointerMove({ x: p[0], y: p[1] });
      const res = tracer.pointerUp();
      assert.equal(res.accepted, true, `${difficulty} stroke ${i} accepted`);
      assert.equal(tracer.stroke, i + 1);
    }
    assert.equal(allDone, true);
    assert.equal(progressEvents.length, 3);
    assert.ok(progressEvents.every(e => e.difficulty === difficulty && e.usedDemo === false));
  }

  // Strict rejects a wide lateral offset that easy accepts
  const s0 = prepared.local[0];
  const offset = { x: s0[0][0] + 40, y: s0[0][1] };
  const easyT = createStrokeTracer({ localMedians: prepared.local, difficulty: 'easy', baseTol: () => 20 });
  const strictT = createStrokeTracer({ localMedians: prepared.local, difficulty: 'strict', baseTol: () => 20 });
  assert.equal(easyT.pointerDown(offset), true);
  assert.equal(strictT.pointerDown(offset), false);

  // All 4 writing boards draw cleanly with balanced save/restore
  assert.deepEqual(BOARD_STYLES, ['xuan', 'bamboo', 'silk', 'stone']);
  for (const style of BOARD_STYLES) {
    let depth = 0;
    const fakeCtx = new Proxy({}, {
      get(_, prop) {
        if (prop === 'save') return () => { depth++; };
        if (prop === 'restore') return () => { depth--; assert.ok(depth >= 0); };
        if (prop === 'createLinearGradient') return () => ({ addColorStop() {} });
        return () => {};
      },
    });
    drawWritingBoard(fakeCtx, style, 1);
    assert.equal(depth, 0, `unbalanced save/restore on board ${style}`);
  }
});

test('A7/A8/A9: layout dual camera caps DPR<=2, audio speak fails gracefully, perf sampler enforces budget', async () => {
  const cam = createCamera({
    wide: { name: 'wide' },
    tall: { name: 'tall' },
    viewsWide: { intro: { x: 1200, y: 500, z: 1 } },
    viewsTall: { intro: { x: 1200, y: 560, z: 1 } },
  });
  const cvs = { width: 0, height: 0 };
  cam.resize(cvs, 1440, 900, 3);
  assert.equal(cam.dpr, 2);
  assert.equal(cam.portrait, false);
  assert.equal(cam.layout.name, 'wide');
  const scr = cam.toScreen(1300, 420);
  const wld = cam.toWorld(scr.x, scr.y);
  assert.ok(Math.abs(wld.x - 1300) < 0.01 && Math.abs(wld.y - 420) < 0.01);

  cam.resize(cvs, 390, 844, 3);
  assert.equal(cam.dpr, 2);
  assert.equal(cam.portrait, true);
  assert.equal(cam.layout.name, 'tall');

  cam.resize(cvs, 844, 390, 2);
  assert.equal(cam.portrait, false);

  // A8 audio & pronunciation graceful failure
  const snd = createSound();
  snd.setMuted(true);
  const rMuted = await snd.speak('https://example.invalid/shan.mp3');
  assert.equal(rMuted.played, false);
  assert.equal(rMuted.reason, 'muted');
  snd.setMuted(false);
  const rMissing = await snd.speak('');
  assert.equal(rMissing.played, false);
  const rNoEl = await snd.speak('https://example.invalid/shan.mp3');
  assert.equal(rNoEl.played, false);
  snd.close();

  // A9 perf sampler & budget
  let t = 0;
  const perf = createPerfSampler({ now: () => t });
  t = 120; perf.markInteractive();
  for (let i = 0; i < 60; i++) { t += 16.6; perf.recordFrame(); }
  const snap = perf.snapshot();
  assert.ok(snap.fps >= 59 && snap.fps <= 61);
  assert.equal(snap.firstInteractiveMs, 120);
  assert.equal(evaluateBudget({ htmlBytes: 100 * 1024, fps: snap.fps, firstInteractiveMs: snap.firstInteractiveMs }).ok, true);
  assert.equal(evaluateBudget({ htmlBytes: 200 * 1024, fps: 30, firstInteractiveMs: 2500 }).warnings.length, 3);
});

test('B2/B3/B4/B5/B6: character dataset, GB overrides, stroke names, pronunciation, and legacy audit are consistent', () => {
  const built = buildCharacterDataset({ baseDir: root });
  const disk = JSON.parse(read('hanzi/data/characters.json'));
  assert.deepEqual(built, disk, 'hanzi/data/characters.json is out of sync; run scripts/prepare_hanzi_data.mjs');
  assert.ok(disk.count >= 40);
  for (const [ch, entry] of Object.entries(disk.characters)) {
    assert.equal(entry.strokes.length, entry.medians.length, ch);
    assert.equal(entry.strokeNames.length, entry.medians.length, ch);
    assert.equal(entry.strokeCount, entry.medians.length, ch);
    assert.ok(entry.pinyin.length > 0, `missing pinyin for ${ch}`);
  }
  const sample = { character: '测', strokes: ['a', 'b', 'c'], medians: [[[0, 0]], [[1, 1]], [[2, 2]]] };
  const swapped = applyStrokeOrderOverride(sample, { order: [0, 2, 1] });
  assert.deepEqual(swapped.strokes, ['a', 'c', 'b']);
  assert.equal(swapped.orderOverridden, true);
  assert.throws(() => applyStrokeOrderOverride(sample, { order: [0, 0, 1] }));
  assert.ok(fs.existsSync(path.join(root, 'hanzi/docs/legacy-strokes-audit.md')));
});

test('C3: v2 runtime and pilot story texts are 100% present in en/ja/ko locale dictionaries', async () => {
  const res = await extractAndCheckLocales({ baseDir: root });
  assert.equal(res.ok, true, `Missing locale keys: ${JSON.stringify(res.missing)}`);
  assert.ok(res.totalTexts >= 20);
});

test('D2: huo, mu, and shui pages now include reduced-motion, setPointerCapture, visibilitychange, and ?auto', () => {
  for (const id of ['huo', 'mu', 'shui']) {
    const html = read(`hanzi/hanzi_${id}.html`);
    assert.match(html, /prefers-reduced-motion/, id);
    assert.match(html, /setPointerCapture/, id);
    assert.match(html, /visibilitychange/, id);
    assert.match(html, /QUERY\?\.has\('auto'\)/, id);
  }
});

test('Phase 3/4 proof: built v2 pilot story runs all 5 scenes cleanly with balanced canvas and fires written -> completed', async () => {
  const html = read('hanzi/stories/built/hanzi_pilot_shan.html');
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 3, 'v2 built page should contain protocol, core runtime, and story script');
  let saves = 0, rafCb = null, now = 0;
  const makeCtx = () => new Proxy({}, {
    get(_, prop) {
      if (prop === 'save') return () => { saves++; };
      if (prop === 'restore') return () => { saves--; assert.ok(saves >= 0, 'unbalanced restore'); };
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => ({ addColorStop() {} });
      return () => {};
    },
  });
  const node = id => ({
    id, textContent: '', hidden: false, disabled: false, dataset: {},
    style: {}, children: [], childNodes: [], isConnected: true,
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    setAttribute() {}, addEventListener() {}, appendChild() {}, replaceChildren() {}, prepend() {},
    querySelector: () => null, querySelectorAll: () => [],
    getContext: () => makeCtx(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
  });
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const nodes = new Map(ids.map(id => [id, node(id)]));
  const progItems = Array.from({ length: 5 }, (_, i) => node('p' + i));
  const context = {
    console, Math, URL, URLSearchParams, Map, Set,
    Path2D: class { constructor(d) { this.d = d; } addPath() {} },
    DOMMatrix: class {},
    location: { search: '?auto=1&fast=1', pathname: '/hanzi/stories/built/hanzi_pilot_shan.html' },
    matchMedia: () => ({ matches: false }),
    performance: { now: () => now },
    innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
    document: {
      readyState: 'complete', hidden: false, title: '山 shān · 云后的三座山', referrer: '',
      body: node('body'), documentElement: { dataset: {} },
      addEventListener() {}, removeEventListener() {},
      getElementById: id => nodes.get(id) || null,
      querySelector: s => (s.startsWith('#') ? nodes.get(s.slice(1)) || null : null),
      querySelectorAll: s => (s === '#progress li' ? progItems : []),
      createElement: () => node('dyn'),
    },
    addEventListener() {},
    requestAnimationFrame(fn) { rafCb = fn; return 1; },
    cancelAnimationFrame() {},
    setTimeout: () => 1, clearTimeout() {},
  };
  context.window = context;
  context.parent = context;
  for (const [, code] of scripts) vm.runInNewContext(code, context);
  assert.ok(context.__hanzi, 'window.__hanzi missing on v2 pilot story');
  const seen = new Set();
  for (let step = 0; step < 1500 && !context.__hanzi.finished; step++) {
    now += 40;
    const cb = rafCb;
    if (cb) cb(now);
    await new Promise(r => setImmediate(r));
    seen.add(context.__hanzi.scene);
    assert.equal(saves, 0, `unbalanced save/restore in ${context.__hanzi.scene}`);
  }
  assert.equal(context.__hanzi.finished, true, `pilot story stuck at ${context.__hanzi.scene}`);
  assert.deepEqual(Array.from(context.__hanzi.events).filter(e => typeof e === 'string'), ['written', 'completed']);
  for (const s of ['sMist', 'sPart', 'sGlyph', 'sWrite', 'sFinale']) {
    assert.ok(seen.has(s), `missing scene ${s}`);
  }
});

test('Top 600 frequency catalog, GB override (必), and Top 1–160 V2 stories end-to-end', async () => {
  const top600 = JSON.parse(read('hanzi/data/top600_frequency.json'));
  const chars = JSON.parse(read('hanzi/data/characters.json'));
  assert.equal(top600.count, 600);
  assert.equal(top600.entries.length, 600);
  const uniq = new Set();
  for (let i = 0; i < 600; i++) {
    const e = top600.entries[i];
    assert.equal(e.rank, i + 1);
    assert.ok(!uniq.has(e.character), `duplicate char ${e.character}`);
    uniq.add(e.character);
    const ce = chars.characters[e.character];
    assert.ok(ce, `missing Top 600 char in characters.json: ${e.character}`);
    assert.equal(ce.strokeCount, e.strokeCount, e.character);
    assert.ok(ce.pinyin.length > 0, e.character);
  }
  // Verify GF 0023-2020 override for 必 was applied cleanly
  assert.equal(chars.characters['必'].gbOrderStatus, 'overridden');
  assert.deepEqual(chars.characters['必'].strokeNames, ['点', '卧钩', '点', '撇', '点']);

  for (let i = 0; i < 160; i++) {
    assert.notEqual(top600.entries[i].status, 'pending', `Top ${i + 1} (${top600.entries[i].character}) should be completed`);
  }

  const indexHtml = read('hanzi/hanzi_index.html');
  const animMap = read('js/hanzi/hanzi_story_animations.js');
  const v2Batch = [
    ['de', '的', ['sOpen', 'sAim', 'sHit', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['yi', '一', ['sOpen', 'sDraw', 'sDawn', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['shi_is', '是', ['sOpen', 'sAlign', 'sNoon', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['bu', '不', ['sOpen', 'sHold', 'sCalm', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['le', '了', ['sOpen', 'sRoll', 'sGlow', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['zai', '在', ['sOpen', 'sRoot', 'sStand', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['you_have', '有', ['sOpen', 'sHold', 'sShare', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['wo', '我', ['sOpen', 'sPolish', 'sShine', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['ta', '他', ['sOpen', 'sWave', 'sMeet', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['zhe', '这', ['sOpen', 'sStep', 'sHere', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['ge', '个', ['sOpen', 'sDew', 'sClear', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['men_pl', '们', ['sOpen', 'sKnock', 'sGather', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['lai', '来', ['sOpen', 'sBreeze', 'sGold', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['wei', '为', ['sOpen', 'sLead', 'sBridge', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['he', '和', ['sOpen', 'sNoise', 'sSame', 'sTune', 'sMoon', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['di', '地', ['sOpen', 'sSettle', 'sRaise', 'sRain', 'sRoad', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['dao', '到', ['sLeave', 'sRoad', 'sFar', 'sGlyph', 'sWrite', 'sSend', 'sHome', 'sWords', 'sFinale']],
    ['yi_by', '以', ['sOpen', 'sGate', 'sFlow', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['shuo', '说', ['sOpen', 'sTell', 'sWarm', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['shi_time', '时', ['sOpen', 'sDay', 'sSeasons', 'sHome', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['yao', '要', ['sOpen', 'sSash', 'sDance', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['jiu', '就', ['sOpen', 'sClimb', 'sSummit', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['chu', '出', ['sOpen', 'sStep', 'sMeadow', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['hui', '会', ['sOpen', 'sLift', 'sGather', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['ke', '可', ['sOpen', 'sSing', 'sDye', 'sTurn', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['ye', '也', ['sOpen', 'sPour', 'sTwin', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['ni', '你', ['sOpen', 'sGreet', 'sSmile', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['dui', '对', ['sOpen', 'sMatch', 'sRight', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['sheng', '生', ['sOpen', 'sSprout', 'sThrive', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['neng', '能', ['sOpen', 'sBridge', 'sCapable', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['er_and', '而', ['sOpen', 'sHide', 'sYears', 'sComb', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['zi', '子', ['sOpen', 'sChime', 'sJoy', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['na', '那', ['sOpen', 'sPoint', 'sAfar', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['de_gain', '得', ['sOpen', 'sPick', 'sTreasure', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['yu_at', '于', ['sOpen', 'sSound', 'sBegin', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['zhe_on', '着', ['sOpen', 'sWrap', 'sSteady', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['zi_self', '自', ['sOpen', 'sScent', 'sMirror', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['zhi_of', '之', ['sOpen', 'sClimb', 'sSummit', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['nian', '年', ['sOpen', 'sHarvest', 'sFestive', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['guo_pass', '过', ['sOpen', 'sCross', 'sAcross', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['fa', '发', ['sOpen', 'sSail', 'sVoyage', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['hou', '后', ['sOpen', 'sFollow', 'sLine', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['zuo', '作', ['sOpen', 'sCraft', 'sSoar', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['li_inside', '里', ['sOpen', 'sIn', 'sCarve', 'sHome', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['yong', '用', ['sOpen', 'sDraw', 'sNourish', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['dao_way', '道', ['sOpen', 'sLight', 'sHorizon', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['xing', '行', ['sOpen', 'sStride', 'sAvenue', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['suo', '所', ['sOpen', 'sBuild', 'sShelter', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['ran', '然', ['sOpen', 'sKindle', 'sNature', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['jia', '家', ['sOpen', 'sLight', 'sWarmth', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['zhong_seed', '种', ['sOpen', 'sSleep', 'sWake', 'sGrow', 'sBloom', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['shi_matter', '事', ['sOpen', 'sRecord', 'sOrder', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['cheng', '成', ['sOpen', 'sKeystone', 'sComplete', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['fang', '方', ['sOpen', 'sBoat', 'sBird', 'sHouse', 'sHome', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['duo', '多', ['sOpen', 'sFold', 'sCut', 'sBloom', 'sShare', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['jin', '金', ['sOpen', 'sSmelt', 'sChime', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['qi', '气', ['sOpen', 'sBreath', 'sLines', 'sMeet', 'sRain', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['mai', '脉', ['sOpen', 'sTree', 'sLand', 'sOld', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['yao_herb', '药', ['sOpen', 'sGather', 'sSteep', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
    ['yi_med', '医', ['sOpen', 'sPull', 'sWash', 'sSew', 'sCase', 'sGlyph', 'sWrite', 'sWords', 'sFinale']],
  ];
  for (const entry of top600.entries.slice(61, 160)) {
    const { character: glyph, rank, file } = entry;
    if ('天小心日明知手'.includes(glyph)) continue;
    assert.equal(entry.status, 'completed-v2', glyph);
    const id = file.match(/^hanzi\/hanzi_([a-z_]+)\.html$/)[1];
    const { meta } = await import('../hanzi/stories/story_' + id + '.mjs');
    assert.equal(meta.rank, rank, glyph);
    assert.equal(meta.glyph, glyph);
    assert.equal(meta.pinyin, chars.characters[glyph].pinyin, glyph);
    assert.equal(chars.characters[glyph].strokeNamesVerified, true, glyph);
    assert.ok(read('hanzi/docs/top' + String(rank).padStart(3, '0') + '_' + id + '.md').includes(glyph));
    assert.ok(meta.compare.includes(glyph), glyph);
    assert.equal(meta.words.length, 3, glyph);
    for (const text of meta.words) assert.ok(text.split('：')[0].includes(glyph), text);
    v2Batch.push([id, glyph, ['sOpen', 'sExplore', 'sChange', 'sGlyph', 'sWrite', 'sWords', 'sFinale']]);
  }
  for (const [id, glyph, expectedScenes] of v2Batch) {
    const fileName = `hanzi_${id}.html`;
    assert.ok(indexHtml.includes(`href="${fileName}"`), `missing ${fileName} in hanzi_index.html`);
    assert.ok(animMap.includes(fileName), `missing ${fileName} in hanzi_story_animations.js`);
    const html = read(`hanzi/${fileName}`);
    const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
    assert.equal(scripts.length, 3, fileName);
    let saves = 0, rafCb = null, now = 0;
    const makeCtx = () => new Proxy({}, {
      get(_, prop) {
        if (prop === 'save') return () => { saves++; };
        if (prop === 'restore') return () => { saves--; assert.ok(saves >= 0, `unbalanced restore in ${fileName}`); };
        // Canvas silently omits an ellipse if a colour accidentally occupies the rotation slot.
        if (prop === 'ellipse') return (x, y, rx, ry, rotation, start, end) => {
          if (![x, y, rx, ry, rotation, start, end].every(Number.isFinite) || rx < 0 || ry < 0) {
            assert.fail(`invalid ellipse in ${fileName}: ${[x, y, rx, ry, rotation, start, end]}`);
          }
        };
        if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => ({ addColorStop() {} });
        return () => {};
      },
    });
    const node = nid => ({
      id: nid, textContent: '', hidden: false, disabled: false, dataset: {},
      style: {}, children: [], childNodes: [], isConnected: true,
      classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
      setAttribute() {}, addEventListener() {}, appendChild() {}, replaceChildren() {}, prepend() {},
      querySelector: () => null, querySelectorAll: () => [],
      getContext: () => makeCtx(),
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 1440, height: 900 }),
    });
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    const nodes = new Map(ids.map(nid => [nid, node(nid)]));
    const progItems = Array.from({ length: expectedScenes.length }, (_, i) => node('p' + i));
    const context = {
      console, Math, URL, URLSearchParams, Map, Set,
      Path2D: class { constructor(d) { this.d = d; } addPath() {} },
      DOMMatrix: class {},
      location: { search: '?auto=1&fast=1', pathname: `/hanzi/${fileName}` },
      matchMedia: () => ({ matches: false }),
      performance: { now: () => now },
      innerWidth: 1440, innerHeight: 900, devicePixelRatio: 2,
      document: {
        readyState: 'complete', hidden: false, title: `${glyph} test`, referrer: '',
        body: node('body'), documentElement: { dataset: {} },
        addEventListener() {}, removeEventListener() {},
        getElementById: nid => nodes.get(nid) || null,
        querySelector: s => (s.startsWith('#') ? nodes.get(s.slice(1)) || null : null),
        querySelectorAll: s => (s === '#progress li' ? progItems : []),
        createElement: () => node('dyn'),
      },
      addEventListener() {},
      requestAnimationFrame(fn) { rafCb = fn; return 1; },
      cancelAnimationFrame() {},
      setTimeout: () => 1, clearTimeout() {},
    };
    context.window = context;
    context.parent = context;
    for (const [, code] of scripts) vm.runInNewContext(code, context);
    const seen = new Set();
    for (let step = 0; step < 2500 && !context.__hanzi.finished; step++) {
      now += 40;
      const cb = rafCb;
      if (cb) cb(now);
      await new Promise(r => setImmediate(r));
      seen.add(context.__hanzi.scene);
      assert.equal(saves, 0, `unbalanced save/restore in ${fileName}:${context.__hanzi.scene}`);
    }
    assert.equal(context.__hanzi.finished, true, `${fileName} stuck at ${context.__hanzi.scene}`);
    assert.equal(context.__hanzi.glyph, glyph, fileName);
    assert.deepEqual(
      Array.from(context.__hanzi.events).filter(e => typeof e === 'string'),
      ['written', 'completed'],
      fileName
    );
    for (const sc of expectedScenes) {
      assert.ok(seen.has(sc), `${fileName} missing scene ${sc}`);
    }
  }
});
