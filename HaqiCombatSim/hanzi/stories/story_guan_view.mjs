import { createWorld, createShards, plane, EYE, CENTER, RADIUS, PITCH0, MOON } from './guan_view_world.mjs';
import { GUAN_TRAD } from './guan_view_glyph.mjs';

const T = {
  open1: '晨雾里，水上浮着一群黑石。',
  open2: '横看成岭侧成峰，远近高低各不同。',
  find: '石头里藏着一个字。换个角度，找到它。',
  found: '站对了地方，它就在眼前。',
  calm: '水还在动。按住别放，静静地看。',
  calmed: '水静了，星星也落进了水里。',
  trad: '繁体写作「觀」。右边的「見」就是看。',
  bird: '左边的「雚」是一种水鸟，在这里提示读音。',
  now: '今天写作「观」。又加见，一共六笔。',
  write: '用笔，把看见的字写下来。',
  done: '观，仔细地看。',
  side: '旁观：站在旁边，只见群峰。',
  far: '远观：退到远处，字是一幅画。',
  point: '观点：站的地方，决定看见什么。',
  end: '不识庐山真面目，只缘身在此山中。',
  free: '拖动画面，再找一次',
  drag: '拖动画面，换个角度',
  hold: '按住画面，静静地看',
  turn: '转一转', still: '静观',
};

