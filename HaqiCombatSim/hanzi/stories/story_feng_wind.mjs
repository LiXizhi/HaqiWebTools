import { createWorld, createFlow, ground, rng, SIZE } from './feng_wind_world.mjs';
import { FENG_TRAD } from './feng_wind_glyph.mjs';

const T = {
  open1: '黄昏的草原上，什么也没有。',
  open2: '可是草低下头，有谁正从这里经过。',
  blow: '你来当一阵风。划过草原，看草往哪边倒。',
  blown: '风没有形状，草记得它的方向。',
  rise: '按住别放，跟着风升上去。',
  risen: '升到高处才看见，风写下了自己的名字。',
  trad: '繁体写作「風」。外框由「凡」变来，提示读音。',
  worm: '里面是「虫」。古人说，风动虫生。',
  now: '今天写作「风」，一共四笔。',
  write: '用笔当风，把草一笔一笔吹倒。',
  done: '风，流动的空气。',
  breeze: '微风：轻轻的风，草尖刚刚点头。',
  kite: '风筝：一根线，牵住一阵风。',
  spring: '春风：吹过的地方，花都开了。',
  end1: '解落三秋叶，能开二月花。',
  end2: '过江千尺浪，入竹万竿斜。',
  free: '拖动画面，再吹一阵风',
  drag: '拖动画面，吹一阵风',
  hold: '按住画面，跟着风升起',
  gust: '起风', lift: '升高',
};

