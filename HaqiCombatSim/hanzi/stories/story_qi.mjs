import { createMistWorld } from './qi_mist_world.mjs';
import { ancientForm, drawAncient } from './ancient.mjs';
import { 气 } from '../data/ancient_forms.mjs';

const T = {
  open1: '一座山，一片湖，对望了一万年。',
  open2: '山走不过去，湖也站不起来。',
  breath: '按住，替湖吸一口气。',
  near: '雾升起来了，离山只差一点。',
  fall: '它撑不住，又落回水里。',
  heard: '可是这一次，山听见了。',
  yin: '吸气，雾从中间分开，这是阴。',
  yang: '呼气，雾连成一道，这是阳。',
  last: '再吸一口气，只差最后一道。',
  xian: '六道雾，叠成《易经》里的咸卦。上面是泽，下面是山。',
  feel: '《彖传》说：“二气感应以相与。”咸，就是互相感应。',
  meet: '拂过去，让山的气和湖的气相遇。',
  oracle: '它们聚成三道横，中间一道短。三千年前的“气”，就是这样写的。',
  honest: '三道横很像八卦，可是没有证据说它们同源，这只是我们的联想。',
  full: '气太满，就要落下来。点一点，落一滴雨。',
  back: '雨沿着山，流回湖里。',
  never: '《说卦传》有四个字：“山泽通气。”原来，它们从来没有分开过。',
  seal: '雨停了，雾又升起。后来的人把三道横写弯，免得和“三”认错。',
  rice: '繁体写作“氣”，里面有“米”，本来是送粮食给客人。后来，才借它来写云气。',
  now: '今天的“气”去掉了“米”，又变回那几缕云。',
  write: '先写撇，再写两横，最后写横斜钩。',
  done: '气，山和湖之间的一口气。',
  steam: '热气：一碗热茶，冒着白白的热气。',
  air: '空气：看不见，却能托着鸟儿飞。',
  sky: '天气：太阳出来，雾散了，是个好天气。',
  end1: '《文言传》说：“同声相应，同气相求。”',
  end2: '声音相合，就会彼此回应；气息相同，就会彼此寻找。',
  holdHint: '按住画面，吸气', freeHint: '松开手，呼气', sweepHint: '拖动画面，拂过六道雾', rainHint: '点一点天空，落一滴雨',
  playHint: '按住吸气，松开呼气，山和湖都会回应你',
  breathe: '呼吸', sweep: '拂过', drop: '落雨',
};
const TITLE = '山和湖的一口气', SUB = '它们对望了一万年，谁也够不着谁。', NOTE = '山与湖的思念是虚构的故事。古文字为公版摹本。';
const SCENES = [['sOpen', '相望'], ['sBreath', '一息'], ['sLines', '感应'], ['sMeet', '相遇'], ['sRain', '成雨'], ['sGlyph', '成字'], ['sWrite', '写字'], ['sWords', '词意'], ['sFinale', '余韵']];

