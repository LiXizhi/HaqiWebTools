// A real piece of ground. Heights live in a grid; hands raise it, rain is routed over it cell by cell,
// so every river finds its own way down whatever relief it is given.
const N = 200, SPAN = 13, CELL = SPAN / (N - 1), MESH = 300;
const NOISE = `
float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }`;
const FIELD = `
uniform sampler2D uLand, uInk; uniform float uRelief, uForm, uFlow, uGlyph;
vec4 land(vec2 p){ return texture(uLand, p/${SPAN.toFixed(1)}+.5); }
float river(vec4 l){ return smoothstep(.34,.62,l.g)*smoothstep(0.,.05,uFlow*1.06-l.b); }
float form(vec2 p){ vec2 q = p/uGlyph+.5; if (q.x<0.||q.y<0.||q.x>1.||q.y>1.) return 0.; return textureLod(uInk,q,1.5).r*.55+textureLod(uInk,q,3.6).r*.45; }
float height(vec2 p){ vec4 l = land(p); return l.r*uRelief - river(l)*.055*uRelief + form(p)*uForm*uGlyph*.052; }`;
const VERT = `#version 300 es
precision highp float;
in vec2 a; out vec2 w; out float d; uniform vec4 uCam; uniform vec3 uAt; uniform vec4 uLens;
${FIELD}
void main(){ w = a; vec3 q = vec3(a.x,height(a),a.y)-uAt; float cy=cos(uCam.y), sy=sin(uCam.y), cp=cos(uCam.x), sp=sin(uCam.x);
  q = vec3(q.x*cy-q.z*sy, q.y, q.x*sy+q.z*cy); float up = q.y*cp-q.z*sp, away = uCam.z-(q.y*sp+q.z*cp); d = away;
  gl_Position = vec4(q.x*uLens.x, up*uLens.y+uLens.z*away, (away*1.004-.1), away); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 w; in float d; out vec4 o; uniform sampler2D uRoad; uniform float uTime, uGreen, uDusk, uFive, uMap, uSun, uTilt; uniform vec4 uTouch;
${NOISE}${FIELD}
float micro(vec2 p){ return (fbm(p*5.)-.5)*.045+(n2(p*34.)-.5)*.007; }
void main(){
  vec4 l = land(w); float e = .03, wet = river(l), m = micro(w), dry = 1.-wet;
  float y = height(w); vec2 g = vec2(height(w+vec2(e,0.))-y+(micro(w+vec2(e,0.))-m)*dry, height(w+vec2(0.,e))-y+(micro(w+vec2(0.,e))-m)*dry)/e;
  vec3 n = normalize(vec3(-g.x,1.,-g.y)); float slope = length(g);
  float az = mix(-3.45,.25,uSun), el = .50+.36*sin(uSun*3.14159); vec3 s = normalize(vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el)));
  float lit = 1., step_ = .075; for (int i=1;i<=22;i++){ vec2 q = w+s.xz*step_*float(i); float over = height(q)-(y+.012+s.y/length(s.xz)*length(s.xz)*step_*float(i)); lit = min(lit, 1.-smoothstep(0.,.09,over)); }
  float round_ = clamp(1.-(height(w+vec2(.3,0.))+height(w-vec2(.3,0.))+height(w+vec2(0.,.3))+height(w-vec2(0.,.3))-4.*y)*.55,.45,1.12);
  // Five soils, as they lie in nature and as the old altar set them: green east, red south, white west, black north, yellow centre.
  float big = fbm(w*.42+3.7), vein = fbm(vec2(w.x*.9+big*3.,w.y*.9)+11.), band = .5+.5*sin((y*17.+fbm(w*2.3)*5.));
  vec3 yellow = vec3(.70,.57,.39), red = vec3(.50,.32,.225), white = vec3(.86,.80,.69), black = vec3(.17,.145,.135), green = vec3(.35,.46,.41);
  vec3 soil = mix(yellow, red, smoothstep(.36,.62,big)); soil = mix(soil, black, smoothstep(.56,.74,vein)*.72); soil = mix(soil, white, smoothstep(.60,.36,vein)*smoothstep(.5,.3,big)*.8);
  soil *= .84+.22*band*smoothstep(.12,.9,slope)+.16*fbm(w*9.); soil = mix(soil, mix(red*.62,black,.4), smoothstep(.7,1.9,slope)*.55); soil = mix(soil, white*1.06, smoothstep(.95,1.5,y+.35*vein-.12*slope)*.92);
  vec2 k = w+(vec2(fbm(w*1.7),fbm(w*1.7+5.))-.5)*1.3; vec3 five = mix(yellow, abs(k.x)>abs(k.y)*1.15 ? (k.x>0.?green:white) : (k.y>0.?red:black), smoothstep(1.15,1.7,max(abs(k.x),abs(k.y)*1.15))); soil = mix(soil, five*(.86+.28*fbm(w*8.)), uFive);
  float home = texture(uRoad, w/${SPAN.toFixed(1)}+.5).b, damp = smoothstep(.06,.42,l.a+.12*fbm(w*3.)-slope*.16)*smoothstep(1.0,.5,y);
  float field = smoothstep(.10,.34,home)*smoothstep(.95,.3,slope); vec3 leaf = mix(vec3(.21,.30,.17), vec3(.47,.52,.24), fbm(w*3.3)); leaf *= .74+.5*n2(w*46.); leaf = mix(leaf, mix(vec3(.62,.61,.25),vec3(.33,.45,.22),step(.5,n2(floor(vec2(y*30.,w.x*1.3))))) * (.72+.4*smoothstep(.0,.25,abs(fract(y*30.)-.5))), field*.85);
  soil = mix(soil, leaf, uGreen*damp*(1.-uFive)); float road = texture(uRoad, w/${SPAN.toFixed(1)}+.5).r*(1.-wet*.35); soil = mix(soil, vec3(.93,.84,.66), road*.92);
  float mark = smoothstep(.12,.55,form(w))*uForm; soil = mix(soil, vec3(.20,.115,.075)*(.8+.5*fbm(w*11.)), mark*.86); float touch = uTouch.z*smoothstep(.05,0.,abs(length(w-uTouch.xy)-uTouch.w)); soil += touch*.16;
  float sun = max(0.,dot(n,s))*lit; vec3 warm = mix(vec3(1.24,1.12,.94), vec3(1.0,.52,.36), uDusk*.8), sky = mix(vec3(.50,.54,.58), vec3(.22,.26,.42), uDusk);
  vec3 c = soil*(warm*sun*mix(1.12,.42,uDusk)+sky*round_*(.62+.3*n.y));
  vec3 eye = normalize(vec3(0.,uTilt,1.1-uTilt)); vec2 rip = vec2(n2(w*vec2(16.,9.)+uTime*.8),n2(w*vec2(11.,18.)-uTime*.7))-.5; vec3 wn = normalize(vec3(rip.x*.14,1.,rip.y*.14)); float shine = pow(max(0.,dot(reflect(-s,wn),eye)),30.);
  vec3 water = mix(mix(vec3(.20,.31,.33),vec3(.62,.71,.69),.42+.5*rip.x+.25*l.g), mix(vec3(.24,.28,.44),vec3(.95,.58,.42),.35+rip.y), uDusk*.85)*(.62+.42*lit)+shine*vec3(.5,.45,.36); c = mix(c, water, wet); c += vec3(.95,.92,.82)*smoothstep(.10,.30,l.g)*smoothstep(.46,.32,l.g)*smoothstep(0.,.05,uFlow-l.b)*.10*(1.-uDusk);
  c += vec3(1.,.60,.22)*home*home*uDusk*.95;
  // The same ground as a map: paper, brown contours, blue water.
  float f = y*15., ln = 1.-smoothstep(.0,1.5,abs(fract(f-.5)-.5)/max(fwidth(f),.001)), fat = 1.-smoothstep(.6,2.2,abs(fract(f/5.-.5)-.5)/max(fwidth(f/5.),.001)); vec3 map = mix(vec3(.95,.90,.79),vec3(.84,.74,.56),smoothstep(0.,1.6,y))*(.96+.05*fbm(w*14.)); map = mix(map, vec3(.76,.81,.62), uGreen*damp*.6); map = mix(map, vec3(.52,.31,.18), max(ln*.55,fat*.9)*(1.-wet)); map = mix(map, vec3(.30,.52,.60), wet); map = mix(map, vec3(.62,.16,.12), road); c = mix(c, map, uMap);
  c = c/(1.+c*.22)*1.12; float far = smoothstep(4.9,6.35,max(abs(w.x),abs(w.y))+.5*(fbm(w*1.1)-.5)); c = mix(c, mix(vec3(.90,.83,.70),vec3(.42,.36,.42),uDusk), far); o = vec4(c,1.);
}`;
// Before heaven and earth: one turning cloud. The pale part rises past us and is gone; the dark part thins away downward.
const VEIL = `#version 300 es
precision highp float;
in vec2 w; out vec4 o; uniform vec2 uRes; uniform float uTime, uMud, uTurn, uLight;
${NOISE}
vec2 turn(vec2 p, float a){ float c=cos(a), s=sin(a); return mat2(c,s,-s,c)*p; }
void main(){ vec2 p = w*uRes/min(uRes.x,uRes.y)*.5; float r = length(p); vec2 q = turn(p, uTurn*(.10+.42*exp(-r*2.2))+uTime*.02);
  float f = fbm(q*2.1+fbm(q*1.6+4.)*2.2), g = fbm(turn(q,1.)*4.6+f*2.4+uTime*.03); vec3 dark = mix(vec3(.13,.085,.06), vec3(.47,.28,.15), smoothstep(.25,.75,f*.7+g*.4));
  float pale = smoothstep(.50,.72,g*.72+f*.42); vec3 milk = vec3(.93,.87,.74); float thick = uMud*(.90+.35*f); float a = clamp(thick*1.35-(1.-uMud)*g*1.5,0.,1.); vec3 c = mix(dark, milk, pale*.62*smoothstep(1.15,.1,r));
  vec2 z = turn(p, uTurn*.12)/(1.+uLight*2.6); float up = smoothstep(.46,.80,fbm(z*3.4+9.)*.8+fbm(z*9.)*.35)*uLight*(1.-uLight)*3.4*smoothstep(.02,.5,r); up = clamp(up,0.,.95); o = vec4(mix(c*a, milk*1.06, up), max(a,up)); }`;
