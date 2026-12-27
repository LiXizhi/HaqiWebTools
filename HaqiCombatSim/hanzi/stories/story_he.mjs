// 和 (hé) — five leaks, five unlike bowls, one rainy night that turns into music.
import { 和, 龢 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { createBowlWorld, CURVE, LAYOUT } from './he_bowl_world.mjs';

const T = {
  open1: '雨下了三天，屋顶漏了五处。',
  open2: '家里有五口人，每人拿出自己的碗来接水。五只碗，没有两只一样。',
  noise: '叮，咚，嗒。你响你的，我响我的。一家人谁也睡不着。',
  same: '弟弟说：“让它们都一样，就不吵了。”',
  one: '水一样高了。五只碗，只剩一个声音：叮，叮，叮，叮。',
  worse: '更睡不着了。《国语》里早就说过：“声一无听。”只有一个声音，就没有什么好听的。',
  tune: '孩子蹲下来，一只一只重新调。不用一样，只要合得来。',
  song: '听，雨在唱歌。',
  sleep: '爷爷先睡着了，然后是弟弟。雨还在下，没有人嫌它吵。',
  moon: '后来雨停了。漏过雨的五个地方，漏下了五片月光。',
  moons: '五只碗，还是五个样子。每一只里，都有一个月亮。',
  pipes: '“和”有个更古老的写法：“龢”。左边的“龠”，画的是编在一起的竹管，一种能吹的乐器。右边的“禾”，标出读音。',
  sheng: '古时候还有一种小笙，名字就叫“和”。《尔雅》说：“大笙谓之巢，小者谓之和。”',
  seal: '小篆的“和”，从“口”，“禾”声。《说文解字》说：“和，相应也。”一个声音响起，另一个声音回答它。',
  now: '今天的“和”，“禾”在左，“口”在右。',
  write: '先写左边的“禾”，最后一笔写成点，给“口”让出地方。',
  done: '和，各有各的声音，合成一首歌。',
  chord: '和声：两圈水波碰到一起，谁也没有挡住谁。',
  mend: '和好：碗裂了，锔上铜钉，还能盛水。',
  mild: '温和：不烫，也不凉，刚刚好。',
  end1: '《论语》说：“君子和而不同。”',
  end2: '和，不是变得一样。是不一样，也能在一起。',
  hearHint: '点一点每只碗，听听它的声音', holdHint: '按住不放，把五只碗添成一样高', tuneHint: '在碗上拖动：往上添水，往下舀水，让水面碰到金线', playHint: '点一点碗，奏你自己的雨夜',
  hear: '听一只', fillAll: '添成一样', tuneOne: '调好一只',
};
const TITLE = '五只碗', SUB = '屋顶漏了五处，叮咚响了一夜。', NOTE = '故事是虚构的。没有找到可靠的甲骨文“和”，所以没有放。古文字为公版摹本。';
const SCENES = [['sOpen', '漏雨'], ['sNoise', '各响'], ['sSame', '一样'], ['sTune', '调音'], ['sMoon', '月光'], ['sGlyph', '成字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '不同']];

export const meta = {
  id: 'he', glyph: '和', pinyin: 'hé', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_he.html',
  theme: { bg: '#0e1413', paper: '#f4ecd8', accent: '#d9b26a', accentHi: '#f4ecd8', cinnabar: '#b5532f', ink: '#151c1a' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'silk', strokeNames: ['撇', '横', '竖', '撇', '点', '竖', '横折', '横'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#d9b26a}#intro .pinyin{color:#f4ecd8;font-style:normal;letter-spacing:.2em}#intro .mean{color:#f4ecd8;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#e2d8c0}.introBottom .meta,body #note{color:#b8ae98}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#fbf4e2;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #0e1413,0 0 5px #0e1413,0 0 16px #0e1413,0 0 34px #0e1413}
.haqi-sub-trans{color:#efe6d6;text-shadow:0 0 6px #0e1413}
body.writing #caption{background:#0e1413cc;border:0;border-radius:0}
.startRow #start,#caption #action{color:#fbf4e2;background:#0e141355;border:1px solid #f4ecd899;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#d9b26a44}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#f4ecd8;border-radius:0}
.startRow #playMode{border-color:#f4ecd855}#playMode option{color:#151c1a;background:#f4ecd8}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#f4ecd888}
#progress li,#progress li.on,#progress li:hover,#brand{color:#f4ecd8;text-shadow:0 0 3px #0e1413,0 0 8px #0e1413}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#f4ecd8;opacity:.2}#progress li::before,#progress li.done::before{background:#f4ecd8;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#d9b26a;box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:#fbf4e2;text-shadow:0 0 10px #0e1413,0 0 3px #0e1413}#hint span{letter-spacing:.2em}`,
};

const TAU = Math.PI * 2, KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif';
const GOAL = [.62, .40, .52, .34, .70], RAW = [.30, .66, .26, .62, .38], PITCH = [293.66, 440, 587.33, 659.25, 392];
// One bar of sixteen: every bowl keeps its own place.
const SCORE = [[0, 8], [4, 11], [6, 14], [10], [2, 12]], STEP = 250, FALL = 420;
const BASE = { zoom: 1, panX: 0, panY: 0, uLamp: 1, uMoon: 0, uRain: 1, uForm: 0, uGap: 0, uStaple: 0, uWarm: 0, uDuo: 0, shape: null, words: false };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [], WHOLE = strokes.map(() => 1);
  const old = live ? { pipes: ancientForm(龢.bronze), seal: ancientForm(和.seal) } : {}, rand = seeded(419);
  let world = null;
  const rack = (fills = RAW) => fills.map((fill, i) => ({ fill, goal: GOAL[i], mark: 0, sing: 0, show: 1, rings: [9, 9, 9], next: 400 + i * 530, drops: [] }));
  const fresh = () => ({ mode: 'off', same: 0, beat: 0, step: -1, free: [], held: null, down: null, holding: false, tapped: null, word: null, wordA: 0 });
  const initial = () => ({ ...BASE, ...fresh(), bowls: rack(), uTime: 0, begun: false });
  const spots = ctx => LAYOUT[ctx.portrait ? 'tall' : 'wide'];
  const view = ctx => { const w = ctx.state, { sw, sh } = ctx.camera, tall = ctx.portrait, u = (tall ? Math.min(sw / 6.6, sh / 13.6) : Math.min(sw / 12.2, sh / 9.3)) * w.zoom; return { sw, sh, u, x: sw / 2 - w.panX * u, y: sh * (tall ? .39 : .43) + w.panY * u }; };
  const tone = (w, i) => { const b = w.bowls[i]; return lerp(PITCH[i] * 2 ** ((b.goal - b.fill) * 1.5), 392, w.same); };
  const ring = (ctx, i, vol = .06) => { const w = ctx.state, b = w.bowls[i]; b.rings = [0, b.rings[0], b.rings[1]]; ctx.sound.bell(tone(w, i), vol); ctx.sound.pluck(tone(w, i) * 2.76, vol * .16, .16); };

  const go = (ctx, tk, ms, to, ez = smooth) => { const w = ctx.state, from = {}; for (const k in to) from[k] = w[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez); };
  const fills = (ctx, tk, ms, to) => { const w = ctx.state, from = w.bowls.map(b => b.fill); return ctx.tween(ms, t => w.bowls.forEach((b, i) => { if (to[i] !== null) b.fill = lerp(from[i], to[i], t); }), tk); };
  const each = (ctx, tk, ms, key, to) => { const w = ctx.state, from = w.bowls.map(b => b[key]); return ctx.tween(ms, t => w.bowls.forEach((b, i) => { b[key] = lerp(from[i], Array.isArray(to) ? to[i] : to, t); }), tk); };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const enter = (ctx, more = {}, level = RAW, mode = 'off') => { const w = ctx.state; Object.assign(w, BASE, fresh(), { begun: true, bowls: rack(level), mode }, more); return w; };
  const ask = (ctx, hint, label, fn) => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); ctx.action(label, fn); };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); ctx.state.held = null; ctx.state.holding = false; };

  const hit = (ctx, p) => { const v = view(ctx), x = (p.x - v.x) / v.u, y = (v.y - p.y) / v.u; let best = -1, near = 1.18; spots(ctx).forEach(([a, b, r], i) => { const d = Math.hypot(x - a, y - b) / r; if (d < near) { near = d; best = i; } }); return best; };
  const hand = (ctx, ev) => {
    const w = ctx.state, p = ev.screen;
    if (ev.type === 'down' && p) { w.holding = true; const i = hit(ctx, p); w.tapped = i; if (i >= 0 && w.free.includes(i)) { w.held = { i, y: p.y, fill: w.bowls[i].fill, heard: 0 }; ring(ctx, i); } }
    else if (ev.type === 'move' && w.held && p) { const h = w.held, b = w.bowls[h.i]; b.fill = clamp(h.fill + (h.y - p.y) / (view(ctx).u * spots(ctx)[h.i][2]) * .42, .08, .9); if (Math.abs(b.fill - h.heard) > .05) { h.heard = b.fill; ring(ctx, h.i, .05); } }
    else if (ev.type === 'up' || ev.type === 'cancel') { w.held = null; w.holding = false; }
  };
  const BIG = tall => ({ zoom: tall ? 1.98 : 2.42, panX: 0, panY: tall ? .35 : .2 });

  // Keep the bowl centred under whatever is being written, and wide enough to hold it.
  const cradle = (ctx, x, y, size, ease) => {
    const w = ctx.state, [bx, by, r] = spots(ctx)[0], base = view(ctx).u / w.zoom, zoom = Math.max(BIG(ctx.portrait).zoom, size * .66 / (r * base)), u = base * zoom, { sw, sh } = ctx.camera;
    const to = { zoom, panX: bx - (x - sw / 2) / u, panY: by + (y - sh * (ctx.portrait ? .39 : .43)) / u }; for (const k in to) w[k] = lerp(w[k], to[k], ease);
  };
  // Rain keeps falling whatever the story is doing: loose at first, then in time.
  function rain(ctx, dt) {
    const w = ctx.state, was = w.beat; w.beat += dt;
    w.bowls.forEach((b, i) => {
      b.echo = Math.min(9, (b.echo ?? 9) + dt / 1000); b.rings = b.rings.map(t => Math.min(9, t + dt / 1000)); b.sing = lerp(b.sing, w.mode === 'song' ? .5 : w.mode === 'join' && !w.free.includes(i) ? .42 : 0, .03);
      for (const d of b.drops) d.t += dt / FALL; if (b.drops[0]?.t >= 1) { b.drops.shift(); if (b.show > .5) ring(ctx, i, w.mode === 'noise' ? .035 : .05); }
      if (w.mode === 'noise') { b.next -= dt; if (b.next <= 0) { b.next = 520 + rand() * 1100; b.drops.push({ t: 0 }); } }
    });
    if (w.mode === 'off' || w.mode === 'noise') return;
    const a = Math.floor(was / STEP), z = Math.floor(w.beat / STEP); if (z === a) return; const s = z % 16;
    w.bowls.forEach((b, i) => { if (w.mode === 'same' ? s % 4 === 0 : SCORE[i].includes(s) && (w.mode === 'song' || !w.free.includes(i))) b.drops.push({ t: 0 }); });
  }

  const frame = camera => { const { sw, sh, portrait } = camera; return { sw, sh, x: sw * .5, y: sh * (portrait ? .39 : .43), s: Math.min(sw * .58, sh * .5) }; };
  function paintMask(ctx) {
    const w = ctx.state; if (w.uForm < .005) return; const { mask, pen: g } = world, f = frame(ctx.camera), k = Math.min(1, 1100 / Math.max(f.sw, f.sh)), mw = Math.round(f.sw * k), mh = Math.round(f.sh * k); if (mask.width !== mw || mask.height !== mh) { mask.width = mw; mask.height = mh; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, mw, mh); g.setTransform(k, 0, 0, k, 0, 0); if (old[w.shape]) { drawAncient(g, old[w.shape], f.x, f.y, f.s, '#fff'); return; } if (!w.shape) return;
    const gl = ctx.writeStage?.gl, on = w.shape === 'ink' && gl; let prog = on ? ctx.tracer.progress : WHOLE, s = on ? gl.s : f.s / 100, x = on ? gl.cx : f.x, y = on ? gl.cy : f.y;
    if (w.shape === 'intro') { s = Math.min(f.sw * .5, f.sh * (ctx.portrait ? .3 : .42)) / 100; x = f.sw / 2; y = f.sh * (ctx.portrait ? .22 : .13) + 50 * s; prog = w.intro; }
    g.translate(x, y); g.scale(s, s); g.translate(-50, -50); drawMmahGlyph(g, paths, dense, prog, { ghostAlpha: on ? .3 : 0, inkColor: '#fff', ghostColor: '#fff' });
  }
  const FLAT = ['#8fb39c', '#e9e2d2', '#2a211d', '#86a5c0', '#9a6a45'];
  // Without WebGL the bowls are plain discs with the same water and the same tune.
  function paintPlain(ctx, g) {
    const w = ctx.state, v = view(ctx); g.fillStyle = '#241a14'; g.fillRect(0, 0, v.sw, v.sh); spots(ctx).forEach(([x, y, r], i) => { const b = w.bowls[i], X = v.x + x * v.u, Y = v.y - y * v.u, R = r * v.u, disc = (q, c) => { g.fillStyle = c; g.beginPath(); g.arc(X, Y, Math.max(0, q), 0, 7); g.fill(); }; if (b.show < .01) return; g.globalAlpha = b.show; disc(R, '#5b3f2a'); disc(R * .95, FLAT[i]); const rw = R * b.fill ** (1 / CURVE); disc(rw, '#1f4a4acc'); if (w.uMoon > .02) { g.fillStyle = '#f5f0d8'; g.globalAlpha = w.uMoon; g.beginPath(); g.arc(X + rw * .2, Y - rw * .16, rw * .19, 0, 7); g.fill(); } g.lineWidth = 2; for (const t of b.rings) if (t * .42 < b.fill ** (1 / CURVE)) { g.globalAlpha = Math.exp(-t); g.strokeStyle = '#e8f3ee'; g.beginPath(); g.arc(X, Y, t * .42 * R, 0, 7); g.stroke(); } if (b.mark > .02) { g.globalAlpha = b.mark; g.strokeStyle = '#ffce73'; g.beginPath(); g.arc(X, Y, R * b.goal ** (1 / CURVE), 0, 7); g.stroke(); } g.globalAlpha = 1; });
    if (w.uForm > .02) { g.save(); g.globalCompositeOperation = 'lighten'; g.globalAlpha = w.uForm; g.drawImage(world.mask, 0, 0, v.sw, v.sh); g.restore(); }
  }
  // Drops come straight down at the viewer's feet: a bright bead that shrinks as it falls.
  function paintDrops(ctx, g) {
    const w = ctx.state, v = view(ctx); g.save(); w.bowls.forEach((b, i) => { const [x, y] = spots(ctx)[i]; for (const d of b.drops) { const t = clamp(d.t), k = lerp(2.4, .5, t * t), X = v.x + x * v.u, Y = v.y - y * v.u - (1 - t * t) * v.u * .9; g.globalAlpha = Math.min(1, t * 3) * b.show; g.fillStyle = '#eef6f2'; g.shadowColor = '#cfe6e0'; g.shadowBlur = 8; g.beginPath(); g.ellipse(X, Y, v.u * .035 * k / w.zoom ** .5, v.u * .06 * k / w.zoom ** .5, 0, 0, TAU); g.fill(); } }); g.restore();
  }
  function paintWord(ctx, g) {
    const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .1 : Math.min(sw * .05, sh * .085), x = tall ? sw / 2 - z * .65 : sw * .92, y = tall ? sh * .72 : sh * .36;
    g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = '#0e1413'; g.shadowBlur = 14; [...w.word].forEach((c, i) => { g.fillStyle = c === '和' ? '#e8bd72' : '#f4ecd8'; g.fillText(c, tall ? x + i * z * 1.3 : x, tall ? y : y + i * z * 1.3); }); g.restore();
  }
  const become = async (ctx, tk, shape) => { const w = ctx.state; if (w.shape && w.uForm > .02) { ring(ctx, 0, .05); await go(ctx, tk, 1000, { uForm: 0 }); } w.shape = shape; ring(ctx, 0, .06); await go(ctx, tk, 1900, { uForm: 1 }); };
  const steady = GOAL.map((g, i) => i ? g : .86);

  return {
    ...meta, seed: 419,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { world ||= live ? createBowlWorld() : null; return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    update(ctx, dt) { rain(ctx, Math.min(dt, 80)); },
    draw(ctx, clock) {
      if (!live) return; const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, stage = ctx.writeStage, intro = !w.begun && !stage.entered; w.uTime = 20 + (ctx.flags.reduceMotion ? 0 : clock / 1000);
      if (intro) { w.intro = [...WHOLE]; if (!ctx.flags.reduceMotion && clock < ctx.penTiming.duration) ctx.penTiming.sample(clock, w.intro); Object.assign(w, BIG(ctx.portrait), { shape: 'intro', uForm: 1, panY: .75 }); w.bowls[0].fill = .86; if (ctx.portrait) { const s = Math.min(sw * .5, sh * .3); cradle(ctx, sw / 2, sh * .22 + s / 2, s, 1); } }
      if (stage.gl) { stage.boardAlpha = 0; const at = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: at.x, cy: at.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) { const { zoom, panX, panY } = w; Object.assign(w, BASE, { zoom, panX, panY, shape: 'ink', uForm: 1, uRain: 0, uLamp: .8, uMoon: 0, mode: 'off' }); w.bowls[0].fill = .86; cradle(ctx, stage.gl.cx, stage.gl.cy, stage.gl.s * 100, .14); } }
      paintMask(ctx); const v = view(ctx); if (world.live) { world.render(w, v, spots(ctx), dpr); g.drawImage(world.canvas, 0, 0, sw, sh); } else paintPlain(ctx, g); paintDrops(ctx, g); paintWord(ctx, g);
      const q = g.createLinearGradient(0, sh * .7, 0, sh); q.addColorStop(0, '#0e141300'); q.addColorStop(1, '#0e1413dd'); g.fillStyle = q; g.fillRect(0, sh * .7, sw, sh * .3); const u = g.createLinearGradient(0, 0, 0, sh * .12); u.addColorStop(0, '#0e1413aa'); u.addColorStop(1, '#0e141300'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .12);
    },
    scenes: [
      { id: 'sOpen', label: '漏雨', async enter(ctx, tk) {
        const w = enter(ctx, { zoom: 1.5, panX: 0, panY: .2 }, [.02, .02, .02, .02, .02]); w.bowls.forEach(b => { b.show = 0; }); ctx.sound.wind(12, .06, 1500); ctx.bg(go(ctx, tk, 7000, { zoom: 1, panY: 0 }));
        const told = say(ctx, tk, '漏雨', T.open1, 900); ctx.bg(told); w.mode = 'noise'; await told;
        const set = say(ctx, tk, '漏雨', T.open2, 700); ctx.bg(set); for (const i of [0, 4, 1, 2, 3]) { ctx.sound.stamp(); ctx.bg(ctx.tween(500, t => { w.bowls[i].show = t; }, tk)); await ctx.wait(620, tk); } await Promise.all([set, fills(ctx, tk, 5200, RAW)]);
      } },
      { id: 'sNoise', label: '各响', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, {}, RAW, 'noise'); ctx.sound.wind(10, .05, 1500); await ctx.caption('各响', T.noise, tk, 300); if (ctx.flags.AUTO) { await ctx.captionDone(tk); return; }
        const heard = new Set(); let any = false; ask(ctx, T.hearHint, T.hear, () => { any = true; }); w.tapped = null;
        while (heard.size < 5) { await ctx.frame(tk); let i = -1; if (any) { any = false; i = [0, 1, 2, 3, 4].find(k => !heard.has(k)); ask(ctx, T.hearHint, T.hear, () => { any = true; }); } else if (w.tapped !== null) { i = w.tapped; w.tapped = null; } if (i < 0) continue; heard.add(i); ring(ctx, i, .11); } rest(ctx); await ctx.wait(900, tk);
      }, async done(ctx) { enter(ctx, {}, RAW, 'noise'); } },
      { id: 'sSame', label: '一样', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, {}, RAW, 'noise'); let auto = ctx.flags.AUTO, p = 0, heard = 0; await ctx.caption('一样', T.same, tk, 300); if (auto) await ctx.captionDone(tk); ask(ctx, T.holdHint, T.fillAll, () => { auto = true; ctx.action(null); }); w.holding = false;
        while (p < 1) { const dt = (await ctx.frame(tk)) ?? 50; if (!auto && !w.holding) continue; p = Math.min(1, p + dt / (2600 * ctx.flags.FAST)); w.bowls.forEach((b, i) => { b.fill = lerp(RAW[i], .5, smooth(p)); }); w.same = smooth(p); if (p * 6 > heard) { heard++; ctx.sound.water(.4, .05); } }
        rest(ctx); w.mode = 'same'; w.beat = 0; await ctx.wait(1300, tk); await say(ctx, tk, '一样', T.one, 1300); ctx.bg(go(ctx, tk, 5000, { uLamp: .62 })); await say(ctx, tk, '一样', T.worse, 700);
      }, async done(ctx) { enter(ctx, { same: 1 }, RAW.map(() => .5), 'same'); } },
      { id: 'sTune', label: '调音', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { same: 1, uLamp: .62 }, RAW.map(() => .5), 'join'), auto = ctx.flags.AUTO; let help = auto; w.free = [0, 1, 2, 3, 4]; await ctx.caption('调音', T.tune, tk, 300); ctx.bg(go(ctx, tk, 1600, { same: 0, uLamp: 1 })); await fills(ctx, tk, 1600, [.30, .62, .28, .60, .40]); await each(ctx, tk, 700, 'mark', .85); if (auto) await ctx.captionDone(tk);
        const offer = () => ask(ctx, T.tuneHint, T.tuneOne, () => { help = true; }); offer();
        while (w.free.length) {
          await ctx.frame(tk); let i = w.free.find(k => Math.abs(w.bowls[k].fill - GOAL[k]) < .028) ?? -1; if (i < 0 && !help) continue;
          if (i < 0) { i = w.free[0]; const b = w.bowls[i], from = b.fill; ctx.sound.water(.5, .05); await ctx.tween(auto ? 1300 : 900, t => { b.fill = lerp(from, GOAL[i], t); }, tk); } help = auto;
          w.held = null; w.free = w.free.filter(k => k !== i); const b = w.bowls[i], from = b.fill; ring(ctx, i, .11); ctx.bg(ctx.tween(900, t => { b.fill = lerp(from, GOAL[i], t); b.mark = .85 + Math.sin(Math.PI * t) - .85 * t; }, tk).then(() => { b.mark = 0; })); if (w.free.length) offer(); await ctx.wait(auto ? 900 : 250, tk);
        }
        rest(ctx); w.mode = 'song'; ctx.bg(go(ctx, tk, 5000, { zoom: .93 })); await ctx.wait(1500, tk); await say(ctx, tk, '调音', T.song, 3800);
      }, async done(ctx) { enter(ctx, {}, GOAL, 'song'); } },
      { id: 'sMoon', label: '月光', async enter(ctx, tk) {
        const w = enter(ctx, { zoom: .93 }, GOAL, 'song'); ctx.bg(go(ctx, tk, 6000, { uLamp: .28 })); await say(ctx, tk, '月光', T.sleep, 1800); w.mode = 'off'; await go(ctx, tk, 2200, { uLamp: 0, uRain: .4 }); await ctx.wait(700, tk);
        const told = say(ctx, tk, '月光', T.moon, 1200); ctx.bg(told); await go(ctx, tk, 4200, { uMoon: 1, uRain: 0 }); await told; w.bowls[2].drops.push({ t: 0 }); await ctx.wait(1400, tk); ctx.bg(go(ctx, tk, 6000, { zoom: 1.05 })); for (const f of [293.66, 440, 587.33]) ctx.sound.bell(f, .03); await say(ctx, tk, '月光', T.moons, 1900);
      }, async done(ctx) { enter(ctx, { uLamp: 0, uMoon: 1, uRain: 0 }, GOAL); } },
      // Down into one bowl; the letterforms are light lying on its water.
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        enter(ctx, { uLamp: 0, uMoon: 1, uRain: 0, zoom: 1.05 }, GOAL); ctx.sound.wind(4, .03, 500); ctx.bg(fills(ctx, tk, 3200, steady)); await go(ctx, tk, 3400, { ...BIG(ctx.portrait), uMoon: 0, uLamp: .8 });
        await become(ctx, tk, 'pipes'); void ctx.speak(); await say(ctx, tk, '成字', T.pipes, 500); for (const [i, f] of [293.66, 392, 440, 587.33].entries()) ctx.bg(ctx.wait(i * 180, tk).then(() => ctx.sound.bell(f, .03))); await say(ctx, tk, '成字', T.sheng, 400);
        await become(ctx, tk, 'seal'); await say(ctx, tk, '成字', T.seal, 400); await become(ctx, tk, 'now'); await say(ctx, tk, '成字', T.now, 300); await ctx.holdGlyph(tk);
      }, async done(ctx) { enter(ctx, { ...BIG(ctx.portrait), shape: 'now', uForm: 1, uRain: 0, uLamp: .8 }, steady); } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, { zoom, panX, panY } = ctx.state, w = enter(ctx, { zoom, panX, panY, words: true, shape: 'ink', uForm: 1, uRain: 0, uLamp: .8 }, steady), at = i => { const [x, y, r] = spots(ctx)[i]; return { panX: x, panY: y, zoom: (ctx.portrait ? 2.6 : 3.1) / r }; };
        ctx.bg(ctx.tween(700, t => { stage.glyphAlpha = ink * (1 - t); }, tk)); await go(ctx, tk, 1100, { uForm: 0, ...BIG(ctx.portrait) });
        const show = async (word, text, linger) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        w.uDuo = 1; ctx.bg((async () => { for (let k = 0; k < 6; k++) { ring(ctx, 0, .06); ctx.sound.bell(440, .045); w.bowls[0].echo = 0; await ctx.wait(1240, tk); } })()); await show('和声', T.chord, 1200);
        w.uDuo = 0; Object.assign(w, { uGap: 0, uStaple: 0 }); await fills(ctx, tk, 500, [null, .001, null, null, null]); await go(ctx, tk, 2200, { ...at(1), uLamp: 1 }); ctx.sound.pluck(1174, .08, .3); ctx.sound.stamp(); await go(ctx, tk, 380, { uGap: .16 }, t => 1 - (1 - t) ** 3);
        const told = show('和好', T.mend, 1500); ctx.bg(told); await ctx.wait(900, tk); await go(ctx, tk, 1500, { uGap: 0 }); w.uStaple = .001; for (let k = 1; k <= 5; k++) { await go(ctx, tk, 230, { uStaple: k / 5 }); ctx.sound.pluck(880 + k * 60, .05, .2); await ctx.wait(130, tk); } ctx.sound.water(.6, .06); await fills(ctx, tk, 1800, [null, .5, null, null, null]); ring(ctx, 1); await told;
        await go(ctx, tk, 2300, { ...at(0), uLamp: 1.12 }); ctx.bg(go(ctx, tk, 2400, { uWarm: 1 })); await show('温和', T.mild, 1700); await go(ctx, tk, 700, { uWarm: 0 });
      }, async done(ctx) { enter(ctx, { words: true, uRain: 0, uStaple: 1 }, GOAL); } },
      { id: 'sFinale', label: '不同', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { words: true, uStaple: 1, uRain: 0, zoom: 1.5, uLamp: .7 }, GOAL, 'song'); ctx.bg(go(ctx, tk, 6000, { zoom: .96, uRain: 1 })); await say(ctx, tk, '不同', T.end1, 1700); await say(ctx, tk, '不同', T.end2, 2600); ctx.mode('play'); if (ctx.flags.AUTO) return; ctx.hint(T.playHint);
        w.tapped = null; ctx.bg((async () => { for (;;) { await ctx.frame(tk); if (w.tapped === null) continue; const i = w.tapped; w.tapped = null; if (i >= 0) { if (w.mode === 'song') w.mode = 'off'; ring(ctx, i, .12); w.bowls[i].sing = 1.4; } } })());
      } },
    ],
  };
}