export const meta = {
  id: 'qi', glyph: '气', pinyin: 'qì', title: TITLE, subtitle: SUB, tag: '汉字互动故事', meta: '规范笔顺描红 · 建议开启声音', note: NOTE,
  output: 'hanzi/hanzi_qi.html',
  theme: { bg: '#0b1319', paper: '#e9eee8', accent: '#9fbdb8', accentHi: '#e9eee8', cinnabar: '#c4523a', ink: '#141b1f' },
  scenes: SCENES.map(([id, label]) => ({ id, label })),
  writing: { scene: 'sWrite', board: 'silk', strokeNames: ['撇', '横', '横', '横斜钩'], introCaption: T.write, doneCaption: T.done },
  texts: [...Object.values(T), TITLE, SUB, NOTE, '汉字互动故事', '规范笔顺描红 · 建议开启声音', ...SCENES.map(s => s[1])],
  css: `
#intro{background:none;text-shadow:none}#intro canvas{display:none}
#intro .tag{color:#9fbdb8}#intro .pinyin{color:#e9eee8;font-style:normal;letter-spacing:.2em}#intro .mean{color:#e9eee8;font-weight:400;letter-spacing:.16em}
.introBottom .sub{color:#c3d0cd}.introBottom .meta,body #note{color:#93a5a4}
body.started:not(.writing)::before{display:none}
body:not(.writing) #caption{background:none}#caption #capTitle{display:none}
#caption #capText,body.autoplay #caption:not(:has(.haqi-sub-trans)) #capText{color:#f2f4ec;font-size:clamp(18px,min(2vw,3.1vh),27px);letter-spacing:.12em;line-height:1.75;text-shadow:0 0 2px #071016,0 0 5px #071016,0 0 16px #071016,0 0 34px #071016}
.haqi-sub-trans{color:#dbe4e0;text-shadow:0 0 6px #071016}
body.writing #caption{background:#0b1319cc;border:0;border-radius:0}
.startRow #start,#caption #action{color:#f2f4ec;background:#0b131955;border:1px solid #e9eee899;border-radius:99px;box-shadow:none;font-weight:400;padding:10px 34px;letter-spacing:.3em}
.startRow #start:hover,#caption #action:hover{filter:none;background:#9fbdb844}
#playMode,#controls :is(button,summary){background:none;border:1px solid transparent;color:#e9eee8;border-radius:0}
.startRow #playMode{border-color:#e9eee855}#playMode option{color:#141b1f;background:#e9eee8}
#controls button:hover,#controls button[aria-pressed=true]{border-color:#e9eee888}
#progress li,#progress li.on,#progress li:hover,#brand{color:#e9eee8;text-shadow:0 0 3px #071016,0 0 8px #071016}#progress li{opacity:.7}#progress li.on{opacity:1}
#progress::before{background:#e9eee8;opacity:.2}#progress li::before,#progress li.done::before{background:#e9eee8;width:5px;height:5px;margin-left:-2.5px;top:5px}
#progress li.on::before{background:#c4523a;box-shadow:none;transform:scale(1.5)}
#hint{background:none;border:0;color:#f2f4ec;text-shadow:0 0 10px #071016,0 0 3px #071016}#hint span{letter-spacing:.2em}`,
};

// 咸, read from the bottom line up: mountain below, lake above.
const LINES = [0, 0, 1, 1, 1, 0], WHOLE = [1, 1, 1, 1, 1, 1];
const NIGHT = { uLake: .16, uPeak: 0, uDawn: 0, uRain: 0, uMelt: 0, uForm: 0, uRipple: 0, uLift: 0, dim: 0, shape: null, bowl: 0, birds: 0, sides: 0 };
const NOTES = [146.83, 164.81, 196, 220, 246.94, 293.66];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
const KAI = '"Kaiti SC","STKaiti","KaiTi","BiauKai",serif';

