import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { connectHanziAnimation } from '../js/hanzi/hanzi_animation_bridge.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const envelope = { channel: 'haqi-hanzi', version: 1, entryId: 'yi', sessionId: 'one' };
const origin = 'https://game.example';

function page({ controls = {} } = {}) {
  const sent = [], raf = new Map(), listeners = {};
  let serial = 0;
  const caption = { dataset: {}, querySelector: () => null };
  const parent = { postMessage: msg => sent.push(msg) };
  const listen = (type, fn) => { listeners[type] = fn; };
  const ctx = {
    URL, parent,
    addEventListener: listen,
    requestAnimationFrame(fn) { const id = serial++; raf.set(id, fn); return id; },
    cancelAnimationFrame(id) { raf.delete(id); },
    performance: { now: () => 0 },
    setTimeout: () => 1, clearTimeout() {},
    document: {
      readyState: 'complete', body: {}, referrer: origin + '/Haqi.html',
      addEventListener: listen,
      querySelectorAll(sel) {
        if (sel === '[data-haqi-caption]') return caption.dataset.haqiCaption ? [caption] : [];
        return sel.split(',').map(key => controls[key]).filter(Boolean);
      },
    },
  };
  ctx.window = ctx;
  vm.runInNewContext(read('hanzi/runtime/protocol.js'), ctx);
  const send = data => listeners.message({ source: parent, origin, data: { ...envelope, ...data } });
  const init = (locale = 'zh-CN') => send({ type: 'init', locale });
  return { ctx, send, init, sent, raf, listeners, caption };
}

test('writing mode survives late init but a replay clears written, completed and their history', () => {
  for (const mode of ['manual', 'assisted', 'demo']) {
    const { ctx, sent, init } = page();
    ctx.haqiHanziWritten(mode);
    ctx.haqiHanziComplete();
    init();
    assert.deepEqual(sent.map(m => m.type), ['ready', 'written', 'completed']);
    assert.equal(sent[1].mode, mode);
    assert.equal(ctx.__hanzi.writtenMode, mode);
    ctx.haqiHanziResetEvents();
    assert.equal(ctx.__hanzi.finished, false);
    assert.equal(ctx.__hanzi.written, false);
    assert.equal(ctx.__hanzi.writtenMode, '');
    assert.equal(ctx.__hanzi.events.length, 0);
    init();
    assert.equal(sent.length, 3);
    ctx.haqiHanziWritten('manual');
    assert.equal(sent.at(-1).mode, 'manual');
  }
});

test('old stories can still supply a glyph id, object or just a completion event', () => {
  for (const args of [[], ['mu', { char: '木' }], [{ char: '水' }], null]) {
    const { ctx, sent, init } = page();
    init();
    if (args) ctx.haqiHanziWritten(...args);
    ctx.haqiHanziComplete();
    assert.deepEqual(sent.map(m => m.type), ['ready', 'written', 'completed']);
    assert.ok(!('mode' in sent[1]));
  }
});

test('leaving a focused story requests dismissal without writing or completing it', () => {
  const { ctx, init, sent } = page();
  ctx.haqiHanziDismiss();
  init();
  ctx.haqiHanziDismiss();
  assert.deepEqual(sent.map(m => m.type), ['ready', 'dismiss']);
  assert.equal(sent.at(-1).sessionId, envelope.sessionId);
  assert.equal(ctx.__hanzi.events.length, 0);
});

test('the host can accept one hands-on attempt after watching a demo in the same frame', () => {
  for (const mode of ['manual', 'assisted', undefined]) {
    const target = new EventTarget();
    const frame = Object.assign(new EventTarget(), {
      src: origin + '/yi.html', contentWindow: { postMessage() {} },
    });
    const seen = [];
    let complete = 0, dismissed = 0;
    const stop = connectHanziAnimation(frame, {
      ...envelope, eventTarget: target,
      onWritten: info => seen.push(info.mode), onComplete: () => complete++,
      onDismiss: () => dismissed++,
    });
    const emit = (type, data = {}) => target.dispatchEvent(Object.assign(new Event('message'), {
      source: frame.contentWindow, origin, data: { ...envelope, type, ...data },
    }));
    emit('ready');
    emit('written', { mode: 'unknown' });
    emit('written', { mode: 'manual', sessionId: 'stale' });
    emit('written', { mode: 'demo' });
    emit('completed');
    emit('ready');
    emit('written', { mode: 'demo' });
    assert.deepEqual(seen, ['demo']);
    emit('written', mode ? { mode } : {});
    emit('written', { mode: 'manual' });
    emit('completed');
    assert.deepEqual(seen, ['demo', mode]);
    assert.equal(complete, 1);
    emit('dismiss', {sessionId: 'stale'});
    assert.equal(dismissed, 0);
    emit('dismiss');
    assert.equal(dismissed, 1);
    stop();
  }
});

