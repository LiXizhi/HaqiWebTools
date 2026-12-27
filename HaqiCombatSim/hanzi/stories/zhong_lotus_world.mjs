// Gongbi on gold silk: fine ink outlines, mineral greens, and shell-white petals blushing at the tip.
const TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
export const INK = '#4a3826';
const line = (g, w = .018, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };

export function silk(rand) {
  const c = document.createElement('canvas'); c.width = c.height = 1000; const g = c.getContext('2d'); g.fillStyle = '#e8d6ab'; g.fillRect(0, 0, 1000, 1000);
  for (let i = 0; i < 90; i++) { const x = rand() * 1000, y = rand() * 1000, r = 60 + rand() * 230, q = g.createRadialGradient(x, y, 0, x, y, r), k = rand() < .55 ? '#f6e9c6' : '#c9a869'; q.addColorStop(0, k + '3c'); q.addColorStop(1, k + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 1000; i += 2) { g.globalAlpha = .035 + rand() * .05; g.fillStyle = i % 4 ? '#fff4d2' : '#8f6c35'; g.fillRect(i, 0, 1, 1000); g.fillRect(0, i, 1000, 1); }
  for (let i = 0; i < 260; i++) { g.globalAlpha = .1 + rand() * .3; g.fillStyle = '#d9a93f'; g.fillRect(rand() * 1000, rand() * 1000, 1 + rand() * 3, 1 + rand() * 3); }
  g.globalAlpha = 1; return c;
}

export function seed(g, x, y, s, { wear = 0, turn = 0, sprout = 0, alpha = 1 } = {}) {
  g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(turn); g.scale(s, s);
  g.fillStyle = '#6e4a2a2e'; g.beginPath(); g.ellipse(.03, .5, .72, .14, 0, 0, TAU); g.fill();
  if (sprout > .01) { g.lineCap = 'round'; for (const [c, w] of [['#3f6b46', .15], ['#8fb56c', .10]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(.55, -.05); g.quadraticCurveTo(.55 + sprout * .7, -.1, .5 + sprout * .55, -sprout * 1.0); g.quadraticCurveTo(.45 + sprout * .5, -sprout * 1.35, .7 + sprout * .5, -sprout * 1.3); g.stroke(); } }
  const q = g.createRadialGradient(-.25, -.22, .04, 0, 0, .78); q.addColorStop(0, '#8a6a4c'); q.addColorStop(.35, '#4b3426'); q.addColorStop(1, '#1f1511'); g.fillStyle = q; g.beginPath(); g.moveTo(-.72, 0); g.bezierCurveTo(-.66, -.42, -.2, -.5, .1, -.48); g.bezierCurveTo(.5, -.44, .68, -.18, .74, -.03); g.bezierCurveTo(.68, .26, .4, .46, .06, .47); g.bezierCurveTo(-.3, .48, -.66, .36, -.72, 0); g.fill(); line(g, .02, '#1a100c');
  g.save(); g.clip(); g.strokeStyle = '#a5855f55'; g.lineWidth = .012; for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(-.75, i * .1); g.quadraticCurveTo(0, i * .13 + .03, .76, i * .08); g.stroke(); }
  if (wear > 0) { const r = .50 * Math.sqrt(wear); g.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, k = r * (.86 + .14 * Math.sin(a * 5 + 1) * Math.cos(a * 3)); g.lineTo(.22 + Math.cos(a) * k, -.04 + Math.sin(a) * k * .78); } const f = g.createRadialGradient(.2, -.08, 0, .22, -.04, Math.max(.01, r)); f.addColorStop(0, '#fbf3da'); f.addColorStop(.75, '#e9d3a2'); f.addColorStop(1, '#a9804e'); g.fillStyle = f; g.fill(); if (wear > .45) { g.globalAlpha *= smooth((wear - .45) / .5); g.strokeStyle = '#5f9a5a'; g.lineCap = 'round'; g.lineWidth = .085; g.beginPath(); g.moveTo(.02, -.03); g.quadraticCurveTo(.2, -.13, .4, -.02); g.stroke(); g.strokeStyle = '#a9cf7c'; g.lineWidth = .035; g.stroke(); } }
  g.restore(); g.fillStyle = '#fff3d655'; g.beginPath(); g.ellipse(-.3, -.27, .2, .055, -.35, 0, TAU); g.fill(); g.fillStyle = '#1a100c'; g.beginPath(); g.ellipse(-.72, 0, .045, .06, 0, 0, TAU); g.fill(); g.restore();
}

