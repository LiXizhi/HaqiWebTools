// One square of red paper, folded into eight layers. Everything is kept in the wedge
// a >= b >= 0 of that sheet; each of the eight sectors is the same wedge seen through its folds,
// so a cut made once is honestly a cut made eight times.
const TAU = Math.PI * 2, N = 900, BLEED = 3;
export const SECTORS = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ swap: k & 1, sx: k & 2 ? -1 : 1, sy: k & 4 ? -1 : 1 }));
export const midOf = ({ swap, sx, sy }) => { const a = Math.cos(TAU / 16), b = Math.sin(TAU / 16); return swap ? [b * sx, a * sy] : [a * sx, b * sy]; };
export const HOME = 2.72, LIGHT = 2.02;

// Where a wedge point lands while the sheet is folded by f in 0..3, as linear images of a and b.
export function foldMap(s, f) {
  const at = (a, b) => {
    const turn = n => Math.PI * Math.max(0, Math.min(1, f - n));
    let x = a, y = b, z = 0;
    if (s.swap) { const d = (a + b) / Math.SQRT2, p = (a - b) / Math.SQRT2, t = turn(2); x = (d - p * Math.cos(t)) / Math.SQRT2; y = (d + p * Math.cos(t)) / Math.SQRT2; z += p * Math.sin(t); }
    if (s.sx < 0) { const t = turn(1); z += x * Math.sin(t); x = -x * Math.cos(t); }
    if (s.sy < 0) { const t = turn(0); z += y * Math.sin(t); y = -y * Math.cos(t); }
    return [x, y, z];
  };
  return [at(1, 0), at(0, 1)];
}

const polar = (r, deg) => { const t = deg * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; };
const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// Traditional motifs: petal edge, drop, crescent, lozenge and a ring of seeds.
export const PATTERN = [
  [...arc(30, t => polar(.70 + .27 * Math.sin(Math.PI * t) ** .72, 45 * t)), [1.08, 1.12], [1.12, -.06], [.70, -.06]],
  [...arc(20, t => polar(.56 + .32 * t, 22.5 + 6.4 * Math.sin(Math.PI * t ** .72) + .5)), ...arc(20, t => polar(.88 - .32 * t, 22.5 - 6.4 * Math.sin(Math.PI * (1 - t) ** .72) - .5))],
  [...arc(18, t => polar(.36 + .27 * t, 7.4 * Math.sin(Math.PI * t) ** .8)), [.63, -.04], [.36, -.04]],
  [polar(.42, 45.5), polar(.52, 36.5), polar(.64, 45.5), polar(.64, 49), polar(.42, 49)],
  [...arc(12, t => polar(.17 + .17 * t, 22.5 + 9 * Math.sin(Math.PI * t ** 1.5))), ...arc(12, t => polar(.34 - .17 * t, 22.5 - 9 * Math.sin(Math.PI * (1 - t) ** 1.5)))],
];

const canvasOf = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const wedgePath = (g, e = BLEED) => { g.beginPath(); g.moveTo(-e * 2, -e); g.lineTo(N, -e); g.lineTo(N, N + e); g.closePath(); };
const trace = (g, poly, k = N) => { g.beginPath(); poly.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * k, b * k)); g.closePath(); };

function redPaper(g, w, h, rand, back) {
  g.fillStyle = back ? '#dc8e80' : '#c4261b'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) { const x = rand() * w, y = rand() * h, r = 40 + rand() * 150, q = g.createRadialGradient(x, y, 0, x, y, r), c = rand() < .5 ? (back ? '#f0b3a4' : '#dd3b28') : (back ? '#c9705f' : '#a31712'); q.addColorStop(0, c + '30'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.lineCap = 'round';
  for (let i = 0; i < 900; i++) { const x = rand() * w, y = rand() * h, a = rand() * TAU, l = 5 + rand() * 24; g.globalAlpha = .05 + rand() * .17; g.strokeStyle = rand() < .55 ? '#ffc3a8' : '#6d0a08'; g.lineWidth = .5 + rand() * 1.1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + rand() * 6, y + Math.sin(a) * l * .5, x + Math.cos(a + .4) * l, y + Math.sin(a + .4) * l); g.stroke(); }
  g.globalAlpha = 1;
}

