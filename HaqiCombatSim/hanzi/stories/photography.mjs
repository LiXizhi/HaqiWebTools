// Shared camera and material calculations. Each story composes and paints
// its own scenery. All scene coordinates are relative to the subject.
function surface(width, height) {
  const canvas = typeof OffscreenCanvas === 'function'
    ? new OffscreenCanvas(width, height) : globalThis.document?.createElement?.('canvas');
  if (!canvas) return;
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext('2d');
  if (g?.canvas === canvas) return g;
}

export function ramp(g, x, y, u, v, ...stops) {
  const grad = g.createLinearGradient(x, y, u, v);
  stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
  return grad;
}

// Keep highlights warm and shadows cool, retain authored gradients,
// translucency, fine lines, distant details and self-luminous surfaces.
const shades = new Map();
function tones(color) {
  if (typeof color !== 'string' || !/^#[a-f\d]{6}$/i.test(color)) return;
  if (shades.has(color)) return shades.get(color);
  const value = parseInt(color.slice(1), 16);
  const channels = [value >> 16, value >> 8 & 255, value & 255];
  if (channels[0] > 240 && channels[1] > 208) return;
  const exposure = (f, tint) => 'rgb(' + channels.map((v, i) =>
    Math.round(Math.max(0, Math.min(255, v * f + tint[i])))).join(',') + ')';
  const colors = [exposure(1.12, [19, 12, 5]), color, exposure(.61, [1, 3, 9])];
  if (shades.size > 320) shades.clear();
  shades.set(color, colors);
  return colors;
}

export function solid(g, fill, x, y, w, h, round) {
  if (Math.min(w, h) < 14) return fill;
  const rgb = tones(fill);
  if (!rgb) return fill;
  if (round) {
    const r = Math.max(w, h) * .65;
    const grad = g.createRadialGradient(x - w * .17, y - h * .21, 0, x, y, r);
    grad.addColorStop(0, rgb[0]);
    grad.addColorStop(.45, rgb[1]);
    grad.addColorStop(.86, rgb[2]);
    grad.addColorStop(1, rgb[1]);
    return grad;
  }
  if (w > 940 || h > 820) return ramp(g, x, y, x + w * .14, y + h, ...rgb);
  if (w >= 2 * h) return ramp(g, x, y, x, y + h, rgb[0], fill, fill, rgb[2]);
  if (h >= w * 2) return ramp(g, x, y, x + w, y, fill, rgb[0], fill, rgb[2]);
  return ramp(g, x, y, x + w * .63, y + h, ...rgb);
}

// A small, deterministic, tileable fine-grain exposure map. Sample only once,
// without reading back pixels from a frame or altering the writing layer.
function filmStock(g, rand) {
  const layer = surface(384, 384);
  if (!layer) return;
  const frame = layer.createImageData(384, 384);
  const n = Array.from({length: 48 * 48}, () => rand() - .5);
  const cell = (x,y) => n[(x % 48) + 48 * (y % 48)];
  let j = 0;
  for (let y = 0; y < 384; ++y) for (let x = 0; x < 384; ++x) {
    const ix = x >> 3, iy = y >> 3, a = (x % 8) / 8, b = (y % 8) / 8;
    const m = ((1-a)*cell(ix,iy) + a*cell(ix+1,iy)) * (1-b)
      + ((1-a)*cell(ix,iy+1) + a*cell(ix+1,iy+1)) * b;
    const level = (rand() + rand() - 1) * 12 + m * 7;
    const h = level > 0;
    frame.data[j++] = h ? 250 : 7;
    frame.data[j++] = h ? 222 : 4;
    frame.data[j++] = h ? 181 : 19;
    frame.data[j++] = Math.abs(level) * (h ? .88 : 1.28);
  }
  layer.putImageData(frame, 0, 0);
  return g.createPattern(layer.canvas, 'repeat');
}

export function photography(RT, meta, brushes) {
  // One bounded layer, rebuilt after rotation or a change to authored scenery.
  let plate, plateKey, exposure, lensKey;
  const side = meta.rank % 3 === 0 ? 1 : -1;
  function still(g, camera, key, draw, options = {}) {
    const {portrait, sw, sh, dpr} = camera;
    const cacheKey = [key, portrait, sw, sh, dpr].join('/');
    const w = portrait ? 1320 : 2400;
    const h = portrait ? 2500 : 2000;
    const k = Math.min(.94, Math.max(.48, (portrait ? sh / 1800 : sw / 1730) * dpr));
    if (plateKey !== cacheKey) {
      plate = surface(Math.ceil(w * k), Math.ceil(h * k));
      plateKey = cacheKey;
      if (plate) {
        plate.setTransform(k, 0, 0, k, w * k / 2, h * k / 2);
        plate.lineJoin = plate.lineCap = 'round';
        draw({g: plate, ...brushes(plate)});
        if (options.defocus > 0 && 'filter' in plate) {
          const blurred = surface(plate.canvas.width, plate.canvas.height);
          blurred.filter = 'blur(' + (k * options.defocus) + 'px)';
          blurred.drawImage(plate.canvas, 0, 0);
          plate = blurred;
        }
      }
    }
    if (plate) {
      // A distant set travels less than the foreground in the same camera move.
      const parallax = options.distance || 0;
      const dx = parallax * (camera.cv.x - 1200);
      const dy = parallax * (camera.cv.y - (portrait ? 540 : 528));
      g.drawImage(plate.canvas, -w / 2 + dx, -h / 2 + dy, w, h);
    } else {
      g.save();
      draw({g, ...brushes(g)});
      g.restore();
    }
  }
  function expose(g, camera) {
    const {sw, sh} = camera;
    g.save();
    camera.resetTransform(g);
    // A stationary, soft overlay can be sampled once in CSS pixels. Paint the
    // subject and its linework independently, at full device resolution.
    const key = sw + '/' + sh;
    if (!exposure || lensKey !== key) {
      lensKey = key;
      const k = Math.min(1, Math.sqrt(2400000 / (sw * sh)));
      exposure = surface(Math.ceil(sw*k),Math.ceil(sh*k));
      const layer = exposure || g;
      if (exposure) layer.scale(layer.canvas.width/sw,layer.canvas.height/sh);
      const d = Math.hypot(sw, sh);
      const lens = layer.createRadialGradient(sw*(.5+.04*side), sh*.44, d*.095, sw*.5, sh*.52, d*.54);
      lens.addColorStop(0, '#0b081300');
      lens.addColorStop(.46, '#0a0a170d');
      lens.addColorStop(.81, '#09061947');
      lens.addColorStop(1, '#050415a3');
      layer.fillStyle = lens;
      layer.fillRect(0, 0, sw, sh);
      if (exposure) {
        const paper = filmStock(layer, RT.mulberry32(meta.rank * 31337));
        if (paper) {
          layer.fillStyle = paper;
          layer.fillRect(0, 0, sw, sh);
        }
      }
    }
    if (exposure) g.drawImage(exposure.canvas,0,0,sw,sh);
    g.restore();
  }
  return { still, expose };
}
