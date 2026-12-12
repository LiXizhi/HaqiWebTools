import { clamp, lerp, smooth, mixCol } from './lifecycle.js';
import { resamplePoly } from './writing.js';

// Allow a longer transition for complex characters. Start with the whole sketch,
// then stagger the pen strokes while their guide lines settle onto the medians.
export async function formGlyph(ctx, tk) {
  const { state, flags } = ctx;
  const field = 'sealAlpha' in state ? 'sealAlpha' : 'oracleAlpha';
  const n = state.kaiProg.length;
  const duration = flags.reduceMotion ? 450 : 1200 + n * 200;
  await ctx.tween(duration, t => {
    state[field] = 1 - t;
    state.kaiAlpha = t;
    const elapsed = clamp((t - 0.18) / 0.82) * (n + 0.4);
    for (let i = 0; i < n; i++) {
      state.kaiProg[i] = flags.reduceMotion ? t : smooth((elapsed - i) / 1.4);
    }
  }, tk);
  await ctx.holdGlyph(tk);
  await ctx.captionDone(tk);
}

// Replay just the story's existing sketch in local coordinates. Preserve
// subpaths and pen colours without reading pixels or allocating a canvas.
function readSketch(draw) {
  if (!draw) return [];
  const lines = [], stack = [];
  let paths = [], pen;
  function add(path) { paths.push(pen = path); }
  function paint(color, width) {
    for (const path of paths) if (path.length > 1) {
      lines.push({ sketch: resamplePoly(path, 32), color, width });
    }
  }
  const g = {
    lineWidth: 3.4,
    save() { stack.push([this.strokeStyle, this.fillStyle, this.lineWidth]); },
    restore() { [this.strokeStyle, this.fillStyle, this.lineWidth] = stack.pop(); },
    beginPath() { paths = []; pen = null; },
    moveTo(x, y) { add([[x, y]]); },
    lineTo(x, y) { pen.push([x, y]); },
    quadraticCurveTo(cx, cy, x, y) {
      const [a, b] = pen.at(-1);
      for (let i = 1; i <= 10; i++) {
        const t = i / 10, u = 1 - t;
        pen.push([a*u*u + 2*cx*t*u + x*t*t, b*u*u + 2*cy*t*u + y*t*t]);
      }
    },
    closePath() {
      if (pen.length === 4) {
        const [a, b, c, d] = paths.pop();
        add([a, d]); add([a, b, c]); add([d, c]);
      } else pen.push(pen[0]);
    },
    rect(x, y, w, h) { this.roundRect(x, y, w, h, 0); },
    roundRect(x, y, w, h, r) {
      // Left vertical, top/right turn and baseline in 口 stroke order.
      add([[x, y+r], [x, y+h-r]]);
      this.moveTo(x, y+r);
      if (r) this.quadraticCurveTo(x, y, x+r, y);
      this.lineTo(x+w-r, y);
      if (r) this.quadraticCurveTo(x+w, y, x+w, y+r);
      this.lineTo(x+w, y+h-r);
      this.moveTo(x, y+h-r);
      if (r) this.quadraticCurveTo(x, y+h, x+r, y+h);
      this.lineTo(x+w-r, y+h);
      if (r) this.quadraticCurveTo(x+w, y+h, x+w, y+h-r);
    },
    arc(x, y, r, a, b) { this.ellipse(x, y, r, r, 0, a, b); },
    ellipse(x, y, rx, ry, angle, a, b) {
      const c = Math.cos(angle), s = Math.sin(angle);
      add([]);
      for (let i = 0; i <= 32; i++) {
        const t = lerp(a, b, i / 32), u = rx * Math.cos(t), v = ry * Math.sin(t);
        pen.push([x + u*c - v*s, y + u*s + v*c]);
      }
    },
    stroke() { paint(this.strokeStyle, this.lineWidth); },
    fill() { paint(this.fillStyle, 3.8); },
  };
  draw(g, { sealAlpha: 1, oracleAlpha: 1, ancientStage: 1 });
  return lines;
}

