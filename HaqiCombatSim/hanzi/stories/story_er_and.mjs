// 而 (ér) — a beard that became "and yet": a child hides in it, combs it, and one day grows one.
import { 而 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { createBeard } from './er_beard_world.mjs';

const T = {
  open: '爷爷像一座山，而他的胡子，像山上的瀑布。',
  hide: '孩子最爱躲进胡子里。胡子很密，而孩子很小。',
  found1: '找到了！他咯咯地笑，又钻了回去。',
  found2: '又找到了！爷爷明明知道，而爷爷不说。',
  found3: '天黑了，而他们还没玩够。',
  years: '日子过得很慢，而一年一年，过得很快。',
  white: '第一根白胡子，是孩子发现的。',
  grown: '胡子一天比一天白，而孩子一天比一天高。',
  knot: '小时候，爷爷给他梳头。而现在，胡子打结了，爷爷的手也慢了。',
  combed: '他梳得很轻，一根也没有扯断。',
  oracle: '甲骨文的“而”，画的就是一把胡子：上面是下巴，下面的胡须一缕一缕垂下来。',
  seal: '《说文解字》说：“而，颊毛也。”颊毛，就是脸颊上的胡须。',
  punish: '古时候有一种较轻的刑罚，只剃胡须，不剃头发，叫“耐”。你看，“耐”字里就有一个“而”。',
  borrow: '后来，人们借“而”来写“又”和“可是”。借得太久，很少有人记得它是一把胡子了。',
  write: '一横是下巴，下面的笔画，都往下垂。',
  done: '现在，它把前一句和后一句，轻轻连在一起。',
  wAlso: '而且：胡子很长，而且很软。',
  wBut: '然而：雪下得很大。然而，胡子里很暖和。',
  wOnly: '而已：不过是一把胡子而已。他却记了一辈子。',
  end1: '后来，他也有了一把大胡子。',
  end2: '而胡子里，又藏了一个孩子。',
  hideHint: '按住胡子慢慢拨，找一找孩子', yearHint: '按住不放，让日子往前走', combHint: '从上往下，慢慢梳', playHint: '拨开胡子，再找一找他',
  hideOne: '找一找', yearOne: '过几年', combOne: '梳一下',
};
const TITLE = '胡子里的孩子', SUB = '有一个小小的字，本来是一把胡子。', NOTE = '爷爷和孩子的故事是虚构的。“而”本象胡须，后来借作连词。古文字为公版摹本。';
const SCENES = [['sOpen', '大胡子'], ['sHide', '捉迷藏'], ['sYears', '一年年'], ['sComb', '梳胡子'], ['sGlyph', '成字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '后来']];

export const meta = {
  id: 'er_and', glyph: '而', pinyin: 'ér', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_er_and.html',
  theme: { bg: '#2c120b', paper: '#fbefdc', accent: '#ffc15e', accentHi: '#fbefdc', cinnabar: '#a02416', ink: '#1a100d' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'xuan', strokeNames: ['横', '撇', '竖', '横折钩', '竖', '竖'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', '而且', '然而', '而已', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#ffc15e}#intro .pinyin{color:#fbefdc;font-style:normal;letter-spacing:.2em}#intro .mean{color:#fbefdc;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#fbefdc}.introBottom .meta,body #note{color:#fbefdc}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#fbefdc;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #2c120b,0 0 5px #2c120b,0 0 16px #2c120b,0 0 34px #2c120b}
.haqi-sub-trans{color:#fbefdc;text-shadow:0 0 6px #2c120b}
body.writing #caption{background:#2c120bb0;border:0;border-radius:0}
.startRow #start,#caption #action{color:#fbefdc;background:#2c120bb0;border:1px solid #fbefdc66;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#ffc15e22}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#fbefdc;border-radius:0}
.startRow #playMode{border-color:#fbefdc66}#playMode option{color:#2c120b;background:#fff}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#fbefdc66}
#progress li,#progress li.on,#progress li:hover,#brand{color:#fbefdc;text-shadow:0 0 3px #2c120b,0 0 8px #2c120b}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#fbefdc;opacity:.2}#progress li::before,#progress li.done::before{background:#fbefdc;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#ffc15e;box-shadow:none;transform:scale(1.5)}
#hint{background:#2c120bd9;border:0;border-radius:99px;color:#fbefdc;text-shadow:0 0 10px #2c120b,0 0 3px #2c120b}#hint span{letter-spacing:.2em}`,
};

const TAU = Math.PI * 2, KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif', FLOOR = 1.52, SKIES = [[210, 100, 58], [96, 150, 140], [222, 158, 72], [120, 146, 172]];
const BASE = { x: 0, y: .2, zoom: 1, lit: 0, px: 0, py: .92, pz: .9, words: false, sky: 0, snow: 0, night: 0, man: 0, shut: 0, combing: 0, solo: 0 };
const KID = { x: .86, y: FLOOR, h: .5, grow: 0, behind: false, pose: 'stand', face: -1, a: 1, coat: '#a8322a', sleeve: '#8f2822' };
const HIDES = [[-.24, 1.02], [.3, .82], [.02, 1.16]];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), rgb = c => `rgb(${c.map(v => v | 0).join(',')})`;

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [], shapes = { now: (g, c) => drawMmahGlyph(g, paths, dense, strokes.map(() => 1), { ghostAlpha: 0, inkColor: c, ghostColor: c }) };
  if (live) for (const k of ['oracle', 'bronze', 'seal']) { const f = ancientForm(而[k]); shapes[k] = (g, c) => drawAncient(g, f, 50, 50, 100, c); }
  let B = null, shown = null, before = 0;
  const initial = () => ({ ...BASE, begun: false, len: 1.18, age: 0, wide: 1, wind: .5, knot: 0, kid: { ...KID }, hand: null, shape: null, word: null, wordA: 0 });
  const view = ctx => { const { sw, sh } = ctx.camera, w = ctx.state, tall = ctx.portrait; return { sw, sh, mid: tall ? .41 : .45, u: Math.min(sh * (tall ? .6 : .75) / 3.05, sw / 2.35) * w.zoom, x: w.x, y: w.y }; };
  const go = (ctx, tk, ms, to, ez = smooth, o = ctx.state) => { const from = {}; for (const k in to) from[k] = o[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) o[k] = lerp(from[k], to[k], t); }, tk, ez); };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const ask = (ctx, hint, label, fn) => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); ctx.action(label, fn); };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); ctx.state.hand = null; if (B) B.hand = null; };
  const wait = async (ctx, tk) => ((await ctx.frame(tk)) ?? 50) * (ctx.flags.FAST < 1 ? 6 : 1);
  const chord = (ctx, notes, vol = .045) => { for (const n of notes) ctx.sound.bell(n, vol); };
  const giggle = ctx => { for (const n of [784, 988, 880]) ctx.sound.pluck(n, .035, .12); };
  const hand = (ctx, ev) => { const w = ctx.state, p = ev.screen; if (ev.type === 'down' && p) w.hand = { x: p.x, y: p.y }; else if (ev.type === 'move' && p && w.hand) Object.assign(w.hand, { x: p.x, y: p.y }); else if (ev.type === 'up' || ev.type === 'cancel') w.hand = null; };
  const enter = (ctx, look, kid = {}) => { const w = ctx.state; w.begun = true; Object.assign(w, BASE, { len: 1.18, age: 0, wide: 1, wind: .4, knot: 0, hand: null, word: null, wordA: 0 }, look); w.kid = { ...KID, ...kid }; B.hand = null; B.mess(w.knot); return w; };
  const OLD = { len: 1.42, age: 1, sky: 3 }, TALL = { h: 1.62, grow: 1, x: .92 };

  // ---- the story's hands -----------------------------------------------------------
  // Hair really has to be moved aside: the child counts as found once the hand has stayed over him.
  const seek = async (ctx, tk, spot, lucky) => {
    const w = ctx.state, k = w.kid; Object.assign(k, { x: spot[0], y: spot[1] + .22, h: .46, behind: true, pose: 'hide', a: 1 }); let near = 0, idle = 0, auto = ctx.flags.AUTO, spin = 0;
    while (near < 620) {
      const dt = await wait(ctx, tk), v = view(ctx); let at = w.hand && B.from(v, w.hand.x, w.hand.y); idle += dt; if (lucky?.()) auto = true;
      if (auto) { spin += dt; const q = smooth(spin / 1500); at = [lerp(-spot[0] * 1.4, spot[0], q) + .03 * Math.sin(spin * .008), spot[1] - .1]; w.ghost = at; }
      if (at) { const h = B.hand || { x: at[0], y: at[1] }; B.hand = { x: at[0], y: at[1], r: .3, vx: clamp(at[0] - h.x, -.05, .05), vy: clamp(at[1] - h.y, -.05, .05) }; } else B.hand = null;
      near = at && Math.hypot(at[0] - spot[0], at[1] - spot[1] + .04) < .24 ? near + dt : Math.max(0, near - dt * .5);
      if (idle > 3600) { idle = 0; B.pull(spot[0], .035 * (spot[0] < 0 ? -1 : 1)); ctx.sound.pluck(880, .02, .1); }
    }
    giggle(ctx); k.pose = 'laugh'; w.ghost = null; B.hand = { x: k.x, y: k.y - .27, r: .46, vx: 0, vy: 0 };
  };
  const hop = (ctx, tk, to, ms = 700) => { const k = ctx.state.kid, x = k.x, y = k.y; return ctx.tween(ms, t => { k.x = lerp(x, to[0], t); k.y = lerp(y, to[1], t) - Math.sin(t * Math.PI) * .22; }, tk, t => t); };
  const live10 = async (ctx, tk) => {
    const w = ctx.state, k = w.kid; let p = 0, push = 0, told = 0, tick = 0; const auto = ctx.flags.AUTO; ask(ctx, T.yearHint, T.yearOne, () => { push += 2600; });
    while (p < 1) {
      const dt = await wait(ctx, tk), run = auto || w.hand || push > 0; push = Math.max(0, push - dt); w.wind = lerp(w.wind, run ? 1.1 : .35, .05); if (!run) continue; p = Math.min(1, p + dt / 9500); tick += dt;
      w.len = lerp(1.18, 1.42, p); w.age = smooth(p); w.sky = (p * 11) % 4; if (p === 1) w.sky = 3; w.snow = smooth(1 - Math.abs(w.sky - 3) * 2); Object.assign(k, { h: lerp(.5, 1.62, smooth(p)), grow: smooth(p), x: lerp(.86, .92, p) });
      if (tick > 620) { tick = 0; ctx.sound.pluck(196 * [1, 1.125, 1.25, 1.5][Math.floor(p * 11) % 4], .05, .8); } if (!told && p > .3) { told = 1; ctx.bg(ctx.caption('一年年', T.white, tk, 200)); }
    }
    rest(ctx); w.snow = 0;
  };
  const comb = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO; let help = auto ? 1e9 : 0, stroke = 0, lane = 0, last = null, hum = 0; w.combing = 1; ask(ctx, T.combHint, T.combOne, () => { help++; });
    while (B.knots() > .16) {
      const dt = await wait(ctx, tk), v = view(ctx); let at = w.hand && B.from(v, w.hand.x, w.hand.y);
      if (!w.hand && help > 0) { stroke += dt / 1100; if (stroke > 1) { stroke = 0; lane++; help--; last = null; continue; } at = [[-.46, .42, 0, -.24, .22][lane % 5], lerp(-.2, 1.42, stroke)]; }
      if (at) { const d = last || at; B.hand = { x: at[0], y: at[1], r: .34, comb: true, vx: clamp(at[0] - d[0], -.06, .06), vy: clamp(at[1] - d[1], -.02, .09) }; hum += Math.max(0, at[1] - d[1]); if (hum > .3) { hum = 0; for (let i = 0; i < B.tangle.length; i++) B.tangle[i] *= .97; ctx.sound.pluck(294 + lane % 3 * 60, .03, .3); } } else B.hand = null; last = at; w.comb = at;
    }
    B.mess(0); w.comb = null; w.combing = 0; rest(ctx); chord(ctx, [261.63, 329.63, 392]);
  };

  // ---- what is painted -----------------------------------------------------------------
  const blob = (g, x, y, rx, ry, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, TAU); g.fill(); };
  const line = (g, d, c, width) => { g.strokeStyle = c; g.lineWidth = width; g.stroke(new Path2D(d)); };
  function backdrop(ctx, g, v, t) {
    const w = ctx.state, i = Math.floor(w.sky) % 4, c = mix3(mix3(SKIES[i], SKIES[(i + 1) % 4], smooth((w.sky % 1) * 3 - 2)), [34, 40, 66], w.night), { sw, sh } = v; g.fillStyle = rgb(c); g.fillRect(0, 0, sw, sh);
    const [X, Y] = B.to(v, 0, -.55), r = v.u * 1.12; g.globalAlpha = .5; blob(g, X, Y, r, r, rgb(mix3(c, [255, 226, 170], .55))); g.globalAlpha = 1; const [, F] = B.to(v, 0, FLOOR - .02); g.fillStyle = rgb(mix3(c, [30, 12, 8], .3)); g.fillRect(0, F, sw, sh);
    if (w.snow > .01) { g.fillStyle = '#fffaf0'; g.globalAlpha = w.snow * .9; for (let n = 0; n < 90; n++) { const a = (n * .61803) % 1, f = (a * 7 + t * (.035 + .05 * ((n * .37) % 1))) % 1; g.beginPath(); g.arc((a + .03 * Math.sin(t * .7 + n)) * sw, f * sh, 1.5 + (n % 4) * v.u * .004, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  }
  function elder(ctx, g, v, t) {
    const w = ctx.state, m = w.man, [X, Y] = B.to(v, 0, 0), skin = m ? '#e9b389' : '#efc39b', deep = m ? '#cf8d63' : '#d99f75', robe = m ? '#a8322a' : '#3f7275', hairC = m ? '#1c1210' : rgb(mix3([28, 18, 16], [240, 234, 222], w.age)); g.save(); g.translate(X, Y); g.scale(v.u, v.u); g.lineCap = g.lineJoin = 'round';
    g.fillStyle = robe; g.fill(new Path2D('M-.42 .05Q-1.02 .2 -1.16 .8L-1.3 3.4H1.3L1.16 .8Q1.02 .2 .42 .05Z')); line(g, 'M-.86 .75L-.98 3M.86 .75L.98 3', '#00000026', .022); line(g, 'M-.3 .1L0 .5L.3 .1', '#f6e6c8', .07);
    for (const s of [-1, 1]) { blob(g, s * .63, -.5, .11, .16, deep); blob(g, s * .63, -.5, .06, .1, skin); } blob(g, 0, -.52, .63, .74, skin); g.fillStyle = hairC; if (m) g.fill(new Path2D('M-.64 -.56Q-.72 -1.36 0 -1.38Q.72 -1.36 .64 -.56Q.56 -.98 .18 -1.02Q-.3 -1.04 -.5 -.9Q-.6 -.78 -.64 -.56Z')); else { g.fill(new Path2D('M-.64 -.5Q-.68 -.86 -.58 -.94L-.5 -.86Q-.56 -.7 -.57 -.46ZM.64 -.5Q.68 -.86 .58 -.94L.5 -.86Q.56 -.7 .57 -.46Z')); g.fillStyle = '#26343c'; g.fill(new Path2D('M-.63 -.9Q-.62 -1.44 0 -1.46Q.62 -1.44 .63 -.9Q0 -1.08 -.63 -.9Z')); line(g, 'M-.62 -.9Q0 -1.08 .62 -.9', '#d9a441', .035); blob(g, 0, -1.49, .055, .05, '#b7352a'); }
    if (!m) { g.globalAlpha = .25 + .6 * w.age; line(g, 'M-.24 -.86Q0 -.9 .24 -.86M-.18 -.78Q0 -.81 .18 -.78M-.46 -.5L-.53 -.55M-.46 -.46L-.54 -.46M.46 -.5L.53 -.55M.46 -.46L.54 -.46', deep, .014); g.globalAlpha = 1; }
    blob(g, -.36, -.33, .12, .08, '#e0785a55'); blob(g, .36, -.33, .12, .08, '#e0785a55'); const wink = w.shut || Math.sin(t * .9) > .985 ? 1 : 0; for (const s of [-1, 1]) { if (wink) line(g, `M${s * .27 - .1} -.52Q${s * .27} -.45 ${s * .27 + .1} -.52`, '#2a1712', .026); else { line(g, `M${s * .27 - .1} -.5Q${s * .27} -.6 ${s * .27 + .1} -.5`, '#2a1712', .026); const e = clamp(w.gaze || 0, -1, 1) * .035; blob(g, s * .27 + e, -.505, .034, .04, '#2a1712'); } line(g, `M${s * .12} -.68Q${s * .28} -.78 ${s * .44} -.66`, hairC, .058); }
    line(g, 'M-.02 -.56Q-.12 -.34 -.07 -.28Q0 -.22 .08 -.28', deep, .026); line(g, 'M-.13 -.1Q0 .0 .13 -.1', '#8e3527', .032); g.restore();
  }
  function child(g, v, k, t) {
    if (k.a < .01) return; const [X, Y] = B.to(v, k.x, k.y), G = k.grow, s = k.h * v.u, r = lerp(.21, .1, G), laugh = k.pose === 'laugh', nap = k.pose === 'nap', hold = k.pose === 'comb'; g.save(); g.globalAlpha = k.a; g.translate(X, Y); if (nap) g.rotate(-Math.PI / 2 + .12); g.scale(s * k.face, s); g.lineCap = g.lineJoin = 'round';
    const top = -1 + r * 2, sway = laugh ? .03 * Math.sin(t * 18) : .008 * Math.sin(t * 2), coat = k.coat, skin = '#f3c8a0', hipY = lerp(-.24, -.44, G), wide = lerp(.17, .105, G);
    line(g, `M${-wide * .5} ${hipY}L${-wide * .55} -.02M${wide * .5} ${hipY}L${wide * .55} -.02`, '#27313b', lerp(.1, .07, G)); line(g, `M${-wide * .55} -.02h.07M${wide * .55} -.02h.07`, '#1a1210', .06); g.fillStyle = coat; g.fill(new Path2D(`M${-wide * .75} ${top + .02}Q0 ${top - .04} ${wide * .75} ${top + .02}L${wide * 1.12} ${hipY + .06}H${-wide * 1.12}Z`));
    const arm = laugh ? `M${wide * .7} ${top + .07}L${wide * 1.9} ${top - .1}M${-wide * .7} ${top + .07}L${-wide * 1.9} ${top - .1}` : hold ? `M${wide * .6} ${top + .06}L.24 ${top + .1}L.33 ${top + .02 + .05 * Math.sin(t * 4)}` : `M${wide * .75} ${top + .07}L${wide * 1.15} ${lerp(top, 0, .42)}M${-wide * .75} ${top + .07}L${-wide * 1.15} ${lerp(top, 0, .42)}`; line(g, arm, k.sleeve, lerp(.075, .05, G)); const cy = -1 + r + sway; blob(g, 0, cy, r, r * 1.02, skin);
    g.fillStyle = '#1c1210'; g.fill(new Path2D(`M${-r * 1.04} ${cy + r * .1}A${r * 1.05} ${r * 1.08} 0 0 1 ${r * 1.04} ${cy - r * .12}Q${r * .5} ${cy - r * .42} ${r * .1} ${cy - r * .4}Q${-r * .6} ${cy - r * .3} ${-r * 1.04} ${cy + r * .1}Z`)); if (G < .5) { blob(g, -r * .75, cy - r * 1.02, r * .3, r * .3, '#1c1210'); line(g, `M${-r * .85} ${cy - r * .8}l${r * .3} ${-r * .1}`, '#ffc15e', r * .14); }
    const ex = r * .42, ey = cy + r * .12; if (laugh || nap) line(g, `M${ex - r * .56} ${ey}q${r * .14} ${nap ? r * .14 : -r * .16} ${r * .28} 0M${ex} ${ey}q${r * .14} ${nap ? r * .14 : -r * .16} ${r * .28} 0`, '#2a1712', r * .1); else { blob(g, ex - r * .4, ey, r * .09, r * .11, '#2a1712'); blob(g, ex + r * .14, ey, r * .09, r * .11, '#2a1712'); } blob(g, r * .72, cy + r * .42, r * .18, r * .13, '#e0785a88'); if (laugh) { g.fillStyle = '#8e2a1e'; g.beginPath(); g.arc(ex - r * .12, cy + r * .42, r * .22, 0, Math.PI); g.fill(); } else line(g, `M${ex - r * .26} ${cy + r * .48}q${r * .14} ${r * .12} ${r * .28} 0`, '#8e3527', r * .09); g.restore();
  }
  function combTool(g, v, [x, y]) { const [X, Y] = B.to(v, x, y); g.save(); g.translate(X, Y); g.scale(v.u, v.u); g.fillStyle = '#8a4f22'; g.strokeStyle = '#5b2f12'; g.lineWidth = .008; const p = new Path2D('M-.2 -.12Q0 -.22 .2 -.12V-.02H-.2Z'); g.fill(p); g.stroke(p); g.lineWidth = .012; g.strokeStyle = '#8a4f22'; g.beginPath(); for (let i = 0; i < 15; i++) { g.moveTo(-.19 + i * .027, -.03); g.lineTo(-.19 + i * .027, .1); } g.stroke(); g.restore(); }
  function paintWord(ctx, g) { const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .11 : Math.min(sw * .05, sh * .09), n = w.word.length, x = tall ? sw / 2 - z * .65 * (n - 1) : sw * .9, y = tall ? sh * .77 : sh * .32; g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = '#2c120b'; g.shadowBlur = 14; for (let k = 0; k < 2; k++) [...w.word].forEach((c, i) => { g.fillStyle = c === '而' ? '#ffc15e' : '#fbefdc'; g.fillText(c, tall ? x + i * z * 1.3 : x, tall ? y : y + i * z * 1.3); }); g.restore(); }

  return {
    ...meta, seed: 361,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { if (live) B ||= createBeard(); return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); if (B) { B.hand = null; B.mess(0); } },
    interactionProgress: () => 0,
    draw(ctx, clock) {
      if (!live) return; const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, stage = ctx.writeStage, still = ctx.flags.reduceMotion, t = still ? 0 : clock / 1000, tall = ctx.portrait, dt = clamp(clock - before, 0, 66); before = clock;
      if (!w.begun && !stage.entered) Object.assign(w, { shape: 'now', lit: still ? 1 : smooth(clock / 2600 - .3), len: 1.42, age: 1, wide: 1.25, sky: 0, py: tall ? .62 : .5, pz: tall ? .8 : .62, y: tall ? .42 : .5, zoom: tall ? 1 : 1.2, wind: .5, kid: { ...KID, a: 0 } });
      if (stage.gl) { stage.boardAlpha = 0; const c = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: c.x, cy: c.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) { if (!w.begun) enter(ctx, OLD, { a: 0 }); Object.assign(w, { shape: null, lit: 0, wide: 1.5, age: 1, len: 1.5, wind: .12, snow: 0, zoom: 1 }); w.zoom = Math.max(1, stage.gl.s * 100 / .86 / view(ctx).u); const v = view(ctx); w.x = -(stage.gl.cx - sw / 2) / v.u; w.y = .74 - (stage.gl.cy - sh * v.mid) / v.u; w.kid.a = 0; } }
      if (shown !== w.shape) { shown = w.shape; B.form(shapes[w.shape]); } Object.assign(B, { len: w.len, age: w.age, wide: w.wide, wind: still ? 0 : w.wind }); if (dt) B.tick(dt, clock); const v = view(ctx);
      backdrop(ctx, g, v, t); elder(ctx, g, v, t); if (w.kid.behind) child(g, v, w.kid, t); if (B.live) { B.render(v, w, dpr); g.drawImage(B.canvas, 0, 0, sw, sh); } else B.flat(g, v, w); if (!w.kid.behind) child(g, v, w.kid, t); if (w.comb) combTool(g, v, w.comb);
      paintWord(ctx, g); const q = g.createLinearGradient(0, sh * .74, 0, sh); q.addColorStop(0, '#2c120b00'); q.addColorStop(.36, '#2c120bd8'); q.addColorStop(1, '#2c120bf8'); g.fillStyle = q; g.fillRect(0, sh * .74, sw, sh * .26); const u = g.createLinearGradient(0, 0, 0, sh * .14); u.addColorStop(0, '#2c120bee'); u.addColorStop(.5, '#2c120baa'); u.addColorStop(1, '#2c120b00'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .14);
    },
    scenes: [
      { id: 'sOpen', label: '大胡子', async enter(ctx, tk) {
        const w = enter(ctx, { zoom: 2.1, y: .95, wind: 1.2 }, { x: 1.25 }); ctx.sound.wind(4, .05, 420); await ctx.wait(600, tk); ctx.bg(go(ctx, tk, 5200, { zoom: 1, y: BASE.y, wind: .4 })); const told = say(ctx, tk, '大胡子', T.open, 1500); ctx.bg(told); await ctx.wait(1800, tk); await hop(ctx, tk, [.86, FLOOR]); ctx.sound.pluck(330, .05, .2); await told;
      }, async done(ctx) { enter(ctx, {}); } },
      { id: 'sHide', label: '捉迷藏', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, {}), k = w.kid, lines = [T.found1, T.found2, T.found3]; let help = 0; await ctx.caption('捉迷藏', T.hide, tk, 200); await hop(ctx, tk, [.5, FLOOR]); k.a = 0; B.pull(.3, .05); ctx.sound.wind(.6, .05, 900); await ctx.captionDone(tk);
        for (let i = 0; i < 3; i++) { ask(ctx, T.hideHint, T.hideOne, () => { help = i + 1; }); w.shut = 1; await seek(ctx, tk, HIDES[i], () => help > i); w.shut = 0; const told = ctx.caption('捉迷藏', lines[i], tk, 200); ctx.bg(told); if (i === 2) ctx.bg(go(ctx, tk, 2600, { night: .85 })); await ctx.wait(1500, tk); rest(ctx); await told; await ctx.captionDone(tk); if (i < 2) { k.a = 0; B.pull(k.x, k.x < 0 ? .06 : -.06); ctx.sound.wind(.5, .05, 900); } }
        k.behind = false; await hop(ctx, tk, [.86, FLOOR]); k.pose = 'stand'; await go(ctx, tk, 1400, { night: 0 });
      }, async done(ctx) { enter(ctx, {}); } },
      { id: 'sYears', label: '一年年', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, {}); await ctx.caption('一年年', T.years, tk, 200); await ctx.captionDone(tk); await live10(ctx, tk); await ctx.captionDone(tk); await say(ctx, tk, '一年年', T.grown, 1200);
      }, async done(ctx) { enter(ctx, OLD, TALL); } },
      { id: 'sComb', label: '梳胡子', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, OLD, TALL); w.kid.pose = 'comb'; await ctx.tween(900, t => B.mess(t), tk); await ctx.caption('梳胡子', T.knot, tk, 200); await ctx.captionDone(tk); await comb(ctx, tk); w.shut = 1; await say(ctx, tk, '梳胡子', T.combed, 1300); w.shut = 0;
      }, async done(ctx) { enter(ctx, OLD, TALL); } },
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        const w = enter(ctx, OLD, TALL); ctx.bg(go(ctx, tk, 1200, { a: 0 }, smooth, w.kid)); await go(ctx, tk, 2600, { wide: 1.5, zoom: ctx.portrait ? 1.5 : 1.75, y: .74, len: 1.5, wind: .15 }); w.py = .74; w.pz = .92;
        for (const [shape, text] of [['oracle', T.oracle], ['seal', T.seal], ['bronze', T.punish], ['now', T.borrow]]) { if (w.lit > .01) await go(ctx, tk, 700, { lit: 0 }); w.shape = shape; ctx.sound.pluck(shape === 'now' ? 196 : 130.81, .09, 1.4); ctx.bg(go(ctx, tk, 1900, { lit: 1 })); await say(ctx, tk, '成字', text, 1500); } await go(ctx, tk, 900, { lit: 0 });
      }, async done(ctx) { enter(ctx, { ...OLD, wide: 1.5, y: .74, zoom: 1.7 }, { a: 0 }); } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, o = ctx.state, was = { x: o.x, y: o.y, zoom: o.zoom, wide: o.wide }, w = enter(ctx, { ...OLD, ...was, words: true }, { a: 0 }), k = w.kid; ctx.bg(ctx.tween(800, t => { stage.glyphAlpha = ink * (1 - t); }, tk));
        const show = async (word, text, linger) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        await go(ctx, tk, 2200, { x: 0, y: .5, zoom: 1.15, wide: 1 }); Object.assign(k, { x: .3, y: 1.3, h: .5, grow: 0, pose: 'nap', face: 1 }); w.shut = 1; ctx.bg(go(ctx, tk, 900, { a: 1 }, smooth, k)); chord(ctx, [261.63, 329.63, 392]); await show('而且', T.wAlso, 1500); await go(ctx, tk, 500, { a: 0 }, smooth, k);
        ctx.sound.wind(6, .06, 520); ctx.bg(go(ctx, tk, 1600, { snow: 1, wind: 1.5, night: .45 })); Object.assign(k, { x: .02, y: 1.18, pose: 'laugh', behind: true, a: 1 }); B.hand = { x: .02, y: .92, r: .42, vx: 0, vy: 0 }; await show('然而', T.wBut, 1900); B.hand = null; await go(ctx, tk, 1300, { snow: 0, wind: .25, night: 0 }); k.a = 0; k.behind = false; w.shut = 0; ctx.bg(go(ctx, tk, 5200, { zoom: 1.7, y: .8 })); ctx.sound.bell(392, .05); await show('而已', T.wOnly, 2300);
      }, async done(ctx) { enter(ctx, { ...OLD, words: true }, { a: 0 }); } },
      { id: 'sFinale', label: '后来', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { ...OLD, words: true, zoom: 1.7, y: .8 }, { a: 0 }), k = w.kid; ctx.writeStage.glyphAlpha = 0; await go(ctx, tk, 1100, { night: 1 }); Object.assign(w, { man: 1, age: 0, len: 1.12, sky: 1, y: .9 }); B.settle(); ctx.bg(go(ctx, tk, 1600, { night: 0 })); ctx.bg(go(ctx, tk, 4200, { zoom: 1, y: BASE.y })); chord(ctx, [130.81, 196, 261.63, 329.63]); await say(ctx, tk, '后来', T.end1, 1700);
        Object.assign(k, { coat: '#f0b43c', sleeve: '#d9962a', x: -.18, y: 1.1, h: .5, behind: true, pose: 'laugh', a: 1 }); const told = say(ctx, tk, '后来', T.end2, 2600); ctx.bg(told); await ctx.tween(1500, t => { B.hand = { x: -.18, y: .83, r: .46 * smooth(t), vx: 0, vy: 0 }; }, tk); giggle(ctx); await told; await ctx.wait(600, tk);
        ctx.mode('play'); if (ctx.flags.AUTO) return; B.hand = null; ctx.hint(T.playHint);
        ctx.bg((async () => { for (let i = 0; ; i++) { k.a = 0; await ctx.wait(700, tk); const a = (i * .61803 + .2) % 1, b = (i * .7549 + .6) % 1; await seek(ctx, tk, [(a - .5) * .62, .74 + b * .3]); await ctx.wait(1500, tk); } })());
      } },
    ],
  };
}