export function stem(g, pts, grow, w = .1) {
  const n = Math.max(2, Math.ceil(pts.length * grow)), p = pts.slice(0, n); if (p.length < 2) return p[0] || pts[0]; g.save(); g.lineJoin = g.lineCap = 'round';
  const draw = () => { g.beginPath(); g.moveTo(...p[0]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); g.lineTo(...p[p.length - 1]); g.stroke(); };
  g.strokeStyle = '#3b5a3c'; g.lineWidth = w; draw(); g.strokeStyle = '#7da065'; g.lineWidth = w * .66; draw(); g.strokeStyle = '#b9cf8d'; g.lineWidth = w * .2; g.translate(-w * .16, 0); draw(); g.restore();
  g.fillStyle = '#3b5a3c'; for (let i = 3; i < p.length; i += 4) { g.beginPath(); g.arc(p[i][0] + (i % 8 < 4 ? 1 : -1) * w * .5, p[i][1], w * .12, 0, TAU); g.fill(); } return p[p.length - 1];
}

// A leaf seen a little from above; rolled tight at open = 0.
export function leaf(g, x, y, r, { open = 1, tilt = 0, hue = 0 } = {}) {
  g.save(); g.translate(x, y); g.rotate(tilt); const o = smooth(open), rx = r * lerp(.10, 1, o), ry = r * lerp(.42, .40, o), edge = a => { const k = 1 + .045 * Math.sin(a * 7 + hue * 3) + .03 * Math.sin(a * 13 + 1); return [Math.cos(a) * rx * k, Math.sin(a) * ry * k - (1 - o) * r * .34 + .05 * r * Math.cos(a * 3 + hue)]; };
  g.beginPath(); for (let i = 0; i <= 64; i++) g.lineTo(...edge(i / 64 * TAU)); g.closePath(); const q = g.createRadialGradient(0, -ry * .1, r * .04, 0, 0, r * 1.02); const pal = [['#a9c58b', '#5e936f', '#2f6656'], ['#b7ca86', '#74995f', '#3f6b4a']][hue % 2]; q.addColorStop(0, pal[0]); q.addColorStop(.42, pal[1]); q.addColorStop(1, pal[2]); g.fillStyle = q; g.fill(); line(g, .02, '#274c3e');
  g.save(); g.clip(); g.strokeStyle = '#d6e2ad88'; g.lineWidth = .014; for (let i = 0; i < 19; i++) { const a = i / 19 * TAU + .1, [ex, ey] = edge(a); g.beginPath(); g.moveTo(0, -(1 - o) * r * .3); g.quadraticCurveTo(ex * .5 + ey * .1, ey * .5, ex * .72, ey * .72); g.lineTo(...edge(a + .1)); g.moveTo(ex * .72, ey * .72); g.lineTo(...edge(a - .1)); g.stroke(); } const s = g.createLinearGradient(0, -ry, 0, ry); s.addColorStop(0, '#f2f0c23c'); s.addColorStop(.6, '#ffffff00'); s.addColorStop(1, '#12382e4a'); g.fillStyle = s; g.fillRect(-r * 1.2, -r, r * 2.4, r * 2); g.restore();
  g.fillStyle = '#d9e2ab'; g.beginPath(); g.ellipse(0, -(1 - o) * r * .3, r * .05, r * .03, 0, 0, TAU); g.fill(); g.restore();
}

