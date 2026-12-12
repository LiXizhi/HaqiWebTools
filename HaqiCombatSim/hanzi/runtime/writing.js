// A5 & A6 & A10: Forgiving trend-projection writing stage, 3 difficulty tiers, 4 writing boards, cinnabar seal.
import { TAU, clamp, lerp, smooth } from './lifecycle.js';

export const DIFFICULTY_PRESETS = {
  easy: {
    name: 'easy',
    tolScale: 1.35,
    startScale: 2.1,
    moveScale: 1.6,
    startRatio: 0.36,
    endRatio: 0.38,
    needRatio: 0.45,
    backwardDot: -0.35,
    endGuardScale: 1.0,
  },
  normal: {
    name: 'normal',
    tolScale: 1.0,
    startScale: 1.75,
    moveScale: 1.35,
    startRatio: 0.30,
    endRatio: 0.28,
    needRatio: 0.56,
    backwardDot: -0.25,
    endGuardScale: 1.2,
  },
  strict: {
    name: 'strict',
    tolScale: 0.72,
    startScale: 1.35,
    moveScale: 1.05,
    startRatio: 0.22,
    endRatio: 0.18,
    needRatio: 0.72,
    backwardDot: -0.1,
    endGuardScale: 1.35,
  },
};

export function resolveDifficulty(name) {
  const key = typeof name === 'string' ? name.trim().toLowerCase() : '';
  return DIFFICULTY_PRESETS[key] || DIFFICULTY_PRESETS.normal;
}

export function densify(pts, step = 10) {
  if (!pts || !pts.length) return [];
  const out = [[pts[0][0], pts[0][1]]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++) {
      out.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
    }
  }
  return out;
}

