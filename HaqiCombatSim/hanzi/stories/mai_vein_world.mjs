// One branching network, five bodies: hand, bare tree, leaf, river. Only the positions change.
const VS = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
// map: r = vessel, g = body silhouette, b = travelling pulse. mix weights: hand, tree, leaf, river.
const FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D map;uniform vec2 res;uniform vec4 body;uniform float k,time,cold;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
vec4 T(vec2 u,float l){return textureLod(map,u,l);}
// Wide blur without mip blocks.
vec4 S(vec2 u,float l){vec2 d=exp2(l)/res;return (T(u,l)*2.+T(u+d*vec2(.8,.3),l)+T(u+d*vec2(-.3,.8),l)+T(u+d*vec2(-.8,-.3),l)+T(u+d*vec2(.3,-.8),l))/6.;}
void main(){
 vec2 uv=vec2(q.x,1.-q.y),px=1./res,a=(uv-.5)*vec2(res.x/res.y,1.);
 float v0=T(uv,0.).r,v2=T(uv,2.5).r,v4=S(uv,4.2).r,v6=S(uv,5.6).r,g0=T(uv,.5).g,g4=T(uv,4.).g,g6=S(uv,5.4).g,p0=T(uv,1.).b,p4=S(uv,3.4).b;
 vec2 e=px*3.*k;float hx=(T(uv+vec2(e.x,0),3.).r-T(uv-vec2(e.x,0),3.).r),hy=(T(uv+vec2(0,e.y),3.).r-T(uv-vec2(0,e.y),3.).r);
 float gx=(T(uv+vec2(e.x*3.,0),5.).g-T(uv-vec2(e.x*3.,0),5.).g),gy=(T(uv+vec2(0,e.y*3.),5.).g-T(uv-vec2(0,e.y*3.),5.).g);
 float paper=fbm(a*5.)+.35*n(a*210.);
 // Hand: light passes through skin; vessels sit under it, soft.
 vec3 page=vec3(.945,.915,.865)+(paper-.65)*.035,hand=vec3(0.),tree=hand,leaf=hand,river=hand;
 float rim=clamp(1.-g4,0.,1.);
 if(body.x>.001){
 vec3 skin=mix(vec3(.985,.815,.715),vec3(.93,.50,.38),pow(rim,1.3))+(fbm(a*14.)-.5)*.045;skin+=vec3(.10,.05,.03)*clamp(-gx-gy,-1.,1.)*2.;
 skin=mix(skin,vec3(.87,.72,.60)-.10*rim-.085*pow(.5+.5*sin(a.y*150.+7.*fbm(a*vec2(7.,5.))),9.)*smoothstep(.45,.7,fbm(a*vec2(5.,9.)+3.)),cold*.8);
 skin=mix(skin,mix(vec3(.70,.10,.10),vec3(.46,.24,.36),cold*.7),clamp(v2*.72+v4*.35,0.,.86));skin+=vec3(.42,.08,.0)*p4*.7+vec3(.5,.22,.10)*p0;
 hand=mix(page*(1.-.22*g6),skin,smoothstep(.35,.65,g0));}
 // Tree: ink-dark wood on snow, sap glowing inside.
 if(body.y>.001){
 vec3 snow=vec3(.885,.91,.925)+(fbm(a*vec2(3.,9.))-.5)*.10;float sh=T(uv-vec2(.03,-.012),3.4).r;snow*=1.-.30*sh;
 vec3 bark=mix(vec3(.20,.16,.15),vec3(.44,.37,.33),clamp(.5-hx*2.4-hy*1.2,0.,1.))*(.75+.5*fbm(a*vec2(60.,14.)));
 tree=mix(snow,bark,smoothstep(.22,.55,v0));tree=mix(tree,tree*vec3(1.05,1.25,.62)+vec3(.05,.09,.0),smoothstep(.68,.95,v0));tree=mix(tree,vec3(.62,.80,.22),clamp(p4*.45,0.,.5));tree=mix(tree,vec3(.90,.98,.50),clamp(p0*1.2,0.,.95)*smoothstep(.1,.5,v0));}
 // Leaf: sun behind it, cells between raised veins.
 if(body.z>.001){
 vec2 c=a*34.,ci=floor(c);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 b=ci+vec2(x,y);vec2 r=b+vec2(h(b),h(b+7.))-c;float d=dot(r,r);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
 float cell=smoothstep(.0,.16,sqrt(d2)-sqrt(d1));vec3 blade=mix(vec3(.36,.55,.12),vec3(.74,.84,.28),clamp(fbm(a*3.+3.)*1.2,0.,1.))*(.80+.24*cell);blade*=1.-.25*rim;
 blade=mix(blade,vec3(.95,.96,.66),clamp(v0*.95+v2*.4,0.,.95));blade+=vec3(.8,.75,.2)*p4*.6+p0*vec3(.5,.45,.2);
 leaf=mix(page*vec3(.97,1.,.93)*(1.-.20*g6),blade,smoothstep(.35,.65,g0));}
 // River: ridges rise away from the water.
 if(body.w>.001){
 float vv=v4*.6+v6*1.1,ter=fbm(a*4.+9.);vec2 w=px*14.*k;float ex=S(uv+vec2(w.x,0),4.).r-S(uv-vec2(w.x,0),4.).r,ey=S(uv+vec2(0,w.y),4.).r-S(uv-vec2(0,w.y),4.).r;
 float nx=fbm(a*7.+vec2(.05,0.))-fbm(a*7.-vec2(.05,0.)),ny=fbm(a*7.+vec2(0.,.05))-fbm(a*7.-vec2(0.,.05));
 float lit=clamp(.86+(ex+ey)*1.5+(nx+ny)*.75,.34,1.25);vec3 land=mix(vec3(.80,.66,.46),vec3(.40,.58,.30),clamp(vv*2.6+ter*.35-.12,0.,1.));land=mix(land,vec3(.93,.94,.95),cold*.78)*lit;
 vec3 water=mix(vec3(.80,.90,.93),mix(vec3(.10,.42,.47),vec3(.24,.56,.62),cold),smoothstep(.55,.9,v0));river=mix(land,water*(.9+.2*n(a*vec2(90.,40.)+time*.6)),smoothstep(.18,.48,v0));river+=vec3(.35,.75,.75)*p0*.9+vec3(.10,.28,.25)*p4*.6;}
 vec3 col=(hand*body.x+tree*body.y+leaf*body.z+river*body.w)/max(.001,body.x+body.y+body.z+body.w);
 col*=1.-.26*pow(length(a*vec2(.75,1.))*1.12,2.6);o=vec4(clamp(col,0.,1.),1.);}`;

// Vessels: one capsule per segment, merged with MAX so joints never add up.
const LVS = `#version 300 es
in vec2 p;in vec4 seg;in vec3 ink;uniform vec2 res;out vec2 at;flat out vec4 s;flat out vec3 c;void main(){vec2 a=seg.xy,b=seg.zw,d=b-a;float l=max(length(d),1e-4),r=ink.x+1.;vec2 t=d/l,n=vec2(-t.y,t.x);vec2 v=mix(a-t*r,b+t*r,p.x*.5+.5)+n*p.y*r;at=v;s=seg;c=ink;gl_Position=vec4(v/res*2.-1.,0.,1.);}`;
const LFS = `#version 300 es
precision highp float;in vec2 at;flat in vec4 s;flat in vec3 c;out vec4 o;void main(){vec2 d=s.zw-s.xy,q=at-s.xy;float h=clamp(dot(q,d)/max(dot(d,d),1e-4),0.,1.),a=clamp(c.x+.5-length(q-d*h),0.,1.)*min(1.,c.x*2.);o=vec4(c.y*a,0.,c.z*a,1.);}`;
const CFS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D map;void main(){o=texture(map,q);}`;

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const BODIES = ['hand', 'tree', 'leaf', 'river'];