const PLAIN = `#version 300 es
in vec2 a; out vec2 w; void main(){ w = a; gl_Position = vec4(a,0.,1.); }`;
const HOUSE_V = `#version 300 es
precision highp float;
in vec3 a; in vec3 n; in float r; out vec3 c; uniform vec4 uCam; uniform vec3 uAt; uniform vec4 uLens; uniform float uDusk;
void main(){ vec3 q = a-uAt; float cy=cos(uCam.y), sy=sin(uCam.y), cp=cos(uCam.x), sp=sin(uCam.x); q = vec3(q.x*cy-q.z*sy,q.y,q.x*sy+q.z*cy); float up = q.y*cp-q.z*sp, away = uCam.z-(q.y*sp+q.z*cp);
  float s = .5+.62*max(0.,dot(n,normalize(vec3(-.66,.62,-.42)))); vec3 wall = mix(vec3(.96,.92,.84)*s, vec3(1.,.72,.36)*(.55+.4*s), uDusk); c = mix(wall, vec3(.40,.37,.36)*s*(1.-.4*uDusk), r); gl_Position = vec4(q.x*uLens.x, up*uLens.y+uLens.z*away, away*1.004-.1-.02, away); }`;
const HOUSE_F = `#version 300 es
precision highp float;
in vec3 c; out vec4 o; void main(){ o = vec4(c,1.); }`;

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), f), mix(hash(i, j + 1), hash(i + 1, j + 1), f), g); };
const cloud = (x, y, n = 5) => { let s = 0, a = .5; for (let i = 0; i < n; i++) { s += a * noise(x, y); [x, y] = [1.6 * x - 1.2 * y + 7.3, 1.2 * x + 1.6 * y + 7.3]; a *= .5; } return s; };
const spot = i => i * CELL - SPAN / 2, cellOf = v => (v + SPAN / 2) / CELL;