export function resamplePoly(pts, count = 64) {
  if (!pts || pts.length < 2) return pts ? pts.slice() : [];
  const d = [0];
  for (let i = 1; i < pts.length; i++) {
    d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const total = d[d.length - 1] || 1;
  const out = [];
  let j = 0;
  for (let i = 0; i <= count; i++) {
    const target = (total * i) / count;
    while (j < d.length - 2 && d[j + 1] < target) j++;
    const seg = (d[j + 1] - d[j]) || 1;
    const f = clamp((target - d[j]) / seg);
    out.push([lerp(pts[j][0], pts[j + 1][0], f), lerp(pts[j][1], pts[j + 1][1], f)]);
  }
  return out;
}

export function mmahToLocal(pt) {
  return [pt[0] / 10.24, (900 - pt[1]) / 10.24];
}

export function prepareMedians(medians, step = 10) {
  const denseMmah = medians.map(m => densify(m, step));
  const local = denseMmah.map(pts => pts.map(mmahToLocal));
  const resampled = local.map(pts => resamplePoly(pts, 64));
  return { denseMmah, local, resampled };
}

export const BOARD_STYLES = ['xuan', 'bamboo', 'silk', 'stone'];

// Draws one of the 4 shared writing boards in local 0..100 glyph coordinates.
export function drawWritingBoard(ctx, style = 'xuan', alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (style === 'silk') {
    const g = ctx.createLinearGradient(-8, -8, 108, 108);
    g.addColorStop(0, '#4a3f2c');
    g.addColorStop(0.55, '#332b1e');
    g.addColorStop(1, '#221c14');
    ctx.fillStyle = g;
    ctx.fillRect(-8, -8, 116, 116);
    ctx.strokeStyle = 'rgba(233,198,132,0.13)';
    ctx.lineWidth = 0.35;
    for (let k = -8; k <= 108; k += 2.6) {
      ctx.beginPath(); ctx.moveTo(k, -8); ctx.lineTo(k, 108); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-8, k); ctx.lineTo(108, k); ctx.stroke();
    }
    ctx.strokeStyle = '#c9a464';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-8, -8, 116, 116);
  } else if (style === 'bamboo') {
    // Keep dark ink legible across both the side slips and their seams.
    ctx.fillStyle = '#b89965';
    ctx.fillRect(-22, -6, 144, 112);
    for (const [x0, w] of [[-22, 45], [24, 52], [77, 45]]) {
      const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
      g.addColorStop(0, '#c29865');
      g.addColorStop(0.04, '#f4d8a6');
      g.addColorStop(0.45, '#f9e6ba');
      g.addColorStop(0.95, '#e6c48e');
      g.addColorStop(1, '#b08855');
      ctx.fillStyle = g;
      ctx.fillRect(x0, -8, w, 116);
      ctx.strokeStyle = 'rgba(90,66,36,0.11)';
      ctx.lineWidth = 0.23;
      ctx.beginPath();
      for (let k = 1; k < 22; k++) {
        const x = x0 + (w * k) / 22 + Math.sin(k * 7) * 0.7;
        ctx.moveTo(x, -8);
        ctx.quadraticCurveTo(x + Math.sin(k + x0), 44, x, 108);
      }
      ctx.stroke();
    }
    for (const y of [-3, 103]) {
      ctx.fillStyle = '#754128';
      ctx.fillRect(-23, y - 1.2, 146, 2.4);
      ctx.fillStyle = '#dba865';
      ctx.fillRect(-23, y - 0.6, 146, 0.4);
    }
  } else if (style === 'stone') {
    // 青砖拓片 (Blue-gray brick rubbing plate)
    const g = ctx.createLinearGradient(-8, -8, 108, 108);
    g.addColorStop(0, '#2a333c');
    g.addColorStop(0.5, '#1e252c');
    g.addColorStop(1, '#14191f');
    ctx.fillStyle = g;
    ctx.fillRect(-8, -8, 116, 116);
    ctx.strokeStyle = 'rgba(210,224,238,0.16)';
    ctx.lineWidth = 0.45;
    for (let k = 0; k <= 100; k += 10) {
      ctx.beginPath(); ctx.moveTo(-6, k); ctx.lineTo(106, k); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(220,232,244,0.55)';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(-8, -8, 116, 116);
    ctx.strokeStyle = 'rgba(220,232,244,0.22)';
    ctx.lineWidth = 0.5;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(50, -8); ctx.lineTo(50, 108);
    ctx.moveTo(-8, 50); ctx.lineTo(108, 50);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // 宣纸米字格 (Xuan paper rice grid - default)
    ctx.fillStyle = 'rgba(28,20,12,0.2)';
    ctx.fillRect(-5, -4, 114, 114);
    const g = ctx.createLinearGradient(-8, -8, 108, 108);
    g.addColorStop(0, '#f4e5c8');
    g.addColorStop(0.4, '#fffbef');
    g.addColorStop(1, '#f4e7c9');
    ctx.fillStyle = g;
    ctx.fillRect(-8, -8, 116, 116);
    ctx.strokeStyle = '#8a4a1c';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-8, -8, 116, 116);
    ctx.lineWidth = 0.32;
    ctx.strokeRect(-6.4, -6.4, 112.8, 112.8);
    ctx.strokeStyle = 'rgba(138,74,28,0.26)';
    ctx.lineWidth = 0.5;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(50, -8); ctx.lineTo(50, 108);
    ctx.moveTo(-8, 50); ctx.lineTo(108, 50);
    ctx.moveTo(-8, -8); ctx.lineTo(108, 108);
    ctx.moveTo(108, -8); ctx.lineTo(-8, 108);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Keep the corners outside the area used for writing.
  const light = style === 'bamboo' || style === 'xuan';
  ctx.strokeStyle = light ? '#89582fa8' : '#efcc84ad';
  ctx.lineWidth = .58;
  for (const x of [-1,1]) for (const y of [-1,1]) {
    const u = 50+x*(style === 'bamboo' ? 68 : 55), v=50+y*55;
    ctx.beginPath();
    ctx.moveTo(u-11*x,v); ctx.lineTo(u,v); ctx.lineTo(u,v-11*y);
    ctx.moveTo(u-3*x,v); ctx.lineTo(u-3*x,v-3*y);ctx.lineTo(u,v-3*y);
    ctx.stroke();
  }
  ctx.restore();
}

// Keep the ink front and the guide on the same fractional median position.
export function sampleAt(points, index) {
  const k = Math.floor(index);
  const a = points[k], b = points[k + 1] || a;
  return [lerp(a[0], b[0], index - k), lerp(a[1], b[1], index - k)];
}