export default function createStory(RT, DATA) {
  const { drawMmahGlyph, prepareMedians } = RT, strokes = DATA.strokes || [], live = strokes.length > 0;
  const paths = live ? strokes.map(d => new Path2D(d)) : [], dense = live ? prepareMedians(DATA.medians).denseMmah : [];
  const old = live ? { oracle: ancientForm(气.oracle), seal: ancientForm(气.seal) } : {};
  let world = null;
  const initial = () => ({ ...NIGHT, lines: [0, 0, 0, 0, 0, 0], holding: false, finger: null, sweep: 0, drops: [], due: 0, words: false, word: null, wordA: 0, play: false, air: 0 });

  const go = (ctx, tk, ms, to, ez = smooth) => {
    const w = ctx.state, from = {};
    for (const k in to) from[k] = w[k];
    return ctx.tween(ctx.flags.reduceMotion ? Math.min(ms, 600) : ms, t => { for (const k in to) w[k] = lerp(from[k], to[k], t); }, tk, ez);
  };
  const say = async (ctx, tk, label, text, ms = 600) => { await ctx.caption(label, text, tk, ms); await ctx.captionDone(tk); };
  // The mist lets go of one shape and gathers into the next.
  const become = async (ctx, tk, shape, ms = 2600) => {
    const w = ctx.state;
    if (w.shape && w.uForm > .02) await go(ctx, tk, ms * .45, { uMelt: 1, uForm: .1 });
    w.shape = shape; w.uMelt = 1; w.uForm = .1;
    ctx.sound.wind(ms / 1000, .035, 420);
    await go(ctx, tk, ms * .55, { uMelt: 0, uForm: 1 });
  };
  const begin = (ctx, label, hint, onAuto) => {
    if (ctx.flags.AUTO) { onAuto(); return; }
    ctx.mode('interact'); ctx.hint(hint); ctx.action(label, () => { ctx.action(null); onAuto(); });
  };
  const rest = ctx => { const w = ctx.state; ctx.action(null); ctx.hint(null); ctx.mode(null); w.holding = false; w.finger = null; };
  const press = (ctx, ev) => {
    const w = ctx.state;
    if (ev.type === 'down') { w.holding = true; w.finger = { ...ev.screen }; ctx.sound.wind(2.4, .04, 360); }
    else if (ev.type === 'move' && w.finger && ev.screen) w.finger = { ...ev.screen };
    else if (ev.type === 'up' || ev.type === 'cancel') { if (w.holding) ctx.sound.wind(2.2, .035, 620); w.holding = false; w.finger = null; }
  };

  const frame = camera => {
    const { sw, sh, portrait } = camera;
    return { sw, sh, tall: portrait, x: sw * (portrait ? .5 : .40), y: sh * (portrait ? .37 : .41), s: Math.min(sw * (portrait ? .74 : .4), sh * .5) };
  };

  function paintMask(ctx, clock) {
    const w = ctx.state, { mask, pen: g } = world, f = frame(ctx.camera), k = Math.min(1, 1100 / Math.max(f.sw, f.sh));
    const mw = Math.round(f.sw * k), mh = Math.round(f.sh * k);
    if (mask.width !== mw || mask.height !== mh) { mask.width = mw; mask.height = mh; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, mw, mh);
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#fff';
    if (w.shape === 'lines') {
      const L = f.s * .96, h = f.s * .074;
      LINES.forEach((yang, i) => {
        const a = w.lines[i]; if (a <= 0) return;
        const gap = L * .17 * (yang ? 1 - smooth(a) : smooth((a - .25) / .75)), half = (L - gap) / 2, y = f.y + (2.5 - i) * f.s * .178 - h / 2 + (1 - smooth(a)) * f.s * .06;
        g.globalAlpha = smooth(a * 1.8); g.beginPath();
        if (gap < 1) g.roundRect(f.x - L / 2, y, L, h, h / 2); else { g.roundRect(f.x - L / 2, y, half, h, h / 2); g.roundRect(f.x + gap / 2, y, half, h, h / 2); }
        g.fill();
      });
    } else if (old[w.shape]) drawAncient(g, old[w.shape], f.x, f.y, f.s * 1.06, '#fff');
    else if (w.shape === 'now' || w.shape === 'ink') {
      const gl = ctx.writeStage?.gl, on = w.shape === 'ink' && gl, s = on ? gl.s : f.s / 100;
      g.translate(on ? gl.cx : f.x, on ? gl.cy : f.y); g.scale(s, s); g.translate(-50, -50);
      drawMmahGlyph(g, paths, dense, on ? ctx.tracer.progress : WHOLE, { ghostAlpha: 0, inkColor: '#fff', ghostColor: '#fff' });
    }
    if (w.bowl > .01) {
      const b = bowlAt(ctx), t = clock / 1000, high = f.sh * .5; g.setTransform(k, 0, 0, k, 0, 0); g.lineCap = 'butt'; g.lineJoin = 'round';
      const fade = g.createLinearGradient(0, b.y, 0, b.y - high); [[0, 0], [.12, .2], [.45, .17], [1, 0]].forEach(([p, a]) => fade.addColorStop(p, `rgba(255,255,255,${a})`));
      g.strokeStyle = fade; g.globalAlpha = w.bowl;
      for (let n = 0; n < 3; n++) for (const wide of [.34, .2, .09]) {
        g.lineWidth = b.r * wide; g.beginPath();
        for (let i = 0; i <= 40; i++) { const q = i / 40; g.lineTo(b.x + (n - 1) * b.r * .42 * (1 - q * .5) + Math.sin(q * (4.2 + n) - t * .9 + n * 2.1) * b.r * .55 * q, b.y - q * high); }
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  }

  const bowlAt = ctx => {
    const { sw, sh, tall } = frame(ctx.camera), r = tall ? sw * .19 : sh * .135;
    return { x: sw * (tall ? .4 : .36), y: sh * (tall ? .6 : .64) + ctx.state.uLift * sh, r };
  };

  function paintNear(ctx, g, clock) {
    const w = ctx.state, { sw, sh } = ctx.camera, t = clock / 1000;
    if (w.bowl > .01) {
      const { x, y, r } = bowlAt(ctx);
      g.save(); g.globalAlpha = clamp(w.bowl);
      const rock = g.createLinearGradient(0, y + r * .8, 0, y + r * 2.4); rock.addColorStop(0, '#2c3537'); rock.addColorStop(.12, '#151c1f'); rock.addColorStop(1, '#070b0d');
      g.fillStyle = rock; g.beginPath(); g.moveTo(-9, y + r * 1.06); g.bezierCurveTo(sw * .16, y + r * .9, sw * .3, y + r * .96, x + r * 1.6, y + r * .97);
      g.bezierCurveTo(x + r * 2.8, y + r * 1.02, x + r * 3.1, y + r * 1.8, x + r * 4.2, y + r * 4.4); g.lineTo(-9, sh * 1.4); g.closePath(); g.fill();
      g.fillStyle = '#0009'; g.beginPath(); g.ellipse(x + r * .22, y + r * 1.02, r * .92, r * .1, 0, 0, 7); g.fill();
      const clay = g.createLinearGradient(x - r, 0, x + r, 0); [[0, '#59625f'], [.22, '#a9b3aa'], [.5, '#737d78'], [1, '#1d2527']].forEach(s => clay.addColorStop(...s));
      g.fillStyle = clay; g.beginPath(); g.moveTo(x - r, y); g.bezierCurveTo(x - r * .94, y + r * .62, x - r * .5, y + r * .86, x - r * .34, y + r * .88);
      g.lineTo(x - r * .32, y + r * 1.02); g.lineTo(x + r * .32, y + r * 1.02); g.lineTo(x + r * .34, y + r * .88); g.bezierCurveTo(x + r * .5, y + r * .86, x + r * .94, y + r * .62, x + r, y); g.fill();
      g.fillStyle = '#c2c9bd'; g.beginPath(); g.ellipse(x, y, r, r * .2, 0, 0, 7); g.fill();
      const tea = g.createLinearGradient(x - r, 0, x + r, 0); tea.addColorStop(0, '#7b7440'); tea.addColorStop(1, '#2e3322');
      g.fillStyle = tea; g.beginPath(); g.ellipse(x, y + r * .025, r * .93, r * .165, 0, 0, 7); g.fill(); g.restore();
    }
    if (w.birds > .001 && w.birds < .999) {
      g.save(); g.fillStyle = '#0d1519';
      const span = Math.min(sw, sh);
      for (let i = 0; i < 9; i++) {
        const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, q = w.birds * 1.35 - .12 - row * .035;
        const x = sw * lerp(-.1, 1.12, q), y = sh * (.70 - .2 * q) + side * row * span * .038 + Math.sin(t * .8 + i) * 4, s = span * (.024 - row * .0011), flap = Math.sin(t * 5 - row * .7) * .62;
        g.globalAlpha = .9 * smooth(q * 9) * smooth((1.05 - q) * 8);
        g.save(); g.translate(x, y); g.rotate(-.2); g.beginPath(); g.moveTo(s * 1.5, 0); g.quadraticCurveTo(s * .3, -s * .16, 0, -s * .1);
        g.quadraticCurveTo(-s * .2, -s * flap * 1.3, -s * .7, -s * flap * 2.3); g.quadraticCurveTo(-s * .5, -s * flap * .7, -s * .5, 0); g.lineTo(-s, s * .05); g.lineTo(-s * .3, s * .15); g.quadraticCurveTo(s * .3, s * .14, s * 1.5, 0); g.fill(); g.restore();
      }
      g.restore();
    }
    for (const d of w.drops) {
      const u = d.t, land = sh * .93, y = lerp(d.y, land, u * u);
      g.save(); g.lineCap = 'round';
      if (u < 1) { const s = g.createLinearGradient(0, y - 60, 0, y); s.addColorStop(0, '#f2f4ec00'); s.addColorStop(1, '#f2f4ec'); g.strokeStyle = s; g.lineWidth = 2; g.beginPath(); g.moveTo(d.x, Math.max(d.y, y - 60)); g.lineTo(d.x, y); g.stroke(); }
      else for (const lag of [0, .35]) { const r = u - 1 - lag; if (r > 0) { g.globalAlpha = clamp(1 - r); g.strokeStyle = '#e9eee8'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(d.x, land, r * 90, r * 15, 0, 0, 7); g.stroke(); } }
      g.restore();
    }
    if (w.finger && w.holding) {
      const r = 26 + 46 * smooth(w.air);
      g.save(); g.strokeStyle = '#f2f4ec'; g.globalAlpha = .5; g.lineWidth = 1; g.beginPath(); g.arc(w.finger.x, w.finger.y, r, 0, 7); g.stroke(); g.restore();
    }
  }

  function paintText(ctx, g) {
    const w = ctx.state, f = frame(ctx.camera), { sw, sh, tall } = f;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2f4ec'; g.shadowColor = '#071016'; g.shadowBlur = 16;
    if (w.sides > .01) {
      g.globalAlpha = w.sides * (1 - w.uMelt); const x = f.x - f.s * .575, size = f.s * .1; g.font = `${size}px ${KAI}`;
      g.fillText('泽', x, f.y - f.s * .267); g.fillText('山', x, f.y + f.s * .267);
      g.fillStyle = '#e08a70'; g.font = `${size * 1.15}px ${KAI}`; g.fillText('咸', f.x + f.s * .575, f.y);
    }
    if (w.word && w.wordA > .01) {
      const size = tall ? sw * .15 : Math.min(sh * .115, sw * .07), x = sw * (tall ? .82 : .62), y = sh * (tall ? .2 : .24);
      g.globalAlpha = w.wordA; g.font = `${size}px ${KAI}`; [...w.word].forEach((c, i) => { g.fillStyle = c === '气' ? '#e3785c' : '#f7f8f0'; g.fillText(c, x, y + i * size * 1.2 + (1 - w.wordA) * 10); });
    }
    g.restore();
  }

  // Without WebGL the same story plays on a still ink wash.
  function paintPlain(ctx, g) {
    const w = ctx.state, { sw, sh, tall } = frame(ctx.camera), shore = sh * (.92 + w.uLift), day = w.uDawn;
    const c = g.createLinearGradient(0, 0, 0, sh); c.addColorStop(0, day > .5 ? '#8fa6a8' : '#0d161d'); c.addColorStop(1, day > .5 ? '#ecd9bb' : '#56686b');
    g.fillStyle = c; g.fillRect(0, 0, sw, sh); g.fillStyle = '#121c21'; g.beginPath(); g.moveTo(sw * .3, shore);
    const x = sw * (tall ? .8 : .86); g.quadraticCurveTo(sw * .68, sh * (.66 + w.uLift), x, sh * (.06 + w.uLift)); g.lineTo(sw, sh * (.2 + w.uLift)); g.lineTo(sw, shore); g.fill();
    for (const [y, a] of [[shore, w.uLake * .5], [sh * (.12 + w.uLift), w.uPeak * .5]]) { const m = g.createLinearGradient(0, y - sh * .2, 0, y + sh * .1); m.addColorStop(0, '#dde8e400'); m.addColorStop(.6, `rgba(221,232,228,${clamp(a, 0, .8)})`); m.addColorStop(1, '#dde8e400'); g.fillStyle = m; g.fillRect(0, y - sh * .2, sw, sh * .3); }
    g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = clamp(Math.max(w.uForm * (1 - w.uMelt * .8), w.bowl)); g.drawImage(world.mask, 0, 0, sw, sh); g.restore();
  }

  function followWriting(ctx) {
    const w = ctx.state, stage = ctx.writeStage;
    if (!stage?.gl) return;
    if (stage.active || stage.boardAlpha > 0) w.air = Math.max(w.air, stage.boardAlpha);
    stage.boardAlpha = 0;
    const at = ctx.camera.toWorld(stage.gl.cx, stage.gl.cy);
    Object.assign(ctx.layout.gl, { cx: at.x, cy: at.y, s: stage.gl.s / ctx.camera.cv.k });
    if (stage.entered && !w.words) Object.assign(w, { shape: 'ink', uForm: 1, uMelt: 0, uLift: 0, uRain: 0, uDawn: .06, uLake: .5, uPeak: .3, dim: .34, lines: [0, 0, 0, 0, 0, 0], sides: 0 });
  }

  const enter = (ctx, more) => { const w = ctx.state; Object.assign(w, NIGHT, { holding: false, finger: null, drops: [], air: 0, sweep: 0 }, more); return w; };

  return {
    ...meta, seed: 217,
    layout: { wide: { gl: { cx: 1200, cy: 450, s: 5 } }, tall: { gl: { cx: 1200, cy: 640, s: 7 } }, viewsWide: { intro: { x: 1200, y: 500, z: 1 } }, viewsTall: { intro: { x: 1200, y: 640, z: 1 } } },
    createState() { world ||= live ? createMistWorld() : null; return initial(); },
    reset(ctx) { Object.assign(ctx.state, initial()); },
    interactionProgress: () => 0,
    update(ctx, dt) {
      const w = ctx.state, s = Math.min(dt, 60) / 1000;
      w.uRipple = lerp(w.uRipple, w.holding ? 1 : 0, 1 - Math.exp(-s * 3));
      for (const d of w.drops) d.t += s / 1.1;
      w.drops = w.drops.filter(d => d.t < 2.4);
      if (w.play) {
        w.air = clamp(w.air + (w.holding ? s / 2.6 : -s / 3.4)); const e = smooth(w.air);
        w.uLake = lerp(.3, 1.25, e); w.uPeak = lerp(.15, 1.1, smooth(w.air * 1.5 - .5)); w.shape = 'now'; w.uForm = smooth(w.air * 2 - .8); w.uMelt = 1 - w.uForm;
      }
    },
    draw(ctx, clock) {
      if (!live) return;
      const w = ctx.state, g = ctx.ctx, { sw, sh, dpr } = ctx.camera, intro = !document.body.classList.contains('started');
      followWriting(ctx);
      w.uTime = 30 + (ctx.flags.reduceMotion ? 0 : clock / 1000);
      paintMask(ctx, clock);
      if (world.live) { const steam = Math.max(w.uForm, w.bowl > .01 ? w.bowl : 0); world.render({ ...w, uForm: steam }, sw, sh, dpr); g.drawImage(world.canvas, 0, 0, sw, sh); } else paintPlain(ctx, g);
      const dim = intro ? .22 : w.dim; if (dim > .005) { g.fillStyle = `rgba(7,14,19,${dim})`; g.fillRect(0, 0, sw, sh); }
      if (intro) {
        const f = frame(ctx.camera), prog = [1, 1, 1, 1], s = Math.min(sw * .56, sh * (f.tall ? .32 : .46)) / 100;
        if (!ctx.flags.reduceMotion && clock < ctx.penTiming.duration) ctx.penTiming.sample(clock, prog);
        g.save(); g.translate(sw / 2 - 50 * s, sh * (f.tall ? .22 : .13)); g.scale(s, s); drawMmahGlyph(g, paths, dense, prog, { ghostAlpha: 0, inkColor: '#f2f4ec', ghostColor: '#f2f4ec' }); g.restore();
        return;
      }
      paintNear(ctx, g, clock); paintText(ctx, g);
    },
    scenes: [
      { id: 'sOpen', label: '相望', async enter(ctx, tk) {
        enter(ctx, { uLake: .05, uLift: .2 }); ctx.sound.wind(7, .03, 300);
        const pan = go(ctx, tk, 8200, { uLift: 0, uLake: .2 });
        await ctx.wait(1200, tk); await say(ctx, tk, '相望', T.open1, 900); ctx.sound.pluck(146.83, .07, 3.4);
        await say(ctx, tk, '相望', T.open2, 900); await pan;
      } },
      { id: 'sBreath', label: '一息', onPointer: press, async enter(ctx, tk) {
        const w = enter(ctx, { uLake: .2 }); let auto = false, rung = 0;
        await ctx.caption('一息', T.breath, tk, 400);
        begin(ctx, T.breathe, T.holdHint, () => { auto = true; });
        if (ctx.flags.AUTO) await ctx.captionDone(tk);
        while (w.air < 1) {
          const dt = (await ctx.frame(tk)) ?? 50;
          w.air = clamp(w.air + (w.holding || auto ? dt / (3400 * ctx.flags.FAST) : -dt / 5200));
          w.uLake = lerp(.2, 1.5, smooth(w.air));
          if (w.air * 5 > rung + 1) ctx.sound.pluck(NOTES[rung++], .05, 3);
        }
        rest(ctx); await say(ctx, tk, '一息', T.near);
        ctx.sound.wind(4, .05, 240); ctx.bg(go(ctx, tk, 3600, { uLake: .12, air: 0 }));
        await say(ctx, tk, '一息', T.fall, 900);
        ctx.sound.bell(98, .06); ctx.bg(go(ctx, tk, 4200, { uPeak: 1 }));
        await say(ctx, tk, '一息', T.heard, 1200);
      }, async done(ctx) { enter(ctx, { uPeak: 1, uLake: .2 }); } },
      { id: 'sLines', label: '感应', onPointer: press, async enter(ctx, tk) {
        const w = enter(ctx, { uPeak: .9, uLake: .3, shape: 'lines', uForm: 1, lines: [0, 0, 0, 0, 0, 0] }); let auto = false;
        begin(ctx, T.breathe, T.holdHint, () => { auto = true; });
        for (const [from, to, text, hint] of [[0, 2, T.yin, T.holdHint], [2, 5, T.yang, T.freeHint], [5, 6, T.last, T.holdHint]]) {
          await ctx.caption('感应', text, tk, 300);
          if (!auto) ctx.hint(hint);
          for (let i = from; i < to; i++) {
            while (w.lines[i] < 1) {
              const dt = (await ctx.frame(tk)) ?? 50, inhale = auto ? !LINES[i] : w.holding;
              if (inhale === !LINES[i]) w.lines[i] = clamp(w.lines[i] + dt / (1500 * ctx.flags.FAST));
              const k = 1 - Math.exp(-dt / 700); w.air = lerp(w.air, inhale ? 1 : 0, k); w.uLake = lerp(w.uLake, inhale ? .75 : .3, k); w.uPeak = lerp(w.uPeak, inhale ? .5 : 1.1, k);
            }
            ctx.sound.pluck(NOTES[i], .08, 3.2);
          }
          await ctx.captionDone(tk);
        }
        rest(ctx); for (const n of [146.83, 220, 293.66]) ctx.sound.bell(n, .035);
        ctx.bg(go(ctx, tk, 1600, { sides: 1, uLake: .4, uPeak: .6 }));
        await say(ctx, tk, '感应', T.xian, 700); await say(ctx, tk, '感应', T.feel);
      }, async done(ctx) { enter(ctx, { shape: 'lines', uForm: 1, lines: [...WHOLE], sides: 1, uLake: .4, uPeak: .6 }); } },
      { id: 'sMeet', label: '相遇', onPointer(ctx, ev) {
        const w = ctx.state;
        if (ev.type === 'down') w.finger = { ...ev.screen };
        else if (ev.type === 'move' && w.finger && ev.screen) { w.sweep += Math.hypot(ev.screen.x - w.finger.x, ev.screen.y - w.finger.y) / Math.min(ctx.camera.sw, ctx.camera.sh); w.finger = { ...ev.screen }; }
        else if (ev.type === 'up' || ev.type === 'cancel') w.finger = null;
      }, async enter(ctx, tk) {
        const w = enter(ctx, { shape: 'lines', uForm: 1, lines: [...WHOLE], sides: 1, uLake: .4, uPeak: .6 }); let auto = false, heard = 0;
        await ctx.caption('相遇', T.meet, tk, 300); begin(ctx, T.sweep, T.sweepHint, () => { auto = true; });
        if (ctx.flags.AUTO) await ctx.captionDone(tk);
        while (w.uMelt < 1) {
          const dt = (await ctx.frame(tk)) ?? 50; if (auto) w.sweep += dt / (2200 * ctx.flags.FAST);
          w.uMelt = clamp(lerp(w.uMelt, Math.min(1.05, w.sweep * .8), 1 - Math.exp(-dt / 220))); w.uLake = lerp(.4, 1.1, w.uMelt); w.uPeak = lerp(.6, 1.2, w.uMelt);
          if (w.sweep * 4 > heard + 1) { ctx.sound.pluck(NOTES[5 - heard++ % 6], .05, 2.4); ctx.sound.wind(1.2, .03, 500); }
        }
        rest(ctx); w.sides = 0; await go(ctx, tk, 700, { uForm: 0 });
        ctx.bg(go(ctx, tk, 3400, { uLake: .5, uPeak: .5 })); await become(ctx, tk, 'oracle', 5200);
        for (const n of [146.83, 220, 293.66]) ctx.sound.bell(n, .045);
        void ctx.speak(); await say(ctx, tk, '相遇', T.oracle, 700); await say(ctx, tk, '相遇', T.honest);
      }, async done(ctx) { enter(ctx, { shape: 'oracle', uForm: 1, uLake: .5, uPeak: .5 }); } },
      { id: 'sRain', label: '成雨', onPointer(ctx, ev) { if (ev.type === 'down') ctx.state.due = Math.min(6, ctx.state.due + 1), drop(ctx, ev.screen.x, ev.screen.y); }, async enter(ctx, tk) {
        const w = enter(ctx, { shape: 'oracle', uForm: 1, uLake: .5, uPeak: .5, due: 0 }); let auto = false, wait = 0;
        ctx.bg(go(ctx, tk, 2600, { uPeak: 1.1 })); await ctx.caption('成雨', T.full, tk, 300);
        begin(ctx, T.drop, T.rainHint, () => { auto = true; }); if (ctx.flags.AUTO) await ctx.captionDone(tk);
        while (w.uRain < .5) {
          const dt = (await ctx.frame(tk)) ?? 50; wait -= dt;
          if (auto && wait <= 0 && w.due < 6) { wait = 520 * ctx.flags.FAST; w.due++; drop(ctx, ctx.camera.sw * (.2 + ctx.rand() * .5), ctx.camera.sh * .3); }
          w.uRain = Math.min(w.due / 10, w.uRain + dt / 3000); w.uForm = 1 - w.uRain * 1.2; w.uMelt = w.uRain * .9;
        }
        rest(ctx); ctx.sound.water?.(6, .06); ctx.sound.wind(7, .045, 900);
        ctx.bg(go(ctx, tk, 3000, { uRain: 1, uForm: 0, uMelt: 1, uPeak: .5, uLake: .9 })); await say(ctx, tk, '成雨', T.back, 900);
        ctx.bg(go(ctx, tk, 6000, { uRain: .25, uPeak: .8 })); await say(ctx, tk, '成雨', T.never, 900); await ctx.wait(900, tk);
      }, async done(ctx) { enter(ctx, { uLake: .7, uPeak: .6 }); } },
      { id: 'sGlyph', label: '成字', async enter(ctx, tk) {
        const w = enter(ctx, { uRain: .25, uLake: .8, uPeak: .6 });
        ctx.bg(go(ctx, tk, 2600, { uRain: 0, uDawn: .05 })); await become(ctx, tk, 'oracle', 3400);
        const said = say(ctx, tk, '成字', T.seal, 500); ctx.bg(said); await ctx.wait(1900, tk); await become(ctx, tk, 'seal', 3600); ctx.sound.bell(196, .05); await said;
        ctx.bg(go(ctx, tk, 900, { uForm: .82 })); await say(ctx, tk, '成字', T.rice);
        ctx.bg(go(ctx, tk, 2600, { uLake: .5, uPeak: .3 })); await become(ctx, tk, 'now', 3600); ctx.sound.bell(293.66, .05);
        await say(ctx, tk, '成字', T.now, 400); await ctx.holdGlyph(tk);
      }, async done(ctx) { enter(ctx, { shape: 'now', uForm: 1, uLake: .5, uPeak: .3 }); } },
      { id: 'sWrite', label: '写字' },
      // One unbroken shot: steam climbs out of the bowl, carries the birds, and clears into sunrise.
      { id: 'sWords', label: '词意', async enter(ctx, tk) {
        const stage = ctx.writeStage, ink = stage.glyphAlpha || 0, w = enter(ctx, { words: true, uLake: .4, uPeak: .2, uDawn: .1 });
        ctx.bg(ctx.tween(800, t => { stage.glyphAlpha = ink * (1 - t); }, tk));
        const show = async (word, text, linger = 300) => { w.word = word; w.wordA = 0; ctx.bg(ctx.tween(900, t => { w.wordA = t; }, tk)); await say(ctx, tk, '词意', text); await ctx.wait(linger, tk); await ctx.tween(500, t => { w.wordA = 1 - t; }, tk); w.word = null; };
        await go(ctx, tk, 1600, { bowl: 1 }); ctx.sound.pluck(196, .07, 3); await show('热气', T.steam);
        ctx.sound.wind(6, .04, 480); ctx.bg(go(ctx, tk, 4200, { uLift: .42, uDawn: .5 })); ctx.bg(go(ctx, tk, 9500, { birds: 1 }, t => t)); await ctx.wait(1500, tk); ctx.bg(go(ctx, tk, 2200, { bowl: 0 })); await show('空气', T.air, 1200);
        for (const [i, n] of [220, 293.66, 369.99].entries()) ctx.bg(ctx.wait(i * 600, tk).then(() => ctx.sound.pluck(n, .06, 3)));
        ctx.bg(go(ctx, tk, 4600, { uLift: 0, uDawn: .74, uLake: .12, uPeak: 0 })); await ctx.wait(1400, tk); await show('天气', T.sky, 1400);
      } },
      { id: 'sFinale', label: '余韵', async enter(ctx, tk) {
        const w = enter(ctx, { words: true, play: false, uDawn: .74, uLake: .15 }); ctx.sound.wind(8, .03, 380);
        ctx.bg(go(ctx, tk, 7000, { uLake: 1, uPeak: 1, uDawn: .42 })); await ctx.wait(1000, tk);
        await say(ctx, tk, '余韵', T.end1, 1200); for (const n of [146.83, 220, 293.66]) ctx.sound.bell(n, .035);
        ctx.bg(become(ctx, tk, 'now', 4200)); await say(ctx, tk, '余韵', T.end2, 1200); await ctx.wait(1800, tk);
        w.air = 1; w.play = true; ctx.mode('play'); if (!ctx.flags.AUTO) ctx.hint(T.playHint);
      }, onPointer: press },
    ],
  };

  function drop(ctx, x, y) { ctx.state.drops.push({ x, y, t: 0 }); ctx.sound.pluck(NOTES[Math.floor(ctx.rand() * 6)] * 2, .06, 1.6); }
}
