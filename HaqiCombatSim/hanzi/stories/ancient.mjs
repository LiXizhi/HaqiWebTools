// Real inscriptions on their own materials, shown before a story's glyph scene.
// Letterforms come from hanzi/data/ancient_forms.mjs and are never redrawn.
import { makeStory, makeMeta } from './scroll.mjs';

const SCRIPTS = { oracle: '甲骨文', bronze: '金文', seal: '小篆' };
const LORE = '冷知识';
const FONT = '"Kaiti SC", KaiTi, SimSun, serif';

export function ancientForm(paths) {
  const shape = new Path2D(), holes = [];
  for (const [d, m, evenOdd] of paths) {
    const p = new Path2D();
    p.addPath(new Path2D(d), new DOMMatrix(m));
    if (evenOdd) holes.push(p); else shape.addPath(p);
  }
  return { shape, holes };
}

// Paint a form of the given size, centred on x, y.
export function drawAncient(g, form, x, y, size, fill, { reveal = 1, blur = 0, glow = fill, dx = 0, dy = 0 } = {}) {
  if (reveal <= 0) return;
  g.save();
  g.translate(x + dx, y + dy);
  g.scale(size / 100, size / 100);
  g.translate(-50, -50);
  if (reveal < 1) { g.beginPath(); g.rect(-9, -9, 118, 118 * reveal); g.clip(); }
  if (blur) { g.shadowColor = glow; g.shadowBlur = blur; }
  g.fillStyle = fill;
  g.fill(form.shape);
  for (const p of form.holes) g.fill(p, 'evenodd');
  g.restore();
}

export function ancientMeta(spec) {
  const meta = makeMeta({ compare: '', ...spec });
  const extra = [...spec.evolution.flatMap(([key, text]) => [SCRIPTS[key], text]), LORE, ...spec.lore.map(l => l[0])];
  return { ...meta, texts: [...new Set([...meta.texts, ...extra])] };
}

const S = 640;
function plate(kind, rand) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const ring = (n, r, wobble) => {
    g.beginPath();
    const k = Array.from({ length: n }, () => 1 - wobble * rand());
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, b = (i + .5) / n * Math.PI * 2;
      const u = k[i % n] * r, v = (k[i % n] + k[(i + 1) % n]) / 2 * r;
      if (!i) g.moveTo(S / 2 + Math.cos(a) * u, S / 2 + Math.sin(a) * u);
      else g.lineTo(S / 2 + Math.cos(a) * u, S / 2 + Math.sin(a) * u);
      if (i < n) g.lineTo(S / 2 + Math.cos(b) * v, S / 2 + Math.sin(b) * v);
    }
    g.closePath();
  };
  const specks = (n, colors, min, max, alpha) => {
    for (let i = 0; i < n; i++) {
      g.globalAlpha = alpha * rand();
      g.fillStyle = colors[i % colors.length];
      g.beginPath();
      g.ellipse(rand() * S, rand() * S, min + rand() * max, (min + rand() * max) * .7, rand() * 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  const light = (...stops) => {
    const w = g.createRadialGradient(S * .36, S * .28, 20, S * .5, S * .5, S * .62);
    stops.forEach((s, i) => w.addColorStop(i / (stops.length - 1), s));
    return w;
  };
  g.save();
  g.shadowColor = '#000b'; g.shadowBlur = 34; g.shadowOffsetY = 16;
  if (kind === 'oracle') { g.fillStyle = light('#f2e3bf', '#dcc292', '#9c7a4a'); ring(19, S * .46, .16); }
  else if (kind === 'bronze') { g.fillStyle = light('#7fa691', '#3f6a5e', '#1c3733'); ring(60, S * .45, .012); }
  else { g.fillStyle = light('#33302e', '#201e1f', '#131214'); g.beginPath(); g.rect(S * .08, S * .06, S * .84, S * .88); }
  g.fill();
  g.restore();
  g.save();
  g.clip();
  if (kind === 'oracle') {
    specks(520, ['#8a6233', '#fff6dc', '#6e4a26'], .6, 2.6, .34);
    specks(26, ['#a87c43', '#c79a5b'], 14, 46, .16);
    g.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      let x = rand() * S, y = rand() * S, a = rand() * 6;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 14; j++) { a += (rand() - .5) * .7; x += Math.cos(a) * 17; y += Math.sin(a) * 17; g.lineTo(x, y); }
      g.strokeStyle = '#5e3d1e66'; g.lineWidth = 1.5; g.stroke();
      g.translate(1.6, 1.6); g.strokeStyle = '#fff5d966'; g.lineWidth = 1; g.stroke(); g.translate(-1.6, -1.6);
    }
  } else if (kind === 'bronze') {
    specks(90, ['#9cc7ae', '#23463f', '#b98d4e', '#5d8f7b'], 8, 44, .2);
    specks(900, ['#cfe6cf', '#12302b', '#d1a45d', '#6aa08a'], .6, 3, .42);
    g.strokeStyle = '#d6b06a55'; g.lineWidth = 3;
    for (const r of [.425, .405]) { g.beginPath(); g.arc(S / 2, S / 2, S * r, 0, 7); g.stroke(); }
  } else {
    specks(1500, ['#e9e2d2', '#000', '#b9b2a4'], .4, 1.9, .3);
    specks(34, ['#d9d2c2', '#0a090a'], 10, 40, .05);
  }
  g.restore();
  return c;
}