// Main limbs as [root, bend, tip]; every body has the same five.
const LIMB = {
  hand: [[[0, .62], [-.34, .40], [-.60, -.02]], [[0, .60], [-.24, .08], [-.30, -.66]], [[0, .60], [-.02, 0], [-.03, -.80]], [[0, .60], [.19, .08], [.24, -.68]], [[0, .62], [.34, .22], [.47, -.38]]],
  tree: [[[0, .52], [-.30, .22], [-.92, -.02]], [[0, .40], [-.22, -.12], [-.60, -.66]], [[0, .52], [.05, -.10], [.02, -.86]], [[0, .30], [.26, -.16], [.62, -.60]], [[0, .46], [.36, .16], [.94, -.10]]],
  leaf: [[[0, .50], [-.34, .44], [-.70, .32]], [[0, .50], [-.34, .12], [-.62, -.34]], [[0, .50], [.01, -.10], [0, -.86]], [[0, .50], [.34, .12], [.62, -.34]], [[0, .50], [.34, .44], [.70, .32]]],
  river: [[[-.02, .55], [-.55, .50], [-1.15, .10]], [[.02, .34], [-.42, .02], [-.72, -.72]], [[0, .60], [.18, -.05], [-.08, -.90]], [[.08, .20], [.40, -.10], [.62, -.78]], [[.02, .48], [.56, .42], [1.18, -.02]]],
};
const TWIG = { hand: [.10, .55, .9], tree: [.42, .62, .75], leaf: [.34, .80, .4], river: [.42, .85, 1.3] }; // length, angle, wander
const bez = ([a, b, c], t) => [0, 1].map(i => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * b[i] + t * t * c[i]);