export function createEarth() {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { alpha: false, antialias: true, preserveDrawingBuffer: true });
  const size = N * N, base = new Float32Array(size), rough = new Float32Array(size), raised = new Float32Array(size), H = new Float32Array(size), data = new Float32Array(size * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = spot(i), z = spot(j), k = j * N + i; base[k] = .34 * (cloud(x * .55 + 20, z * .55 + 9) - .5) + .10 * (cloud(x * 2.1, z * 2.1) - .5) - .018 * (x * .6 + z); let r = 0, a = .55, f = .95; for (let o = 0; o < 4; o++) { const v = 1 - Math.abs(2 * noise(x * f + o * 9.1 + 40, z * f + o * 4.7 + 40) - 1); r += a * v * v; a *= .5; f *= 2.1; } rough[k] = r; }
  const ink = document.createElement('canvas'), road = document.createElement('canvas'); ink.width = ink.height = 1024; road.width = road.height = 1024; const I = ink.getContext('2d'), R = road.getContext('2d');
  const wipe = g => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); }; wipe(I); wipe(R);
  const E = { canvas, SPAN, live: false, dirtyLand: true, dirtyInk: true, dirtyRoad: true, houses: [], render() {} };

  // ---- the ground ----------------------------------------------------------
  const settle = () => { for (let k = 0; k < size; k++) { H[k] = base[k] + raised[k] * (.34 + .92 * rough[k]); data[k * 4] = H[k]; } E.dirtyLand = true; };
  E.clear = () => { raised.fill(0); for (let k = 0; k < size; k++) data[k * 4 + 1] = data[k * 4 + 3] = 0, data[k * 4 + 2] = 1; settle(); };
  E.raise = (x, z, amount, r = .95) => { const ci = cellOf(x), cj = cellOf(z), q = r * 2.2 / CELL; for (let j = Math.max(0, cj - q | 0); j <= Math.min(N - 1, cj + q); j++) for (let i = Math.max(0, ci - q | 0); i <= Math.min(N - 1, ci + q); i++) { const d = Math.hypot(i - ci, j - cj) * CELL / r, k = j * N + i; raised[k] = Math.min(1.55, raised[k] + amount * Math.exp(-d * d * 1.7) * (1 - raised[k] / 1.7)); } settle(); };
  E.height = (x, z) => { const i = clamp(cellOf(x), 0, N - 1.01), j = clamp(cellOf(z), 0, N - 1.01), a = i | 0, b = j | 0, k = b * N + a, f = i - a, g = j - b; return mix(mix(H[k], H[k + 1], f), mix(H[k + N], H[k + N + 1], f), g); };
  E.volume = () => { let s = 0; for (let k = 0; k < size; k++) s += raised[k]; return s * CELL * CELL; };
  // Flood inward from the edge, lowest first. Whoever a cell was reached from is where its rain will go.
  E.rain = () => {
    const parent = new Int32Array(size).fill(-1), full = new Float32Array(size), seen = new Uint8Array(size), order = new Int32Array(size), heap = [], less = (a, b) => full[a] < full[b]; let count = 0;
    const push = k => { let i = heap.length; heap.push(k); while (i) { const p = i - 1 >> 1; if (!less(k, heap[p])) break; heap[i] = heap[p]; i = p; } heap[i] = k; };
    const pop = () => { const top = heap[0], k = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++; if (!less(heap[c], k)) break; heap[i] = heap[c]; i = c; } heap[i] = k; } return top; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!i || !j || i === N - 1 || j === N - 1) { const k = j * N + i; full[k] = H[k]; seen[k] = 1; push(k); }
    while (heap.length) { const k = pop(), i = k % N, j = k / N | 0; order[count++] = k; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, y = j + b, q = y * N + x; if ((!a && !b) || x < 0 || y < 0 || x >= N || y >= N || seen[q]) continue; seen[q] = 1; parent[q] = k; full[q] = Math.max(H[q], full[k] + 1e-5 * (1 + hash(x, y))); push(q); } }
    const area = new Float32Array(size).fill(1), far = new Float32Array(size), W = new Float32Array(size), T = new Float32Array(size).fill(1); let longest = 1;
    for (let c = count - 1; c >= 0; c--) { const k = order[c], p = parent[k]; if (p < 0) continue; area[p] += area[k]; if (area[k] > 40) far[p] = Math.max(far[p], far[k] + 1); longest = Math.max(longest, far[p]); }
    for (let k = 0; k < size; k++) { const deep = full[k] - H[k]; if (deep > .03) { W[k] = Math.max(W[k], Math.min(1, .5 + deep * 9)); T[k] = Math.min(T[k], far[k] / longest + .1); } const s = (Math.log(area[k]) - 4.9) / 4.6; if (s <= 0) continue; const r = .62 + 1.25 * clamp(s) ** 1.5, q = Math.ceil(r * 2), i = k % N, j = k / N | 0, t = far[k] / longest; for (let b = -q; b <= q; b++) for (let a = -q; a <= q; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= N || y >= N) continue; const m = y * N + x, v = Math.exp(-(a * a + b * b) / (r * r) * .72); if (v > .1 && v > W[m]) { W[m] = v; T[m] = t; } } }
    let wet = W.slice(), side = new Float32Array(size); for (let pass = 0; pass < 6; pass++) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let s = 0, c = 0; for (let d = -3; d <= 3; d++) { const q = pass % 2 ? j + d : i + d; if (q < 0 || q >= N) continue; s += pass % 2 ? wet[q * N + i] : wet[j * N + q]; c++; } side[j * N + i] = s / c; } [wet, side] = [side, wet]; }
    for (let k = 0; k < size; k++) { data[k * 4 + 1] = W[k]; data[k * 4 + 2] = T[k]; data[k * 4 + 3] = Math.min(1, wet[k] * 2.1); } E.dirtyLand = true;
  };
  E.wet = (x, z) => { const k = clamp(Math.round(cellOf(z)), 0, N - 1) * N + clamp(Math.round(cellOf(x)), 0, N - 1); return data[k * 4 + 1]; };
  E.damp = (x, z) => { const k = clamp(Math.round(cellOf(z)), 0, N - 1) * N + clamp(Math.round(cellOf(x)), 0, N - 1); return data[k * 4 + 3]; };
  // A place to live: level, near water but not in it.
  E.homestead = (x, z) => { let best = [x, z], low = 1e9; for (let b = -8; b <= 8; b++) for (let a = -8; a <= 8; a++) { const X = x + a * .13, Z = z + b * .13, y = E.height(X, Z); let s = Math.max(0, y - .35) * 5 + Math.hypot(a, b) * .035 - Math.min(.5, E.damp(X, Z)) * 1.6; for (const [c, d] of [[.32, 0], [-.32, 0], [0, .32], [0, -.32], [0, 0]]) s += Math.abs(E.height(X + c, Z + d) - y) * 5 + (E.wet(X + c * .6, Z + d * .6) > .35 ? 1.2 : 0); if (s < low) { low = s; best = [X, Z]; } } return best; };

  // ---- glyph and road, painted as heights and marks ---------------------------
  E.glyph = paint => { wipe(I); if (paint) { I.save(); I.scale(10.24, 10.24); I.translate(50, 50); I.scale(.86, .86); I.translate(-50, -50); paint(I); I.restore(); } E.dirtyInk = true; };
  E.roads = (lines, homes) => { wipe(R); const s = 1024 / SPAN; R.translate(512, 512); R.scale(s, s); R.globalCompositeOperation = 'lighter'; for (const h of homes) { const g = R.createRadialGradient(h.x, h.z, 0, h.x, h.z, 1.05); g.addColorStop(0, `rgba(0,0,255,${h.lit})`); g.addColorStop(.35, `rgba(0,0,255,${h.lit * .42})`); g.addColorStop(1, 'rgba(0,0,255,0)'); R.fillStyle = g; R.fillRect(h.x - 1.1, h.z - 1.1, 2.2, 2.2); } R.lineCap = R.lineJoin = 'round'; R.strokeStyle = '#f00'; for (const line of lines) { if (line.length < 2) continue; R.lineWidth = .055; R.beginPath(); line.forEach(([x, z], i) => i ? R.lineTo(x, z) : R.moveTo(x, z)); R.stroke(); } E.dirtyRoad = true; };

  // ---- the view ----------------------------------------------------------------
  // Pixels in, ground out: march the ray until it meets the relief.
  const lens = (v, w) => { const F = v.f, c = Math.cos(w.pitch), s = Math.sin(w.pitch); return { F, c, s, cy: Math.cos(w.yaw), sy: Math.sin(w.yaw), mid: v.sh * v.mid }; };
  E.project = (v, w, x, y, z) => { const L = lens(v, w), a = x - w.tx, b = z - w.tz, X = a * L.cy - b * L.sy, Z = a * L.sy + b * L.cy, up = y * L.c - Z * L.s, away = w.dist - (y * L.s + Z * L.c); return [v.sw / 2 + X * L.F / away, L.mid - up * L.F / away, L.F / away]; };
  E.pick = (v, w, px, py) => { const L = lens(v, w), dx = (px - v.sw / 2) / L.F, dy = (L.mid - py) / L.F, ey = w.dist * L.s, ez = w.dist * L.c, ry = dy * L.c - L.s, rz = -dy * L.s - L.c; let hit = [0, 0]; for (let t = w.dist * .45; t < w.dist * 2.4; t += .05) { const X = dx * t, Z = ez + rz * t, Y = ey + ry * t, x = X * L.cy + Z * L.sy + w.tx, z = -X * L.sy + Z * L.cy + w.tz; hit = [x, z]; if (Y <= E.height(x, z) * w.uRelief) break; } return hit; };
  // Without WebGL the same ground is shaded from above.
  const flat = document.createElement('canvas'); flat.width = flat.height = N; const F2 = flat.getContext('2d'); let kept = '';
  E.flat = (g, v, w, ink) => { const key = [E.stamp, w.uFlow.toFixed(2), w.uRelief.toFixed(2), w.uGreen.toFixed(1), w.uDusk.toFixed(1), w.uMap.toFixed(1)].join(); if (E.dirtyLand || kept !== key) { E.dirtyLand = false; kept = key; const im = F2.createImageData(N, N); if (!im) return; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, q = k * 4, gx = (H[k + (i < N - 1 ? 1 : 0)] - H[k]) / CELL * w.uRelief, gz = (H[k + (j < N - 1 ? N : 0)] - H[k]) / CELL * w.uRelief, l = clamp(.72 + (gx * .55 + gz * .45) * .55, .25, 1.3) * (1 - .5 * w.uDusk), wet = data[q + 1] > .45 && data[q + 2] < w.uFlow * 1.06, gr = w.uGreen * clamp(data[q + 3] * 2) * (H[k] < .7 ? 1 : .2); const c = wet ? [112, 150, 158] : [mix(186, 104, gr) * l, mix(126, 124, gr) * l, mix(74, 62, gr) * l]; im.data[q] = c[0]; im.data[q + 1] = c[1]; im.data[q + 2] = c[2]; im.data[q + 3] = 255; } F2.putImageData(im, 0, 0); } const u = v.f / w.dist, s = SPAN * u; g.fillStyle = '#d9c4a0'; g.fillRect(0, 0, v.sw, v.sh); g.imageSmoothingEnabled = true; g.drawImage(flat, v.sw / 2 - s / 2 - w.tx * u, v.sh * v.mid - s / 2 - w.tz * u, s, s); if (w.uForm > .01) { const z = w.glyph * u; g.save(); g.globalAlpha = w.uForm; g.translate(v.sw / 2 - w.tx * u, v.sh * v.mid - w.tz * u); g.scale(z / 100 * .86, z / 100 * .86); g.translate(-50, -50); ink?.(g, '#4a2a18'); g.restore(); } if (w.uMud > .01) { g.save(); g.globalAlpha = clamp(w.uMud * 1.2); g.fillStyle = '#4a3020'; g.fillRect(0, 0, v.sw, v.sh); g.strokeStyle = '#d9c4a0'; g.lineWidth = 3; for (let a = 0; a < 5; a++) { g.beginPath(); for (let r = 0; r < 60; r++) { const t = r * .11 + a * 1.257 + w.turn, q = r * v.sh * .009; g.lineTo(v.sw / 2 + Math.cos(t) * q, v.sh / 2 + Math.sin(t) * q); } g.globalAlpha = w.uMud * .3; g.stroke(); } g.restore(); } };
  E.clear(); if (!gl) return E;

  const build = (vs, fs) => { const p = gl.createProgram(); for (const [kind, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('地形改用平面画面', gl.getShaderInfoLog(s)); return null; } gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('地形改用平面画面', gl.getProgramInfoLog(p)); return null; } const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); } return { p, at }; };
  const ground = build(VERT, FRAG), veil = build(PLAIN, VEIL), town = build(HOUSE_V, HOUSE_F); if (!ground || !veil || !town) return E;
  const vao = (program, list, stride) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [name, n, off] of list) { const a = gl.getAttribLocation(program.p, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, stride * 4, off * 4); } return { v, b }; };
  const mesh = vao(ground, [['a', 2, 0]], 2), pts = new Float32Array((MESH + 1) ** 2 * 2), idx = new Uint32Array(MESH * MESH * 6); for (let j = 0, k = 0; j <= MESH; j++) for (let i = 0; i <= MESH; i++) { pts[k++] = (i / MESH - .5) * SPAN; pts[k++] = (j / MESH - .5) * SPAN; } for (let j = 0, k = 0; j < MESH; j++) for (let i = 0; i < MESH; i++) { const q = j * (MESH + 1) + i; idx.set([q, q + 1, q + MESH + 1, q + 1, q + MESH + 2, q + MESH + 1], k); k += 6; }
  gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const sheet = vao(veil, [['a', 2, 0]], 2); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const homes = vao(town, [['a', 3, 0], ['n', 3, 3], ['r', 1, 6]], 7);
  const tex = [0, 1, 2].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [p, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, i === 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, q); return t; }); void tex;
  const cottage = (out, x, y, z, s, a, tall) => { const c = Math.cos(a), t = Math.sin(a), P = (X, Y, Z) => [x + (X * c - Z * t) * s, y + Y * s, z + (X * t + Z * c) * s], face = (pts3, n, r) => { const m = [n[0] * c - n[2] * t, n[1], n[0] * t + n[2] * c]; for (let i = 1; i < pts3.length - 1; i++) for (const q of [pts3[0], pts3[i], pts3[i + 1]]) out.push(...P(...q), ...m, r); }, L = .62, D = .38, U = .5 * tall, T = U + .34, o = .1;
    face([[-L, -.3, D], [L, -.3, D], [L, U, D], [-L, U, D]], [0, 0, 1], 0); face([[-L, -.3, -D], [L, -.3, -D], [L, U, -D], [-L, U, -D]], [0, 0, -1], 0); for (const e of [-1, 1]) { face([[e * L, -.3, -D], [e * L, -.3, D], [e * L, U, D], [e * L, T, 0], [e * L, U, -D]], [e, 0, 0], 0); face([[-L - o, U - .07, e * (D + o)], [L + o, U - .07, e * (D + o)], [L + o, T + .04, 0], [-L - o, T + .04, 0]], [0, .75, e * .66], 1); } };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); E.live = false; }); E.live = true; gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); let laid = '';
  // Trade sharpness for smoothness on slow devices, win it back when calm, and fall back to the flat map if even that crawls.
  let quality = 1, slow = 0, calm = 0, tries = 4, last = 0; const fixed = globalThis.location?.search.includes('quality=high');
  const pace = () => { const now = performance.now(), gap = now - last; last = now; if (fixed || gap > 2500) return; slow = gap > 40 ? slow + Math.min(10, gap / 25) : Math.max(0, slow - .4); calm = gap < 22 ? calm + 1 : 0; if (calm > 150 && quality < 1 && tries > 0) { calm = 0; tries--; quality = Math.min(1, quality / .72); } if (slow > 28) { slow = calm = 0; if (quality > .4 && gap < 400) quality *= .72; else if (gap > 110) E.live = false; } };
  E.render = (v, w, time, dpr) => {
    pace(); if (!E.live) return; const k = Math.min(dpr, 2, 2000 / Math.max(v.sw, v.sh)) * quality, W = Math.max(2, Math.round(v.sw * k)), T = Math.max(2, Math.round(v.sh * k)); if (canvas.width !== W || canvas.height !== T) { canvas.width = W; canvas.height = T; } gl.viewport(0, 0, W, T); gl.clearColor(.90, .83, .70, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (E.dirtyLand) { E.dirtyLand = false; gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, data); } if (E.dirtyInk) { E.dirtyInk = false; gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink); gl.generateMipmap(gl.TEXTURE_2D); } if (E.dirtyRoad) { E.dirtyRoad = false; gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, road); }
    const eye = s => { gl.uniform4f(s.uCam, w.pitch, w.yaw, w.dist, 0); gl.uniform3f(s.uAt, w.tx, 0, w.tz); gl.uniform4f(s.uLens, v.f * 2 / v.sw, v.f * 2 / v.sh, 1 - 2 * v.mid, 0); };
    if (w.uMud < .999) {
      gl.useProgram(ground.p); eye(ground.at); for (const q of ['uRelief', 'uForm', 'uFlow', 'uGreen', 'uDusk', 'uFive', 'uMap', 'uSun']) gl.uniform1f(ground.at[q], w[q]); gl.uniform1i(ground.at.uLand, 0); gl.uniform1i(ground.at.uInk, 1); gl.uniform1i(ground.at.uRoad, 2); gl.uniform1f(ground.at.uGlyph, w.glyph); gl.uniform1f(ground.at.uTime, time); gl.uniform1f(ground.at.uTilt, Math.sin(w.pitch)); gl.uniform4f(ground.at.uTouch, ...(w.touch || [0, 0]), w.touch ? 1 : 0, w.ring || .5); gl.bindVertexArray(mesh.v); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
      if (w.houses.length && w.uHouse > .01) { const key = [w.houses.length, w.houses[0].x.toFixed(3), w.uHouse.toFixed(3), w.uRelief.toFixed(3), E.stamp].join(); gl.bindVertexArray(homes.v); gl.bindBuffer(gl.ARRAY_BUFFER, homes.b); if (laid !== key) { laid = key; const out = []; for (const h of w.houses) cottage(out, h.x, E.height(h.x, h.z) * w.uRelief, h.z, h.s * w.uHouse, h.a, h.tall); homes.n = out.length / 7; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW); } gl.useProgram(town.p); eye(town.at); gl.uniform1f(town.at.uDusk, w.uDusk); gl.drawArrays(gl.TRIANGLES, 0, homes.n); }
    }
    if (w.uMud > .002 || w.uLight > .002 && w.uLight < .998) { gl.useProgram(veil.p); gl.uniform2f(veil.at.uRes, W, T); gl.uniform1f(veil.at.uTime, time); gl.uniform1f(veil.at.uMud, w.uMud); gl.uniform1f(veil.at.uTurn, w.turn); gl.uniform1f(veil.at.uLight, w.uLight); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.bindVertexArray(sheet.v); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
  };
  return E;
}
