// 脉 (mài) — listen with your fingers: one network, first a wrist, then a tree, a leaf, a river.
import { 永, 脉 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { createVeins } from './mai_vein_world.mjs';

const T = {
  open: '冬天，奶奶把三根手指，轻轻搭在孩子的手腕上。', hush: '“嘘，别说话。你的身体里，有一条河。”',
  heard: '一下，一下。从心里出发，一直走到指尖。', old: '两千多年前的《黄帝内经》说：“脉者，血之府也。”脉，是血住的地方。',
  tree: '孩子跑到院子里，把手搭在树上。奶奶，树也有脉吗？', slow: '“有。只是冬天的树，跳得很慢很慢。你要等它。”', leaf: '他等了整整一个冬天。树，发了一片叶子。', same: '叶子上的脉，和他的手，长得一样。',
  land: '河还冻着。奶奶说：“大地也有脉。春天一到，它就醒了。”', awake: '《国语》写春天，说“土乃脉发”：土地的脉，动起来了。',
  years: '后来，孩子长大了，奶奶老了。这一次，换他把手指，搭在奶奶的手腕上。', weak: '跳得很慢，很慢。像冬天的树。', wait: '他没有说话。他知道，要等。', spring: '一下，一下。河，还在流。',
  yong: '小篆的“永”，画的是一条长长的流水，还有分出去的支流。', seal: '把“永”反过来，就是分岔的水。旁边加上“肉”，就是身体里的水：脉。', blood: '还有一个更古老的写法，旁边不是“肉”，是“血”。《说文解字》说：“血理分衺行体者。”', now: '今天的“脉”，右边又写回了“永”。月字旁，就是当年的“肉”。',
  write: '先写左边的“月”，再写右边的“永”。最后一捺，像水流出去。', done: '脉。身体里的河，大地上的血。',
  wLeaf: '叶脉：一片叶子里，也有许多条小路。', wLand: '山脉：山连着山，像大地的筋骨。', wLook: '脉脉：在这里读 mò mò。不说话，只是看着你。“盈盈一水间，脉脉不得语。”',
  end1: '现在，把手指搭在自己的手腕上。', end2: '你听，它一直在。',
  holdHint: '按住手腕，别动，安静地听', tapHint: '等树跳一下，就点一下', iceHint: '从河口往上划，把冰化开', cunHint: '把三根手指，一根一根搭上去', playHint: '跟着自己的脉搏点一点', listen: '听一听', wait1: '等它跳', melt: '化开冰', touch: '搭上手指',
};
const TITLE = '身体里的河', SUB = '手腕、树叶和大河，长着同一张网。', NOTE = '祖孙故事是虚构的，手、树、叶、河互变是艺术联想，不是看病的方法。字源据《说文解字》，未找到可靠的甲骨文。';
const SCENES = [['sOpen', '手腕'], ['sTree', '等树'], ['sLand', '化冰'], ['sOld', '换我'], ['sGlyph', '古字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '一直在']];

export const meta = {
  id: 'mai', glyph: '脉', pinyin: 'mài', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_mai.html',
  theme: { bg: '#e9e1d2', paper: '#4a2a22', accent: '#a3352a', accentHi: '#7a1f18', cinnabar: '#a3352a', ink: '#3a211b' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'xuan', strokeNames: ['撇', '横折钩', '横', '横', '点', '横折钩', '横撇', '撇', '捺'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', '叶脉', '山脉', '脉脉', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#a3352a}#intro .pinyin{color:#4a2a22;font-style:normal;letter-spacing:.2em}#intro .mean{color:#4a2a22;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#4a2a22}.introBottom .meta,body #note{color:#4a2a22}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#4a2a22;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #e9e1d2,0 0 5px #e9e1d2,0 0 16px #e9e1d2,0 0 34px #e9e1d2}
.haqi-sub-trans{color:#4a2a22;text-shadow:0 0 6px #e9e1d2}
body.writing #caption{background:#e9e1d2b0;border:0;border-radius:0}
.startRow #start,#caption #action{color:#4a2a22;background:#e9e1d2b0;border:1px solid #4a2a2266;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#a3352a22}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#4a2a22;border-radius:0}
.startRow #playMode{border-color:#4a2a2266}#playMode option{color:#e9e1d2;background:#fff}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#4a2a2266}
#progress li,#progress li.on,#progress li:hover,#brand{color:#4a2a22;text-shadow:0 0 3px #e9e1d2,0 0 8px #e9e1d2}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#4a2a22;opacity:.2}#progress li::before,#progress li.done::before{background:#4a2a22;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#a3352a;box-shadow:none;transform:scale(1.5)}
#hint{background:#e9e1d2d9;border:0;border-radius:99px;color:#4a2a22;text-shadow:0 0 10px #e9e1d2,0 0 3px #e9e1d2}#hint span{letter-spacing:.2em}`,
};

const KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif', HAND = [1, 0, 0, 0], TREE = [0, 1, 0, 0], LEAF = [0, 0, 1, 0], RIVER = [0, 0, 0, 1];
const BASE = { b0: 1, b1: 0, b2: 0, b3: 0, fill: 2, cold: 0, zoom: 1, py: 0, bare: 0, shape: null, lit: 0, flip: 1, word: null, wordA: 0, words: false, dots: 0, showDots: 0, mouth: 0 };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const as = b => ({ b0: b[0], b1: b[1], b2: b[2], b3: b[3] }), CUN = [[-.02, .62], [-.02, .74], [-.02, .86]], MOUTH = [0, .60];

export default function createStory(RT, DATA) {
  const { drawMmahGlyph } = RT, strokes = DATA.strokes || [], live = strokes.length > 0, shapes = {};
  if (live) {
    for (const [k, f] of [['yong', 永.seal], ['seal', 脉.seal], ['blood', 脉.bigseal]]) { const a = ancientForm(f); shapes[k] = g => drawAncient(g, a, 50, 50, 100, '#f00'); }
    const paths = strokes.map(d => new Path2D(d)); shapes.now = g => { g.save(); g.translate(0, 88); g.scale(.0977, -.0977); g.fillStyle = '#f00'; paths.forEach(p => g.fill(p)); g.restore(); };
  }
  let B = null;
  const initial = () => ({ ...BASE, begun: false, hand: null, pulses: [], t: 0 });
  const view = ctx => { const { sw, sh } = ctx.camera, tall = ctx.portrait; return { sw, sh, tall, x: sw / 2, y: sh * (tall ? .43 : .46), u: Math.min(sh / 2.15, sw / (tall ? 1.55 : 2.6)) }; };
  const toWorld = (ctx, p) => { const v = view(ctx), w = ctx.state; return [(p.x - v.x) / (v.u * w.zoom), (p.y - v.y) / (v.u * w.zoom) + w.py]; };
  const enter = (ctx, look = {}) => Object.assign(ctx.state, BASE, { begun: true, hand: null, pulses: [] }, look);
  const go = (ctx, tk, ms, aim, ez = smooth) => { const o = ctx.state, was = {}; for (const k in aim) was[k] = o[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 700) : ms, t => { for (const k in aim) o[k] = lerp(was[k], aim[k], t); }, tk, ez); };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const ask = (ctx, hint, label, fn) => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); if (label) ctx.action(label, fn); };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); };
  const wait = async (ctx, tk) => ((await ctx.frame(tk)) ?? 50) * (ctx.flags.FAST < 1 ? 6 : 1);
  // Lub-dub; it also sends light out from the heart.
  const beat = (ctx, vol = .16, low = 58) => { ctx.sound.pluck(low, vol, .28); ctx.sound.pluck(low * .8, vol * .6, .4); ctx.state.pulses.push(-.4); };
  const hand = (ctx, ev) => { const w = ctx.state, p = ev.screen; if (ev.type === 'down' && p) w.hand = { x: p.x, y: p.y, tap: true }; else if (ev.type === 'move' && p && w.hand) Object.assign(w.hand, { x: p.x, y: p.y }); else if (ev.type === 'up' || ev.type === 'cancel') w.hand = null; if (ev.type === 'down') w.tap = p; };
  // A quiet beat under a stretch of story.
  const heart = (ctx, tk, gap, vol) => { const run = { on: true, gap, vol }; ctx.bg((async () => { let t = 0; while (run.on) { t += await wait(ctx, tk); if (t > run.gap) { t = 0; if (run.on) beat(ctx, run.vol); } } })()); return run; };

  const listen = async (ctx, tk) => {
    const w = ctx.state; let help = ctx.flags.AUTO, t = 700; ask(ctx, T.holdHint, T.listen, () => { help = true; });
    while (w.fill < 1.5) { const dt = await wait(ctx, tk); if (help || w.hand) { t += dt; if (t > 860) { t = 0; beat(ctx); } w.fill = Math.min(1.5, w.fill + dt / 4300); } else w.fill = Math.max(.02, w.fill - dt / 5200); }
    rest(ctx);
  };
  const catchBeat = async (ctx, tk) => {
    const w = ctx.state; let help = ctx.flags.AUTO, t = 1200, open = 0, caught = 0; w.tap = null; ask(ctx, T.tapHint, T.wait1, () => { help = true; });
    while (caught < 3) { const dt = await wait(ctx, tk); t += dt; open -= dt; if (t > 2900) { t = 0; open = 1500; w.tap = null; beat(ctx, .13, 46); } if (open > 0 && (w.tap || help && open < 1100)) { w.tap = null; open = 0; caught++; ctx.sound.bell([392, 440, 523.25][caught - 1], .04); ctx.bg(go(ctx, tk, 900, { fill: .1 + caught * .47 })); } w.tap = null; }
    rest(ctx); await go(ctx, tk, 700, { fill: 1.6 });
  };
  const thaw = async (ctx, tk) => {
    const w = ctx.state; let help = ctx.flags.AUTO, far = -.2, note = 0; ctx.bg(go(ctx, tk, 600, { mouth: 1 })); ask(ctx, T.iceHint, T.melt, () => { help = true; });
    while (w.fill < 1.5) {
      const dt = await wait(ctx, tk); if (help) far += dt / 2600; else if (w.hand) { const [x, y] = toWorld(ctx, w.hand); let hit = -9; for (const l of B.lines) if (l.level < 2) for (let i = 0; i < l.at.length; i++) { const p = l.pos.river[i]; if (l.at[i] < far + .28 && Math.hypot(p[0] - x, p[1] - y) < .16) hit = Math.max(hit, l.at[i]); } if (hit > far) far = Math.min(hit, far + dt / 420); }
      if (far > 0) w.mouth = Math.max(0, w.mouth - dt / 500); if (far > .88) far += dt / 900; w.fill += (far + .06 - w.fill) * Math.min(1, dt / 160); w.cold = 1 - smooth(clamp((w.fill - .1) / 1.25)); if (far > note) { note += .15; ctx.sound.bell(330 + note * 330, .025); }
    }
    rest(ctx); await go(ctx, tk, 900, { cold: 0, fill: 2 });
  };
  const threeFingers = async (ctx, tk) => {
    const w = ctx.state; let help = ctx.flags.AUTO, t = 0; w.tap = null; ctx.bg(go(ctx, tk, 700, { showDots: 1 })); ask(ctx, T.cunHint, T.touch, () => { help = true; });
    while (w.dots < 3) { const dt = await wait(ctx, tk); t += dt; let on = help && t > 750; if (w.tap) { const [x, y] = toWorld(ctx, w.tap); w.tap = null; on = Math.hypot(x - CUN[w.dots][0], y - CUN[w.dots][1]) < .16; } if (on) { t = 0; w.dots++; ctx.sound.pluck(98 + w.dots * 16, .07, .5); } }
    rest(ctx);
  };

  function paintWord(ctx, g) { const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .12 : Math.min(sw * .055, sh * .1), n = w.word.length; g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = '#f4ecdc'; g.shadowBlur = 14; [...w.word].forEach((c, i) => { g.fillStyle = c === '脉' ? '#a3352a' : '#3a211b'; const x = sw * (tall ? .5 : .84) + (tall ? (i - (n - 1) / 2) * z * 1.25 : 0), y = tall ? sh * .74 : sh * .40 + (i - (n - 1) / 2) * z * 1.25; for (let k = 0; k < 3; k++) g.fillText(c, x, y); }); g.restore(); }

  return {
    ...meta, seed: 877,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { if (live) B ||= createVeins(); return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    draw(ctx, clock) {
      if (!live) return; const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, stage = ctx.writeStage, still = ctx.flags.reduceMotion, now = clock / 1000, dt = clamp(now - w.t, 0, .1); w.t = now;
      if (!w.begun && !stage.entered) { const s = still ? 0 : (now / 5) % 4, k = Math.floor(s), f = smooth(clamp((s - k - .55) / .45)), b = [0, 0, 0, 0]; b[k] = 1 - f; b[(k + 1) % 4] += f; Object.assign(w, as(b), { fill: 2, bare: 0, zoom: .74, py: .30, cold: 0 }); if (!still && Math.floor(now / 1.2) !== w.tick) { w.tick = Math.floor(now / 1.2); w.pulses.push(-.4); } }
      if (stage.gl) { stage.boardAlpha = 0; const c = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: c.x, cy: c.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) { if (!w.begun) enter(ctx); Object.assign(w, as(HAND), { bare: 1, shape: null }); } }
      w.pulses = w.pulses.map(p => p + dt * .95).filter(p => p < 1.7); const v = view(ctx), body = [w.b0, w.b1, w.b2, w.b3], m = B.begin(sw, sh, dpr); m.save(); m.translate(v.x, v.y); m.scale(v.u * w.zoom, v.u * w.zoom); m.translate(0, -w.py);
      if (w.bare < 1) B.paint(body, { fill: w.fill, pulses: w.pulses, thin: 1 - w.bare, fade: 1 - w.bare });
      if (w.shape && w.lit > .01) { const s = v.tall ? .0112 : .0118; m.globalAlpha = w.lit; m.globalCompositeOperation = 'lighten'; m.translate(0, w.py - .06); m.scale(s * w.flip, s); m.translate(-50, -50); shapes[w.shape](m); }
      m.restore(); if (B.live) { B.render({ body, cold: w.cold }, w.t); g.drawImage(B.canvas, 0, 0, sw, sh); } else B.flat(g, sw, sh, body, w.cold);
      if (w.showDots > .01) { g.save(); CUN.forEach(([x, y], i) => { const X = v.x + x * v.u * w.zoom, Y = v.y + (y - w.py) * v.u * w.zoom, r = v.u * w.zoom * .05, on = i < w.dots, next = i === w.dots; g.globalAlpha = w.showDots * (on ? .95 : next ? .9 : .4); g.lineWidth = 2; g.strokeStyle = '#7a1f18'; g.beginPath(); g.arc(X, Y, r * (next && !still ? 1.12 + .14 * Math.sin(w.t * 4) : 1), 0, 7); g.stroke(); if (on) { g.fillStyle = '#f3c0a4e0'; g.fill(); } }); g.restore(); }
      if (w.mouth > .01) { g.save(); g.globalAlpha = w.mouth * .9; g.lineWidth = 2; g.strokeStyle = '#7a1f18'; g.beginPath(); g.arc(v.x + MOUTH[0] * v.u * w.zoom, v.y + (MOUTH[1] - w.py) * v.u * w.zoom, v.u * .07 * (still ? 1 : 1.1 + .14 * Math.sin(w.t * 4)), 0, 7); g.stroke(); g.restore(); }
      const y0 = w.begun ? .76 : .52, q = g.createLinearGradient(0, sh * y0, 0, sh); q.addColorStop(0, '#efe7d800'); q.addColorStop(.4, '#efe7d8d8'); q.addColorStop(1, '#efe7d8fa'); g.fillStyle = q; g.fillRect(0, sh * y0, sw, sh * (1 - y0)); const u = g.createLinearGradient(0, 0, 0, sh * .13); u.addColorStop(0, '#efe7d8f2'); u.addColorStop(1, '#efe7d800'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .13); paintWord(ctx, g);
    },
    scenes: [
      { id: 'sOpen', label: '手腕', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, { fill: .02, zoom: 1.25, py: .34 }); await say(ctx, tk, '手腕', T.open, 700); await say(ctx, tk, '手腕', T.hush, 500); ctx.bg(go(ctx, tk, 5200, { zoom: .98, py: .08 })); await listen(ctx, tk); const h = heart(ctx, tk, 1000, .10); await say(ctx, tk, '手腕', T.heard, 1300); await say(ctx, tk, '手腕', T.old, 1300); h.on = false;
      }, async done(ctx) { enter(ctx); } },
      { id: 'sTree', label: '等树', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, { fill: 1.6 }); ctx.sound.wind(5, .05, 420); ctx.bg(go(ctx, tk, 3200, { ...as(TREE), fill: .02 })); await say(ctx, tk, '等树', T.tree, 900); await say(ctx, tk, '等树', T.slow, 500); await catchBeat(ctx, tk);
        for (const n of [261.63, 329.63, 392]) ctx.sound.bell(n, .035); ctx.bg(go(ctx, tk, 4200, as(LEAF))); await say(ctx, tk, '等树', T.leaf, 2100); await go(ctx, tk, 1900, as(HAND)); ctx.bg((async () => { await ctx.wait(900, tk); await go(ctx, tk, 1900, as(LEAF)); })()); await say(ctx, tk, '等树', T.same, 2400);
      }, async done(ctx) { enter(ctx, as(LEAF)); } },
      { id: 'sLand', label: '化冰', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, as(LEAF)); await go(ctx, tk, 2600, { ...as(RIVER), cold: 1, fill: .02, zoom: .82, py: .14 }); await say(ctx, tk, '化冰', T.land, 700); await thaw(ctx, tk); const h = heart(ctx, tk, 1500, .10); await say(ctx, tk, '化冰', T.awake, 2600); h.on = false;
      }, async done(ctx) { enter(ctx, { ...as(RIVER), zoom: .82, py: .14 }); } },
      { id: 'sOld', label: '换我', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { ...as(RIVER), zoom: .82, py: .14 }); await go(ctx, tk, 3000, { ...as(HAND), cold: 1, zoom: 1.12, py: .38, fill: .02 }); await say(ctx, tk, '换我', T.years, 700); await threeFingers(ctx, tk); const h = heart(ctx, tk, 2700, .08); ctx.bg(go(ctx, tk, 9000, { fill: .85 })); await say(ctx, tk, '换我', T.weak, 1900); await say(ctx, tk, '换我', T.wait, 2300); h.gap = 1350; h.vol = .13; ctx.bg(go(ctx, tk, 4200, { fill: 1.7, zoom: .98, py: .08, showDots: 0 })); await say(ctx, tk, '换我', T.spring, 3000); h.on = false; w.dots = 0;
      }, async done(ctx) { enter(ctx, { cold: 1 }); } },
      { id: 'sGlyph', label: '古字', async enter(ctx, tk) {
        const w = enter(ctx, { cold: 1 }); await go(ctx, tk, 1900, { ...as(RIVER), cold: 0, bare: 1 }); const show = async (shape, text, ms = 1700) => { if (w.lit > .01) await go(ctx, tk, 500, { lit: 0 }); w.shape = shape; w.flip = 1; ctx.sound.pluck(130.81, .08, 1.4); ctx.bg(go(ctx, tk, 1200, { lit: 1 })); await say(ctx, tk, '古字', text, ms); };
        await show('yong', T.yong); await go(ctx, tk, 1500, { flip: -1 }); await show('seal', T.seal, 2100); await show('blood', T.blood, 1700); await show('now', T.now, 1500); await go(ctx, tk, 700, { lit: 0 }); await go(ctx, tk, 700, as(HAND));
      }, async done(ctx) { enter(ctx, { bare: 1 }); } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, w = enter(ctx, { ...as(LEAF), words: true, bare: 1 }); await ctx.tween(1300, t => { stage.glyphAlpha = ink * (1 - t); w.bare = 1 - t; }, tk); const h = heart(ctx, tk, 1700, .06);
        const show = async (word, text, aim, ms) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); const move = go(ctx, tk, ms, aim); ctx.bg(move); await say(ctx, tk, '词意', text, 1700); await move; await ctx.wait(800, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        await show('叶脉', T.wLeaf, { zoom: 1.35, py: -.1 }, 3000); await show('山脉', T.wLand, { ...as(RIVER), zoom: .86, py: 0 }, 3200); await show('脉脉', T.wLook, { ...as(HAND), zoom: .95, py: .06 }, 3400); h.on = false;
      }, async done(ctx) { enter(ctx, { words: true }); } },
      { id: 'sFinale', label: '一直在', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, { words: true }); ctx.writeStage.glyphAlpha = 0; const h = heart(ctx, tk, 1000, .10); await say(ctx, tk, '一直在', T.end1, 1700); await say(ctx, tk, '一直在', T.end2, 1500); ctx.mode('play'); if (ctx.flags.AUTO) return; h.on = false; w.tap = null; ctx.hint(T.playHint);
        // Four of your own beats and the network takes its next body.
        ctx.bg((async () => { const order = [HAND, TREE, LEAF, RIVER]; let n = 0, idle = 0, gap = 1000, since = 0; for (;;) { const dt = await wait(ctx, tk); idle += dt; since += dt; if (w.tap) { w.tap = null; if (since < 2400) gap = clamp(since, 420, 1900); since = idle = 0; beat(ctx); if (++n % 4 === 0) ctx.bg(go(ctx, tk, 1800, as(order[n / 4 % 4]))); } else if (idle > 2600 && since > gap) { since = 0; beat(ctx, .08); } } })());
      } },
    ],
  };
}
