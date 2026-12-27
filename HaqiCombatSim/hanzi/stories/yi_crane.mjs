// The crane as lists of stitches, in units of about one hand; head to the right, wings raised.
const lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const bez = (p, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');
// A feather: long floss laid slantwise from the quill to either edge.
function feather(out, x, y, a, len, wid, c0, c1, rand, part) {
  const n = Math.round(len * 34), bend = .12 * len; for (let i = 0; i < n; i++) { const t = i / n, w = wid * Math.sin(Math.PI * Math.min(1, .12 + t * .9)) ** .7, q = [t * len, Math.sin(t * 2.4) * bend]; for (const s of [-1, 1]) { const e = [q[0] + w * .95, q[1] + s * w], r = (px, py) => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)]; out.push({ a: r(...q), b: r(...e), w: .026, c: mix(c0, c1, Math.min(1, t * .85 + rand() * .22)), part }); } }
}
export function crane(rand) {
  const out = [], wing = (rx, ry, flip, part) => {
    for (let i = 0; i < 11; i++) { const t = i / 10, a = lerp(-2.95, -1.55, t) * 1 + (flip ? 1.05 : 0); feather(out, rx + (flip ? .5 : -.5) * t * .3, ry - t * .1, a, lerp(2.2, 2.75, Math.sin(t * Math.PI)), .15, '#5c6a78', '#1d2733', rand, part); }
    for (let i = 0; i < 12; i++) { const t = i / 11, a = lerp(-2.9, -1.5, t) + (flip ? 1.05 : 0); feather(out, rx, ry, a, 1.75, .14, '#f7f6ef', '#dfe5e6', rand, part); } for (let i = 0; i < 9; i++) feather(out, rx, ry + .05, lerp(-2.8, -1.45, i / 8) + (flip ? 1.05 : 0), 1.0, .13, '#fffdf4', '#eef0ea', rand, part);
  };
  wing(.25, -.1, true, 'far');
  for (const [dx, a] of [[0, 2.72], [.1, 2.86]]) for (let i = 0; i < 70; i++) { const t = i / 70, L = 2.7; const x = -.9 + dx + Math.cos(a) * L * t, y = .35 + Math.sin(a) * L * t; out.push({ a: [x, y - .025], b: [x + .06, y + .03], w: .03, c: '#38434c', part: 'leg' }); }
  for (let i = 0; i < 8; i++) feather(out, -.85, .12 + i * .035, 3.0 + (i - 4) * .09, 1.0, .11, '#3b4753', '#18212b', rand, 'tail');
  for (let i = 0; i < 900; i++) { const a = rand() * TAU, r = Math.sqrt(rand()), x = .0 + Math.cos(a) * r * 1.05, y = .22 + Math.sin(a) * r * .5 - x * .10, l = .2 + rand() * .12, d = Math.PI - .12 + (y - .2) * .5; out.push({ a: [x, y], b: [x + Math.cos(d) * l, y + Math.sin(d) * l], w: .028, c: mix('#ffffff', '#c9d3d6', Math.max(0, (y - .05) * 1.3) + rand() * .15), part: 'body' }); }
  const neck = [[.85, .12], [1.75, .1], [1.75, -1.0], [2.75, -1.02]]; for (let i = 0; i < 520; i++) { const t = rand(), p = bez(neck, t), q = bez(neck, Math.min(1, t + .05)), d = Math.atan2(q[1] - p[1], q[0] - p[0]), w = lerp(.27, .11, t) * (rand() * 2 - 1); const x = p[0] - Math.sin(d) * w, y = p[1] + Math.cos(d) * w; out.push({ a: [x, y], b: [x - Math.cos(d) * .15, y - Math.sin(d) * .15], w: .026, c: t > .28 && t < .93 && w > -.03 ? mix('#2b3742', '#49576a', rand()) : mix('#ffffff', '#dfe5e4', rand()), part: 'neck' }); }
  for (let i = 0; i < 90; i++) { const a = rand() * TAU, r = Math.sqrt(rand()) * .17, x = 2.86 + Math.cos(a) * r * 1.25, y = -1.05 + Math.sin(a) * r; out.push({ a: [x, y], b: [x - .08, y - .01], w: .024, c: y < -1.12 ? '#c22f2a' : mix('#ffffff', '#d9dedb', rand()), part: 'head' }); }
  for (let i = 0; i < 26; i++) { const t = i / 26; out.push({ a: [3.03 + t * .62, -1.06 + t * .05 - (1 - t) * .045], b: [3.05 + t * .62, -1.03 + t * .05 + (1 - t) * .045], w: .024, c: mix('#77806a', '#4d5548', t), part: 'head' }); } out.push({ a: [2.92, -1.09], b: [2.95, -1.09], w: .05, c: '#12181d', part: 'head' });
  wing(-.15, .0, false, 'near'); return out;
}
// Satin stitch over any shape: scan it at an angle and lay one thread across each run.
export function satin(paint, { x, y, s }, angle, tone, rand, order = 'y') {
  const N = 330, k = N / 110, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.scale(k, k); g.translate(5, 5); paint(g); const px = g.getImageData(0, 0, N, N)?.data; if (!px) return [];
  const out = [], dx = Math.cos(angle), dy = Math.sin(angle), on = (a, b) => { const i = Math.round((a + 5) * k), j = Math.round((b + 5) * k); return i >= 0 && j >= 0 && i < N && j < N && px[(j * N + i) * 4 + 3] > 120; };
  const lay = (a, b) => { const p = [50 + dx * a[0] - dy * a[1], 50 + dy * a[0] + dx * a[1]], q = [50 + dx * b[0] - dy * b[1], 50 + dy * b[0] + dx * b[1]], pair = typeof tone === 'function' ? tone((p[0] + q[0]) / 2, (p[1] + q[1]) / 2) : tone; out.push({ a: [x + (p[0] - 50) * s / 100, y + (p[1] - 50) * s / 100], b: [x + (q[0] - 50) * s / 100, y + (q[1] - 50) * s / 100], w: s * .0105, c: mix(pair[0], pair[1], Math.max(0, Math.min(1, p[1] / 100 + rand() * .3 - .15))) }); };
  for (let r = -76; r < 76; r += .72) { let from = null; for (let l = -76; l <= 76; l += .3) { const inside = on(50 + dx * l - dy * r, 50 + dy * l + dx * r); if (inside && from === null) from = l; const long = from !== null && l - from > 8 + rand() * 6; if (from !== null && (!inside || long)) { if (l - from > .5) lay([from, r], [l, r]); from = long && inside ? l - .6 : null; } } }
  const i = order === 'x' ? 0 : 1; return out.sort((p, q) => p.a[i] - q.a[i]);
}
export function plum(x, y, s, rand) {
  const out = [], turn = rand() * TAU; for (let i = 0; i < 5; i++) { const a = turn + i / 5 * TAU, cx = x + Math.cos(a) * s * .5, cy = y + Math.sin(a) * s * .5; for (let k = 0; k < 17; k++) { const t = k / 16 * 2 - 1, h = Math.sqrt(1 - t * t * .96) * s * .37, X = cx - Math.sin(a) * t * s * .36, Y = cy + Math.cos(a) * t * s * .36; out.push({ a: [X - Math.cos(a) * h, Y - Math.sin(a) * h], b: [X + Math.cos(a) * h, Y + Math.sin(a) * h], w: s * .062, c: mix('#d8564a', '#a32a2b', Math.abs(t) * .7 + rand() * .3) }); } }
  for (let i = 0; i < 11; i++) { const a = turn + i / 11 * TAU, r = s * (.3 + .08 * (i % 2)); out.push({ a: [x, y], b: [x + Math.cos(a) * r, y + Math.sin(a) * r], w: s * .035, c: '#ecc262' }); } return out;
}
// A root, a stem and paired leaves.
export function sprig(rand) {
  const out = [], line = p => t => bez(p, t), stem = line([[-.2, 1.1], [-.4, .1], [.3, -1.0], [.1, -2.4]]);
  for (const p of [[[-.2, .95], [-.5, 1.2], [-.35, 1.6], [-.75, 1.75]], [[-.2, .95], [0, 1.3], [.2, 1.5], [.55, 1.6]], [[-.2, .9], [-.2, 1.2], [-.1, 1.5], [-.1, 1.8]]]) for (let i = 0; i < 90; i++) { const t = i / 90, q = bez(p, t), r = .17 * (1 - t) + .02; out.push({ a: [q[0] - r, q[1] - .04], b: [q[0] + r, q[1] + .04], w: .03, c: mix('#d9b98a', '#94683d', t * .6 + rand() * .4) }); }
  for (let i = 0; i < 130; i++) { const t = i / 130, q = stem(t); out.push({ a: [q[0] - .05, q[1] + .03], b: [q[0] + .05, q[1] - .03], w: .03, c: '#55734f' }); }
  for (let i = 0; i < 6; i++) { const t = .22 + i * .145, q = stem(t), len = 1.75 - i * .16; for (const k of [-1, 1]) feather(out, q[0], q[1], k > 0 ? -.35 - i * .06 : -Math.PI + .35 + i * .06, len, .21, '#7fa37a', '#2f5d56', rand, 'leaf'); }
  const top = stem(1); for (let i = 0; i < 130; i++) { const a = rand() * TAU, r = Math.sqrt(rand()) * .36, X = top[0] + Math.cos(a) * r, Y = top[1] - .15 + Math.sin(a) * r * .8; out.push({ a: [X - .035, Y], b: [X + .035, Y - .03], w: .06, c: mix('#d8564a', '#9c2426', rand()) }); } return out;
}