// Seen from above: whorls of drooping boughs, each carrying its own snow.
function pine(rand, size) {
  const c = canvasOf(size), g = c.getContext('2d'), m = size / 2; g.translate(m, m); g.lineCap = 'round';
  for (let ring = 0; ring < 5; ring++) {
    const n = 11 - ring, off = rand() * 6, reach = m * (.95 - ring * .185);
    for (let i = 0; i < n; i++) {
      const a = off + (i + rand() * .5) / n * TAU, l = reach * (.78 + rand() * .22); g.save(); g.rotate(a);
      g.strokeStyle = ['#23384a', '#2c4559', '#385468', '#46657a', '#587789'][ring]; g.lineWidth = size * .012;
      for (let k = 1; k <= 8; k++) { const x = l * k / 8, q = (1 - k / 9.5) * l * .36 + size * .012; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x - q * .3, 0); g.lineTo(x + q * .35, d * q); g.stroke(); } }
      g.fillStyle = '#f3f6fa'; for (let k = 2; k <= 6; k++) { g.globalAlpha = .72 + rand() * .28; g.beginPath(); g.ellipse(l * k / 7, (rand() - .5) * l * .08, l * (.12 - k * .008), l * (.115 - k * .012), rand() - .5, 0, 7); g.fill(); }
      g.restore();
    }
  }
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0, 0, size * .05, 0, 7); g.fill(); return c;
}

