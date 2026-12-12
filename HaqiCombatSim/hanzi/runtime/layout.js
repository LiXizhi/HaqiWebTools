// A7: Dual-camera responsive layout (LAYOUT_WIDE / LAYOUT_TALL), safe areas, DPR cap <= 2.
import { clamp, lerp, ease } from './lifecycle.js';

export function readSafeArea(win = globalThis, doc = globalThis.document) {
  const fallback = { top: 0, right: 0, bottom: 0, left: 0 };
  if (!win || !doc || typeof win.getComputedStyle !== 'function' || !doc.documentElement) {
    return fallback;
  }
  try {
    const cs = win.getComputedStyle(doc.documentElement);
    const px = name => parseFloat(cs.getPropertyValue(name)) || 0;
    return {
      top: px('--sat') || px('padding-top') || 0,
      right: px('--sar') || 0,
      bottom: px('--sab') || 0,
      left: px('--sal') || 0,
    };
  } catch {
    return fallback;
  }
}

export function createCamera({
  wide = {},
  tall = {},
  viewsWide = { intro: { x: 1200, y: 500, z: 1 } },
  viewsTall = null,
  anchor = { x: 1200, y: 500 },
  portraitRatio = 0.92,
  dprCap = 2,
  wideWidthRange = [1500, 2060],
  wideBaseHeight = 940,
  tallWidth = 1120,
  tallBaseHeight = 1560,
  tallOffsetY = 30,
  onResize,
} = {}) {
  let sw = 1280, sh = 800, dpr = 1, portrait = false;
  const firstView = viewsWide.intro || Object.values(viewsWide)[0] || { x: anchor.x, y: anchor.y, z: 1 };
  const cam = { x: firstView.x, y: firstView.y, z: firstView.z ?? 1, orbitX: 0 };
  const cv = { x: cam.x, y: cam.y, k: 1 };
  let move = 0, destination = 'intro';

  function currentLayout() {
    return portrait ? (Object.keys(tall).length ? tall : wide) : wide;
  }

  function view(name) {
    const map = portrait && viewsTall ? viewsTall : viewsWide;
    return map[name] || viewsWide[name] || firstView;
  }

  function resize(canvas, width, height, deviceRatio = 1, doc = globalThis.document) {
    const wasTall = portrait;
    dpr = Math.min(Math.max(1, deviceRatio || 1), dprCap);
    sw = Math.max(1, width || 1);
    sh = Math.max(1, height || 1);
    portrait = sw < sh * portraitRatio;
    if (portrait !== wasTall && destination) {
      move++;
      Object.assign(cam, view(destination));
    }
    if (doc?.body?.classList) {
      doc.body.classList.toggle('portrait', portrait);
    }
    if (canvas) {
      canvas.width = Math.max(1, Math.round(sw * dpr));
      canvas.height = Math.max(1, Math.round(sh * dpr));
    }
    updateView();
    onResize?.({ sw, sh, dpr, portrait, layout: currentLayout() });
    return { sw, sh, dpr, portrait, layout: currentLayout() };
  }

  function updateView(shake = 0, clock = 0) {
    const ar = sw / sh;
    const vw = portrait
      ? tallWidth
      : lerp(wideWidthRange[0], wideWidthRange[1], clamp((ar - 0.9) / 0.8));
    cv.k = Math.max(sw / vw, sh / (portrait ? tallBaseHeight : wideBaseHeight)) * cam.z;
    cv.x = cam.x + cam.orbitX * 40 + (shake ? Math.sin(clock * 0.085) * shake : 0);
    cv.y = cam.y + (portrait ? tallOffsetY : 0) + (shake ? Math.cos(clock * 0.11) * shake * 0.6 : 0);
  }

  function camCenter(px = 1) {
    return {
      x: (cv.x - cam.orbitX * 62 * (px - 0.6)) * px + anchor.x * (1 - px),
      y: cv.y * (0.4 + 0.6 * px) + anchor.y * 0.6 * (1 - px),
    };
  }

  function setCam(ctx, px = 1) {
    const k = cv.k;
    const c = camCenter(px);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (sw / 2 - c.x * k), dpr * (sh / 2 - c.y * k));
  }

  function resetTransform(ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function toWorld(sx, sy, px = 1) {
    const c = camCenter(px);
    return { x: (sx - sw / 2) / cv.k + c.x, y: (sy - sh / 2) / cv.k + c.y };
  }

  function toScreen(wx, wy, px = 1) {
    const c = camCenter(px);
    return { x: (wx - c.x) * cv.k + sw / 2, y: (wy - c.y) * cv.k + sh / 2 };
  }

  // Ground shapes close below the viewport even when the tall view zooms out.
  function bottomEdge(minY, px = 1) {
    return Math.max(minY, camCenter(px).y + (sh / 2 + 1) / cv.k);
  }

  function fillGround(ctx, horizon) {
    const c = camCenter();
    const halfWidth = (sw / 2 + 1) / cv.k;
    const height = c.y + (sh / 2 + 1) / cv.k - horizon;
    if (height > 0) ctx.fillRect(c.x - halfWidth, horizon, 2 * halfWidth, height);
  }

  async function camTo(target, ms, tk, tweenFn, ez = ease.inOut, held) {
    const serial = ++move;
    destination = typeof target === 'string' ? target : null;
    const dst = typeof target === 'string' ? view(target) : target;
    const from = { x: cam.x, y: cam.y, z: cam.z };
    let stopped = false;
    await tweenFn(ms, t => {
      // Finish the shot at its current position on contact. The next move
      // starts there, so a held finger never slips away from the object.
      if (serial !== move || stopped) return;
      if (held?.()) {
        stopped = true;
        return;
      }
      cam.x = lerp(from.x, dst.x, t);
      cam.y = lerp(from.y, dst.y, t);
      cam.z = lerp(from.z, dst.z ?? 1, t);
    }, tk, ez);
  }

  return {
    cam,
    cv,
    resize,
    updateView,
    camCenter,
    setCam,
    resetTransform,
    toWorld,
    toScreen,
    bottomEdge,
    fillGround,
    camTo,
    view,
    reset() { move++; destination = 'intro'; Object.assign(cam, view('intro'), { orbitX: 0 }); },
    get layout() { return currentLayout(); },
    get sw() { return sw; },
    get sh() { return sh; },
    get dpr() { return dpr; },
    get portrait() { return portrait; },
  };
}
