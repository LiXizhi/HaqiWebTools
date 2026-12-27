// 可 (kě) — a song across a valley, and a batik cloth that says "no" from behind and "yes" from the front.
import { 可 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { createBatik } from './ke_batik_world.mjs';

const T = {
  open: '两座山，隔着一条很深的山谷。话传不过去，只有歌能传过去。',
  sing: '他对着山谷唱了一句。',
  reply: '对面的山上，有人接着唱了一句。',
  again: '一句来，一句去。谁也没见过谁。',
  ask: '有一天，对面唱：“我可以去找你玩吗？”',
  wax: '他怕风把回答吹散，就用蜡在布上写了一个大大的“可”。',
  blue: '蓝要染好几遍。一遍比一遍深。',
  quote: '荀子说：“青，取之于蓝，而青于蓝。”',
  melt: '蜡洗掉了。蜡守住的地方，一直是白的。',
  fly: '风把布送过了山谷。',
  back: '可是，她看到的是布的反面。',
  po: '《说文解字》说：“叵，不可也。从反可。”把“可”反过来写，就成了“不可以”。',
  turn: '原来，他说的是“可”。',
  oracle: '甲骨文的“可”，有一张“口”，旁边一笔弯弯的。',
  seal: '许慎说，“可”就是肯，是答应。那弯弯的一笔，像一口气正要舒展出来。',
  song: '把两个“可”叠起来，就是“哥”。《说文解字》说，古时候，“哥”就是唱歌的“歌”。',
  now: '所以，“可”也许就是从嘴里唱出来的一声答应。',
  write: '他又铺开一块白布。先写一横，再写“口”，最后一笔长长地落下来。',
  done: '这一次，正着看，他写得清清楚楚。',
  wCan: '可以：“我可以来吗？”“可以！”',
  wBut: '可是：山路很远。可是，她还是来了。',
  wCute: '可爱：两个人一起唱跑了调，也很可爱。',
  end1: '后来，山谷两边挂满了蓝布。',
  end2: '你唱一句，山就答应一声。',
  singHint: '从左边的山起，画一条歌声到对面', dyeHint: '按住布，往下拖进染缸', meltHint: '来回擦一擦，把蜡洗掉', turnHint: '左右拖动，把布翻过来', playHint: '在天上画一句歌，听山怎么回答',
  singOne: '唱一句', dyeOne: '染一遍', meltOne: '洗一洗', turnOne: '翻过来',
};
const TITLE = '隔着山，唱给你听', SUB = '一个字，正着是答应，反着是拒绝。', NOTE = '两个孩子的故事是虚构的。“叵”“哥”的说法见《说文解字》；“从嘴里唱出来的答应”是教学联想。古文字为公版摹本。';
const SCENES = [['sOpen', '隔山'], ['sSing', '对歌'], ['sDye', '染布'], ['sTurn', '反面'], ['sGlyph', '古字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '回声']];

export const meta = {
  id: 'ke', glyph: '可', pinyin: 'kě', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_ke.html',
  theme: { bg: '#0a1733', paper: '#f1ecdc', accent: '#e8bd6a', accentHi: '#f1ecdc', cinnabar: '#b8452f', ink: '#122f5c' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'xuan', strokeNames: ['横', '竖', '横折', '横', '竖钩'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', '可以', '可是', '可爱', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#e8bd6a}#intro .pinyin{color:#f1ecdc;font-style:normal;letter-spacing:.2em}#intro .mean{color:#f1ecdc;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#f1ecdc}.introBottom .meta,body #note{color:#f1ecdc}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#f1ecdc;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #0a1733,0 0 5px #0a1733,0 0 16px #0a1733,0 0 34px #0a1733}
.haqi-sub-trans{color:#f1ecdc;text-shadow:0 0 6px #0a1733}
body.writing #caption{background:#0a1733b0;border:0;border-radius:0}
.startRow #start,#caption #action{color:#f1ecdc;background:#0a1733b0;border:1px solid #f1ecdc66;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#e8bd6a22}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#f1ecdc;border-radius:0}
.startRow #playMode{border-color:#f1ecdc66}#playMode option{color:#0a1733;background:#fff}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#f1ecdc66}
#progress li,#progress li.on,#progress li:hover,#brand{color:#f1ecdc;text-shadow:0 0 3px #0a1733,0 0 8px #0a1733}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#f1ecdc;opacity:.2}#progress li::before,#progress li.done::before{background:#f1ecdc;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#e8bd6a;box-shadow:none;transform:scale(1.5)}
#hint{background:#0a1733d9;border:0;border-radius:99px;color:#f1ecdc;text-shadow:0 0 10px #0a1733,0 0 3px #0a1733}#hint span{letter-spacing:.2em}`,
};

const TAU = Math.PI * 2, KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif', WAX = '#fff', TINT = '#474747', NOTES = [523.25, 440, 392, 329.63, 293.66, 261.63, 220, 196];
const BASE = { dye: 1, melt: 1, line: 1.2, big: 0, land: 1, zoom: 1, y: 0, word: null, wordA: 0, shape: null, lit: 0, words: false, hang: 0, bridge: 0 };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const note = y => NOTES[Math.round(clamp((y + 1) / 1.1) * (NOTES.length - 1))];

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [], shapes = { now: (g, c) => drawMmahGlyph(g, paths, dense, strokes.map(() => 1), { ghostAlpha: 0, inkColor: c, ghostColor: c }) };
  if (live) { for (const k of ['oracle', 'bronze', 'seal']) { const f = ancientForm(可[k]); shapes[k] = (g, c) => drawAncient(g, f, 50, 50, 100, c); } shapes.song = (g, c) => { for (const y of [0, 48]) { g.save(); g.translate(24, y); g.scale(.52, .52); shapes.seal(g, c); g.restore(); } }; }
  let B = null, before = 0;
  const initial = () => ({ ...BASE, dye: 1, begun: false, songs: [], pen: null, hand: null, rub: 0, a: { x: -1, pose: 'stand', on: 1 }, b: { x: 1, pose: 'stand', on: 1 }, cloth: { on: 0, x: 0, y: 0, s: .5, f: 0 } });
  const view = ctx => { const { sw, sh } = ctx.camera, w = ctx.state, tall = ctx.portrait; return { sw, sh, tall, mid: tall ? .42 : .46, G: tall ? .34 : 1, y: w.y, u: Math.min(sh / 2.75, sw / (tall ? 2.5 : 4.2)) * w.zoom }; };
  const to = (v, x, y) => [v.sw / 2 + x * v.u, v.sh * v.mid + (y - v.y) * v.u], from = (v, p) => [(p.x - v.sw / 2) / v.u, (p.y - v.sh * v.mid) / v.u + v.y];
  const go = (ctx, tk, ms, aim, o = ctx.state, ez = smooth) => { const was = {}; for (const k in aim) was[k] = o[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in aim) o[k] = lerp(was[k], aim[k], t); }, tk, ez); };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const ask = (ctx, hint, label, fn) => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); if (label) ctx.action(label, fn); };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); ctx.state.hand = null; };
  const wait = async (ctx, tk) => ((await ctx.frame(tk)) ?? 50) * (ctx.flags.FAST < 1 ? 6 : 1);
  const chord = (ctx, notes, vol = .045) => { for (const n of notes) ctx.sound.bell(n, vol); };
  const hand = (ctx, ev) => { const w = ctx.state, p = ev.screen; if (ev.type === 'down' && p) w.hand = { x: p.x, y: p.y, x0: p.x, y0: p.y }; else if (ev.type === 'move' && p && w.hand) Object.assign(w.hand, { x: p.x, y: p.y }); else if (ev.type === 'up' || ev.type === 'cancel') w.hand = null; };
  const enter = (ctx, look = {}, a = {}, b = {}) => { const w = ctx.state; Object.assign(w, BASE, { begun: true, pen: null, hand: null }, look); w.a = { x: -1, pose: 'stand', on: 1, ...a }; w.b = { x: 1, pose: 'stand', on: 1, ...b }; w.cloth = { on: 0, x: 0, y: 0, s: .5, f: 0 }; return w; };
  const tune = (ctx, seed, dir) => { const E = view(ctx).G + .28; return Array.from({ length: 41 }, (_, i) => { const t = i / 40, y = -.52 + .3 * Math.sin(t * 7.3 + seed * 2.1) * Math.sin(t * Math.PI) - .16 * Math.sin(t * Math.PI) + .1 * Math.sin(t * 15 + seed); return [dir * lerp(-E, E, t), y]; }); };
  const keep = (w, pts) => { w.songs.push({ pts, t: 1 }); if (w.songs.length > 6) w.songs.shift(); };

  // ---- the story's hands -----------------------------------------------------------
  const perform = async (ctx, tk, pts, who, ms = 2300) => { const s = { pts, t: 0 }; let last = -1; ctx.state.songs.push(s); if (ctx.state.songs.length > 6) ctx.state.songs.shift(); if (who) who.pose = 'sing'; await ctx.tween(ms, t => { s.t = t; const k = Math.floor(t * 9); if (k !== last) { last = k; ctx.sound.pluck(note(pts[Math.min(40, Math.round(t * 40))]?.[1] ?? -.5), .05, .7); } }, tk, t => t); if (who) who.pose = 'stand'; };
  // The voice is the line itself: height is pitch, and it only counts once it has reached the other hill.
  const sing = async (ctx, tk, seed) => {
    const w = ctx.state; let give = ctx.flags.AUTO, key = -1; ask(ctx, T.singHint, T.singOne, () => { give = true; });
    while (!give) {
      await wait(ctx, tk); const v = view(ctx), E = v.G + .1; if (!w.hand) { if (w.pen) { w.pen = null; w.a.pose = 'stand'; } continue; } const p = from(v, w.hand); p[1] = clamp(p[1], -1.05, .25);
      if (!w.pen) { if (p[0] < -v.G + .35) { w.pen = [p]; w.a.pose = 'sing'; } continue; } const q = w.pen.at(-1); if (p[0] > q[0] + .015) { w.pen.push(p); const k = Math.floor(p[0] * 7); if (k !== key) { key = k; ctx.sound.pluck(note(p[1]), .055, .7); } }
      if (p[0] > E - .12) { keep(w, w.pen); w.pen = null; w.a.pose = 'stand'; rest(ctx); chord(ctx, [523.25], .03); return; }
    }
    w.pen = null; rest(ctx); await perform(ctx, tk, tune(ctx, seed, 1), w.a);
  };
  const dip = async (ctx, tk, to, first) => {
    const w = ctx.state, was = w.dye; let help = ctx.flags.AUTO, d = 0, splash = 0; if (first) ask(ctx, T.dyeHint, T.dyeOne, () => { help = true; }); else ask(ctx, T.dyeHint, T.dyeOne, () => { help = true; });
    while (d < 1) { const dt = await wait(ctx, tk), aim = w.hand ? clamp((w.hand.y - w.hand.y0) / (view(ctx).sh * .34)) : 0; if (help) d = Math.min(1, d + dt / 1500); else d = lerp(d, aim > .97 ? 1.03 : aim, Math.min(1, dt / 130)); w.line = lerp(1.1, -.12, clamp(d)); if (d > .15 && !splash) { splash = 1; ctx.sound.wind(1.2, .07, 300); } if (d < .05) splash = 0; }
    rest(ctx); w.dye = Math.max(was, to + .14); w.line = 1.2; ctx.sound.pluck(130.81, .07, 1.2); await go(ctx, tk, 1200, { dye: to });
  };
  const wash = async (ctx, tk) => { const w = ctx.state; let help = ctx.flags.AUTO, last = null, beat = 0; ask(ctx, T.meltHint, T.meltOne, () => { help = true; }); while (w.melt < 1) { const dt = await wait(ctx, tk); if (help) w.melt = Math.min(1, w.melt + dt / 2400); else if (w.hand) { if (last) { const m = Math.hypot(w.hand.x - last.x, w.hand.y - last.y) / view(ctx).sh; w.melt = Math.min(1, w.melt + Math.min(.05, m * .16)); beat += m; if (beat > .4) { beat = 0; ctx.sound.wind(.3, .05, 1500); } } last = { x: w.hand.x, y: w.hand.y }; } else last = null; } rest(ctx); chord(ctx, [261.63, 392, 523.25]); };
  const flip = async (ctx, tk) => { const w = ctx.state, c = w.cloth; let help = ctx.flags.AUTO; ask(ctx, T.turnHint, T.turnOne, () => { help = true; }); while (c.f < 1) { const dt = await wait(ctx, tk); if (help) c.f = Math.min(1, c.f + dt / 1700); else if (w.hand) { c.f = clamp(Math.abs(w.hand.x - w.hand.x0) / (view(ctx).u * .95)); } else c.f = c.f > .55 ? Math.min(1, c.f + dt / 500) : Math.max(0, c.f - dt / 500); } rest(ctx); chord(ctx, [261.63, 329.63, 392, 523.25]); };

  // ---- everything below is painted in wax ------------------------------------------
  const ground = (v, x) => { const q = clamp(1 - (Math.abs(x) - v.G) / .75); return .26 + q ** 4 * 1.7 + .025 * Math.sin(x * 5 + 1); };
  const trace = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
  const dots = (g, pts, size, gap) => { g.save(); g.setLineDash([.001, gap]); g.lineWidth = size; trace(g, pts); g.stroke(); g.restore(); };
  function land(g, v, t) {
    const E = v.sw / 2 / v.u + .1, u = v.u; for (const side of [-1, 1]) for (let i = 0; i < 12; i++) { const pts = []; for (let x = E; x > v.G - .02 - i * .004; x -= .035) pts.push([side * x, ground(v, x) + i * .115 + .02 * Math.sin(x * 4 + i * .8 + side)]); g.lineWidth = i ? .012 : .034; trace(g, pts); g.stroke(); if (i % 3 === 1) dots(g, pts.map(([x, y]) => [x, y + .055]), .028, .075); if (i % 3 === 2) { g.lineWidth = .009; for (let k = 2; k < pts.length - 6; k += 3) { g.beginPath(); g.moveTo(pts[k][0], pts[k][1] + .03); g.lineTo(pts[k + 1][0], pts[k + 1][1] + .085); g.lineTo(pts[k + 2][0], pts[k + 2][1] + .03); g.stroke(); } } }
    // A batik sun: rings, rays and a drum-face star.
    const X = 0, Y = -.62, R = v.tall ? .3 : .27; if (!g.quiet) { g.save(); g.translate(X, Y); g.rotate(t * .02); g.lineWidth = .014; for (const r of [1, .78]) { g.beginPath(); g.arc(0, 0, R * r, 0, TAU); g.stroke(); } g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = R * (i % 2 ? .28 : .68); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; g.beginPath(); g.arc(Math.cos(a) * R * .89, Math.sin(a) * R * .89, .009, 0, TAU); g.fill(); g.beginPath(); g.moveTo(Math.cos(a) * R * 1.07, Math.sin(a) * R * 1.07); g.lineTo(Math.cos(a) * R * 1.2, Math.sin(a) * R * 1.2); g.stroke(); } g.restore(); }
    const river = []; for (let k = 0; k < 4; k++) { river.length = 0; for (let x = -v.G * .8; x <= v.G * .8; x += .04) river.push([x, 1.0 + k * .06 + .025 * Math.sin(x * 14 + k * 1.7 + t * .8)]); g.lineWidth = .012; trace(g, river); g.stroke(); }
  }
  function song(g, s) { const n = Math.max(2, Math.ceil(s.pts.length * s.t)), pts = s.pts.slice(0, n); g.lineWidth = .03; trace(g, pts); g.stroke(); g.lineWidth = .01; for (const k of [.05, .08]) { trace(g, pts.map(([x, y]) => [x, y + k])); g.stroke(); } dots(g, pts.map(([x, y]) => [x, y - .055]), .024, .085); const [x, y] = pts.at(-1); if (s.t < 1) { g.beginPath(); g.arc(x, y, .035, 0, TAU); g.fill(); } }
  function kid(g, v, k, girl, t) {
    if (k.on < .01) return; const x = k.free ? k.x : k.x * (v.G + (v.tall ? .5 : .55)) + (k.dx || 0), y = k.y ?? ground(v, x) - .01, face = k.face || -Math.sign(k.x) || 1, sing = k.pose === 'sing', sad = k.pose === 'sad', joy = k.pose === 'joy', bob = (sing || joy ? .012 * Math.sin(t * 9) : 0); g.save(); g.translate(x, y + bob); const s = .62; g.scale(s * face, s); g.globalAlpha = k.on; g.fillStyle = '#000'; g.fill(new Path2D('M-.24 .02L-.13 -.5Q-.26 -.6 -.24 -.8Q-.2 -1.02 0 -1.02Q.22 -1.02 .23 -.8Q.25 -.6 .13 -.5L.24 .02Z'));
    g.fillStyle = WAX; g.lineWidth = .026; g.fill(new Path2D(girl ? 'M-.11 -.5H.11L.23 -.06H-.23Z' : 'M-.12 -.5H.12L.16 -.17H-.16Z')); g.strokeStyle = '#000'; g.lineWidth = .016; if (girl) g.stroke(new Path2D('M-.17 -.28L-.13 -.2L-.09 -.28L-.05 -.2L0 -.28L.05 -.2L.09 -.28L.13 -.2L.17 -.28M-.2 -.13H.2')); else g.stroke(new Path2D('M0 -.5V-.17M-.14 -.28H.14')); g.strokeStyle = WAX; g.lineWidth = .05; g.stroke(new Path2D(girl ? 'M-.06 -.05V0M.06 -.05V0' : 'M-.07 -.17V0M.07 -.17V0'));
    g.lineWidth = .045; g.stroke(new Path2D(joy ? 'M.1 -.44L.27 -.62M-.1 -.44L-.27 -.62' : sing ? 'M.1 -.44L.2 -.5L.17 -.66M-.1 -.44L-.2 -.3' : 'M.11 -.44L.18 -.26M-.11 -.44L-.18 -.26')); g.translate(sad ? .04 : 0, -.7); g.rotate(sad ? .32 : sing ? -.16 : 0); g.lineWidth = .024; g.beginPath(); g.arc(0, 0, .175, 0, TAU); g.stroke(); g.fill(new Path2D('M-.185 .02A.185 .185 0 0 1 .18 -.05Q.02 -.03 -.05 -.09Q-.1 0 -.185 .02Z')); if (girl) { g.beginPath(); g.arc(-.05, -.21, .062, 0, TAU); g.fill(); g.lineWidth = .014; g.stroke(new Path2D('M-.15 -.24L.07 -.2')); } else { g.lineWidth = .05; g.stroke(new Path2D('M-.17 -.07H.17')); }
    g.lineWidth = .018; if (sad) g.stroke(new Path2D('M.0 .03h.04M.1 .03h.04M.05 .11q.03 -.03 .06 0')); else { g.beginPath(); g.arc(.02, .02, .016, 0, TAU); g.arc(.115, .02, .016, 0, TAU); g.fill(); if (sing || joy) { g.beginPath(); g.ellipse(.08, .095, .03, sing ? .042 : .026, 0, 0, TAU); g.fill(); } else g.stroke(new Path2D('M.045 .09q.03 .025 .06 0')); } g.restore();
  }
  function banner(g, x, y, s, f, paint, t) { const sx = -Math.cos(Math.PI * f), wave = .02 * Math.sin(t * 1.6); g.save(); g.translate(x, y); g.rotate(wave); g.scale(s * (Math.abs(sx) < .03 ? .03 * (sx < 0 ? -1 : 1) : sx), s); g.fillStyle = '#000'; g.fillRect(-.56, -.66, 1.12, 1.32); g.lineWidth = .028; g.strokeRect(-.53, -.63, 1.06, 1.26); g.lineWidth = .01; g.strokeRect(-.46, -.56, .92, 1.12); dots(g, [[-.495, -.595], [.495, -.595], [.495, .595], [-.495, .595], [-.495, -.595]], .026, .07); g.translate(-.4, -.4); g.scale(.008, .008); paint(g, WAX); g.restore(); }
  function frame(g, v) { const X = v.sw / 2 / v.u - .1, top = -v.sh * v.mid / v.u + .24, low = v.sh * (1 - v.mid) / v.u - .1; g.lineWidth = .02; g.strokeRect(-X, top, X * 2, low - top); g.lineWidth = .009; g.strokeRect(-X + .13, top + .13, X * 2 - .26, low - top - .26); const n = Math.round(X * 2 / .13), m = Math.round((low - top) / .13); for (let i = 0; i < n; i++) for (const y of [top + .065, low - .065]) { g.beginPath(); g.arc(-X + (i + .5) * X * 2 / n, y, .024, 0, TAU); g.fill(); } for (let i = 1; i < m - 1; i++) for (const x of [-X + .065, X - .065]) { g.beginPath(); g.arc(x, top + (i + .5) * (low - top) / m, .024, 0, TAU); g.fill(); } }
  function flower(g, x, y, r, a) { g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = .012; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.ellipse(r * .6, 0, r * .38, r * .17, 0, 0, TAU); i % 2 ? g.fill() : g.stroke(); } g.beginPath(); g.arc(0, 0, r * .16, 0, TAU); g.fill(); g.restore(); }
  function paintWord(ctx, g) { const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .12 : Math.min(sw * .055, sh * .1), n = w.word.length; g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = '#0a1733'; g.shadowBlur = 14; [...w.word].forEach((c, i) => { g.fillStyle = c === '可' ? '#e8bd6a' : '#f1ecdc'; g.fillText(c, sw / 2 + (i - (n - 1) / 2) * z * 1.25, sh * (tall ? .74 : .69)); }); g.restore(); }
  function paint(ctx, g, t) {
    const w = ctx.state, v = view(ctx), [X, Y] = to(v, 0, 0); g.save(); g.translate(X, Y); g.scale(v.u, v.u); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = WAX;
    if (w.land > .01) { g.globalAlpha = w.land; g.quiet = w.songs.length > 0 || w.pen || w.cloth.on > 0 || w.word; land(g, v, t); g.globalAlpha = 1; if (w.hang > .01) for (const side of [-1, 1]) for (let i = 0; i < (v.tall ? 1 : 2); i++) { g.globalAlpha = w.hang; banner(g, side * (v.G + (v.tall ? .55 : .55 + i * .5)), (v.tall ? -1.05 : -.86) + i * .06, .26, 1, shapes[['now', 'seal', 'oracle', 'bronze'][(side + 1) + i]], t + i + side); g.globalAlpha = 1; } for (const s of w.songs) song(g, s); if (w.pen?.length > 1) song(g, { pts: w.pen, t: .999 }); kid(g, v, w.a, false, t); kid(g, v, w.b, true, t + 2); }
    if (w.cloth.on > .01) { g.globalAlpha = w.cloth.on; banner(g, w.cloth.x, w.cloth.y, w.cloth.s, w.cloth.f, shapes.now, t); g.globalAlpha = 1; }
    if (w.big > .01) { g.globalAlpha = w.big; frame(g, v); if (w.shape) { const s = .0125 * (v.tall ? .95 : 1) * (w.shape === 'song' ? 1.18 : 1); for (const side of [-1, 1]) if (!v.tall) { flower(g, side * 1.35, -.45, .3, 0); flower(g, side * 1.35, .5, .3, .4); } g.save(); g.globalAlpha = w.big * w.lit; g.translate(-50 * s, -50 * s - .02); g.scale(s, s); shapes[w.shape](g, WAX); g.restore(); } g.globalAlpha = 1; } g.restore();
  }

  return {
    ...meta, seed: 733,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { if (live) B ||= createBatik(); return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    draw(ctx, clock) {
      if (!live) return; const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, stage = ctx.writeStage, still = ctx.flags.reduceMotion, t = still ? 0 : clock / 1000;
      if (!w.begun && !stage.entered) Object.assign(w, { big: 1, land: 0, shape: 'now', lit: 1, melt: still ? 1 : smooth(clock / 2600 - .5), dye: 1, y: ctx.portrait ? .18 : .3, zoom: ctx.portrait ? .9 : .82 });
      if (stage.gl) { stage.boardAlpha = 0; const c = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: c.x, cy: c.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) { if (!w.begun) enter(ctx); Object.assign(w, { land: 0, big: 1, shape: null, dye: 0, melt: 1, line: 1.2, y: 0, zoom: 1 }); w.songs = []; w.cloth.on = 0; } }
      paint(ctx, B.begin(sw, sh, dpr), t); if (B.live) { B.render({ dye: w.dye, melt: w.melt, line: w.line, zoom: 1, crack: w.melt }, t); g.drawImage(B.canvas, 0, 0, sw, sh); } else B.flat(g, sw, sh, w); before = clock;
      const q = g.createLinearGradient(0, sh * .74, 0, sh); q.addColorStop(0, '#0a173300'); q.addColorStop(.36, '#0a1733d8'); q.addColorStop(1, '#0a1733f8'); g.fillStyle = q; g.fillRect(0, sh * .74, sw, sh * .26); const u = g.createLinearGradient(0, 0, 0, sh * .14); u.addColorStop(0, '#0a1733ee'); u.addColorStop(.5, '#0a1733aa'); u.addColorStop(1, '#0a173300'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .14); paintWord(ctx, g);
    },
    scenes: [
      { id: 'sOpen', label: '隔山', async enter(ctx, tk) {
        const w = enter(ctx, { dye: 0, melt: 0, zoom: 1.5, y: -.3 }); w.songs = []; ctx.sound.wind(4, .05, 420); ctx.bg(go(ctx, tk, 4600, { zoom: 1, y: 0 })); await say(ctx, tk, '隔山', T.open, 1700);
      }, async done(ctx) { enter(ctx, { dye: 0, melt: 0 }).songs = []; } },
      { id: 'sSing', label: '对歌', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { dye: 0, melt: 0 }); w.songs = []; await sing(ctx, tk, 1); await ctx.caption('对歌', T.sing, tk, 200); await ctx.captionDone(tk); const told = say(ctx, tk, '对歌', T.reply, 900); ctx.bg(told); await perform(ctx, tk, tune(ctx, 2, -1), w.b); await told;
        await sing(ctx, tk, 3); ctx.bg(ctx.caption('对歌', T.again, tk, 200)); await perform(ctx, tk, tune(ctx, 4.4, -1), w.b); await ctx.captionDone(tk); await ctx.tween(700, t => { for (const s of w.songs) s.t = 1 - t; }, tk); w.songs = []; ctx.bg(perform(ctx, tk, tune(ctx, 5.7, -1), w.b, 2800)); await say(ctx, tk, '对歌', T.ask, 1500);
      }, async done(ctx) { enter(ctx, { dye: 0, melt: 0 }).songs = []; } },
      { id: 'sDye', label: '染布', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { dye: 0, melt: 0, land: 0, big: 0, shape: 'now', lit: 0 }); w.songs = []; await go(ctx, tk, 900, { big: 1 }); ctx.bg(go(ctx, tk, 2200, { lit: 1 })); await say(ctx, tk, '染布', T.wax, 900);
        await dip(ctx, tk, .36, true); await say(ctx, tk, '染布', T.blue, 300); await dip(ctx, tk, .68); ctx.bg(ctx.caption('染布', T.quote, tk, 300)); await dip(ctx, tk, 1); await ctx.captionDone(tk); await wash(ctx, tk); await say(ctx, tk, '染布', T.melt, 1500);
      }, async done(ctx) { enter(ctx).songs = []; } },
      { id: 'sTurn', label: '反面', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, {}, { pose: 'joy' }), c = w.cloth, E = view(ctx).G + .5; w.songs = []; Object.assign(c, { on: 1, x: -E, y: -.3, s: .16, f: 0 }); ctx.sound.wind(3, .06, 520); ctx.bg(ctx.caption('反面', T.fly, tk, 300)); await ctx.tween(3000, t => { c.x = lerp(-E, 0, t); c.y = lerp(-.3, -.28, t) - .35 * Math.sin(t * Math.PI); c.s = lerp(.16, .78, t * t); }, tk, smooth); await ctx.captionDone(tk); w.a.pose = 'stand'; await say(ctx, tk, '反面', T.back, 500); w.b.pose = 'sad'; ctx.sound.pluck(146.83, .07, 1.6); await say(ctx, tk, '反面', T.po, 700); await flip(ctx, tk); w.b.pose = 'joy'; w.a.pose = 'joy'; await say(ctx, tk, '反面', T.turn, 1500);
      }, async done(ctx) { enter(ctx).songs = []; } },
      { id: 'sGlyph', label: '古字', async enter(ctx, tk) {
        const w = enter(ctx, { land: 0, big: 1, shape: 'oracle', lit: 0 }); w.songs = []; for (const [shape, text] of [['oracle', T.oracle], ['seal', T.seal], ['song', T.song], ['now', T.now]]) { if (w.lit > .01) await go(ctx, tk, 600, { lit: 0 }); w.shape = shape; w.melt = 0; w.lit = 1; await go(ctx, tk, 1500, { melt: 1 }); ctx.sound.pluck(shape === 'now' ? 196 : 130.81, .09, 1.4); await say(ctx, tk, '古字', text, 1500); } await go(ctx, tk, 800, { lit: 0, dye: 0 });
      }, async done(ctx) { enter(ctx, { land: 0, big: 1, dye: 0 }).songs = []; } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0; const w = enter(ctx, { words: true, land: 0, big: 1, dye: 0 }); w.songs = []; await ctx.tween(900, t => { stage.glyphAlpha = ink * (1 - t); w.dye = t; w.big = 1 - t; w.land = t; }, tk);
        const show = async (word, text, linger) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; }, v = () => view(ctx);
        w.b.pose = 'sing'; ctx.bg((async () => { await ctx.wait(1500, tk); w.b.pose = 'stand'; w.a.pose = 'joy'; chord(ctx, [392, 523.25]); })()); await show('可以', T.wCan, 1500); w.a.pose = 'stand';
        const pts = tune(ctx, 1.2, -1).map(([x, y]) => [x, .2 + y * .12]); w.songs = [{ pts, t: 1 }]; Object.assign(w.b, { free: true, face: -1 }); const walked = ctx.tween(5200, t => { const p = pts[Math.min(40, Math.floor(t * 40))], E = v().G + .55; w.b.x = lerp(E, -E + .12, t); w.a.dx = -.24 * smooth(t * 3 - 2); w.b.y = Math.min(ground(v(), w.b.x) - .01, Math.abs(w.b.x) < v().G + .2 ? p[1] - .01 : 9) + .012 * Math.sin(t * 60); }, tk, t => t); ctx.bg(walked); await show('可是', T.wBut, 1500); await walked; w.b.y = undefined; w.songs = [];
        Object.assign(w.b, { face: -1, pose: 'sing' }); w.a.pose = 'sing'; ctx.bg(perform(ctx, tk, tune(ctx, 7, 1), null, 2600)); for (const n of [392, 415.3, 370]) ctx.sound.pluck(n, .04, .3); await show('可爱', T.wCute, 1800);
      }, async done(ctx) { enter(ctx, { words: true }).songs = []; } },
      { id: 'sFinale', label: '回声', onPointer: hand, async enter(ctx, tk) {
        const E = () => view(ctx).G + .55, w = enter(ctx, { words: true }, { pose: 'joy' }, { free: true, face: -1, pose: 'joy' }); w.b.x = -E() + .12; w.a.dx = -.24; w.songs = []; ctx.writeStage.glyphAlpha = 0; ctx.bg(go(ctx, tk, 2400, { hang: 1 })); chord(ctx, [130.81, 196, 261.63, 329.63]); await say(ctx, tk, '回声', T.end1, 1600); ctx.bg(perform(ctx, tk, tune(ctx, 1, 1).map(([x, y]) => [x * .72, y + .1]), null)); await say(ctx, tk, '回声', T.end2, 1500); w.a.pose = w.b.pose = 'stand';
        ctx.mode('play'); if (ctx.flags.AUTO) return; ctx.hint(T.playHint);
        ctx.bg((async () => { let key = 0; for (;;) { await wait(ctx, tk); w.b.x = -E() + .12; if (w.hand) { const p = from(view(ctx), w.hand); p[1] = clamp(p[1], -1.1, .6); w.pen ||= [p]; const q = w.pen.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > .02) { w.pen.push(p); w.a.pose = w.b.pose = 'sing'; if (++key % 5 === 0) ctx.sound.pluck(note(p[1]), .05, .7); } } else if (w.pen) { const pen = w.pen; w.pen = null; w.a.pose = w.b.pose = 'stand'; if (pen.length > 5) { keep(w, pen); await ctx.wait(350, tk); await perform(ctx, tk, pen.map(([x, y]) => [-x, y + .12]), null, 1500); } } } })());
      } },
    ],
  };
}