function petal(g, len, wid, a, fold, back) {
  g.save(); g.rotate(a); g.scale(fold, 1); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-wid * .9, -len * .22, -wid * 1.05, -len * .72, 0, -len); g.bezierCurveTo(wid * 1.05, -len * .72, wid * .9, -len * .22, 0, 0);
  const q = g.createLinearGradient(0, 0, 0, -len); q.addColorStop(0, back ? '#f3e3b8' : '#fff6da'); q.addColorStop(.45, back ? '#f3cfc0' : '#fdeae0'); q.addColorStop(.82, '#e99aa0'); q.addColorStop(1, '#c9526a'); g.fillStyle = q; g.fill(); g.save(); g.clip(); g.strokeStyle = '#c4566a66'; g.lineWidth = .009; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(i * wid * .03, 0); g.bezierCurveTo(i * wid * .19, -len * .3, i * wid * .2, -len * .7, i * wid * .02, -len); g.stroke(); } if (back) { g.fillStyle = '#a4435a22'; g.fillRect(-wid * 2, -len, wid * 4, len); } g.restore(); line(g, .014, '#9c4a5c'); g.restore();
}
export function pod(g, x, y, s, { ripe = 0, left = 9 } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); const q = g.createLinearGradient(0, -.4, 0, .4); q.addColorStop(0, ripe > .5 ? '#a98f4e' : '#dcd277'); q.addColorStop(1, ripe > .5 ? '#6b5a35' : '#93a653'); g.fillStyle = q; g.beginPath(); g.moveTo(-.5, -.25); g.bezierCurveTo(-.45, .15, -.15, .3, -.05, .5); g.lineTo(.05, .5); g.bezierCurveTo(.15, .3, .45, .15, .5, -.25); g.closePath(); g.fill(); line(g, .022); g.fillStyle = ripe > .5 ? '#c4a862' : '#e9e08c'; g.beginPath(); g.ellipse(0, -.25, .5, .17, 0, 0, TAU); g.fill(); line(g, .022);
  [[0, -.25], [-.2, -.31], [.2, -.31], [-.33, -.24], [.33, -.24], [-.17, -.18], [.17, -.18], [0, -.36], [0, -.14]].forEach(([a, b], i) => { g.fillStyle = '#5d4a2c'; g.beginPath(); g.ellipse(a, b, .062, .032, 0, 0, TAU); g.fill(); if (i < left) { g.fillStyle = ripe > .5 ? '#33231a' : '#b9c46e'; g.beginPath(); g.ellipse(a, b - .02, .05, .034, 0, 0, TAU); g.fill(); } }); g.restore();
}
// open runs 0..1 from bud to full flower; drop takes the petals away.
export function flower(g, x, y, s, { open = 1, drop = 0, ripe = 0, left = 9 } = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); const o = smooth(open), ring = (n, spread, len, wid, back, k) => { const b = smooth(clamp(open * 1.6 - k)); for (const i of Array.from({ length: n }, (_, j) => j).sort((p, q) => Math.abs(q - (n - 1) / 2) - Math.abs(p - (n - 1) / 2))) { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0, gone = clamp(drop * 1.7 - ((i * 7 + k * 11) % 5) * .14); if (gone >= 1) continue; g.save(); g.globalAlpha *= 1 - gone * gone; g.translate(t * gone * 1.4, gone * gone * 2.6); g.rotate(t * gone * 1.5); petal(g, len * lerp(.96, 1, b), wid * lerp(.62, 1, b), t * spread * lerp(.10, 1, b), lerp(.8, 1, b), back); g.restore(); } };
  ring(7, 1.55, 1.12, .33, true, .5); ring(6, 1.12, 1.22, .36, true, .3); if (o > .3) { g.save(); g.globalAlpha *= smooth((o - .3) * 2); g.strokeStyle = '#d9a43a'; g.lineWidth = .02; for (let i = 0; i < 26 * (1 - drop); i++) { const a = (i / 25 - .5) * 2.1; g.beginPath(); g.moveTo(0, -.12); g.lineTo(Math.sin(a) * .5, -.2 - Math.cos(a) * .42); g.stroke(); g.fillStyle = '#f0c860'; g.beginPath(); g.arc(Math.sin(a) * .5, -.2 - Math.cos(a) * .42, .024, 0, TAU); g.fill(); } pod(g, 0, -.34 + drop * .1, .62 + drop * .5, { ripe, left }); g.restore(); }
  ring(5, 1.42, .98, .36, false, .15); ring(4, .82, .86, .38, false, 0); g.restore();
}