// Lines share one topology; `at` is the distance from the heart, so a pulse travels the same way in each body.
function grow() {
  const lines = [], N = 13;
  const twig = (parent, idx, side, level, key, frac) => {
    const line = { level, parent, idx, w: level === 1 ? .34 * (1 - frac * .55) : .17, at: [], pos: {} }, M = level === 1 ? 8 : 5;
    for (const b of BODIES) { const P = parent.pos[b], p0 = P[idx], p1 = P[Math.max(0, idx - 1)], [len, ang, wander] = TWIG[b], a0 = Math.atan2(p0[1] - p1[1], p0[0] - p1[0]) + side * ang * (.85 + .3 * rnd(key)); const L = len * (level === 1 ? 1 - .72 * frac : .34) * (.75 + .5 * rnd(key + 1)) * (parent.limb === 2 || b !== 'river' ? 1 : .8); let [x, y] = p0, a = a0; line.pos[b] = [[x, y]]; for (let i = 1; i < M; i++) { a += -side * ang * .07 + (rnd(key * 3 + i) - .5) * wander * .7; x += Math.cos(a) * L / M; y += Math.sin(a) * L / M; line.pos[b].push([x, y]); } }
    for (let i = 0; i < M; i++) line.at.push(parent.at[idx] + i * (level === 1 ? .045 : .03)); lines.push(line);
    if (level === 1) for (let i = 2; i < M; i++) twig(line, i, i % 2 ? 1 : -1, 2, key * 7 + i, i / M);
  };
  for (let m = 0; m < 5; m++) {
    const line = { level: 0, limb: m, w: 1, at: [], pos: {} }; for (const b of BODIES) line.pos[b] = Array.from({ length: N }, (_, i) => { const t = i / (N - 1), p = bez(LIMB[b][m], t), j = { hand: .010, tree: .030, leaf: .004, river: .075 }[b] * Math.sin(t * Math.PI); return [p[0] + j * Math.sin(t * 9 + m * 2), p[1] + j * .6 * Math.cos(t * 11 + m)]; });
    for (let i = 0; i < N; i++) line.at.push(i / (N - 1)); lines.push(line); for (let i = 2; i < N; i++) for (const s of [1, -1]) if (rnd(m * 50 + i * 3 + s) > .12) twig(line, i, s, 1, m * 100 + i * 5 + s, i / N);
  }
  const root = { level: 0, w: 1.35, at: [-.34, -.17, 0], pos: { hand: [[0, 1.5], [0, 1], [0, .60]], tree: [[0, 1.02], [.01, .76], [0, .50]], leaf: [[.05, 1.02], [.03, .76], [0, .50]], river: [[.10, 1.5], [-.10, .92], [0, .58]] } }; lines.push(root);
  return lines;
}

