// A beard with real strands. Guides are simulated on the CPU; the GPU grows thousands of hairs between them.
const A = 46, R = 5, N = 16, G = A * R, HAIRS = 6200, STEPS = 26;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const VS = `#version 300 es
precision highp float;precision highp sampler2D;
layout(location=0) in vec4 s;uniform sampler2D guide;uniform vec4 cam;uniform vec2 res;uniform float px;
out float vt;out float vr;out vec2 vT;out vec2 vw;out float vrow;out float vside;
vec3 node(int g,float f){int k=int(clamp(floor(f),0.,${N - 2}.));float q=f-float(k);
 vec3 a=texelFetch(guide,ivec2(max(k-1,0),g),0).xyz,b=texelFetch(guide,ivec2(k,g),0).xyz,c=texelFetch(guide,ivec2(k+1,g),0).xyz,d=texelFetch(guide,ivec2(min(k+2,${N - 1}),g),0).xyz;
 return .5*(2.*b+(c-a)*q+(2.*a-5.*b+4.*c-d)*q*q+(3.*b-a-3.*c+d)*q*q*q);}
vec2 hair(float t){int row=int(s.y),c=int(floor(s.x));float q=s.x-float(c),f=t*${N - 1}.;q=mix(q,step(.5,q),t*t*.5);
 vec3 p=mix(node(row*${A}+c,f),node(row*${A}+c+1,f),q);float k=s.z*61.;
 p.x+=t*(sin(t*4.5+k)*.016+(s.w-.5)*.05)+p.z*t*(.05*sin(t*17.+k*1.7)+.035*sin(t*31.+k*3.1));p.y+=(1.-t)*(s.w-.6)*.1*step(s.y,2.5)+p.z*t*.03*cos(t*23.+k*2.3);return p.xy;}
void main(){float t=float(gl_VertexID/2)/${STEPS - 1}.,side=float(gl_VertexID%2)*2.-1.,l=t*(.7+.3*s.w);
 vec2 p=hair(l),n=hair(l+.012)-hair(l-.012*step(.012,l)),T=normalize(n+vec2(0.,1e-5));float w=max((.0062-.0042*t)*(.6+.7*s.z),.75/cam.z);
 p+=vec2(-T.y,T.x)*w*.5*side;vt=t;vr=s.z;vT=T;vw=p;vrow=s.y;vside=side;
 vec2 q=(res*.5+vec2(0.,(cam.w-.5)*res.y)+(p-cam.xy)*cam.z)/res;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in float vt;in float vr;in vec2 vT;in vec2 vw;in float vrow;in float vside;out vec4 o;
uniform float age,lit;uniform sampler2D mask;uniform vec4 plate;uniform vec3 warm,dye;
void main(){float white=smoothstep(vr*.8,vr*.8+.2,age);vec3 dark=mix(vec3(.05,.036,.034),vec3(.115,.075,.06),fract(vr*17.)),pale=mix(vec3(.74,.71,.67),vec3(.97,.95,.9),fract(vr*23.));
 vec3 c=mix(dark,pale,white);float d=dot(vT,normalize(vec2(.42,.9))),e=dot(vT,normalize(vec2(-.62,.78)));
 float a=pow(max(0.,1.-d*d),.5),b=pow(max(0.,1.-e*e),.5);float sheen=pow(1.-a,5.)*.55+pow(1.-b,14.)*.5;
 float shade=mix(.52,1.,smoothstep(0.,.3,vt))*(vrow<.5?.62:vrow<1.5?.82:1.)*(.82+.18*(1.-abs(vside)));
 c=c*mix(1.,shade,mix(.7,.62,white))+warm*sheen*mix(.62,.09,white)*(.4+.6*fract(vr*41.));
 vec2 m=(vw-plate.xy)/plate.z+.5;float g=m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.?texture(mask,m).r:0.;g=smoothstep(.3,.62,g+(fract(vr*71.)-.5)*.16)*lit;
 c=mix(c,dye*(.72+.5*fract(vr*29.))+sheen*.1,g*.94);o=vec4(c,1.);}`;

