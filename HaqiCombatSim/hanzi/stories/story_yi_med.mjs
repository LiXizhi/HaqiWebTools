// 医 (yī) — an embroidered crane is shot through; the embroiderer draws the arrows, washes, sews, and puts the arrows away.
import { 矢, 醫 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { crane, plum, satin, sprig } from './yi_crane.mjs';
import { createSilkWorld } from './yi_silk_world.mjs';

const T = {
  open1: '绣娘绣一只鹤，绣了三年。还差最后几针。',
  open2: '那天夜里，城外打仗。三支箭飞进窗子，扎在鹤身上。',
  pull: '绣娘没有跑。她点起灯，先拔箭。',
  wash: '再用酒洗伤口。《说文解字》说：“酒所以治病也。”',
  sew: '然后穿针。一针，一针，把裂口合上。',
  flower: '伤口合上了。她在每一处，都绣了一朵梅花。',
  case_: '三支箭还躺在桌上。她找来一只匣子，把它们收好。',
  fly: '天亮了。箭在匣子里，鹤飞走了。',
  arrow: '甲骨文的“矢”，就是一支箭：尖头，长杆，尾巴上有羽毛。',
  box: '箭放进匣子，就是“医”。《说文解字》说，它是装弓箭的器具，本来和治病没有关系。',
  full: '治病的那个字，写作“醫”。左上角是装箭的匣子，下面的“酉”，是一坛酒。',
  who: '《说文解字》还记着一个名字：“古者巫彭初作医。”传说里，最早的医生是一位巫师。',
  now: '后来字写简了，“醫”只留下左上角。那只装箭的匣子，成了今天的“医”。',
  write: '绣花以前，先用墨在绸上画稿。最后一笔竖折，把箭收进匣子里。',
  done: '医，先收起箭，再治好伤。',
  doctor: '医生：听见心跳，就不放手。',
  herb: '中医：一片叶子，一截根，也能治病。',
  vet: '兽医：不会说话的疼，也有人听见。',
  end1: '《黄帝内经》说：“不治已病治未病，不治已乱治未乱。”',
  end2: '最好的医，是让箭留在匣子里，永远不用射出来。',
  pullHint: '捏住箭杆，顺着它慢慢往外拔', slowHint: '慢一点，它会疼', washHint: '按住酒壶，移到伤口上慢慢淋', sewHint: '在裂口两边来回划，一次一针', caseHint: '把箭拖进匣子', playHint: '点一点绸面，绣一朵梅花',
  pullOne: '拔一支', washOne: '洗一处', sewOne: '缝一处', caseOne: '收一支',
};
const TITLE = '把箭收起来', SUB = '三支箭，一只鹤，一根针。', NOTE = '鹤与绣娘的故事是虚构的。“收起箭才能治伤”是联想，不是字的来历。古文字为公版摹本。';
const SCENES = [['sOpen', '中箭'], ['sPull', '拔箭'], ['sWash', '酒洗'], ['sSew', '缝合'], ['sCase', '收箭'], ['sGlyph', '成字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '未病']];

export const meta = {
  id: 'yi_med', glyph: '医', pinyin: 'yī', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_yi_med.html',
  theme: { bg: '#c3cdcc', paper: '#f6f8f4', accent: '#a83a32', accentHi: '#f6f8f4', cinnabar: '#a83a32', ink: '#1f2b38' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'xuan', strokeNames: ['横', '撇', '横', '横', '撇', '点', '竖折'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#a83a32}#intro .pinyin{color:#1f2b38;font-style:normal;letter-spacing:.2em}#intro .mean{color:#1f2b38;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#1f2b38}.introBottom .meta,body #note{color:#1f2b38}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#1f2b38;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #dfe6e2,0 0 5px #dfe6e2,0 0 16px #dfe6e2,0 0 34px #dfe6e2}
.haqi-sub-trans{color:#1f2b38;text-shadow:0 0 6px #dfe6e2}
body.writing #caption{background:#dfe6e2b0;border:0;border-radius:0}
.startRow #start,#caption #action{color:#1f2b38;background:#dfe6e2b0;border:1px solid #1f2b3866;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#a83a3222}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#1f2b38;border-radius:0}
.startRow #playMode{border-color:#1f2b3866}#playMode option{color:#1f2b38;background:#f6f8f4}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#1f2b3866}
#progress li,#progress li.on,#progress li:hover,#brand{color:#1f2b38;text-shadow:0 0 3px #dfe6e2,0 0 8px #dfe6e2}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#1f2b38;opacity:.2}#progress li::before,#progress li.done::before{background:#1f2b38;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#a83a32;box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:#1f2b38;text-shadow:0 0 10px #dfe6e2,0 0 3px #dfe6e2}#hint span{letter-spacing:.2em}`,
};

const TAU = Math.PI * 2, KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif', PENTA = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];
const BASE = { mx: 0, my: 0, uZoom: 1, uFlap: 1, uShow: 1, uWarm: 0, uNight: 0, pic: null, shown: 1, uBox: 0, words: false };
// Where each arrow went in, and which way its shaft points.
const WOUNDS = [{ x: -1.15, y: -1.05, a: -2.5 }, { x: -.2, y: .3, a: 1.95 }, { x: 1.0, y: -1.25, a: -.75 }], LONG = 1.75, NEED = 6;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [];
  const old = live ? { arrow: ancientForm(矢.oracle), full: ancientForm(醫.seal) } : {}, rand = seeded(700), bird = live ? crane(seeded(5)) : [], herb = live ? sprig(seeded(9)) : [];
  let world = null, drawn = {}, pics = {};
  const wounds = (n = 0) => WOUNDS.map(q => ({ ...q, open: n > 0 ? 1 : 0, clean: n > 1 ? 1 : 0, sewn: n > 2 ? NEED : 0 }));
  const arrows = (p = 0, show = 1) => WOUNDS.map(q => ({ ...q, p, show, fly: 1, lay: 0, kept: 0, at: null }));
  const fresh = () => ({ wounds: wounds(), arrows: [], threads: [], drops: [], jug: null, needle: null, grab: null, point: null, tapped: null, hurt: 0, word: null, wordA: 0, wordC: '' });
  const initial = () => ({ ...BASE, ...fresh(), begun: false, uTime: 0 });
  const view = ctx => { const { sw, sh } = ctx.camera, tall = ctx.portrait; return { sw, sh, u: tall ? Math.min(sw / 7.9, sh / 13) : Math.min(sw / 9.6, sh / 6.9), x: sw / 2, y: sh * (tall ? .46 : .55) }; };
  const at = (ctx, p) => { const v = view(ctx); return [(p.x - v.x) / v.u, (p.y - v.y) / v.u]; };
  const home = (ctx, i) => ctx.portrait ? [-3.4, 1.7 + i * .55, 0] : [-1.15, .3 + i * .36, 0], BOX = ctx => ctx.portrait ? [1.9, 2.2] : [2.9, -.35], PERCH = ctx => ctx.portrait ? { mx: 0, my: -2.0, uZoom: .9 } : { mx: -2.1, my: -.95, uZoom: .62 };

  const go = (ctx, tk, ms, to, ez = smooth) => { const w = ctx.state, from = {}; for (const k in to) from[k] = w[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez); };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const enter = (ctx, more = {}) => { const w = ctx.state; Object.assign(w, BASE, fresh(), { begun: true }, more); return w; };
  const ask = (ctx, hint, label, fn) => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); ctx.action(label, fn); };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); Object.assign(ctx.state, { grab: null, point: null, jug: null, needle: null }); };
  const chord = (ctx, notes, vol = .04) => { for (const n of notes) ctx.sound.bell(n, vol); };
  const hand = (ctx, ev) => { const w = ctx.state, p = ev.screen; if (ev.type === 'down' && p) { w.point = at(ctx, p); w.tapped = w.point; w.press = true; } else if (ev.type === 'move' && p && w.point) w.point = at(ctx, p); else if (ev.type === 'up' || ev.type === 'cancel') { w.point = null; w.grab = null; w.press = false; } };

  // ---- pictures, as lists of stitches ----------------------------------------
  const spot = ctx => { const v = view(ctx), tall = ctx.portrait, s = Math.min(v.sw * .7, v.sh * .56); return { x: 0, y: (v.sh * (tall ? .4 : .43) - v.y) / v.u, s: s / v.u }; };
  const INDIGO = ['#5b8494', '#22384f'], GOLD = ['#e6b85a', '#b3792a'];
  function picture(ctx, name) {
    const v = view(ctx), key = [name, v.sw, v.sh].join(); if (pics[key]) return pics[key]; let f = spot(ctx), list = [];
    if (name === 'crane') list = bird; else if (name === 'herb') list = herb;
    else if (name === 'pulse') { const y = f.y + .2, W = Math.min(4.2, v.sw / v.u * .42), pts = [[-W, 0], [-W * .55, 0], [-W * .47, -.25], [-W * .4, 0], [-W * .3, 0], [-W * .23, .3], [-W * .1, -1.7], [W * .04, 1.05], [W * .13, 0], [W * .28, 0], [W * .38, -.38], [W * .48, 0], [W, 0]]; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = Math.ceil(Math.hypot(c - a, d - b) / .05); for (let k = 0; k < n; k++) { const t = k / n, X = lerp(a, c, t), Y = y + lerp(b, d, t), an = Math.atan2(d - b, c - a) + 1; list.push({ a: [X - Math.cos(an) * .06, Y - Math.sin(an) * .06], b: [X + Math.cos(an) * .06, Y + Math.sin(an) * .06], w: .045, c: '#b8322c' }); } } }
    else if (name === 'now' || name === 'intro' || name === 'ink') {
      if (name === 'intro') { const s = Math.min(v.sw * .52, v.sh * (ctx.portrait ? .32 : .44)); f = { x: 0, y: (v.sh * (ctx.portrait ? .2 : .13) + s / 2 - v.y) / v.u, s: s / v.u }; }
      const gl = ctx.writeStage?.gl; if (name === 'ink' && gl) f = { x: (gl.cx - v.x) / v.u, y: (gl.cy - v.y) / v.u, s: gl.s * 100 / v.u };
      strokes.forEach((_, i) => { const m = DATA.medians[i], a = m[0], b = m[m.length - 1], dir = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) + (i === 6 ? .9 : 1.2); list.push(...satin(g => drawMmahGlyph(g, paths, dense, strokes.map((_, k) => k === i ? 1 : 0), { ghostAlpha: 0, inkColor: '#000', ghostColor: '#000' }), f, dir, INDIGO, rand, i === 6 || i === 0 ? 'x' : 'y')); });
    } else if (name === 'box') list = satin(g => { g.scale(1.95, 1.95); g.translate(-15, 2); g.beginPath(); g.rect(0, 0, 47.5, 50); g.clip(); drawAncient(g, old.full, 50, 50, 100, '#000'); }, f, -.7, GOLD, rand);
    else if (name === 'arrow') list = satin(g => drawAncient(g, old.arrow, 50, 50, 100, '#000'), f, -.6, INDIGO, rand);
    else if (name === 'full') list = satin(g => drawAncient(g, old.full, 50, 50, 100, '#000'), f, -.7, (x, y) => x < 48 && y < 50 ? GOLD : INDIGO, rand);
    return (pics[key] = list);
  }
  // Only new stitches are laid; the cloth is wiped when the picture or the window changes.
  function embroider(ctx) {
    const w = ctx.state, v = view(ctx), wiped = world.fit(v.sw, v.sh, ctx.camera.dpr), key = w.pic ? [w.pic, v.sw, v.sh].join() : '', list = w.pic ? picture(ctx, w.pic) : [], n = Math.round(list.length * clamp(w.shown)); let dirty = false;
    if (wiped || drawn.key !== key || n < drawn.n || w.threads.length < drawn.t || drawn.set !== w.threads) { world.clear(); drawn = { key, n: 0, t: 0, set: w.threads }; dirty = true; }
    const lay = s => world.stitch(v.x + s.a[0] * v.u, v.y + s.a[1] * v.u, v.x + s.b[0] * v.u, v.y + s.b[1] * v.u, Math.max(.8, s.w * v.u), s.c);
    for (; drawn.n < n; drawn.n++) { lay(list[drawn.n]); dirty = true; } if (n === list.length || w.threads.length) for (; drawn.t < w.threads.length; drawn.t++) { lay(w.threads[drawn.t]); dirty = true; } return dirty;
  }
  const seam = (w, i, k) => { const q = w.wounds[i], nx = Math.cos(q.a), ny = Math.sin(q.a), o = lerp(-.26, .26, k / (NEED - 1)), r = .15, X = q.x - ny * o, Y = q.y + nx * o; w.threads.push({ a: [X - nx * r - ny * .03, Y - ny * r + nx * .03], b: [X + nx * r + ny * .03, Y + ny * r - nx * .03], w: .045, c: '#d9a441' }); };
  const blossom = (w, x, y, s) => w.threads.push(...plum(x, y, s, rand));
  const healed = w => { WOUNDS.forEach((q, i) => { for (let k = 0; k < NEED; k++) seam(w, i, k); blossom(w, q.x, q.y, .34); }); return w; };

  // ---- things lying on the cloth ---------------------------------------------
  function paintArrow(g, x, y, a, tip, clip, alpha = 1) {
    if (alpha < .01) return; g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(a); if (clip) { g.beginPath(); g.rect(0, -1, 9, 2); g.clip(); } g.translate(tip, 0);
    g.save(); g.shadowColor = '#17202b88'; g.shadowBlur = 7; g.shadowOffsetX = 4; g.shadowOffsetY = 6; const s = g.createLinearGradient(0, -.035, 0, .035); s.addColorStop(0, '#d9b57c'); s.addColorStop(.5, '#a87a42'); s.addColorStop(1, '#5f3f20'); g.fillStyle = s; g.fillRect(.2, -.032, LONG - .2, .064); g.restore();
    g.fillStyle = '#4d5f57'; g.beginPath(); g.moveTo(-.02, 0); g.lineTo(.2, -.1); g.lineTo(.27, -.03); g.lineTo(.27, .03); g.lineTo(.2, .1); g.fill(); g.fillStyle = '#93a89a'; g.beginPath(); g.moveTo(-.02, 0); g.lineTo(.2, -.1); g.lineTo(.24, 0); g.fill(); g.fillStyle = '#9c2f28'; for (const q of [.29, .33, .37, LONG - .58]) g.fillRect(q, -.04, .025, .08);
    for (const k of [-1, 1]) { g.fillStyle = k < 0 ? '#6d4a35' : '#4f3323'; g.beginPath(); g.moveTo(LONG - .54, k * .03); g.quadraticCurveTo(LONG - .42, k * .17, LONG - .04, k * .16); g.lineTo(LONG - .1, k * .03); g.fill(); g.strokeStyle = '#d8c3a066'; g.lineWidth = .01; for (let i = 0; i < 9; i++) { const q = LONG - .48 + i * .042; g.beginPath(); g.moveTo(q, k * .035); g.lineTo(q + .06, k * .13); g.stroke(); } } g.restore();
  }
  function paintWound(g, q) {
    const gape = q.open * (1 - q.sewn / NEED), dirt = q.open * (1 - q.clean); if (gape < .01 && dirt < .01) return; g.save(); g.translate(q.x, q.y); g.rotate(q.a + Math.PI / 2);
    if (dirt > .01) { const s = g.createRadialGradient(0, 0, .02, 0, 0, .5); s.addColorStop(0, '#5a3a2acc'); s.addColorStop(.5, '#7a4f3666'); s.addColorStop(1, '#7a4f3600'); g.fillStyle = s; g.globalAlpha = dirt; g.beginPath(); g.ellipse(0, 0, .5, .36, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (gape > .01) { g.fillStyle = '#1b222c'; g.beginPath(); g.moveTo(-.32, 0); g.quadraticCurveTo(0, -.2 * gape, .32, 0); g.quadraticCurveTo(0, .2 * gape, -.32, 0); g.fill(); g.lineWidth = .013; for (let i = 0; i < 15; i++) { const x = -.27 + i * .0385, k = i % 2 ? 1 : -1, h = .1 * gape * (1 - (x / .32) ** 2); g.strokeStyle = i % 3 ? '#eef0ea' : '#a9b6bc'; g.beginPath(); g.moveTo(x, k * h); g.quadraticCurveTo(x + .03, k * (h - .05), x + .05 * Math.sin(i * 2.3), k * (h - .1 * gape)); g.stroke(); } } g.restore();
  }
  function paintJug(g, w) {
    for (const d of w.drops) { g.globalAlpha = 1 - d.t * .5; g.fillStyle = '#c98a35'; g.beginPath(); g.ellipse(d.x, d.y + d.t * d.t * .75, .03, .055, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; if (!w.jug) return;
    g.save(); g.translate(w.jug[0], w.jug[1] - .75); g.rotate(-.62); g.translate(.62, -.25); g.shadowColor = '#17202b66'; g.shadowBlur = 12; g.shadowOffsetX = 5; g.shadowOffsetY = 9; const s = g.createLinearGradient(-.4, 0, .5, 0); s.addColorStop(0, '#dfeae0'); s.addColorStop(.35, '#9dbfae'); s.addColorStop(1, '#4b7568'); g.strokeStyle = '#7fa493'; g.lineWidth = .075; g.beginPath(); g.moveTo(.3, -.32); g.bezierCurveTo(.85, -.5, .85, .25, .4, .22); g.stroke(); g.beginPath(); g.moveTo(-.33, .12); g.quadraticCurveTo(-.6, 0, -.68, -.36); g.stroke(); g.shadowColor = 'transparent'; g.fillStyle = s; g.beginPath(); g.moveTo(-.13, -.62); g.lineTo(.13, -.62); g.bezierCurveTo(.12, -.35, .47, -.2, .45, .15); g.bezierCurveTo(.43, .42, .25, .5, .22, .55); g.lineTo(-.22, .55); g.bezierCurveTo(-.25, .5, -.43, .42, -.45, .15); g.bezierCurveTo(-.47, -.2, -.12, -.35, -.13, -.62); g.fill(); g.fillStyle = '#5a3d28'; g.beginPath(); g.ellipse(0, -.64, .16, .06, 0, 0, TAU); g.fill(); g.strokeStyle = '#f2f7ef88'; g.lineWidth = .04; g.beginPath(); g.moveTo(-.27, -.02); g.quadraticCurveTo(-.32, .15, -.22, .32); g.stroke(); g.restore();
  }
  function paintNeedle(g, w) {
    if (!w.needle) return; const [x, y] = w.needle, last = w.threads[w.threads.length - 1], q = w.wounds[w.sewing ?? 0]; const from = q?.sewn && last ? last.b : [q.x, q.y + .1]; g.save(); g.strokeStyle = '#d9a441'; g.lineWidth = .028; g.beginPath(); g.moveTo(...from); g.quadraticCurveTo((from[0] + x) / 2, Math.max(from[1], y) + .45, x + .34, y - .5); g.stroke(); g.translate(x, y); g.rotate(-.97); const s = g.createLinearGradient(0, -.03, 0, .03); s.addColorStop(0, '#fff'); s.addColorStop(1, '#6d7780'); g.fillStyle = s; g.shadowColor = '#17202b88'; g.shadowBlur = 5; g.shadowOffsetY = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(.2, -.022); g.lineTo(.66, -.024); g.lineTo(.68, .012); g.lineTo(.2, .022); g.fill(); g.restore();
  }
  // The case is the character: three closed sides, open to the right.
  function paintBox(ctx, g) {
    const w = ctx.state; if (w.uBox < .01) return; const [x, y] = BOX(ctx); g.save(); g.globalAlpha = w.uBox; g.translate(x, y); g.shadowColor = '#17202b77'; g.shadowBlur = 16; g.shadowOffsetX = 6; g.shadowOffsetY = 10; g.fillStyle = '#5b2420'; g.fillRect(-.85, -1.2, 1.7, 2.4); g.shadowColor = 'transparent'; const s = g.createLinearGradient(-.7, 0, .85, 0); s.addColorStop(0, '#2c1512'); s.addColorStop(1, '#6d3329'); g.fillStyle = s; g.fillRect(-.68, -1.03, 1.53, 2.06); g.fillStyle = '#7d2f27'; g.fillRect(-.85, -1.2, 1.7, .17); g.fillRect(-.85, -1.2, .17, 2.4); g.fillRect(-.85, 1.03, 1.7, .17); g.strokeStyle = '#d2a24d'; g.lineWidth = .022; g.beginPath(); g.moveTo(.85, -1.115); g.lineTo(-.765, -1.115); g.lineTo(-.765, 1.115); g.lineTo(.85, 1.115); g.stroke(); g.restore();
  }
  function paintArrows(ctx, g) {
    const w = ctx.state, [bx, by] = BOX(ctx); w.arrows.forEach((q, i) => { const flown = 1 - q.fly; if (q.lay < .001 && !q.at) { paintArrow(g, q.x + Math.cos(q.a) * flown * 7, q.y + Math.sin(q.a) * flown * 7, q.a, flown > 0 ? 0 : -.42 + q.p * .5 + Math.max(0, q.p - 1), q.p < 1 && flown <= 0, q.show * (flown > .98 ? 0 : 1)); return; } const h = home(ctx, i), k = smooth(q.kept), p = q.at || h; paintArrow(g, lerp(p[0], bx - .3 + i * .36, k), lerp(p[1], by - .88, k), lerp(h[2], Math.PI / 2, k), 0, false, q.show); });
  }
  function paintWord(ctx, g) {
    const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .1 : Math.min(sw * .05, sh * .085), n = w.word.length, x = tall ? sw / 2 - z * .65 * (n - 1) : sw * .92, y = tall ? sh * .72 : sh * .34; g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = '#dfe6e2'; g.shadowBlur = 12; [...w.word].forEach((c, i) => { g.fillStyle = c === '医' ? '#a83a32' : '#1f2b38'; g.fillText(c, tall ? x + i * z * 1.3 : x, tall ? y : y + i * z * 1.3); }); g.restore();
  }
  const become = async (ctx, tk, pic, ms = 2600) => { const w = ctx.state; if (w.pic) await go(ctx, tk, 650, { uShow: 0 }); Object.assign(w, { pic, shown: 0, uShow: 1 }); let heard = 0; await ctx.tween(ms, t => { w.shown = t; if (t > heard) { heard += .14; ctx.sound.pluck(PENTA[(heard * 7 | 0) % 8] * 2, .018, .25); } }, tk, t => t); };
  const wait = async (ctx, tk) => (await ctx.frame(tk)) ?? 50;

  const pullAll = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO; let help = auto, left = 3; const offer = () => ask(ctx, T.pullHint, T.pullOne, () => { help = true; }); offer(); w.press = false;
    while (left) {
      const dt = await wait(ctx, tk); let i = -1;
      if (help) { i = w.arrows.findIndex(q => q.p < 1); const q = w.arrows[i]; const from = q.p; ctx.sound.wind(.8, .03, 500); await ctx.tween(1500, t => { q.p = lerp(from, 1, t); }, tk); help = auto; }
      else if (w.point) {
        if (!w.grab && w.press) { w.press = false; const [x, y] = w.point, k = w.arrows.findIndex(q => { if (q.p >= 1) return false; const s = clamp((x - q.x) * Math.cos(q.a) + (y - q.y) * Math.sin(q.a), 0, LONG + .3); return Math.hypot(x - q.x - Math.cos(q.a) * s, y - q.y - Math.sin(q.a) * s) < .5; }); if (k >= 0) w.grab = { k, x, y, p: w.arrows[k].p }; }
        if (w.grab) { const h = w.grab, q = w.arrows[h.k], want = h.p + Math.max(0, (w.point[0] - h.x) * Math.cos(q.a) + (w.point[1] - h.y) * Math.sin(q.a)) / .95; if (want - q.p > .62) { w.hurt = 1; w.grab = null; ctx.hint(T.slowHint); ctx.sound.pluck(98, .09, .3); continue; } if (want > q.p) q.p = Math.min(want, q.p + dt * .0011); if (q.p >= 1) i = h.k; }
      }
      if (i < 0 || w.arrows[i].p < 1) continue; w.grab = null; left--; const q = w.arrows[i]; ctx.sound.pluck(PENTA[left + 2], .08, 1); w.wounds[i].open = Math.max(w.wounds[i].open, .01); ctx.bg(ctx.tween(1100, t => { q.p = 1 + t * 1.6; q.show = 1 - t; w.wounds[i].open = 1; }, tk)); if (left) offer(); await ctx.wait(auto ? 700 : 100, tk);
    }
    rest(ctx); await ctx.wait(900, tk);
  };
  const washAll = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO; let help = auto, pos = [2.2, -.9], next = 0, i = -1; const offer = () => ask(ctx, T.washHint, T.washOne, () => { help = true; }); offer();
    while (w.wounds.some(q => q.clean < 1)) {
      const dt = await wait(ctx, tk); if (help && i < 0) i = w.wounds.findIndex(q => q.clean < 1); const goal = i >= 0 ? [w.wounds[i].x, w.wounds[i].y - .1] : w.point; if (goal) pos = pos.map((q, k) => lerp(q, goal[k], .16)); w.jug = pos; if (!goal) continue;
      next -= dt; if (next <= 0) { next = 55; w.drops.push({ x: pos[0] + (rand() - .5) * .1, y: pos[1] - .62, t: 0 }); if (rand() < .16) ctx.sound.water(.2, .035); }
      const k = w.wounds.findIndex(q => q.clean < 1 && Math.hypot(q.x - pos[0], q.y - pos[1] - .05) < .6); if (k < 0) continue; const q = w.wounds[k]; q.clean = Math.min(1, q.clean + dt / 1300); if (q.clean === 1) { ctx.sound.bell(PENTA[4 + k], .06); help = auto; i = -1; if (w.wounds.some(q => q.clean < 1)) offer(); }
    }
    rest(ctx); await ctx.wait(500, tk);
  };
  const sewAll = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO; let help = auto, side = 0, on = -1; const offer = () => ask(ctx, T.sewHint, T.sewOne, () => { help = true; }); offer(); w.sewing = 0;
    const stitch = i => { seam(w, i, w.wounds[i].sewn++); ctx.sound.pluck(PENTA[(w.wounds[i].sewn + i) % 8] * 2, .05, .4); };
    while (w.wounds.some(q => q.sewn < NEED)) {
      await wait(ctx, tk); let done = -1;
      if (help) { const i = w.wounds.findIndex(q => q.sewn < NEED), q = w.wounds[i]; w.sewing = i; while (q.sewn < NEED) { const s = q.sewn % 2 ? -1 : 1; await ctx.tween(auto ? 300 : 190, t => { const d = lerp(-s, s, t) * .38, o = lerp(-.26, .26, q.sewn / 5); w.needle = [q.x + Math.cos(q.a) * d - Math.sin(q.a) * o, q.y + Math.sin(q.a) * d + Math.cos(q.a) * o]; }, tk); stitch(i); } help = auto; done = i; }
      else if (w.point) { w.needle = w.point; const [x, y] = w.point, i = w.wounds.findIndex(q => q.sewn < NEED && Math.hypot(x - q.x, y - q.y) < 1); if (i < 0) { on = -1; continue; } w.sewing = i; const q = w.wounds[i], d = (x - q.x) * Math.cos(q.a) + (y - q.y) * Math.sin(q.a); if (Math.abs(d) < .1) continue; const now = Math.sign(d); if (on === i && now !== side) { stitch(i); if (q.sewn === NEED) done = i; } side = now; on = i; }
      if (done >= 0) { on = -1; ctx.sound.bell(PENTA[4 + done], .06); w.needle = auto ? w.needle : null; if (w.wounds.some(q => q.sewn < NEED)) offer(); await ctx.wait(auto ? 350 : 80, tk); }
    }
    rest(ctx);
  };
  const keepAll = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO, box = BOX(ctx); let help = auto, left = 3; const offer = () => ask(ctx, T.caseHint, T.caseOne, () => { help = true; }); offer(); w.press = false;
    while (left) {
      await wait(ctx, tk); let i = -1; if (help) { i = w.arrows.findIndex(q => !q.in); help = auto; }
      else if (w.point) { const [x, y] = w.point; if (!w.grab && w.press) { w.press = false; let near = .6; w.arrows.forEach((q, k) => { const [hx, hy] = home(ctx, k), d = Math.hypot(Math.max(0, hx - x, x - hx - LONG), y - hy); if (!q.in && d < near) { near = d; w.grab = { k, dx: hx - x, dy: hy - y }; } }); } if (w.grab) { const q = w.arrows[w.grab.k]; q.at = [x + w.grab.dx, y + w.grab.dy]; if (Math.hypot(x - box[0], y - box[1]) < 1.15) i = w.grab.k; } }
      else for (const q of w.arrows) if (q.at && !q.in) q.at = null;
      if (i < 0) continue; const q = w.arrows[i]; q.in = true; w.grab = null; left--; ctx.bg(ctx.tween(850, t => { q.kept = t; }, tk).then(() => ctx.sound.stamp())); if (left) offer(); await ctx.wait(auto ? 850 : 120, tk);
    }
    rest(ctx); await ctx.wait(1000, tk);
  };

  return {
    ...meta, seed: 700,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { if (live) world ||= createSilkWorld(); return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    update(ctx, dt) { const w = ctx.state; w.hurt = Math.max(0, w.hurt - dt / 450); for (const d of w.drops) d.t += dt / 330; w.drops = w.drops.filter(d => d.t < 1); },
    draw(ctx, clock) {
      if (!live) return; const w = ctx.state, g = ctx.ctx, { sw, sh } = ctx.camera, stage = ctx.writeStage, still = ctx.flags.reduceMotion, t = still ? 0 : clock / 1000;
      if (!w.begun && !stage.entered) Object.assign(w, { pic: 'intro', shown: still ? 1 : clamp(clock / 4200), uShow: 1 });
      if (stage.gl) { stage.boardAlpha = 0; const c = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: c.x, cy: c.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) Object.assign(w, BASE, { arrows: [], threads: w.threads.length ? [] : w.threads, wounds: wounds() }); }
      const v = view(ctx), dirty = embroider(ctx), sway = [Math.sin(t * .31) * 2.6, Math.cos(t * .23) * 1.3], shake = w.hurt * .05 * Math.sin(clock * .09), keep = w.mx; w.mx += shake;
      if (world.live) { world.render(v, sway, w, dirty); g.drawImage(world.canvas, 0, 0, sw, sh); } else { g.fillStyle = w.uNight > .5 ? '#8794a3' : '#c3cdcc'; g.fillRect(0, 0, sw, sh); g.save(); g.globalAlpha = w.uShow; g.translate(v.x + w.mx * v.u, v.y + w.my * v.u); g.scale(w.uZoom, w.uZoom); g.drawImage(world.dye, -v.x, -v.y, sw, sh); g.restore(); }
      g.save(); g.translate(v.x + shake * v.u, v.y); g.scale(v.u, v.u); if (w.pic === 'crane' && w.uZoom === 1) for (const q of w.wounds) paintWound(g, q); paintBox(ctx, g); paintArrows(ctx, g); paintNeedle(g, w); paintJug(g, w); g.restore(); w.mx = keep; paintWord(ctx, g);
      const q = g.createLinearGradient(0, sh * .76, 0, sh); q.addColorStop(0, '#dfe6e200'); q.addColorStop(.5, '#dfe6e2b8'); q.addColorStop(1, '#dfe6e2ee'); g.fillStyle = q; g.fillRect(0, sh * .76, sw, sh * .24); const u = g.createLinearGradient(0, 0, 0, sh * .11); u.addColorStop(0, '#dfe6e2dd'); u.addColorStop(1, '#dfe6e200'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .11);
    },
    scenes: [
      { id: 'sOpen', label: '中箭', async enter(ctx, tk) {
        const w = enter(ctx, { pic: 'crane', shown: 0 }), told = say(ctx, tk, '中箭', T.open1, 900); ctx.bg(told); let heard = 0; await ctx.tween(5200, t => { w.shown = t * .985; if (t > heard) { heard += .07; ctx.sound.pluck(PENTA[(heard * 14 | 0) % 8] * 2, .02, .25); } }, tk, t => t); await told;
        ctx.sound.wind(5, .06, 300); const hit = ctx.caption('中箭', T.open2, tk, 500); ctx.bg(hit); await go(ctx, tk, 1800, { uNight: 1 }); await hit; w.arrows = arrows().map(q => ({ ...q, fly: 0 })); for (const [i, q] of w.arrows.entries()) { await ctx.tween(260, t => { q.fly = t; }, tk, t => t); w.hurt = 1; w.wounds[i].open = .35; ctx.sound.stamp(); await ctx.wait(480, tk); } await ctx.captionDone(tk); await ctx.wait(500, tk);
      }, async done(ctx) { enter(ctx, { pic: 'crane', uNight: 1, arrows: arrows(), wounds: wounds(1).map(q => ({ ...q, open: .35 })) }); } },
      { id: 'sPull', label: '拔箭', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, { pic: 'crane', uNight: 1, arrows: arrows(), wounds: wounds(1).map(q => ({ ...q, open: .35 })) }); await ctx.caption('拔箭', T.pull, tk, 300); ctx.bg(go(ctx, tk, 1600, { uNight: .25, uWarm: 1 })); if (ctx.flags.AUTO) await ctx.captionDone(tk); await pullAll(ctx, tk);
      }, async done(ctx) { enter(ctx, { pic: 'crane', uNight: .25, uWarm: 1, wounds: wounds(1) }); } },
      { id: 'sWash', label: '酒洗', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, { pic: 'crane', uNight: .25, uWarm: 1, wounds: wounds(1) }); await ctx.caption('酒洗', T.wash, tk, 300); if (ctx.flags.AUTO) await ctx.captionDone(tk); await washAll(ctx, tk);
      }, async done(ctx) { enter(ctx, { pic: 'crane', uNight: .25, uWarm: 1, wounds: wounds(2) }); } },
      { id: 'sSew', label: '缝合', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { pic: 'crane', uNight: .25, uWarm: 1, wounds: wounds(2) }); await ctx.caption('缝合', T.sew, tk, 300); if (ctx.flags.AUTO) await ctx.captionDone(tk); await sewAll(ctx, tk); const told = say(ctx, tk, '缝合', T.flower, 1200); ctx.bg(told); await ctx.wait(500, tk);
        for (const [i, q] of WOUNDS.entries()) { const petals = plum(q.x, q.y, .34, rand); let k = 0; await ctx.tween(900, t => { while (k < petals.length * t) w.threads.push(petals[k++]); }, tk, t => t); while (k < petals.length) w.threads.push(petals[k++]); ctx.sound.bell(PENTA[3 + i * 2], .05); } await told;
      }, async done(ctx) { healed(enter(ctx, { pic: 'crane', uNight: .25, uWarm: 1 })); } },
      { id: 'sCase', label: '收箭', onPointer: hand, async enter(ctx, tk) {
        const w = healed(enter(ctx, { pic: 'crane', uNight: .25, uWarm: 1, arrows: arrows(1, 0).map(q => ({ ...q, lay: 1 })) })); const told = ctx.caption('收箭', T.case_, tk, 300); await go(ctx, tk, 1900, PERCH(ctx)); await ctx.tween(700, t => { w.uBox = t; for (const q of w.arrows) q.show = t; }, tk); await told; if (ctx.flags.AUTO) await ctx.captionDone(tk); await keepAll(ctx, tk);
        const last = say(ctx, tk, '收箭', T.fly, 1500); ctx.bg(last); await go(ctx, tk, 1800, { uNight: 0, uWarm: .6 }); const { mx, my, uZoom } = w, out = ctx.portrait ? [5.5, -7] : [9, -4.5]; ctx.sound.wind(4, .06, 700); chord(ctx, [293.66, 392, 587.33]); await ctx.tween(5200, t => { const k = t * t; w.uFlap = 1 - .34 * Math.sin(t * TAU * 5) * smooth(t * 5); w.mx = lerp(mx, out[0], k); w.my = lerp(my, out[1], k) - .3 * Math.sin(t * TAU * 5) * smooth(t * 4) * .4; w.uZoom = uZoom * (1 - .45 * k); }, tk, t => t); w.uShow = 0; await last;
      }, async done(ctx) { enter(ctx, { uWarm: .6, uBox: 1, arrows: arrows(1).map(q => ({ ...q, lay: 1, kept: 1, in: true })) }); } },
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        const w = enter(ctx, { uWarm: .6, uBox: 1, arrows: arrows(1).map(q => ({ ...q, lay: 1, kept: 1, in: true })) }); await ctx.tween(1000, t => { w.uBox = 1 - t; for (const q of w.arrows) q.show = 1 - t; }, tk); w.arrows = [];
        const step = async (pic, text, ms) => { const told = say(ctx, tk, '成字', text, 500); ctx.bg(told); await become(ctx, tk, pic, ms); await told; }; await step('arrow', T.arrow, 2200); await step('box', T.box, 2800); await step('full', T.full, 3600); await say(ctx, tk, '成字', T.who, 400); await step('now', T.now, 3000); await ctx.holdGlyph(tk);
      }, async done(ctx) { enter(ctx, { pic: 'now', uWarm: .6 }); } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, w = enter(ctx, { words: true }); if (ink > .01) { ctx.bg(ctx.wait(1300, tk).then(() => ctx.tween(900, t => { stage.glyphAlpha = ink * (1 - t); }, tk))); await become(ctx, tk, 'ink', 2000); await ctx.wait(700, tk); }
        const show = async (word, text, linger) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        ctx.bg((async () => { for (let i = 0; i < 4; i++) { ctx.sound.pluck(65, .14, .3); await ctx.wait(240, tk); ctx.sound.pluck(58, .1, .3); await ctx.wait(700, tk); } })()); ctx.bg(become(ctx, tk, 'pulse', 3200)); await show('医生', T.doctor, 1600);
        ctx.bg(become(ctx, tk, 'herb', 3000)); await show('中医', T.herb, 1600); await go(ctx, tk, 600, { uShow: 0 }); healed(Object.assign(w, { pic: 'crane', shown: 1, threads: [] })); if (!ctx.portrait) Object.assign(w, { uZoom: .92 }); await go(ctx, tk, 900, { uShow: 1 }); chord(ctx, [293.66, 440]); await show('兽医', T.vet, 1500);
      }, async done(ctx) { healed(enter(ctx, { words: true, pic: 'crane' })); } },
      { id: 'sFinale', label: '未病', onPointer: hand, async enter(ctx, tk) {
        const w = healed(enter(ctx, { words: true, pic: 'crane' })); ctx.bg(go(ctx, tk, 4000, { uWarm: .8 })); await say(ctx, tk, '未病', T.end1, 1500); const told = say(ctx, tk, '未病', T.end2, 2200); ctx.bg(told);
        const grow = async (x, y, s) => { const list = plum(x, y, s, rand); let k = 0; await ctx.tween(900, t => { while (k < list.length * t) w.threads.push(list[k++]); }, tk, t => t); while (k < list.length) w.threads.push(list[k++]); ctx.sound.bell(PENTA[(Math.abs(x * 3) | 0) % 8], .05); }; for (const [x, y] of ctx.portrait ? [[-2.8, 2.3], [2.6, 1.9], [.4, 2.9]] : [[-3.9, -1.6], [3.7, .5], [2.2, 1.1]]) await grow(x, y, .4); await told; chord(ctx, [220, 329.63, 440, 587.33]);
        ctx.mode('play'); if (ctx.flags.AUTO) return; ctx.hint(T.playHint); w.tapped = null; ctx.bg((async () => { for (;;) { await ctx.frame(tk); if (!w.tapped) continue; const [x, y] = w.tapped; w.tapped = null; if (w.threads.length < 9000) ctx.bg(grow(x, y, .28 + rand() * .22)); } })());
      } },
    ],
  };
}