function matchSketch(lines, targets) {
  if (!lines.length) return [];
  const pairs = [], result = [], used = new Set();
  targets.forEach((target, i) => {
    if (target.length < 2) return;
    for (const line of lines) {
      let forward = 0, backward = 0;
      for (let j = 0; j < target.length; j += 4) {
        const [x, y] = target[j];
        const [a, b] = line.sketch[j], [c, d] = line.sketch[target.length - j - 1];
        forward += (a - x) ** 2 + (b - y) ** 2;
        backward += (c - x) ** 2 + (d - y) ** 2;
      }
      pairs.push({ i, line, reverse: backward < forward, cost: Math.min(forward, backward) });
    }
  });
  // Prefer one-to-one matches, then let a single early line split into
  // multiple strokes if the modern character needs more than the sketch.
  pairs.sort((a, b) => a.cost - b.cost);
  for (const reuse of [false, true]) {
    for (const { i, line, reverse } of pairs) {
      if (result[i] || (!reuse && used.has(line))) continue;
      used.add(line);
      result[i] = reverse ? { ...line, sketch: line.sketch.slice().reverse() } : line;
    }
  }
  return result;
}

// One row per pen stroke: object coordinates relative to origin, a sketch in
// 0..100 glyph coordinates, and optional colours for the two stages.
export function createStoryMorph(story, medians) {
  const targets = medians.map(path => resamplePoly(path, 32));
  const cache = new WeakMap();
  let matched;

  function tracks(ctx) {
    const { layout } = ctx;
    if (cache.has(layout)) return cache.get(layout);
    const gl = layout.gl;
    const source = story.morphSource?.(ctx);
    if (!source) matched ??= matchSketch(readSketch(story.drawSketch), targets);
    const lines = targets.map((target, i) => {
      if (target.length < 2) return null;
      const row = source?.rows[i];
      const points = (a, object) => {
        const path = [];
        for (let j = 0; j < a.length; j += 2) {
          path.push(object ? [
            50 + (a[j] + source.origin[0] - gl.cx) / gl.s,
            50 + (a[j + 1] + source.origin[1] - gl.cy) / gl.s,
          ] : [a[j], a[j + 1]]);
        }
        return resamplePoly(path, 32);
      };
      if (!row) return matched?.[i] ? { target, ...matched[i] } : null;
      return { target, sketch: points(row[1], false), object: points(row[0], true), colors: row.slice(2) };
    });
    cache.set(layout, lines);
    return lines;
  }

  function draw(ctx) {
    const { ctx: g, camera, state: w, layout, flags } = ctx;
    const gl = layout.gl;
    const outline = w.sealAlpha ?? w.oracleAlpha ?? w.ancientAlpha ?? 0;
    if (!gl || !outline || !targets.length) return;
    const ink = w.kaiAlpha || 0;
    const custom = !!story.morphSource;
    if (!custom && (!ink || flags.reduceMotion)) return;
    const lightPaper = (w.plateAlpha || 0) > 0.45 && story.writing?.board !== 'stone' && story.writing?.board !== 'silk';
    const color = lightPaper ? '#513a25' : story.theme?.accentHi || '#ffefc0';
    const lines = tracks(ctx);
    g.save();
    camera.setCam(g, 1);
    g.translate(gl.cx, gl.cy);
    g.scale(gl.s, gl.s);
    g.translate(-50, -50);
    g.lineCap = g.lineJoin = 'round';
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const { object, sketch, target, colors } = line;
      const lag = 0.16 * i / Math.max(1, lines.length - 1);
      const gather = !object || flags.reduceMotion || ink ? 1 : smooth((outline - 0.09 - lag) / 0.75);
      const settle = flags.reduceMotion ? 0 : custom ? smooth(ink * 2.4 - lag) : smooth((ink - 0.08 - lag) / 0.55);
      const written = w.kaiProg?.[i] || 0;
      const alpha = custom ? smooth(outline * 5) * (1 - ink * written)
        : smooth(ink * 7) * (1 - ink * written) * smooth(outline * 5);
      if (alpha < 0.01) continue;
      g.globalAlpha = alpha;
      g.lineWidth = lerp(line.width || 3.4, 2.2, settle);
      g.strokeStyle = colors ? mixCol(colors[0], colors[1], gather) : line.color || color;
      g.beginPath();
      for (let j = 0; j < target.length; j++) {
        const a = object?.[j] || sketch[j], b = sketch[j], c = target[j];
        const x = lerp(lerp(a[0], b[0], gather), c[0], settle);
        const y = lerp(lerp(a[1], b[1], gather), c[1], settle);
        if (!j) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    g.restore();
  }
  return { draw };
}
