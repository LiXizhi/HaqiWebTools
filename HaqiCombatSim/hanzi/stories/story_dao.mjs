// 到 (dào) — "tell me when you get there": the player walks a child across a sheet of stamps, writes a one-word letter, and sends it all the way home.
import { 至, 到 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { createSheet, at, CELLS } from './dao_stamp_world.mjs';

const T = {
  leave: '孩子要出远门。妈妈只说了一句：“到了，说一声。”',
  river: '河很宽。船到了对岸，家就远了一点。',
  hill: '山很高。翻过去，就看不见家了。',
  sand: '沙漠很大。脚印走着走着，就被风抹平了。',
  night: '夜很长。他数着星星走，把天走亮了。',
  far: '海边亮着一盏灯。他到了，可是家里还不知道。',
  poem: '唐代的岑参在路上遇见熟人，也只来得及托一句：“马上相逢无纸笔，凭君传语报平安。”',
  arrow: '甲骨文的“至”，是一支箭落下来，扎在地上。箭到了。',
  bird: '许慎却看成一只鸟。《说文解字》说，“不”是鸟飞上去不下来，“至”是鸟从高处落到地上。',
  man: '金文的“到”，在落地的箭旁边，站着一个人。人也到了。',
  knife: '到了小篆，“人”写成了“刀”，用来表示读音。《说文解字》说它“从至，刀声”。',
  write: '纸很小，写不下太多话。他想了想，只写一个字。',
  done: '信上只有一个字：到。',
  send: '信要沿着来时的路，一站一站往回走。',
  mark: '每到一站，信就落一次地，盖一个小小的“至”。',
  home: '信到了家。那一个字，妈妈看了很久。',
  stamp: '从前的信寄到了，邮局会盖一个“落地戳”，记下它是哪天到的。',
  gold: '杜甫说：“烽火连三月，家书抵万金。”',
  wHome: '到家：灯亮着，门开着。',
  wSee: '看到：看，是眼睛出发。看到，是眼睛到了。',
  wThink: '想到：人还没到，心先到了。',
  end1: '去的时候，过了河，翻了山，走过沙漠和长夜。',
  end2: '可是你看，海边和家，原来只隔着一行齿孔。',
  walkHint: '拖着孩子，沿着路往前走', flingHint: '往后拉，再松手，把信送出去', shortHint: '落得太近了。朝下一站，再用力一点', stampHint: '点一下信纸，盖上落地戳', playHint: '点一点邮票，到哪儿都盖个戳',
  walkOne: '往前走', flingOne: '送一程', stampOne: '盖戳',
};
const TITLE = '到了，说一声', SUB = '一封只有一个字的信。', NOTE = '孩子和信的故事是虚构的。“只隔着一行齿孔”是邮票上的联想，不是字的来历。古文字为公版摹本。';
const SCENES = [['sLeave', '出门'], ['sRoad', '赶路'], ['sFar', '海边'], ['sGlyph', '古字'], ['sWrite', '写信'], ['sSend', '寄信'], ['sHome', '落地'], ['sWords', '词意'], ['sFinale', '齿孔']];

export const meta = {
  id: 'dao', glyph: '到', pinyin: 'dào', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_dao.html',
  theme: { bg: '#17201f', paper: '#f4ecd6', accent: '#e9b44c', accentHi: '#f4ecd6', cinnabar: '#a3332a', ink: '#5a1d14' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'xuan', strokeNames: ['横', '撇折', '点', '横', '竖', '提', '竖', '竖钩'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', '到家', '看到', '想到', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#e9b44c}#intro .pinyin{color:#f4ecd6;font-style:normal;letter-spacing:.2em}#intro .mean{color:#f4ecd6;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#f4ecd6}.introBottom .meta,body #note{color:#f4ecd6}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#f4ecd6;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #17201f,0 0 5px #17201f,0 0 16px #17201f,0 0 34px #17201f}
.haqi-sub-trans{color:#f4ecd6;text-shadow:0 0 6px #17201f}
body.writing #caption{background:#17201fb0;border:0;border-radius:0}
.startRow #start,#caption #action{color:#f4ecd6;background:#17201fb0;border:1px solid #f4ecd666;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#e9b44c22}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#f4ecd6;border-radius:0}
.startRow #playMode{border-color:#f4ecd666}#playMode option{color:#17201f;background:#fff}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#f4ecd666}
#progress li,#progress li.on,#progress li:hover,#brand{color:#f4ecd6;text-shadow:0 0 3px #17201f,0 0 8px #17201f}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#f4ecd6;opacity:.2}#progress li::before,#progress li.done::before{background:#f4ecd6;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#e9b44c;box-shadow:none;transform:scale(1.5)}
#hint{background:#17201fd9;border:0;border-radius:99px;color:#f4ecd6;text-shadow:0 0 10px #17201f,0 0 3px #17201f}#hint span{letter-spacing:.2em}`,
};

const TAU = Math.PI * 2, KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif', TONES = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25];
const LEGS = [[[142, 404], [230, 398], [400, 400]], [[0, 401], [72, 400], [336, 396], [400, 396]], [[0, 386], [90, 392], [150, 370], [214, 350], [270, 372], [250, 414], [206, 450], [204, 500]], [[200, 0], [186, 130], [150, 214], [160, 284], [90, 316], [0, 330]], [[400, 332], [0, 332]], [[400, 332], [262, 327]]];
const STOPS = [[5, 262, 327], [4, 296, 332], [3, 160, 270], [2, 214, 350], [1, 204, 398], [0, 142, 404]].map(p => at(...p)), DOOR = STOPS[5], HUT = STOPS[0];
const ROAD = LEGS.flatMap((leg, k) => leg.map(([x, y]) => [...at(k, x, y), k])), SUMS = ROAD.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - ROAD[i - 1][0], p[1] - ROAD[i - 1][1]) : 0), a), []), TOTAL = SUMS[SUMS.length - 1];
const ENTER = [1, 2, 3, 4, 5].map(k => SUMS[ROAD.findIndex(p => p[2] === k)]);
const INKED = '#3a1712', RED = '#a3332a', BASE = { px: 0, py: 0, pz: 1.7, plate: 0, cut: 1, dim: 0, lamp: 1, zoom: 1, words: false, letter: null, kid: true, mum: 1, thread: 0 };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [];
  const old = live ? { arrow: ancientForm(至.oracle), bird: ancientForm(至.seal), man: ancientForm(到.bronze), knife: ancientForm(到.seal) } : {};
  const shapes = { now: (g, c) => drawMmahGlyph(g, paths, dense, strokes.map(() => 1), { ghostAlpha: 0, inkColor: c, ghostColor: c }) }; for (const k in old) shapes[k] = (g, c) => drawAncient(g, old[k], 50, 50, 100, c);
  let sheet = null, shown = null;
  const initial = () => ({ ...BASE, begun: false, x: 0, y: 0, s: 0, hand: null, from: null, tapped: null, shape: null, word: null, wordA: 0, marks: [], posts: [], walked: 0 });
  // One stamp fills the view at zoom 1.
  const view = ctx => { const { sw, sh } = ctx.camera, w = ctx.state, tall = ctx.portrait; return { sw, sh, mid: tall ? .43 : .465, u: Math.min(sh * (tall ? .62 : .72) / 5, sw * .9 / 4) * w.zoom, x: w.x, y: w.y }; };
  const mid = k => at(k, 200, 250), wide = ctx => ctx.portrait ? .34 : .5;
  const place = s => { let i = 1; while (i < ROAD.length - 1 && SUMS[i] < s) i++; const t = clamp((s - SUMS[i - 1]) / Math.max(1e-6, SUMS[i] - SUMS[i - 1])), a = ROAD[i - 1], b = ROAD[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), t > .5 ? b[2] : a[2], b[0] - a[0]]; };
  const go = (ctx, tk, ms, to, ez = smooth) => { const w = ctx.state, from = {}; for (const k in to) from[k] = w[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez); };
  const look = ([x, y], zoom = 1) => ({ x, y, zoom });
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const ask = (ctx, hint, label, fn) => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); ctx.action(label, fn); };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); Object.assign(ctx.state, { hand: null, from: null, tapped: null }); };
  const chord = (ctx, notes, vol = .045) => { for (const n of notes) ctx.sound.bell(n, vol); };
  const wait = async (ctx, tk) => ((await ctx.frame(tk)) ?? 50) * (ctx.flags.FAST < 1 ? 6 : 1);
  const hand = (ctx, ev) => {
    const w = ctx.state, p = ev.screen; if (ev.type === 'down' && p) { w.hand = { x: p.x, y: p.y }; w.from = { ...w.hand }; w.tapped = sheet.from(view(ctx), p.x, p.y); }
    else if (ev.type === 'move' && p && w.hand) w.hand = { x: p.x, y: p.y };
    else if (ev.type === 'up') { if (w.from) w.flung = [w.from.x - w.hand.x, w.from.y - w.hand.y]; w.hand = w.from = null; }
    else if (ev.type === 'cancel') w.hand = w.from = null;
  };
  const enter = (ctx, inks, more = {}) => { const w = ctx.state; w.begun = true; Object.assign(w, BASE, { hand: null, from: null, flung: null, tapped: null, word: null, wordA: 0 }, more); sheet.ink = CELLS.map((_, i) => i < inks ? 1 : 0); return w; };
  const print = (ctx, tk, k) => { ctx.sound.wind(1.4, .04, 420); ctx.sound.pluck(TONES[k] / 2, .07, 1.4); return ctx.tween(ctx.flags.reduceMotion ? 300 : 1700, t => { sheet.ink[k] = Math.max(sheet.ink[k], t); }, tk); };

  // ---- the story's hands -----------------------------------------------------------
  const walk = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO, lines = [T.river, T.hill, T.sand, T.night, T.far]; let help = auto ? 9 : 0, k = 0, step = 0, told = null; const offer = () => ask(ctx, T.walkHint, T.walkOne, () => { help = Math.max(1, help + 1); }); offer();
    while (w.s < TOTAL - .01) {
      const dt = await wait(ctx, tk), v = view(ctx); let goal = w.s;
      if (help > 0) goal = k < 5 ? ENTER[k] + .02 : TOTAL; else if (w.hand) { const [x, y] = sheet.from(v, w.hand.x, w.hand.y); let best = 1.5; for (let s = w.s; s < Math.min(TOTAL, w.s + 1.7); s += .06) { const p = place(s), d = Math.hypot(p[0] - x, p[1] - y); if (d < best) { best = d; goal = s; } } if (goal >= TOTAL - .1) goal = TOTAL; }
      const d = Math.min(goal - w.s, dt * (help > 0 ? .0019 : .0026)); w.s += d; w.stride = d > .001; if ((step += d) > .34) { step = 0; ctx.sound.pluck(98 + (Math.round(w.s * 7) % 3) * 12, .045, .16); }
      if (k < 5 && w.s >= ENTER[k]) { k++; if (help > 0) help--; ctx.sound.pluck(660, .04, .08); ctx.bg(print(ctx, tk, k)); if (auto && told) { await told; await ctx.captionDone(tk); } told = ctx.caption('赶路', lines[k - 1], tk, 200); ctx.bg(told); }
      const p = place(w.s), c = mid(p[2]), e = 1 - Math.exp(-dt / 420); w.x = lerp(w.x, lerp(c[0], p[0], .3), e); w.y = lerp(w.y, lerp(c[1], p[1], .2), e);
    }
    w.stride = false; rest(ctx); if (told) await told; await ctx.captionDone(tk);
  };
  const fly = async (ctx, tk, a, b, high, ms) => { const w = ctx.state; ctx.sound.wind(ms / 900, .07, 620); await ctx.tween(ms, t => { const x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * high, dx = b[0] - a[0], dy = b[1] - a[1] - Math.cos(t * Math.PI) * Math.PI * high; w.letter = { x, y, a: t > .97 ? Math.PI / 2 : Math.atan2(dy, dx) }; w.x = lerp(w.x, lerp(x, b[0], .5), .09); w.y = lerp(w.y, lerp(y, b[1] - 1.2, .5), .09); }, tk, t => t); ctx.sound.pluck(82, .12, .4); };
  const relay = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO; let help = auto ? 9 : 0; w.leg = 0; const offer = hint => ask(ctx, hint, T.flingOne, () => { help++; }); offer(T.flingHint);
    while (w.leg < 5) {
      const dt = await wait(ctx, tk), a = STOPS[w.leg], b = STOPS[w.leg + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); w.aim = b; let ok = help > 0;
      const e = 1 - Math.exp(-dt / 500); w.x = lerp(w.x, (a[0] + b[0]) / 2, e); w.y = lerp(w.y, (a[1] + b[1]) / 2 - .9, e);
      if (!ok && w.flung) { const [x, y] = w.flung, p = Math.hypot(x, y); w.flung = null; if (p < 12) continue; ok = p > ctx.camera.sh * .07 && (x * (b[0] - a[0]) + y * (b[1] - a[1])) / p / len > .5; if (!ok) { const q = [a[0] + x / p * .8, a[1] + y / p * .4]; await fly(ctx, tk, a, q, .6, 500); await ctx.tween(500, t => { w.letter = { x: lerp(q[0], a[0], t), y: lerp(q[1], a[1], t), a: Math.PI / 2 }; }, tk); ctx.hint(T.shortHint); continue; } }
      if (!ok) continue; if (help > 0) help--; w.aim = null; await fly(ctx, tk, a, b, 1.5, auto ? 1700 : 1400); w.marks.push({ x: b[0] + .42, y: b[1] + .34 }); ctx.sound.bell(TONES[w.leg + 2], .06); w.leg++; if (!auto && w.leg < 5) ctx.hint(T.flingHint); if (w.leg === 2) ctx.bg(ctx.caption('寄信', T.mark, tk, 200)); if (auto) await ctx.wait(350, tk);
    }
    w.aim = null; rest(ctx); await ctx.captionDone(tk);
  };
  const post = async (ctx, tk, x, y, r = .46) => { const w = ctx.state, m = { x, y, r, a: 0, turn: ((w.posts.length * 47) % 40 - 20) / 60 }; w.posts.push(m); if (w.posts.length > 24) w.posts.shift(); await ctx.tween(170, t => { m.a = t; }, tk, t => t); ctx.sound.pluck(74, .16, .35); ctx.sound.bell(TONES[w.posts.length % 8], .03); };

  // ---- what is printed over the sheet --------------------------------------------------
  // People are cut-outs in ink with a paper edge, standing on (x, y).
  function person(g, v, x, y, size, { step = 0, face = 1, pack = false, bun = false, wave = 0 } = {}) {
    const [X, Y] = sheet.to(v, x, y), s = size * v.u; g.save(); g.translate(X, Y); g.scale(s * face, s); g.lineCap = g.lineJoin = 'round';
    const legs = new Path2D(`M0 -.4L${step * .16 - .06} 0M0 -.4L${-step * .16 + .06} 0`), body = new Path2D(bun ? 'M-.13 -.72Q0 -.8 .13 -.72L.2 -.1H-.2Z' : 'M-.13 -.72Q0 -.8 .13 -.72L.16 -.3H-.16Z'), arm = new Path2D(`M.06 -.66L${.2 + .06 * wave} ${-.46 - .4 * wave}`), head = new Path2D(`M-.115 -.9a.125 .125 0 1 1 .25 0a.125 .125 0 1 1 -.25 0Z${bun ? 'M-.14 -1.04a.06 .06 0 1 1 .12 0a.06 .06 0 1 1 -.12 0Z' : ''}`);
    for (const [c, k] of [['#f4ecd6', .12], [INKED, 0]]) { g.strokeStyle = g.fillStyle = c; g.lineWidth = .085 + k; g.stroke(legs); g.stroke(arm); g.lineWidth = .02 + k; g.stroke(body); g.stroke(head); g.fill(body); g.fill(head); }
    if (pack) { g.fillStyle = RED; g.strokeStyle = '#f4ecd6'; g.lineWidth = .03; g.beginPath(); g.roundRect?.(-.3, -.72, .19, .3, .05); g.fill(); g.stroke(); } else if (bun) { g.fillStyle = RED; g.fillRect(-.15, -.5, .3, .06); } g.restore();
  }
  function boat(g, v, x, y, t) { const [X, Y] = sheet.to(v, x, y), s = v.u; g.save(); g.translate(X, Y + Math.sin(t * 2) * s * .02); g.rotate(Math.sin(t * 1.4) * .02); g.scale(s, s); g.fillStyle = INKED; g.strokeStyle = '#f4ecd6'; g.lineWidth = .035; g.beginPath(); g.moveTo(-.62, -.1); g.quadraticCurveTo(0, .06, .62, -.12); g.quadraticCurveTo(.44, .2, 0, .2); g.quadraticCurveTo(-.44, .2, -.62, -.1); g.stroke(); g.fill(); g.restore(); }
  function dart(g, v, l) { const [X, Y] = sheet.to(v, l.x, l.y - (l.a > 1.5 && l.a < 1.6 ? .3 : 0)), s = v.u * .42; g.save(); g.translate(X, Y); g.rotate(l.a); g.scale(s, s); g.lineJoin = 'round'; g.lineWidth = .05; g.strokeStyle = INKED; for (const [d, c] of [['M.75 0L-.7 -.5L-.42 0Z', '#fffaf0'], ['M.75 0L-.7 .5L-.42 0Z', '#dccfae'], ['M.75 0L-.62 -.1L-.62 .1Z', RED]]) { const p = new Path2D(d); g.fillStyle = c; g.fill(p); g.stroke(p); } g.restore(); }
  function postmark(g, v, m) { const [X, Y] = sheet.to(v, m.x, m.y), s = m.r * v.u * (1.7 - .7 * m.a); g.save(); g.translate(X, Y); g.rotate(m.turn); g.globalAlpha = m.a * .86; g.globalCompositeOperation = 'multiply'; g.strokeStyle = RED; g.lineWidth = Math.max(1, s * .055); for (const r of [1, .86]) { g.beginPath(); g.arc(0, 0, s * r, 0, TAU); g.stroke(); } g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(s * 1.08, i * s * .26); for (let j = 1; j <= 12; j++) g.lineTo(s * (1.08 + j * .09), i * s * .26 + Math.sin(j * 1.05) * s * .06); } g.stroke(); g.scale(s * .0118, s * .0118); g.translate(-50, -50); shapes.now(g, RED); g.restore(); }
  function paintWord(ctx, g) { const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .11 : Math.min(sw * .05, sh * .09), n = w.word.length, x = tall ? sw / 2 - z * .65 * (n - 1) : sw * .91, y = tall ? sh * .77 : sh * .32; g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = '#17201f'; g.shadowBlur = 14; for (let k = 0; k < 2; k++) [...w.word].forEach((c, i) => { g.fillStyle = c === '到' ? '#e9b44c' : '#f4ecd6'; g.fillText(c, tall ? x + i * z * 1.3 : x, tall ? y : y + i * z * 1.3); }); g.restore(); }
  function paintPeople(ctx, g, v, t) {
    const w = ctx.state; if (w.mum) person(g, v, DOOR[0] - .34, DOOR[1] - .02, .72, { bun: true, wave: w.wave || 0 });
    for (const m of w.marks) { const [x, y] = sheet.to(v, m.x, m.y), s = v.u * .0044; g.save(); g.translate(x, y); g.strokeStyle = RED; g.fillStyle = '#f4ecd6'; g.lineWidth = v.u * .02; g.beginPath(); g.arc(0, 0, v.u * .27, 0, TAU); g.fill(); g.stroke(); g.scale(s, s); g.translate(-50, -50); g.scale(.84, .84); g.translate(9, 9); shapes.arrow(g, RED); g.restore(); }
    if (w.kid) { const p = w.atHome ? [DOOR[0] + .34, DOOR[1] + .02, 0, -1] : place(w.s), afloat = p[2] === 1 && p[0] > at(1, 72, 0)[0] && p[0] < at(1, 336, 0)[0]; if (afloat) boat(g, v, p[0], p[1], t); else if (sheet.ink[1] > .5 && w.s < ENTER[1]) boat(g, v, w.s < ENTER[0] + 1 ? at(1, 110, 0)[0] : at(1, 300, 0)[0], at(1, 0, 398)[1], t); person(g, v, p[0], p[1] + (afloat ? -.02 : 0), .62, { pack: true, face: p[3] < -.05 ? -1 : 1, step: w.stride && !afloat ? Math.sin(w.s * 17) : .3 }); }
    if (w.thread > .01) { const a = sheet.to(v, ...at(5, 276, 304)), b = sheet.to(v, ...at(0, 142, 352)); g.save(); g.strokeStyle = '#e9b44c'; g.lineWidth = Math.max(2.5, v.u * .05); g.setLineDash([v.u * .12, v.u * .08]); g.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40 * w.thread; g.lineTo(lerp(a[0], b[0], q) + Math.sin(q * Math.PI) * v.u * .5, lerp(a[1], b[1], q)); } g.stroke(); g.restore(); }
    if (w.aim) { const [x, y] = sheet.to(v, ...w.aim); g.save(); g.strokeStyle = RED; g.lineWidth = v.u * .035; for (const q of [0, .5]) { const r = (t * .6 + q) % 1; g.globalAlpha = 1 - r; g.beginPath(); g.ellipse(x, y, v.u * (.15 + r * .5), v.u * (.06 + r * .2), 0, 0, TAU); g.stroke(); } const a = sheet.to(v, w.letter.x, w.letter.y); if (w.hand && w.from) { const dx = w.from.x - w.hand.x, dy = w.from.y - w.hand.y; g.globalAlpha = .9; g.strokeStyle = '#f4ecd6'; g.setLineDash([v.u * .02, v.u * .12]); g.lineCap = 'round'; g.lineWidth = v.u * .07; g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + dx * 1.4, a[1] + dy * 1.4); g.stroke(); w.letter.a = Math.hypot(dx, dy) > 12 ? Math.atan2(dy, dx) : Math.PI / 2; } g.restore(); }
    if (w.letter) dart(g, v, w.letter);
  }

  return {
    ...meta, seed: 221,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { if (live) sheet ||= createSheet(); return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); if (sheet) sheet.ink = CELLS.map(() => 0); },
    interactionProgress: () => 0,
    draw(ctx, clock) {
      if (!live) return; const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, stage = ctx.writeStage, still = ctx.flags.reduceMotion, t = still ? 0 : clock / 1000, tall = ctx.portrait;
      if (!w.begun && !stage.entered) { sheet.ink = CELLS.map(() => 1); Object.assign(w, { shape: 'now', plate: 1, dim: .62, cut: still ? 1 : smooth(clock / 3200), zoom: tall ? .8 : 1, x: Math.sin(t * .05) * 1.6, y: Math.cos(t * .04) * .7 }); }
      const v = view(ctx);
      if (!w.begun && !stage.entered) { w.pz = Math.min(sw * .36, sh * (tall ? .19 : .27)) / v.u; [w.px, w.py] = sheet.from(v, sw / 2, sh * (tall ? .3 : .35)); }
      if (stage.gl) { stage.boardAlpha = 0; const c = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: c.x, cy: c.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) { if (!w.begun) enter(ctx, 6, look(mid(5))); Object.assign(w, { shape: null, plate: 1, cut: 0, dim: .6, pz: stage.gl.s * 66 / v.u, s: TOTAL }); [w.px, w.py] = sheet.from(v, stage.gl.cx, stage.gl.cy); } }
      if (shown !== w.shape) { shown = w.shape; sheet.form(shapes[w.shape]); }
      const under = w.plate < .5; if (sheet.live) { sheet.render(v, w, dpr); g.drawImage(sheet.canvas, 0, 0, sw, sh); } else sheet.flat(g, v, w); if (w.begun && under && w.dim < .5) paintPeople(ctx, g, v, t);
      for (const m of w.posts) postmark(g, v, m); paintWord(ctx, g);
      const q = g.createLinearGradient(0, sh * .68, 0, sh); q.addColorStop(0, '#17201f00'); q.addColorStop(.34, '#17201fdc'); q.addColorStop(1, '#17201ff6'); g.fillStyle = q; g.fillRect(0, sh * .68, sw, sh * .32); const u = g.createLinearGradient(0, 0, 0, sh * .14); u.addColorStop(0, '#17201ff6'); u.addColorStop(.5, '#17201fcc'); u.addColorStop(1, '#17201f00'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .14);
    },
    scenes: [
      { id: 'sLeave', label: '出门', async enter(ctx, tk) {
        const w = enter(ctx, 0, { ...look([mid(0)[0] + 1, mid(0)[1] + .6], .62), lamp: 0 }); w.s = 0; w.marks = []; w.posts = []; await ctx.wait(500, tk); ctx.bg(go(ctx, tk, 4200, look(mid(0)))); await print(ctx, tk, 0); ctx.bg(go(ctx, tk, 1500, { lamp: 1 })); const told = say(ctx, tk, '出门', T.leave, 1300); ctx.bg(told); await ctx.tween(2600, t => { w.wave = Math.sin(t * Math.PI) * (.8 + .2 * Math.sin(t * 24)); }, tk, t => t); await told;
      }, async done(ctx) { enter(ctx, 1, look(mid(0))); ctx.state.s = 0; } },
      { id: 'sRoad', label: '赶路', onPointer: hand, async enter(ctx, tk) { const w = enter(ctx, 1, look(mid(0))); w.s = 0; w.marks = []; await walk(ctx, tk); }, async done(ctx) { enter(ctx, 6, look(mid(5))); ctx.state.s = TOTAL; } },
      { id: 'sFar', label: '海边', async enter(ctx, tk) {
        const w = enter(ctx, 6, look(mid(5))); w.s = TOTAL; ctx.sound.water(3, .05); chord(ctx, [196, 293.66, 392]); ctx.bg(go(ctx, tk, 7000, look([HUT[0], HUT[1] - .8], 1.55))); await say(ctx, tk, '海边', T.poem, 1700);
      }, async done(ctx) { enter(ctx, 6, look(mid(5))); ctx.state.s = TOTAL; } },
      { id: 'sGlyph', label: '古字', async enter(ctx, tk) {
        const c = mid(5), w = enter(ctx, 6, { ...look([HUT[0], HUT[1] - .8], 1.55), px: HUT[0], py: HUT[1] - .8, pz: 1.02, cut: 0 }); w.s = TOTAL; const tall = ctx.portrait; w.shape = 'arrow'; ctx.bg(go(ctx, tk, 1800, { ...look(c), px: c[0], py: c[1], pz: tall ? 2 : 2.2 })); await go(ctx, tk, 1800, { plate: 1, dim: .6 });
        for (const [shape, text] of [['arrow', T.arrow], ['bird', T.bird], ['man', T.man], ['knife', T.knife]]) { if (w.cut > .01) await go(ctx, tk, 700, { cut: 0 }); w.shape = shape; ctx.sound.pluck(shape === 'arrow' ? 98 : 146.83, .1, 1.4); ctx.bg(go(ctx, tk, 2000, { cut: 1 })); await say(ctx, tk, '古字', text, 1500); }
        await go(ctx, tk, 900, { cut: 0 });
      }, async done(ctx) { enter(ctx, 6, look(mid(5))); ctx.state.s = TOTAL; } },
      { id: 'sWrite', label: '写信' },
      { id: 'sSend', label: '寄信', onPointer: hand, async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, was = ctx.state, keep = { px: was.px, py: was.py, pz: was.pz }, w = enter(ctx, 6, { ...look([was.x, was.y], was.zoom), ...(was.plate > .5 ? keep : { px: HUT[0], py: HUT[1] - .6 }), plate: 1, cut: 1, dim: .6, words: true, shape: 'now' }); w.s = TOTAL; w.marks = []; w.posts = [];
        ctx.bg(ctx.tween(700, t => { stage.glyphAlpha = ink * (1 - t); }, tk)); await ctx.wait(500, tk); ctx.sound.pluck(330, .05, .2); await go(ctx, tk, 1500, { px: HUT[0], py: HUT[1] - .3, pz: .12, dim: 0 }); w.plate = 0; w.letter = { x: HUT[0], y: HUT[1], a: Math.PI / 2 }; await ctx.caption('寄信', T.send, tk, 200); if (ctx.flags.AUTO) await ctx.captionDone(tk); await relay(ctx, tk);
      }, async done(ctx) { enter(ctx, 6, { ...look(mid(0)), words: true }); ctx.state.s = TOTAL; } },
      { id: 'sHome', label: '落地', onPointer: hand, async enter(ctx, tk) {
        const c = mid(0), w = enter(ctx, 6, { ...look([DOOR[0], DOOR[1] - 1.2]), words: true, letter: { x: DOOR[0], y: DOOR[1], a: Math.PI / 2 }, shape: 'now' }); ctx.writeStage.glyphAlpha = 0; w.s = TOTAL; w.posts = []; chord(ctx, [196, 246.94, 293.66, 392]); await go(ctx, tk, 2200, look([DOOR[0], DOOR[1] - .7], 1.7)); await say(ctx, tk, '落地', T.home, 900);
        w.letter = null; Object.assign(w, { px: DOOR[0], py: DOOR[1] - .5, pz: .1, plate: 1 }); await go(ctx, tk, 1700, { ...look(c), px: c[0], py: c[1], pz: ctx.portrait ? 2 : 2.2, dim: .6 }); const told = ctx.caption('落地', T.stamp, tk, 200); ctx.bg(told); await told; if (ctx.flags.AUTO) await ctx.captionDone(tk); let help = ctx.flags.AUTO; w.tapped = null; ask(ctx, T.stampHint, T.stampOne, () => { help = true; }); while (!help && !w.tapped) await wait(ctx, tk);
        const p = help || !w.tapped ? [c[0] + 1, c[1] + 1] : w.tapped, z = w.pz * .74; rest(ctx); await post(ctx, tk, clamp(p[0], c[0] - z, c[0] + z), clamp(p[1], c[1] - z, c[1] + z), .62); await ctx.captionDone(tk); await say(ctx, tk, '落地', T.gold, 1500); await go(ctx, tk, 700, { plate: .5 }); w.posts = []; await go(ctx, tk, 700, { plate: 0, dim: 0 });
      }, async done(ctx) { enter(ctx, 6, { ...look(mid(0)), words: true }); ctx.state.s = TOTAL; ctx.state.posts = []; } },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const w = enter(ctx, 6, { ...look(mid(0)), words: true, atHome: true }); w.s = TOTAL; w.posts = []; ctx.writeStage.glyphAlpha = 0;
        const show = async (word, text, linger) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        ctx.bg(go(ctx, tk, 5200, look([DOOR[0] + .1, DOOR[1] - .8], 1.6))); chord(ctx, [261.63, 329.63, 392]); await show('到家', T.wHome, 1500); w.atHome = false; await go(ctx, tk, 1900, look([mid(5)[0], mid(5)[1] - .9], 1.25)); ctx.sound.water(3, .04); ctx.bg(ctx.tween(5600, t => { w.lamp = .55 + .45 * Math.cos(t * TAU * 2); }, tk, t => t)); await show('看到', T.wSee, 1900); w.lamp = 1; ctx.bg(go(ctx, tk, 2400, look([mid(0)[0], .6], ctx.portrait ? .86 : .8))); ctx.bg(go(ctx, tk, 4200, { thread: 1 })); ctx.sound.bell(523.25, .05); await show('想到', T.wThink, 2300);
      }, async done(ctx) { const w = enter(ctx, 6, { ...look(mid(0)), words: true }); w.atHome = false; w.s = TOTAL; } },
      { id: 'sFinale', label: '齿孔', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, 6, { ...look([0, 0], wide(ctx)), words: true, lamp: .4 }); w.atHome = false; w.s = TOTAL; ctx.writeStage.glyphAlpha = 0; ctx.sound.wind(5, .04, 380); await say(ctx, tk, '齿孔', T.end1, 1500); const told = say(ctx, tk, '齿孔', T.end2, 2600); ctx.bg(told); await go(ctx, tk, 4800, { ...look([mid(0)[0], .6], ctx.portrait ? .86 : .8), lamp: 1 }); chord(ctx, [130.81, 196, 261.63, 329.63]); await go(ctx, tk, 2400, { thread: 1 }); await told;
        ctx.mode('play'); if (ctx.flags.AUTO) return; await go(ctx, tk, 1800, look([0, 0], wide(ctx))); w.tapped = null; ctx.hint(T.playHint); ctx.bg((async () => { for (;;) { await wait(ctx, tk); if (!w.tapped) continue; const [x, y] = w.tapped; w.tapped = null; if (Math.abs(x) < 6 && Math.abs(y) < 5) ctx.bg(post(ctx, tk, x, y, .62)); } })());
      } },
    ],
  };
}
