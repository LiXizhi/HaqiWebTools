// A9: Performance sampler & budget checks (<=150KB excluding Three.js, >=45fps target, <=1.5s first interactive).

export const PERF_BUDGET = {
  maxHtmlBytes: 150 * 1024,
  minFps: 45,
  maxFirstInteractiveMs: 1500,
  droppedFrameThresholdMs: 25,
};

export function createPerfSampler({ windowSize = 120, now = () => (globalThis.performance?.now?.() ?? Date.now()) } = {}) {
  const start = now();
  const samples = [];
  let last = null;
  let frames = 0;
  let droppedFrames = 0;
  let firstInteractiveMs = null;

  function recordFrame(ts = now()) {
    if (last !== null) {
      const dt = ts - last;
      // Pause and visibility transitions reset the clock. Count real foreground
      // stalls as dropped frames even when they last half a second or longer.
      if (dt > 0 && Number.isFinite(dt)) {
        frames++;
        if (dt > PERF_BUDGET.droppedFrameThresholdMs) droppedFrames++;
        if (samples.length >= windowSize) samples.shift();
        samples.push(dt);
      }
    }
    last = ts;
  }

  function resetClock() {
    last = null;
  }

  function markInteractive(ts = now()) {
    if (firstInteractiveMs === null) {
      firstInteractiveMs = Math.max(0, Math.round(ts - start));
    }
  }

  function snapshot() {
    if (!samples.length) {
      return { fps: 0, avgFrameMs: 0, p95FrameMs: 0, frames, droppedFrames, firstInteractiveMs };
    }
    const sorted = samples.slice().sort((a, b) => a - b);
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
    const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    return {
      fps: +(1000 / avg).toFixed(1),
      avgFrameMs: +avg.toFixed(2),
      p95FrameMs: +p95.toFixed(2),
      frames,
      droppedFrames,
      firstInteractiveMs,
    };
  }

  return { recordFrame, resetClock, markInteractive, snapshot };
}

export function evaluateBudget({ htmlBytes = 0, fps = null, firstInteractiveMs = null } = {}) {
  const warnings = [];
  if (htmlBytes > PERF_BUDGET.maxHtmlBytes) {
    warnings.push(`HTML size ${(htmlBytes / 1024).toFixed(1)}KB exceeds 150KB budget`);
  }
  if (typeof fps === 'number' && fps > 0 && fps < PERF_BUDGET.minFps) {
    warnings.push(`FPS ${fps} below ${PERF_BUDGET.minFps}fps budget`);
  }
  if (typeof firstInteractiveMs === 'number' && firstInteractiveMs > PERF_BUDGET.maxFirstInteractiveMs) {
    warnings.push(`First interactive ${firstInteractiveMs}ms exceeds ${PERF_BUDGET.maxFirstInteractiveMs}ms budget`);
  }
  return { ok: warnings.length === 0, warnings };
}