export function createPaperWorld(rand) {
  const front = canvasOf(N), back = canvasOf(N), shade = canvasOf(N), lit = canvasOf(N), probe = canvasOf(90), fibre = canvasOf(N), sheet = canvasOf(4), low = canvasOf(4), card = canvasOf(4);
  const F = front.getContext('2d'), B = back.getContext('2d'), S = shade.getContext('2d'), L = lit.getContext('2d'), Q = probe.getContext('2d', { willReadFrequently: true }), X = sheet.getContext('2d'), W = low.getContext('2d'), K = card.getContext('2d');
  redPaper(fibre.getContext('2d'), N, N, rand, false);
  const pines = [0, 1, 2].map(() => pine(rand, 180)), ground = canvasOf(900), G = ground.getContext('2d');
  G.fillStyle = '#eceef1'; G.fillRect(0, 0, 900, 900);
  for (let i = 0; i < 260; i++) { const x = rand() * 900, y = rand() * 900, r = 30 + rand() * 120, q = G.createRadialGradient(x, y, 0, x, y, r), c = rand() < .52 ? '#ffffff' : '#bcc7d8'; q.addColorStop(0, c + (c === '#ffffff' ? '70' : '34')); q.addColorStop(1, c + '00'); G.fillStyle = q; for (const dx of [-900, 0, 900]) for (const dy of [-900, 0, 900]) if (Math.abs(x + dx - 450) < 460 + r && Math.abs(y + dy - 450) < 460 + r) { G.save(); G.translate(dx, dy); G.fillRect(x - r, y - r, r * 2, r * 2); G.restore(); } }
  for (let i = 0; i < 1500; i++) { G.fillStyle = i % 3 ? '#ffffff' : '#a9b7cc'; G.globalAlpha = .2 + rand() * .5; G.fillRect(rand() * 900, rand() * 900, 1 + rand(), 1 + rand()); } G.globalAlpha = 1;
  const trees = []; while (trees.length < 46) { const a = rand() * TAU, r = 3.75 + rand() * 4.6, x = Math.cos(a) * r, y = Math.sin(a) * r; if (trees.every(t => Math.hypot(t.x - x, t.y - y) > .52)) trees.push({ x, y, s: .52 + rand() * .5, k: trees.length % 3, r: rand() * 6 }); }
  const world = { front, back, shade, lit, sheet, low, card, cardPen: K, fibre, ground, trees, pines, cuts: 0 };

  const relight = () => {
    S.globalCompositeOperation = 'source-over'; S.clearRect(0, 0, N, N); S.drawImage(front, 0, 0); S.globalCompositeOperation = 'source-in'; S.fillStyle = '#33456e'; S.fillRect(0, 0, N, N);
    L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, N, N); L.save(); wedgePath(L, 1); L.clip();
    const q = L.createRadialGradient(0, 0, N * .1, 0, 0, N * .995); q.addColorStop(0, '#ffe0a0'); q.addColorStop(.6, '#ffc878'); q.addColorStop(.86, '#eda055cc'); q.addColorStop(1, '#b8704a00'); L.fillStyle = q; L.fillRect(0, 0, N, N); L.restore();
    L.globalCompositeOperation = 'source-atop'; L.drawImage(front, 0, 0); const h = L.createRadialGradient(0, 0, 0, 0, 0, N); h.addColorStop(0, '#ff8a3a66'); h.addColorStop(1, '#8a0f1a55'); L.fillStyle = h; L.fillRect(0, 0, N, N); L.globalCompositeOperation = 'source-over';
  };
  world.reset = () => {
    for (const [g, isBack] of [[F, false], [B, true]]) {
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, N, N); g.save(); wedgePath(g); g.clip();
      if (isBack) redPaper(g, N, N, rand, true); else g.drawImage(fibre, 0, 0);
      // The creases stay in the paper after it is opened.
      for (const [x, y, x2, y2] of [[0, 0, N, 0], [0, 0, N, N]]) for (const [wd, c] of [[16, '#5a060612'], [7, '#5a060622'], [2.4, '#ffd0b83c']]) { g.strokeStyle = c; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
      g.restore();
    }
    world.cuts = 0; relight();
  };
  // Take a shape out of all eight layers. Returns the scrap, or null if the paper would fall apart.
  world.cut = (poly, sure) => {
    const n = 90; Q.globalCompositeOperation = 'source-over'; Q.clearRect(0, 0, n, n); Q.drawImage(front, 0, 0, n, n);
    const read = () => Q.getImageData(0, 0, n, n)?.data, was = read(); Q.globalCompositeOperation = 'destination-out'; trace(Q, poly, n); Q.fill(); const now = read();
    const lost = [];
    if (was && now) {
      const solid = i => now[i * 4 + 3] > 90, seen = new Int32Array(n * n), groups = []; let before = 0, after = 0;
      for (let i = 0; i < n * n; i++) { if (was[i * 4 + 3] > 90) before++; if (!solid(i)) continue; after++; if (seen[i]) continue;
        const id = groups.length + 1, stack = [i], cells = []; seen[i] = id; let low_ = 0, high = 0;
        while (stack.length) { const c = stack.pop(), x = c % n, y = c / n | 0; cells.push(c); if (y <= 1) low_++; if (x - y <= 1) high++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X_ = x + dx, Y_ = y + dy, j = Y_ * n + X_; if (X_ >= 0 && Y_ >= 0 && X_ < n && Y_ < n && !seen[j] && solid(j)) { seen[j] = id; stack.push(j); } } }
        groups.push({ cells, holds: low_ > 24 && high > 24 }); }
      if (!sure && before - after < 14) return 'small';
      const keep = groups.filter(o => o.holds).sort((a, b) => b.cells.length - a.cells.length)[0];
      if (!keep || keep.cells.length < 900) { if (!sure) return null; } else {
        const id = groups.indexOf(keep) + 1, near = i => { const x = i % n, y = i / n | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < n && seen[(y + dy) * n + x + dx] === id) return true; return false; };
        for (let i = 0; i < n * n; i++) if (was[i * 4 + 3] && !near(i)) lost.push(i);
      }
    }
    const scrap = canvasOf(N), g = scrap.getContext('2d'); g.save(); trace(g, poly); g.clip(); g.drawImage(back, 0, 0); g.restore();
    for (const c of [F, B]) { c.globalCompositeOperation = 'destination-out'; trace(c, poly); c.fill(); const k = N / n; for (const i of lost) c.fillRect((i % n) * k - 1, (i / n | 0) * k - 1, k + 2, k + 2); c.globalCompositeOperation = 'source-over'; }
    world.cuts++; relight(); return scrap;
  };
  world.fit = (sw, sh, dpr) => {
    const W0 = Math.round(sw * dpr), H0 = Math.round(sh * dpr); if (sheet.width !== W0 || sheet.height !== H0) { sheet.width = W0; sheet.height = H0; low.width = Math.max(2, Math.round(sw / 5)); low.height = Math.max(2, Math.round(sh / 5)); }
  };
  world.pens = { X, W }; world.N = N; world.reset(); return world;
}