function engrave(g, kind, form, x, y, size, reveal) {
  const d = size / 150, put = (fill, o) => drawAncient(g, form, x, y, size * .6, fill, { reveal, ...o });
  if (kind === 'oracle') { put('#fff8e2', { dx: d, dy: d }); put('#4a2513'); }
  else if (kind === 'bronze') { put('#0b211e', { dx: d * 1.5, dy: d * 1.5 }); put('#f7dfa2', { dx: -d * .6, dy: -d * .6 }); put('#d3a656'); }
  else put('#f3ecdd');
}

// meta.evolution: [[script, caption]...]  meta.lore: [[caption, [character, script]...]...]
export function ancientStory(RT, data, meta, forms, art) {
  const story = makeStory(RT, data, meta, art);
  const live = data.strokes.length > 0;
  const shapes = new Map(), plates = new Map();
  const shapeOf = (ch, kind) => {
    const key = ch + kind;
    if (!shapes.has(key)) shapes.set(key, ancientForm(forms[ch][kind]));
    return shapes.get(key);
  };
  const plateOf = kind => {
    if (!plates.has(kind)) plates.set(kind, plate(kind, RT.mulberry32(meta.rank * 97 + kind.length)));
    return plates.get(kind);
  };
  const fresh = () => ({ relics: [], relicVeil: 0, relicAlpha: 1, relicAt: 0 });
  const base = { draw: story.draw, reset: story.reset, createState: story.createState, enter: story.scenes[3].enter };
  const own = art.own || meta.evolution.map(([kind]) => [meta.source || meta.glyph, kind]);

  function draw(ctx, clock) {
    base.draw(ctx, clock);
    const { ctx: g, state: w, camera } = ctx;
    if (!live || !w.relicVeil) return;
    const { sw, sh } = camera, n = w.relics.length, tall = ctx.portrait;
    g.save();
    camera.resetTransform(g);
    g.globalAlpha = w.relicVeil * .86;
    g.fillStyle = meta.theme.bg;
    g.fillRect(0, 0, sw, sh);
    const beam = g.createRadialGradient(sw / 2, sh * .36, 0, sw / 2, sh * .4, Math.max(sw, sh) * .5);
    beam.addColorStop(0, meta.theme.accent + '3d'); beam.addColorStop(1, meta.theme.accent + '00');
    g.fillStyle = beam;
    g.fillRect(0, 0, sw, sh);
    const small = tall ? Math.min(sw * .27, sh * .15) : 0;
    const row = Math.min(sh * .47, sw * .285);
    for (const [i, r] of w.relics.entries()) {
      const now = i === n - 1 || w.relicAll, p = RT.smooth(r.p);
      let x, y, size;
      if (tall && w.relicAll) {
        size = Math.min(sw * .84 / Math.max(2, n), sh * .3);
        x = sw / 2 + (i - (n - 1) / 2) * size * 1.06; y = sh * .42;
      } else if (tall) {
        const back = RT.smooth(RT.clamp(w.relicAt - i));
        size = RT.lerp(Math.min(sw * .78, sh * .4), small, back);
        x = RT.lerp(sw / 2, sw * (.2 + .3 * i), back);
        y = RT.lerp(sh * .37, sh * .665, back);
      } else {
        size = row;
        x = sw / 2 + (i - (RT.lerp(Math.max(0, n - 2), n - 1, w.relicAll ? 1 : RT.smooth(w.relics[n - 1].p))) / 2) * row * 1.1;
        y = sh * .43;
      }
      g.globalAlpha = p * w.relicVeil * w.relicAlpha * (now || tall ? 1 : .72);
      const lift = (1 - p) * 26;
      g.drawImage(plateOf(r.kind), x - size / 2, y - size / 2 + lift, size, size);
      engrave(g, r.kind, shapeOf(r.ch, r.kind), x, y + lift, size, RT.clamp(r.cut));
      if (r.label) {
        g.fillStyle = meta.theme.paper;
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `${Math.max(13, size * .068)}px ${FONT}`;
        g.fillText(r.label, x, y + size * .55 + lift);
      }
    }
    g.restore();
  }

  const show = async (ctx, tk, list, all) => {
    const w = ctx.state;
    w.relicAll = all;
    for (const [ch, kind, label] of list) {
      const relic = { ch, kind, label, p: 0, cut: 0 };
      w.relics.push(relic);
      const from = w.relicAt, to = w.relics.length - 1;
      ctx.sound.pluck({ oracle: 196, bronze: 146.83, seal: 261.63 }[kind], .08, 2.4);
      await ctx.tween(620 * ctx.flags.motionScale, t => { relic.p = t; w.relicAt = RT.lerp(from, to, t); }, tk);
      await ctx.tween(980 * ctx.flags.motionScale, t => { relic.cut = t; }, tk);
    }
  };

  story.draw = draw;
  story.createState = () => ({ ...base.createState(), ...fresh() });
  story.reset = ctx => { base.reset(ctx); Object.assign(ctx.state, fresh()); };
  const glyph = story.scenes[3];
  glyph.enter = async function (ctx, tk) {
    const w = ctx.state;
    Object.assign(w, fresh());
    await ctx.tween(620, t => { w.relicVeil = t; }, tk);
    for (const [i, [kind, text]] of meta.evolution.entries()) {
      await ctx.caption(SCRIPTS[kind], text, tk, 700);
      await show(ctx, tk, [[...own[i], SCRIPTS[kind]]]);
      await ctx.captionDone(tk);
    }
    for (const [text, ...examples] of meta.lore) {
      if (examples.length) {
        await ctx.tween(420, t => { w.relicAlpha = 1 - t; }, tk);
        Object.assign(w, { relics: [], relicAt: 0, relicAlpha: 1 });
      }
      await ctx.caption(LORE, text, tk, 1100);
      await show(ctx, tk, examples, true);
      await ctx.captionDone(tk);
    }
    await ctx.tween(620, t => { w.relicVeil = 1 - t; }, tk);
    Object.assign(w, fresh());
    await base.enter.call(this, ctx, tk);
  };
  glyph.done = async ctx => { Object.assign(ctx.state, fresh()); };
  return story;
}