export function drawMmahGlyph(ctx, strokePaths, denseMedians, progressList, {
  ghostAlpha = 0,
  inkColor = '#1b1a20',
  ghostColor = 'rgba(138,74,28,0.18)',
} = {}) {
  ctx.save();
  ctx.scale(100 / 1024, 100 / 1024);
  ctx.translate(0, 900);
  ctx.scale(1, -1);

  if (ghostAlpha > 0.005) {
    ctx.save();
    ctx.globalAlpha *= ghostAlpha;
    ctx.fillStyle = ghostColor;
    for (const p of strokePaths) ctx.fill(p);
    ctx.restore();
  }

  ctx.fillStyle = inkColor;
  for (let i = 0; i < strokePaths.length; i++) {
    const q = progressList[i] || 0;
    if (q <= 0) continue;
    const path = strokePaths[i];
    if (q >= 1) {
      ctx.fill(path);
      continue;
    }
    ctx.save();
    ctx.clip(path);
    const pts = denseMedians[i];
    const count = (pts.length - 1) * q;
    // A wide round stroke cap used to uncover most of a short dot at once.
    // Sweep the median with overlapping dabs instead. Each grows behind the
    // pen, including around corners, and the outline clips the whole wash.
    const end = sampleAt(pts, count);
    let last = end, distance = 0;
    const tip = 14 * clamp(q * 14) + 24 * clamp((q - 0.9) * 10);
    ctx.beginPath();
    for (let j = Math.ceil(count); j >= 0; j--) {
      const p = j >= count ? end : pts[j];
      distance += Math.hypot(p[0] - last[0], p[1] - last[1]);
      last = p;
      const r = Math.min(87, distance * 0.74 + tip);
      ctx.moveTo(p[0] + r, p[1]);
      ctx.arc(p[0], p[1], r, 0, TAU);
    }
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawTraceGuide(ctx, localPoints, {
  pen = null,
  progress = 0,
  clock = 0,
  alpha = 1,
  reduceMotion = false,
  accent = 'rgba(194,64,44,0.88)',
} = {}) {
  if (!localPoints || localPoints.length < 2 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = ctx.lineJoin = 'round';
  const light = '#fff5dc';
  const [x, y] = pen || localPoints[0];
  const a = localPoints[Math.max(0, localPoints.length - 3)];
  const b = localPoints[localPoints.length - 1];
  const remaining = Math.hypot(b[0] - x, b[1] - y);
  if (progress < 0.75 || remaining > 3.2) {
    // Trim by index, so the guide cannot jump ahead at a crossing.
    const first = Math.floor(clamp(progress) * (localPoints.length - 1)) + 1;
    ctx.setLineDash([1.35, 2.0]);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = first; i < localPoints.length; i++) ctx.lineTo(...localPoints[i]);
    ctx.lineWidth = 1.42;
    ctx.strokeStyle = light;
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 0.86;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.translate(...b);
    ctx.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]));
    ctx.fillStyle = accent;
    ctx.strokeStyle = light;
    ctx.lineWidth = 0.46;
    ctx.beginPath();
    ctx.moveTo(2.7, 0);
    ctx.lineTo(-2, -1.95);
    ctx.lineTo(-1.45, 0);
    ctx.lineTo(-2, 1.95);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (pen) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 6);
    glow.addColorStop(0, '#ffdc77');
    glow.addColorStop(0.4, '#ffb3349c');
    glow.addColorStop(1, '#ff8f1100');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 6, y - 6, 12, 12);
    ctx.fillStyle = '#fffcde';
    ctx.strokeStyle = '#bb5118';
    ctx.lineWidth = 0.6;
  } else {
    const pulse = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.004);
    ctx.strokeStyle = `rgba(194,64,44,${0.7 - pulse * 0.48})`;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.arc(x, y, 3.3 + pulse * 1.7, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#c13923';
    ctx.strokeStyle = light;
    ctx.lineWidth = 0.55;
  }
  ctx.beginPath();
  ctx.arc(x, y, pen ? 1.75 : 2.25, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawCinnabarSeal(ctx, glyph, stampProgress, { x = 92, y = 92, size = 14 } = {}) {
  if (stampProgress <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp(stampProgress);
  const s = lerp(1.55, 1, clamp(stampProgress));
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#c2402c';
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.strokeStyle = 'rgba(255,244,228,0.82)';
  ctx.lineWidth = 0.8;
  ctx.strokeRect(-size / 2 + 1.1, -size / 2 + 1.1, size - 2.2, size - 2.2);
  ctx.fillStyle = '#fff5e4';
  ctx.font = `bold ${(size * 0.62).toFixed(1)}px "Kaiti SC","STKaiti","KaiTi",serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph || '印', 0, 0.5);
  ctx.restore();
}

// Measure arc length once. The renderer still needs a fractional sample index,
// since adjacent median segments need not have the same length.
function measureStroke(samples) {
  const lengths = [0];
  for (let i = 1; i < samples.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(samples[i][0] - samples[i - 1][0], samples[i][1] - samples[i - 1][1]));
  }
  return { samples, lengths, total: lengths[lengths.length - 1] };
}

// A turn costs a little extra time on both sides of the corner. Use the
// measured distance rather than the number of points supplied by the author.
function demoPacing({ samples, lengths, total }) {
  const time = lengths.slice();
  for (let i = 1; i + 1 < samples.length; i++) {
    const [a, b] = samples[i - 1], [x, y] = samples[i], [c, d] = samples[i + 1];
    const scale = (lengths[i] - lengths[i - 1]) * (lengths[i + 1] - lengths[i]);
    if (!scale) continue;
    const bend = 1 - ((x - a) * (c - x) + (y - b) * (d - y)) / scale;
    if (bend < 0.08) continue;
    const start = Math.max(0, lengths[i] - 4), end = Math.min(total, lengths[i] + 4);
    for (let j = 1; j < time.length; j++) {
      time[j] += 6 * clamp(bend) * smooth((lengths[j] - start) / (end - start));
    }
  }
  const duration = time[time.length - 1];
  return {
    scale: clamp(0.48 + duration / 90, 0.62, 1.45),
    index(t) {
      if (t >= 1) return samples.length - 1;
      const target = duration * clamp(t);
      let j = 0;
      while (j + 2 < time.length && time[j + 1] < target) j++;
      return j + (target - time[j]) / (time[j + 1] - time[j] || 1);
    },
  };
}

// The opening and the morph use the same pace as the demonstration, with
// a shorter overall duration and a brief pen lift between strokes.
export function penTiming(medians) {
  let duration = 0;
  const strokes = medians.map(points => {
    const pace = demoPacing(measureStroke(points));
    const start = duration, ms = 355 * pace.scale;
    duration += ms + 65;
    return { start, ms, pace, last: points.length - 1 };
  });
  function sample(elapsed, progress) {
    for (let i = 0; i < strokes.length; i++) {
      const { start, ms, pace, last } = strokes[i];
      const p = clamp((elapsed - start) / ms);
      progress[i] = last > 0 ? pace.index(lerp(p, smooth(p), 0.52)) / last : p;
    }
  }
  return { duration, sample };
}

function projectStroke({ samples, lengths }, point, startIndex, limit) {
  let best = null;
  for (let i = startIndex; i + 1 < samples.length && lengths[i] < limit; i++) {
    const len = lengths[i + 1] - lengths[i];
    if (!len) continue;
    const [x, y] = samples[i];
    const dx = samples[i + 1][0] - x, dy = samples[i + 1][1] - y;
    const u = clamp(((point.x - x) * dx + (point.y - y) * dy) / (len * len), 0, Math.min(1, (limit - lengths[i]) / len));
    const distance = Math.hypot(point.x - x - u * dx, point.y - y - u * dy);
    if (!best || distance < best.distance) {
      best = { index: i, u, arc: lengths[i] + u * len, distance, dx: dx / len, dy: dy / len };
    }
  }
  return best;
}

export function createStrokeTracer({
  localMedians,
  strokeNames = [],
  difficulty = 'normal',
  baseTol = () => 20,
  now = () => Date.now(),
  onStrokeProgress,
  onStrokeComplete,
  onAllComplete,
  onHint,
  onProgressEvent,
} = {}) {
  let preset = resolveDifficulty(difficulty);
  let stroke = 0;
  let drag = null;
  let pen = null;
  let activeDemo = null;
  let mode = 'manual';
  let attempts = 0;
  let usedDemoForStroke = false;
  let strokeStartedAt = now();
  let invalidHintAt = -1e9;
  const count = localMedians.length;
  const paths = localMedians.map(measureStroke);
  const progress = new Array(count).fill(0);
  const strokeStats = [];

  function setDifficulty(next) {
    preset = resolveDifficulty(next);
  }

  function reset() {
    stroke = 0;
    drag = null;
    pen = null;
    activeDemo = null;
    mode = 'manual';
    attempts = 0;
    usedDemoForStroke = false;
    strokeStartedAt = now();
    invalidHintAt = -1e9;
    progress.fill(0);
    strokeStats.length = 0;
  }

  function finishStroke({ usedDemo = false } = {}) {
    if (stroke >= count) return false;
    const idx = stroke;
    progress[idx] = 1;
    const elapsedMs = Math.max(0, Math.round(now() - strokeStartedAt));
    const strokeMode = usedDemo ? 'demo' : usedDemoForStroke ? 'assisted' : 'manual';
    if (strokeMode === 'demo' || mode === 'manual') mode = strokeMode;
    const stat = {
      stroke: idx,
      strokeCount: count,
      strokeName: strokeNames[idx] || '',
      attempts: Math.max(1, attempts),
      usedDemo: strokeMode !== 'manual',
      mode: strokeMode,
      elapsedMs,
      difficulty: preset.name,
    };
    strokeStats.push(stat);
    onProgressEvent?.(stat);
    if (typeof globalThis.window?.haqiHanziProgress === 'function') {
      globalThis.window.haqiHanziProgress(stat);
    }
    stroke++;
    drag = null;
    pen = null;
    attempts = 0;
    usedDemoForStroke = false;
    strokeStartedAt = now();
    onStrokeComplete?.(idx, stroke, stat);
    if (stroke >= count) onAllComplete?.(strokeStats.slice());
    return true;
  }

  function pointerDown(localPt) {
    if (activeDemo || drag || stroke >= count) return false;
    const path = paths[stroke];
    const { samples, total } = path;
    const t = Math.max(10, baseTol()) * preset.tolScale;
    const first = samples[0];
    const start = projectStroke(path, localPt, 0, total);
    attempts++;
    // The hit area may be wide on small screens. Still require a start near
    // the first part of the line, even for a dot shorter than the hit area.
    if (!start || start.arc > total * preset.startRatio ||
        Math.hypot(localPt.x - first[0], localPt.y - first[1]) > t * preset.startScale) {
      const ts = now();
      if (ts - invalidHintAt > 500) {
        invalidHintAt = ts;
        onHint?.('从这一笔的红点开始哦');
      }
      return false;
    }
    drag = {
      startArc: start.arc, arc: start.arc, index: start.index,
      lastQ: { ...localPt }, sample: { ...localPt }, remainder: 0,
    };
    progress[stroke] = (start.index + start.u) / (samples.length - 1);
    pen = sampleAt(samples, start.index + start.u);
    onStrokeProgress?.(stroke, progress[stroke], pen);
    return true;
  }

  // Project each displacement only once. Allow a child to round a corner,
  // but never jump to a distant section of a curved stroke.
  function advanceTrace(point) {
    const path = paths[stroke];
    const dx = point.x - drag.sample.x, dy = point.y - drag.sample.y;
    drag.sample = point;
    const step = Math.hypot(dx, dy);
    if (step < 1e-7) return;
    const match = projectStroke(path, point, drag.index, drag.arc + step * 1.75);
    if (!match || match.arc <= drag.arc) return;
    const t = Math.max(10, baseTol()) * preset.tolScale;
    const radius = Math.min(t * preset.moveScale, Math.max(7, path.total * (1 - preset.needRatio) * 0.45));
    if (match.distance > radius || dx * match.dx + dy * match.dy < preset.backwardDot * step) return;
    drag.index = match.index;
    drag.arc = match.arc;
    progress[stroke] = (match.index + match.u) / (path.samples.length - 1);
    pen = sampleAt(path.samples, match.index + match.u);
  }

  function pointerMove(localPt) {
    if (!drag || stroke >= count) return false;
    const prev = drag.lastQ;
    const dx = localPt.x - prev.x, dy = localPt.y - prev.y;
    const distance = Math.hypot(dx, dy);
    if (!distance) return true;
    // Sample at fixed one-unit intervals across event boundaries. A stroke
    // has the same geometry on a slow touch screen and a high-rate stylus.
    const steps = Math.floor(distance + drag.remainder);
    if (steps > 200) {
      // Discontinuity outside the 100 x 100 board, e.g. lost pointer capture.
      drag.sample = { ...localPt };
      drag.remainder = 0;
    } else {
      for (let s = 1; s <= steps; s++) {
        const u = (s - drag.remainder) / distance;
        advanceTrace({ x: prev.x + dx * u, y: prev.y + dy * u });
      }
      drag.remainder += distance - steps;
    }
    drag.lastQ = { ...localPt };
    onStrokeProgress?.(stroke, progress[stroke], pen);
    return true;
  }

  function pointerUp({ cancel = false, point } = {}) {
    if (!drag) return { accepted: false, rollbackFrom: 0 };
    if (point && !cancel) pointerMove(point);
    if (!cancel) advanceTrace(drag.lastQ);
    const d = drag;
    drag = null;
    pen = null;
    const { total, samples } = paths[stroke];
    const last = samples[samples.length - 1];
    const t = Math.max(10, baseTol()) * preset.tolScale;
    const endRadius = Math.min(t * preset.endGuardScale, Math.max(5, total * preset.endRatio));
    const nearEnd = Math.hypot(d.lastQ.x - last[0], d.lastQ.y - last[1]) <= endRadius;
    const covered = d.arc - d.startArc >= total * preset.needRatio;
    if (!cancel && covered && nearEnd) {
      finishStroke();
      return { accepted: true, rollbackFrom: 0 };
    }
    const rollbackFrom = progress[stroke];
    progress[stroke] = 0;
    const ts = now();
    if (!cancel && ts - invalidHintAt > 400) {
      invalidHintAt = ts;
      onHint?.('顺着虚线方向写到箭头附近即可');
    }
    return { accepted: false, rollbackFrom };
  }

  async function playDemo({ tween, wait, tk, strokeMs = 720, gapMs = 150, easeFn }, single) {
    if (activeDemo || stroke >= count || tk?.dead) return false;
    // Reset/replay can happen while a tween or its finalizer is still pending.
    const demo = {};
    activeDemo = demo;
    const current = () => activeDemo === demo && !tk?.dead;
    drag = null;
    pen = null;
    try {
      while (current() && stroke < count) {
        const i = stroke;
        const pts = localMedians[i];
        const pace = demoPacing(paths[i]);
        progress[i] = 0;
        await tween(strokeMs * pace.scale, t => {
          if (!current()) return;
          const index = pace.index(t);
          progress[i] = index / Math.max(1, pts.length - 1);
          pen = sampleAt(pts, index);
          onStrokeProgress?.(i, progress[i], pen);
        }, tk, easeFn);
        if (!current()) return false;
        if (single) {
          await wait?.(gapMs, tk);
          if (!current()) return false;
          usedDemoForStroke = true;
          if (mode === 'manual') mode = 'assisted';
          return true;
        }
        finishStroke({ usedDemo: true });
        if (current() && stroke < count) await wait(gapMs, tk);
      }
      return current();
    } finally {
      if (activeDemo === demo) {
        activeDemo = null;
        pen = null;
        if (stroke < count) progress[stroke] = 0;
      }
    }
  }

  return {
    pointerDown,
    pointerMove,
    pointerUp,
    finishStroke,
    runDemo: options => playDemo(options, false),
    runStrokeDemo: options => playDemo(options, true),
    setDifficulty,
    reset,
    get stroke() { return stroke; },
    get count() { return count; },
    get done() { return stroke >= count; },
    get demoing() { return !!activeDemo; },
    get mode() { return mode; },
    get pen() { return pen; },
    get progress() { return progress; },
    get difficulty() { return preset.name; },
    get stats() { return strokeStats.slice(); },
  };
}
