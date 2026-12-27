// 多 (duō) — one sheet of red paper, eight windows, and the light that joins them again.
import { 多 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { createPaperWorld, foldMap, HOME, LIGHT, midOf, PATTERN, SECTORS } from './duo_paper_world.mjs';

const T = {
  open1: '腊月二十九，雪下了一整夜。',
  open2: '村里有八户人家，窗上都还空着。',
  open3: '奶奶只剩下最后一张红纸。一张纸，只够贴一扇窗。',
  fold: '“先叠起来。”奶奶说。',
  folded: '对折三次，一张纸就有了八层。它变小了，也变厚了。',
  cut: '奶奶把剪刀递过来：“你来剪。剪错了，也是花。”',
  open: '剪好了。慢慢打开它。',
  bloom: '只剪了五刀，却开出了一整朵。因为每一刀，都剪在八层纸上。',
  only: '可是花只有一朵，窗有八扇。',
  part: '奶奶想了想，沿着折痕，把花分成了八片。一家一片。',
  small: '每家都只有一小片，看不出是一朵花。',
  dusk: '天黑了，家家点上了灯。',
  whole: '八扇窗的光落在雪地上，又拼成了那一朵。',
  more: '分出去了，反而更多。',
  oracle: '三千年前的“多”，是同一个形状，上下放了两次。',
  night: '《说文解字》把它看成两个“夕”：过了一夜，又过一夜，日子就多了。',
  meat: '也有学者看成两块肉：分肉的时候，得到两块，就是多。哪一种对，还没有定论。',
  seal: '《说文解字》还说：“重夕为多，重日为叠。”“叠”，就是刚才叠纸的叠。',
  now: '今天的“多”，还是两个“夕”，一上一下。',
  write: '先写上面的“夕”，再写下面的“夕”。写一遍，再写一遍，就是多。',
  done: '多，把同一件好事，再做一次。',
  many: '许多：一个小人儿，拉开来，就是一排手拉手。',
  howmany: '多少：雪落了多少片？没有人数得清。',
  thanks: '多谢：谢一遍不够，再谢一遍。',
  end1: '《老子》说：“既以与人，己愈多。”',
  end2: '越是给别人，自己有的就越多。',
  foldHint: '拖动红纸，把它对折', cutHint: '在纸上画一圈，就是一刀', tornHint: '这一刀会让纸散开，换个地方试试', openHint: '拖动红纸，把它打开', partHint: '点一片花，送到一户人家', playHint: '在纸上画一圈，一刀变八刀',
  doFold: '折一下', doCut: '剪一刀', doOpen: '打开', doPart: '送一片',
};
const TITLE = '一刀八花', SUB = '八扇窗，只剩一张红纸。', NOTE = '故事是虚构的，雪地上的光花是艺术想象。古文字为公版摹本。';
const SCENES = [['sOpen', '红纸'], ['sFold', '叠纸'], ['sCut', '下剪'], ['sBloom', '开花'], ['sShare', '分花'], ['sGlyph', '成字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '愈多']];

export const meta = {
  id: 'duo', glyph: '多', pinyin: 'duō', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_duo.html',
  theme: { bg: '#e9ebef', paper: '#ffffff', accent: '#c4261b', accentHi: '#ffffff', cinnabar: '#c4261b', ink: '#26304a' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'xuan', strokeNames: ['撇', '横撇', '点', '撇', '横撇', '点'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', ...SCENES.map(s => s[1])],
  css: `
body{--fg:#26304a;--halo:#f1f2f5;--veil:#f1f2f5b0;--line:#26304a66}body.night{--fg:#fbf3ea;--halo:#141a33;--veil:#141a3388;--line:#fbf3ea77}
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#c4261b}#intro .pinyin{color:var(--fg);font-style:normal;letter-spacing:.2em}#intro .mean{color:var(--fg);font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:var(--fg)}.introBottom .meta,body #note{color:var(--fg)}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:var(--fg);font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px var(--halo),0 0 5px var(--halo),0 0 16px var(--halo),0 0 34px var(--halo)}
.haqi-sub-trans{color:var(--fg);text-shadow:0 0 6px var(--halo)}
body.writing #caption{background:var(--veil);border:0;border-radius:0}
.startRow #start,#caption #action{color:var(--fg);background:var(--veil);border:1px solid var(--line);border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#c4261b22}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:var(--fg);border-radius:0}
.startRow #playMode{border-color:var(--line)}#playMode option{color:#26304a;background:#fff}
#controls button:hover,#controls button[aria-pressed=true]{border-color:var(--line)}
#progress li,#progress li.on,#progress li:hover,#brand{color:var(--fg);text-shadow:0 0 3px var(--halo),0 0 8px var(--halo)}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:var(--fg);opacity:.2}#progress li::before,#progress li.done::before{background:var(--fg);width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#c4261b;box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:var(--fg);text-shadow:0 0 10px var(--halo),0 0 3px var(--halo)}#hint span{letter-spacing:.2em}`,
};

const TAU = Math.PI * 2, KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif';
const BASE = { fold: 0, zoom: 1, rot: 0, ox: 0, oy: 0, uPaper: 1, uTown: 0, uDusk: 0, uSnow: 1, uGap: 0, uForm: 0, uFlip: 1, uDolls: 0, uFlakes: 0, uBlink: 0, uSpread: 0, shape: null, words: false };
const TOWN = { zoom: .37, uTown: 1 };
// How the camera frames the paper after each fold.
const FRAMES = [{ ox: 0, oy: 0, zoom: 1, rot: 0 }, { ox: 0, oy: .5, zoom: 1.12, rot: 0 }, { ox: .5, oy: .5, zoom: 1.3, rot: 0 }, { ox: .64, oy: .28, zoom: 1.3, rot: -TAU * 5 / 16 }];
const PULL = [[0, 1], [1, 0], [Math.SQRT1_2, -Math.SQRT1_2]];
const NOTES = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [], WHOLE = strokes.map(() => 1);
  const old = live ? { oracle: ancientForm(多.oracle), seal: ancientForm(多.seal) } : {};
  const rand = seeded(88), flakes = Array.from({ length: 150 }, () => ({ x: rand(), y: rand(), s: .4 + rand() * .9, v: .03 + rand() * .05, w: rand() * 6 }));
  let world = null;
  const lamps = () => SECTORS.map(() => ({ go: 0, lamp: 0, reach: 0 }));
  const fresh = () => ({ grab: null, wantFold: null, stroke: null, cutting: false, guide: 0, scraps: [], word: null, wordA: 0, tapped: null, sharing: false, note: null });
  const initial = () => ({ ...BASE, ...fresh(), parts: lamps(), begun: false, time: 0 });
  const unit = camera => camera.portrait ? Math.min(camera.sw * .4, camera.sh * .24) : Math.min(camera.sw * .4, camera.sh * .33);
  const view = ctx => { const w = ctx.state, { sw, sh } = ctx.camera, u = unit(ctx.camera) * w.zoom, c = Math.cos(w.rot), s = Math.sin(w.rot); return { sw, sh, u, x: sw / 2, y: sh * (ctx.portrait ? .4 : .42), c, s }; };
  const toScreen = (w, v, x, y) => { const X = (x - w.ox) * v.u, Y = (y - w.oy) * v.u; return [v.x + X * v.c - Y * v.s, v.y + X * v.s + Y * v.c]; };
  const toSheet = (w, v, p) => { const X = p.x - v.x, Y = p.y - v.y; return [(X * v.c + Y * v.s) / v.u + w.ox, (-X * v.s + Y * v.c) / v.u + w.oy]; };

  const go = (ctx, tk, ms, to, ez = smooth) => { const w = ctx.state, from = {}; for (const k in to) from[k] = w[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez); };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const chord = (ctx, notes, vol = .04) => { for (const n of notes) ctx.sound.bell(n, vol); };
  const snip = ctx => { ctx.sound.wind(.16, .16, 4200); ctx.sound.pluck(1244.5, .03, .18); };
  const rustle = ctx => ctx.sound.wind(.5, .07, 2600);
  const enter = (ctx, more = {}) => { const w = ctx.state, given = more.given; Object.assign(w, BASE, fresh(), { begun: true }, more); w.parts = lamps(); if (given !== undefined) w.parts.forEach(p => Object.assign(p, { go: 1, lamp: given, reach: given })); return w; };
  // Skipping ahead still leaves a finished flower to unfold.
  const finishCuts = () => { while (live && world.cuts < PATTERN.length) world.cut(PATTERN[world.cuts], true); };

  const hand = (ctx, ev) => {
    const w = ctx.state, p = ev.screen; if (!p && ev.type !== 'up' && ev.type !== 'cancel') return;
    if (ev.type === 'down') { w.grab = { x: p.x, y: p.y, from: w.fold }; w.tapped = { x: p.x, y: p.y }; if (w.cutting) w.stroke = [toSheet(w, view(ctx), p)]; }
    else if (ev.type === 'move' && w.grab) {
      if (w.stroke) { const q = toSheet(w, view(ctx), p), l = w.stroke[w.stroke.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > .012) { w.stroke.push(q); if (w.stroke.length % 7 === 0) snip(ctx); } }
      else w.pull = [p.x - w.grab.x, p.y - w.grab.y];
    } else if (ev.type === 'up' || ev.type === 'cancel') { if (w.stroke && ev.type === 'up') w.ready = w.stroke; w.stroke = null; w.grab = null; w.pull = null; w.released = true; }
  };
  // One fold follows the finger, and falls the rest of the way once it is past the middle.
  async function crease(ctx, tk, n, dir, mode) {
    const w = ctx.state, from = dir > 0 ? n : n + 1, to = dir > 0 ? n + 1 : n, ask = () => { mode.once = true; }; w.pull = null; w.released = false; w.arrow = { n, dir };
    if (!mode.auto) { ctx.mode('interact'); ctx.hint(dir > 0 ? T.foldHint : T.openHint); ctx.action(dir > 0 ? T.doFold : T.doOpen, ask); }
    for (;;) {
      await ctx.frame(tk); if (mode.auto || mode.once) break;
      const reach = unit(ctx.camera) * w.zoom * 1.35; let got = 0;
      if (w.pull) { const a = Math.atan2(PULL[n][1], PULL[n][0]) + w.rot; got = clamp(Math.max((w.pull[0] * Math.cos(a) + w.pull[1] * Math.sin(a)) * dir, Math.hypot(...w.pull) * .75) / reach); w.fold = lerp(from, to, got); }
      else { const d = Math.abs(w.fold - from); w.fold = lerp(w.fold, from, .16); if (d < .002) w.fold = from; }
      if (got > .5) break;
    }
    mode.once = false; w.pull = null; w.grab = null; w.arrow = null; ctx.action(null); ctx.hint(null); ctx.mode(null); rustle(ctx);
    await go(ctx, tk, (mode.auto ? 1500 : 800), { fold: to, ...FRAMES[to] }); ctx.sound.pluck(dir > 0 ? 130.81 / (1 + n * .12) : NOTES[2 + (2 - n) * 2], .08, 1);
  }
  const drop = (ctx, tk, poly, scrap) => { if (!scrap?.getContext) return; const w = ctx.state, c = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]), o = { scrap, c, t: 0, spin: (c[1] * 7 % 1 - .5) * 3 }; w.scraps.push(o); ctx.bg(ctx.tween(1500, t => { o.t = t; }, tk, t => t).then(() => { w.scraps = w.scraps.filter(q => q !== o); })); };
  async function snips(ctx, tk) {
    const w = ctx.state, auto = ctx.flags.AUTO; let ask = auto, used = 0; w.cutting = true; w.ready = null;
    const offer = hint => { if (!auto) { ctx.mode('interact'); ctx.hint(hint); ctx.action(T.doCut, () => { ask = true; }); } }; offer(T.cutHint);
    const left = PATTERN.map((_, i) => i); w.left = left;
    while (used < PATTERN.length) {
      await ctx.frame(tk);
      if (ask) {
        ask = auto; const i = left.shift() ?? 0, poly = PATTERN[i], n = poly.length; w.cutting = false; ctx.action(null);
        await ctx.tween(auto ? 1100 : 750, t => { w.stroke = poly.slice(0, Math.max(2, Math.ceil(t * n))); }, tk, t => t); w.stroke = null; snip(ctx);
        drop(ctx, tk, poly, world.cut(poly, true)); used++; ctx.sound.pluck(NOTES[used], .07, 1.4); w.cutting = true; if (used < PATTERN.length) offer(T.cutHint); await ctx.wait(auto ? 260 : 60, tk); continue;
      }
      if (!w.ready) continue;
      const poly = w.ready; w.ready = null; if (poly.length < 4) continue;
      const scrap = world.cut(poly); if (scrap === 'small') continue;
      if (!scrap) { ctx.hint(T.tornHint); ctx.sound.pluck(98, .06, .5); continue; }
      snip(ctx); drop(ctx, tk, poly, scrap); used++; ctx.sound.pluck(NOTES[used], .07, 1.4); if (left.length > PATTERN.length - used) left.pop(); ctx.hint(T.cutHint);
    }
    w.cutting = false; w.left = null; ctx.action(null); ctx.hint(null); ctx.mode(null); w.stroke = null; await ctx.wait(500, tk);
  }
  const send = (ctx, tk, i, n) => { const p = ctx.state.parts[i]; p.sent = true; ctx.sound.pluck(NOTES[n], .09, 1.8); rustle(ctx); return ctx.tween(1500, t => { p.go = t; }, tk).then(() => ctx.sound.bell(NOTES[n], .03)); };

  // ---- painting -------------------------------------------------------------
  const put = (g, w, v, k, a, b, t) => { const c = v.u * v.c / 900 * k, s = v.u * v.s / 900 * k; g.setTransform(1, 0, 0, 1, 0, 0); g.scale(t.dpr, t.dpr); g.transform(a[0] * c - a[1] * s, a[0] * s + a[1] * c, b[0] * c - b[1] * s, b[0] * s + b[1] * c, t.x, t.y); };
  function sector(w, v, i) {
    const s = SECTORS[i], [a, b] = foldMap(s, w.fold), m = midOf(s), p = w.parts[i], g = smooth(p.go), up = w.uGap * .16;
    // Lift toward the viewer reads as a small shift up the page and a little growth.
    const lift = q => { const c = Math.cos(-w.rot), t = Math.sin(-w.rot); return [q[0] + q[2] * .30 * t, q[1] - q[2] * .30 * c]; };
    const k = lerp(1 + w.uSpread, .3, g), d = up + (HOME - .92) * g, [x, y] = toScreen(w, v, m[0] * d, m[1] * d - Math.sin(Math.PI * p.go) * .25);
    return { a: lift(a), b: lift(b), k, x, y, det: (a[0] * b[1] - a[1] * b[0]) * (s.swap ? -1 : 1) * s.sx * s.sy, tilt: Math.max(Math.abs(a[2]), Math.abs(b[2])), alpha: 1 - smooth((p.go - .82) / .18) };
  }
  const soft = (g, a, x, y, sw, sh) => { g.save(); g.imageSmoothingQuality = 'high'; g.globalAlpha = a * .3; for (const [i, j] of [[-3, -1], [1, -3], [3, 1], [-1, 3], [0, 0]]) g.drawImage(world.low, x + i, y + j, sw, sh); g.restore(); };
  function paintPaper(ctx, g, dpr) {
    const w = ctx.state, v = view(ctx); if (w.uPaper < .01) return; world.fit(v.sw, v.sh, dpr); const { X, W } = world.pens;
    X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, world.sheet.width, world.sheet.height); W.setTransform(1, 0, 0, 1, 0, 0); W.clearRect(0, 0, world.low.width, world.low.height);
    const list = SECTORS.map((s, i) => ({ i, ...sector(w, v, i) })).filter(q => q.alpha > .01), stage = Math.floor(Math.min(2.999, w.fold)), layer = i => { const s = SECTORS[i]; return (s.swap ? (stage >= 2 ? 4 : 0) : 0) + (s.sx < 0 ? (stage === 1 ? 4 : stage > 1 ? 2 : 0) : 0) + (s.sy < 0 ? (stage === 0 ? 4 : 1) : 0); };
    list.sort((a, b) => layer(a.i) - layer(b.i));
    const thick = clamp(w.fold / 3) * 1.1;
    list.forEach((q, n) => {
      const off = (1 - n) * thick * .9; X.globalAlpha = q.alpha; put(X, w, v, q.k, q.a, q.b, { dpr, x: q.x, y: q.y + off }); X.drawImage(q.det < 0 ? world.back : world.front, 0, 0);
      const dark = q.tilt * .34; if (dark > .01) { X.globalAlpha = dark * q.alpha; X.drawImage(world.shade, 0, 0); }
      const far = .04 + q.tilt * .16 + w.parts[q.i].go * (1 - w.parts[q.i].go) * .5; W.globalAlpha = .9 * q.alpha; put(W, w, v, q.k, q.a, q.b, { dpr: .2, x: q.x + far * v.u * .8, y: q.y + far * v.u + thick * 3 }); W.drawImage(world.shade, 0, 0);
    });
    X.globalAlpha = W.globalAlpha = 1; soft(g, .5 * w.uPaper, 0, 0, v.sw, v.sh); g.globalAlpha = w.uPaper; g.drawImage(world.sheet, 0, 0, v.sw, v.sh); g.globalAlpha = 1;
    for (const o of w.scraps) { const [x, y] = toScreen(w, v, o.c[0], o.c[1]), t = o.t, r = o.spin * t, e = t * t; g.save(); g.globalAlpha = 1 - smooth((t - .6) / .4); g.translate(x + o.spin * v.u * .16 * t, y + v.u * .75 * e); g.rotate(w.rot + r); g.scale(v.u / 900, v.u / 900 * Math.cos(t * 5) ** 2 + .0002); g.translate(-o.c[0] * 900, -o.c[1] * 900); g.drawImage(o.scrap, 0, 0); g.restore(); }
  }
  function paintGuides(ctx, g, clock) {
    const w = ctx.state, v = view(ctx), line = (poly, close) => { g.beginPath(); poly.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](...toScreen(w, v, a, b))); if (close) g.closePath(); };
    if (w.left && w.guide > .01) { g.save(); g.setLineDash([7, 6]); g.lineWidth = 1.5; g.strokeStyle = '#6d0a08'; g.globalAlpha = .5 * w.guide; for (const i of w.left) { line(PATTERN[i].filter(([a, b]) => b >= -.005 && b <= a + .005 && a <= 1.001), i === 1 || i === 4); g.stroke(); } g.restore(); }
    if (w.stroke?.length > 1) { g.save(); g.lineJoin = g.lineCap = 'round'; line(w.stroke, false); g.lineWidth = 5; g.strokeStyle = '#ffffffb0'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#3a0505'; g.stroke();
      const n = w.stroke.length, [x, y] = toScreen(w, v, ...w.stroke[n - 1]), [px, py] = toScreen(w, v, ...w.stroke[Math.max(0, n - 3)]), a = Math.atan2(y - py, x - px), o = .16 + .2 * Math.abs(Math.sin(n * .9)), k = clamp(v.u / 190, .8, 1.7);
      // Scissors: two blades crossing at a pin, bows behind.
      g.translate(x, y); g.rotate(a); g.scale(k, k); for (const d of [-1, 1]) { g.save(); g.translate(-26, 0); g.rotate(d * o); g.fillStyle = '#3d4354'; g.beginPath(); g.moveTo(34, -d * .6); g.lineTo(-4, d * 4.4); g.lineTo(-6, -d * 2.6); g.closePath(); g.fill(); g.strokeStyle = '#23283a'; g.lineWidth = 3.4; g.beginPath(); g.ellipse(-24, -d * 10, 16, 8.4, d * .5, 0, 7); g.stroke(); g.restore(); } g.fillStyle = '#d8dce6'; g.beginPath(); g.arc(-26, 0, 2, 0, 7); g.fill(); g.restore(); }
    if (w.arrow && !ctx.flags.AUTO) { const { n, dir } = w.arrow, a = Math.atan2(PULL[n][1], PULL[n][0]) + w.rot + (dir < 0 ? Math.PI : 0), t = ctx.flags.reduceMotion ? .5 : clock / 1500 % 1, l = v.u * .5 / Math.sqrt(w.zoom), c = [v.x + Math.cos(a) * l * (t - .5) * 2, v.y + Math.sin(a) * l * (t - .5) * 2];
      g.save(); g.globalAlpha = Math.sin(Math.PI * t) * .95; g.fillStyle = '#fff'; g.shadowColor = '#5a0606'; g.shadowBlur = 10; g.beginPath(); g.arc(c[0], c[1], 11, 0, 7); g.fill(); g.translate(...c); g.rotate(a); g.shadowBlur = 0; g.strokeStyle = '#c4261b'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-3, -5); g.lineTo(3, 0); g.lineTo(-3, 5); g.stroke(); g.restore(); }
  }

  function house(g, w, p, k, clock) {
    const W = .62, D = .44, night = w.uDusk, ang = k, sun = Math.cos(ang + .9), roof = (c, y0, y1) => { g.fillStyle = c; g.beginPath(); g.moveTo(-W, y0); g.lineTo(W, y0); g.lineTo(W * (y1 ? 1 : .985), y1); g.lineTo(-W * (y1 ? 1 : .985), y1); g.closePath(); g.fill(); };
    g.fillStyle = '#4d5f8a'; g.globalAlpha *= .34; g.fillRect(-W + .1 * Math.cos(ang), -D + .12, W * 2, D * 2 + .02); g.globalAlpha /= .34;
    g.fillStyle = '#6b4a3c'; g.fillRect(-W + .05, D - .05, W * 2 - .1, .1);
    roof(sun > 0 ? '#fbfcfe' : '#d3dbe8', -D, 0); roof(sun > 0 ? '#ccd5e5' : '#f7f9fc', 0, D);
    g.strokeStyle = '#a9b6cc'; g.lineWidth = .014; for (let i = 1; i < 4; i++) for (const s of [-1, 1]) { g.globalAlpha *= .4; g.beginPath(); g.moveTo(-W + .03, s * i * D / 4); g.quadraticCurveTo(0, s * i * D / 4 + .02 * Math.sin(i * 3 + k), W - .03, s * i * D / 4); g.stroke(); g.globalAlpha /= .4; }
    g.strokeStyle = '#ffffff'; g.lineWidth = .04; g.beginPath(); g.moveTo(-W, 0); g.lineTo(W, 0); g.stroke();
    g.fillStyle = '#7d8aa6'; g.fillRect(W * .42, -D * .62, .15, .15); g.fillStyle = '#39415a'; g.fillRect(W * .42 + .035, -D * .62 + .035, .08, .08);
    // The window looks out from under the eave, toward the middle of the village.
    const on = p.lamp * (1 - w.uBlink); g.fillStyle = on > .02 ? `rgba(255,${Math.round(190 + 20 * on)},110,${.25 + .75 * on})` : '#8b96ad'; g.fillRect(-.24, D + .01, .48, .085);
    if (p.go > .85) { g.fillStyle = '#c4261b'; g.globalAlpha *= clamp((p.go - .85) * 6.6); for (const x of [-.14, 0, .14]) { g.beginPath(); g.moveTo(x - .055, D + .02); g.lineTo(x + .055, D + .02); g.lineTo(x, D + .09); g.fill(); } }
  }
  function paintTown(ctx, g, clock) {
    const w = ctx.state, v = view(ctx); if (w.uTown < .01) return; const t = ctx.flags.reduceMotion ? 0 : clock / 1000;
    g.save(); g.translate(v.x, v.y); g.scale(v.u, v.u); g.translate(-w.ox, -w.oy); g.globalAlpha = w.uTown;
    // A trodden ring joins the doors, and each petal leaves footprints behind it.
    g.strokeStyle = '#a9b8d2'; g.lineWidth = .2; g.globalAlpha = w.uTown * .32; g.beginPath(); g.arc(0, 0, HOME - .72, 0, 7); g.stroke();
    SECTORS.forEach((s, i) => { const p = w.parts[i], m = midOf(s), a = Math.atan2(m[1], m[0]); if (p.go > 0) for (let n = 0; n < 11 * p.go; n++) { const r = .35 + n * .15, side = n % 2 ? .05 : -.05; g.globalAlpha = w.uTown * .5; g.fillStyle = '#8597ba'; g.beginPath(); g.ellipse(Math.cos(a) * r - Math.sin(a) * side, Math.sin(a) * r + Math.cos(a) * side, .045, .022, a, 0, 7); g.fill(); } });
    for (const q of world.trees) { g.globalAlpha = w.uTown * .3; g.fillStyle = '#4d5f8a'; g.beginPath(); g.ellipse(q.x + .13, q.y + .17, q.s * .46, q.s * .42, 0, 0, 7); g.fill(); g.globalAlpha = w.uTown; g.save(); g.translate(q.x, q.y); g.rotate(q.r); g.drawImage(world.pines[q.k], -q.s / 2, -q.s / 2, q.s, q.s); g.restore(); }
    SECTORS.forEach((s, i) => { const m = midOf(s), a = Math.atan2(m[1], m[0]); g.save(); g.translate(m[0] * HOME, m[1] * HOME); g.rotate(a + Math.PI / 2); g.globalAlpha = w.uTown; house(g, w, w.parts[i], a, clock); g.restore(); });
    g.restore();
    if (w.uDusk > .01) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = w.uDusk; g.fillStyle = '#43539a'; g.fillRect(0, 0, v.sw, v.sh); g.restore(); }
    SECTORS.forEach((s, i) => {
      const p = w.parts[i], m = midOf(s), a = Math.atan2(m[1], m[0]), on = p.lamp * (1 - w.uBlink) * w.uTown; if (on < .01) return;
      const k = LIGHT * lerp(.34, 1, smooth(p.reach)), back = (1 - smooth(p.reach)) * (HOME - .5 - LIGHT * .34), [x, y] = toScreen(w, v, m[0] * back, m[1] * back), [q, r] = foldMap(s, 0), flick = ctx.flags.reduceMotion ? 1 : .95 + .05 * Math.sin(t * 5 + i * 2);
      g.save(); g.globalAlpha = on * .9 * flick; g.transform(q[0] * v.u * k / 900, q[1] * v.u * k / 900, r[0] * v.u * k / 900, r[1] * v.u * k / 900, x, y); g.drawImage(world.lit, 0, 0); g.restore();
      const [hx, hy] = toScreen(w, v, m[0] * (HOME - .5), m[1] * (HOME - .5)), z = v.u * .75, h = g.createRadialGradient(hx, hy, 0, hx, hy, z); h.addColorStop(0, '#ffc470'); h.addColorStop(1, '#ff9a4000'); g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = on * .8; g.fillStyle = h; g.fillRect(hx - z, hy - z, z * 2, z * 2); g.fillStyle = '#ffe9bd'; g.globalCompositeOperation = 'source-over'; g.translate(hx, hy); g.rotate(a); g.fillRect(-v.u * .02, -v.u * .22, v.u * .07, v.u * .44); g.restore();
    });
    // Chimney smoke leans with the wind.
    g.save(); SECTORS.forEach((s, i) => { const m = midOf(s), a = Math.atan2(m[1], m[0]) + Math.PI / 2, cx = m[0] * HOME + Math.cos(a) * .335 + Math.sin(a) * .2, cy = m[1] * HOME + Math.sin(a) * .335 - Math.cos(a) * .2; for (let n = 0; n < 6; n++) { const u = (t * .12 + n / 6 + i * .13) % 1, [x, y] = toScreen(w, v, cx + u * .75, cy - u * .5 - Math.sin(u * 5 + i) * .05), r = v.u * (.05 + u * .17); g.globalAlpha = w.uTown * .28 * Math.sin(Math.PI * u); g.fillStyle = w.uDusk > .5 ? '#8e9bc8' : '#ffffff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }); g.restore();
  }
  function paintSnow(ctx, g, clock) {
    const w = ctx.state, { sw, sh } = ctx.camera, t = ctx.flags.reduceMotion ? 0 : clock / 1000, dark = w.uDusk > .4; if (w.uSnow > .01) { g.save(); g.fillStyle = dark ? '#eef2ff' : '#ffffff'; for (const f of flakes) { const x = ((f.x + Math.sin(t * .3 + f.w) * .012 + t * .006) % 1) * sw, y = ((f.y + t * f.v) % 1) * sh, r = f.s * Math.min(sw, sh) / 330; if (!dark) { g.globalAlpha = w.uSnow * .28; g.fillStyle = '#6f82a8'; g.beginPath(); g.arc(x + r * 3, y + r * 4, r * 1.1, 0, 7); g.fill(); g.fillStyle = '#ffffff'; } g.globalAlpha = w.uSnow * .85; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.restore(); }
    if (w.uFlakes > .01) { // Every flake is the flower that was cut.
      const z = 150; world.flake ||= document.createElement('canvas'); const c = world.flake; if (w.flakeOf !== world.cuts) { w.flakeOf = world.cuts; c.width = c.height = z * 2; const q = c.getContext('2d'); for (const s of SECTORS) { const [a, b] = foldMap(s, 0); q.setTransform(a[0] * z / 900, a[1] * z / 900, b[0] * z / 900, b[1] * z / 900, z, z); q.drawImage(world.front, 0, 0); } q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#f4f7ff'; q.fillRect(0, 0, z * 2, z * 2); q.globalCompositeOperation = 'source-over'; }
      g.save(); flakes.slice(0, 74).forEach((f, i) => { const r = Math.min(sw, sh) * (.016 + (i % 7 === 0 ? .075 : i % 3 === 0 ? .034 : .014) * f.s), x = ((f.x + Math.sin(t * .35 + f.w) * .03) % 1) * sw, y = ((f.y + t * f.v * (.7 + r / 60)) % 1) * (sh + r * 4) - r * 2; g.save(); g.globalAlpha = w.uFlakes * (r > 40 ? .95 : .6); g.translate(x, y); g.rotate(t * .25 * (i % 2 ? 1 : -1) + f.w); g.drawImage(c, -r, -r, r * 2, r * 2); g.restore(); }); g.restore();
    }
  }
  // A strip pleated seven times and cut once.
  function paintDolls(ctx, g) {
    const w = ctx.state; if (w.uDolls < .01) return; const { sw, sh } = ctx.camera, n = 7, open = smooth(w.uDolls), full = Math.min(sw * (ctx.portrait ? .94 : .74) / n, sh * .17), pw = full * lerp(.0, 1, open), H = full * 1.75, x0 = sw / 2 - pw * n / 2 - (1 - open) * full / 2, y = sh * .37, k = full / 100;
    const body = q => { q.beginPath(); for (const [x, y, r] of [[50, 24, 17], [37, 8, 7], [63, 8, 7]]) { q.moveTo(x + r, y); q.arc(x, y, r, 0, TAU); } q.moveTo(-1, 66); q.lineTo(-1, 78); q.lineTo(30, 72); q.lineTo(16, 132); q.lineTo(34, 132); q.lineTo(34, 158); q.lineTo(27, 166); q.lineTo(46, 166); q.lineTo(47, 134); q.lineTo(53, 134); q.lineTo(54, 166); q.lineTo(73, 166); q.lineTo(66, 158); q.lineTo(66, 132); q.lineTo(84, 132); q.lineTo(70, 72); q.lineTo(101, 78); q.lineTo(101, 66); q.lineTo(64, 45); q.lineTo(36, 45); q.closePath(); q.fill(); };
    const hole = q => { q.beginPath(); for (const x of [40, 60]) { q.moveTo(x + 2, 88); q.quadraticCurveTo(x + 8, 96, x + 2, 106); q.quadraticCurveTo(x - 6, 96, x + 2, 88); } q.moveTo(50, 112); q.lineTo(56, 120); q.lineTo(50, 128); q.lineTo(44, 120); q.closePath(); q.moveTo(43, 25); q.quadraticCurveTo(50, 33, 57, 25); q.quadraticCurveTo(50, 29, 43, 25); q.fill(); };
    const each = (dx, dy, paint) => { for (let i = 0; i < n; i++) { const flip = i % 2, w0 = open < .02 ? full : pw, x = open < .02 ? sw / 2 - full / 2 : x0 + i * pw + (1 - open) * full / 2 * 1; g.save(); g.translate(x + (flip ? w0 : 0) + dx, y - H / 2 + dy); g.scale(w0 / 100 * (flip ? -1 : 1), k); paint(i); g.restore(); } };
    g.save(); g.globalAlpha = .26 * w.dollA; each(full * .06, full * .09, () => { g.fillStyle = '#33456e'; body(g); }); g.globalAlpha = w.dollA; each(0, 0, i => { g.fillStyle = i % 2 ? '#c4261b' : '#cf3022'; body(g); g.fillStyle = '#eceef1'; hole(g); if (open < .985) { g.globalAlpha = w.dollA * (1 - open) * (i % 2 ? .45 : .1); g.fillStyle = '#5a0606'; body(g); g.globalAlpha = w.dollA; } }); g.restore();
  }
  const frame = camera => { const { sw, sh, portrait } = camera; return { sw, sh, x: sw * .5, y: sh * (portrait ? .4 : .42), s: Math.min(sw * .74, sh * .58) }; };
  // Letterforms are cut from the same red paper; the lower half swings down from the upper.
  function paintForm(ctx, g, dpr) {
    const w = ctx.state; if (!w.shape || w.uForm < .01) return; const f = frame(ctx.camera), { card, cardPen: K } = world, W0 = Math.round(f.sw * dpr), H0 = Math.round(f.sh * dpr); if (card.width !== W0 || card.height !== H0) { card.width = W0; card.height = H0; }
    K.setTransform(1, 0, 0, 1, 0, 0); K.globalCompositeOperation = 'source-over'; K.clearRect(0, 0, W0, H0); K.scale(dpr, dpr); const gl = ctx.writeStage?.gl, on = w.shape === 'ink' && gl; let mid = f.y;
    if (old[w.shape]) drawAncient(K, old[w.shape], f.x, f.y, f.s, '#c4261b');
    else { let s = on ? gl.s : f.s / 100, x = on ? gl.cx : f.x, y = on ? gl.cy : f.y; if (w.shape === 'intro') { s = Math.min(f.sw * .56, f.sh * (ctx.portrait ? .32 : .46)) / 100; x = f.sw / 2; y = f.sh * (ctx.portrait ? .22 : .13) + 50 * s; } mid = y; K.save(); K.translate(x, y); K.scale(s, s); K.translate(-50, -50); drawMmahGlyph(K, paths, dense, w.shape === 'intro' ? w.intro : WHOLE, { ghostAlpha: 0, inkColor: '#c4261b', ghostColor: '#c4261b' }); K.restore(); }
    K.globalCompositeOperation = 'source-in'; for (let x = 0; x < f.sw; x += 900) for (let y = 0; y < f.sh; y += 900) if (!x && !y) K.drawImage(world.fibre, 0, 0, Math.max(f.sw, f.sh), Math.max(f.sw, f.sh)); K.globalCompositeOperation = 'source-over';
    const part = (y0, y1, sy, shade) => { if (y1 <= y0) return; g.save(); g.translate(0, mid); g.scale(1, sy); g.translate(0, -mid); g.beginPath(); g.rect(0, y0, f.sw, y1 - y0); g.clip(); g.drawImage(card, 0, 0, f.sw, f.sh); g.restore(); }, flip = Math.sin(Math.PI / 2 * w.uFlip), a = w.uForm * (on ? .3 : 1);
    if (!on) { const { W } = world.pens; world.fit(f.sw, f.sh, dpr); W.setTransform(1, 0, 0, 1, 0, 0); W.clearRect(0, 0, world.low.width, world.low.height); W.drawImage(card, 0, 0, world.low.width, world.low.height); W.globalCompositeOperation = 'source-in'; W.fillStyle = '#33456e'; W.fillRect(0, 0, world.low.width, world.low.height); W.globalCompositeOperation = 'source-over'; const d = f.s * .018; soft(g, a * .42 * clamp(w.uFlip * 2 - 1), d, d * 1.4, f.sw, f.sh); }
    g.globalAlpha = a; part(0, mid, 1); part(mid, f.sh, flip); g.globalAlpha = 1;
  }
  function paintWord(ctx, g) {
    const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .1 : Math.min(sw * .05, sh * .085), x = tall ? sw / 2 - z * .65 : sw * .93, y = tall ? sh * .69 : sh * .36, dark = w.uDusk > .4;
    g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = dark ? '#141a33' : '#f4f1ec'; g.shadowBlur = 12; [...w.word].forEach((c, i) => { g.fillStyle = c === '多' ? (dark ? '#ff9a78' : '#c4261b') : dark ? '#fbf3ea' : '#26304a'; g.fillText(c, tall ? x + i * z * 1.3 : x, tall ? y : y + i * z * 1.3); }); g.restore();
  }
  const become = async (ctx, tk, shape) => { const w = ctx.state; if (w.shape && w.uForm > .02) { rustle(ctx); await go(ctx, tk, 1000, { uFlip: 0 }); await go(ctx, tk, 300, { uForm: 0 }); } Object.assign(w, { shape, uFlip: 0 }); await go(ctx, tk, 500, { uForm: 1 }); rustle(ctx); await go(ctx, tk, 1400, { uFlip: 1 }); };

  return {
    ...meta, seed: 88,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { world ||= live ? createPaperWorld(seeded(12)) : null; return initial(); },
    reset(ctx) { world?.reset(); Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    draw(ctx, clock) {
      if (!live) return;
      const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, stage = ctx.writeStage, intro = !w.begun && !stage.entered, sharp = Math.min(dpr, 2);
      if (intro) { w.intro = [...WHOLE]; if (!ctx.flags.reduceMotion && clock < ctx.penTiming.duration) ctx.penTiming.sample(clock, w.intro); Object.assign(w, { shape: 'intro', uForm: 1, uFlip: 1, uPaper: 0, uTown: 0 }); }
      if (stage.gl) { stage.boardAlpha = 0; const at = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: at.x, cy: at.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) Object.assign(w, BASE, { shape: 'ink', uForm: 1, uPaper: 0, uSnow: .4 }); }
      document.body.classList.toggle?.('night', w.uDusk > .45);
      const v = view(ctx), z = Math.max(sw, sh) * lerp(1, 1.25, clamp(Math.log2(Math.max(w.zoom, .3)) * .5 + .5)); g.drawImage(world.ground, sw / 2 - z / 2, sh / 2 - z / 2, z, z);
      const q = g.createLinearGradient(0, 0, sw, sh); q.addColorStop(0, '#fff6e633'); q.addColorStop(.55, '#ffffff00'); q.addColorStop(1, '#6d82b155'); g.fillStyle = q; g.fillRect(0, 0, sw, sh);
      paintTown(ctx, g, clock); if (w.uDusk > .01 && w.uTown < .01) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = w.uDusk; g.fillStyle = '#43539a'; g.fillRect(0, 0, sw, sh); g.restore(); }
      paintPaper(ctx, g, sharp); paintDolls(ctx, g); paintForm(ctx, g, sharp); paintGuides(ctx, g, clock); paintSnow(ctx, g, clock); paintWord(ctx, g);
      const c = w.uDusk > .45 ? '20,26,51' : '236,238,241', b = g.createLinearGradient(0, sh * .74, 0, sh); b.addColorStop(0, `rgba(${c},0)`); b.addColorStop(1, `rgba(${c},.82)`); g.fillStyle = b; g.fillRect(0, sh * .74, sw, sh * .26); const u = g.createLinearGradient(0, 0, 0, sh * .12); u.addColorStop(0, `rgba(${c},.8)`); u.addColorStop(1, `rgba(${c},0)`); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .12);
      void v;
    },
    scenes: [
      { id: 'sOpen', label: '红纸', async enter(ctx, tk) {
        world?.reset(); const w = enter(ctx, { ...TOWN, zoom: .30, uPaper: 0 }); ctx.sound.wind(9, .035, 420); ctx.bg(go(ctx, tk, 9000, { zoom: .40 })); await ctx.wait(800, tk);
        await say(ctx, tk, '红纸', T.open1, 700); await say(ctx, tk, '红纸', T.open2, 700); w.zoom = Math.max(w.zoom, .39); ctx.bg(go(ctx, tk, 1600, { uPaper: 1 })); const told = say(ctx, tk, '红纸', T.open3, 700); ctx.bg(told); ctx.sound.pluck(196, .1, 2.4); await go(ctx, tk, 3800, { zoom: 1, uTown: 0 }); await told;
      } },
      { id: 'sFold', label: '叠纸', onPointer: hand, async enter(ctx, tk) {
        enter(ctx); const mode = { auto: ctx.flags.AUTO }; await ctx.caption('叠纸', T.fold, tk, 300); if (mode.auto) await ctx.captionDone(tk);
        for (const n of [0, 1, 2]) await crease(ctx, tk, n, 1, mode); await say(ctx, tk, '叠纸', T.folded, 500);
      }, async done(ctx) { enter(ctx, { fold: 3, ...FRAMES[3] }); } },
      { id: 'sCut', label: '下剪', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { fold: 3, ...FRAMES[3] }); await ctx.caption('下剪', T.cut, tk, 300); ctx.bg(ctx.tween(900, t => { w.guide = t; }, tk)); if (ctx.flags.AUTO) await ctx.captionDone(tk); await snips(ctx, tk);
      }, async done(ctx) { finishCuts(); enter(ctx, { fold: 3, ...FRAMES[3] }); } },
      { id: 'sBloom', label: '开花', onPointer: hand, async enter(ctx, tk) {
        finishCuts(); enter(ctx, { fold: 3, ...FRAMES[3] }); const mode = { auto: ctx.flags.AUTO }; await ctx.caption('开花', T.open, tk, 300); if (mode.auto) await ctx.captionDone(tk);
        for (const n of [2, 1, 0]) await crease(ctx, tk, n, -1, mode); chord(ctx, [261.63, 329.63, 392, 523.25]); ctx.bg(go(ctx, tk, 5000, { zoom: 1.12 })); await say(ctx, tk, '开花', T.bloom, 1200);
      }, async done(ctx) { enter(ctx, { zoom: 1.12 }); } },
      { id: 'sShare', label: '分花', onPointer: hand, async enter(ctx, tk) {
        finishCuts(); const w = enter(ctx, { zoom: 1.12 }), auto = ctx.flags.AUTO; let ask = auto, n = 0; const flying = [];
        ctx.bg(go(ctx, tk, 4200, { ...TOWN, uSpread: .5 })); await say(ctx, tk, '分花', T.only, 900); snip(ctx); ctx.bg(go(ctx, tk, 1400, { uGap: 1 })); await ctx.caption('分花', T.part, tk, 300); if (auto) await ctx.captionDone(tk);
        const offer = () => { if (!auto) { ctx.mode('interact'); ctx.hint(T.partHint); ctx.action(T.doPart, () => { ask = true; }); } }; offer(); w.tapped = null;
        while (n < 8) {
          await ctx.frame(tk); let i = -1;
          if (ask) { ask = auto; i = w.parts.findIndex(p => !p.sent); if (!auto) offer(); }
          else if (w.tapped) { const [x, y] = toSheet(w, view(ctx), w.tapped); w.tapped = null; const a = Math.atan2(y, x), at = SECTORS.map((s, k) => { const m = midOf(s), d = a - Math.atan2(m[1], m[0]); return [w.parts[k].sent ? 9 : Math.abs(Math.atan2(Math.sin(d), Math.cos(d))), k]; }).sort((p, q) => p[0] - q[0])[0]; if (at[0] < 9 && Math.hypot(x, y) < 3.4) i = at[1]; }
          if (i < 0) continue; flying.push(send(ctx, tk, i, n++)); if (auto) await ctx.wait(420, tk);
        }
        ctx.action(null); ctx.hint(null); ctx.mode(null); await Promise.all(flying); await say(ctx, tk, '分花', T.small, 800);
        const told = say(ctx, tk, '分花', T.dusk, 600); ctx.bg(told); ctx.sound.wind(6, .03, 380); await go(ctx, tk, 2600, { uDusk: 1, uPaper: 0 });
        for (const [k, i] of [0, 5, 2, 7, 4, 1, 6, 3].entries()) { const p = w.parts[i]; ctx.sound.pluck(NOTES[k], .07, 2); ctx.bg(ctx.tween(700, t => { p.lamp = t; }, tk)); await ctx.wait(330, tk); } await told; await ctx.wait(500, tk);
        const end = say(ctx, tk, '分花', T.whole, 1400); ctx.bg(end); ctx.bg(go(ctx, tk, 6500, { zoom: .43 })); await ctx.tween(3600, t => w.parts.forEach(p => { p.reach = t; }), tk); chord(ctx, [130.81, 261.63, 329.63, 392, 523.25], .045); await end; await say(ctx, tk, '分花', T.more, 1500);
      }, async done(ctx) { enter(ctx, { ...TOWN, zoom: .43, uDusk: 1, uPaper: 0, given: 1 }); } },
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        const w = enter(ctx, { ...TOWN, zoom: .43, uDusk: 1, uPaper: 0, given: 1 }); ctx.sound.wind(4, .03, 500); await go(ctx, tk, 2600, { uDusk: 0, uTown: 0, zoom: 1, uSnow: .5 });
        await become(ctx, tk, 'oracle'); ctx.sound.bell(261.63, .05); void ctx.speak(); await say(ctx, tk, '成字', T.oracle, 500); await say(ctx, tk, '成字', T.night); await say(ctx, tk, '成字', T.meat);
        await become(ctx, tk, 'seal'); ctx.sound.bell(329.63, .05); await say(ctx, tk, '成字', T.seal, 400); await become(ctx, tk, 'now'); ctx.sound.bell(440, .04); await say(ctx, tk, '成字', T.now, 300); await ctx.holdGlyph(tk); void w;
      }, async done(ctx) { enter(ctx, { shape: 'now', uForm: 1, uPaper: 0, uSnow: .5 }); } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        finishCuts(); const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, w = enter(ctx, { words: true, shape: 'ink', uForm: 1, uPaper: 0, uSnow: .5 }); w.dollA = 0; ctx.bg(ctx.tween(700, t => { stage.glyphAlpha = ink * (1 - t); }, tk)); await go(ctx, tk, 900, { uForm: 0 }); w.shape = null;
        const show = async (word, text, linger) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        w.uDolls = .011; await ctx.tween(600, t => { w.dollA = t; }, tk); await ctx.wait(400, tk); rustle(ctx); ctx.bg(ctx.tween(2600, t => { w.uDolls = lerp(.011, 1, t); }, tk).then(() => chord(ctx, [261.63, 392]))); await show('许多', T.many, 1500);
        ctx.bg(go(ctx, tk, 2400, { uDusk: 1, uSnow: .7, uFlakes: 1 })); await ctx.tween(900, t => { w.dollA = 1 - t; }, tk); w.uDolls = 0; ctx.sound.wind(7, .03, 700); await show('多少', T.howmany, 1300);
        w.parts.forEach(p => Object.assign(p, { go: 1, lamp: 1, reach: 1 })); w.zoom = .36; ctx.bg(go(ctx, tk, 7000, { zoom: .42 }, t => t)); ctx.bg(go(ctx, tk, 2200, { uTown: 1, uFlakes: 0, uSnow: 1 })); await ctx.wait(1900, tk);
        ctx.bg((async () => { for (const f of [392, 523.25]) { await go(ctx, tk, 260, { uBlink: .85 }); await go(ctx, tk, 420, { uBlink: 0 }); chord(ctx, [f, f * 1.25], .035); await ctx.wait(500, tk); } })()); await show('多谢', T.thanks, 1500);
      }, async done(ctx) { enter(ctx, { ...TOWN, zoom: .42, words: true, uDusk: 1, uPaper: 0, given: 1 }); } },
      { id: 'sFinale', label: '愈多', onPointer: hand, async enter(ctx, tk) {
        finishCuts(); const w = enter(ctx, { ...TOWN, zoom: .42, words: true, uDusk: 1, uPaper: 0, given: 1 }); ctx.bg(go(ctx, tk, 9000, { zoom: .46 })); await say(ctx, tk, '愈多', T.end1, 1200); chord(ctx, [130.81, 261.63, 392, 523.25]); await say(ctx, tk, '愈多', T.end2, 1500);
        ctx.mode('play'); if (ctx.flags.AUTO) return;
        // A new sheet, already open: draw once and see it eight times.
        ctx.bg((async () => {
          await go(ctx, tk, 3000, { uDusk: 0, uTown: 0, zoom: .84 }); world.reset(); w.parts = lamps(); await go(ctx, tk, 900, { uPaper: 1 }); ctx.hint(T.playHint); w.cutting = true;
          for (;;) { await ctx.frame(tk); if (!w.ready) continue; const poly = w.ready.map(([x, y]) => { const [m0, m1] = w.ready[0], sw = Math.abs(m1) > Math.abs(m0), X = x * Math.sign(m0 || 1), Y = y * Math.sign(m1 || 1); return sw ? [Y, X] : [X, Y]; }); w.ready = null; if (poly.length < 4) continue; const s = world.cut(poly); if (s === 'small') continue; if (!s) { ctx.hint(T.tornHint); continue; } snip(ctx); ctx.sound.pluck(NOTES[world.cuts % 8], .08, 1.8); ctx.hint(T.playHint); }
        })());
      } },
    ],
  };
}