const EARTH = [['#6d5138', '#50392a'], ['#80603f', '#64482f'], ['#5b4a3c', '#43352c'], ['#947148', '#785836'], ['#a5814f', '#85643a'], ['#735741', '#5a4230'], ['#b18b58', '#8f6d42'], ['#8b6a49', '#6e5137'], ['#9c7a50', '#7d5f3c']];
export const LAYER = .62;
// Strata pile up over the seed, oldest at the bottom.
export function strata(g, count, x0, x1, bottom, rand) {
  g.save(); const wave = (x, k) => .10 * Math.sin(x * .55 + k * 1.9) + .05 * Math.sin(x * 1.4 + k * 4.1);
  const top = k => -k * LAYER, band = (yt, yb, k, cols) => { g.beginPath(); for (let x = x0; x <= x1; x += .3) g.lineTo(x, yt + wave(x, k)); g.lineTo(x1, yb); g.lineTo(x0, yb); g.closePath(); const q = g.createLinearGradient(0, yt, 0, Math.min(yb, yt + LAYER * 1.7)); q.addColorStop(0, cols[0]); q.addColorStop(1, cols[1]); g.fillStyle = q; g.fill(); line(g, .02, '#3a2819'); };
  const n = Math.floor(count), part = count - n; if (part > .001 && n < 9) band(top(n) - part * LAYER, bottom, n + 1, EARTH[n]); for (let k = n; k > 0; k--) band(top(k), bottom, k, EARTH[k - 1]); band(0, bottom, 0, ['#453a33', '#2b2320']);
  for (const s of rand) { if (s.y < -count * LAYER + .1) continue; g.globalAlpha = .5; g.fillStyle = s.c ? '#d2b27a' : '#2c2019'; g.beginPath(); g.ellipse(s.x, s.y + .1, s.r * 1.6, s.r, s.a, 0, TAU); g.fill(); } g.restore();
}
export function water(g, x0, x1, top, bed, t, alpha = 1) {
  g.save(); g.globalAlpha *= alpha; const q = g.createLinearGradient(0, top, 0, bed); q.addColorStop(0, '#a9c4ae66'); q.addColorStop(1, '#5c8a80a6'); g.fillStyle = q; g.fillRect(x0, top, x1 - x0, bed - top); g.strokeStyle = '#4e7a70'; g.lineWidth = .016; for (let k = 0; k < 4; k++) { g.globalAlpha = alpha * (.75 - k * .17); g.beginPath(); for (let x = x0; x <= x1; x += .2) g.lineTo(x, top + k * .17 + .035 * Math.sin(x * (2.3 - k * .3) + t * .8 + k * 2)); g.stroke(); } g.restore();
}
// What people were doing on top while the seed slept.
export function age(g, kind, t) {
  g.save(); g.lineCap = g.lineJoin = 'round';
  const reed = (x, h, b, c) => { g.strokeStyle = c; g.lineWidth = .035; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + b * .3, -h * .6, x + b, -h); g.stroke(); };
  if (kind === 1) for (let i = 0; i < 34; i++) { const x = -7 + i * .42 + .2 * Math.sin(i * 7), h = 1 + .7 * Math.abs(Math.sin(i * 3.1)), b = .22 * Math.sin(t * .8 + i * .5) + .16; reed(x, h, b, i % 3 ? '#7d8a4e' : '#a8965a'); if (i % 3 === 0) { g.fillStyle = '#c9ab74'; g.beginPath(); g.ellipse(x + b, -h, .06, .24, .3, 0, TAU); g.fill(); } }
  if (kind === 2) { for (let i = 0; i < 30; i++) { const x = -7 + i * .48; for (const d of [-.16, 0, .16]) reed(x, .62, d + .05 * Math.sin(t + i), '#6f9153'); g.fillStyle = '#d8b04e'; g.beginPath(); g.ellipse(x + .07, -.68, .05, .15, .4, 0, TAU); g.fill(); }
    g.save(); g.translate(1.9, 0); g.fillStyle = '#3f5f77'; g.beginPath(); g.moveTo(-.2, -.35); g.lineTo(-.13, -1.0); g.lineTo(.2, -1.05); g.lineTo(.24, -.35); g.closePath(); g.fill(); line(g); g.fillStyle = '#d9b06a'; g.beginPath(); g.moveTo(-.33, -1.22); g.lineTo(.06, -1.52); g.lineTo(.42, -1.2); g.closePath(); g.fill(); line(g); g.strokeStyle = '#6e4a2a'; g.lineWidth = .04; g.beginPath(); g.moveTo(.2, -.85); g.lineTo(.85, -.4 - .12 * Math.sin(t * 2)); g.stroke(); g.restore(); }
  if (kind === 3) for (const [x, s] of [[-4.4, 1], [-1.5, 1.25], [2.2, 1.1], [5, .95]]) { g.save(); g.translate(x, 0); g.scale(s, s); g.fillStyle = '#efe2c2'; g.fillRect(-.72, -.8, 1.44, .8); g.strokeStyle = INK; g.lineWidth = .02; g.strokeRect(-.72, -.8, 1.44, .8); g.fillStyle = '#4b5560'; g.beginPath(); g.moveTo(-1.02, -.74); g.quadraticCurveTo(-.6, -.9, -.45, -1.32); g.lineTo(.45, -1.32); g.quadraticCurveTo(.6, -.9, 1.02, -.74); g.closePath(); g.fill(); line(g); g.fillStyle = '#7b3b2a'; g.fillRect(-.16, -.55, .32, .55); g.fillStyle = '#e0ad55'; g.fillRect(.32, -.55, .22, .24); g.restore(); }
  if (kind === 4) { for (const x of [-5.2, -1.9, 1.5, 4.9]) { g.strokeStyle = '#4f4136'; g.lineWidth = .05; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -2.0); g.moveTo(x - .3, -1.8); g.lineTo(x + .3, -1.8); g.stroke(); } g.lineWidth = .014; for (const [a, b] of [[-8.5, -5.2], [-5.2, -1.9], [-1.9, 1.5], [1.5, 4.9], [4.9, 8.4]]) for (const d of [-.28, .28]) { g.beginPath(); g.moveTo(a + d, -1.82); g.quadraticCurveTo((a + b) / 2, -1.42, b + d, -1.82); g.stroke(); } for (const x of [-3.6, .1, 3.2, 6.3]) { g.strokeStyle = '#5a4632'; g.lineWidth = .08; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -.9); g.stroke(); for (const [a, b, r] of [[-.24, -1.05, .34], [.22, -1.08, .36], [0, -1.36, .36]]) { g.fillStyle = '#6d8f5a'; g.beginPath(); g.arc(x + a, b, r, 0, TAU); g.fill(); line(g, .014, '#41603f'); } } }
  g.restore();
}