export const meta = {
  id: 'guan_view',
  glyph: '观',
  pinyin: 'guān',
  title: '站对了地方，才看得见',
  subtitle: '一群散落的石头，只在一个角度里成为一个字。',
  tag: '汉字互动故事',
  meta: '规范笔顺描红 · 建议开启声音',
  note: '黑石拼字是艺术想象，不是字源。诗句出自苏轼《题西林壁》。',
  output: 'hanzi/hanzi_guan_view.html',
  theme: { bg: '#15161a', paper: '#efe7d6', accent: '#bb9a5e', accentHi: '#ead6a6', cinnabar: '#a63220', ink: '#1a1917' },
  scenes: [
    { id: 'sOpen', label: '初见' }, { id: 'sExplore', label: '寻找' }, { id: 'sChange', label: '静观' },
    { id: 'sGlyph', label: '成字' }, { id: 'sWrite', label: '写字' }, { id: 'sWords', label: '词意' }, { id: 'sFinale', label: '余韵' },
  ],
  writing: { scene: 'sWrite', board: 'xuan', introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), '站对了地方，才看得见', '一群散落的石头，只在一个角度里成为一个字。',
    '黑石拼字是艺术想象，不是字源。诗句出自苏轼《题西林壁》。'],
  css: `
body{--tone:#26231e;--halo:#e6dcc6}
body.night,body.writing{--tone:#efe7d6;--halo:#07090e}
#intro{background:none;text-shadow:none}
#intro canvas{display:none}
#intro .tag{color:#6b5a3c}#intro .pinyin{color:#26231e;font-style:normal;letter-spacing:.12em}
#intro .mean{color:#26231e;font-weight:400}.introBottom .sub{color:#4d473c}.introBottom .meta{color:#6d6557}
.introTop{top:max(30px,env(safe-area-inset-top))}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none;transition:opacity .9s,transform 1.1s}
#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:var(--tone);letter-spacing:.14em;font-size:clamp(18px,min(2vw,3.1vh),27px);
  text-shadow:0 0 3px var(--halo),0 0 14px var(--halo),0 0 30px var(--halo);transition:color 1.6s}
.haqi-sub-trans{color:var(--tone);opacity:.82;letter-spacing:.02em}
body.writing #caption{background:#14151ad9;border-radius:2px;border:1px solid #bb9a5e40}
.startRow #start,#caption #action{color:var(--tone);background:none;border:1px solid currentColor;border-radius:0;box-shadow:none;font-weight:400;padding:10px 30px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#8a704033}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:var(--tone);border-radius:0;transition:color 1.6s}
.startRow #playMode{border-color:#26231e66;color:#26231e}#playMode option{color:#1a1917;background:#efe7d6}
#controls button:hover,#controls button[aria-pressed=true]{color:var(--tone);border-color:currentColor}
#progress li,#progress li.on,#progress li:hover,#brand{color:var(--tone);text-shadow:0 0 8px var(--halo);transition:color 1.6s}
#progress li{opacity:.62}#progress li.on{opacity:1}
#progress::before{background:var(--tone);opacity:.22}
#progress li::before,#progress li.done::before{background:var(--tone);width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:var(--cinnabar);box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:var(--tone);text-shadow:0 0 10px var(--halo),0 0 3px var(--halo)}
#hint span{letter-spacing:.22em}
body #note{color:var(--tone);opacity:.55;text-shadow:0 0 6px var(--halo)}
body.interact #stage{cursor:grab}body.interact #stage:active{cursor:grabbing}
.actions button:not(#action){border-radius:0}`,
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const glide = t => t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const SIDE = 1.92, WIN = 0.075;

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT;
  const strokes = DATA.strokes || [], medians = DATA.medians || [];
  const live = strokes.length > 0;
  const shards = live ? createShards(strokes, medians) : [];
  const paths = live ? strokes.map(d => new Path2D(d)) : [];
  const old = live ? GUAN_TRAD.map(d => new Path2D(d)) : [];
  const local = live ? prepareMedians(medians).denseMmah : [];
  let world = null, view = null, tone = '';

  const initial = () => ({
    yaw: SIDE, pitch: 0.03, rad: 0.9, roll: 0, push: 0, vy: 0, vp: 0, finger: null, idle: 0,
    uNight: 0, uWarm: 0, uCalm: 0.1, uGather: 0, uGold: 0, uSolid: 0, uRise: 1, uBird: 0, uBirdA: 0, uMoonA: 1, uDim: 0, uVeil: 0.22,
    uGlow: [0, 0, 0, 0, 0, 0], uVis: [1, 1, 1, 1, 1, 1], taps: [],
    paper: 0, trad: 0, scatter: 0, partL: 0, partR: 0, found: false, hold: 0, holding: false, near: 0, rung: -1, word: null, wordA: 0, words: false, goal: null,
  });
  const error = w => Math.hypot(wrap(w.yaw), w.pitch - PITCH0);

  function look(ctx) {
    const w = ctx.state, { sw, sh } = ctx.camera, ar = sw / sh;
    const cp = Math.cos(w.pitch), r = RADIUS * w.rad;
    const pos = [CENTER[0] + r * Math.sin(w.yaw) * cp, Math.max(0.3, CENTER[1] + r * Math.sin(w.pitch)), r * Math.cos(w.yaw) * cp];
    const fov = Math.max(33, 2 * Math.atan(Math.tan(0.206) / ar) * 180 / Math.PI);
    return { pos, fov, ar, roll: w.roll, shift: -0.15 - (ar < 1 ? 0.05 : 0), shiftX: w.push };
  }

  // CPU projection shared by overlays and by the 2D fallback.
  function project(ctx, p) {
    const { sw, sh } = ctx.camera, v = view;
    const f = CENTER.map((c, i) => c - v.pos[i]), fl = Math.hypot(...f), z = f.map(c => c / fl);
    const xl = Math.hypot(z[2], z[0]), x = [-z[2] / xl, 0, z[0] / xl];
    const y = [x[1] * z[2] - x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1] - x[1] * z[0]];
    const d = p.map((c, i) => c - v.pos[i]), dot = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    const depth = dot(z), k = 1 / Math.tan(v.fov * Math.PI / 360);
    return { x: (0.5 + (dot(x) / depth * k / v.ar - v.shiftX) / 2) * sw, y: (0.5 - (dot(y) / depth * k - v.shift) / 2) * sh, depth };
  }
  function glyphSpace(ctx, g) {
    const [a, b, c] = [[0, 0], [1024, 0], [0, 1024]].map(([x, y]) => project(ctx, [...plane(x, y), 0]));
    g.transform((b.x - a.x) / 1024, (b.y - a.y) / 1024, (c.x - a.x) / 1024, (c.y - a.y) / 1024, a.x, a.y);
  }

  function paintFallback(ctx, g) {
    const { sw, sh } = ctx.camera, w = ctx.state, n = w.uNight, mix = (a, b) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], n)))})`;
    const sky = g.createLinearGradient(0, 0, 0, sh), hy = project(ctx, [0, view.pos[1], -400]).y;
    sky.addColorStop(0, mix([190, 180, 158], [4, 6, 12])); sky.addColorStop(clamp(hy / sh, 0.1, 0.9), mix([226, 216, 194], [16, 20, 28]));
    sky.addColorStop(1, mix([168, 161, 142], [5, 7, 12]));
    g.fillStyle = sky; g.fillRect(0, 0, sw, sh);
    const disc = n > 0.5 ? [MOON.dir[0] * 60, EYE[1] + MOON.dir[1] * 77, -60, MOON.r * 77, '#e9dcbc'] : [0.3 * 60, EYE[1] + 0.285 * 77, -60, 2.2, '#b23822'];
    const s = project(ctx, disc.slice(0, 3)), edge = project(ctx, [disc[0], disc[1] + disc[3], disc[2]]);
    if (s.depth > 0) { g.fillStyle = disc[4]; g.beginPath(); g.arc(s.x, s.y, Math.abs(s.y - edge.y), 0, 7); g.fill(); }
    const list = shards.map(shard => {
      const k = 1 - shard.depth * (1 - w.uGather) / EYE[2];
      return { shard, pts: shard.poly.map(([x, y]) => project(ctx, EYE.map((e, i) => e + ([x, y, 0][i] - e) * k))) };
    }).sort((a, b) => b.pts[0].depth - a.pts[0].depth);
    for (const { shard, pts } of list) {
      g.globalAlpha = w.uVis[shard.stroke];
      g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath();
      g.fillStyle = '#17171a'; g.fill();
      const gold = Math.max(w.uGold, w.uGlow[shard.stroke]);
      g.strokeStyle = gold > 0.05 ? '#d8ac5c' : '#17171a'; g.lineWidth = 1; g.stroke();
    }
    g.globalAlpha = 1;
  }

  function overlay(ctx, g) {
    const w = ctx.state, { sw, sh, portrait } = ctx.camera;
    if (w.trad > 0.01) {
      old.forEach((p, i) => {
        const left = i < 18, away = left ? smooth(w.scatter * 1.7 - (17 - i) / 17 * 0.7) : smooth(w.scatter * 1.6 - 0.3);
        const show = smooth(w.trad * 2.4 - i / 24 * 1.4) * (1 - away);
        if (show < 0.01) return;
        g.save(); glyphSpace(ctx, g);
        if (left && away) {
          const t = away * away;
          g.translate(-520 * t - i * 22 * t, 640 * t + Math.sin(i * 2.1) * 160 * t);
          g.rotate(Math.sin(i * 1.7) * 0.6 * t);
        }
        const hot = left ? w.partL : w.partR;
        const other = left ? w.partR : w.partL;
        g.globalAlpha = show * (1 - 0.66 * other);
        g.fillStyle = hot > 0.02 ? RT.mixCol('#1b1a19', '#8f2a1b', hot * 0.9) : '#1b1a19';
        g.fill(p); g.restore();
      });
    }
    if (w.word && w.wordA > 0.01) {
      const [word, py] = w.word, dark = w.uNight < 0.5, size = portrait ? sw * 0.115 : Math.min(sh * 0.088, sw * 0.06);
      const x = portrait ? sw * 0.14 : sw * (w.word[2] || 0.13), y = portrait ? sh * 0.17 : sh * 0.3;
      g.save(); g.globalAlpha = w.wordA; g.fillStyle = dark ? '#211f1b' : '#efe7d6';
      g.shadowColor = dark ? '#e6dcc6' : '#07090e'; g.shadowBlur = 16;
      g.textAlign = 'center'; g.textBaseline = 'top'; g.font = `${size}px "Kaiti SC","STKaiti","KaiTi","BiauKai",serif`;
      [...word].forEach((c, i) => g.fillText(c, x, y + i * size * 1.18 + (1 - w.wordA) * 10));
      g.shadowBlur = 6; g.fillStyle = '#a63220'; g.fillRect(x - size * 0.72, y + size * 0.06, 2, size * 2.2 * w.wordA);
      g.translate(x + size * 0.78, y + size * 0.08); g.rotate(Math.PI / 2);
      g.fillStyle = dark ? '#5b5344' : '#c9b88f'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = `${size * 0.24}px Georgia,"Times New Roman",serif`; g.fillText(py, 0, 0); g.restore();
    }
    if (w.holding && w.hold < 1) {
      const p = w.finger || { x: sw / 2, y: sh / 2 };
      g.save(); g.strokeStyle = dark(w) ? '#26231e' : '#ead6a6'; g.lineWidth = 1.4; g.globalAlpha = 0.85;
      g.beginPath(); g.arc(p.x, p.y, 34, -Math.PI / 2, Math.PI * (2 * w.hold - 0.5)); g.stroke(); g.restore();
    }
  }
  const dark = w => w.uNight < 0.5;

  // The writing sheet is the moon itself: the disc behind the stones comes forward.
  let moon = null;
  function drawMoonPaper(ctx, g) {
    const w = ctx.state, stage = ctx.writeStage, { camera } = ctx;
    if (stage.active || stage.boardAlpha > 0) w.paper = Math.max(w.paper, stage.boardAlpha);
    stage.boardAlpha = 0;
    // Keep the runtime's own entrance in place; only the moon travels.
    const spot = camera.toWorld(stage.gl.cx, stage.gl.cy);
    Object.assign(ctx.layout.gl, { cx: spot.x, cy: spot.y, s: stage.gl.s / camera.cv.k });
    w.uMoonA = 1 - smooth(w.paper * 1.6 - 0.3);
    if (ctx.tracer.count && (stage.entered || w.paper > 0) && !w.words) w.uVis.fill(1 - smooth(w.paper * 1.5));
    if (w.paper < 0.005) return;
    if (!moon) {
      moon = document.createElement('canvas'); moon.width = moon.height = 720;
      const m = moon.getContext('2d'), r = RT.mulberry32(41);
      const body = m.createRadialGradient(330, 310, 20, 360, 360, 356);
      body.addColorStop(0, '#f8f0da'); body.addColorStop(0.72, '#efe4c8'); body.addColorStop(0.96, '#dccca6'); body.addColorStop(1, '#cdbb92');
      m.beginPath(); m.arc(360, 360, 356, 0, 7); m.clip(); m.fillStyle = body; m.fillRect(0, 0, 720, 720);
      for (let i = 0; i < 90; i++) {
        const x = r() * 720, y = r() * 720, q = 20 + r() * 90, s = m.createRadialGradient(x, y, 0, x, y, q);
        s.addColorStop(0, `rgba(150,128,88,${0.02 + r() * 0.05})`); s.addColorStop(1, 'rgba(150,128,88,0)');
        m.fillStyle = s; m.fillRect(x - q, y - q, q * 2, q * 2);
      }
      m.strokeStyle = 'rgba(120,88,50,.2)'; m.lineWidth = 1.2; m.setLineDash([5, 8]);
      for (const a of [0, 1, 2, 3]) { m.beginPath(); m.moveTo(360 + 330 * Math.cos(a * Math.PI / 4), 360 + 330 * Math.sin(a * Math.PI / 4)); m.lineTo(360 - 330 * Math.cos(a * Math.PI / 4), 360 - 330 * Math.sin(a * Math.PI / 4)); m.stroke(); }
    }
    const d = MOON.dir, c = project(ctx, d.map((v, i) => EYE[i] + v * 900)), e = project(ctx, [EYE[0] + (d[0] + MOON.r) * 900, EYE[1] + d[1] * 900, EYE[2] - 900]);
    const p = smooth(w.paper), x = lerp(c.x, stage.gl.cx, p), y = lerp(c.y, stage.gl.cy, p), q = lerp(Math.abs(e.x - c.x), stage.gl.s * 64, p);
    g.save(); g.globalAlpha = smooth(w.paper * 2.4);
    const glow = g.createRadialGradient(x, y, q * 0.95, x, y, q * 1.5);
    glow.addColorStop(0, 'rgba(236,220,180,.3)'); glow.addColorStop(1, 'rgba(236,220,180,0)');
    g.fillStyle = glow; g.fillRect(x - q * 1.5, y - q * 1.5, q * 3, q * 3);
    g.drawImage(moon, x - q, y - q, q * 2, q * 2); g.restore();
  }

  function drawTitle(ctx, g, clock) {
    const { sw, sh, portrait } = ctx.camera, timing = ctx.penTiming, prog = new Array(6).fill(1);
    const hold = ctx.flags.reduceMotion ? 1e9 : clock;
    if (hold < timing.duration) timing.sample(hold, prog);
    const s = Math.min(sw * 0.56, sh * (portrait ? 0.32 : 0.47)) / 100;
    g.save(); g.translate(sw / 2 - 50 * s, sh * (portrait ? 0.25 : 0.15)); g.scale(s, s);
    drawMmahGlyph(g, paths, local, prog, { ghostAlpha: 0, inkColor: '#1b1a18', ghostColor: '#1b1a18' });
    g.restore();
  }

  function orbit(ctx, ev) {
    const w = ctx.state, p = ev.screen;
    if (ev.type === 'down') { w.finger = { x: p.x, y: p.y }; w.goal = null; w.vy = w.vp = 0; }
    else if (ev.type === 'move' && w.finger && p) {
      const k = 2.9 / Math.min(ctx.camera.sw, 1100);
      w.vy = -(p.x - w.finger.x) * k; w.vp = (p.y - w.finger.y) * k * 0.45;
      w.yaw += w.vy; w.pitch = clamp(w.pitch + w.vp, -0.14, 0.5);
      w.finger = { x: p.x, y: p.y }; w.idle = 0;
    } else if (ev.type === 'up' || ev.type === 'cancel') w.finger = null;
  }
  function tap(ctx, ev) {
    const w = ctx.state, { sw, sh } = ctx.camera;
    if (!ev.screen || !view) return;
    const nx = (ev.screen.x / sw * 2 - 1 + view.shiftX), ny = 1 - ev.screen.y / sh * 2 + view.shift, t = Math.tan(view.fov * Math.PI / 360);
    const f = CENTER.map((c, i) => c - view.pos[i]), fl = Math.hypot(...f), z = f.map(c => c / fl), xl = Math.hypot(z[0], z[2]);
    const x = [-z[2] / xl, 0, z[0] / xl], y = [-x[2] * z[1], x[2] * z[0] - x[0] * z[2], x[0] * z[1]];
    const d = z.map((c, i) => c + x[i] * nx * t * view.ar + y[i] * ny * t);
    if (d[1] > -0.02) return;
    const k = -view.pos[1] / d[1];
    w.taps.unshift({ x: view.pos[0] + d[0] * k, z: view.pos[2] + d[2] * k, age: 0 }); w.taps.length = Math.min(4, w.taps.length);
    ctx.sound.pluck([392, 440, 523.25, 587.33][Math.floor(Math.abs(d[0] * 40)) % 4], 0.05, 1.8);
  }

  // One camera move: every value eases together, so a shot never has two rhythms.
  const go = (ctx, tk, ms, to, ez = glide) => {
    const w = ctx.state, from = {};
    for (const k in to) from[k] = w[k];
    return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 700) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez);
  };
  const front = { yaw: 0, pitch: PITCH0, rad: 1, roll: 0, push: 0 };
  const word = async (ctx, tk, text, card) => {
    const w = ctx.state; w.word = card; w.wordA = 0;
    ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk));
    await ctx.caption('词意', text, tk, 500);
    await ctx.captionDone(tk);
    await ctx.tween(500, t => { w.wordA = 1 - t; }, tk);
  };

  return {
    ...meta,
    seed: 20261227,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } },
      viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() {
      world ||= createWorld(shards, { query: new URLSearchParams(globalThis.location?.search || '') });
      return Object.assign(initial(), { world });
    },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    update(ctx, dt) {
      const w = ctx.state, s = dt / 1000;
      for (const t of w.taps) t.age += s;
      if (w.uBirdA) { w.uBird += s * 0.1; if (w.uBird > 2) w.uBirdA = 0; }
      w.taps = w.taps.filter(t => t.age < 6);
      if (w.free && !w.finger && !w.goal) {
        w.yaw += w.vy; w.vy *= Math.exp(-s * 3.2); w.vp *= Math.exp(-s * 5); w.idle += s;
      }
      if (!w.found && (w.free || w.seeking)) {
        // Close to the viewpoint the view leans in: height first, then the turn once the hand rests.
        const pull = smooth(1 - Math.abs(wrap(w.yaw)) / 0.6);
        if (!w.goal && !ctx.flags.AUTO) {
          w.pitch = lerp(w.pitch, PITCH0, 1 - Math.exp(-s * 5 * pull));
          if (!w.finger) { w.vy *= Math.exp(-s * 6 * pull); w.yaw -= wrap(w.yaw) * (1 - Math.exp(-s * 2.2 * pull)); }
        }
        const near = smooth(1 - (error(w) - WIN) / 0.75);
        w.near = near; w.uGold = near ** 3 * 0.75;
        // Five rising notes as the stones close in; each sounds once per approach.
        const step = Math.floor(near * 5);
        if (step > w.rung && step > 0) ctx.sound.pluck([196, 220, 261.63, 329.63, 392][step - 1], 0.07, 2.4);
        w.rung = step;
      }
    },
    draw(ctx, clock) {
      const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera;
      if (!live) return;
      const intro = !document.body.classList.contains('started');
      if (intro) { w.yaw = SIDE + Math.sin(clock * 0.00012) * 0.16; w.uDim = 0.42; w.rad = 1.24; w.uVeil = 0.62; }
      const next = w.uNight > 0.5 ? 'night' : 'day';
      if (tone !== next) { tone = next; document.body.classList.toggle('night', next === 'night'); }
      view = look(ctx);
      w.uTime = ctx.flags.reduceMotion ? 12 : 12 + clock / 1000;
      if (world.live) world.render(view, w, sw, sh, dpr);
      if (world.live) g.drawImage(world.canvas, 0, 0, sw, sh); else paintFallback(ctx, g);
      if (intro) drawTitle(ctx, g, clock); else { drawMoonPaper(ctx, g); overlay(ctx, g); }
    },
    scenes: [
      { id: 'sOpen', label: '初见', async enter(ctx, tk) {
        const w = ctx.state;
        Object.assign(w, { yaw: SIDE + 0.5, pitch: -0.13, rad: 0.66 });
        ctx.sound.wind(6, 0.03, 420);
        ctx.bg(ctx.tween(2200, t => { w.uDim = 0.42 * (1 - t); w.uVeil = lerp(0.62, 0.22, t); }, tk));
        const shot = go(ctx, tk, 10500, { yaw: SIDE - 0.42, pitch: 0.03, rad: 1.2 }, RT.ease?.sine || smooth);
        await ctx.wait(1300, tk);
        await ctx.caption('初见', T.open1, tk, 700); await ctx.captionDone(tk);
        ctx.sound.pluck(196, 0.07, 3);
        await ctx.caption('初见', T.open2, tk, 900); await ctx.captionDone(tk);
        await shot;
      } },
      { id: 'sExplore', label: '寻找', onPointer: orbit, async enter(ctx, tk) {
        const w = ctx.state;
        Object.assign(w, { found: false, seeking: true, free: true, vy: 0, vp: 0, finger: null });
        await ctx.caption('寻找', T.find, tk, 300);
        const nudge = () => { if (!w.goal) w.goal = go(ctx, tk, 1500, { yaw: Math.abs(wrap(w.yaw)) < 0.6 ? 0 : wrap(w.yaw) * 0.5, pitch: lerp(w.pitch, PITCH0, 0.6) })
          .then(() => { w.goal = null; }, () => {}); };
        if (ctx.flags.AUTO) {
          await ctx.captionDone(tk);
          await go(ctx, tk, 3200, { yaw: 0.62, pitch: 0.16, rad: 1.1 }); await go(ctx, tk, 1500, { yaw: 0.86, pitch: 0.02 });
          await go(ctx, tk, 4200, { yaw: 0.03, pitch: PITCH0 + 0.01, rad: 1 });
        } else {
          ctx.mode('interact'); ctx.hint(T.drag); ctx.action(T.turn, nudge);
          while (error(w) > WIN || (w.finger && Math.abs(w.vy) > 0.03)) {
            await ctx.frame(tk);
            if (w.idle > 9 && !w.goal) { w.idle = 0; nudge(); }
          }
          ctx.action(null); ctx.hint(null); ctx.mode(null);
        }
        w.found = true; w.free = w.seeking = false; w.finger = null; w.goal = null; w.yaw = wrap(w.yaw);
        const gold = w.uGold;
        await ctx.tween(620, t => { w.uGold = lerp(gold, 1, t); w.yaw *= 1 - t; w.pitch = lerp(w.pitch, PITCH0, t); w.rad = lerp(w.rad, 1, t); }, tk);
        Object.assign(w, front);
        for (const n of [130.81, 196, 261.63, 392]) ctx.sound.bell(n, 0.045);
        ctx.bg(ctx.tween(2600, t => { w.uWarm = t * 0.55; w.uSolid = t; }, tk));
        void ctx.speak();
        await ctx.caption('寻找', T.found, tk, 900); await ctx.captionDone(tk);
      } },
      { id: 'sChange', label: '静观', onPointer(ctx, ev) {
        const w = ctx.state;
        if (ev.type === 'down') { w.holding = true; w.finger = { ...ev.screen }; tap(ctx, ev); }
        else if (ev.type === 'up' || ev.type === 'cancel') { w.holding = false; w.finger = null; }
      }, async enter(ctx, tk) {
        const w = ctx.state;
        Object.assign(w, front, { uGold: 1, hold: 0, holding: false, finger: null, found: true });
        const warm = w.uWarm;
        const settle = h => {
          const n = smooth((h - 0.12) / 0.8);
          Object.assign(w, { hold: h, uCalm: lerp(0.1, 1, smooth(h * 1.05)), uNight: n, uWarm: Math.max(warm, 0.55) + 0.45 * smooth(h * 3), uGold: lerp(1, 0.62, h) });
        };
        await ctx.caption('静观', T.calm, tk, 200);
        let press = ctx.flags.AUTO, bells = 0;
        if (!press) { ctx.mode('interact'); ctx.hint(T.hold); ctx.action(T.still, () => { press = true; ctx.action(null); }); }
        else await ctx.captionDone(tk);
        while (w.hold < 1) {
          const dt = await ctx.frame(tk);
          if (w.holding || press) settle(clamp(w.hold + (dt ?? 50) / (5200 * ctx.flags.FAST)));
          if (w.hold * 5 > bells + 1) ctx.sound.pluck([523.25, 440, 392, 329.63, 261.63][bells++ % 5], 0.05, 2.6);
        }
        w.holding = false; w.finger = null; settle(1);
        ctx.action(null); ctx.hint(null); ctx.mode(null);
        ctx.sound.bell(392, 0.05);
        await ctx.caption('静观', T.calmed, tk, 1100);
        w.uBird = 0; w.uBirdA = 1;
        await ctx.captionDone(tk);
        await go(ctx, tk, 1500, { uGold: 0.35 });
      }, async done(ctx) { Object.assign(ctx.state, { uNight: 1, uCalm: 1, uWarm: 1, hold: 1, uSolid: 1 }); } },
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        const w = ctx.state;
        Object.assign(w, front, { uNight: 1, uCalm: 1, uSolid: 1, found: true, uRise: 1, paper: 0, trad: 0, scatter: 0, partL: 0, partR: 0 });
        w.uGlow.fill(0);
        await ctx.tween(1100, t => { w.uVis.fill(1 - t); w.uGold = 0.35 * (1 - t); }, tk);
        await ctx.tween(1700, t => { w.trad = t; }, tk, RT.ease?.sine);
        await ctx.caption('成字', T.trad, tk, 300);
        await ctx.tween(700, t => { w.partR = t; }, tk); ctx.sound.pluck(329.63, 0.08, 2.2);
        await ctx.captionDone(tk);
        await ctx.caption('成字', T.bird, tk, 300);
        await ctx.tween(700, t => { w.partR = 1 - t; w.partL = t; }, tk); ctx.sound.pluck(392, 0.08, 2.2);
        await ctx.captionDone(tk);
        w.uGather = 0; w.uBirdA = 1; w.uBird = 0.16;
        ctx.sound.wind(2.4, 0.03, 700);
        await ctx.tween(2300, t => { w.scatter = t; }, tk, RT.ease?.sine);
        w.trad = 0;
        await ctx.caption('成字', T.now, tk, 500);
        for (let i = 0; i < 6; i++) {
          ctx.sound.pluck([261.63, 293.66, 329.63, 392, 440, 523.25][i], 0.09, 2);
          await ctx.tween(460, t => { w.uVis[i] = smooth(t * 2); w.uGlow[i] = Math.sin(Math.PI * Math.min(t, 0.62) / 1.24); }, tk, t => t);
          ctx.bg(ctx.tween(900, t => { w.uGlow[i] = lerp(1, 0.25, t); }, tk));
        }
        await ctx.captionDone(tk);
        for (const [group, note] of [[[0, 1], 329.63], [[2, 3, 4, 5], 392]]) {
          ctx.sound.bell(note, 0.05);
          await ctx.tween(850, t => { for (const i of group) w.uGlow[i] = lerp(0.25, 1, Math.sin(Math.PI * t)); }, tk, t => t);
        }
        await ctx.tween(500, t => { w.uGlow.fill(0.25 * (1 - t)); w.uGold = 0.4 * t; }, tk);
        await ctx.holdGlyph(tk);
      }, async done(ctx) { const w = ctx.state; w.uVis.fill(1); w.uGlow.fill(0); w.uGold = 0.4; w.trad = 0; w.uBirdA = 0; } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const w = ctx.state;
        w.uGlow.fill(0); Object.assign(w, { ...front, found: true, uBirdA: 0, words: true });
        ctx.bg(ctx.tween(2400, t => { w.uVis.fill(Math.max(w.uVis[0], t)); }, tk));
        ctx.sound.wind(4, 0.026, 460);
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, sheet = w.paper;
        ctx.bg(ctx.tween(1100, t => { stage.glyphAlpha = ink * (1 - t); w.paper = sheet * (1 - t); }, tk));
        ctx.bg(go(ctx, tk, 4200, { uNight: 0, uCalm: 0.62, uWarm: 0.8, uSolid: 0.35, uGold: 0 }));
        await go(ctx, tk, 4600, { yaw: 1.72, pitch: 0.03, rad: 1.3, push: -0.1 });
        ctx.bg(go(ctx, tk, 6500, { yaw: 1.52 }, t => t));
        await word(ctx, tk, T.side, ['旁观', 'páng guān', 0.12]);
        ctx.bg(go(ctx, tk, 4200, { uGather: 1, uSolid: 1 }));
        await go(ctx, tk, 4600, { yaw: 0.16, pitch: -0.055, rad: 2.7, push: -0.2 });
        await word(ctx, tk, T.far, ['远观', 'yuǎn guān', 0.16]);
        w.uGather = 1;
        ctx.bg(go(ctx, tk, 4000, { uGather: 0 }));
        await go(ctx, tk, 4200, { ...front, uGold: 0.9 });
        ctx.sound.bell(261.63, 0.05); ctx.sound.bell(392, 0.04);
        await word(ctx, tk, T.point, ['观点', 'guān diǎn', 0.13]);
      }, async done(ctx) { Object.assign(ctx.state, { paper: 0, uNight: 0, uWarm: 0.8, uCalm: 0.62, uSolid: 1, uGather: 0, word: null, uGold: 0.9 }); } },
      { id: 'sFinale', label: '余韵', onPointer(ctx, ev) { if (!ctx.state.free) return; if (ev.type === 'down') tap(ctx, ev); orbit(ctx, ev); }, async enter(ctx, tk) {
        const w = ctx.state;
        w.uVis.fill(1); w.uGlow.fill(0); Object.assign(w, { found: true, words: true, uGather: 0, uNight: 0, uCalm: 0.7, paper: 0, uBird: 0, uBirdA: 1 });
        ctx.sound.pluck(196, 0.08, 3.4);
        ctx.bg(go(ctx, tk, 9000, { yaw: -0.95, pitch: 0.05, rad: 1.16, uGold: 0, uWarm: 1, uSolid: 0.2 }, RT.ease?.sine || smooth));
        await ctx.wait(1500, tk);
        await ctx.caption('余韵', T.end, tk, 3200);
        await ctx.captionDone(tk);
        await ctx.wait(2200, tk);
        Object.assign(w, { free: true, found: false, vy: 0, vp: 0 });
        ctx.mode('play');
        if (!ctx.flags.AUTO) ctx.hint(T.free);
      } },
    ],
  };
}
