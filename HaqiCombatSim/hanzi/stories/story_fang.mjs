// 方 (fāng) — a shell-inlaid square takes itself apart to see the four quarters.
import { 方 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { createLacquerWorld, FIGURES, HUES, KINDS, TURN, outline, viewOf } from './fang_lacquer_world.mjs';

const T = {
  open1: '一块方，住在黑漆盒里。四条边一样长，四个角一样直。',
  open2: '它听说，盒子外面有东方、西方、南方、北方。',
  open3: '它想去看看。可是方，不会走路。',
  split: '于是，它把自己拆成了七片。',
  boat: '先遇到一条河。还差两片，就是一只船。',
  boatDone: '船过了河。最亮的那一片挂在船头，给它照路。',
  bird: '前面是山。船过不去，鸟可以。',
  birdDone: '它从山顶飞过，第一次看见，大地没有边。',
  house: '夜里下了霜。它把自己拼成一间屋子，留赶路的人住一晚。',
  lamp: '屋里没有灯。它就把最亮的那一片，留在了窗上。',
  home: '天亮了，它该回家了。',
  gap: '拼来拼去，总是缺一块。缺的那一块，也是方的。',
  back: '有人沿着它来的路，把那片光送了回来。',
  whole: '走过四方，它还是方。',
  oracle: '三千年前的“方”。它画的是什么，学者还没有说定：有人看像翻土的农具，有人看像并排的船。',
  seal: '小篆的“方”。《说文解字》说：“方，并船也。”两只船并在一起，就叫“方”。',
  winds: '商代人把远处的部族也叫“方”，比如“鬼方”。有一片甲骨，还给四方各起了名字：东方叫“析”，东风叫“协”。',
  now: '今天的“方”，只有四笔。',
  write: '点在最上面，横要写得长。最后一笔是撇。',
  done: '方，走得再远，也认得自己的样子。',
  boats: '方舟：两只船并在一起，浪来了也稳。',
  way: '方向：同样七片，屋子转个身，就成了箭头。',
  kind: '大方：肯把自己最亮的一片，留给别人。',
  end1: '《老子》说：“大方无隅。”隅，就是角。',
  end2: '最大的方没有角。走到哪里，都不会碰到它的边。',
  dragHint: '拖动漆片放进金线里，点一下可以转动', turnHint: '位置对了，点一下转一转', lastHint: '把那片光拖回家', playHint: '七片都归你了，拼一个自己的远方',
  put: '拼上一片',
};
const TITLE = '七片远方', SUB = '一块方拆开自己，去看东南西北。', NOTE = '故事是虚构的。七巧板到清代才流行，和“方”字的来历无关。古文字为公版摹本。';
const SCENES = [['sOpen', '出门'], ['sBoat', '渡河'], ['sBird', '过山'], ['sHouse', '借宿'], ['sHome', '归方'], ['sGlyph', '成字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '无隅']];

export const meta = {
  id: 'fang', glyph: '方', pinyin: 'fāng', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_fang.html',
  theme: { bg: '#0d0708', paper: '#f6ead2', accent: '#d9a856', accentHi: '#f6ead2', cinnabar: '#b8432c', ink: '#1a0f0d' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'silk', strokeNames: ['点', '横', '横折钩', '撇'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#d9a856}#intro .pinyin{color:#f6ead2;font-style:normal;letter-spacing:.2em}#intro .mean{color:#f6ead2;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#e3d3b4}.introBottom .meta,body #note{color:#b9a585}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#fdf3df;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #0d0708,0 0 5px #0d0708,0 0 16px #0d0708,0 0 34px #0d0708}
.haqi-sub-trans{color:#efe6d6;text-shadow:0 0 6px #0d0708}
body.writing #caption{background:#0d0708cc;border:0;border-radius:0}
.startRow #start,#caption #action{color:#fdf3df;background:#0d070855;border:1px solid #f6ead299;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#d9a85644}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#f6ead2;border-radius:0}
.startRow #playMode{border-color:#f6ead255}#playMode option{color:#1a0f0d;background:#f6ead2}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#f6ead288}
#progress li,#progress li.on,#progress li:hover,#brand{color:#f6ead2;text-shadow:0 0 3px #0d0708,0 0 8px #0d0708}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#f6ead2;opacity:.2}#progress li::before,#progress li.done::before{background:#f6ead2;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#d9a856;box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:#fdf3df;text-shadow:0 0 10px #0d0708,0 0 3px #0d0708}#hint span{letter-spacing:.2em}`,
};

const LAMP = 3;
const BASE = { zoom: 1, uSea: 0, uPeak: 0, uNight: 0, uBox: 0, uForm: 0, uDark: 0, uPieces: 1, shape: null, words: false };
const NOTES = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const TAU = Math.PI * 2, KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif';

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [], WHOLE = strokes.map(() => 1);
  const old = live ? { oracle: ancientForm(方.oracle), seal: ancientForm(方.seal) } : {};
  let world = null;
  const lay = fig => FIGURES[fig].map(([x, y, a, f]) => ({ x, y, a, f, lift: 0, glow: 0, show: 1 }));
  const fresh = () => ({ open: [], free: [], held: null, fig: null, word: null, wordA: 0, near: false });
  const initial = () => ({ ...BASE, ...fresh(), pieces: lay('square'), eyeX: 0, eyeY: 0, aimX: 0, aimY: 0, uTime: 0, begun: false });
  const view = ctx => viewOf(ctx.state, ctx.camera.sw, ctx.camera.sh);

  const go = (ctx, tk, ms, to, ez = smooth) => {
    const w = ctx.state, from = {}; for (const k in to) from[k] = w[k];
    return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez);
  };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const chord = (ctx, notes, vol = .04) => { for (const n of notes) ctx.sound.bell(n, vol); };
  const enter = (ctx, fig, more = {}, glow = 0) => { const w = ctx.state; Object.assign(w, BASE, fresh(), { begun: true, pieces: lay(fig) }, more); w.pieces[LAMP].glow = glow; return w; };
  const nearest = (from, to, n) => from + ((to - from) % n + n * 1.5) % n - n / 2;

  // Pieces rise, turn and settle one after another; `skip` stays where it is.
  function fly(ctx, tk, to, ms, { skip = [], high = .8, click = true } = {}) {
    const w = ctx.state, from = w.pieces.map(p => ({ ...p })), rang = [];
    return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 900) : ms, t => w.pieces.forEach((p, i) => {
      if (skip.includes(i)) return;
      const [x, y, a, f] = to[i], s = from[i], u = clamp((t - i * .045) / .73), k = smooth(u), arc = Math.sin(Math.PI * k);
      p.x = lerp(s.x, x, k) + arc * (y - s.y) * .16; p.y = lerp(s.y, y, k) - arc * (x - s.x) * .16 + arc * .3;
      p.a = lerp(s.a, nearest(s.a, a, TURN[KINDS[i]]), k); p.f = lerp(s.f, f, k); p.lift = arc * high;
      if (u >= 1 && !rang[i]) { rang[i] = true; if (click) ctx.sound.pluck(NOTES[i] * 2, .05, .9); }
    }), tk, t => t);
  }
  const trays = tall => tall ? [[-3, -5.3], [2.7, -5.2], [-.2, -5.9]] : [[-6.4, -.4], [5.9, 1.9], [5.9, -1.8]];
  const parted = (ctx, fig, ids, turns) => { const spots = trays(ctx.portrait); return FIGURES[fig].map((s, i) => { const k = ids.indexOf(i); return k < 0 ? s : [...spots[k], s[2] + turns[k], s[3]]; }); };

  const fits = (w, i) => {
    const p = w.pieces[i], n = TURN[KINDS[i]]; w.near = false;
    for (const j of w.open) {
      if (KINDS[j] !== KINDS[i]) continue;
      const [x, y, a] = FIGURES[w.fig][j]; if (Math.hypot(p.x - x, p.y - y) > .95) continue;
      const off = Math.abs(nearest(0, a - Math.round(p.want ?? p.a), n)); if (off < .1) return j; w.near = true;
    }
    return -1;
  };
  const settle = (ctx, tk, i, j) => {
    const w = ctx.state, p = w.pieces[i], s = { ...p }, [x, y, a, f] = FIGURES[w.fig][j], to = nearest(s.a, a, TURN[KINDS[i]]), far = Math.hypot(x - s.x, y - s.y);
    w.open = w.open.filter(k => k !== j); w.free = w.free.filter(k => k !== i); p.want = null; if (w.held?.i === i) w.held = null;
    return ctx.tween(200 + far * 130, t => { p.x = lerp(s.x, x, t); p.y = lerp(s.y, y, t); p.a = lerp(s.a, to, t); p.f = lerp(s.f, f, t); p.lift = lerp(s.lift, 0, t * t) + Math.sin(Math.PI * t) * .1 * far; }, tk)
      .then(() => { ctx.sound.stamp(); ctx.sound.pluck(NOTES[i] * 2, .1, 1.8); });
  };
  const point = (ctx, s) => { const v = view(ctx); return { x: (s.x - v.x) / v.u, y: (v.y - s.y) / v.u }; };
  const hand = (ctx, ev) => {
    const w = ctx.state;
    if (ev.type === 'down' && ev.screen) {
      const q = point(ctx, ev.screen); w.aimX = q.x * .5; w.aimY = q.y * .5;
      const i = w.free.map(k => [Math.hypot(w.pieces[k].x - q.x, w.pieces[k].y - q.y) / (KINDS[k] === 'L' ? 1.5 : 1), k]).sort((a, b) => a[0] - b[0])[0];
      if (i && i[0] < 1.35) { const p = w.pieces[i[1]]; w.held = { i: i[1], dx: p.x - q.x, dy: p.y - q.y, sx: q.x, sy: q.y, moved: false }; ctx.sound.pluck(NOTES[i[1]], .05, .6); }
    } else if (ev.type === 'move' && w.held && ev.screen) {
      const q = point(ctx, ev.screen), h = w.held, p = w.pieces[h.i]; if (Math.hypot(q.x - h.sx, q.y - h.sy) > .22) h.moved = true;
      if (h.moved) { const v = view(ctx), mx = v.sw / 2 / v.u - .6; p.x = clamp(q.x + h.dx, -mx, mx); p.y = clamp(q.y + h.dy, -7, 5); w.aimX = q.x * .5; w.aimY = q.y * .5; }
    } else if ((ev.type === 'up' || ev.type === 'cancel') && w.held) {
      const h = w.held, p = w.pieces[h.i]; w.held = null;
      if (!h.moved && ev.type === 'up') { p.want = Math.round(p.want ?? p.a) + 1; ctx.sound.pluck(NOTES[h.i] * 1.5, .05, .5); }
      w.dropped = h.i;
    }
  };

  // The player fills the gold outlines; the button sets one piece at a time.
  async function build(ctx, tk, fig, ids, hint = T.dragHint) {
    const w = ctx.state; let ask = ctx.flags.AUTO; w.fig = fig; w.open = [...ids]; w.free = [...ids]; w.dropped = null;
    const offer = () => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); ctx.action(T.put, () => { ask = true; }); };
    offer();
    while (w.open.length) {
      await ctx.frame(tk);
      if (ask) { ask = ctx.flags.AUTO; w.held = null; const i = w.free[0], j = w.open.find(k => KINDS[k] === KINDS[i]); await settle(ctx, tk, i, j); if (w.open.length) offer(); continue; }
      if (w.dropped === null) continue;
      const i = w.dropped, j = fits(w, i); w.dropped = null;
      if (j >= 0) { await settle(ctx, tk, i, j); if (w.open.length) offer(); } else ctx.hint(w.near ? T.turnHint : hint);
    }
    ctx.action(null); ctx.hint(null); ctx.mode(null); w.held = null; w.fig = null;
  }
  const become = async (ctx, tk, shape, ms = 2400) => {
    const w = ctx.state; if (w.shape && w.uForm > .02) await go(ctx, tk, ms * .4, { uForm: 0 }); w.shape = shape; ctx.sound.wind(ms / 1000, .025, 1500); await go(ctx, tk, ms * .6, { uForm: 1 });
  };
  const AWAY = tall => tall ? [[-3, 7.8, 5, 0], [3.2, 7.4, 1, 0], [-3.4, -7.4, 1, 0], [0, -8.4, 1, 0], [3.4, -7.8, 5, 0], [-6, 0, 1, 0], [6, 1, 5, 0]] : [[-8.4, 2.9, 5, 0], [8.3, -2.2, 1, 0], [-7.6, -3.3, 1, 0], [8.6, 3.6, 1, 0], [6.4, 5.3, 5, 0], [-5, 5.4, 1, 0], [9.4, .6, 5, 0]];

  const frame = camera => { const { sw, sh, portrait } = camera; return { sw, sh, tall: portrait, x: sw * .5, y: sh * (portrait ? .4 : .42), s: Math.min(sw * .74, sh * .56) }; };
  function paintMask(ctx) {
    const w = ctx.state; if (w.uForm < .005) return;
    const { mask, pen: g } = world, f = frame(ctx.camera), k = Math.min(1, 1100 / Math.max(f.sw, f.sh)), mw = Math.round(f.sw * k), mh = Math.round(f.sh * k);
    if (mask.width !== mw || mask.height !== mh) { mask.width = mw; mask.height = mh; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, mw, mh); g.setTransform(k, 0, 0, k, 0, 0);
    if (old[w.shape]) { drawAncient(g, old[w.shape], f.x, f.y, f.s, '#fff'); return; }
    if (!w.shape) return;
    const gl = ctx.writeStage?.gl, on = w.shape === 'ink' && gl, intro = w.shape === 'intro';
    let prog = on ? ctx.tracer.progress : WHOLE, s = on ? gl.s : f.s / 100, x = on ? gl.cx : f.x, y = on ? gl.cy : f.y;
    if (intro) { s = Math.min(f.sw * .56, f.sh * (f.tall ? .32 : .46)) / 100; x = f.sw / 2; y = f.sh * (f.tall ? .22 : .13) + 50 * s; prog = w.intro; }
    g.translate(x, y); g.scale(s, s); g.translate(-50, -50); drawMmahGlyph(g, paths, dense, prog, { ghostAlpha: on ? .34 : 0, inkColor: '#fff', ghostColor: '#fff' });
  }
  // Without WebGL the same story plays as flat inlay.
  function paintPlain(ctx, g) {
    const w = ctx.state, v = view(ctx); g.fillStyle = '#0d0708'; g.fillRect(0, 0, v.sw, v.sh); g.lineJoin = 'round';
    if (w.uBox > .02) { g.globalAlpha = w.uBox; g.strokeStyle = '#d9a856'; g.lineWidth = 2; g.strokeRect(v.x - 2.17 * v.u, v.y - 2.17 * v.u, 4.34 * v.u, 4.34 * v.u); g.globalAlpha = 1; }
    w.pieces.forEach((p, i) => {
      if (p.show * w.uPieces < .01) return; const o = outline(i, p); g.globalAlpha = p.show * w.uPieces; g.beginPath(); o.forEach(([x, y], n) => g[n ? 'lineTo' : 'moveTo'](v.x + x * v.u, v.y - y * v.u)); g.closePath();
      g.fillStyle = `hsl(${Math.round(150 + HUES[i] * 260) % 360} 38% ${60 + p.glow * 18}%)`; g.fill(); g.strokeStyle = '#d9a856'; g.lineWidth = 2; g.stroke();
    });
    g.globalAlpha = 1;
    if (w.uForm > .02) { g.save(); g.globalCompositeOperation = 'lighten'; g.globalAlpha = w.uForm; g.drawImage(world.mask, 0, 0, v.sw, v.sh); g.restore(); }
  }
  function paintSlots(ctx, g, clock) {
    const w = ctx.state; if (!w.fig) return; const v = view(ctx); g.save(); g.lineJoin = 'round'; g.strokeStyle = '#ffd98e'; g.shadowColor = '#e8a63c'; g.shadowBlur = 10; g.lineWidth = Math.max(1.4, v.u * .028); g.setLineDash([v.u * .14, v.u * .1]);
    g.globalAlpha = ctx.flags.reduceMotion ? .85 : .7 + .25 * Math.sin(clock / 420);
    for (const j of w.open) { const [x, y, a, f] = FIGURES[w.fig][j]; g.beginPath(); outline(j, { x, y, a, f }).forEach(([px, py], n) => g[n ? 'lineTo' : 'moveTo'](v.x + px * v.u, v.y - py * v.u)); g.closePath(); g.stroke(); }
    g.restore();
  }
  function paintWord(ctx, g) {
    const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .1 : Math.min(sw * .05, sh * .085), x = tall ? sw / 2 - z * .65 : sw * .86, y = tall ? sh * .69 : sh * .36;
    g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = '#0d0708'; g.shadowBlur = 12;
    [...w.word].forEach((c, i) => { g.fillStyle = c === '方' ? '#e9b75c' : '#f6ead2'; g.fillText(c, tall ? x + i * z * 1.3 : x, tall ? y : y + i * z * 1.3); }); g.restore();
  }

  return {
    ...meta, seed: 713,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { world ||= live ? createLacquerWorld() : null; return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    update(ctx, dt) {
      const w = ctx.state, k = 1 - Math.exp(-Math.min(dt, 60) / 90); w.pieces.forEach((p, i) => {
        if (p.want != null) { p.a = lerp(p.a, p.want, k); if (Math.abs(p.a - p.want) < .01) { p.a = p.want; p.want = null; } }
        if (w.free.includes(i)) p.lift = lerp(p.lift, w.held?.i === i ? .85 : .22, k);
      });
      const drift = ctx.flags.reduceMotion ? 0 : w.uTime, e = 1 - Math.exp(-Math.min(dt, 60) / 700);
      w.eyeX = lerp(w.eyeX, w.aimX + Math.sin(drift * .23) * 2.6, e); w.eyeY = lerp(w.eyeY, w.aimY + Math.cos(drift * .17) * 1.7, e);
    },
    draw(ctx, clock) {
      if (!live) return;
      const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, intro = !w.begun && !ctx.writeStage.entered, stage = ctx.writeStage;
      w.uTime = 20 + (ctx.flags.reduceMotion ? 0 : clock / 1000);
      if (intro) { w.intro = [...WHOLE]; if (!ctx.flags.reduceMotion && clock < ctx.penTiming.duration) ctx.penTiming.sample(clock, w.intro); Object.assign(w, { shape: 'intro', uForm: 1, uPieces: 0 }); }
      if (stage.gl) {
        stage.boardAlpha = 0; const at = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: at.x, cy: at.y, s: stage.gl.s / ctx.camera.cv.k });
        if (stage.entered && !w.words) Object.assign(w, BASE, { shape: 'ink', uForm: 1, uPieces: 0 });
      }
      paintMask(ctx);
      if (world.live) { world.render(w, view(ctx), dpr); g.drawImage(world.canvas, 0, 0, sw, sh); } else paintPlain(ctx, g);
      paintSlots(ctx, g, clock); paintWord(ctx, g);
      const q = g.createLinearGradient(0, sh * .7, 0, sh); q.addColorStop(0, '#0d070800'); q.addColorStop(1, '#0d0708cc'); g.fillStyle = q; g.fillRect(0, sh * .7, sw, sh * .3);
    },
    scenes: [
      { id: 'sOpen', label: '出门', async enter(ctx, tk) {
        const w = enter(ctx, 'square', { uBox: 1, zoom: 1.24 }); ctx.sound.pluck(146.83, .1, 3); ctx.bg(go(ctx, tk, 9000, { zoom: 1.12 })); await ctx.wait(700, tk);
        await say(ctx, tk, '出门', T.open1, 700);
        const far = say(ctx, tk, '出门', T.open2, 600); ctx.bg(far);
        for (const [i, [x, y]] of [[3, 0], [-3, 0], [0, -2], [0, 2]].entries()) { w.aimX = x * 1.5; w.aimY = y * 1.5; ctx.sound.bell(NOTES[i + 2], .04); await ctx.wait(620, tk); }
        w.aimX = w.aimY = 0; await far; await say(ctx, tk, '出门', T.open3, 700);
        const told = say(ctx, tk, '出门', T.split, 500); ctx.bg(told); ctx.sound.stamp(); ctx.bg(go(ctx, tk, 2400, { zoom: 1, uBox: .25 }));
        await fly(ctx, tk, FIGURES.square.map(([x, y, a, f], i) => [x * 1.75, y * 1.6, a + (i % 2 ? .5 : -.5), f]), 2400); await told;
      } },
      { id: 'sBoat', label: '渡河', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, 'square'), ids = [1, 4]; w.pieces.forEach((p, i) => { p.x *= 1.75; p.y *= 1.6; p.a += i % 2 ? .5 : -.5; });
        ctx.sound.wind(6, .03, 420); ctx.bg(go(ctx, tk, 2600, { uSea: 1 })); await fly(ctx, tk, parted(ctx, 'boat', ids, [-1, -2]), 2800);
        await ctx.caption('渡河', T.boat, tk, 300); if (ctx.flags.AUTO) await ctx.captionDone(tk); await build(ctx, tk, 'boat', ids);
        chord(ctx, [146.83, 220, 293.66]); ctx.bg(ctx.tween(1400, t => { w.pieces[LAMP].glow = t * .7; }, tk));
        const at = w.pieces.map(p => p.y), told = say(ctx, tk, '渡河', T.boatDone, 700); ctx.bg(told); ctx.sound.wind(4, .035, 380);
        await ctx.tween(4600, t => { w.pieces.forEach((p, i) => { p.y = at[i] + Math.sin(t * 12.566) * .13 * (1 - t); }); w.aimX = t * 5; }, tk, t => t); w.aimX = 0; await told;
      }, async done(ctx) { enter(ctx, 'boat', { uSea: 1 }, .7); } },
      { id: 'sBird', label: '过山', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, 'boat', { uSea: 1 }, .7), ids = [0, 1, 5];
        ctx.bg(go(ctx, tk, 2600, { uSea: 0, uPeak: 1 })); await fly(ctx, tk, parted(ctx, 'bird', ids, [-1, -2, -1]), 2900);
        await ctx.caption('过山', T.bird, tk, 300); if (ctx.flags.AUTO) await ctx.captionDone(tk); await build(ctx, tk, 'bird', ids);
        chord(ctx, [196, 293.66, 392]); const home = w.pieces.map(p => ({ ...p })), told = say(ctx, tk, '过山', T.birdDone, 700); ctx.bg(told); ctx.sound.wind(5, .05, 700);
        // Two wingbeats: the large tiles turn about the bird's shoulder.
        await ctx.tween(5200, t => { const env = Math.sin(Math.PI * t), beat = Math.sin(t * 25) * env * .55; w.pieces.forEach((p, i) => { const s = home[i]; p.lift = .55 * env; p.y = s.y + env * .7; p.x = s.x + Math.sin(TAU * t) * .5;
          if (i < 2) { const r = (i ? -1 : 1) * beat * .7, dx = s.x + .9, dy = s.y; p.x = -.9 + dx * Math.cos(r) - dy * Math.sin(r) + Math.sin(TAU * t) * .5; p.y = dx * Math.sin(r) + dy * Math.cos(r) + env * .7; p.a = s.a + r * 8 / TAU; } }); }, tk, t => t); await told;
      }, async done(ctx) { enter(ctx, 'bird', { uPeak: 1 }, .7); } },
      { id: 'sHouse', label: '借宿', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, 'bird', { uPeak: 1 }, .7), ids = [0, 1, 4]; ctx.bg(ctx.tween(1600, t => { w.pieces[LAMP].glow = .7 * (1 - t); }, tk));
        ctx.bg(go(ctx, tk, 2800, { uPeak: 0, uNight: 1, uDark: .35 })); await fly(ctx, tk, parted(ctx, 'house', ids, [-2, -1, -2]), 2900);
        await ctx.caption('借宿', T.house, tk, 300); if (ctx.flags.AUTO) await ctx.captionDone(tk); await build(ctx, tk, 'house', ids);
        chord(ctx, [130.81, 196, 261.63]); await ctx.wait(700, tk); const told = say(ctx, tk, '借宿', T.lamp, 900); ctx.bg(told); await ctx.wait(1500, tk); ctx.sound.bell(523.25, .05);
        await ctx.tween(1800, t => { w.pieces[LAMP].glow = t * 1.05; }, tk); await told; await ctx.wait(600, tk);
      }, async done(ctx) { enter(ctx, 'house', { uNight: 1, uDark: .35 }, 1.05); } },
      { id: 'sHome', label: '归方', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, 'house', { uNight: 1, uDark: .35 }, 1.05), lamp = w.pieces[LAMP], ids = [1, 4, 5];
        await ctx.caption('归方', T.home, tk, 300); ctx.bg(go(ctx, tk, 3000, { uNight: .22, uDark: 0, uBox: 1 }));
        await fly(ctx, tk, parted(ctx, 'square', ids, [-2, -1, -2]), 3000, { skip: [LAMP] });
        // The window stays behind and shrinks into the distance.
        ctx.bg(ctx.tween(1800, t => { lamp.y = lerp(-1.4142, 8, t * t); lamp.x = lerp(.0858, -2.4, t); lamp.lift = t; }, tk)); await ctx.captionDone(tk); await build(ctx, tk, 'square', ids);
        ctx.sound.pluck(110, .09, 2.6); await say(ctx, tk, '归方', T.gap, 1500);
        const [tx, ty] = trays(ctx.portrait)[1], told = say(ctx, tk, '归方', T.back, 500); ctx.bg(told); ctx.sound.wind(4, .03, 900); Object.assign(lamp, { x: -3, y: 8, a: 0, f: 0 });
        await ctx.tween(4200, t => { lamp.x = lerp(-3, tx, t) - Math.sin(Math.PI * t) * 1.6; lamp.y = lerp(8, ty, t); lamp.a = t * 4; lamp.lift = 1 - t * .7; }, tk); lamp.a = 0; await told;
        await build(ctx, tk, 'square', [LAMP], T.lastHint);
        chord(ctx, [146.83, 220, 293.66, 440], .045); const end = say(ctx, tk, '归方', T.whole, 1000); ctx.bg(end);
        await ctx.tween(2600, t => { w.pieces.forEach((p, i) => { p.glow = i === LAMP ? 1.05 * (1 - t * .75) : Math.sin(Math.PI * clamp(t * 1.8 - i * .1)) * .3; }); }, tk); await go(ctx, tk, 1000, { uNight: 0 }); await end;
      }, async done(ctx) { enter(ctx, 'square', { uBox: 1 }, .26); } },
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        const w = enter(ctx, 'square', { uBox: 1 }, .26); ctx.sound.wind(4, .03, 500); ctx.bg(go(ctx, tk, 2200, { uBox: 0 })); await fly(ctx, tk, AWAY(ctx.portrait), 3000, { high: 1, click: false });
        await become(ctx, tk, 'oracle', 2600); ctx.sound.bell(220, .05); void ctx.speak(); await say(ctx, tk, '成字', T.oracle, 500); await say(ctx, tk, '成字', T.winds);
        await become(ctx, tk, 'seal', 3000); ctx.sound.bell(293.66, .05); await say(ctx, tk, '成字', T.seal, 400);
        await become(ctx, tk, 'now', 3000); ctx.sound.bell(440, .04); await go(ctx, tk, 500, { uPieces: 0 }); await say(ctx, tk, '成字', T.now, 300); await ctx.holdGlyph(tk);
      }, async done(ctx) { enter(ctx, 'square', { shape: 'now', uForm: 1, uPieces: 0 }); } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, w = enter(ctx, 'square', { shape: 'ink', uForm: 1, uPieces: 0, words: true });
        FIGURES.square.forEach((_, i) => { const [x, y, a, f] = AWAY(ctx.portrait)[i]; Object.assign(w.pieces[i], { x, y, a, f }); });
        ctx.bg(ctx.tween(700, t => { stage.glyphAlpha = ink * (1 - t); }, tk)); await go(ctx, tk, 1000, { uForm: 0, uPieces: 1 });
        const show = async (word, text, linger) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        const small = ctx.portrait ? .86 : 1;
        ctx.bg(go(ctx, tk, 2600, { uSea: 1, zoom: small })); await fly(ctx, tk, FIGURES.twin, 2700); w.pieces[LAMP].glow = .45; chord(ctx, [146.83, 220]);
        const y0 = w.pieces.map(p => p.y); ctx.bg(ctx.tween(5200, t => { w.pieces.forEach((p, i) => { if (i !== LAMP) p.y = y0[i] + Math.sin(t * 15) * .1 * Math.sin(Math.PI * t); }); }, tk, t => t)); await show('方舟', T.boats, 700); await ctx.wait(300, tk);
        ctx.bg(go(ctx, tk, 2600, { uSea: 0, zoom: 1 })); await fly(ctx, tk, FIGURES.house, 2500);
        const own = w.pieces.map(p => ({ ...p })); await ctx.wait(500, tk); ctx.sound.pluck(196, .1, 1.6);
        ctx.bg(ctx.tween(1700, t => { const r = -t * TAU / 4; w.pieces.forEach((p, i) => { const s = own[i]; p.x = s.x * Math.cos(r) - s.y * Math.sin(r); p.y = s.x * Math.sin(r) + s.y * Math.cos(r); p.a = s.a - t * 2; p.lift = Math.sin(Math.PI * t) * .7; }); }, tk).then(() => ctx.sound.bell(392, .05)));
        await show('方向', T.way, 700); await ctx.wait(900, tk);
        ctx.bg(go(ctx, tk, 2600, { uNight: 1, uDark: .35 })); await fly(ctx, tk, FIGURES.house, 2300); ctx.bg(ctx.tween(2000, t => { w.pieces[LAMP].glow = lerp(.45, 1.1, t); }, tk)); ctx.sound.bell(523.25, .05); await show('大方', T.kind, 1000);
      }, async done(ctx) { enter(ctx, 'house', { uNight: 1, uDark: .35, words: true }, 1.1); } },
      { id: 'sFinale', label: '无隅', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, 'house', { uNight: 1, uDark: .35, words: true }, 1.1); ctx.bg(go(ctx, tk, 2600, { uNight: 0, uDark: 0, uBox: 1 })); await fly(ctx, tk, FIGURES.square, 2600);
        await say(ctx, tk, '无隅', T.end1, 900); ctx.sound.wind(5, .03, 500); ctx.bg(go(ctx, tk, 3200, { zoom: 2.6, uBox: 0 }, t => t * t)); await say(ctx, tk, '无隅', T.end2, 1500); chord(ctx, [146.83, 220, 293.66, 440]);
        ctx.bg(go(ctx, tk, 2600, { zoom: 1 })); await fly(ctx, tk, FIGURES.square.map(([x, y, a, f], i) => [x * 1.8, y * 1.7, a + (i % 3 - 1), f]), 2600);
        w.free = [0, 1, 2, 3, 4, 5, 6]; ctx.mode('play'); if (!ctx.flags.AUTO) ctx.hint(T.playHint);
      } },
    ],
  };
}
