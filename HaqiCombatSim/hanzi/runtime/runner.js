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
} from './writing.js';
import { createSound, NOTE, PENTA } from './audio.js';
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
  };

  const sound = createSound({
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

  const W = story.createState ? story.createState() : {};
  let currentScene = 'intro';
  let currentSceneObj = null;
  let finished = false;
  let actionFn = null;
  let demoFn = null;
  let activePointer = null;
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
    baseTol: () => Math.max(20, 48 / Math.max(0.01, camera.cv.k * writeStage.gl.s)),
    now: () => (lifecycle ? lifecycle.clock : 0),
    onHint: msg => setHint(msg),
    onStrokeComplete: i => {
      sound.pluck(PENTA[i % PENTA.length], 0.12, 1.4);
      if (tracer.stroke < tracer.count) showCurrentStrokePrompt();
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
    const n = [...(text || '')].length;
    const ms = Math.max(lifecycle.flags.reduceMotion ? 700 : n * 65 + 750, 900) + hold;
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
    });
  }

  function setAction(label, fn) {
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
    const i = tracer.stroke;
    const total = tracer.count;
    showCaption('写字', `第 ${i + 1} 笔，共 ${total} 笔。`);
    const name = strokeNames[i] ? `${strokeNames[i]}：` : '';
    setHint(`${name}从红点起笔，顺着虚线写`);
  }

  function localFromWorld(wx, wy) {
    return {
      x: (wx - writeStage.gl.cx) / writeStage.gl.s + 50,
      y: (wy - writeStage.gl.cy) / writeStage.gl.s + 50,
    };
  }

  function localToScreen(lx, ly) {
    return camera.toScreen(
      writeStage.gl.cx + (lx - 50) * writeStage.gl.s,
      writeStage.gl.cy + (ly - 50) * writeStage.gl.s,
      1
    );
  }

  function drawSharedWritingLayer() {
    if (!writeStage.active && writeStage.glyphAlpha <= 0.01 && writeStage.boardAlpha <= 0.01) return;
    ctx.save();
    camera.setCam(ctx, 1);
    ctx.translate(writeStage.gl.cx, writeStage.gl.cy);
    ctx.scale(writeStage.gl.s, writeStage.gl.s);
    ctx.translate(-50, -50);
    drawWritingBoard(ctx, boardStyle, writeStage.boardAlpha);
    if (writeStage.glyphAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = writeStage.glyphAlpha;
      drawMmahGlyph(ctx, strokePaths, prepared.denseMmah, tracer.progress, {
        ghostAlpha: writeStage.ghostAlpha,
        inkColor: boardStyle === 'stone' ? '#eef4fa' : boardStyle === 'silk' ? '#f7ebd0' : '#1b1a20',
        ghostColor: boardStyle === 'stone' ? 'rgba(210,224,238,0.24)' : boardStyle === 'silk' ? 'rgba(240,214,158,0.26)' : 'rgba(138,74,28,0.2)',
      });
      if (writeStage.active && !tracer.done) {
        drawTraceGuide(ctx, prepared.local[tracer.stroke], {
          pen: tracer.pen,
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
    get state() { return W; },
    get canvas() { return cvs; },
    get ctx() { return ctx; },
    get camera() { return camera; },
    get sound() { return sound; },
    get tracer() { return tracer; },
    get writeStage() { return writeStage; },
    get flags() { return lifecycle.flags; },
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
    camTo: (v, ms, tk, ez) => camera.camTo(v, ms, tk, lifecycle.tween, ez),
    speak: () => sound.speak(story.audio?.pronunciationUrl || ''),
    async runWritingScene(tk, { introCaption, doneCaption, glWide, glTall } = {}) {
      const gl = (camera.portrait ? glTall : glWide) || camera.layout?.gl || { cx: 1200, cy: 480, s: 3.4 };
      writeStage = { active: true, boardAlpha: 0, ghostAlpha: 0, stampProgress: 0, glyphAlpha: 1, gl: { ...gl } };
      tracer.reset();
      if (introCaption) {
        await caption('写字', introCaption, tk);
        await captionDone(tk);
      }
      await lifecycle.tween(520, t => {
        writeStage.boardAlpha = t;
        writeStage.ghostAlpha = t;
      }, tk);
      showCurrentStrokePrompt();
      setMode('trace');
      if (ui.demo) { ui.demo.hidden = false; ui.demo.disabled = false; }

      const startDemo = () => {
        if (tracer.demoing || tracer.done) return;
        if (ui.demo) ui.demo.disabled = true;
        setHint('看笔尖光点走过每一笔');
        lifecycle.bg(tracer.runDemo({
          tween: lifecycle.tween,
          wait: lifecycle.wait,
          tk,
          strokeMs: 700 * lifecycle.flags.motionScale,
          gapMs: 140,
          easeFn: ease.sine,
        }));
      };
      demoFn = startDemo;
      let lastInput = lifecycle.clock;
      let nudged = false;
      if (lifecycle.flags.AUTO) startDemo();

      while (!tracer.done) {
        await lifecycle.frame(tk);
        if (tracer.pen) lastInput = lifecycle.clock;
        if (!tracer.demoing && !nudged && lifecycle.clock - lastInput > 14000) {
          setHint('写不出来也没关系，点“看示范”');
          nudged = true;
        }
        if (!tracer.demoing && tracer.stroke === 0 && lifecycle.clock - lastInput > 26000) {
          startDemo();
        }
      }

      demoFn = null;
      setMode(null);
      setHint(null);
      if (ui.demo) { ui.demo.hidden = true; ui.demo.disabled = false; }
      writeStage.active = false;
      win.haqiHanziWritten?.();
      sound.speak(story.audio?.pronunciationUrl || '');
      await lifecycle.tween(420, t => { writeStage.ghostAlpha = 1 - t; }, tk);
      await lifecycle.tween(420, t => { writeStage.stampProgress = t; }, tk, ease.out);
      sound.stamp();
      sound.pluck(NOTE.C5, 0.1);
      if (doneCaption) {
        await caption('写字', doneCaption, tk);
        await captionDone(tk);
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
      story.draw?.(runtimeCtx, clock, dt);
      currentSceneObj?.draw?.(runtimeCtx, clock, dt);
      drawSharedWritingLayer();
    },
    onPauseChange(p) {
      sound.setSuspended(p || !lifecycle.visible);
      if (ui.pause) {
        ui.pause.setAttribute('aria-pressed', String(p));
        const zh = p ? '继续' : '暂停';
        ui.pause.textContent = win.haqiHanziUi ? win.haqiHanziUi(zh, ui.pause) : zh;
      }
    },
    onVisibilityChange(v) {
      perf.resetClock();
      sound.setSuspended(!v || lifecycle.paused);
    },
    onDispose() {
      sound.close();
    },
    win,
    doc,
  });

  function handleResize() {
    camera.resize(cvs, win.innerWidth, win.innerHeight, win.devicePixelRatio || 1, doc);
    story.onResize?.(runtimeCtx);
    if (writeStage.active || writeStage.boardAlpha > 0) {
      const gl = camera.layout?.gl;
      if (gl) writeStage.gl = { ...gl };
    }
    lifecycle.step(win.performance?.now?.() ?? Date.now());
  }

  cvs.addEventListener('pointerdown', e => {
    if (lifecycle.paused || !e.isPrimary || activePointer !== null) return;
    activePointer = e.pointerId;
    try { cvs.setPointerCapture(e.pointerId); } catch {}
    e.preventDefault();
    const wpt = camera.toWorld(e.clientX, e.clientY, 1);
    if (writeStage.active) {
      tracer.pointerDown(localFromWorld(wpt.x, wpt.y));
      return;
    }
    currentSceneObj?.onPointer?.(runtimeCtx, { type: 'down', world: wpt, screen: { x: e.clientX, y: e.clientY }, raw: e });
  });
  cvs.addEventListener('pointermove', e => {
    if (lifecycle.paused || e.pointerId !== activePointer) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const ev of (list.length ? list : [e])) {
      const wpt = camera.toWorld(ev.clientX, ev.clientY, 1);
      if (writeStage.active) {
        tracer.pointerMove(localFromWorld(wpt.x, wpt.y));
      } else {
        currentSceneObj?.onPointer?.(runtimeCtx, { type: 'move', world: wpt, screen: { x: ev.clientX, y: ev.clientY }, raw: ev });
      }
    }
  });
  function endPointer(e, cancel) {
    if (e.pointerId !== activePointer) return;
    activePointer = null;
    const wpt = camera.toWorld(e.clientX, e.clientY, 1);
    if (writeStage.active) {
      tracer.pointerUp({ cancel });
      return;
    }
    currentSceneObj?.onPointer?.(runtimeCtx, { type: cancel ? 'cancel' : 'up', world: wpt, screen: { x: e.clientX, y: e.clientY }, raw: e });
  }
  cvs.addEventListener('pointerup', e => endPointer(e, false));
  cvs.addEventListener('pointercancel', e => endPointer(e, true));
  cvs.addEventListener('lostpointercapture', e => endPointer(e, true));
  cvs.addEventListener('keydown', e => {
    if (lifecycle.paused || e.repeat) return;
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    if (writeStage.active && demoFn) demoFn();
    else if (actionFn) actionFn();
  });

  ui.action?.addEventListener('click', () => { if (!lifecycle.paused && actionFn) actionFn(); });
  ui.demo?.addEventListener('click', () => { if (!lifecycle.paused && demoFn) demoFn(); });
  ui.pause?.addEventListener('click', () => { sound.init(); lifecycle.setPaused(!lifecycle.paused); });
  ui.mute?.addEventListener('click', e => {
    sound.init();
    sound.setMuted(!sound.muted);
    const btn = e.currentTarget;
    btn.setAttribute('aria-pressed', String(sound.muted));
    const zh = sound.muted ? '开启声音' : '静音';
    btn.textContent = win.haqiHanziUi ? win.haqiHanziUi(zh, btn) : zh;
  });

  async function begin() {
    const tk = lifecycle.nextToken();
    lifecycle.resetClock({ resetRng: true });
    capMinEnd = 0;
    finished = false;
    actionFn = null;
    demoFn = null;
    writeStage = { active: false, boardAlpha: 0, ghostAlpha: 0, stampProgress: 0, glyphAlpha: 0, gl: { ...(camera.layout?.gl || { cx: 1200, cy: 480, s: 3.4 }) } };
    tracer.reset();
    story.reset?.(runtimeCtx);
    setAction(null);
    setHint(null);
    setMode(null);
    if (ui.demo) { ui.demo.hidden = true; ui.demo.disabled = false; }
    ui.cap?.classList.remove('on');
    win.haqiHanziResetEvents?.();

    const scenes = story.scenes || [];
    try {
      for (let i = 0; i < scenes.length; i++) {
        const sc = scenes[i];
        currentScene = sc.id;
        currentSceneObj = sc;
        setProgress(i);
        if (sc.id === writingCfg.scene) {
          if (sc.enter) await sc.enter(runtimeCtx, tk);
          else await runtimeCtx.runWritingScene(tk, writingCfg);
        } else if (sc.enter) {
          await sc.enter(runtimeCtx, tk);
        }
        if (sc.done) await sc.done(runtimeCtx, tk);
      }
      finished = true;
      win.haqiHanziComplete?.();
      for (;;) await lifecycle.frame(tk);
    } catch (e) {
      if (!(e instanceof lifecycle.Cancelled)) console.error(e);
    }
  }

  const startHandler = () => {
    sound.init();
    ui.intro?.classList.add('off');
    doc.body.classList.add('started');
    void begin();
  };
  ui.start?.addEventListener('click', startHandler);
  ui.replay?.addEventListener('click', startHandler);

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
    completeCurrentStroke: () => tracer.finishStroke({ usedDemo: false }),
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