export function createBeard() {
  const rnd = seeded(36), X = new Float32Array(G * N), Y = new Float32Array(G * N), PX = new Float32Array(G * N), PY = new Float32Array(G * N), tangle = new Float32Array(G), data = new Float32Array(G * N * 4);
  const B = { len: 1, age: 0, wide: 1, wind: .3, hand: null, lit: 0, live: false, canvas: null, tangle };
  const col = i => (i + .5) / A * 2 - 1;
  const rootLen = (a, row) => row < 3 ? B.len * (.42 + .58 * Math.cos(a * (1.3 - row * .14))) * (1 - row * .1) : Math.min(.62, B.len * .5) * (.75 + .25 * Math.abs(a));
  const aim = (a, row, t, L) => {
    if (row < 3) { const th = a * (1.3 - row * .14), rx = .61 - row * .055, ry = .7 - row * .065, x = Math.sin(th) * rx, y = -.5 + Math.cos(th) * ry; return [x * (1 + (.5 * t - .72 * t * t) * (2 - B.wide) + (B.wide - 1) * 1.6 * t * (1 - t * .5)), y + L * t]; }
    const s = Math.sign(a), q = Math.abs(a); return [s * (.015 + .2 * q + Math.sin(t * 1.5) * .2), -.2 + .05 * q + (row - 3) * .02 + t * t * L];
  };
  const settle = () => { for (let g = 0; g < G; g++) { const row = g / A | 0, a = col(g % A), L = rootLen(a, row); for (let k = 0; k < N; k++) { const i = g * N + k, p = aim(a, row, k / (N - 1), L); X[i] = PX[i] = p[0]; Y[i] = PY[i] = p[1]; } } };
  const step = time => {
    const h = B.hand;
    for (let g = 0; g < G; g++) {
      const row = g / A | 0, a = col(g % A), L = rootLen(a, row), seg = L / (N - 1);
      for (let k = 0; k < N; k++) {
        const i = g * N + k, t = k / (N - 1), [tx, ty] = aim(a, row, t, L); if (!k) { X[i] = PX[i] = tx; Y[i] = PY[i] = ty; continue; }
        const vx = (X[i] - PX[i]) * .9, vy = (Y[i] - PY[i]) * .9, soft = .05 * (1 - t) ** 2 + .009; PX[i] = X[i]; PY[i] = Y[i];
        X[i] += vx + (tx - X[i]) * soft + B.wind * t * .0011 * (Math.sin(time * .0013 + a * 2.1 + t * 2.2) + .55 * Math.sin(time * .0029 + a * 5 - t * 3) + .5); Y[i] += vy + (ty - Y[i]) * soft;
        if (h) { const dx = X[i] - h.x, dy = Y[i] - h.y, d = Math.hypot(dx, dy); if (d < h.r) { const f = 1 - d / h.r; if (h.comb) { X[i] += h.vx * f * .5; Y[i] += h.vy * f * .3; if (h.vy > 0) tangle[g] = Math.max(0, tangle[g] - h.vy * f * .1); } else { X[i] += (dx < 0 ? -1 : 1) * f * h.r * .13 + h.vx * f * .25; Y[i] += h.vy * f * .15; } } }
        const j = i - 1, ex = X[i] - X[j], ey = Y[i] - Y[j], m = Math.hypot(ex, ey) || 1e-6, f = seg * 1.06 / m; if (f < 1) { const nx = X[j] + ex * f, ny = Y[j] + ey * f; PX[i] += (nx - X[i]) * .85; PY[i] += (ny - Y[i]) * .85; X[i] = nx; Y[i] = ny; }
      }
    }
  };
  let acc = 0; settle(); B.settle = settle;
  B.tick = (dt, time) => { acc = Math.min(66, acc + dt); while (acc >= 16) { step(time); acc -= 16; } };
  B.mess = v => tangle.fill(v); B.knots = () => tangle.reduce((s, v) => s + v, 0) / G;
  B.pull = (x, f) => { for (let i = 1; i < G * N; i++) X[i] += (i % N) / N * f * Math.exp(-((X[i] - x) ** 2) * 6); };
  B.to = (v, x, y) => [v.sw / 2 + (x - v.x) * v.u, v.sh * v.mid + (y - v.y) * v.u]; B.from = (v, x, y) => [(x - v.sw / 2) / v.u + v.x, (y - v.sh * v.mid) / v.u + v.y];

  const M = document.createElement('canvas'); M.width = M.height = 512; const mg = M.getContext('2d'); let fresh = true, shape = null;
  B.form = paint => { shape = paint; mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = '#000'; mg.fillRect(0, 0, 512, 512); if (paint) { mg.setTransform(5.12, 0, 0, 5.12, 0, 0); paint(mg, '#fff'); mg.setTransform(1, 0, 0, 1, 0, 0); } fresh = true; };
  const hairs = new Float32Array(HAIRS * 4);
  for (let i = 0; i < HAIRS; i++) { const f = i / HAIRS, row = f < .3 ? 0 : f < .58 ? 1 : f < .84 ? 2 : f < .92 ? 3 : 4; let c = rnd() * (A - 1.001); if (row > 2 && c > A / 2 - 1 && c < A / 2) c += c < A / 2 - .5 ? -1 : 1; hairs.set([c, row, rnd(), rnd()], i * 4); }

  let gl, prog, U, tg, tm;
  try {
    const c = document.createElement('canvas'); gl = c.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
    if (gl && gl.createShader) {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog);
      U = Object.fromEntries(['guide', 'cam', 'res', 'px', 'age', 'lit', 'mask', 'plate', 'warm', 'dye'].map(k => [k, gl.getUniformLocation(prog, k)]));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, hairs, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1);
      const tex = f => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
      tg = tex(gl.NEAREST); tm = tex(gl.LINEAR); B.live = true; B.canvas = c; c.addEventListener('webglcontextlost', e => { e.preventDefault(); B.live = false; });
    }
  } catch (e) { console.warn('beard: 2D fallback', e.message); B.live = false; }

  let quality = 1, slow = 0, calm = 0, tries = 4, last = 0; const fixed = globalThis.location?.search.includes('quality=high');
  const pace = () => {
    const now = performance.now(), gap = now - last; last = now; if (fixed || gap > 2500) return;
    slow = gap > 40 ? slow + Math.min(10, gap / 25) : Math.max(0, slow - .4); calm = gap < 22 ? calm + 1 : 0;
    if (calm > 150 && quality < 1 && tries > 0) { calm = 0; tries--; quality = Math.min(1, quality / .72); }
    if (slow > 28) { slow = calm = 0; if (quality > .4 && gap < 400) quality *= .72; else if (gap > 110) B.live = false; }
  };
  B.render = (v, w, dpr) => {
    pace(); if (!B.live) return; const k = Math.min(dpr, 2, 2400 / Math.max(v.sw, v.sh)) * Math.max(.6, quality), W = Math.round(v.sw * k), H = Math.round(v.sh * k), c = B.canvas; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    for (let i = 0; i < G * N; i++) { data[i * 4] = X[i]; data[i * 4 + 1] = Y[i]; data[i * 4 + 2] = tangle[i / N | 0]; }
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tg); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, G, 0, gl.RGBA, gl.FLOAT, data);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tm); if (fresh) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, M); fresh = false; }
    gl.uniform1i(U.guide, 0); gl.uniform1i(U.mask, 1); gl.uniform4f(U.cam, v.x, v.y, v.u * k, v.mid); gl.uniform2f(U.res, W, H); gl.uniform1f(U.px, k); gl.uniform1f(U.age, B.age * 1.02); gl.uniform1f(U.lit, w.lit); gl.uniform4f(U.plate, w.px, w.py, w.pz, 0); gl.uniform3f(U.warm, 1, .72, .5); gl.uniform3f(U.dye, .62, .13, .08);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, STEPS * 2, HAIRS);
  };
  // Fewer, thicker hairs when there is no usable GPU.
  B.flat = (g, v, w) => {
    g.save(); g.lineCap = 'round'; const S = 5;
    for (let n = 0; n < G * S; n++) {
      const gi = n / S | 0, row = gi / A | 0, j = n % S, r = (n * .618) % 1, white = clamp((B.age * 1.02 - r * .8) / .2), f = row < 1 ? .66 : row < 2 ? .84 : 1, tone = lerp(20 + r * 22, 200 + r * 45, white) * lerp(1, f, white); if (row > 2 && j > 2) continue;
      g.strokeStyle = `rgb(${tone | 0},${tone * .95 | 0},${tone * .9 | 0})`; g.lineWidth = Math.max(1, v.u * .009); g.beginPath();
      for (let k = 0; k < N; k++) { const i = gi * N + k, t = k / (N - 1), o = (j - 2) * .012 * (1 - t * .4) + tangle[gi] * t * .05 * Math.sin(k * 1.9 + n), p = B.to(v, X[i] + o, Y[i]); if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke();
    }
    if (shape && w.lit > .01) { const [x, y] = B.to(v, w.px - w.pz / 2, w.py - w.pz / 2), s = w.pz * v.u / 100; g.globalAlpha = w.lit * .92; g.translate(x, y); g.scale(s, s); shape(g, '#9e2114'); } g.restore();
  };
  return B;
}
