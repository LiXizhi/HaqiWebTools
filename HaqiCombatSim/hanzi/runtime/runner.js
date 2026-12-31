// Section 3: Declarative v2 Story Runner.
// Orchestrates story.scenes, writing stage, protocol events, layout, audio, lifecycle, and window.__hanzi.
import { createLifecycle, ease, lerp, clamp } from './lifecycle.js';
import { createCamera } from './layout.js';
import {
  prepareMedians,
  createStrokeTracer,
  drawWritingBoard,
  drawMmahGlyph,
  drawTraceGuide,
  drawCinnabarSeal,
  penTiming,
} from './writing.js';
import { createSound, NOTE, PENTA } from './audio.js';
import { createStoryInteraction } from './interaction.js';
import { createStoryMorph } from './morph.js';
import { createOpening } from './opening.js';
import { PLAY_MODES, planScenes, prepareChapter } from './timeline.js';
import { createPerfSampler } from './perf.js';

export function mountHanziStory(story, { win = globalThis, doc = globalThis.document } = {}) {
  const $ = s => doc.querySelector(s);
  const cvs = $('#stage');
  const ctx = cvs.getContext('2d');
  const ui = {
    intro: $('#intro'),
    start: $('#start'),
    pause: $('#pause'),
    mute: $('#mute'),
    replay: $('#replay'),
    progress: [...doc.querySelectorAll('#progress li')],
    hint: $('#hint'),
    cap: $('#caption'),
    capTitle: $('#capTitle'),
    capText: $('#capText'),
    action: $('#action'),
    demo: $('#demo'),
    strokeDemo: $('#strokeDemo'),
    retry: $('#retry'),
    controls: $('#controls'),
    soundMenu: $('#soundMenu'),
    playMode: $('#playMode'),
    boardArea: $('#boardArea'),
    nav: $('#progress'),
  };

  const scenes = story.scenes || [];
  const initial = new URLSearchParams(win.location?.search || '').get('mode');
  let playMode = PLAY_MODES.includes(initial) ? initial : 'story';
  const embedded = win.parent && win.parent !== win;
  doc.body.classList.toggle('embed', !!embedded);
  const sound = createSound({
    win,
    seed: story.seed || 5309,
    pronunciationBaseUrl: story.audio?.pronunciationBaseUrl || '',
  });
  const perf = createPerfSampler();
  const camera = createCamera({
    wide: story.layout?.wide || {},
    tall: story.layout?.tall || {},
    viewsWide: story.layout?.viewsWide || { intro: { x: 1200, y: 500, z: 1 } },
    viewsTall: story.layout?.viewsTall || null,
    anchor: story.layout?.anchor || { x: 1200, y: 500 },
  });

  const writingCfg = story.writing || {};
  const strokePaths = (writingCfg.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(writingCfg.medians || []);
  const strokeNames = writingCfg.strokeNames || [];
  const boardStyle = writingCfg.board || 'xuan';

  const morph = createStoryMorph(story, prepared.local);
  const timing = penTiming(prepared.local);
  const opening = createOpening(doc, ui.intro, story.theme, strokePaths, prepared, timing);
  const interaction = createStoryInteraction(story);
  const writingButtons = [ui.strokeDemo, ui.demo, ui.retry].filter(Boolean);
  const W = story.createState ? story.createState() : {};
  let currentScene = 'intro';
  let currentSceneObj = null;
  let finished = false;
  let actionFn = null;
  let demoFn = null;
  let activePointer = null;
  let chapterFlags;
  let cardTop = 60, cardBottom = 400;
  let paper = null;
  let lastInput = 0;
  let hasStarted = false;
  let capMinEnd = 0;
  let writeStage = {
    active: false,
    boardAlpha: 0,
    ghostAlpha: 0,
    stampProgress: 0,
    glyphAlpha: 0,
    gl: { cx: 1200, cy: 480, s: 3.4 },
  };

  let lifecycle = null;
  const tracer = createStrokeTracer({
    localMedians: prepared.local,
    strokeNames,
    difficulty: win.haqiHanziConfig?.().difficulty || 'normal',
    baseTol: () => clamp(42 / writeStage.gl.s, 12, 22),
    now: () => (lifecycle ? lifecycle.clock : 0),
    onHint: msg => setHint(msg),
    onStrokeComplete: i => {
      sound.pluck(PENTA[i % PENTA.length], 0.12, 1.4);
      if (tracer.demoing && !tracer.done) showCaption('写字', `第 ${tracer.stroke + 1} 笔，共 ${tracer.count} 笔。`);
      else if (!tracer.done) showCurrentStrokePrompt();
    },
  });

  win.haqiHanziOnInit?.(cfg => {
    if (cfg?.difficulty) tracer.setDifficulty(cfg.difficulty);
  });

  function setHint(text) {
    if (!ui.hint) return;
    if (text) {
      const span = doc.createElement('span');
      span.textContent = win.haqiHanziUi ? win.haqiHanziUi(text, span) : text;
      ui.hint.replaceChildren(span);
      ui.hint.classList.add('on');
    } else {
      ui.hint.classList.remove('on');
    }
  }

  function showCaption(title, text) {
    if (ui.capTitle) {
      ui.capTitle.textContent = title ? (win.haqiHanziUi ? win.haqiHanziUi(title, ui.capTitle) : title) : '';
    }
    if (ui.capText) {
      ui.capText.textContent = text || '';
    }
    if (ui.cap) {
      win.haqiHanziCaption?.(ui.cap, text || '');
      ui.cap.classList.toggle('on', !!(title || text));
    }
  }

  async function caption(title, text, tk, hold = 260) {
    showCaption(title, text);
    if (currentScene === 'sWords') {
      void sound.narrate(playMode === 'review' ? text.split('：')[0] : text);
    }
    const n = [...(text || '')].length;
    // Keep subtitles readable even when visual motion is reduced.
    const ms = Math.max(1350, n * (currentScene === 'sWords' && playMode !== 'review' ? 235 : 100) + 750) + hold;
    capMinEnd = lifecycle.clock + ms * lifecycle.flags.FAST;
    await lifecycle.wait(120, tk);
  }

  async function captionDone(tk) {
    while (lifecycle.clock < capMinEnd) await lifecycle.frame(tk);
  }

  function setProgress(idx) {
    ui.progress.forEach((li, i) => {
      li.classList.toggle('on', i === idx);
      li.classList.toggle('done', i < idx);
      li.setAttribute('aria-current', i === idx ? 'step' : 'false');
    });
  }

  function setAction(label, fn) {
    interaction.reset(label, lifecycle?.clock || 0);
    actionFn = fn || null;
    if (!ui.action) return;
    if (label) {
      ui.action.textContent = win.haqiHanziUi ? win.haqiHanziUi(label, ui.action) : label;
      ui.action.hidden = false;
    } else {
      ui.action.hidden = true;
    }
  }

  function setMode(m) {
    doc.body.classList.remove('interact', 'trace', 'play');
    if (m) doc.body.classList.add(m);
  }

  function showCurrentStrokePrompt() {
    if (!writeStage.active || tracer.done) return;
    const i = tracer.stroke;
    const total = tracer.count;
    showCaption('写字', `第 ${i + 1} 笔，共 ${total} 笔。`);
    if (strokeNames[i]) void sound.narrate(strokeNames[i], { kind: 'stroke' });
    const name = strokeNames[i] ? `${strokeNames[i]}：` : '';
    setHint(`${name}从红点起笔，顺着虚线写`);
  }

  function localFromScreen(wx, wy) {
    return {
      x: (wx - writeStage.gl.cx) / writeStage.gl.s + 50,
      y: (wy - writeStage.gl.cy) / writeStage.gl.s + 50,
    };
  }

  function localToScreen(lx, ly) {
    const { cx, cy, s } = writeStage.gl;
    return { x: cx + (lx - 50) * s, y: cy + (ly - 50) * s };
  }

  function fitLayers(resized = false) {
    const { sw, sh } = camera;
    if (!hasStarted) opening.resize(camera);
    const nav = ui.nav;
    if (nav?.clientWidth) {
      for (const item of ui.progress) item.title = item.textContent;
      nav.classList.remove('compact');
      nav.classList.toggle('compact', nav.scrollWidth > nav.clientWidth + 1);
    }
    const bar = $('#topbar')?.getBoundingClientRect?.();
    if (bar?.height) doc.body.style?.setProperty?.('--bar-content', Math.ceil(bar.height) + 'px');
    cardTop = (bar?.bottom || 46) + 10;
    cardBottom = sh - (ui.cap?.offsetHeight || 108) - 22;
    // The paper is fading out. Removing the writing controls must not move it.
    if (!resized && writeStage.entered && !writeStage.active && tracer.done && playMode !== 'write') return;
    const r = ui.boardArea?.getBoundingClientRect?.();
    if (!r?.width || !r?.height || !Number.isFinite(r.bottom)) {
      writeStage.gl = { cx: sw / 2, cy: sh / 2, s: Math.min(sw, sh) / 220 };
      return;
    }
    const side = r.width < sw * 0.7;
    const top = side ? Math.max(r.top, cardTop) : Math.max(r.top, (ui.hint?.getBoundingClientRect?.().bottom || 0) + 12);
    const bottom = side ? r.bottom : Math.min(r.bottom, cardBottom);
    const size = Math.max(60, Math.min(r.width, bottom - top, 590) - 12);
    writeStage.gl = { cx: r.left + r.width / 2, cy: (top + bottom) / 2, s: size / (boardStyle === 'bamboo' ? 144 : 116) };
  }

  function drawPaper() {
    const { boardAlpha, gl } = writeStage;
    if (boardAlpha <= 0.01) return;
    const size = Math.ceil(gl.s * 148 * camera.dpr);
    if (!paper || paper.width !== size) {
      paper = doc.createElement('canvas');
      paper.width = paper.height = size;
      const layer = paper.getContext('2d');
      layer.scale(size / 148, size / 148);
      layer.translate(24, 24);
      // Only the silhouette needs a shadow. Rasterize it once with the paper.
      const half = boardStyle === 'bamboo' ? 72 : 58;
      layer.save();
      layer.fillStyle = '#201724';
      layer.shadowColor = '#0b071260';
      layer.shadowOffsetY = size / 74;
      layer.shadowBlur = 3 * size / 148;
      layer.fillRect(51 - half, -7, half * 2 - 2, 114);
      layer.restore();
      drawWritingBoard(layer, boardStyle);
    }
    ctx.save();
    ctx.globalAlpha = boardAlpha;
    ctx.drawImage(paper, -24, -24, 148, 148);
    ctx.restore();
  }

  function drawSharedWritingLayer() {
    if (!writeStage.entered && currentScene === 'sWords') return;
    if (!writeStage.active && writeStage.glyphAlpha <= 0.01 && writeStage.boardAlpha <= 0.01) return;
    ctx.save();
    camera.resetTransform(ctx);
    const gl = writeStage.gl, source = camera.layout.gl;
    const entering = source && playMode !== 'write' && !lifecycle.flags.reduceMotion &&
      !writeStage.active && !tracer.done && writeStage.boardAlpha < 1;
    if (entering) {
      const from = camera.toScreen(source.cx, source.cy);
      const p = writeStage.boardAlpha;
      const scale = lerp(source.s * camera.cv.k, gl.s, p);
      ctx.translate(lerp(from.x,gl.cx,p),lerp(from.y,gl.cy,p));
      ctx.scale(scale,scale);
    } else {
      ctx.translate(gl.cx, gl.cy);
      ctx.scale(gl.s, gl.s);
    }
    ctx.translate(-50, -50);
    drawPaper();
    if (writeStage.glyphAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = writeStage.glyphAlpha;
      drawMmahGlyph(ctx, strokePaths, prepared.denseMmah, tracer.progress, {
        ghostAlpha: writeStage.ghostAlpha,
        inkColor: boardStyle === 'stone' ? '#eef4fa' : boardStyle === 'silk' ? '#f7ebd0' : '#1b1a20',
        ghostColor: boardStyle === 'stone' ? '#d2e0ee' : boardStyle === 'silk' ? '#f0d69e' : '#8a4a1c',
      });
      if (writeStage.active && !tracer.done) {
        drawTraceGuide(ctx, prepared.local[tracer.stroke], {
          pen: tracer.pen,
          progress: tracer.progress[tracer.stroke],
          clock: lifecycle.clock,
          alpha: 1,
          reduceMotion: lifecycle.flags.reduceMotion,
        });
      }
      drawCinnabarSeal(ctx, story.glyph, writeStage.stampProgress);
      ctx.restore();
    }
    ctx.restore();
  }

  const runtimeCtx = {
    penTiming: timing,
    get state() { return W; },
    get canvas() { return cvs; },
    get ctx() { return ctx; },
    get camera() { return camera; },
    get sound() { return sound; },
    get tracer() { return tracer; },
    get writeStage() { return writeStage; },
    get flags() { return chapterFlags || lifecycle.flags; },
    get clock() { return lifecycle.clock; },
    get dt() { return lifecycle.dt; },
    get portrait() { return camera.portrait; },
    get layout() { return camera.layout; },
    caption,
    captionDone,
    showCaption,
    hint: setHint,
    action: setAction,
    mode: setMode,
    progress: setProgress,
    rand: () => lifecycle.rand(),
    frame: tk => lifecycle.frame(tk),
    wait: (ms, tk) => lifecycle.wait(ms, tk),
    tween: (ms, fn, tk, ez) => lifecycle.tween(ms, fn, tk, ez),
    bg: p => lifecycle.bg(p),
    camTo: (v, ms, tk, ez) => camera.camTo(v, lifecycle.flags.reduceMotion ? 0 : ms, tk,
      lifecycle.tween, ez, () => activePointer !== null && !!currentSceneObj?.onPointer && !chapterFlags?.AUTO),
    speak: () => sound.narrate(story.glyph, { src: story.audio?.pronunciationUrl, kind: 'glyph', pinyin: story.pinyin }),
    async holdGlyph(tk) {
      void runtimeCtx.speak();
      await lifecycle.wait(playMode === 'glyph' ? 2800 : 900, tk);
    },
    placeWordCard(g, wp, cw, ch) {
      const { sw, cv } = camera;
      const height = ch + (ch === 178 ? 84 : 0);
      const scale = Math.min((sw - 28) / cw, Math.max(0.3, (cardBottom - cardTop) / height), Math.max(cv.k, 0.73));
      const y = clamp(camera.toScreen(wp.x, wp.y).y, cardTop + ch * scale / 2, cardBottom - (height - ch / 2) * scale);
      camera.resetTransform(g);
      g.translate(sw / 2, y);
      g.scale(scale, scale);
    },
    async runWritingScene(tk, { introCaption, doneCaption } = {}) {
      doc.body.classList.add('writing');
      writeStage = { entered: true, active: false, boardAlpha: 0, ghostAlpha: 0, stampProgress: 0, glyphAlpha: 0, gl: writeStage.gl };
      tracer.reset();
      const explain = introCaption && playMode !== 'write';
      const guideOpacity = boardStyle === 'stone' ? 0.24 : boardStyle === 'silk' ? 0.26 : 0.2;
      if (explain) await caption('写字', introCaption, tk);
      for (const btn of writingButtons) { btn.hidden = false; btn.disabled = true; }
      fitLayers();
      const plate = W.plateAlpha;
      await lifecycle.tween(lifecycle.flags.reduceMotion ? 200 : 640, t => {
        if (plate) W.plateAlpha = plate * (1 - t);
        writeStage.boardAlpha = t;
        writeStage.ghostAlpha = explain ? 0.8 : guideOpacity;
        writeStage.glyphAlpha = t;
      }, tk);
      if (explain) {
        // Show the complete example while the stroke order is being explained.
        // Never use tracer.progress to preview it: no stroke has been written.
        await captionDone(tk);
        await lifecycle.tween(320, t => { writeStage.ghostAlpha = lerp(0.8, guideOpacity, t); }, tk);
      }
      // Pointer ownership begins only after the paper is visible.
      writeStage.active = true;
      setMode('trace');
      for (const btn of writingButtons) btn.disabled = false;
      tracer.reset();
      showCurrentStrokePrompt();
      fitLayers();

      demoFn = (single = false) => {
        if (!writeStage.active || tracer.demoing || tracer.done || activePointer !== null) return;
        ui.demo.disabled = ui.strokeDemo.disabled = true;
        sound.cancelNarration();
        setHint('看笔尖光点走过每一笔');
        const run = single ? tracer.runStrokeDemo : tracer.runDemo;
        lifecycle.bg(run({
          tween: lifecycle.tween, wait: lifecycle.wait, tk,
          strokeMs: (single ? 1150 : 700) * lifecycle.flags.motionScale,
          gapMs: single ? 420 : 160, easeFn: ease.sine,
        }).then(ok => {
          if (!ok || tk.dead || tracer.done) return;
          ui.demo.disabled = ui.strokeDemo.disabled = false;
          lastInput = lifecycle.clock;
          showCurrentStrokePrompt();
        }));
      };
      lastInput = lifecycle.clock;
      if (chapterFlags.AUTO) demoFn();
      while (!tracer.done) {
        await lifecycle.frame(tk);
        if (tracer.pen) lastInput = lifecycle.clock;
        if (!tracer.demoing && lifecycle.clock - lastInput > 14000) {
          setHint('可以先看这一笔，再自己写');
          lastInput = Infinity;
        }
      }
      demoFn = null;
      setMode(null);
      setHint(null);
      ui.demo.hidden = ui.strokeDemo.hidden = true;
      writeStage.active = false;
      win.haqiHanziWritten?.(tracer.mode);
      void runtimeCtx.speak();
      await lifecycle.tween(300, t => { writeStage.ghostAlpha = guideOpacity * (1 - t); }, tk);
      await lifecycle.tween(420, t => { writeStage.stampProgress = t; }, tk, ease.out);
      sound.stamp();
      sound.pluck(NOTE.C5, 0.1);
      if (doneCaption) {
        await caption('写字', doneCaption, tk);
        await captionDone(tk);
      }
      if (playMode === 'write') setHint('写好了，再试一次吧');
      else {
        ui.retry.hidden = true;
        doc.body.classList.remove('writing');
      }
    },
  };

  lifecycle = createLifecycle({
    seed: story.seed || 20261201,
    onTick(dt, clock) {
      perf.recordFrame();
      camera.updateView(W.shake || 0, clock);
      currentSceneObj?.update?.(runtimeCtx, dt);
      story.update?.(runtimeCtx, dt);
    },
    onRender(clock, dt) {
      camera.resetTransform(ctx);
      ctx.clearRect(0, 0, camera.sw, camera.sh);
      // Some older stories fade the in-world sheet out again during sWords.
      // Once the interactive sheet took over it must stay the only one.
      if (writeStage.entered && currentScene === 'sWords' && W.plateAlpha) W.plateAlpha = 0;
      story.draw?.(runtimeCtx, clock, dt);
      if (!hasStarted) opening.draw(clock, lifecycle.flags.reduceMotion);
      currentSceneObj?.draw?.(runtimeCtx, clock, dt);
      if (currentScene === 'sGlyph') morph.draw(runtimeCtx);
      if (actionFn && !writeStage.active) interaction.draw(runtimeCtx);
      drawSharedWritingLayer();
    },
    onPauseChange(p) {
      perf.resetClock();
      if (p) releasePointer();
      sound.setSuspended(p || !lifecycle.visible);
      if (ui.pause) {
        ui.pause.setAttribute('aria-pressed', String(p));
        const zh = p ? '继续' : '暂停';
        ui.pause.textContent = win.haqiHanziUi ? win.haqiHanziUi(zh, ui.pause) : zh;
      }
    },
    onVisibilityChange(v) {
      if (!v) releasePointer();
      perf.resetClock();
      sound.setSuspended(!v || lifecycle.paused);
    },
    onDispose() {
      observer?.disconnect();
      sound.close();
    },
    win,
    doc,
  });

  function releasePointer() {
    if (activePointer === null) return;
    const id = activePointer;
    activePointer = null;
    if (writeStage.active) tracer.pointerUp({ cancel: true });
    else currentSceneObj?.onPointer?.(runtimeCtx, { type: 'cancel', world: camera.toWorld(0, 0) });
    try { cvs.releasePointerCapture(id); } catch {}
  }

  const observer = win.ResizeObserver && new win.ResizeObserver(() => {
    fitLayers();
    if (lifecycle.paused) lifecycle.step(0);
  });
  for (const el of [ui.cap, ui.hint, ui.controls, ui.boardArea, opening.footer]) if (el) observer?.observe(el);

  function handleResize() {
    releasePointer();
    const resized = camera.sw !== win.innerWidth || camera.sh !== win.innerHeight;
    camera.resize(cvs, win.innerWidth, win.innerHeight, win.devicePixelRatio || 1, doc);
    story.onResize?.(runtimeCtx);
    fitLayers(resized);
    lifecycle.step(win.performance?.now?.() ?? Date.now());
  }

  function storyPointer(type, raw) {
    const screen = { x: raw.clientX, y: raw.clientY };
    const event = { type, world: camera.toWorld(screen.x, screen.y), screen, raw };
    interaction.pointer(runtimeCtx, event);
    currentSceneObj?.onPointer?.(runtimeCtx, event);
  }
  cvs.addEventListener('pointerdown', e => {
    if (!hasStarted || lifecycle.paused || !e.isPrimary || activePointer !== null || e.button !== 0) return;
    if (currentScene === writingCfg.scene && (!writeStage.active || tracer.demoing)) return;
    activePointer = e.pointerId;
    try { cvs.setPointerCapture(e.pointerId); } catch {}
    e.preventDefault();
    if (writeStage.active) {
      lastInput = lifecycle.clock;
      tracer.pointerDown(localFromScreen(e.clientX, e.clientY));
    } else storyPointer('down', e);
  });
  cvs.addEventListener('pointermove', e => {
    if (lifecycle.paused || e.pointerId !== activePointer) return;
    const list = e.getCoalescedEvents?.() || [];
    for (const ev of (list.length ? list : [e])) {
      if (writeStage.active) tracer.pointerMove(localFromScreen(ev.clientX, ev.clientY));
      else storyPointer('move', ev);
    }
  });
  function endPointer(e, cancel) {
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    if (writeStage.active) {
      tracer.pointerUp({ cancel, point: localFromScreen(e.clientX, e.clientY) });
    } else storyPointer(cancel ? 'cancel' : 'up', e);
  }
  cvs.addEventListener('pointerup', e => endPointer(e, false));
  cvs.addEventListener('pointercancel', e => endPointer(e, true));
  cvs.addEventListener('lostpointercapture', e => endPointer(e, true));
  cvs.addEventListener('keydown', e => {
    if (lifecycle.paused || e.repeat) return;
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    if (writeStage.active && demoFn) demoFn(true);
    else if (actionFn) actionFn();
  });

  ui.action?.addEventListener('click', () => { if (!lifecycle.paused && actionFn) actionFn(); });
  ui.demo?.addEventListener('click', () => { if (!lifecycle.paused && demoFn) demoFn(); });
  ui.strokeDemo?.addEventListener('click', () => { if (!lifecycle.paused) demoFn?.(true); });
  ui.retry?.addEventListener('click', () => {
    if (playMode === 'auto') playMode = 'write';
    startHandler(scenes.findIndex(sc => sc.id === writingCfg.scene));
  });
  for (const key of ['soundLabel', 'ambientLabel', 'effectLabel']) {
    const node = $('#' + key);
    if (node?.textContent) win.haqiHanziUi?.(node.textContent, node);
  }
  const channels = ['ambience', 'effects', 'narration'];
  for (const key of channels) {
    const box = $('#' + key);
    box.addEventListener('change', () => {
      sound.init();
      if (key === 'narration') {
        sound.setNarrationMuted(!box.checked);
        if (box.checked) void runtimeCtx.speak();
      } else sound.setChannel(key, box.checked);
    });
  }
  doc.addEventListener('pointerdown', e => {
    if (ui.soundMenu.open && !ui.soundMenu.contains(e.target)) ui.soundMenu.open = false;
  });
  ui.soundMenu.addEventListener('keydown', e => {
    if (e.code !== 'Escape' || !ui.soundMenu.open) return;
    e.preventDefault();
    e.stopPropagation();
    ui.soundMenu.open = false;
    $('#soundLabel').focus();
  });
  // Keyboard events do not bubble from the story iframe to the host dialog.
  if (embedded) doc.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || e.repeat || e.defaultPrevented || e.target === ui.playMode) return;
    if (ui.soundMenu.open) { ui.soundMenu.open = false; return; }
    win.haqiHanziDismiss?.();
  });
  ui.pause?.addEventListener('click', () => { sound.init(); lifecycle.setPaused(!lifecycle.paused); });
  ui.mute?.addEventListener('click', e => {
    sound.init();
    sound.setMuted(!sound.muted);
    for (const key of channels) $('#' + key).disabled = sound.muted;
    const btn = e.currentTarget;
    btn.setAttribute('aria-pressed', String(sound.muted));
    const zh = sound.muted ? '开启声音' : '静音';
    btn.textContent = win.haqiHanziUi ? win.haqiHanziUi(zh, btn) : zh;
  });

  async function begin(index = 0) {
    releasePointer();
    const tk = lifecycle.nextToken();
    sound.reset();
    lifecycle.resetClock({ resetRng: true });
    perf.resetClock();
    capMinEnd = 0;
    finished = false;
    currentSceneObj = null;
    demoFn = null;
    writeStage = { active: false, boardAlpha: 0, ghostAlpha: 0, stampProgress: 0, glyphAlpha: 0, gl: writeStage.gl };
    tracer.reset();
    camera.reset();
    chapterFlags = { ...lifecycle.flags, AUTO: playMode === 'auto', GLYPH_ONLY: playMode === 'glyph' };
    doc.body.classList.toggle('autoplay', chapterFlags.AUTO);
    story.reset?.(runtimeCtx);
    setAction(null);
    setHint(null);
    setMode(null);
    doc.body.classList.remove('writing');
    for (const btn of writingButtons) { btn.hidden = true; btn.disabled = false; }
    ui.cap?.classList.remove('on');
    win.haqiHanziResetEvents?.();
    const chapters = planScenes(scenes, writingCfg.scene, playMode, index);
    let wrote = false;
    try {
      if (chapters[0] !== scenes[0]) await prepareChapter(scenes, chapters[0], writingCfg.scene, runtimeCtx, tk, story.update);
      for (const sc of chapters) {
        if (tk.dead) return;
        releasePointer();
        currentScene = sc.id;
        currentSceneObj = { ...sc };
        setProgress(scenes.indexOf(sc));
        if (sc.id === writingCfg.scene && !sc.enter) {
          await runtimeCtx.runWritingScene(tk, writingCfg);
          wrote = tracer.done;
        } else await currentSceneObj.enter?.(runtimeCtx, tk);
        if (tk.dead) return;
        await currentSceneObj.done?.(runtimeCtx, tk);
      }
      if (tk.dead) return;
      finished = true;
      if (wrote && currentScene === 'sFinale') win.haqiHanziComplete?.();
    } catch (e) {
      if (!tk.dead && !(e instanceof lifecycle.Cancelled)) console.error(e);
    }
  }

  const startHandler = (index = 0) => {
    sound.init();
    if (!hasStarted) {
      hasStarted = true;
      ui.controls.prepend(ui.playMode);
      ui.intro.inert = true;
      ui.intro.classList.add('off');
      doc.body.classList.add('started');
    }
    ui.playMode.value = playMode;
    ui.soundMenu.open = false;
    cvs.focus?.({ preventScroll: true });
    fitLayers();
    void begin(index);
  };
  if (lifecycle.flags.AUTO) playMode = 'auto';
  ui.playMode.value = playMode;
  ui.playMode.addEventListener('change', () => {
    playMode = ui.playMode.value;
    if (hasStarted) startHandler();
  });
  ui.start?.addEventListener('click', () => startHandler());
  ui.replay?.addEventListener('click', () => startHandler());
  ui.progress.forEach((li, i) => {
    const jump = () => {
      if (!hasStarted) return;
      playMode = 'story';
      startHandler(i);
    };
    li.addEventListener('click', jump);
    li.addEventListener('keydown', e => {
      if (e.repeat || !['Space', 'Enter'].includes(e.code)) return;
      e.preventDefault();
      jump();
    });
  });

  win.__hanziRegister?.({
    id: story.id,
    glyph: story.glyph,
    get scene() { return currentScene; },
    get finished() { return finished; },
    get paused() { return lifecycle.paused; },
    get muted() { return sound.muted; },
    get strokes() { return writingCfg.strokes || []; },
    get medians() { return writingCfg.medians || []; },
    get strokeNames() { return strokeNames; },
    get state() { return W; },
    toScreen: (wx, wy, px = 1) => camera.toScreen(wx, wy, px),
    localToScreen,
    strokeScreenPoints: i => (prepared.local[i] || []).map(([x, y]) => localToScreen(x, y)),
    completeCurrentStroke: () => writeStage.active && !tracer.demoing && tracer.finishStroke({ usedDemo: false }),
    setDifficulty: d => tracer.setDifficulty(d),
    replay: () => startHandler(),
    get perf() { return perf.snapshot(); },
  });

  if (Array.isArray(story.texts)) {
    win.haqiHanziPrefetch?.(story.texts);
  } else if (story.texts && typeof story.texts === 'object') {
    win.haqiHanziPrefetch?.(Object.values(story.texts).flat());
  }

  handleResize();
  win.addEventListener('resize', handleResize);
  perf.markInteractive();
  lifecycle.startLoop();

  if (lifecycle.flags.AUTO) {
    startHandler();
  }

  return { lifecycle, camera, sound, tracer, perf, begin, runtimeCtx };
}
