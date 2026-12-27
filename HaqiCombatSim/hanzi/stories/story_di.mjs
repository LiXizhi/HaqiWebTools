// 地 (dì) — what was heavy sank and became the ground; the player raises its mountains, sends its rain, and walks its first road.
import { 土, 地 } from '../data/ancient_forms.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { createEarth } from './di_earth_world.mjs';

const T = {
  open1: '最早的时候，没有天，也没有地。清的浊的，全都搅在一起。',
  open2: '《说文解字》说：“轻清阳为天，重浊阴为地。”',
  still: '要分开它们，不用使劲。只要停下来，等一等。',
  apart: '轻的飞走了，成了天。重的留下来，成了地。',
  low: '地低低的，什么也没有。它不会飞，就想长高一点。',
  high: '《中庸》说，地“载华岳而不重”。背着大山，它不觉得重。',
  dry: '山有了，可是谁也没来。地还缺一场雨。',
  river: '水自己找到了路。《中庸》说，地“振河海而不泄”，江河湖海，它都接得住。',
  come: '有水的地方，长出了草。后来，人也来了，一家一家，离得很远。',
  road: '鲁迅说：“其实地上本没有路，走的人多了，也便成了路。”',
  dusk: '天黑了。飞累的鸟，落下的叶子，走远的人，都回到地上。',
  soil: '甲骨文的“土”，是地面上立着的一堆土。',
  hill: '金文的“地”，左边是一层层的山坡，底下还立着那一堆“土”。',
  seal: '到了小篆，山坡不见了，写成“土”加“也”。“也”在这里表示读音。',
  five: '《逸周书》里的祭坛，东边青土，南边赤土，西边白土，北边黑土，中间黄土。那就是古人心里的大地。',
  now: '“地”还有一个轻轻的读音 de：慢慢地走，好好地睡。',
  write: '在地上写“地”。左边的“土”，最后一笔要往上提。',
  done: '地，沉得下来，才托得起来。',
  land: '大地：看不到边，也从不说累。',
  map: '地图：把山河画小，好带在身上。',
  slow: '慢慢地：太阳慢慢地走，影子慢慢地长。',
  end1: '《中庸》说：“今夫地，一撮土之多。”说到底，地只是一小撮一小撮的土。',
  end2: '“及其广厚……万物载焉。”攒得又宽又厚，就托住了万物。',
  stirHint: '画圈，把它搅一搅', waitHint: '松开手，等一等', againHint: '又搅浑了。松开手，等一等', raiseHint: '按住地面，山会长起来', rainHint: '按住画面，下一场雨', roadHint: '从一个村子走到另一个村子', playHint: '按住地面长出山，松开就下雨',
  stirOne: '搅一搅', waitOne: '等它沉下去', raiseOne: '长一座山', rainOne: '下雨', roadOne: '走一段路',
};
const TITLE = '沉下来的那一半', SUB = '轻的飞走了，重的留下来。', NOTE = '山河与村子的故事是虚构的。“沉得下来，才托得起来”是联想，不是字的来历。古文字为公版摹本。';
const SCENES = [['sOpen', '混沌'], ['sSettle', '沉下'], ['sRaise', '载山'], ['sRain', '振河'], ['sRoad', '走路'], ['sGlyph', '成字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '万物']];

export const meta = {
  id: 'di', glyph: '地', pinyin: 'dì', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_di.html',
  theme: { bg: '#e6d4b3', paper: '#fbf3df', accent: '#a3452a', accentHi: '#fbf3df', cinnabar: '#a3452a', ink: '#2f1f14' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'xuan', strokeNames: ['横', '竖', '提', '横折钩', '竖', '竖弯钩'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', '大地', '地图', '慢慢地', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#a3452a}#intro .pinyin{color:#2f1f14;font-style:normal;letter-spacing:.2em}#intro .mean{color:#2f1f14;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#2f1f14}.introBottom .meta,body #note{color:#2f1f14}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#2f1f14;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #f0e3c4,0 0 5px #f0e3c4,0 0 16px #f0e3c4,0 0 34px #f0e3c4}
.haqi-sub-trans{color:#2f1f14;text-shadow:0 0 6px #f0e3c4}
body.writing #caption{background:#f0e3c4b0;border:0;border-radius:0}
.startRow #start,#caption #action{color:#2f1f14;background:#f0e3c4b0;border:1px solid #2f1f1466;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#a3452a22}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#2f1f14;border-radius:0}
.startRow #playMode{border-color:#2f1f1466}#playMode option{color:#2f1f14;background:#fff8e4}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#2f1f1466}
#progress li,#progress li.on,#progress li:hover,#brand{color:#2f1f14;text-shadow:0 0 3px #f0e3c4,0 0 8px #f0e3c4}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#2f1f14;opacity:.2}#progress li::before,#progress li.done::before{background:#2f1f14;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#a3452a;box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:#2f1f14;text-shadow:0 0 10px #f0e3c4,0 0 3px #f0e3c4}#hint span{letter-spacing:.2em}`,
};

const TAU = Math.PI * 2, KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif', PENTA = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392];
const BASE = { pitch: .8, yaw: 0, dist: 9.2, tx: 0, tz: 0, uRelief: 1, uForm: 0, uFlow: 0, uGreen: 0, uDusk: 0, uFive: 0, uMap: 0, uSun: .3, uMud: 0, uLight: 0, uHouse: 0, uRain: 0, glyph: 4, shape: null, words: false, touch: null };
const DOWN = { pitch: 1.5, dist: 9.4 }, ALIVE = { uFlow: 1, uGreen: 1, uHouse: 1 };
const PEAKS = tall => tall ? [[-1.1, -3.1], [1.2, -1.9], [-1.4, -.6]] : [[-3.1, -1.7], [-.5, -2.5], [2.5, -1.5]];
const HOMES = tall => tall ? [[-1.1, 2.5], [1.05, 1.4], [-.5, -.7], [1.1, -2.4]] : [[-3.1, 1.2], [-1.0, .2], [1.2, 1.3], [3.3, .6]];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [];
  const old = live ? { soil: ancientForm(土.oracle), hill: ancientForm(地.bronze), seal: ancientForm(地.seal) } : {}, rand = seeded(210);
  let earth = null, inked = null;
  const initial = () => ({ ...BASE, turn: 0, begun: false, hand: null, hold: false, spun: 0, tapped: null, word: null, wordA: 0, houses: [], homes: [], roads: [], uMud: 0 });
  // Pixels per ground unit at arm's length, and where the ground's centre sits on screen.
  const view = ctx => { const { sw, sh } = ctx.camera, tall = ctx.portrait; return { sw, sh, f: Math.min(sh * 1.5, sw * (tall ? 1.72 : 1.5)), mid: tall ? .43 : .44 }; };
  const ground = (ctx, p) => earth.pick(view(ctx), ctx.state, p.x, p.y);
  const go = (ctx, tk, ms, to, ez = smooth) => { const w = ctx.state, from = {}; for (const k in to) from[k] = w[k]; return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez); };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  const ask = (ctx, hint, label, fn) => { if (ctx.flags.AUTO) return; ctx.mode('interact'); ctx.hint(hint); ctx.action(label, fn); };
  const rest = ctx => { ctx.action(null); ctx.hint(null); ctx.mode(null); Object.assign(ctx.state, { hand: null, hold: false, touch: null }); };
  const chord = (ctx, notes, vol = .045) => { for (const n of notes) ctx.sound.bell(n, vol); };
  const wait = async (ctx, tk) => ((await ctx.frame(tk)) ?? 50) * (ctx.flags.FAST < 1 ? 6 : 1);
  const hand = (ctx, ev) => {
    const w = ctx.state, p = ev.screen; if (ev.type === 'down' && p) { w.hand = { x: p.x, y: p.y }; w.hold = true; w.tapped = ground(ctx, p); }
    else if (ev.type === 'move' && p && w.hand) { const { sw, sh } = ctx.camera, a = Math.atan2(w.hand.y - sh / 2, w.hand.x - sw / 2), b = Math.atan2(p.y - sh / 2, p.x - sw / 2); w.spun += Math.atan2(Math.sin(b - a), Math.cos(b - a)); w.hand = { x: p.x, y: p.y }; }
    else if (ev.type === 'up' || ev.type === 'cancel') { w.hand = null; w.hold = false; }
  };

  // ---- the land and what stands on it --------------------------------------------
  const village = (ctx, [x, z]) => { const w = ctx.state, r = seeded(Math.round(x * 97 + z * 31)), kin = []; for (let i = 0; i < 90 && kin.length < 11; i++) { const a = r() * TAU, d = .06 + r() * .52, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d * .8; if (earth.wet(X, Z) > .2 || kin.some(h => Math.hypot(h.x - X, h.z - Z) < .17)) continue; kin.push({ x: X, z: Z, s: .105 + r() * .035, a: (r() - .5) * .5 + (r() > .7 ? 1.57 : 0), tall: r() > .75 ? 1.7 : 1 }); } w.houses.push(...kin); w.homes.push({ x, z, lit: 0 }); };
  const mark = w => earth.roads(w.roads, w.homes);
  const people = ctx => { const w = ctx.state; w.houses = []; w.homes = []; for (const [x, z] of HOMES(ctx.portrait)) village(ctx, earth.homestead(x, z)); earth.stamp = (earth.stamp || 0) + 1; mark(w); };
  // Give a skipped scene the land it would have left behind; keep the player's own whenever there is one.
  const standing = (ctx, need) => {
    const w = ctx.state; if (need > 0 && earth.volume() < 3) { for (const [x, z] of PEAKS(ctx.portrait)) for (let i = 0; i < 14; i++) earth.raise(x + (rand() - .5) * (ctx.portrait ? 1.4 : 2.4), z + (rand() - .5) * .8, .24); earth.stamp = (earth.stamp || 0) + 1; }
    if (need > 1 && earth.rained !== earth.stamp) { earth.rain(); earth.rained = earth.stamp; } if (need > 2 && !w.homes.length) people(ctx);
    if (need > 3) { if (!w.roads.length) for (let i = 1; i < w.homes.length; i++) w.roads.push(trail(w.homes[i - 1], w.homes[i])); for (const h of w.homes) h.lit = 1; mark(w); }
  };
  const enter = (ctx, need, more = {}) => { const w = ctx.state; if (!w.begun) { w.begun = true; earth.clear(); earth.stamp = (earth.stamp || 0) + 1; Object.assign(w, { homes: [], houses: [], roads: [] }); } Object.assign(w, BASE, { begun: true, hand: null, hold: false, word: null, wordA: 0 }, more); standing(ctx, need); return w; };
  // Feet prefer the easy way round: relax a straight line downhill.
  const trail = (a, b) => { const n = 34, p = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, bend = Math.sin(t * Math.PI) * .25; return [lerp(a.x, b.x, t) + Math.sin(t * 9 + a.x) * .05, lerp(a.z, b.z, t) + bend]; }); for (let k = 0; k < 60; k++) for (let i = 1; i < n; i++) { const [x, z] = p[i], e = .06, dx = earth.height(x + e, z) - earth.height(x - e, z), dz = earth.height(x, z + e) - earth.height(x, z - e); p[i] = [lerp(x - dx * .22, (p[i - 1][0] + p[i + 1][0]) / 2, .5), lerp(z - dz * .22, (p[i - 1][1] + p[i + 1][1]) / 2, .5)]; } return p; };
  const shapes = { soil: (g, c = '#fff') => drawAncient(g, old.soil, 50, 50, 100, c), hill: (g, c = '#fff') => drawAncient(g, old.hill, 50, 50, 100, c), seal: (g, c = '#fff') => drawAncient(g, old.seal, 50, 50, 100, c), now: (g, c = '#fff') => drawMmahGlyph(g, paths, dense, strokes.map(() => 1), { ghostAlpha: 0, inkColor: c, ghostColor: c }) };
  const become = async (ctx, tk, shape, ms = 2400) => { const w = ctx.state; if (w.uForm > .01) await go(ctx, tk, 900, { uForm: 0 }); w.shape = shape; ctx.sound.wind(2, .05, 220); ctx.sound.pluck(PENTA[0] / 2, .1, 1.6); await go(ctx, tk, ms, { uForm: 1 }); };

  // ---- the story's hands -----------------------------------------------------------
  const stir = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO; let help = auto, sum = 0, speed = 0, heard = 0; w.spun = 0; ask(ctx, T.stirHint, T.stirOne, () => { help = true; ctx.action(null); });
    while (sum < 9) { const dt = await wait(ctx, tk); if (help) speed = lerp(speed, .0042, .04); else { speed = lerp(speed, w.spun / dt, .12); w.spun = 0; } w.turn += speed * dt; sum += Math.abs(speed) * dt; if (sum > heard + 1.4) { heard = sum; ctx.sound.wind(.9, .06, 180 + sum * 14); } }
    rest(ctx); ctx.bg(ctx.tween(2600, t => { w.turn += speed * 26 * (1 - t); }, tk, t => t));
  };
  const settle = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO; let help = auto, p = 0, shown = '', heard = 0; w.spun = 0; ask(ctx, T.waitHint, T.waitOne, () => { help = true; ctx.action(null); });
    while (p < 1) { const dt = await wait(ctx, tk); if (w.hold && !help) { p = Math.max(0, p - dt / 1500); w.turn += w.spun; w.spun = 0; if (shown !== T.againHint) ctx.hint(shown = T.againHint); } else { p = Math.min(1, p + dt / (auto ? 5200 : 4600)); if (shown === T.againHint) ctx.hint(shown = T.waitHint); } const t = smooth(p); w.uMud = 1 - smooth(p * 1.08); w.uLight = clamp(p * 1.1); w.dist = lerp(8.2, 9.2, t); w.uRelief = lerp(.3, 1, t); if (p > heard + .2) { heard += .2; ctx.sound.bell(PENTA[2 + Math.round(heard * 5)], .035); } }
    rest(ctx); Object.assign(w, { uMud: 0, uLight: 1 });
  };
  const lift = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO, goal = 11, plan = PEAKS(ctx.portrait); let help = auto ? 3 : 0, k = 0, t = 0, heard = 0; const offer = () => ask(ctx, T.raiseHint, T.raiseOne, () => { help++; }); offer();
    while (earth.volume() < goal && !(auto && k >= plan.length)) {
      const dt = await wait(ctx, tk); let p = null;
      if (help > 0) { const [x, z] = plan[k % plan.length], q = t / 2600; p = [x + (q - .5) * (ctx.portrait ? 1.6 : 2.6), z + Math.sin(q * 5) * .4]; t += dt; if (t > 2600) { t = 0; k++; help--; if (auto) await ctx.wait(250, tk); } } else if (w.hand) p = ground(ctx, w.hand);
      w.touch = p; w.ring = .9; if (!p) continue; earth.raise(clamp(p[0], -5, 5), clamp(p[1], -5, 5), dt * .00115); earth.stamp = (earth.stamp || 0) + 1; if ((heard -= dt) < 0) { heard = 330; ctx.sound.pluck(55 + rand() * 22, .11, .6); ctx.sound.wind(.4, .05, 150); }
    }
    rest(ctx);
  };
  const pour = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO; let help = auto, heard = 0; standing(ctx, 2); ask(ctx, T.rainHint, T.rainOne, () => { help = true; ctx.action(null); });
    while (w.uFlow < 1) { const dt = await wait(ctx, tk), on = help || w.hold; w.uRain = lerp(w.uRain, on ? 1 : 0, .08); if (!on) continue; w.uFlow = Math.min(1, w.uFlow + dt / 5600 * w.uRain); if ((heard -= dt) < 0) { heard = 260; ctx.sound.water(.5, .035 + .03 * w.uFlow); } }
    rest(ctx); ctx.bg(go(ctx, tk, 1800, { uRain: 0 }));
  };
  const reach = (ctx, x, z) => { const w = ctx.state; for (const h of w.homes) if (!h.on && Math.hypot(h.x - x, h.z - z) < .62) { h.on = true; ctx.sound.bell(PENTA[2 + w.homes.filter(q => q.on).length], .07); ctx.bg((async () => { await ctx.tween(900, t => { h.lit = t; mark(w); }, w.tk, t => t); })()); } };
  const walk = async (ctx, tk) => {
    const w = ctx.state, auto = ctx.flags.AUTO; let help = auto ? 9 : 0, line = null; w.tk = tk; w.roads = []; for (const h of w.homes) Object.assign(h, { on: false, lit: 0 }); mark(w); ask(ctx, T.roadHint, T.roadOne, () => { help++; });
    const near = () => w.homes.findIndex(h => !h.on);
    while (near() >= 0) {
      const dt = await wait(ctx, tk);
      if (help > 0) { const i = near(), b = w.homes[i], from = w.homes.filter(h => h.on); if (!from.length) { reach(ctx, b.x, b.z); continue; } const a = from.reduce((p, q) => Math.hypot(q.x - b.x, q.z - b.z) < Math.hypot(p.x - b.x, p.z - b.z) ? q : p), way = trail(a, b), mine = []; w.roads.push(mine); let n = 0; await ctx.tween(auto ? 1700 : 1000, t => { let grown = false; while (n < way.length * t) { mine.push(way[n++]); grown = true; if (n % 6 === 0) ctx.sound.pluck(PENTA[n % 5] , .03, .2); } if (grown) mark(w); }, tk, t => t); reach(ctx, b.x, b.z); help--; }
      else if (w.hand) { const p = ground(ctx, w.hand); if (!line) { line = [p]; w.roads.push(line); } const last = line[line.length - 1]; if (Math.hypot(p[0] - last[0], p[1] - last[1]) > .07 && line.length < 900) { line.push(p); mark(w); if (line.length % 5 === 0) ctx.sound.pluck(PENTA[line.length / 5 % 5 | 0], .03, .2); } const start = line.find(q => w.homes.some(h => Math.hypot(h.x - q[0], h.z - q[1]) < .62)), ends = w.homes.filter(h => line.some(q => Math.hypot(h.x - q[0], h.z - q[1]) < .62)); if (start && ends.length > 1) for (const h of ends) reach(ctx, h.x, h.z); }
      else if (line) line = null; void dt;
    }
    rest(ctx); await ctx.wait(700, tk);
  };

  // ---- what is drawn over the ground --------------------------------------------------
  function paintRain(g, w, v, t) { if (w.uRain < .01) return; g.save(); g.strokeStyle = '#f4f1e6'; g.lineWidth = 1.1; g.beginPath(); const r = seeded(4); for (let i = 0; i < 230; i++) { const x = r() * 1.2 - .1, s = .8 + r() * .7, y = (r() + t * s * 1.5) % 1.15 - .1, l = (.035 + .03 * r()) * v.sh; g.moveTo(x * v.sw, y * v.sh); g.lineTo(x * v.sw - l * .16, y * v.sh + l); } g.globalAlpha = .34 * w.uRain; g.stroke(); g.globalAlpha = .20 * w.uRain; g.fillStyle = '#5a6670'; g.fillRect(0, 0, v.sw, v.sh); g.restore(); }
  function paintWord(ctx, g) { const w = ctx.state; if (!w.word || w.wordA < .01) return; const { sw, sh } = ctx.camera, tall = ctx.portrait, z = tall ? sw * .1 : Math.min(sw * .05, sh * .085), n = w.word.length, x = tall ? sw / 2 - z * .65 * (n - 1) : sw * .92, y = tall ? sh * .72 : sh * .3; g.save(); g.font = `${z}px ${KAI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = w.wordA; g.shadowColor = '#f0e3c4'; g.shadowBlur = 14; for (let k = 0; k < 2; k++) [...w.word].forEach((c, i) => { g.fillStyle = c === '地' ? '#a3452a' : '#2f1f14'; g.fillText(c, tall ? x + i * z * 1.3 : x, tall ? y : y + i * z * 1.3); }); g.restore(); }

  return {
    ...meta, seed: 210,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { if (live) earth ||= createEarth(); return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); if (earth) { earth.clear(); earth.roads([], []); } },
    interactionProgress: () => 0,
    draw(ctx, clock) {
      if (!live) return; const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, stage = ctx.writeStage, still = ctx.flags.reduceMotion, t = still ? 0 : clock / 1000, v = view(ctx), tall = ctx.portrait;
      if (!w.begun && !stage.entered) { const size = Math.min(sw * .56, sh * (tall ? .32 : .44)); Object.assign(w, DOWN, { shape: 'now', uForm: still ? 1 : smooth(clock / 3800), uSun: .22 + .1 * Math.sin(t * .22), uRelief: .5, glyph: size / v.f * w.dist / .86, tz: 0 }); w.tz = (v.mid - (tall ? .29 : .35)) * sh / v.f * w.dist; }
      if (stage.gl) { stage.boardAlpha = 0; const c = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy); Object.assign(ctx.layout.gl, { cx: c.x, cy: c.y, s: stage.gl.s / ctx.camera.cv.k }); if (stage.entered && !w.words) Object.assign(w, BASE, DOWN, { begun: true, uRelief: .12, uForm: 0, uSun: .3, houses: [], pale: 1 }); }
      if (inked !== w.shape) { inked = w.shape; earth.glyph(shapes[w.shape]); }
      if (earth.live) { earth.render(v, w, t, dpr); g.drawImage(earth.canvas, 0, 0, sw, sh); } else earth.flat(g, v, w, shapes[w.shape]);
      if (w.pale > .01) { g.fillStyle = `rgba(240,227,196,${.42 * w.pale})`; g.fillRect(0, 0, sw, sh); }
      paintRain(g, w, v, still ? .3 : t); paintWord(ctx, g);
      const q = g.createLinearGradient(0, sh * .76, 0, sh); q.addColorStop(0, '#f0e3c400'); q.addColorStop(.5, '#f0e3c4c4'); q.addColorStop(1, '#f0e3c4f2'); g.fillStyle = q; g.fillRect(0, sh * .76, sw, sh * .24); const u = g.createLinearGradient(0, 0, 0, sh * .12); u.addColorStop(0, '#f0e3c4e6'); u.addColorStop(1, '#f0e3c400'); g.fillStyle = u; g.fillRect(0, 0, sw, sh * .12);
    },
    scenes: [
      { id: 'sOpen', label: '混沌', onPointer: hand, async enter(ctx, tk) {
        const w = ctx.state; w.begun = false; enter(ctx, 0, { ...DOWN, uMud: 0, uRelief: .3, dist: 8.2 }); ctx.sound.wind(4, .06, 160); await go(ctx, tk, 1500, { uMud: 1 }); const told = ctx.caption('混沌', T.open1, tk, 400); ctx.bg(ctx.tween(4000, () => { w.turn += .006; }, tk)); await told; if (ctx.flags.AUTO) await ctx.captionDone(tk); await stir(ctx, tk); await say(ctx, tk, '混沌', T.open2, 900);
      }, async done(ctx) { ctx.state.begun = false; enter(ctx, 0, { ...DOWN, uMud: 1, uRelief: .3, dist: 8.2 }); } },
      { id: 'sSettle', label: '沉下', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, 0, { ...DOWN, uMud: 1, uRelief: .3, dist: 8.2 }); await ctx.caption('沉下', T.still, tk, 300); if (ctx.flags.AUTO) await ctx.captionDone(tk); await settle(ctx, tk); chord(ctx, [146.83, 220, 293.66]); const told = say(ctx, tk, '沉下', T.apart, 1300); ctx.bg(told); await go(ctx, tk, 4200, { pitch: .8, dist: 9.2, uSun: .34 }); await told;
      }, async done(ctx) { enter(ctx, 0); } },
      { id: 'sRaise', label: '载山', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, 0, { uSun: .34 }); await ctx.caption('载山', T.low, tk, 300); if (ctx.flags.AUTO) await ctx.captionDone(tk); await lift(ctx, tk); const { uSun } = w; void uSun; const told = say(ctx, tk, '载山', T.high, 1300); ctx.bg(told); chord(ctx, [73.42, 146.83, 220]); await go(ctx, tk, 4600, { pitch: .52, dist: 7.6, yaw: .16, uSun: .2 }); await told;
      }, async done(ctx) { enter(ctx, 1); } },
      { id: 'sRain', label: '振河', onPointer: hand, async enter(ctx, tk) {
        enter(ctx, 1, { pitch: .52, dist: 7.6, yaw: .16, uSun: .2 }); ctx.bg(go(ctx, tk, 2600, { pitch: .98, dist: 9.2, yaw: 0, uSun: .3 })); await ctx.caption('振河', T.dry, tk, 300); if (ctx.flags.AUTO) await ctx.captionDone(tk); await pour(ctx, tk); const told = say(ctx, tk, '振河', T.river, 1700); ctx.bg(told); await go(ctx, tk, 5200, { pitch: .6, dist: 7.4, yaw: -.18, uSun: .22 }); await told;
      }, async done(ctx) { enter(ctx, 2, { uFlow: 1 }); } },
      { id: 'sRoad', label: '走路', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, 2, { uFlow: 1, pitch: .6, dist: 7.4, yaw: -.18, uSun: .22 }); w.roads = []; people(ctx); const told = ctx.caption('走路', T.come, tk, 300); ctx.sound.wind(4, .04, 700); ctx.bg(go(ctx, tk, 3800, { pitch: 1.02, dist: 8.8, yaw: 0 })); await go(ctx, tk, 3200, { uGreen: 1 }); await go(ctx, tk, 1300, { uHouse: 1 }); await told; await ctx.captionDone(tk); await ctx.caption('走路', T.road, tk, 300); if (ctx.flags.AUTO) await ctx.captionDone(tk); await walk(ctx, tk);
        const last = say(ctx, tk, '走路', T.dusk, 2200); ctx.bg(last); await go(ctx, tk, 5600, { uDusk: 1, uSun: .06, pitch: .62, dist: 7.2, yaw: .12 }); chord(ctx, [146.83, 220, 293.66, 349.23]); await last;
      }, async done(ctx) { enter(ctx, 4, { ...ALIVE, uDusk: 1, uSun: .06 }); } },
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        const tall = ctx.portrait, w = enter(ctx, 4, { ...ALIVE, uDusk: 1, uSun: .06, pitch: .62, dist: 7.2, yaw: .12, glyph: tall ? 4.6 : 4.4 }); await go(ctx, tk, 2600, { ...DOWN, yaw: 0, uDusk: 0, uSun: .3, uHouse: 0, uGreen: 0, uFlow: 0, uRelief: .1 }); earth.roads([], []);
        const step = async (shape, text, ms) => { const told = say(ctx, tk, '成字', text, 500); ctx.bg(told); ctx.bg(go(ctx, tk, 5200, { uSun: w.uSun > .3 ? .2 : .4 })); await become(ctx, tk, shape, ms); await told; };
        ctx.bg(go(ctx, tk, 2600, { pitch: 1.12, dist: 8.6 })); await step('soil', T.soil, 2600); ctx.bg(go(ctx, tk, 2600, DOWN)); await step('hill', T.hill, 3000); await step('seal', T.seal, 2800); await go(ctx, tk, 900, { uForm: 0 }); ctx.bg(go(ctx, tk, 2600, { uFive: 1 })); chord(ctx, [146.83, 174.61, 220, 261.63, 293.66], .03); await say(ctx, tk, '成字', T.five, 500); await step('now', T.now, 2800); await ctx.holdGlyph(tk);
      }, async done(ctx) { enter(ctx, 4, { ...DOWN, shape: 'now', uForm: 1, uFive: 1, uRelief: .1, glyph: ctx.portrait ? 4.6 : 4.4 }); earth.roads([], []); } },
      { id: 'sWrite', label: '写字' },
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, w = enter(ctx, 4, { ...DOWN, uRelief: .12, words: true, uSun: .3 }); w.pale = 1; people(ctx); standing(ctx, 4); ctx.bg(ctx.tween(1100, t => { stage.glyphAlpha = ink * (1 - t); w.pale = 1 - t; }, tk)); await go(ctx, tk, 1400, { uRelief: 1, uFlow: 1, uGreen: 1 });
        const show = async (word, text, linger) => { w.word = word; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(450, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        ctx.bg(go(ctx, tk, 5600, { pitch: .5, dist: 8, uHouse: 1 })); ctx.sound.wind(5, .05, 500); await show('大地', T.land, 1800); ctx.bg(go(ctx, tk, 2600, { ...DOWN, uMap: 1, uHouse: 0 })); ctx.sound.pluck(293.66, .06, 1); await show('地图', T.map, 2000); await go(ctx, tk, 1700, { uMap: 0, uHouse: 1, pitch: .7, dist: 7.6, uSun: .02 }); ctx.bg(go(ctx, tk, 6400, { uSun: .96, uDusk: .3 }, t => t)); await show('慢慢地', T.slow, 2600);
      }, async done(ctx) { enter(ctx, 4, { ...ALIVE, words: true }); } },
      { id: 'sFinale', label: '万物', onPointer: hand, async enter(ctx, tk) {
        const w = enter(ctx, 4, { ...ALIVE, words: true, pitch: .7, dist: 5.2, uSun: .2, tx: ctx.state.homes[1]?.x || 0, tz: ctx.state.homes[1]?.z || 0 }); w.pale = 0; ctx.sound.wind(5, .04, 420); await say(ctx, tk, '万物', T.end1, 1200); const told = say(ctx, tk, '万物', T.end2, 2400); ctx.bg(told); await go(ctx, tk, 6000, { pitch: .84, dist: 9.6, tx: 0, tz: 0, uDusk: .35 }); chord(ctx, [146.83, 220, 293.66, 392]); await told;
        ctx.mode('play'); if (ctx.flags.AUTO) return; ctx.hint(T.playHint); ctx.bg((async () => { let grew = false; for (;;) { const dt = await wait(ctx, tk); if (w.hand) { const [x, z] = ground(ctx, w.hand); w.touch = [x, z]; w.ring = .9; earth.raise(clamp(x, -5, 5), clamp(z, -5, 5), dt * .0009); earth.stamp++; if (!grew) { grew = true; ctx.sound.pluck(65, .12, 1); ctx.bg(go(ctx, tk, 500, { uFlow: 0 })); } } else if (grew) { grew = false; w.touch = null; w.uFlow = 0; earth.rain(); earth.rained = earth.stamp; ctx.bg(go(ctx, tk, 900, { uRain: 1 }).then(() => go(ctx, tk, 1800, { uRain: 0 }))); ctx.sound.water(1, .06); await go(ctx, tk, 3200, { uFlow: 1 }, t => t); } } })());
      } },
    ],
  };
}