test('missing captions and UI translations fall back once per locale, including new controls', () => {
  const controls = {};
  for (const [selector, textContent] of Object.entries({
    '#playMode option': '自主练习', '#voice': '朗读', '#strokeDemo': '单笔示范', '#retry': '再写一次',
  })) controls[selector] = { textContent, isConnected: true };
  const { ctx, sent, init, caption, send } = page({ controls });
  ctx.haqiHanziCaption(caption, '未收录字幕');
  init('en');
  const request = sent.find(m => m.type === 'translate');
  assert.deepEqual(new Set(request.texts), new Set(['未收录字幕', '自主练习', '朗读', '单笔示范', '再写一次']));
  ctx.haqiHanziCaption(caption, '未收录字幕');
  send({ type: 'translations', requestId: request.requestId, translations: {}, uiTranslations: { '朗读': 'Voice' } });
  assert.equal(controls['#voice'].textContent, 'Voice');
  assert.equal(controls['#retry'].textContent, '再写一次');
  ctx.haqiHanziCaption(caption, '未收录字幕');
  init('en');
  assert.equal(sent.filter(m => m.type === 'translate').length, 1);
  init('ja');
  assert.equal(sent.filter(m => m.type === 'translate').length, 2);
  assert.equal(controls['#voice'].textContent, '朗读');
});

test('V2 performance comes from the player without leaving a second frame loop running', () => {
  const { ctx, raf, listeners } = page();
  assert.equal(raf.size, 1);
  const provider = { perf: { fps: 51 } };
  ctx.__hanziRegister(provider);
  assert.equal(raf.size, 0);
  listeners.visibilitychange();
  listeners.pageshow();
  assert.equal(raf.size, 0);
  assert.equal(ctx.__hanzi.perf.fps, 51);
  provider.perf = { fps: 56 };
  assert.equal(ctx.__hanzi.perf.fps, 56);
  ctx.__hanziRegister(null);
  assert.equal(raf.size, 1);
});

// Exercise both real host handlers without loading the game, speech SDK, or storage.
function hostView(file, factory) {
  const buttons = [];
  class Element extends EventTarget {
    children = [];
    append(...nodes) { this.children.push(...nodes); }
    replaceChildren(...nodes) { this.children = nodes; }
    querySelector() { return this.children[0]; }
    getContext() { return {}; }
    setAttribute() {}
    showModal() {}
    focus() {}
    remove() {}
  }
  const document = Object.assign(new EventTarget(), {
    body: new Element(),
    createElement(tag) {
      const node = new Element();
      if (tag === 'button') buttons.push(node);
      return node;
    },
  });
  let written;
  const source = read('js/learning/' + file).replace(/^import .*$/gm, '').replace('export function', 'function');
  const create = vm.runInNewContext(source + '\n' + factory, {
    document, window: new EventTarget(), crypto, AbortController,
    setInterval: () => 1, clearInterval() {}, clearTimeout() {},
    displayLocale: () => 'zh-CN', learningPair: () => null,
    createCloseButton: () => new Element(),
    createHanziWriting: () => ({ pauseDemonstration() {}, disable() {}, dispose() {} }),
    connectHanziAnimation(frame, opts) { written = opts.onWritten; return () => {}; },
    showHanziAnimation: () => () => {},
    createDictionaryTutor() {}, watchTreeText() {}, drawHanziGlyph() {},
    createWordCardDialogue: () => ({ mic: new Element(), update() {}, dispose() {} }),
    resolveParams: () => ({ wordCards: { speechAttempts: 3 } }),
    loadWordLexicon: async () => ({}), canonicalWord: () => null,
  });
  const entry = { id: 'yi', text: '一', animation: 'yi.html', strokes: { medians: [[[0, 0], [1, 0]]], strokes: ['M0 0 L1 0'] } };
  return {
    create, entry, root: document.body,
    openAnimation() { buttons.find(b => b.textContent.includes('动画')).onclick(); },
    written: mode => written({ mode }),
  };
}

test('dictionary practice waits for the learner after a full demonstration', () => {
  const view = hostView('view_dictionary.js', 'createDictionaryView');
  let accepted = 0;
  const dictionary = view.create(view.root, { animationWrite: () => accepted++ });
  dictionary.entry({ data: { language: 'zh' }, entry: view.entry, mode: 'write' });
  view.openAnimation();
  view.written('demo');
  assert.equal(accepted, 0);
  view.written('manual');
  assert.equal(accepted, 1);
});

test('word-card demo keeps the story open and gives no credit until a hands-on attempt', async () => {
  const view = hostView('word_card_practice.js', 'createWordCardPractice');
  const state = { save: { languageLearning: { target: 'zh' } } };
  let accepted = 0, saved = 0;
  const practice = view.create({
    getState: () => state, onSaved: () => saved++, voice: { cancel() {} },
    load: async () => ({ entries: [view.entry] }),
    storage: { update: async () => ({ persisted: true }) },
  });
  await practice.open({ language: 'zh', entryId: 'yi' }, () => accepted++, null, { islandStory: { glyph: '一' } });
  view.openAnimation();
  view.written('demo');
  await new Promise(setImmediate);
  assert.equal(practice.active, true);
  assert.deepEqual([accepted, saved], [0, 0]);
  view.written('assisted');
  await new Promise(setImmediate);
  assert.deepEqual([accepted, saved], [1, 1]);
  assert.equal(practice.active, false);
});
