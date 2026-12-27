// Walnut relief: the page paints height (red) and lamplight (green); this carves and lights it.
const VS = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D map;uniform vec2 res,sun;uniform vec3 cam;uniform float k,lamp,time;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
float H(vec2 u){return textureLod(map,u,0.).r*.45+textureLod(map,u,1.6).r*.35+textureLod(map,u,3.).r*.2;}
// Grain at one zoom octave; two octaves cross-fade so the wood never stretches.
float grain(vec2 w){float y=w.y+.12*fbm(w*vec2(.8,2.));float ring=sin(y*46.+5.*fbm(w*vec2(.7,3.)));return .5+.5*ring;}
void main(){
 vec2 uv=vec2(q.x,1.-q.y),px=1./res,a=(uv-.5)*vec2(res.x/res.y,1.);float t=1.6*k;
 float c=H(uv),hx=H(uv+vec2(px.x*t,0))-H(uv-vec2(px.x*t,0)),hy=H(uv+vec2(0,px.y*t))-H(uv-vec2(0,px.y*t));
 float f=fract(cam.z),s0=exp2(-f),g=mix(grain((a*s0+cam.xy)*2.),grain((a*s0*2.+cam.xy)*2.),f);
 float fine=n(a*vec2(90.,420.)+cam.xy*9.),pore=smoothstep(.80,.95,n(a*vec2(26.,300.)+4.));
 vec2 knife=vec2(n(a*vec2(60.,60.)),n(a*vec2(60.,60.)+9.))-.5;
 vec3 N=normalize(vec3(-hx*5.2+knife.x*.10,-hy*5.2+knife.y*.10+(g-.5)*.05,1.)),L=normalize(vec3(sun,.62));
 float d=max(dot(N,L),0.),ao=clamp(1.-(textureLod(map,uv,4.5).r-c)*1.5,.25,1.25);
 float sh=0.;for(int i=1;i<7;i++){float e=float(i)*3.*k;sh=max(sh,textureLod(map,uv+sun*px*e*1.5,1.).r-c-float(i)*.035);}sh=1.-.62*smoothstep(0.,.16,sh);
 vec3 dark=vec3(.115,.052,.026),mid=vec3(.40,.205,.095),light=vec3(.78,.50,.26);
 float tone=clamp(.20+c*.62+(g-.5)*.17+(fine-.5)*.08-pore*.13,0.,1.);
 vec3 wood=tone<.5?mix(dark,mid,tone*2.):mix(mid,light,tone*2.-1.);
 float spec=pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),46.)*.30*(.4+c);
 vec3 col=wood*(.24+1.32*d*sh)*ao+vec3(1.,.82,.58)*spec*sh;
 float e0=textureLod(map,uv,0.).g,e1=textureLod(map,uv,3.).g,e2=textureLod(map,uv,5.).g,e3=textureLod(map,uv,6.6).g;
 float fl=lamp*(1.+.035*sin(time*7.)+.03*sin(time*11.3));
 col+=wood*vec3(1.5,.86,.36)*(e2*1.5+e3*1.5)*fl;col=mix(col,vec3(1.,.74,.34)*(.82+.25*c)+vec3(.18,.16,.10)*e1,clamp(e0*fl,0.,1.));col+=vec3(1.,.52,.16)*(e1*.12+e2*.14)*fl;
 col*=1.-.42*pow(length(a*vec2(.8,1.))*1.15,2.4);o=vec4(pow(clamp(col,0.,1.),vec3(.92)),1.);}`;

export function createWalnut() {
  const map = document.createElement('canvas'), g = map.getContext('2d'), B = { map, g, live: false, canvas: null };
  let gl, U;
  try {
    const c = document.createElement('canvas'); gl = c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (gl && gl.createShader) {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
      U = Object.fromEntries(['res', 'sun', 'cam', 'k', 'lamp', 'time'].map(n => [n, gl.getUniformLocation(p, n)]));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v);
      B.live = true; B.canvas = c; c.addEventListener('webglcontextlost', e => { e.preventDefault(); B.live = false; });
    }
  } catch (e) { console.warn('walnut: 2D fallback', e.message); B.live = false; }

  let quality = 1, slow = 0, last = 0;
  B.auto = !/quality=high/.test(globalThis.location?.search || '');
  B.begin = (sw, sh, dpr) => { const k = B.k = Math.min(dpr, 2) * quality, W = Math.max(1, Math.round(sw * k)), H = Math.max(1, Math.round(sh * k)); if (map.width !== W || map.height !== H) { map.width = W; map.height = H; } g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.fillStyle = '#600'; g.fillRect(0, 0, sw, sh); return g; };
  B.render = ({ sun = [-.5, -.6], x = 0, y = 0, depth = 0, lamp = 1 }, time) => {
    if (B.auto && last) { const d = performance.now() - last; if (d < 2000) slow = d > 42 ? slow + (d > 150 ? 8 : 1) : Math.max(0, slow - 2); if (slow > 40) { slow = 0; if (quality > .5 && d < 150) quality *= .8; else B.live = false; } } last = performance.now();
    const c = B.canvas; if (c.width !== map.width || c.height !== map.height) { c.width = map.width; c.height = map.height; } gl.viewport(0, 0, c.width, c.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map); gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform2f(U.res, c.width, c.height); gl.uniform2f(U.sun, ...sun); gl.uniform3f(U.cam, x, y, depth); gl.uniform1f(U.k, B.k); gl.uniform1f(U.lamp, lamp); gl.uniform1f(U.time, time); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // Without WebGL: the same painting tinted walnut, with a cheap offset emboss.
  let tint;
  B.flat = (t, sw, sh) => {
    tint ||= document.createElement('canvas'); if (tint.width !== map.width || tint.height !== map.height) { tint.width = map.width; tint.height = map.height; }
    const a = tint.getContext('2d'), W = tint.width, H = tint.height; a.globalCompositeOperation = 'copy'; a.drawImage(map, 0, 0); a.globalCompositeOperation = 'color'; a.fillStyle = '#96785c'; a.fillRect(0, 0, W, H);
    t.save(); t.drawImage(tint, 0, 0, sw, sh); t.globalCompositeOperation = 'lighter'; t.drawImage(tint, 0, 0, sw, sh); t.globalAlpha = .5; t.drawImage(tint, 0, 0, sw, sh); t.restore();
  };
  return B;
}

// ---- the nested world: valley > house > room > hands > walnut > valley ... -----------------
// Each place is drawn in its own frame (about 1 unit from centre to top); the next one sits at `at`, shrunk by `r`.
export const NEST = [{ at: [.10, .30], r: .085 }, { at: [.02, .16], r: .17 }, { at: [.03, .30], r: .1 }, { at: [0, .02], r: .235 }];
const TAU = Math.PI * 2, mod = (a, b) => ((a % b) + b) % b, C = (h, e = 0) => `rgb(${Math.round(Math.max(0, Math.min(1, h)) * 255)},${Math.round(Math.max(0, Math.min(1, e)) * 255)},0)`;
const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

function disc(g, x, y, rx, ry, lo, hi, e = 0) { const f = g.createRadialGradient(-.2, -.25, 0, 0, 0, 1); f.addColorStop(0, C(hi, e)); f.addColorStop(.7, C(lo + (hi - lo) * .6, e)); f.addColorStop(1, C(lo, e)); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = f; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }
function limb(g, pts, w, lo, hi) { for (const [s, h] of [[1, lo], [.72, (lo + hi) / 2], [.4, hi]]) { g.strokeStyle = C(h); g.lineWidth = w * s; g.beginPath(); g.moveTo(...pts[0]); if (pts.length === 3) g.quadraticCurveTo(...pts[1], ...pts[2]); else g.lineTo(...pts[1]); g.stroke(); } }
function tree(g, x, y, s, k) { limb(g, [[x, y], [x + s * .06, y - s * .5]], s * .13, .3, .6); for (let i = 0; i < 17; i++) { const a = i * 2.4 + k, d = .36 * Math.sqrt(1 - i / 17); disc(g, x + Math.cos(a) * s * d, y - s * .74 + Math.sin(a) * s * d * .8, s * .15, s * .12, .38 + i * .012, .62 + i * .015); } }

function valley(g, v, w) {
  const X = v.ex, Y = v.ey; g.fillStyle = C(.22); g.fillRect(-X, -Y, X * 2, Y * 2);
  disc(g, -.62 * Math.min(1, X), -.66, .13, .13, .4, .66, .5);
  for (let i = 0; i < 9; i++) { const y = -.86 + i * .055, x = (rnd(i) - .5) * X * 1.7; g.strokeStyle = C(.33); g.lineWidth = .012; g.beginPath(); g.moveTo(x - .22, y); g.quadraticCurveTo(x - .1, y - .035, x, y); g.quadraticCurveTo(x + .12, y + .03, x + .26, y); g.stroke(); }
  for (let L = 0; L < 5; L++) { const base = -.30 + L * .15 + (L > 2 ? (L - 2) * .09 : 0), h = .32 + L * .115, ridge = x => base - (.30 - L * .035) * Math.abs(Math.sin(x * (1.7 + L * .35) + L * 2.1)) ** 1.5 - .035 * Math.sin(x * 9 + L) + (L > 1 ? .20 * Math.exp(-(((x - .1) / .5) ** 2)) : 0); g.fillStyle = C(h); g.beginPath(); g.moveTo(-X, Y); for (let x = -X; x <= X + .05; x += .035) g.lineTo(x, ridge(x)); g.lineTo(X, Y); g.fill();
    // Knife cuts run down each slope.
    g.strokeStyle = C(h - .085); g.lineWidth = .0075; for (let x = -X; x < X; x += .062) { const y = ridge(x), q = .05 + .11 * rnd(L * 90 + x * 40); g.beginPath(); g.moveTo(x, y + .025); g.quadraticCurveTo(x + .018, y + q * .6, x + .045 * Math.sin(x * 5 + L), y + q); g.stroke(); } }
  const f = g.createRadialGradient(.1, .3, .04, .1, .3, .42); f.addColorStop(0, C(.44)); f.addColorStop(.62, C(.44)); f.addColorStop(1, 'rgba(112,0,0,0)'); g.fillStyle = f; g.beginPath(); g.ellipse(.1, .32, .46, .19, 0, 0, TAU); g.fill();
  for (const [i, h] of [[0, .3], [1, .22]]) { g.strokeStyle = C(h); g.lineWidth = .06 - i * .03; g.beginPath(); g.moveTo(-X, .98); g.bezierCurveTo(-X * .5, .60, -.1, .84, .1, .62); g.quadraticCurveTo(.2, .52, .12, .385); g.stroke(); }
  for (const [x, y, s] of [[-.21, .33, .7], [-.10, .27, .55], [.29, .29, .62], [.38, .35, .75], [-.02, .39, .55], [.235, .39, .6]]) { g.save(); g.translate(x, y); g.scale(s * .1, s * .1); hut(g, 0, true); g.restore(); }
  for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; tree(g, .1 + Math.cos(a) * (.44 + .06 * rnd(i)), .36 + Math.sin(a) * .17 + .05, .075 + .03 * rnd(i + 5), i); }
}
function hut(g, seed, lit) { g.fillStyle = C(.62); g.fillRect(-.8, -.2, 1.6, .8); g.fillStyle = C(.78); g.beginPath(); g.moveTo(-1.1, -.15); g.quadraticCurveTo(-.7, -.32, -.62, -.8); g.lineTo(.62, -.8); g.quadraticCurveTo(.7, -.32, 1.1, -.15); g.closePath(); g.fill(); g.fillStyle = C(.4, lit ? .95 : 0); g.fillRect(-.24, .06, .48, .54); }

function house(g, v, w, inner, ax, ay) {
  const X = v.ex, Y = v.ey, [cx, cy] = NEST[1].at, r = NEST[1].r, W = ax * r, H = ay * r; g.fillStyle = C(.30); g.fillRect(-X, -Y, X * 2, Y * 2);
  // Ground, wall, eaves with round tile ends.
  g.fillStyle = C(.44); g.fillRect(-X, .56, X * 2, Y); for (let i = 0; i < 26; i++) { const y = .62 + (i % 5) * .11, x = (rnd(i + 3) - .5) * X * 2; disc(g, x, y, .10 + .06 * rnd(i), .032, .42, .56); }
  const hw = Math.min(X * .93, 1.12), top = -.34; g.fillStyle = C(.56); g.fillRect(-hw, top, hw * 2, .92); g.strokeStyle = C(.49); g.lineWidth = .008; for (let j = 0; j < 11; j++) { const y = top + .08 + j * .078; g.beginPath(); g.moveTo(-hw, y); g.lineTo(hw, y); g.stroke(); for (let x = -hw + (j % 2) * .08; x < hw; x += .16) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + .078); g.stroke(); } }
  for (const x of [-hw + .04, hw - .04]) limb(g, [[x, top], [x, .56]], .085, .55, .82);
  g.fillStyle = C(.62); g.beginPath(); g.moveTo(-hw - .2, top + .04); g.quadraticCurveTo(-hw + .02, top - .10, -hw + .16, -.80); g.lineTo(hw - .16, -.80); g.quadraticCurveTo(hw - .02, top - .10, hw + .2, top + .04); g.closePath(); g.fill();
  const N = 25; for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1; limb(g, [[u * (hw - .16), -.79], [u * (hw - .02), top - .12], [u * (hw + .17), top + .03]], .036, .56, .86); disc(g, u * (hw + .17), top + .04, .027, .027, .6, .95); } limb(g, [[-hw + .1, -.81], [hw - .1, -.81]], .075, .6, .95);
  tree(g, -Math.min(X * .98, 1.45), .66, .95, 2); tree(g, Math.min(X * 1.02, 1.5), .70, .8, 7);
  // The doorway is where the next place begins.
  g.fillStyle = C(.80); g.fillRect(cx - W - .045, cy - H - .045, W * 2 + .09, H * 2 + .075); g.fillStyle = C(.18); g.fillRect(cx - W, cy - H, W * 2, H * 2); g.fillStyle = C(.7); g.fillRect(cx - W - .09, cy + H, W * 2 + .18, .035);
}
export function gate(g, v, w, ax, ay) { // Two door leaves and the uncut wood that hides them in the carved village.
  const [cx, cy] = NEST[1].at, r = NEST[1].r, W = ax * r, H = ay * r, o = w.open;
  if (o < 1) for (const s of [-1, 1]) { g.save(); g.translate(cx + s * W, cy); g.scale(-s * Math.max(.05, Math.cos(o * 1.5)), 1); g.fillStyle = C(.62 - .1 * o); g.fillRect(0, -H, W, H * 2); g.strokeStyle = C(.46); g.lineWidth = .009; g.strokeRect(W * .12, -H * .86, W * .74, H * .74); g.strokeRect(W * .12, H * .02, W * .74, H * .8); disc(g, W * .9, -H * .04, .013, .013, .6, .95); g.restore(); }
  w.chips?.forEach((c, i) => { if (c.t >= 1) return; const nx = 9, ny = 7, x = i % nx, y = Math.floor(i / nx), cw = (W * 2 + .12) / nx, ch = (H * 2 + .10) / ny; g.save(); g.translate(cx - W - .06 + (x + .5) * cw + c.t * (rnd(i) - .5) * .3, cy - H - .05 + (y + .5) * ch + c.t * c.t * .5); g.rotate(c.t * 5 * (rnd(i + 9) - .5)); g.scale(1 - c.t * .6, 1 - c.t * .6); g.fillStyle = C(.70 + .04 * rnd(i)); g.fillRect(-cw * .52, -ch * .52, cw * 1.04, ch * 1.04); g.restore(); });
}

function person(g, young, w) { // Seated at the table, looking down at what is in his hands.
  const y = young ? .10 : 0, s = young ? .78 : 1; g.save(); g.translate(.03, .30); g.scale(s, s); g.translate(0, y * .2);
  g.fillStyle = C(.52); g.beginPath(); g.moveTo(-.38, .34); g.bezierCurveTo(-.42, -.10, -.24, -.24, 0, -.24); g.bezierCurveTo(.24, -.24, .42, -.10, .38, .34); g.closePath(); g.fill(); disc(g, 0, .06, .30, .30, .52, .74);
  g.strokeStyle = C(.50); g.lineWidth = .010; for (const q of [-.20, -.12, .13, .21]) { g.beginPath(); g.moveTo(q * .6, -.17); g.quadraticCurveTo(q * 1.3, .02, q * 1.2, .24); g.stroke(); }
  disc(g, 0, -.40, .165, .185, .60, .92); for (const q of [-1, 1]) disc(g, q * .165, -.39, .032, .05, .6, .85);
  if (young) { disc(g, 0, -.56, .15, .07, .42, .6); limb(g, [[0, -.6], [.02, -.68]], .035, .4, .6); disc(g, .02, -.70, .045, .045, .4, .62); }
  else { for (const q of [-1, 1]) disc(g, q * .145, -.47, .045, .085, .45, .66); g.fillStyle = C(.72); g.beginPath(); g.moveTo(-.10, -.30); g.quadraticCurveTo(-.10, -.10, 0, -.02); g.quadraticCurveTo(.10, -.10, .10, -.30); g.quadraticCurveTo(0, -.24, -.10, -.30); g.fill(); g.strokeStyle = C(.52); g.lineWidth = .007; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(i * .024, -.26); g.quadraticCurveTo(i * .024, -.13, i * .006, -.05); g.stroke(); } g.strokeStyle = C(.55); for (const q of [-1, 1]) { g.lineWidth = .02; g.beginPath(); g.moveTo(q * .035, -.445); g.quadraticCurveTo(q * .08, -.475, q * .115, -.44); g.stroke(); } }
  g.strokeStyle = C(.34); g.lineWidth = .012; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * .04, -.39); g.quadraticCurveTo(q * .07, -.37, q * .10, -.39); g.stroke(); } disc(g, 0, -.355, .022, .03, .72, .95); g.beginPath(); g.moveTo(-.035, -.29); g.quadraticCurveTo(0, -.27, .035, -.29); g.stroke();
  for (const q of [-1, 1]) { limb(g, [[q * .27, -.06], [q * .34, .12], [q * .10, .04]], .125, .52, .80); disc(g, q * .075, .022, .055, .045, .62, .95); } g.restore();
}
function room(g, v, w, inner) {
  const X = v.ex, Y = v.ey; g.fillStyle = C(.30); g.fillRect(-X, -Y, X * 2, Y * 2); g.strokeStyle = C(.23); g.lineWidth = .012; for (let x = -Math.ceil(X / .24) * .24; x < X; x += .24) { g.beginPath(); g.moveTo(x, -Y); g.lineTo(x, .5); g.stroke(); }
  g.fillStyle = C(.62); g.fillRect(-X, -.93, X * 2, .10); for (const x of [-Math.min(X * .9, 1.35), Math.min(X * .9, 1.35)]) limb(g, [[x, -.9], [x, .9]], .13, .5, .84);
  const q = v.ex < .9 ? 0 : -.80, wy = v.ex < .9 ? -.62 : -.36; g.save(); g.translate(q, wy); const ws = v.ex < .9 ? .62 : 1; g.scale(ws, ws); g.fillStyle = C(.72); g.fillRect(-.34, -.34, .68, .68); g.fillStyle = C(.16, .10); g.fillRect(-.29, -.29, .58, .58); disc(g, .11, -.10, .085, .085, .5, .6, .55); g.strokeStyle = C(.70); g.lineWidth = .022; for (const t of [-.145, 0, .145]) { g.beginPath(); g.moveTo(t, -.29); g.lineTo(t, .29); g.moveTo(-.29, t); g.lineTo(.29, t); g.stroke(); } g.restore();
  person(g, inner, w); g.fillStyle = C(.74); g.beginPath(); const T = Math.min(X * .92, 1.0); g.moveTo(-T, .56); g.lineTo(T, .56); g.lineTo(T + .10, .68); g.lineTo(-T - .10, .68); g.fill(); g.fillStyle = C(.56); g.fillRect(-T - .10, .68, T * 2 + .2, .06); for (const x of [-T, T]) limb(g, [[x, .74], [x, Y]], .10, .45, .74);
  const lx = Math.min(X * .60, .60); limb(g, [[lx, .60], [lx, .36]], .035, .5, .9); disc(g, lx, .61, .11, .035, .6, .9); disc(g, lx, .35, .085, .032, .6, .95); const f = w.t || 0; disc(g, lx + .004 * Math.sin(f * 6), .26 - .006 * Math.sin(f * 9), .034, .075, .8, 1, 1);
  if (!inner) { limb(g, [[-.42, .61], [-.62, .585]], .028, .6, .95); for (let i = 0; i < 9; i++) disc(g, -.30 + rnd(i) * .26 - .1, .60 + rnd(i + 4) * .035, .016, .009, .7, .95); } else { disc(g, -.42, .585, .085, .05, .5, .82); disc(g, -.42, .565, .066, .022, .28, .34); }
}
function palms(g, v, w, inner, ax, ay) {
  const X = v.ex, Y = v.ey; g.fillStyle = C(.26); g.fillRect(-X, -Y, X * 2, Y * 2); for (let i = 0; i < 7; i++) limb(g, [[-X, -.9 + i * .3], [0, -.72 + i * .3], [X, -.9 + i * .3]], .10, .24, .33);
  const [cx, cy] = NEST[3].at, r = NEST[3].r, W = ax * r * 1.45, H = ay * r * 1.45, q = Math.max(W * 1.3, .52), z = Math.max(H * 1.28, .56); g.save(); g.translate(cx, cy);
  for (const s of [-1, 1]) { g.save(); g.scale(s, 1); limb(g, [[q * .75, z * 1.1], [q * 1.2, z * 1.5], [q * 1.4, z * 2.6]], q * .95, .42, .66); disc(g, q * .68, z * .66, q * .62, z * .56, .50, .80); for (let i = 0; i < 4; i++) limb(g, [[q * (1.02 + i * .03), z * (.62 - i * .27)], [q * (1.36 - i * .05), z * (.30 - i * .30)], [q * (.86 - i * .02), z * (.18 - i * .27)]], q * .25, .52, .86); limb(g, [[q * .60, z * .98], [q * .30, z * 1.18], [q * .12, z * .92]], q * .27, .54, .9); g.restore(); }
  // Shell: a wrinkled rim around the lit hollow.
  disc(g, 0, 0, q, z, .50, .72); for (let i = 0; i < 44; i++) { const a = i / 44 * TAU + .04 * Math.sin(i * 3), a2 = a + .16 * Math.sin(i * 1.7); g.strokeStyle = C(i % 2 ? .40 : .84); g.lineWidth = .016; g.beginPath(); g.moveTo(Math.cos(a) * q * .97, Math.sin(a) * z * .97); g.quadraticCurveTo(Math.cos(a2) * q * .88, Math.sin(a2) * z * .88, Math.cos(a) * W * 1.05, Math.sin(a) * H * 1.05); g.stroke(); }
  g.lineWidth = .028; g.strokeStyle = C(.94); g.beginPath(); g.ellipse(0, 0, W * 1.02, H * 1.02, 0, 0, TAU); g.stroke(); g.restore();
}

// Draw the world as seen at depth z: 0, 1, 2, 3 frame the valley, house, room and hands; 4 is the valley inside the walnut.
const PLACES = [valley, house, room, palms], clamp = v => Math.max(0, Math.min(1, v));
export function drawNest(g, z, v, w) {
  const ax = v.hx * 1.06, ay = v.hy * 1.06, local = { ex: ax * 1.5, ey: ay * 1.5 };
  const place = (k, scale) => {
    const kind = mod(k, 4), inner = mod(Math.floor(k / 4), 2) === 1, { at: [cx, cy], r } = NEST[kind], next = scale * r, W = ax * r, H = ay * r;
    PLACES[kind](g, local, w, inner, ax, ay);
    const gated = inner && kind === 1, open = kind % 2 === 0, hole = () => { g.beginPath(); if (kind === 1) g.rect(cx - W, cy - H, W * 2, H * 2); else g.ellipse(cx, cy, W * 1.42, H * 1.42, 0, 0, TAU); };
    const inside = () => { g.translate(cx, cy); g.scale(r, r); };
    if (open) { // The next place is a tiny carving here, then unfolds as an iris.
      const t = clamp((next - .16) / .42); if (t < 1) { g.save(); inside(); if (kind === 0) { g.scale(.72, .72); hut(g, 0, true); } else disc(g, 0, 0, .52, .56, .55, .85); g.restore(); }
      if (t > 0) { g.save(); inside(); g.beginPath(); g.ellipse(0, 0, ax * 1.5 * t, ay * 1.5 * t, 0, 0, TAU); g.clip(); place(k + 1, next); g.restore(); }
    } else {
      if (next > .05 && !(gated && w.open <= 0)) { g.save(); hole(); g.clip(); inside(); place(k + 1, next); g.restore(); }
      const glow = next > .05 ? (kind === 3 ? .5 : .92) * clamp(1 - (next - .12) / .6) : .95; if (glow > 0 && !(gated && w.open <= 0)) { g.save(); g.globalAlpha = glow; g.fillStyle = C(.4, .95); hole(); g.fill(); g.restore(); } if (gated) gate(g, local, w, ax, ay);
    }
  };
  const top = Math.floor(z), f = z - top, { at, r } = NEST[mod(top, 4)], s = r ** -f, q = (1 - r ** f) / (1 - r); g.save(); g.lineCap = g.lineJoin = 'round'; g.scale(s, s); g.translate(-at[0] * q, -at[1] * q); place(top, s); g.restore();
}
