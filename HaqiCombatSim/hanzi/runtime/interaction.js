import { clamp, lerp, TAU } from './lifecycle.js';

// The same progress drives the object, the pointer guide and the keyboard
// alternative. No timers: taps advance a step, a drag keeps its partial result.
const storyDrags = new WeakMap();

export async function createStoryDrag(ctx, tk, scene, {
  key, label, caption, guide, step = 1, travel = 1, duration = 550, change, cue,
}) {
  const w = ctx.state;
  let finger = null, requested = w[key], busy = false;
  const progress = n => {
    const before = w[key];
    w[key] = clamp(n, before, 1);
    change?.(w[key], before);
  };
  const advance = () => {
    finger = null;
    requested = clamp(Math.max(requested, w[key]) + step);
  };
  const handle = (c, ev) => {
    if (busy || requested > w[key]) return;
    const { x, y } = ev.world;
    if (ev.type === 'down') {
      const [x0, y0, x1, y1] = guide(c, x);
      finger = { x, y, start: w[key], dx: x1 - x0, dy: y1 - y0, moved: false };
      return;
    }
    if (!finger) return;
    if (ev.type === 'cancel') { finger = null; return; }
    const { dx, dy, start } = finger;
    const u = x - finger.x, v = y - finger.y;
    if (Math.hypot(u, v) * c.camera.cv.k > 6) finger.moved = true;
    if (finger.moved) {
      const fraction = (dx * u + dy * v) / Math.max(1, dx * dx + dy * dy);
      const next = clamp(start + fraction * travel);
      if (next > w[key]) {
        if (!finger.played) { cue?.(start); finger.played = true; }
        progress(next > 0.93 ? 1 : next);
      }
    }
    if (ev.type === 'up') {
      if (!finger.moved) advance();
      finger = null;
    }
  };
  const drag = { guide, key, travel };
  storyDrags.set(ctx, drag);
  scene.onPointer = handle;
  ctx.mode('interact');
  ctx.hint(label);
  ctx.action(label, advance);
  try {
    await ctx.caption(...caption, tk, 120);
    while (w[key] < 1) {
      if (ctx.flags.AUTO) advance();
      if (requested <= w[key]) { await ctx.frame(tk); continue; }
      const from = w[key], to = requested;
      busy = true;
      cue?.(from);
      await ctx.tween(duration * ctx.flags.motionScale, t => progress(lerp(from, to, t)), tk);
      busy = false;
    }
  } finally {
    // A cancelled run may finish after replay has installed a new handler.
    if (scene.onPointer === handle) scene.onPointer = null;
    if (storyDrags.get(ctx) === drag) {
      storyDrags.delete(ctx);
      if (!tk?.dead) { ctx.action(null); ctx.hint(null); ctx.mode(null); }
    }
  }
}

export function createStoryInteraction(story) {
  let start = 0, touch = null, active = false;
  function reset(label, clock) {
    active = !!label;
    start = clock;
    touch = null;
  }
  function pointer(ctx, ev) {
    if (!active) return;
    touch = ev.type === 'cancel' ? null : { ...ev.world, at: ctx.clock };
  }
  function draw(ctx) {
    if (!active || ctx.flags.AUTO || ctx.writeStage?.active) return;
    const { camera, ctx: g, state, flags, clock } = ctx;
    const drag = storyDrags.get(ctx);
    const accent = story.theme?.accentHi || '#ffe8af';
    const t = flags.reduceMotion ? 0 : (clock - start) / 1000;
    g.save();
    camera.resetTransform(g);
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = g.fillStyle = accent;
    g.lineWidth = 2;
    if (drag) {
      const [x, y, a, b] = drag.guide(ctx);
      const p = camera.toScreen(x, y), q = camera.toScreen(a, b);
      const n = Math.hypot(q.x - p.x, q.y - p.y);
      const k = state[drag.key] / drag.travel;
      const u = state[drag.key] >= 1 ? 1 : k % 1;
      g.translate(p.x, p.y);
      g.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      g.lineDashOffset = -t * 12;
      for (const dark of [true, false]) {
        g.strokeStyle = dark ? '#170f21' : accent;
        g.lineWidth = dark ? 4 : 2;
        g.globalAlpha = dark ? 0.54 : 1;
        g.setLineDash([3, 7]);
        g.beginPath(); g.moveTo(n * u, 0); g.lineTo(n, 0); g.stroke();
        g.setLineDash([]);
        g.beginPath(); g.moveTo(n - 8, -6); g.lineTo(n, 0); g.lineTo(n - 8, 6); g.stroke();
      }
      if (!flags.reduceMotion && n * (1 - u) > 36) {
        const beat = (t / 1.55) % 1;
        g.globalAlpha = Math.sin(Math.PI * beat);
        g.beginPath(); g.arc(n * (u + beat * (1 - u)), 0, 3.2, 0, TAU); g.fill();
        g.globalAlpha = 1;
      }
      g.translate(n * u, 0);
      const breath = flags.reduceMotion ? 0 : (t / 1.55) % 1;
      g.globalAlpha = (1 - breath) * 0.9;
      g.beginPath(); g.arc(0, 0, 10 + breath * 10, 0, TAU); g.stroke();
      g.globalAlpha = 1;
      g.lineWidth = 3;
      g.strokeStyle = '#212427';
      g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.stroke(); g.fill();
    } else {
      const target = ctx.layout.stage || ctx.layout.gl;
      const fresh = touch && clock - touch.at < 480;
      const p = fresh ? camera.toScreen(touch.x, touch.y)
        : camera.toScreen(target?.cx || camera.cv.x, ctx.layout.gl?.cy || camera.cv.y);
      const u = fresh ? (clock - touch.at) / 480 : (t % 1.7) / 1.7;
      g.translate(p.x, p.y);
      g.globalAlpha = (1 - u) * (fresh ? 0.95 : 0.56);
      g.beginPath(); g.arc(0, 0, 14 + u * 15, 0, TAU); g.stroke();
      const progress = story.interactionProgress?.(ctx);
      if (progress > 0 && progress < 1) {
        g.globalAlpha = 0.94;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, 17, -TAU / 4, TAU * (progress - 0.25));
        g.stroke();
      }
    }
    g.restore();
  }
  return { draw, pointer, reset };
}