export function createVeins() {
  const map = document.createElement('canvas'), g = map.getContext('2d'), lines = grow(), B = { map, live: false, canvas: null, lines, count: 0, segments: new Float32Array(7 * lines.reduce((n, l) => n + l.at.length, 0)) };
  const scratch = document.createElement('canvas'), tint = document.createElement('canvas');
  let gl, U;
  try {
    const c = document.createElement('canvas'); gl = c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (gl && gl.createShader) {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const program = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'seg'); gl.bindAttribLocation(p, 2, 'ink'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
      const p = program(VS, FS), line = program(LVS, LFS), copy = program(VS, CFS);
      U = Object.fromEntries(['res', 'body', 'k', 'time', 'cold'].map(n => [n, gl.getUniformLocation(p, n)]));
      const array = (loc, size, data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); if (loc !== null) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); } return b; };
      const tex = mip => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [n, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, v); return t; };
      const full = gl.createVertexArray(); gl.bindVertexArray(full); array(0, 2, new Float32Array([-1, -1, 3, -1, -1, 3]));
      const quads = gl.createVertexArray(); gl.bindVertexArray(quads); array(0, 2, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])); const inst = array(null); for (const [loc, size, off] of [[1, 4, 0], [2, 3, 16]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 28, off); gl.vertexAttribDivisor(loc, 1); }
      const shapes = tex(false), veins = tex(true), fbo = gl.createFramebuffer(); let W = 0, H = 0;
      B.compose = () => {
        const { width: w, height: h } = map; if (w !== W || h !== H) { W = w; H = h; gl.bindTexture(gl.TEXTURE_2D, veins); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, veins, 0); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, shapes); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map); gl.useProgram(copy); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (B.count) { gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.useProgram(line); gl.uniform2f(gl.getUniformLocation(line, 'res'), W, H); gl.bindVertexArray(quads); gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, B.segments.subarray(0, B.count * 7), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, B.count); gl.disable(gl.BLEND); }
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, veins); gl.generateMipmap(gl.TEXTURE_2D); gl.useProgram(p); gl.bindVertexArray(full);
      };
      B.live = true; B.canvas = c; c.addEventListener('webglcontextlost', e => { e.preventDefault(); B.live = false; });
    }
  } catch (e) { console.warn('veins: 2D fallback', e.message); B.live = false; }

  let quality = 1, slow = 0, last = 0;
  B.auto = !/quality=high/.test(globalThis.location?.search || '');
  B.begin = (sw, sh, dpr) => { B.count = 0; const k = B.k = Math.min(dpr, 2) * quality, W = Math.max(1, Math.round(sw * k)), H = Math.max(1, Math.round(sh * k)); if (map.width !== W || map.height !== H) { map.width = W; map.height = H; } g.setTransform(k, 0, 0, k, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, sw, sh); return g; };
  const spot = (w, line, i) => { let x = 0, y = 0; for (let b = 0; b < 4; b++) if (w[b]) { const p = line.pos[BODIES[b]][i]; x += p[0] * w[b]; y += p[1] * w[b]; } return [x, y]; };
  B.spot = spot;
  // body: weights that sum to 1. fill: how far from the heart the vessels have filled. pulses: distances of travelling beats.
  B.paint = (body, { fill = 2, pulses = [], thin = 1, fade = 1 } = {}) => {
    g.save(); g.globalAlpha = fade; g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
    const [hand, , leaf] = body, limbs = lines.filter(l => l.limb !== undefined);
    if (hand + leaf > .01) { const t = scratch; t.width = map.width; t.height = map.height; const s = t.getContext('2d'); s.setTransform(g.getTransform()); s.lineCap = s.lineJoin = 'round'; s.fillStyle = s.strokeStyle = `rgb(0,${Math.round(255 * clamp((hand + leaf) * 1.4))},0)`;
      if (hand >= leaf) { limbs.forEach((l, m) => { const P = l.pos.hand.map((_, i) => spot(body, l, i)); for (let i = 1; i < P.length; i++) { s.lineWidth = (m ? .205 : .225) - .055 * i / P.length; s.beginPath(); s.moveTo(...P[i - 1]); s.lineTo(...P[i]); s.stroke(); } }); s.beginPath(); s.moveTo(-.22, 1.5); s.bezierCurveTo(-.22, .9, -.24, .75, -.31, .50); s.bezierCurveTo(-.40, .25, -.36, .02, -.30, -.12); s.lineTo(.30, -.12); s.bezierCurveTo(.40, .1, .38, .4, .26, .66); s.bezierCurveTo(.22, .8, .22, 1, .22, 1.5); s.fill(); }
      else limbs.forEach((l, m) => { const P = l.pos.leaf.map((_, i) => spot(body, l, i)), n = P.length, wide = [.17, .25, .27, .25, .17][m], side = q => P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = i / (n - 1), w = wide * Math.sin(Math.PI * clamp(u * .82 + .18)) ** .8 * (i % 2 ? 1.12 : .80); return [p[0] - q * (b[1] - a[1]) / h * w, p[1] + q * (b[0] - a[0]) / h * w]; }); s.beginPath(); [...side(1), P[n - 1], ...side(-1).reverse()].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); s.closePath(); s.fill(); });
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = fade; g.drawImage(t, 0, 0); g.restore(); }
    const base = body[0] * .026 + body[1] * .060 + body[2] * .017 + body[3] * .034;
    const m = g.getTransform(), dry = .16 * (body[0] + body[2]) + .60 * body[1] + .46 * body[3];
    for (const l of lines) {
      if (!B.live && l.level > 1) continue; const P = l.at.map((_, i) => spot(body, l, i)), n = P.length;
      for (let i = 1; i < n; i++) {
        const at = (l.at[i] + l.at[i - 1]) / 2, near = Math.min(1, pulses.reduce((s, p) => s + Math.exp(-(((at - p) / .085) ** 2)), 0)) * (l.level ? 1 - .85 * body[0] : 1), on = clamp((fill - at) * 9, dry, 1) * fade, taper = l.level === 0 ? 1.15 - .8 * clamp(at) : 1 - .6 * i / n, width = Math.max(.0022, base * l.w * taper * thin * (1 + near * .55)), [a, b] = [P[i - 1], P[i]];
        if (B.live) B.segments.set([m.a * a[0] + m.e, m.d * a[1] + m.f, m.a * b[0] + m.e, m.d * b[1] + m.f, m.a * width / 2, on, near * fade], B.count++ * 7);
        else { g.strokeStyle = `rgb(${Math.round(255 * on)},0,${Math.round(255 * near)})`; g.lineWidth = width; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
      }
    }
    g.restore();
  };
  B.render = ({ body, cold = 0 }, time) => {
    if (B.auto && last) { const d = performance.now() - last; if (d < 2000) slow = d > 42 ? slow + (d > 150 ? 8 : 1) : Math.max(0, slow - 2); if (slow > 40) { slow = 0; if (quality > .5 && d < 150) quality *= .8; else B.live = false; } } last = performance.now();
    const c = B.canvas; if (c.width !== map.width || c.height !== map.height) { c.width = map.width; c.height = map.height; } B.compose(); gl.viewport(0, 0, c.width, c.height);
    gl.uniform2f(U.res, c.width, c.height); gl.uniform4f(U.body, ...body); gl.uniform1f(U.k, B.k); gl.uniform1f(U.time, time); gl.uniform1f(U.cold, cold); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // Without WebGL: flat paper cut-outs from the same map, read back per channel by blending.
  const INK = [['#f0e8d9', '#f0b79f', '#a52a22'], ['#e4eaee', '#e4eaee', '#4a3a34'], ['#eef0dd', '#8fb544', '#eef2c0'], ['#cdb184', '#cdb184', '#1f7078']];
  const mix = (body, i) => '#' + [1, 3, 5].map(j => Math.round(body.reduce((s, w, b) => s + w * parseInt(INK[b][i].slice(j, j + 2), 16), 0)).toString(16).padStart(2, '0')).join('');
  B.flat = (t, sw, sh, body, cold) => {
    const W = map.width, H = map.height; if (tint.width !== W || tint.height !== H) { tint.width = W; tint.height = H; } const a = tint.getContext('2d'), stamp = scratch, s = stamp.getContext('2d'); stamp.width = W; stamp.height = H;
    t.fillStyle = mix(body, 0); t.fillRect(0, 0, sw, sh); a.setTransform(1, 0, 0, 1, 0, 0);
    // colour * channel, then lay over paper as paper * (1 - channel) + colour * channel.
    for (const [channel, ink] of [['#00ff00', mix(body, 1)], ['#ff0000', mix(body, 2)], ['#0000ff', '#ffd98a']]) {
      a.globalCompositeOperation = 'copy'; a.drawImage(map, 0, 0); a.globalCompositeOperation = 'multiply'; a.fillStyle = channel; a.fillRect(0, 0, W, H); a.globalCompositeOperation = 'saturation'; a.fillStyle = '#808080'; a.fillRect(0, 0, W, H); a.globalCompositeOperation = 'color-dodge'; a.fillStyle = channel === '#00ff00' ? '#696969' : channel === '#ff0000' ? '#b3b3b3' : '#e3e3e3'; a.fillRect(0, 0, W, H);
      s.globalCompositeOperation = 'copy'; s.drawImage(tint, 0, 0); s.globalCompositeOperation = 'difference'; s.fillStyle = '#fff'; s.fillRect(0, 0, W, H);
      a.globalCompositeOperation = 'multiply'; a.fillStyle = ink; a.fillRect(0, 0, W, H); t.save(); t.globalCompositeOperation = 'multiply'; t.drawImage(stamp, 0, 0, sw, sh); t.globalCompositeOperation = 'lighter'; t.drawImage(tint, 0, 0, sw, sh); t.restore();
    }
    if (cold > .01) { t.save(); t.globalAlpha = cold * .35; t.fillStyle = '#e6ebf0'; t.fillRect(0, 0, sw, sh); t.restore(); }
  };
  return B;
}
