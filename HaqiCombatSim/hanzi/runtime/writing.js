// A5 & A6 & A10: Forgiving trend-projection writing stage, 3 difficulty tiers, 4 writing boards, cinnabar seal.
import { TAU, clamp, lerp } from './lifecycle.js';

export const DIFFICULTY_PRESETS = {
  easy: {
    name: 'easy',
    tolScale: 1.35,
    startScale: 2.1,
    moveScale: 1.6,
    projScale: 3.0,
    needRatio: 0.45,
    backwardDot: -0.35,
    endGuardScale: 1.0,
  },
  normal: {
    name: 'normal',
    tolScale: 1.0,
    startScale: 1.75,
    moveScale: 1.35,
    projScale: 2.6,
    needRatio: 0.56,
    backwardDot: -0.25,
    endGuardScale: 1.2,
  },
  strict: {
    name: 'strict',
    tolScale: 0.72,
    startScale: 1.35,
    moveScale: 1.05,
    projScale: 1.85,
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
    for (const [x0, w, f] of [[-22, 42, 0.48], [24, 52, 1], [80, 42, 0.48]]) {
      ctx.globalAlpha = alpha * f;
      const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
      g.addColorStop(0, '#bfa066');
      g.addColorStop(0.5, '#e6d3a4');
      g.addColorStop(1, '#b5945c');
      ctx.fillStyle = g;
      ctx.fillRect(x0, -8, w, 116);
      ctx.strokeStyle = 'rgba(90,66,36,0.35)';
      ctx.lineWidth = 0.4;
      for (let k = 1; k < 5; k++) {
        ctx.beginPath(); ctx.moveTo(x0 + (w * k) / 5, -8); ctx.lineTo(x0 + (w * k) / 5, 108); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(70,48,24,0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x0 - 2, 16); ctx.lineTo(x0 + w + 2, 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x0 - 2, 84); ctx.lineTo(x0 + w + 2, 84); ctx.stroke();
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
    ctx.fillStyle = '#faf4e6';
    ctx.fillRect(-8, -8, 116, 116);
    ctx.strokeStyle = '#8a4a1c';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-8, -8, 116, 116);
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
  ctx.restore();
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
    ctx.globalAlpha = ghostAlpha;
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
    ctx.lineWidth = 175;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = inkColor;
    const pts = denseMedians[i];
    const count = (pts.length - 1) * q;
    const k = Math.floor(count);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let j = 1; j <= k && j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]);
    if (k < pts.length - 1) {
      const a = pts[k], b = pts[k + 1], f = count - k;
      ctx.lineTo(lerp(a[0], b[0], f), lerp(a[1], b[1], f));
    }
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawTraceGuide(ctx, localPoints, {
  pen = null,
  clock = 0,
  alpha = 1,
  reduceMotion = false,
  accent = 'rgba(194,64,44,0.88)',
} = {}) {
  if (!localPoints || localPoints.length < 2 || alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 0.72;
  ctx.setLineDash([1.6, 1.7]);
  ctx.beginPath();
  ctx.moveTo(localPoints[0][0], localPoints[0][1]);
  for (const p of localPoints) ctx.lineTo(p[0], p[1]);
  ctx.stroke();
  ctx.setLineDash([]);

  // End arrow
  const a = localPoints[Math.max(0, localPoints.length - 3)];
  const b = localPoints[localPoints.length - 1];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(b[0] + Math.cos(ang) * 2.5, b[1] + Math.sin(ang) * 2.5);
  ctx.lineTo(b[0] + Math.cos(ang + 2.5) * 2.3, b[1] + Math.sin(ang + 2.5) * 2.3);
  ctx.lineTo(b[0] + Math.cos(ang - 2.5) * 2.3, b[1] + Math.sin(ang - 2.5) * 2.3);
  ctx.closePath();
  ctx.fill();

  // Pulsing start dot
  const [sx, sy] = localPoints[0];
  const pulse = reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.006);
  ctx.strokeStyle = `rgba(194,64,44,${(0.32 + pulse * 0.4).toFixed(3)})`;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(sx, sy, 3.2 + pulse * 2.1, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = '#c2402c';
  ctx.beginPath();
  ctx.arc(sx, sy, 2.2, 0, TAU);
  ctx.fill();

  // Active pen point
  if (pen) {
    ctx.fillStyle = '#ffab52';
    ctx.beginPath();
    ctx.arc(pen[0], pen[1], 2.7, 0, TAU);
    ctx.fill();
  }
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
  let demoing = false;
  let attempts = 0;
  let usedDemoForStroke = false;
  let strokeStartedAt = now();
  let invalidHintAt = -1e9;
  const count = localMedians.length;
  const progress = new Array(count).fill(0);
  const strokeStats = [];

  function setDifficulty(next) {
    preset = resolveDifficulty(next);
  }

  function reset() {
    stroke = 0;
    drag = null;
    pen = null;
    demoing = false;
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
    const stat = {
      stroke: idx,
      strokeCount: count,
      strokeName: strokeNames[idx] || '',
      attempts: Math.max(1, attempts),
      usedDemo: !!(usedDemo || usedDemoForStroke),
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
    if (demoing || stroke >= count) return false;
    const samples = localMedians[stroke];
    const t = Math.max(10, baseTol()) * preset.tolScale;
    const lastPt = samples[samples.length - 1];
    const dEnd = Math.hypot(localPt.x - lastPt[0], localPt.y - lastPt[1]);
    let startIdx = -1, bestD = Infinity;
    const startLimit = Math.max(1, Math.floor(samples.length * 0.35));
    for (let j = 0; j < startLimit; j++) {
      const d = Math.hypot(localPt.x - samples[j][0], localPt.y - samples[j][1]);
      if (d < bestD) { bestD = d; startIdx = j; }
    }
    attempts++;
    if (bestD > t * preset.startScale || (bestD > dEnd * 1.15 && dEnd < t * preset.endGuardScale)) {
      const ts = now();
      if (ts - invalidHintAt > 500) {
        invalidHintAt = ts;
        onHint?.('从这一笔的红点开始哦');
      }
      return false;
    }
    drag = { idx: startIdx, fIdx: startIdx, lastQ: { x: localPt.x, y: localPt.y } };
    progress[stroke] = drag.idx / Math.max(1, samples.length - 1);
    pen = samples[drag.idx];
    onStrokeProgress?.(stroke, progress[stroke], pen);
    return true;
  }

  function pointerMove(localPt) {
    if (!drag || stroke >= count) return false;
    const samples = localMedians[stroke];
    const t = Math.max(10, baseTol()) * preset.tolScale;
    const prev = drag.lastQ || localPt;
    const distMove = Math.hypot(localPt.x - prev.x, localPt.y - prev.y);
    const steps = Math.max(1, Math.min(8, Math.ceil(distMove / 4)));
    const lastIdx = samples.length - 1;

    for (let s = 1; s <= steps; s++) {
      const u = s / steps;
      const sx = lerp(prev.x, localPt.x, u);
      const sy = lerp(prev.y, localPt.y, u);
      const win = Math.max(18, Math.ceil(lastIdx * 0.55));
      let best = drag.idx, bd = Infinity;
      for (let j = Math.max(0, drag.idx - 2); j <= Math.min(lastIdx, drag.idx + win); j++) {
        const d = Math.hypot(sx - samples[j][0], sy - samples[j][1]);
        if (d < bd) { bd = d; best = j; }
      }
      if (bd <= t * preset.moveScale && best >= drag.idx) {
        const a = samples[drag.idx], b = samples[best];
        const mvx = localPt.x - prev.x, mvy = localPt.y - prev.y;
        const svx = b[0] - a[0], svy = b[1] - a[1];
        if (
          best === drag.idx ||
          distMove < 0.5 ||
          (mvx * svx + mvy * svy) >= preset.backwardDot * distMove * Math.hypot(svx, svy)
        ) {
          drag.idx = best;
          drag.fIdx = Math.max(drag.fIdx || 0, best);
        }
      }
    }

    if (distMove > 0.4 && drag.idx < lastIdx) {
      const curIdx = Math.min(lastIdx - 1, drag.idx);
      const lookIdx = Math.min(lastIdx, curIdx + Math.max(6, Math.ceil(lastIdx * 0.18)));
      const tx = samples[lookIdx][0] - samples[curIdx][0];
      const ty = samples[lookIdx][1] - samples[curIdx][1];
      const tLen = Math.hypot(tx, ty) || 1;
      const forwardProj = ((localPt.x - prev.x) * tx + (localPt.y - prev.y) * ty) / tLen;
      const curD = Math.hypot(localPt.x - samples[curIdx][0], localPt.y - samples[curIdx][1]);
      if (forwardProj > 0.15 && curD <= t * preset.projScale) {
        let totalLen = 0;
        for (let j = 1; j <= lastIdx; j++) {
          totalLen += Math.hypot(samples[j][0] - samples[j - 1][0], samples[j][1] - samples[j - 1][1]);
        }
        const avgSeg = Math.max(0.6, totalLen / Math.max(1, lastIdx));
        drag.fIdx = Math.min(lastIdx, Math.max(drag.fIdx || drag.idx, drag.idx) + (forwardProj / avgSeg) * 1.25);
        drag.idx = Math.max(drag.idx, Math.floor(drag.fIdx));
      }
    }

    drag.lastQ = { x: localPt.x, y: localPt.y };
    progress[stroke] = drag.idx / Math.max(1, lastIdx);
    pen = samples[drag.idx];
    onStrokeProgress?.(stroke, progress[stroke], pen);
    return true;
  }

  function pointerUp({ cancel = false } = {}) {
    if (!drag) return { accepted: false, rollbackFrom: 0 };
    const d = drag;
    drag = null;
    pen = null;
    const samples = localMedians[stroke];
    const lastIdx = samples.length - 1;
    const needIdx = Math.min(Math.max(1, lastIdx - 2), Math.max(3, Math.ceil(lastIdx * preset.needRatio)));
    if (!cancel && d.idx >= needIdx) {
      finishStroke({ usedDemo: false });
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

  async function runDemo({ tween, wait, tk, strokeMs = 720, gapMs = 150, easeFn }) {
    if (demoing || stroke >= count) return;
    demoing = true;
    usedDemoForStroke = true;
    drag = null;
    try {
      while (stroke < count) {
        const i = stroke;
        const pts = localMedians[i];
        progress[i] = 0;
        await tween(strokeMs, t => {
          progress[i] = t;
          pen = pts[Math.round(t * (pts.length - 1))];
          onStrokeProgress?.(i, t, pen);
        }, tk, easeFn);
        pen = null;
        finishStroke({ usedDemo: true });
        if (stroke < count) await wait(gapMs, tk);
      }
    } finally {
      demoing = false;
      pen = null;
    }
  }

  return {
    pointerDown,
    pointerMove,
    pointerUp,
    finishStroke,
    runDemo,
    setDifficulty,
    reset,
    get stroke() { return stroke; },
    get count() { return count; },
    get done() { return stroke >= count; },
    get demoing() { return demoing; },
    get pen() { return pen; },
    get progress() { return progress; },
    get difficulty() { return preset.name; },
    get stats() { return strokeStats.slice(); },
  };
}