export const meta = {
  id: 'feng_wind',
  glyph: '风',
  pinyin: 'fēng',
  title: '看不见的，也会留下字',
  subtitle: '风没有形状，草替它写下名字。',
  tag: '汉字互动故事',
  meta: '规范笔顺描红 · 建议开启声音',
  note: '草原成字是艺术想象，不是字源。诗句出自李峤《风》。',
  output: 'hanzi/hanzi_feng_wind.html',
  theme: { bg: '#141220', paper: '#f6e9dc', accent: '#d98f7a', accentHi: '#f3cdb0', cinnabar: '#c9452c', ink: '#1a1720' },
  scenes: [
    { id: 'sOpen', label: '初见' }, { id: 'sExplore', label: '起风' }, { id: 'sChange', label: '升高' },
    { id: 'sGlyph', label: '成字' }, { id: 'sWrite', label: '写字' }, { id: 'sWords', label: '词意' }, { id: 'sFinale', label: '余韵' },
  ],
  writing: { scene: 'sWrite', board: 'silk', introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), '看不见的，也会留下字', '风没有形状，草替它写下名字。', '草原成字是艺术想象，不是字源。诗句出自李峤《风》。'],
  css: `
body{--tone:#f6e9dc;--halo:#120d18}
#intro{background:none;text-shadow:none}
#intro canvas{display:none}
#intro .tag{color:#e6b99c}#intro .pinyin{color:#f6e9dc;font-style:normal;letter-spacing:.12em}
#intro .mean{color:#f6e9dc;font-weight:400}.introBottom .sub{color:#dccabf}.introBottom .meta{color:#b9a6a4}
.introTop{top:max(30px,env(safe-area-inset-top))}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none;transition:opacity .9s,transform 1.1s}
#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:var(--tone);letter-spacing:.14em;font-size:clamp(18px,min(2vw,3.1vh),27px);
  text-shadow:0 0 3px var(--halo),0 0 14px var(--halo),0 0 30px var(--halo);transition:color 1.6s}
.haqi-sub-trans{color:var(--tone);opacity:.82;letter-spacing:.02em}
body.writing #caption{background:#0d1322cc;border-radius:2px;border:1px solid #d8a58a40}
.startRow #start,#caption #action{color:var(--tone);background:none;border:1px solid currentColor;border-radius:0;box-shadow:none;font-weight:400;padding:10px 30px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#d98f7a33}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:var(--tone);border-radius:0;transition:color 1.6s}
.startRow #playMode{border-color:#f6e9dc66;color:#f6e9dc}#playMode option{color:#1a1917;background:#efe7d6}
#controls button:hover,#controls button[aria-pressed=true]{color:var(--tone);border-color:currentColor}
#progress li,#progress li.on,#progress li:hover,#brand{color:var(--tone);text-shadow:0 0 8px var(--halo);transition:color 1.6s}
#progress li{opacity:.62}#progress li.on{opacity:1}
#progress::before{background:var(--tone);opacity:.22}
#progress li::before,#progress li.done::before{background:var(--tone);width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:var(--cinnabar);box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:var(--tone);text-shadow:0 0 10px var(--halo),0 0 3px var(--halo)}
#hint span{letter-spacing:.22em}
body #note{color:var(--tone);opacity:.55;text-shadow:0 0 6px var(--halo)}
body.interact #stage{cursor:crosshair}
.actions button:not(#action){border-radius:0}`,
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const glide = t => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
const FIELD = { px: 0, py: 3.7, pz: 17, tx: 0, ty: 0.4, tz: -3, air: 0 };
const AIR = { px: 0, py: 18.5, pz: 8.6, tx: 0, ty: 0, tz: 0.4, air: 1 };

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT;
  const strokes = DATA.strokes || [], medians = DATA.medians || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], old = live ? FENG_TRAD.strokes.map(d => new Path2D(d)) : [];
  const local = live ? prepareMedians(medians).denseMmah : [];
  const flow = createFlow(), pick = rng(9);
  let world = null, view = null, turf = null;

  const initial = () => ({
    px: -3, py: 0.95, pz: 19, tx: 1.5, ty: 1.9, tz: 0, air: 0, sway: 1, top: 0, words: false,
    uNight: 0, uSpring: 0, uWind: 0.55, uSheen: 0, uPetal: 0, uSeeds: 1, uKiteA: 0, uDim: 0, uVeil: 0.2,
    uPress: [0, 0, 0, 0], uOld: new Array(9).fill(0), uHot: [0, 0], play: false, kite: [2.4, 6.4, 7], hand: [-8, 0.6, 9],
    finger: null, power: 0, rung: 0, blowing: false, auto: null, hold: 0, holding: false, word: null, wordA: 0,
  });

  // Straight-down framing that lands the meadow's character exactly under the tracing guide.
  function look(ctx) {
    const w = ctx.state, { sw, sh } = ctx.camera, ar = sw / sh, gl = ctx.writeStage?.gl, p = smooth(w.top);
    const fov = ar < 1 ? 58 : 40, half = Math.tan(fov * Math.PI / 360);
    const reach = lerp(1, Math.max(1, SIZE * 0.56 / (half * ar * 20.4)), w.air);
    const at = [w.tx, w.ty, w.tz], drift = ctx.flags.reduceMotion ? 0 : w.sway * (1 - p), c = ctx.clock / 1000;
    const pos = [w.px + Math.sin(c * 0.21) * 0.28 * drift, w.py + Math.sin(c * 0.33) * 0.07 * drift, w.pz].map((v, i) => at[i] + (v - at[i]) * reach);
    let shiftX = 0, shiftY = -0.1 * w.air - (ar < 1 ? 0.1 : 0);
    if (p > 0 && gl?.s) {
      const high = SIZE * sh / 2 / half / (gl.s * 100), to = [0, high, 0.012];
      for (let i = 0; i < 3; i++) { pos[i] = lerp(pos[i], to[i], p); at[i] = lerp(at[i], 0, p); }
      shiftX = lerp(shiftX, 1 - 2 * gl.cx / sw, p); shiftY = lerp(shiftY, 2 * gl.cy / sh - 1, p);
    }
    return { pos, at, fov, ar, half, shiftX, shiftY };
  }
  function basis(v) {
    const f = v.at.map((c, i) => c - v.pos[i]), l = Math.hypot(...f), z = f.map(c => c / l), q = Math.hypot(z[0], z[2]) || 1e-6;
    const x = [-z[2] / q, 0, z[0] / q];
    return { x, y: [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]], z };
  }
  function project(ctx, p) {
    const { sw, sh } = ctx.camera, b = basis(view), d = p.map((c, i) => c - view.pos[i]), dot = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], depth = dot(b.z);
    return { x: (0.5 + (dot(b.x) / depth / view.half / view.ar - view.shiftX) / 2) * sw, y: (0.5 - (dot(b.y) / depth / view.half - view.shiftY) / 2) * sh, depth };
  }
  function land(ctx, s) {
    const { sw, sh } = ctx.camera, b = basis(view), nx = (s.x / sw * 2 - 1 + view.shiftX) * view.half * view.ar, ny = (1 - s.y / sh * 2 + view.shiftY) * view.half;
    const d = b.z.map((c, i) => c + b.x[i] * nx + b.y[i] * ny), k = Math.min(d[1] < -0.01 ? -view.pos[1] / d[1] : 1e3, 34);
    return { x: view.pos[0] + d[0] * k, z: view.pos[2] + d[2] * k };
  }

  function blow(ctx, a, b) {
    const w = ctx.state, dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
    if (l < 0.01) return;
    const n = Math.min(12, Math.ceil(l / 0.8)), k = Math.min(1.5, 0.75 + l * 0.5) / l, wide = lerp(2.1, 2.9, w.air);
    for (let i = 1; i <= n; i++) flow.push(a.x + dx * i / n, a.z + dz * i / n, dx * k, dz * k, wide);
    for (let i = 0; i < 2 && world?.pool; i++) {
      const p = world.pool[Math.floor(pick() * world.pool.length)];
      p.x = b.x + (pick() - 0.5) * 2.4; p.z = b.z + (pick() - 0.5) * 2.4; p.y = 0.4 + pick() * 0.7; p.vy = 0.9;
    }
    if (!w.blowing) return;
    w.power = clamp(w.power + Math.min(l, 2.5) / 36);
    const step = Math.floor(w.power * 6);
    if (step > w.rung) { w.rung = step; ctx.sound.pluck([220, 261.63, 293.66, 329.63, 392, 440][step - 1] || 440, 0.07, 2.4); ctx.sound.wind(1.8, 0.035, 420 + step * 70); }
  }
  function brush(ctx, ev) {
    const w = ctx.state;
    if (ev.type === 'up' || ev.type === 'cancel') { w.finger = null; return; }
    if (!ev.screen || !view) return;
    const at = land(ctx, ev.screen);
    if (ev.type === 'move' && w.finger) blow(ctx, w.finger, at);
    if (ev.type === 'down') ctx.sound.wind(1.2, 0.03, 520);
    if (ev.type === 'down' || w.finger) w.finger = at;
  }
  // A sweep across the meadow, for the button, idle help and auto play.
  const sweep = async (ctx, tk, x0, z0, x1, z1, ms, bend = 0) => {
    let last = { x: x0, z: z0 };
    ctx.sound.wind(ms / 1000, 0.035, 460);
    await ctx.tween(ms, t => { const q = { x: lerp(x0, x1, t), z: lerp(z0, z1, t) + Math.sin(t * Math.PI) * bend }; blow(ctx, last, q); last = q; }, tk, RT.ease?.sine || smooth);
  };

  function paintFallback(ctx, g) {
    const { sw, sh } = ctx.camera, w = ctx.state, col = (a, b, c) => `rgb(${a.map((v, i) => Math.round(lerp(lerp(v, b[i], w.uNight), c[i], w.uSpring)))})`;
    const hy = clamp(project(ctx, [view.pos[0] + (view.at[0] - view.pos[0]) * 900, view.pos[1], view.pos[2] - 9000]).y / sh, 0, 1);
    const flat = view.at[1] < 0.3 && view.pos[1] > 9;
    g.fillStyle = col([52, 44, 42], [8, 16, 28], [58, 80, 40]); g.fillRect(0, 0, sw, sh);
    if (!flat && hy > 0.01) {
      const s = g.createLinearGradient(0, 0, 0, hy * sh);
      s.addColorStop(0, col([48, 46, 80], [5, 8, 20], [110, 150, 176])); s.addColorStop(1, col([222, 142, 114], [32, 42, 66], [232, 208, 192]));
      g.fillStyle = s; g.fillRect(0, 0, sw, hy * sh);
    }
    if (!turf) {
      const r = rng(5), c = document.createElement('canvas').getContext('2d');
      const seek = (set, x, z) => { const gx = x / SIZE * 1024 + 512, gy = 388 - z / SIZE * 1024; for (let i = set.length - 1; i >= 0; i--) if (c.isPointInPath(set[i], gx, gy)) return i; return -1; };
      turf = [];
      while (turf.length < 6400) {
        const q = 38 * Math.sqrt(r()), th = r() * Math.PI * 2, x = q * Math.cos(th), z = q * Math.sin(th), a = seek(paths, x, z), b = seek(old, x, z);
        // Extra blades on the strokes keep the character legible at this low count.
        if (r() < (a >= 0 || b >= 0 ? 1 : 0.22 / (1 + (q / 12) ** 3))) turf.push({ x, z, h: 0.4 + r() * 0.4, r: r(), a, b });
      }
      turf.sort((m, n) => m.z - n.z);
    }
    const t = w.uTime;
    g.lineWidth = 1.3;
    for (const b of turf) {
      const down = Math.max(b.a >= 0 ? w.uPress[b.a] : 0, b.b >= 0 ? w.uOld[b.b] : 0), [ax, az] = flow.at(b.x, b.z);
      const s = 0.25 + w.uWind * (0.5 + 0.5 * Math.sin(b.x * 0.5 - t * 1.6 + b.z * 0.3)) + ax, p = project(ctx, [b.x, 0, b.z]), q = project(ctx, [b.x + b.h * s, b.h * (down > 0.5 ? 0.2 : 0.9), b.z + b.h * (0.3 + az)]);
      if (p.depth < 0.5 || q.depth < 0.5) continue;
      g.strokeStyle = down > 0.4 ? col([240, 190, 150], [176, 204, 226], [240, 240, 200]) : col([150 + b.r * 50, 110, 78], [36, 62 + b.r * 20, 84], [110, 140 + b.r * 40, 66]);
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
    }
    if (w.uKiteA > 0.01) {
      const k = project(ctx, w.kite), h = project(ctx, w.hand), s = sh / k.depth;
      g.save(); g.globalAlpha = w.uKiteA; g.strokeStyle = '#ffe6cc99'; g.beginPath(); g.moveTo(h.x, h.y); g.quadraticCurveTo((h.x + k.x) / 2, (h.y + k.y) / 2 + s, k.x, k.y); g.stroke();
      g.fillStyle = '#c9452c'; g.beginPath(); g.moveTo(k.x, k.y - s); g.lineTo(k.x + s * 0.8, k.y - s * 0.2); g.lineTo(k.x, k.y + s * 1.2); g.lineTo(k.x - s * 0.8, k.y - s * 0.2); g.fill(); g.restore();
    }
    g.fillStyle = `rgba(20,16,28,${w.uDim * 0.8})`; g.fillRect(0, 0, sw, sh);
  }

  function overlay(ctx, g) {
    const w = ctx.state, { sw, sh, portrait } = ctx.camera;
    if (w.word && w.wordA > 0.01) {
      const [word, py, at] = w.word, size = portrait ? sw * 0.115 : Math.min(sh * 0.088, sw * 0.06), x = portrait ? sw * 0.14 : sw * at, y = portrait ? sh * 0.17 : sh * 0.26;
      g.save(); g.globalAlpha = w.wordA; g.fillStyle = '#fbf0e4'; g.shadowColor = '#120d18'; g.shadowBlur = 18;
      g.textAlign = 'center'; g.textBaseline = 'top'; g.font = `${size}px "Kaiti SC","STKaiti","KaiTi","BiauKai",serif`;
      [...word].forEach((c, i) => g.fillText(c, x + (1 - w.wordA) * 14, y + i * size * 1.18));
      g.shadowBlur = 6; g.fillStyle = '#d9573a'; g.fillRect(x - size * 0.72, y + size * 0.06, 2, size * 2.2 * w.wordA);
      g.translate(x + size * 0.78, y + size * 0.08); g.rotate(Math.PI / 2);
      g.fillStyle = '#f0cdb4'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `${size * 0.24}px Georgia,"Times New Roman",serif`; g.fillText(py, 0, 0); g.restore();
    }
    if (w.holding && w.hold < 1 && w.finger) {
      g.save(); g.strokeStyle = '#f6e9dc'; g.lineWidth = 1.4; g.globalAlpha = 0.85;
      g.beginPath(); g.arc(w.finger.x, w.finger.y, 34, -Math.PI / 2, Math.PI * (2 * w.hold - 0.5)); g.stroke(); g.restore();
    }
  }

  // The meadow is the writing sheet. Each traced stroke lays its own grass down.
  function followWriting(ctx) {
    const w = ctx.state, stage = ctx.writeStage, { camera, tracer } = ctx;
    if (!stage?.gl) return;
    if (stage.active || stage.boardAlpha > 0) w.top = Math.max(w.top, stage.boardAlpha);
    stage.boardAlpha = 0;
    const spot = camera.toWorld(stage.gl.cx, stage.gl.cy);
    Object.assign(ctx.layout.gl, { cx: spot.x, cy: spot.y, s: stage.gl.s / camera.cv.k });
    if (stage.entered && !w.words) {
      w.uNight = Math.max(w.uNight, w.top); w.uSheen = Math.max(w.uSheen, w.top); w.uSeeds = 1 - 0.7 * w.top; w.uWind = lerp(0.5, 0.28, w.top);
      const fade = 1 - smooth(w.top * 1.4);
      for (let i = 0; i < 4; i++) w.uPress[i] = tracer.progress[i] > 0 ? tracer.progress[i] : Math.min(w.uPress[i], fade);
    }
  }

  function drawTitle(ctx, g, clock) {
    const { sw, sh, portrait } = ctx.camera, prog = [1, 1, 1, 1], hold = ctx.flags.reduceMotion ? 1e9 : clock;
    if (hold < ctx.penTiming.duration) ctx.penTiming.sample(hold, prog);
    const s = Math.min(sw * 0.56, sh * (portrait ? 0.32 : 0.47)) / 100;
    g.save(); g.translate(sw / 2 - 50 * s, sh * (portrait ? 0.25 : 0.15)); g.scale(s, s);
    drawMmahGlyph(g, paths, local, prog, { ghostAlpha: 0, inkColor: '#fbf0e4', ghostColor: '#fbf0e4' }); g.restore();
  }

  const go = (ctx, tk, ms, to, ez = glide) => {
    const w = ctx.state, from = {};
    for (const k in to) from[k] = w[k];
    return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 700) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez);
  };
  const say = async (ctx, tk, label, text, ms = 500) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const word = async (ctx, tk, text, card) => {
    const w = ctx.state; w.word = card; w.wordA = 0;
    ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk));
    await say(ctx, tk, '词意', text);
    await ctx.tween(500, t => { w.wordA = 1 - t; }, tk);
    w.word = null;
  };
  // The climb: camera, dusk and brushwork all hang on one number, so releasing simply pauses the flight.
  function climb(w, h) {
    const e = smooth(h), k = glide(clamp(h * 1.04));
    for (const n in FIELD) w[n] = lerp(FIELD[n], AIR[n], n === 'pz' || n === 'tz' ? e : k);
    Object.assign(w, { hold: h, uNight: smooth((h - 0.2) / 0.8) * 0.9, uSheen: smooth((h - 0.3) / 0.6), uWind: lerp(0.95, 0.45, e) });
    for (let i = 0; i < 4; i++) w.uPress[i] = clamp((h - 0.30 - [0, 0.13, 0.37, 0.5][i]) / [0.15, 0.26, 0.14, 0.14][i]);
  }

  return {
    ...meta,
    seed: 20261228,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } },
      viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() {
      world ||= live ? createWorld({ strokes, medians, old: FENG_TRAD, flow, query: new URLSearchParams(globalThis.location?.search || '') }) : null;
      return Object.assign(initial(), { world });
    },
    reset(ctx) { flow.clear(); Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    update(ctx, dt) {
      const s = Math.min(dt, 60) / 1000;
      flow.step(s); world?.drift?.(s, ctx.state.uWind);
    },
    draw(ctx, clock) {
      const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera;
      if (!live) return;
      const intro = !document.body.classList.contains('started');
      if (intro) Object.assign(w, { uDim: 0.34, uVeil: 0.55 });
      followWriting(ctx);
      view = look(ctx);
      w.uTime = ctx.flags.reduceMotion ? 12 : 12 + clock / 1000;
      if (world.live) world.render(view, w, sw, sh, dpr);
      if (world.live) g.drawImage(world.canvas, 0, 0, sw, sh); else paintFallback(ctx, g);
      if (intro) drawTitle(ctx, g, clock); else overlay(ctx, g);
    },
    scenes: [
      { id: 'sOpen', label: '初见', async enter(ctx, tk) {
        const w = ctx.state;
        ctx.sound.wind(7, 0.034, 380);
        ctx.bg(ctx.tween(2200, t => { w.uDim = 0.34 * (1 - t); w.uVeil = lerp(0.55, 0.2, t); }, tk));
        w.uWind = 0.15;
        const shot = ctx.bg(go(ctx, tk, 11500, { px: 3.4, py: 1.5, pz: 17.6, tx: 0.6, ty: 1.35 }, RT.ease?.sine || smooth));
        await ctx.wait(1300, tk);
        await say(ctx, tk, '初见', T.open1, 700);
        ctx.sound.wind(6, 0.045, 520); ctx.sound.pluck(196, 0.07, 3);
        ctx.bg(go(ctx, tk, 2600, { uWind: 1 }));
        await say(ctx, tk, '初见', T.open2, 900);
        await shot;
      } },
      { id: 'sExplore', label: '起风', onPointer: brush, async enter(ctx, tk) {
        const w = ctx.state;
        Object.assign(w, { power: 0, rung: 0, finger: null, auto: null });
        await go(ctx, tk, 3000, { ...FIELD, uWind: 0.32 });
        w.blowing = true;
        await ctx.caption('起风', T.blow, tk, 300);
        const paths = [[-9, 3, 9, -1, 1500, -2], [8, 4, -8, -3, 1500, 2], [-7, -4, 8, 5, 1500, 0]];
        let turn = 0, idle = 0;
        const gust = () => { if (!w.auto) w.auto = sweep(ctx, tk, ...paths[turn++ % 3]).then(() => { w.auto = null; }, () => {}); };
        if (ctx.flags.AUTO) {
          await ctx.captionDone(tk);
          for (const p of paths) await sweep(ctx, tk, ...p);
        } else {
          ctx.mode('interact'); ctx.hint(T.drag); ctx.action(T.gust, gust);
          while (w.power < 1 || w.auto) {
            const dt = await ctx.frame(tk);
            idle = w.finger || w.auto ? 0 : idle + (dt ?? 16);
            if (idle > 11000) { idle = 0; gust(); }
          }
          ctx.action(null); ctx.hint(null); ctx.mode(null);
        }
        w.blowing = false; w.finger = null; w.power = 1;
        for (const n of [130.81, 196, 293.66]) ctx.sound.bell(n, 0.04);
        await say(ctx, tk, '起风', T.blown, 700);
      }, async done(ctx) { flow.clear(); Object.assign(ctx.state, FIELD, { blowing: false }); } },
      { id: 'sChange', label: '升高', onPointer(ctx, ev) {
        const w = ctx.state;
        if (ev.type === 'down') { w.holding = true; w.finger = { ...ev.screen }; }
        else if (ev.type === 'move' && w.finger && ev.screen) w.finger = { ...ev.screen };
        else if (ev.type === 'up' || ev.type === 'cancel') { w.holding = false; w.finger = null; }
      }, async enter(ctx, tk) {
        const w = ctx.state;
        Object.assign(w, FIELD, { hold: 0, holding: false, finger: null });
        ctx.bg(go(ctx, tk, 900, { uWind: 0.95 }));
        await ctx.caption('升高', T.rise, tk, 200);
        let press = ctx.flags.AUTO, notes = 0, pace = 0;
        if (!press) { ctx.mode('interact'); ctx.hint(T.hold); ctx.action(T.lift, () => { press = true; ctx.action(null); }); }
        else await ctx.captionDone(tk);
        while (w.hold < 1) {
          const dt = (await ctx.frame(tk)) ?? 50;
          pace = lerp(pace, w.holding || press ? 1 : 0, 1 - Math.exp(-dt / 260));
          if (pace > 0.002) climb(w, clamp(w.hold + dt * pace / (8200 * ctx.flags.FAST)));
          if (w.hold * 7 > notes + 1) { ctx.sound.pluck([196, 220, 261.63, 293.66, 329.63, 392, 440][notes++ % 7], 0.055, 2.8); ctx.sound.wind(1.8, 0.03, 420 + notes * 60); }
        }
        w.holding = false; w.finger = null; climb(w, 1);
        ctx.action(null); ctx.hint(null); ctx.mode(null);
        for (const n of [196, 293.66, 392]) ctx.sound.bell(n, 0.045);
        void ctx.speak();
        await say(ctx, tk, '升高', T.risen, 1100);
      }, async done(ctx) { climb(ctx.state, 1); } },
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        const w = ctx.state;
        climb(w, 1); w.uOld.fill(0); w.uHot = [0, 0];
        ctx.sound.wind(3, 0.04, 520);
        ctx.bg(go(ctx, tk, 2600, { uWind: 0.9 }));
        await ctx.tween(1300, t => { w.uPress.fill(1 - t); }, tk);
        await ctx.tween(2100, t => { for (let i = 0; i < 9; i++) w.uOld[i] = clamp(t * 2.1 - i * 0.13); }, tk, t => t);
        w.uOld.fill(1); ctx.bg(go(ctx, tk, 1200, { uWind: 0.4 }));
        await ctx.caption('成字', T.trad, tk, 300);
        await ctx.tween(700, t => { w.uHot[0] = t; }, tk); ctx.sound.pluck(329.63, 0.08, 2.2);
        await ctx.captionDone(tk);
        await ctx.caption('成字', T.worm, tk, 300);
        await ctx.tween(700, t => { w.uHot = [1 - t, t]; }, tk); ctx.sound.pluck(392, 0.08, 2.2);
        await ctx.captionDone(tk);
        ctx.sound.wind(2.6, 0.045, 640);
        ctx.bg(go(ctx, tk, 1600, { uWind: 0.9 }));
        await ctx.tween(1700, t => { w.uHot = [0, 1 - t]; w.uOld.fill(1 - t); }, tk);
        w.uOld.fill(0);
        ctx.bg(go(ctx, tk, 2000, { uWind: 0.4 }));
        await ctx.caption('成字', T.now, tk, 400);
        for (let i = 0; i < 4; i++) {
          ctx.sound.pluck([261.63, 329.63, 392, 523.25][i], 0.09, 2); ctx.sound.wind(0.9, 0.03, 600);
          await ctx.tween([720, 1050, 620, 620][i], t => { w.uPress[i] = t; }, tk, RT.ease?.sine || smooth);
          await ctx.wait(140, tk);
        }
        await ctx.captionDone(tk);
        await ctx.holdGlyph(tk);
      }, async done(ctx) { const w = ctx.state; climb(w, 1); w.uOld.fill(0); w.uHot = [0, 0]; } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const w = ctx.state, stage = ctx.writeStage, ink = stage.glyphAlpha || 0, top = w.top, kept = [...w.uPress];
        Object.assign(w, { words: true, uSpring: 0, uKiteA: 0, uPetal: 0 }); w.uOld.fill(0); w.uHot = [0, 0];
        ctx.sound.wind(5, 0.03, 420);
        ctx.bg(ctx.tween(900, t => { stage.glyphAlpha = ink * (1 - t); }, tk));
        ctx.bg(ctx.tween(4200, t => { for (let i = 0; i < 4; i++) w.uPress[i] = kept[i] * (1 - t); }, tk));
        ctx.bg(ctx.tween(3800, t => { w.top = top * (1 - t); }, tk, glide));
        await go(ctx, tk, 5200, { px: 7.6, py: 0.92, pz: 15.2, tx: 8.4, ty: 1.12, tz: 6, air: 0, uNight: 0, uSheen: 0, uWind: 0.1, uSeeds: 1 });
        ctx.bg(go(ctx, tk, 5600, { px: 6.6, uWind: 0.34 }, t => t));
        await word(ctx, tk, T.breeze, ['微风', 'wēi fēng', 0.13]);
        ctx.sound.wind(5, 0.045, 620);
        w.kite = [-1, 3.2, 9];
        const fly = ctx.tween(6500, t => { w.kite = [lerp(-1, ctx.portrait ? 1.7 : 3, t), lerp(3.2, 6.6, t), lerp(9, 6.5, t)]; w.uKiteA = smooth(t * 5); }, tk, RT.ease?.sine || smooth);
        ctx.bg(fly);
        await go(ctx, tk, 4000, { px: -1.2, py: 1.5, pz: 19, tx: 1.2, ty: 4.5, tz: 4, uWind: 0.8 });
        await word(ctx, tk, T.kite, ['风筝', 'fēng zheng', 0.16]);
        ctx.bg(go(ctx, tk, 2200, { uKiteA: 0 }));
        ctx.sound.wind(6, 0.04, 480);
        for (const [i, n] of [261.63, 329.63, 392, 523.25].entries()) ctx.bg(ctx.wait(500 + i * 420, tk).then(() => ctx.sound.pluck(n, 0.06, 2.6)));
        ctx.bg(go(ctx, tk, 6200, { uSpring: 1, uPetal: 1 }, t => t));
        await go(ctx, tk, 5000, { px: 0.6, py: 1.9, pz: 15.5, tx: 0, ty: 0.75, tz: 2, uWind: 0.6 });
        await word(ctx, tk, T.spring, ['春风', 'chūn fēng', 0.13]);
      }, async done(ctx) { const w = ctx.state; Object.assign(w, { words: true, top: 0, word: null, uKiteA: 0, uSpring: 1, uPetal: 1, uNight: 0, uSheen: 0 }); w.uPress.fill(0); } },
      { id: 'sFinale', label: '余韵', onPointer(ctx, ev) { if (ctx.state.play) brush(ctx, ev); }, async enter(ctx, tk) {
        const w = ctx.state;
        Object.assign(w, { words: true, play: false, uKiteA: 0, uSpring: 1, uPetal: 1, uNight: 0 }); w.uPress.fill(0);
        ctx.sound.pluck(196, 0.08, 3.4); ctx.sound.wind(8, 0.035, 420);
        ctx.bg(go(ctx, tk, 11000, { ...AIR, py: 15, pz: 12.5, tz: 0.8, uSheen: 0.9, uWind: 0.5 }, RT.ease?.sine || smooth));
        await ctx.wait(1200, tk);
        await say(ctx, tk, '余韵', T.end1, 2400);
        for (let i = 0; i < 4; i++) ctx.bg(ctx.wait(1500 + i * 900, tk).then(() => ctx.tween(1300, t => { w.uPress[i] = t; }, tk)));
        await say(ctx, tk, '余韵', T.end2, 2800);
        await ctx.wait(2600, tk);
        w.play = true;
        ctx.mode('play');
        if (!ctx.flags.AUTO) ctx.hint(T.free);
      } },
    ],
  };
}
