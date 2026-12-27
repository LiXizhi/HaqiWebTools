// 种 (zhǒng / zhòng) — a lotus seed sleeps thirteen centuries under the feet of everyone who planted above it.
import { 禾, 種 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { age, flower, LAYER, leaf, seed, silk, stem, strata, water } from './zhong_lotus_world.mjs';

const T = {
  open1: '一千三百年前，一颗莲子落进了池塘。',
  open2: '别的莲子第二年就发芽了。它没有。它的壳太硬，水进不去。',
  sleep: '那就睡一会儿吧。拖动泥土，陪它睡过一千三百年。',
  reeds: '池塘慢慢干了，长满芦苇。', field: '有人在上面种庄稼。', house: '有人在上面盖房子，娶亲，过年。', road: '后来，立起了电线杆。',
  found: '有一天，挖泥的人挖到了它。又黑又硬，像一粒小石子。',
  rub: '科学家没有扔掉它。他们把硬壳轻轻磨开一点，让水进去。',
  alive: '里面是绿的。它一直活着。',
  grow: '第四天，它醒了。带着它，长到水面上去。',
  bud: '最后一根茎上，举着一个花苞。',
  bloom: '这朵花，和一千三百年前的那些一样。只是它迟到了一会儿。',
  again: '花落了，它又结出莲子。',
  oracle: '先看左边的“禾”。甲骨文画的是一棵庄稼，穗子熟了，垂向一边。',
  seal: '小篆的“種”，是“禾”加上“重”。“重”标出读音。',
  swap: '《说文解字》里，“種”是早种晚熟的谷子，另一个字“穜”，才是种地的“种”。后来，两个字换了位置。',
  now: '今天的“种”，右边换成了笔画少的“中”，还是标读音。',
  name: '它还是一个姓，读作“虫”。北宋守边的名将种师道，就姓这个“种”。',
  write: '左边的“禾”写窄一点，右边“中”的一竖，写在最后。',
  done: '种，先埋下去，再等。',
  noun: '种子，读第三声：很小，却装着一整棵。',
  verb: '种地，读第四声：弯下腰，把它交给土。',
  kinds: '各种各样：每一颗，都长成自己的样子。',
  end1: '《管子》说：“十年之计，莫如树木；终身之计，莫如树人。”',
  end2: '种下去的人，不一定看得到花。可是花会开。',
  sleepHint: '向上拖动泥土，一层一层盖上去', rubHint: '在莲子上来回擦，把硬壳磨开', growHint: '从水底向上拖，画出一根茎', openHint: '点一点花苞，一层一层打开', podHint: '点一点莲蓬，让莲子落下去', playHint: '点一点水面，种下一颗莲子',
  sleepOne: '再睡一层', rubOne: '磨开它', growOne: '长出一根', openOne: '打开一层', podOne: '落下莲子', year0: '第一年', yearA: '第三百年', yearB: '第六百年', yearC: '第九百年', yearD: '第一千三百年',
};
const TITLE = '一千三百年的觉', SUB = '一颗莲子睡过了头，醒来还是开了花。', NOTE = '辽宁普兰店出土的古莲子，有的约一千三百年，至今能发芽，这是真事。它沉睡的经过是想象。古文字为公版摹本。';
const SCENES = [['sOpen', '落水'], ['sSleep', '沉睡'], ['sWake', '醒来'], ['sGrow', '生长'], ['sBloom', '开花'], ['sGlyph', '成字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '种下']];

export const meta = {
  id: 'zhong_seed', glyph: '种', pinyin: 'zhǒng', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_zhong_seed.html',
  theme: { bg: '#e8d6ab', paper: '#fff8e4', accent: '#b5485e', accentHi: '#fff8e4', cinnabar: '#b03a2e', ink: '#3a2b1c' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'xuan', strokeNames: ['撇', '横', '竖', '撇', '点', '竖', '横折', '横', '竖'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#b5485e}#intro .pinyin{color:#3a2b1c;font-style:normal;letter-spacing:.2em}#intro .mean{color:#3a2b1c;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#3a2b1c}.introBottom .meta,body #note{color:#3a2b1c}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#3a2b1c;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #f0e3c4,0 0 5px #f0e3c4,0 0 16px #f0e3c4,0 0 34px #f0e3c4}
.haqi-sub-trans{color:#3a2b1c;text-shadow:0 0 6px #f0e3c4}
body.writing #caption{background:#f0e3c4b0;border:0;border-radius:0}
.startRow #start,#caption #action{color:#3a2b1c;background:#f0e3c4b0;border:1px solid #3a2b1c66;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#b5485e22}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#3a2b1c;border-radius:0}
.startRow #playMode{border-color:#3a2b1c66}#playMode option{color:#3a2b1c;background:#fff8e4}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#3a2b1c66}
#progress li,#progress li.on,#progress li:hover,#brand{color:#3a2b1c;text-shadow:0 0 3px #f0e3c4,0 0 8px #f0e3c4}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#3a2b1c;opacity:.2}#progress li::before,#progress li.done::before{background:#3a2b1c;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#b5485e;box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:#3a2b1c;text-shadow:0 0 10px #f0e3c4,0 0 3px #f0e3c4}#hint span{letter-spacing:.2em}`,
};

const TAU = Math.PI * 2, KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif', DEEP = 9, TOP = -3.1;
const BASE = { camX: 0, camY: -1.4, zoom: 1, years: 0, uPond: 1, uWorld: 1, uDish: 0, uForm: 0, wear: 0, sprout: 0, seedY: .32, seedA: 1, uField: 0, uKinds: 0, uNoun: 0, shape: null, words: false };
const NOTES = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const curve = (x, y, bend, n = 34) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [lerp(0, x, t) + Math.sin(Math.PI * t) * bend, lerp(.2, y, t)]; });
const PLAN = [{ to: [-2.5, -3.35], bend: -.5, kind: 'leaf', size: 1.35 }, { to: [2.35, -4.0], bend: .6, kind: 'leaf', size: 1.15 }, { to: [.25, -5.0], bend: -.25, kind: 'flower', size: 1.15 }];

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [], WHOLE = strokes.map(() => 1);
  const old = live ? { oracle: ancientForm(禾.oracle), seal: ancientForm(種.seal) } : {}, rand = seeded(1300);
  const stones = Array.from({ length: 170 }, () => ({ x: -13 + rand() * 26, y: 1.8 - rand() * 7.4, r: .02 + rand() * .055, a: rand() * 3, c: rand() < .5 })), motes = Array.from({ length: 34 }, () => ({ x: rand(), y: rand(), w: rand() * 6 }));
  let ground = null, card = null;
  const fresh = () => ({ stems: [], open: 0, drop: 0, ripe: 0, left: 9, falling: [], dust: [], garden: [], pull: null, ink: null, tapped: null, word: null, wordA: 0, year: null, yearA: 0, rubbing: false, root: null });
  const initial = () => ({ ...BASE, ...fresh(), begun: false });
  const view = ctx => { const w = ctx.state, { sw, sh } = ctx.camera, tall = ctx.portrait, u = (tall ? Math.min(sw / 7.6, sh / 13) : Math.min(sw / 13, sh / 8.6)) * w.zoom; return { sw, sh, u, x: sw / 2 - w.camX * u, y: sh * (tall ? .42 : .44) - w.camY * u }; };
  const at = (ctx, p) => { const v = view(ctx); return [(p.x - v.x) / v.u, (p.y - v.y) / v.u]; };
  const go = (ctx, tk, ms, to, ez = smooth) => { const w = ctx.state, from = {}; for (const k in to) from[k] = w[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez); };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const chord = (ctx, notes, vol = .04) => { for (const n of notes) ctx.sound.bell(n, vol); };
  const grown = n => PLAN.slice(0, n).map(p => ({ ...p, pts: curve(...p.to, p.bend), grow: 1, unfurl: 1 }));
  const enter = (ctx, more = {}) => { const w = ctx.state; Object.assign(w, BASE, fresh(), { begun: true }, more); return w; };
  const ask = (ctx, hint, label, fn) => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); ctx.action(label, fn); };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); ctx.state.pull = null; };
  const hand = (ctx, ev) => {
    const w = ctx.state, p = ev.screen;
    if (ev.type === 'down' && p) { w.pull = { x: p.x, y: p.y, lx: p.x, ly: p.y, years: w.years }; w.tapped = at(ctx, p); w.ink = at(ctx, p); }
    else if (ev.type === 'move' && w.pull && p) { const d = Math.hypot(p.x - w.pull.lx, p.y - w.pull.ly); w.ink = at(ctx, p); if (w.rubbing) { const [x, y] = w.ink; if (Math.hypot(x, y - w.seedY) < 2.1) { w.rubbed = (w.rubbed || 0) + d / view(ctx).u; } } w.pull.dy = w.pull.y - p.y; w.pull.lx = p.x; w.pull.ly = p.y; }
    else if (ev.type === 'up' || ev.type === 'cancel') { w.pull = null; w.ink = null; }
  };
  const SLEEP = y => ({ years: y, camY: lerp(-1.4, -DEEP * LAYER * .5 - .35, y / DEEP), zoom: lerp(1, .84, y / DEEP) });
  const POND = { years: 0, camY: -2.75, zoom: .86 }, SHOW = tall => ({ camY: tall ? -3.4 : -3.55, zoom: tall ? 1.05 : 1.2 }), DISH = { years: 0, camY: .1, zoom: 1.5, uWorld: 0, uDish: 1, seedY: .1 };

  // ---- painting -------------------------------------------------------------
  function paintScene(ctx, g, t) {
    const w = ctx.state, v = view(ctx), x0 = -v.x / v.u - .5, x1 = (v.sw - v.x) / v.u + .5, bottom = (v.sh - v.y) / v.u + .5; g.save(); g.translate(v.x, v.y); g.scale(v.u, v.u);
    if (w.uWorld > .01) {
      g.save(); g.globalAlpha = w.uWorld; const n = w.years, up = -n * LAYER, pond = w.uPond * (1 - smooth(n / 1.5));
      // Distant hills are only a wash; the silk itself is the sky.
      for (const [k, y, a] of [[1, -1.5, .10], [2, -.95, .15]]) { g.globalAlpha = w.uWorld * a; g.fillStyle = '#4f7f78'; g.beginPath(); g.moveTo(x0, up + (pond > .5 ? TOP : 0)); for (let x = x0; x <= x1; x += .3) g.lineTo(x, up + (TOP * pond) + y * .75 - .55 * Math.sin(x * .33 * k + k * 2) - .2 * Math.sin(x * .9 + k)); g.lineTo(x1, up + 1); g.lineTo(x0, up + 1); g.fill(); } g.globalAlpha = w.uWorld;
      for (const [k, a, b] of [[1, .9, 3.2], [2, 3.0, 5.4], [3, 5.2, 7.6], [4, 7.3, 99]]) { const al = smooth((n - a) / .5) * (1 - smooth((n - b) / .5)); if (al > .01) { g.save(); g.globalAlpha = al; g.translate(0, up + .12); age(g, k, t); g.restore(); } }
      strata(g, n, x0, x1, bottom, stones); if (w.uField > .01) { g.save(); g.globalAlpha = w.uField; age(g, 2, t); g.restore(); } g.restore();
      if (w.seedA > .01) seed(g, 0, w.seedY, .34, { turn: .3, alpha: w.seedA * w.uWorld });
      for (const s of w.stems) { const e = stem(g, s.pts, s.grow, s.kind === 'flower' ? .11 : .09); s.end = e; } if (pond > .01) water(g, x0, x1, TOP, .05, t, pond * w.uWorld);
      const sway = i => .05 * Math.sin(t * .9 + i * 2);
      for (const p of w.garden) { const k = smooth(p.t), y = lerp(.1, p.y, k); stem(g, curve(0, 0, 0, 2).map((_, i) => [p.x + Math.sin(i) * .06, lerp(.1, y, i / 2)]), 1, .06); if (k > .5) { const o = (k - .5) * 2; if (p.kind) flower(g, p.x, y + .1, p.s, { open: o }); else leaf(g, p.x, y, p.s * 1.2, { open: o, tilt: sway(p.x), hue: p.x > 0 ? 1 : 0 }); } }
      w.stems.forEach((s, i) => { if (s.grow < .12) return; const [x, y] = s.end; if (s.kind === 'leaf') leaf(g, x, y, s.size * lerp(.3, 1, smooth(s.unfurl)), { open: s.unfurl, tilt: sway(i) + (x < 0 ? -.06 : .06), hue: i }); else flower(g, x, y + .12, s.size * lerp(.35, 1, smooth(s.unfurl)), { open: w.open, drop: w.drop, ripe: w.ripe, left: w.left }); });
      for (const f of w.falling) seed(g, f.x, lerp(f.y, .3, f.t * f.t), .26, { turn: f.t * 5 + f.x });
    }
    if (w.uDish > .01) {
      g.save(); g.globalAlpha = w.uDish; const Y = w.seedY; g.fillStyle = '#6b4c2a33'; g.beginPath(); g.ellipse(.12, Y + .3, 2.55, 2.0, 0, 0, TAU); g.fill(); for (const [rx, ry, c] of [[2.5, 1.92, '#f7f3e6'], [2.28, 1.72, '#e7ecdf'], [2.2, 1.65, '#d4e4da']]) { g.fillStyle = c; g.beginPath(); g.ellipse(0, Y, rx, ry, 0, 0, TAU); g.fill(); } g.strokeStyle = '#4a6f9c'; g.lineWidth = .03; for (const r of [2.4, 2.33]) { g.beginPath(); g.ellipse(0, Y, r, r * .765, 0, 0, TAU); g.stroke(); } for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; g.beginPath(); g.arc(Math.cos(a) * 2.365, Y + Math.sin(a) * 1.81, .03, 0, TAU); g.fillStyle = '#4a6f9c'; g.fill(); }
      g.strokeStyle = '#8fb3ab88'; g.lineWidth = .014; for (let k = 0; k < 3; k++) { const r = (t * .16 + k / 3) % 1; g.globalAlpha = w.uDish * (1 - r) * smooth(w.wear * 3 - 2); g.beginPath(); g.ellipse(0, Y, .8 + r * 1.3, .55 + r * 1.05, 0, 0, TAU); g.stroke(); } g.globalAlpha = w.uDish; seed(g, 0, Y, 1.25, { wear: w.wear, sprout: w.sprout }); for (const d of w.dust) { g.globalAlpha = w.uDish * (1 - d.t); g.fillStyle = '#5a4130'; g.beginPath(); g.arc(d.x + d.vx * d.t, Y + d.y + d.vy * d.t + d.t * d.t * .5, .03, 0, TAU); g.fill(); } g.restore();
    }
    if (w.uNoun > .01) { g.save(); g.globalAlpha = w.uNoun; seed(g, 0, w.camY, 1.5, { wear: 1 }); g.restore(); }
    if (w.uKinds > .01) { g.save(); const k = w.uKinds, gy = w.camY + 1.5, each = (x0, i, fn) => { const x = x0 * .84 - (ctx.portrait ? 0 : .35); const p = smooth(k * 2.2 - i * .28); if (p < .01) return; g.save(); g.translate(x, gy); g.scale(p, p); fn(); g.restore(); }, f = ctx.portrait ? .56 : 1;
      each(-4.3 * f, 0, () => { g.scale(f, f); for (const d of [-.3, 0, .3]) stem(g, curve(d, -2.0, d * .4, 8).map(q => [q[0], q[1] - .2]), 1, .05); g.fillStyle = '#d8b04e'; for (const d of [-.3, 0, .3]) for (let j = 0; j < 7; j++) { g.beginPath(); g.ellipse(d + (j % 2 ? .07 : -.07) + .03 * j, -2.5 + j * .11, .05, .1, .4, 0, TAU); g.fill(); } }); each(-1.5 * f, 1, () => { g.scale(f, f); stem(g, curve(0, -1.7, .2, 10), 1, .08); leaf(g, 0, -1.7, 1.15); }); each(1.45 * f, 2, () => { g.scale(f, f); stem(g, curve(0, -1.6, -.15, 10), 1, .09); flower(g, 0, -1.5, 1.05, { open: 1 }); }); each(4.2 * f, 3, () => { g.scale(f * 1.35, f * 1.35); g.strokeStyle = '#5a4632'; g.lineWidth = .11; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -1.2); g.stroke(); for (const [a, b, r] of [[-.4, -1.2, .42], [.4, -1.25, .44], [0, -1.65, .5]]) { g.fillStyle = '#5f8f62'; g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); g.strokeStyle = '#2f5a45'; g.lineWidth = .02; g.stroke(); } for (const [a, b] of [[-.5, -1.1], [.1, -1.5], [.5, -1.3], [-.15, -1.85]]) { g.fillStyle = '#d2603e'; g.beginPath(); g.arc(a, b, .09, 0, TAU); g.fill(); } }); g.strokeStyle = '#7d5f3c'; g.lineWidth = .025; g.globalAlpha = k; g.beginPath(); g.moveTo(-6 * f, gy); g.quadraticCurveTo(0, gy + .12, 6 * f, gy); g.stroke(); g.restore(); }
    g.restore();
  }
  const frame = camera => { const { sw, sh, portrait } = camera; return { sw, sh, x: sw * .5, y: sh * (portrait ? .4 : .42), s: Math.min(sw * .72, sh * .56) }; };
  // Letterforms are laid on in malachite, darker where the brush rested.
  function paintForm(ctx, g, dpr) {
    const w = ctx.state; if (!w.shape || w.uForm < .01) return; card ||= document.createElement('canvas'); const f = frame(ctx.camera), K = card.getContext('2d'), W = Math.round(f.sw * dpr), H = Math.round(f.sh * dpr); if (card.width !== W || card.height !== H) { card.width = W; card.height = H; } K.setTransform(1, 0, 0, 1, 0, 0); K.globalCompositeOperation = 'source-over'; K.globalAlpha = 1; K.clearRect(0, 0, W, H); K.scale(dpr, dpr);
    const gl = ctx.writeStage?.gl, on = w.shape === 'ink' && gl; let s = on ? gl.s : f.s / 100, x = on ? gl.cx : f.x, y = on ? gl.cy : f.y; if (w.shape === 'intro') { s = Math.min(f.sw * .54, f.sh * (ctx.portrait ? .32 : .45)) / 100; x = f.sw / 2; y = f.sh * (ctx.portrait ? .2 : .13) + 50 * s; }
    if (old[w.shape]) drawAncient(K, old[w.shape], x, y, f.s, '#2f6656', { reveal: w.uForm }); else { K.save(); K.translate(x, y); K.scale(s, s); K.translate(-50, -50); drawMmahGlyph(K, paths, dense, w.shape === 'intro' ? w.intro : WHOLE.map((_, i) => clamp(w.uForm * WHOLE.length - i)), { ghostAlpha: 0, inkColor: '#2f6656', ghostColor: '#2f6656' }); K.restore(); }
    K.globalCompositeOperation = 'source-atop'; const q = K.createLinearGradient(x - s * 50, y - s * 50, x + s * 50, y + s * 50); q.addColorStop(0, '#5f9a78'); q.addColorStop(.5, '#2f6656'); q.addColorStop(1, '#1f4d5a'); K.fillStyle = q; K.fillRect(0, 0, f.sw, f.sh); K.globalAlpha = .28; K.drawImage(ground, 0, 0, Math.max(f.sw, f.sh), Math.max(f.sw, f.sh)); K.globalAlpha = 1; g.globalAlpha = (on ? .26 : 1) * smooth(w.uForm * 4) * (w.fade ?? 1); g.drawImage(card, 0, 0, f.sw, f.sh); g.globalAlpha = 1;
  }
  function paintWords(ctx, g) {
    const w = ctx.state, { sw, sh } = ctx.camera, tall = ctx.portrait; g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#f0e3c4'; g.shadowBlur = 12;
    if (w.word && w.wordA > .01) { const z = tall ? sw * .1 : Math.min(sw * .05, sh * .085), n = w.word.length, x = tall ? sw / 2 - z * .65 * (n - 1) : sw * .92, y = tall ? sh * .7 : sh * (n > 2 ? .24 : .34); g.font = `${z}px ${KAI}`; g.globalAlpha = w.wordA; [...w.word].forEach((c, i) => { g.fillStyle = c === '种' ? '#b5485e' : '#3a2b1c'; g.fillText(c, tall ? x + i * z * 1.3 : x, tall ? y : y + i * z * 1.3); }); }
    if (w.year && w.yearA > .01) { const z = Math.min(sw * .062, sh * .07); g.font = `${z}px ${KAI}`; g.globalAlpha = w.yearA; g.fillStyle = '#3a2b1c'; g.fillText(w.year, sw / 2, sh * (tall ? .13 : .15)); } g.restore();
  }
  const become = async (ctx, tk, shape, ms = 2400) => { const w = ctx.state; if (w.shape && w.uForm > .02) { await ctx.tween(700, t => { w.fade = 1 - t; }, tk); } Object.assign(w, { shape, uForm: 0, fade: 1 }); ctx.sound.wind(ms / 1000, .02, 900); await go(ctx, tk, ms, { uForm: 1 }, t => t); };
  const stamped = async (ctx, tk, text) => { const w = ctx.state; w.year = text; ctx.sound.pluck(98, .09, 1.6); await ctx.tween(500, t => { w.yearA = t; }, tk); };
  const raise = async (ctx, tk, i, auto) => {
    const w = ctx.state, plan = PLAN[i], goal = plan.to[1]; let ask_ = auto; const s = { ...plan, pts: [[0, .2]], grow: 1, unfurl: 0 }; w.stems.push(s); ask(ctx, T.growHint, T.growOne, () => { ask_ = true; }); w.ink = null; let note = 0;
    if (i) ctx.sound.pluck(NOTES[i], .05, 1);
    for (;;) {
      const dt = (await ctx.frame(tk)) ?? 50; if (ask_) break; if (!w.ink) continue; const h = s.pts[s.pts.length - 1], dx = w.ink[0] - h[0], dy = w.ink[1] - h[1], d = Math.hypot(dx, dy); if (d < .1 || dy > .25) continue;
      const step = Math.min(d, dt * .0042); s.pts.push([clamp(h[0] + dx / d * step, -5, 5), Math.min(h[1] + dy / d * step, h[1] + .004)]); if (-h[1] > note) { note += .6; ctx.sound.pluck(NOTES[(note / .6 | 0) % 8], .035, .7); } if (h[1] < goal) break;
    }
    rest(ctx); if (ask_) { const h = s.pts[s.pts.length - 1], rest_ = curve(...plan.to, plan.bend).filter(p => p[1] < h[1] - .1).map((p, k, a) => { const e = 1 - k / a.length; return [p[0] + (h[0] - (a[0]?.[0] ?? 0)) * e, p[1]]; }), n0 = s.pts.length; s.pts = [...s.pts, ...rest_]; s.grow = n0 / s.pts.length; const from = s.grow; await ctx.tween(1700, t => { s.grow = lerp(from, 1, t); }, tk); }
    ctx.sound.bell(NOTES[3 + i * 2], .05); await ctx.tween(1300, t => { s.unfurl = t; }, tk);
  };

  return {
    ...meta, seed: 1300,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { ground ||= live ? silk(seeded(7)) : null; return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    draw(ctx, clock) {
      if (!live) return; const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, stage = ctx.writeStage, intro = !w.begun && !stage.entered, t = 20 + (ctx.flags.reduceMotion ? 0 : clock / 1000);
      if (intro) { w.intro = [...WHOLE]; if (!ctx.flags.reduceMotion && clock < ctx.penTiming.duration) ctx.penTiming.sample(clock, w.intro); Object.assign(w, { shape: 'intro', uForm: 1, uWorld: 0 }); }
      if (stage.gl) { stage.boardAlpha = 0; const c = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: c.x, cy: c.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) Object.assign(w, BASE, { shape: 'ink', uForm: 1, uWorld: 0, fade: 1 }); }
      const z = Math.max(sw, sh); g.drawImage(ground, 0, 0, z, z); paintScene(ctx, g, t); paintForm(ctx, g, Math.min(dpr, 2)); g.save(); g.fillStyle = '#fff6d0'; for (const m of motes) { g.globalAlpha = .35 + .3 * Math.sin(t + m.w); g.beginPath(); g.arc((m.x + Math.sin(t * .1 + m.w) * .03) * sw, ((m.y - t * .004 + 1) % 1) * sh, 1.4, 0, 7); g.fill(); } g.restore(); paintWords(ctx, g);
      const q = g.createLinearGradient(0, sh * .74, 0, sh); q.addColorStop(0, '#f0e3c400'); q.addColorStop(.55, '#f0e3c4c8'); q.addColorStop(1, '#f0e3c4f2'); g.fillStyle = q; g.fillRect(0, sh * .74, sw, sh * .26); const u = g.createLinearGradient(0, 0, 0, sh * .12); u.addColorStop(0, '#f0e3c4e0'); u.addColorStop(1, '#f0e3c400'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .12);
    },
    scenes: [
      { id: 'sOpen', label: '落水', async enter(ctx, tk) {
        const w = enter(ctx, { ...SHOW(ctx.portrait), seedA: 0, stems: grown(3), drop: 1, open: 1, ripe: 1 }); ctx.sound.water(.6, .04); await ctx.wait(900, tk); const told = say(ctx, tk, '落水', T.open1, 900); ctx.bg(told); await ctx.wait(900, tk);
        w.left = 8; const f = { x: .25, y: -5.1, t: 0 }; w.falling.push(f); ctx.bg(go(ctx, tk, 3600, { camY: -1.4, zoom: 1.25 })); ctx.bg(ctx.wait(850, tk).then(() => ctx.sound.water(.6, .08))); await ctx.tween(2600, t => { f.t = t; f.x = .25 * (1 - t); }, tk, t => t); w.falling = []; w.seedA = 1; ctx.sound.pluck(110, .08, 1.2); await told; ctx.bg(go(ctx, tk, 4000, { camY: -1.0, zoom: 1.35 })); await say(ctx, tk, '落水', T.open2, 900);
      } },
      { id: 'sSleep', label: '沉睡', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { stems: grown(3), drop: 1, open: 1, ripe: 1, left: 8, camY: -1.0, zoom: 1.35 }), auto = ctx.flags.AUTO; ctx.bg(ctx.tween(2600, t => { w.stems.forEach(s => { s.grow = 1 - t; s.unfurl = 1 - t; }); }, tk).then(() => { w.stems = []; })); await ctx.caption('沉睡', T.sleep, tk, 300); if (auto) await ctx.captionDone(tk); await go(ctx, tk, 1200, { camY: -1.4, zoom: 1 }); await stamped(ctx, tk, T.year0);
        const stops = [[2.1, T.reeds, T.yearA], [4.2, T.field, T.yearB], [6.3, T.house, T.yearC], [DEEP, T.road, T.yearD]]; let help = auto, k = 0, base = 0, want = 0, heard = 0, told = false; const offer = () => ask(ctx, T.sleepHint, T.sleepOne, () => { help = true; }); offer();
        while (k < stops.length) {
          const dt = (await ctx.frame(tk)) ?? 50; if (help) want = Math.min(stops[k][0], want + dt * (auto ? .00085 : .0012) / ctx.flags.FAST); else if (w.pull) { const move = (w.pull.dy || 0) - (w.pull.used || 0); if (Math.abs(move) > .5) { w.pull.used = w.pull.dy || 0; want = clamp(want + Math.max(0, move) / (view(ctx).u * 1.25), base, stops[k][0]); } }
          Object.assign(w, SLEEP(lerp(w.years, want, .2))); if (w.years > heard + .5) { heard += .5; ctx.sound.wind(.4, .04, 420); } if (!told && stops[k][0] - w.years < 1.25) { told = true; ctx.bg(stamped(ctx, tk, stops[k][2])); ctx.bg(ctx.caption('沉睡', stops[k][1], tk, 200)); } if (stops[k][0] - w.years > .06) continue;
          Object.assign(w, SLEEP(stops[k][0])); base = want = stops[k][0]; help = auto; told = false; if (auto) await ctx.captionDone(tk); else await ctx.wait(900, tk); k++; if (k < stops.length) offer();
        }
        rest(ctx); await ctx.captionDone(tk); await ctx.tween(500, t => { w.yearA = 1 - t; }, tk);
      }, async done(ctx) { enter(ctx, SLEEP(DEEP)); } },
      { id: 'sWake', label: '醒来', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, SLEEP(DEEP)), auto = ctx.flags.AUTO; let help = auto; const told = say(ctx, tk, '醒来', T.found, 700); ctx.bg(told); ctx.sound.stamp(); await go(ctx, tk, 2600, { camY: .32, zoom: 2.6 }); await told; Object.assign(w, { seedY: .32 }); await go(ctx, tk, 1100, { uWorld: 0, uDish: 1, zoom: 1.35, camY: .4 }); await ctx.caption('醒来', T.rub, tk, 300); if (auto) await ctx.captionDone(tk); w.rubbing = true; w.rubbed = 0; ask(ctx, T.rubHint, T.rubOne, () => { help = true; ctx.action(null); }); let heard = 0;
        while (w.wear < 1) { const dt = (await ctx.frame(tk)) ?? 50; const add = help ? dt / (2400 * ctx.flags.FAST) : (w.rubbed || 0) * .045; w.rubbed = 0; if (add <= 0) continue; w.wear = Math.min(1, w.wear + add); for (let i = 0; i < 2 && w.dust.length < 40; i++) { const a = rand() * TAU; w.dust.push({ x: .25 + Math.cos(a) * .4, y: Math.sin(a) * .3, vx: (rand() - .5) * 1.6, vy: -rand() * .7, t: 0 }); } if (w.wear > heard + .1) { heard += .1; ctx.sound.wind(.22, .07, 3200); } }
        w.rubbing = false; rest(ctx); chord(ctx, [261.63, 392], .05); await say(ctx, tk, '醒来', T.alive, 1300);
      }, async done(ctx) { enter(ctx, { uWorld: 0, uDish: 1, wear: 1, zoom: 1.35, camY: .4 }); }, update(ctx, dt) { const w = ctx.state; for (const d of w.dust) d.t += dt / 900; w.dust = w.dust.filter(d => d.t < 1); } },
      { id: 'sGrow', label: '生长', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, { uWorld: 0, uDish: 1, wear: 1, zoom: 1.35, camY: .4 }); const auto = ctx.flags.AUTO; await ctx.caption('生长', T.grow, tk, 300); ctx.sound.water(.6, .05); await go(ctx, tk, 2400, { sprout: 1 }); if (auto) await ctx.captionDone(tk); await go(ctx, tk, 1500, { ...POND, uWorld: 1, uDish: 0 }); for (const i of [0, 1, 2]) await raise(ctx, tk, i, auto); await say(ctx, tk, '生长', T.bud, 700);
      }, async done(ctx) { enter(ctx, { ...POND, stems: grown(3) }); } },
      { id: 'sBloom', label: '开花', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { ...POND, stems: ctx.state.stems.length === 3 ? ctx.state.stems : grown(3) }), auto = ctx.flags.AUTO; let help = auto; const head = w.stems[2].pts[w.stems[2].pts.length - 1]; await go(ctx, tk, 1900, SHOW(ctx.portrait)); w.tapped = null;
        for (let k = 1; k <= 4; k++) { ask(ctx, T.openHint, T.openOne, () => { help = true; }); while (!help) { await ctx.frame(tk); if (w.tapped) { const [x, y] = w.tapped; w.tapped = null; if (Math.hypot(x - head[0], y - head[1] + .6) < 2.2) break; } } help = auto; ctx.sound.bell(NOTES[k + 2], .06); await go(ctx, tk, auto ? 1200 : 800, { open: k / 4 }); }
        rest(ctx); chord(ctx, [261.63, 329.63, 392, 523.25]); await say(ctx, tk, '开花', T.bloom, 1800); ctx.sound.wind(3, .03, 700); const told = say(ctx, tk, '开花', T.again, 600); ctx.bg(told); await go(ctx, tk, 3400, { drop: 1, ripe: 1 }, t => t); await told; help = auto; w.tapped = null;
        for (let left = 9; left > 0;) { ask(ctx, T.podHint, T.podOne, () => { help = true; }); while (!help) { await ctx.frame(tk); if (w.tapped) { const [x, y] = w.tapped; w.tapped = null; if (Math.hypot(x - head[0], y - head[1]) < 1.6) break; } } help = auto; for (let j = 0; j < 3; j++) { left--; w.left = left; const f = { x: head[0], y: head[1] - .1, t: 0 }, to = -3.6 + left * .9; w.falling.push(f); ctx.sound.pluck(NOTES[left % 8], .06, .9); ctx.bg(ctx.tween(1500, t => { f.t = t; f.x = lerp(head[0], to, t); }, tk, t => t).then(() => ctx.sound.water(.25, .03))); await ctx.wait(150, tk); } await ctx.wait(auto ? 500 : 150, tk); }
        rest(ctx); ctx.bg(go(ctx, tk, 2200, POND)); await ctx.wait(1700, tk);
      }, async done(ctx) { enter(ctx, { ...POND, stems: grown(3), open: 1, drop: 1, ripe: 1, left: 0 }); } },
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        enter(ctx, { ...POND, stems: grown(3), open: 1, drop: 1, ripe: 1, left: 0 }); await go(ctx, tk, 1200, { uWorld: 0 }); Object.assign(ctx.state, { stems: [] });
        await ctx.caption('成字', T.oracle, tk, 400); await become(ctx, tk, 'oracle'); await ctx.captionDone(tk); await become(ctx, tk, 'seal'); void ctx.speak(); await say(ctx, tk, '成字', T.seal, 400); await say(ctx, tk, '成字', T.swap, 400); await become(ctx, tk, 'now'); await say(ctx, tk, '成字', T.now, 400); await say(ctx, tk, '成字', T.name, 300); await ctx.holdGlyph(tk);
      }, async done(ctx) { enter(ctx, { shape: 'now', uForm: 1, uWorld: 0 }); } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, w = enter(ctx, { words: true, shape: 'ink', uForm: 1, uWorld: 0, seedA: 0 }); ctx.bg(ctx.tween(700, t => { stage.glyphAlpha = ink * (1 - t); }, tk)); await ctx.tween(900, t => { w.fade = 1 - t; }, tk); w.shape = null; w.fade = 1;
        const show = async (word, text, linger) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        ctx.sound.pluck(196, .08, 2); ctx.bg(go(ctx, tk, 1200, { uNoun: 1 })); await show('种子', T.noun, 1000); Object.assign(w, { uPond: 0 }); ctx.bg(go(ctx, tk, 1400, { uNoun: 0, uWorld: 1, uField: 1, camY: -.75, zoom: 1.35 })); ctx.sound.wind(4, .03, 700); await show('种地', T.verb, 1200); ctx.bg(go(ctx, tk, 1000, { uWorld: 0, uField: 0 })); await ctx.wait(700, tk); w.zoom = 1; ctx.bg(go(ctx, tk, 3600, { uKinds: 1 }, t => t)); for (const i of [0, 1, 2, 3]) ctx.bg(ctx.wait(300 + i * 480, tk).then(() => ctx.sound.bell(NOTES[i * 2], .04))); await show('各种各样', T.kinds, 1900); await go(ctx, tk, 700, { uKinds: 0 });
      }, async done(ctx) { enter(ctx, { words: true, uWorld: 0 }); } },
      { id: 'sFinale', label: '种下', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { ...POND, words: true, uWorld: 0, seedA: 0 }), plant = x => { const p = { x, y: -3.3 - rand() * 1.5, s: .55 + rand() * .3, kind: w.garden.length % 3 !== 1, t: 0 }, f = { x, y: -5.5, t: 0 }; w.garden.push(p); if (w.garden.length > 16) w.garden.shift(); w.falling.push(f); ctx.bg(ctx.tween(900, t => { f.t = t; }, tk, t => t).then(async () => { w.falling = w.falling.filter(q => q !== f); ctx.sound.water(.35, .05); await ctx.tween(2800, t => { p.t = t; }, tk); ctx.sound.bell(NOTES[w.garden.length % 8], .04); })); };
        await go(ctx, tk, 1500, { uWorld: 1 }); const told = say(ctx, tk, '种下', T.end1, 1400); ctx.bg(told); for (const x of ctx.portrait ? [-2.4, 1.1, 2.7, -.8] : [-4.2, 1.6, -1.5, 4.4, -2.9, 3.0]) { plant(x); await ctx.wait(650, tk); } await told; await say(ctx, tk, '种下', T.end2, 1800); chord(ctx, [196, 293.66, 392, 523.25]);
        ctx.mode('play'); if (ctx.flags.AUTO) return; ctx.hint(T.playHint); w.tapped = null; ctx.bg((async () => { for (;;) { await ctx.frame(tk); if (!w.tapped) continue; const [x] = w.tapped; w.tapped = null; plant(clamp(x, -7, 7)); } })());
      } },
    ],
  };
}
