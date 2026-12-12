// A4: Lifecycle, deterministic RNG, virtual clock, visibility/pagehide freeze, ?auto/?fast, reduced-motion.

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
export const bump = (s, c, w) => Math.exp(-(((s - c) / w) ** 2));

export const ease = {
  inOut: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  sine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  lin: t => t,
};

export function mulberry32(seed = 20261201) {
  let a = seed | 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function parseCol(c) {
  if (Array.isArray(c)) return c;
  if (typeof c === 'string' && c[0] === '#') {
    const h = c.length === 4
      ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3]
      : c.slice(1, 7);
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  const m = String(c).match(/\d+(?:\.\d+)?/g);
  return m ? [+m[0], +m[1], +m[2]] : [0, 0, 0];
}

export function mixCol(c1, c2, t) {
  const a = parseCol(c1), b = parseCol(c2), u = clamp(t);
  return `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`;
}

export class Cancelled extends Error {
  constructor() {
    super('Cancelled');
    this.name = 'Cancelled';
  }
}

export function readRuntimeFlags(win = globalThis) {
  let search = '';
  try {
    search = win?.location?.search || '';
  } catch {
    search = '';
  }
  const query = typeof URLSearchParams === 'function' ? new URLSearchParams(search) : null;
  let reduceMotion = false;
  try {
    reduceMotion = !!win?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  } catch {
    reduceMotion = false;
  }
  const fast = !!query?.has('fast');
  const auto = !!query?.has('auto');
  const diffRaw = (query?.get('difficulty') || '').trim().toLowerCase();
  const difficulty = (diffRaw === 'easy' || diffRaw === 'normal' || diffRaw === 'strict') ? diffRaw : '';
  return {
    query,
    reduceMotion,
    FAST: fast ? 0.06 : 1,
    AUTO: auto,
    motionScale: reduceMotion ? 0.55 : 1,
    difficulty,
  };
}

export function createLifecycle({
  seed = 20261201,
  onTick,
  onRender,
  onPauseChange,
  onVisibilityChange,
  onDispose,
  win = globalThis,
  doc = globalThis.document,
} = {}) {
  const flags = readRuntimeFlags(win);
  let clock = 0;
  let dt = 16;
  let paused = false;
  let visible = !(doc && doc.hidden);
  let cached = false;
  let loopRequested = false;
  let lastNow = null;
  let rafId = null;
  let disposed = false;
  let waiters = [];
  let token = { dead: true };
  let rand = mulberry32(seed);

  function frame(tk) {
    if (tk?.dead) return Promise.reject(new Cancelled());
    return new Promise((res, rej) => waiters.push({ tk, res, rej }));
  }

  async function wait(ms, tk) {
    const dur = ms * flags.FAST;
    const t0 = clock;
    while (clock - t0 < dur) await frame(tk);
  }

  async function tween(ms, fn, tk, ez = ease.inOut) {
    const dur = ms * flags.FAST;
    if (dur <= 0) {
      fn(1);
      return;
    }
    const t0 = clock;
    for (;;) {
      await frame(tk);
      const t = clamp((clock - t0) / dur);
      fn(ez(t));
      if (t >= 1) return;
    }
  }

  function bg(promise) {
    return promise.catch(e => {
      if (!(e instanceof Cancelled)) console.error(e);
    });
  }

  function stopAll() {
    token.dead = true;
    const list = waiters;
    waiters = [];
    for (const w of list) w.rej(new Cancelled());
  }

  function nextToken() {
    stopAll();
    token = { dead: false };
    return token;
  }

  function resetClock({ resetRng = true } = {}) {
    clock = 0;
    dt = 16;
    lastNow = null;
    if (paused) setPaused(false);
    if (resetRng) rand = mulberry32(seed);
  }

  function setPaused(v) {
    const next = !!v;
    if (disposed || paused === next) return;
    paused = next;
    if (paused) cancelFrame();
    else scheduleFrame();
    onPauseChange?.(paused);
  }

  function step(now) {
    if (disposed || !visible) return;
    if (paused) {
      // A resize clears the canvas. Allow one explicit repaint without restarting rAF.
      onRender?.(clock, 0);
      return;
    }
    if (lastNow === null) lastNow = now;
    dt = clamp(now - lastNow, 0, 50);
    lastNow = now;
    clock += dt;

    const list = waiters;
    waiters = [];
    for (const w of list) {
      if (w.tk?.dead) w.rej(new Cancelled());
      else w.res(dt);
    }

    onTick?.(dt, clock);
    onRender?.(clock, dt);
  }

  function loop(now) {
    rafId = null;
    if (!loopRequested || disposed || paused || !visible) return;
    step(now);
    scheduleFrame();
  }

  function scheduleFrame() {
    if (!loopRequested || disposed || paused || !visible || rafId !== null || typeof win?.requestAnimationFrame !== 'function') return;
    rafId = win.requestAnimationFrame(loop);
  }

  function cancelFrame() {
    if (rafId !== null) win?.cancelAnimationFrame?.(rafId);
    rafId = null;
    lastNow = null;
  }

  function startLoop() {
    if (disposed || loopRequested) return;
    loopRequested = true;
    lastNow = null;
    scheduleFrame();
  }

  function stopLoop() {
    loopRequested = false;
    cancelFrame();
  }

  const handleVisibility = () => {
    const next = !cached && !doc?.hidden;
    if (disposed || next === visible) return;
    visible = next;
    if (visible) scheduleFrame();
    else cancelFrame();
    onVisibilityChange?.(visible);
  };

  const handlePageHide = event => {
    if (!event?.persisted) return dispose();
    cached = true;
    handleVisibility();
  };

  const handlePageShow = () => {
    if (!cached) return;
    cached = false;
    handleVisibility();
  };

  if (doc && typeof doc.addEventListener === 'function') {
    doc.addEventListener('visibilitychange', handleVisibility);
  }
  if (win && typeof win.addEventListener === 'function') {
    win.addEventListener('pagehide', handlePageHide);
    win.addEventListener('pageshow', handlePageShow);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    stopLoop();
    stopAll();
    if (doc && typeof doc.removeEventListener === 'function') {
      doc.removeEventListener('visibilitychange', handleVisibility);
    }
    win?.removeEventListener?.('pagehide', handlePageHide);
    win?.removeEventListener?.('pageshow', handlePageShow);
    onDispose?.();
  }

  return {
    Cancelled,
    flags,
    frame,
    wait,
    tween,
    bg,
    stopAll,
    nextToken,
    resetClock,
    setPaused,
    step,
    startLoop,
    stopLoop,
    dispose,
    rand: () => rand(),
    get clock() { return clock; },
    get dt() { return dt; },
    get paused() { return paused; },
    get visible() { return visible; },
    get disposed() { return disposed; },
    get rafActive() { return rafId !== null; },
    get token() { return token; },
  };
}
