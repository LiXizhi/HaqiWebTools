import { smooth, TAU } from './lifecycle.js';
import { drawMmahGlyph } from './writing.js';
import { drawPenLight } from './morph.js';

// A separate transparent layer lets the brushwork leave with the title,
// without resetting or obscuring the story's first frame on Start.
export function createOpening(doc, intro, theme, paths, prepared, timing) {
  const canvas = doc.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  intro.prepend(canvas);
  const g = canvas.getContext('2d');
  const title = doc.querySelector('.introTop'), footer = doc.querySelector('.introBottom');
  const { accent = '#edbd74', accentHi = '#fff1bd', bg = '#0e1828' } = theme || {};
  const progress = paths.map(() => 0);
  const cloud = new Path2D('M-28 4H9c10 0 10-10 3-10-5 0-5 6-1 6H-5c-6 0-6-7-1-7h7c-2-12-18-10-17 1h-8c-8 0-8 10-1 10M-14 8h44M16 0h8');
  let size = 0, still = false;
  function resize(camera) {
    const { sw, sh, dpr } = camera;
    const top = (title?.getBoundingClientRect().bottom || 0) + 4;
    const bottom = (footer?.getBoundingClientRect().top || sh * 0.7) - 5;
    size = Math.max(1, Math.min(sw * 0.97, sh * 0.62, bottom - top, 640));
    canvas.style.cssText = 'position:absolute;width:' + size + 'px;height:' + size +
      'px;top:' + ((top + bottom - size) / 2) + 'px;left:' + ((sw - size) / 2) + 'px';
    const side = Math.round(size * dpr);
    if (canvas.width !== side || canvas.height !== side) canvas.width = canvas.height = side;
    still = false;
  }
  function draw(clock, reduced) {
    if (!size || still) return;
    still = reduced;
    const time = reduced ? 0 : clock / 1000;
    const phase = (clock + 80) % (timing.duration + 2240);
    const fade = reduced ? 1 : 1 - smooth((phase - timing.duration - 1560) / 680);
    if (reduced) progress.fill(1);
    else timing.sample(phase, progress);
    const k = canvas.width / 144;
    g.setTransform(k, 0, 0, k, 72 * k, 72 * k);
    g.clearRect(-72, -72, 144, 144);
    const shade = g.createRadialGradient(0, -5, 3, 0, 0, 70);
    shade.addColorStop(0, bg);
    shade.addColorStop(0.79, bg);
    shade.addColorStop(1, 'transparent');
    g.globalAlpha = 0.78;
    g.fillStyle = shade;
    g.fillRect(-71, -71, 142, 142);
    g.strokeStyle = accent;
    g.lineCap = 'round';
    for (const side of [-1, 1]) {
      g.save();
      if (side < 0) g.rotate(Math.PI);
      g.globalAlpha = 0.66;
      g.lineWidth = 0.38;
      g.beginPath();
      g.arc(0, 0, 60, 0.47, Math.PI + 0.14);
      g.stroke();
      g.globalAlpha = 0.34;
      g.lineWidth = 0.7;
      g.beginPath();
      g.arc(0, 0, 58, 0.72, Math.PI - 0.48);
      g.stroke();
      g.translate(56 + Math.sin(time * 0.54) * 1.5, 17);
      g.scale(0.48, side * 0.48);
      g.globalAlpha = 0.84;
      g.lineWidth = 0.92;
      g.stroke(cloud);
      g.restore();
    }
    g.fillStyle = accentHi;
    for (let i = 0; i < 24; i++) {
      const angle = 2.4 * i + time * 0.036;
      const r = 57 + 11 * Math.sin(23 * i + time * 0.48);
      g.globalAlpha = 0.43 + 0.4 * Math.cos(i * 17 + time * 1.7);
      g.beginPath();
      g.arc(r * Math.cos(angle), r * Math.sin(angle), i % 3 ? 0.26 : 0.56, 0, TAU);
      g.fill();
    }
    g.translate(-50, -50);
    // Leave the complete pale character in place between repetitions.
    g.globalAlpha = 0.34;
    g.fillStyle = accentHi;
    g.save();
    g.scale(100 / 1024, -100 / 1024);
    g.translate(0, -900);
    for (const path of paths) g.fill(path);
    g.restore();
    g.globalAlpha = fade;
    const gold = g.createLinearGradient(0, 930, 0, 0);
    gold.addColorStop(0, '#fffae8');
    gold.addColorStop(0.5, accentHi);
    gold.addColorStop(1, accent);
    drawMmahGlyph(g, paths, prepared.denseMmah, progress, { inkColor: gold });
    const pen = progress.findIndex(p => p > 0 && p < 1);
    if (pen >= 0) drawPenLight(g, prepared.local[pen], progress[pen]);
  }
  return { resize, draw, footer };
}
