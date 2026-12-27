import { createCourtWorld, viewOf, project, groundAt, sunAt, noonLength, POLE } from './shi_court_world.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { 時 } from '../data/ancient_forms.mjs';

const T = {
  open1: '冬至，一年里影子最长的一天。',
  open2: '父亲要出远门。他在院子里立了一根竹竿。',
  open3: '“等影子最短的那天，我就回来。”',
  day: '孩子不认得日子，只认得影子。拖动影子，陪他过完这一天。',
  dusk: '影子从西走到东，一天就过去了。',
  first: '正午，影子一直伸到门槛前。孩子在影尖上刻下第一道线。',
  carve: '日子一天天过去。影子碰到地上的线，就是正午。这时点一下，刻一道。',
  li: '立春。影子短了一点，雪化了。',
  chun: '春分。影子又短了，杏花开了。',
  xia: '立夏。影子缩到了孩子脚边，父亲还没有回来。',
  zhi: '夏至。太阳升到最高，这是最短的影子。刻下最后一道。',
  knock: '门响了。',
  home: '父亲说：“影子没有骗你，我也没有。”',
  zhou: '《周礼》说：“日至之景，尺有五寸。”八尺的竿，夏至的影子只有一尺五寸。',
  oracle: '三千年前的“时”：上面是“之”，画着一只向前走的脚；下面是太阳。',
  honest: '“之”在这里是用来标读音的。说它是太阳在走路，只是我们的联想。',
  seal: '小篆把“日”移到左边，右边写成“寺”。《说文解字》说：“时，四时也。”四时，就是春夏秋冬。',
  now: '今天的“时”省去了“寺”的上半边，留下“日”和“寸”。它刚好像在说：一寸一寸，量太阳的影子。',
  write: '先写左边的“日”，再写右边的“寸”。',
  done: '时，影子走过的路。',
  time: '时间：看不见它走，却看得见影子在走。',
  hour: '小时：古人把一天分成十二个时辰。一小时只有半个时辰，所以叫“小”时。',
  ontime: '准时：影子到了线上，人也到了门口。',
  end1: '“光阴”两个字，光是太阳，阴是影子。',
  end2: '唐代王贞白写过：“一寸光阴一寸金。”他说的那一寸，也许就是影子走过的一寸。',
  dragHint: '拖动影子，从西走到东', tapHint: '影子碰到线时，点一下', early: '再等等，影子还没碰到线', late: '影子走过去了，等明天正午', playHint: '拖动影子，院子里的时间听你的',
  push: '推动影子', cut: '刻一道',
};
const MARKS = [[-23.4, '冬至'], [-16.3, '立春'], [0, '春分'], [16.3, '立夏'], [23.4, '夏至']];
const TITLE = '等影子变短', SUB = '父亲说，影子最短的那天，他就回来。', NOTE = '父子的故事是虚构的。影子按北纬三十四度的太阳计算，古文字为公版摹本。';
const SCENES = [['sOpen', '离家'], ['sDay', '一天'], ['sSeasons', '四时'], ['sHome', '归来'], ['sGlyph', '成字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '光阴']];

export const meta = {
  id: 'shi_time', glyph: '时', pinyin: 'shí', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_shi_time.html',
  theme: { bg: '#1a1f33', paper: '#fbf3e4', accent: '#e0b27a', accentHi: '#fbf3e4', cinnabar: '#e0603f', ink: '#1f2233' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'xuan', strokeNames: ['竖', '横折', '横', '横', '横', '竖钩', '点'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), ...MARKS.map(m => m[1]), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#e0b27a}#intro .pinyin{color:#fbf3e4;font-style:normal;letter-spacing:.2em}#intro .mean{color:#fbf3e4;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#e8dcc8}.introBottom .meta,body #note{color:#cdbfa9}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#fffaf0;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #1a1f33,0 0 5px #1a1f33,0 0 16px #1a1f33,0 0 34px #1a1f33}
.haqi-sub-trans{color:#efe6d6;text-shadow:0 0 6px #1a1f33}
body.writing #caption{background:#1a1f33cc;border:0;border-radius:0}
.startRow #start,#caption #action{color:#fffaf0;background:#1a1f3355;border:1px solid #fbf3e499;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#e0b27a44}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#fbf3e4;border-radius:0}
.startRow #playMode{border-color:#fbf3e455}#playMode option{color:#1f2233;background:#fbf3e4}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#fbf3e488}
#progress li,#progress li.on,#progress li:hover,#brand{color:#fbf3e4;text-shadow:0 0 3px #1a1f33,0 0 8px #1a1f33}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#fbf3e4;opacity:.2}#progress li::before,#progress li.done::before{background:#fbf3e4;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#e0603f;box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:#fffaf0;text-shadow:0 0 10px #1a1f33,0 0 3px #1a1f33}#hint span{letter-spacing:.2em}`,
};

const WINTER = { day: -.5, dec: -23.4, uSnow: 1, uLeaf: 0, uBloom: 0 }, SPRING = { dec: 0, uSnow: 0, uLeaf: 0, uBloom: 1 }, SUMMER = { dec: 23.4, uSnow: 0, uLeaf: 1, uBloom: 0 };
const BASE = { ...WINTER, uNight: 0, top: 0, zoom: 1, uForm: 0, uMelt: 0, uDapple: 0, uDoor: 0, uLine: 0, uDadA: 0, uKid: 1, uPole: 1, dadX: 0, dadZ: 5, marks: 0, cut: 0, shape: null };
const YEAR = [WINTER, { dec: -16.3, uSnow: .28, uLeaf: 0, uBloom: 0 }, SPRING, { dec: 16.3, uSnow: 0, uLeaf: .75, uBloom: 0 }, SUMMER];
const NOTES = [220, 246.94, 293.66, 329.63, 392, 440];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif';
const roadX = z => 4.6 * Math.sin(Math.max(z - 14, 0) * .085);
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [], WHOLE = strokes.map(() => 1);
  const old = live ? { oracle: ancientForm(時.oracle), seal: ancientForm(時.seal) } : {};
  let world = null;
  const initial = () => ({ ...BASE, finger: null, want: null, tapped: false, words: false, word: null, wordA: 0, play: false, begun: false });
  const view = ctx => viewOf(ctx.state, ctx.camera.sw, ctx.camera.sh);

  const go = (ctx, tk, ms, to, ez = smooth) => {
    const w = ctx.state, from = {};
    for (const k in to) from[k] = w[k];
    return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez);
  };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const begin = (ctx, label, hint, onAuto) => {
    if (ctx.flags.AUTO) { onAuto(); return; }
    ctx.mode('interact'); ctx.hint(hint); ctx.action(label, onAuto);
  };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); ctx.state.finger = null; ctx.state.want = null; };
  const enter = (ctx, more) => { const w = ctx.state; Object.assign(w, BASE, { finger: null, want: null, tapped: false, play: false, begun: true }, more); return w; };
  const become = async (ctx, tk, shape, ms = 2600) => {
    const w = ctx.state;
    if (w.shape && w.uForm > .02) await go(ctx, tk, ms * .42, { uMelt: 1, uForm: .1 });
    w.shape = shape; w.uMelt = 1; w.uForm = .1; ctx.sound.wind(ms / 1000, .03, 700);
    await go(ctx, tk, ms * .58, { uMelt: 0, uForm: 1 });
  };

  // The hour whose shadow points at the finger.
  const hourFor = (ctx, p) => {
    const v = view(ctx), a = groundAt(v, p.x, p.y); if (Math.hypot(a.x, a.z) < .8) return null;
    const want = Math.atan2(a.x, a.z); let lo = -1, hi = 1;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2, s = sunAt(m, ctx.state.dec); if (Math.atan2(-s[0], -s[2]) < want) lo = m; else hi = m; }
    return a.z < 0 && Math.abs(want) > 2.2 ? null : (lo + hi) / 2;
  };
  const drag = (ctx, ev) => {
    const w = ctx.state;
    if (ev.type === 'down' || ev.type === 'move' && w.finger) { if (!ev.screen) return; w.finger = { ...ev.screen }; const h = hourFor(ctx, ev.screen); if (h !== null) w.want = h; }
    else if (ev.type === 'up' || ev.type === 'cancel') w.finger = null;
  };
  const tap = (ctx, ev) => { if (ev.type === 'down') ctx.state.tapped = true; };
  const carved = ctx => { ctx.sound.wind(.35, .09, 2600); ctx.sound.pluck(NOTES[ctx.state.marks] , .1, 2.6); };

  // One noon: days keep turning until the line is cut while the shadow lies on it.
  async function noon(ctx, tk, mode) {
    const w = ctx.state; w.tapped = false;
    for (;;) {
      const dt = (await ctx.frame(tk)) ?? 50, before = w.day;
      w.day += dt / (3300 * ctx.flags.FAST) * (Math.abs(w.day) < .3 ? .55 : 1);
      w.uNight = smooth((Math.abs(w.day) - .72) / .28) * .85;
      if (w.day > 1) { w.day = -1; w.tapped = false; if (!mode.auto) ctx.hint(T.tapHint); }
      if (mode.auto && before < 0 && w.day >= 0) { w.tapped = true; w.day = 0; }
      if (!w.tapped) continue;
      w.tapped = false;
      if (Math.abs(w.day) < .17) break;
      ctx.hint(w.day < 0 ? T.early : T.late); ctx.sound.pluck(110, .04, .8);
    }
    await go(ctx, tk, 260, { day: 0, uNight: 0 }); w.marks++; w.cut = 0; carved(ctx); await go(ctx, tk, 700, { cut: 1 });
  }
  // The night between two marks hides the turn of the season.
  const season = async (ctx, tk, i) => {
    const w = ctx.state;
    for (let n = 0; n < 2; n++) {
      await go(ctx, tk, 850, { day: 1, uNight: .85 }, t => t * t); w.day = -1;
      const to = YEAR[i], from = YEAR[i - 1], k = (n + 1) / 2; for (const key of ['dec', 'uSnow', 'uLeaf', 'uBloom']) w[key] = lerp(from[key], to[key], k);
      if (!n) await go(ctx, tk, 850, { day: 0, uNight: 0 }, t => 1 - (1 - t) * (1 - t));
    }
  };

  const frame = camera => { const { sw, sh, portrait } = camera; return { sw, sh, tall: portrait, x: sw * .5, y: sh * (portrait ? .4 : .42), s: Math.min(sw * .74, sh * .56) }; };
  function paintMask(ctx) {
    const w = ctx.state, { mask, pen: g } = world, f = frame(ctx.camera), k = Math.min(1, 1100 / Math.max(f.sw, f.sh)), mw = Math.round(f.sw * k), mh = Math.round(f.sh * k);
    if (mask.width !== mw || mask.height !== mh) { mask.width = mw; mask.height = mh; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, mw, mh); g.setTransform(k, 0, 0, k, 0, 0);
    if (old[w.shape]) drawAncient(g, old[w.shape], f.x, f.y, f.s, '#fff');
    else if (w.shape) {
      const gl = ctx.writeStage?.gl, on = w.shape === 'ink' && gl, intro = w.shape === 'intro';
      let prog = on ? ctx.tracer.progress : WHOLE, s = on ? gl.s : f.s / 100, x = on ? gl.cx : f.x, y = on ? gl.cy : f.y;
      if (intro) { s = Math.min(f.sw * .56, f.sh * (f.tall ? .32 : .46)) / 100; x = f.sw / 2; y = f.sh * (f.tall ? .22 : .13) + 50 * s; prog = w.intro; }
      g.translate(x, y); g.scale(s, s); g.translate(-50, -50); drawMmahGlyph(g, paths, dense, prog, { ghostAlpha: on ? .3 : 0, inkColor: '#fff', ghostColor: '#fff' });
    }
  }

  // Marks and season names lie flat on the ground, cut into the packed earth.
  function paintMarks(ctx, g) {
    const w = ctx.state; if (!w.marks || w.top > .6) return;
    const v = view(ctx), o = project(v, 0, 0, 0), ex = project(v, 1, 0, 0), ez = project(v, 0, 0, 1);
    g.save(); g.globalAlpha = (1 - smooth(w.top / .6)) * (1 - w.uNight * .7); g.transform(ex.x - o.x, ex.y - o.y, -(ez.x - o.x), -(ez.y - o.y), o.x, o.y);
    g.lineCap = 'round'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `1.02px ${KAI}`;
    for (let i = 0; i < w.marks; i++) {
      const z = -noonLength(MARKS[i][0]), a = i === w.marks - 1 ? smooth(w.cut) : 1, half = 1.15 * a, right = i !== 3;
      g.lineWidth = .15; g.strokeStyle = '#fff3dc99'; g.beginPath(); g.moveTo(-half, z + .07); g.lineTo(half, z + .07); g.stroke();
      g.strokeStyle = '#7c2c1f'; g.beginPath(); g.moveTo(-half, z); g.lineTo(half, z); g.stroke();
      g.globalAlpha *= a; g.fillStyle = '#7c2c1f'; g.textAlign = right ? 'left' : 'right'; g.fillText(MARKS[i][1], right ? 1.5 : -1.5, z); g.globalAlpha = (1 - smooth(w.top / .6)) * (1 - w.uNight * .7);
    }
    g.restore();
  }
  function paintOver(ctx, g, clock) {
    const w = ctx.state, { sw, sh } = ctx.camera, tall = sw < sh;
    if (document.body.classList.contains('interact') && w.dragging) {
      const v = view(ctx), s = sunAt(w.day, w.dec), k = POLE / s[1], r = Math.hypot(s[0], s[2]) * k, cap = Math.min(1, 10.5 / r), p = project(v, -s[0] * k * cap, 0, -s[2] * k * cap), b = ctx.flags.reduceMotion ? 0 : Math.sin(clock / 420) * 3;
      g.save(); g.strokeStyle = '#fffaf0'; g.shadowColor = '#1a1f33'; g.shadowBlur = 8; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 17 + b, 0, 7); g.stroke(); g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(p.x, p.y, 4, 0, 7); g.fill(); g.restore();
    }
    if (w.word && w.wordA > .01) {
      const size = tall ? sw * .15 : Math.min(sh * .12, sw * .07), x = sw * (tall ? .8 : .8), y = sh * (tall ? .56 : .6);
      g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${size}px ${KAI}`; g.shadowColor = '#e9dcc4'; g.shadowBlur = 10; g.globalAlpha = w.wordA;
      [...w.word].forEach((c, i) => { g.fillStyle = c === '时' ? '#a5341f' : '#26304f'; g.fillText(c, x, y + i * size * 1.18); }); g.restore();
    }
  }
  // Without WebGL: the same measured courtyard in flat colour.
  function paintPlain(ctx, g) {
    const w = ctx.state, v = view(ctx), { sw, sh } = v, P = (...a) => project(v, ...a), poly = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(p => { const q = P(...p); g.lineTo(q.x, q.y); }); g.fill(); };
    world.dress(w); g.fillStyle = w.uSnow > .5 ? '#dfe5ea' : '#d2c2a6'; g.fillRect(0, 0, sw, sh);
    if (w.top < .5) {
      poly('#9c4630', [[-16, 0, -9], [-16, 0, 13.6], [-16, 4.6, 13.6], [-16, 4.6, -9]]); poly('#ab5038', [[-16, 0, 13.6], [40, 0, 13.6], [40, 6.4, 13.6], [-16, 6.4, 13.6]]); poly(w.uDoor > .5 ? '#d8c6a4' : '#4a1f18', [[-2.4, 0, 13.6], [2.4, 0, 13.6], [2.4, 6, 13.6], [-2.4, 6, 13.6]]);
      const s = sunAt(w.day, w.dec), k = POLE / s[1], a = P(0, 0, 0), b = P(-s[0] * k, 0, Math.min(13.6, -s[2] * k)), c = P(0, POLE, 0);
      g.lineCap = 'butt'; g.lineWidth = v.px * .32; g.strokeStyle = '#4d5a80'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.strokeStyle = '#a99a4e'; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(c.x, c.y); g.stroke();
      const put = (x, z, size, cell, alpha) => { const q = P(x, 0, z), h = P(x, size, z); g.globalAlpha = alpha; g.drawImage(world.atlas, ...cell, q.x - size * v.px / 2, h.y, size * v.px, q.y - h.y); g.globalAlpha = 1; };
      put(w.dadX, w.dadZ, 7.4, [1024, 0, 512, 512], w.uDadA); put(-9.5, 7.6, 14.5, [0, 0, 1024, 1024], 1); put(3.4, -4.2, 4.7, [1024, 512, 512, 512], w.uKid);
    }
    if (w.uNight) { g.fillStyle = `rgba(14,20,48,${w.uNight * .8})`; g.fillRect(0, 0, sw, sh); }
    if (w.uForm > .02) { g.save(); g.globalCompositeOperation = 'difference'; g.globalAlpha = w.uForm * (1 - w.uMelt) * .62; g.drawImage(world.mask, 0, 0, sw, sh); g.restore(); }
  }

  const GROUND = { ...SUMMER, day: -.42, top: 1, uDapple: 1, uKid: 0, uPole: 0, uDadA: 0, uForm: 1 };
  function followWriting(ctx) {
    const w = ctx.state, stage = ctx.writeStage; if (!stage?.gl) return;
    stage.boardAlpha = 0; const at = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy);
    Object.assign(ctx.layout.gl, { cx: at.x, cy: at.y, s: stage.gl.s / ctx.camera.cv.k });
    if (stage.entered && !w.words) Object.assign(w, GROUND, { shape: 'ink', uMelt: 0, uNight: 0, marks: 0 });
  }

  return {
    ...meta, seed: 309,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { world ||= live ? createCourtWorld(seeded) : null; return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    update(ctx, dt) {
      const w = ctx.state;
      if (w.want !== null) w.day = lerp(w.day, w.want, 1 - Math.exp(-Math.min(dt, 60) / 110));
      if (w.play) w.uNight = smooth((Math.abs(w.day) - .8) / .2) * .7;
    },
    draw(ctx, clock) {
      if (!live) return;
      const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, intro = !w.begun && !ctx.writeStage.entered;
      followWriting(ctx); w.uTime = 20 + (ctx.flags.reduceMotion ? 0 : clock / 1000);
      if (intro) { w.intro = [...WHOLE]; if (!ctx.flags.reduceMotion && clock < ctx.penTiming.duration) ctx.penTiming.sample(clock, w.intro); Object.assign(w, GROUND, { shape: 'intro' }); }
      paintMask(ctx);
      if (world.live) { world.render(w, view(ctx), dpr); g.drawImage(world.canvas, 0, 0, sw, sh); } else paintPlain(ctx, g);
      if (intro) { const q = g.createLinearGradient(0, sh * .5, 0, sh); q.addColorStop(0, '#1a1f3300'); q.addColorStop(.35, '#1a1f33aa'); q.addColorStop(1, '#1a1f33e6'); g.fillStyle = q; g.fillRect(0, sh * .5, sw, sh * .5); return; }
      paintMarks(ctx, g); paintOver(ctx, g, clock);
      const q = g.createLinearGradient(0, sh * .72, 0, sh); q.addColorStop(0, '#1a1f3300'); q.addColorStop(1, '#1a1f33b0'); g.fillStyle = q; g.fillRect(0, sh * .72, sw, sh * .28);
      const u = g.createLinearGradient(0, 0, 0, sh * .12); u.addColorStop(0, '#1a1f3399'); u.addColorStop(1, '#1a1f3300'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .12);
    },
    scenes: [
      { id: 'sOpen', label: '离家', async enter(ctx, tk) {
        const w = enter(ctx, { day: -.62, uDadA: 1, dadX: 2.6, dadZ: 1.6, uPole: 0, uDoor: 0, zoom: .8 });
        ctx.sound.wind(8, .035, 420); ctx.bg(go(ctx, tk, 9000, { zoom: 1, day: -.42 })); await ctx.wait(900, tk);
        await say(ctx, tk, '离家', T.open1, 700);
        ctx.bg(go(ctx, tk, 900, { uPole: 1 }).then(() => ctx.sound.pluck(110, .12, 1.8))); await say(ctx, tk, '离家', T.open2, 600);
        await say(ctx, tk, '离家', T.open3, 900);
        ctx.sound.bell(130.8, .05); await go(ctx, tk, 900, { uDoor: .92 });
        await go(ctx, tk, 3000, { dadX: 0, dadZ: 15.4 }, t => t);
        const from = w.dadZ; await ctx.tween(5200, t => { w.dadZ = lerp(from, 40, t); w.dadX = roadX(w.dadZ); w.uDadA = 1 - smooth((t - .7) / .3); if (t > .45) w.uDoor = .92 * (1 - smooth((t - .45) / .2)); }, tk, t => t);
        ctx.sound.pluck(98, .1, 1.6); await ctx.wait(700, tk);
      } },
      { id: 'sDay', label: '一天', onPointer: drag, async enter(ctx, tk) {
        const w = enter(ctx, { day: -.95 }), mode = { auto: false }; let low = w.day, heard = 0; w.dragging = true;
        await ctx.caption('一天', T.day, tk, 400); begin(ctx, T.push, T.dragHint, () => { mode.auto = true; ctx.action(null); });
        if (ctx.flags.AUTO) await ctx.captionDone(tk);
        while (w.day < .9) {
          const dt = (await ctx.frame(tk)) ?? 50; if (mode.auto) w.want = Math.min(.95, (w.want ?? w.day) + dt / (3600 * ctx.flags.FAST));
          low = Math.max(low, w.day); if ((low + 1) * 3 > heard + 1) ctx.sound.pluck(NOTES[heard++ % 6], .05, 2);
        }
        rest(ctx); w.dragging = false; ctx.bg(go(ctx, tk, 2600, { uNight: .85 })); await say(ctx, tk, '一天', T.dusk);
        w.day = -1; ctx.bg(go(ctx, tk, 2600, { uLine: 1 })); await go(ctx, tk, 2600, { day: 0, uNight: 0 }, t => 1 - (1 - t) ** 2);
        const said = say(ctx, tk, '一天', T.first, 400); ctx.bg(said); await ctx.wait(1700, tk); w.marks = 1; w.cut = 0; carved(ctx); await go(ctx, tk, 800, { cut: 1 }); await said;
      }, async done(ctx) { ctx.state.dragging = false; enter(ctx, { day: 0, uLine: 1, marks: 1, cut: 1 }); } },
      { id: 'sSeasons', label: '四时', onPointer: tap, async enter(ctx, tk) {
        const w = enter(ctx, { day: 0, uLine: 1, marks: 1, cut: 1 }), mode = { auto: ctx.flags.AUTO }; w.dragging = false;
        await ctx.caption('四时', T.carve, tk, 400); if (mode.auto) await ctx.captionDone(tk);
        for (const [i, text] of [[1, T.li], [2, T.chun], [3, T.xia]]) {
          await season(ctx, tk, i); begin(ctx, T.cut, T.tapHint, () => { mode.auto = true; ctx.action(null); }); if (mode.auto) ctx.action(null);
          await noon(ctx, tk, mode); rest(ctx); await say(ctx, tk, '四时', text, 400);
        }
      }, async done(ctx) { enter(ctx, { ...YEAR[3], day: 0, uLine: 1, marks: 4, cut: 1 }); } },
      { id: 'sHome', label: '归来', onPointer: tap, async enter(ctx, tk) {
        const w = enter(ctx, { ...YEAR[3], day: 0, uLine: 1, marks: 4, cut: 1 }), mode = { auto: ctx.flags.AUTO }; w.dragging = false;
        await season(ctx, tk, 4); await ctx.caption('归来', T.zhi, tk, 300); begin(ctx, T.cut, T.tapHint, () => { mode.auto = true; ctx.action(null); });
        await noon(ctx, tk, mode); rest(ctx); await ctx.wait(1500, tk);
        for (const at of [0, 340]) ctx.bg(ctx.wait(at, tk).then(() => ctx.sound.pluck(98, .14, .7)));
        await say(ctx, tk, '归来', T.knock, 300); Object.assign(w, { dadZ: 16.5, dadX: .2, uDadA: 1 }); ctx.sound.bell(196, .06); await go(ctx, tk, 1300, { uDoor: .92 });
        ctx.bg(go(ctx, tk, 4600, { dadZ: -4.6, dadX: 7.2 })); await ctx.wait(3200, tk); for (const n of [220, 293.66, 440]) ctx.sound.bell(n, .035);
        await say(ctx, tk, '归来', T.home, 900); await say(ctx, tk, '归来', T.zhou);
      }, async done(ctx) { enter(ctx, { ...SUMMER, day: 0, uLine: 1, marks: 5, cut: 1, uDadA: 1, dadZ: -4.6, dadX: 7.2, uDoor: .92 }); } },
      // The camera climbs until only ground is left; the shadows on it become the inscription.
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        const w = enter(ctx, { ...SUMMER, day: 0, uLine: 1, marks: 5, cut: 1, uDadA: 1, dadZ: -4.6, dadX: 7.2, uDoor: .92 }); w.dragging = false;
        ctx.sound.wind(6, .04, 500); await go(ctx, tk, 4600, { top: 1, uDapple: 1, day: -.42 }); Object.assign(w, { uKid: 0, uPole: 0, uDadA: 0, marks: 0 });
        await become(ctx, tk, 'oracle', 3400); ctx.sound.bell(220, .05); void ctx.speak(); await say(ctx, tk, '成字', T.oracle, 500); await say(ctx, tk, '成字', T.honest);
        await become(ctx, tk, 'seal', 3400); ctx.sound.bell(293.66, .05); await say(ctx, tk, '成字', T.seal, 400);
        await become(ctx, tk, 'now', 3400); ctx.sound.bell(440, .04); await say(ctx, tk, '成字', T.now, 400); await ctx.holdGlyph(tk);
      }, async done(ctx) { enter(ctx, { ...GROUND, shape: 'now' }); } },
      { id: 'sWrite', label: '写字' },
      // Back down into the same yard, at three speeds of time.
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, w = enter(ctx, { ...GROUND, words: true, shape: 'now' }); w.dragging = false;
        ctx.bg(ctx.tween(700, t => { stage.glyphAlpha = ink * (1 - t); }, tk)); ctx.bg(go(ctx, tk, 900, { uForm: 0, uMelt: 1 }));
        Object.assign(w, { uKid: 1, uPole: 1 }); await go(ctx, tk, 3200, { top: 0, uDapple: 0, day: -.9 });
        const show = async (word, text, linger = 300) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(500, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        ctx.sound.wind(7, .03, 600); ctx.bg(go(ctx, tk, 6200, { day: .9 }, t => t)); await show('时间', T.time, 1200);
        await go(ctx, tk, 900, { uNight: .85 }); Object.assign(w, YEAR[2], { day: -.24, uLine: 1 }); await go(ctx, tk, 900, { uNight: 0 }); ctx.bg(go(ctx, tk, 9000, { day: .02 }, t => t)); await show('小时', T.hour, 600);
        await go(ctx, tk, 900, { uNight: .85 }); Object.assign(w, SUMMER, { day: -.4, marks: 5, cut: 1 }); await go(ctx, tk, 900, { uNight: 0 });
        ctx.bg(go(ctx, tk, 2400, { day: 0 }).then(async () => { ctx.sound.bell(293.66, .05); Object.assign(w, { dadZ: 16.5, dadX: 0, uDadA: 1 }); await go(ctx, tk, 800, { uDoor: .92 }); await go(ctx, tk, 3000, { dadZ: 8.5 }); }));
        await show('准时', T.ontime, 2200);
      } },
      { id: 'sFinale', label: '光阴', onPointer: drag, async enter(ctx, tk) {
        const w = enter(ctx, { ...SUMMER, words: true, day: 0, uLine: 1, marks: 5, cut: 1, uDadA: 1, dadX: 7.2, dadZ: -4.6, uDoor: .92 }); w.dragging = false;
        ctx.sound.wind(8, .03, 500); ctx.bg(go(ctx, tk, 9000, { day: .8 })); await ctx.wait(900, tk);
        await say(ctx, tk, '光阴', T.end1, 1000); for (const n of [220, 293.66, 440]) ctx.sound.bell(n, .035);
        await say(ctx, tk, '光阴', T.end2, 1000); await ctx.wait(1200, tk);
        w.play = true; w.dragging = true; ctx.mode('play'); if (!ctx.flags.AUTO) ctx.hint(T.playHint);
      } },
    ],
  };
}
