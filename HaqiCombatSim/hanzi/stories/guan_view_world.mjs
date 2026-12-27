// 3D world of 观: ink stones whose outlines meet at exactly one viewpoint.
// Every vertex slides along its own sight line from EYE, so depth can change freely
// (scatter, breathe, gather) without ever altering the silhouette seen from EYE.
const THREE_CDN = 'https://cdn.keepwork.com/keepwork/cdn/vendor/three/three.module.js';
const SIZE = 6, CY = 2.72, DIST = 17;
export const EYE = [0, 0.55, DIST];
export const CENTER = [0, CY, 0];
export const RADIUS = Math.hypot(EYE[1] - CY, DIST);
export const PITCH0 = Math.asin((EYE[1] - CY) / RADIUS);
// The moon stands directly behind the completed character.
export const MOON = { dir: [0.006, 0.132, -1], r: 0.166 };
export const plane = (x, y) => [(x - 512) / 1024 * SIZE, (y - 388) / 1024 * SIZE + CY];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = t => { const u = clamp(t); return u * u * (3 - 2 * u); };
function rng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function outline(d) {
  const n = d.match(/[MLQCZ]|-?\d+(?:\.\d+)?/g), out = [];
  let i = 0, x = 0, y = 0;
  while (i < n.length) {
    const c = n[i++];
    if (c === 'Z') break;
    const count = { M: 2, L: 2, Q: 4, C: 6 }[c], a = n.slice(i, i += count).map(Number);
    if (count === 2) out.push([a[0], a[1]]);
    else for (let k = 1; k <= 7; k++) {
      const t = k / 7, u = 1 - t;
      out.push(count === 4
        ? [u * u * x + 2 * u * t * a[0] + t * t * a[2], u * u * y + 2 * u * t * a[1] + t * t * a[3]]
        : [u ** 3 * x + 3 * u * u * t * a[0] + 3 * u * t * t * a[2] + t ** 3 * a[4],
          u ** 3 * y + 3 * u * u * t * a[1] + 3 * u * t * t * a[3] + t ** 3 * a[5]]);
    }
    x = a[count - 2]; y = a[count - 1];
  }
  return out.filter((p, k) => { const q = out[(k + 1) % out.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 2; })
    .map(p => plane(...p));
}

// Voronoi shards partition each stroke exactly: no gap and no overlap from EYE.
export function createShards(strokes, medians) {
  const rand = rng(20261227), shards = [];
  strokes.forEach((d, stroke) => {
    const poly = outline(d), m = medians[stroke].map(p => plane(...p));
    const len = [0];
    for (let i = 1; i < m.length; i++) len.push(len[i - 1] + Math.hypot(m[i][0] - m[i - 1][0], m[i][1] - m[i - 1][1]));
    const total = len.at(-1), count = clamp(Math.round(total / 0.95), 2, 7), seeds = [];
    for (let k = 0; k < count; k++) {
      const at = total * (k + 0.5 + (rand() - 0.5) * 0.4) / count;
      let i = 1;
      while (i < len.length - 1 && len[i] < at) i++;
      const t = (at - len[i - 1]) / (len[i] - len[i - 1]);
      seeds.push([m[i - 1][0] + (m[i][0] - m[i - 1][0]) * t + (rand() - 0.5) * 0.3,
        m[i - 1][1] + (m[i][1] - m[i - 1][1]) * t + (rand() - 0.5) * 0.3]);
    }
    seeds.forEach((s, k) => {
      const cuts = seeds.filter((_, j) => j !== k).map(o => {
        const nx = o[0] - s[0], ny = o[1] - s[1], l = Math.hypot(nx, ny);
        return [nx / l, ny / l, (nx * (o[0] + s[0]) + ny * (o[1] + s[1])) / 2 / l];
      });
      let p = poly;
      for (const [nx, ny, c] of cuts) {
        const next = [];
        for (let i = 0; i < p.length; i++) {
          const a = p[i], b = p[(i + 1) % p.length], u = a[0] * nx + a[1] * ny - c, v = b[0] * nx + b[1] * ny - c;
          if (u <= 0) next.push(a);
          if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const t = u / (u - v); next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
        }
        p = next;
      }
      if (p.length > 2) shards.push({ stroke, poly: p, cuts, seed: rand() * 100 });
    });
  });
  // Stratified depth: neighbours land far apart, so the side view stays a range of peaks.
  const n = shards.length;
  shards.forEach((s, i) => {
    s.depth = -7.4 + 12.6 * (((i * 0.618034 + 0.21) % 1) * 0.86 + rand() * 0.14);
    s.thick = 0.55 + rand() * 1.15;
    s.order = i / n;
  });
  return shards;
}

function buildGeometry(THREE, shards) {
  const pos = [], info = [], extra = [];
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  };
  for (const s of shards) {
    const edges = s.poly;
    const rim = (x, y) => {
      let best = 9;
      for (let i = 0; i < edges.length; i++) {
        const a = edges[i], b = edges[(i + 1) % edges.length], dx = b[0] - a[0], dy = b[1] - a[1];
        const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1));
        best = Math.min(best, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
      }
      return best;
    };
    let tris = THREE.ShapeUtils.triangulateShape(edges.map(p => new THREE.Vector2(...p)), [])
      .map(t => t.map(i => edges[i]));
    for (let pass = 0; pass < 6; pass++) {
      const next = [];
      for (const t of tris) {
        const l = [0, 1, 2].map(i => Math.hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1]));
        const i = l.indexOf(Math.max(...l));
        if (l[i] < 0.3) { next.push(t); continue; }
        const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        next.push([a, m, c], [m, b, c]);
      }
      tris = next;
    }
    const heights = new Map();
    const depth = (p, side) => {
      const key = p[0].toFixed(4) + ',' + p[1].toFixed(4) + side;
      if (!heights.has(key)) {
        const r = smooth(rim(p[0], p[1]) / 0.26), k = side > 0 ? 0 : 40;
        heights.set(key, side * s.thick * (0.16 + 0.34 * r + 1.25 * noise(p[0] * 1.9 + s.seed + k, p[1] * 1.9) * (0.3 + 0.7 * r)
          + 0.12 * noise(p[0] * 5 + k, p[1] * 5 + s.seed)));
      }
      return heights.get(key);
    };
    const put = (p, z) => {
      pos.push(p[0], p[1], z);
      let seam = 9;
      for (const [nx, ny, c] of s.cuts) seam = Math.min(seam, c - p[0] * nx - p[1] * ny);
      info.push(s.depth, seam, s.stroke, s.seed);
      extra.push(s.order);
    };
    for (const t of tris) {
      for (const p of t) put(p, depth(p, 1));
      for (const p of [t[0], t[2], t[1]]) put(p, depth(p, -1));
    }
    const step = [];
    edges.forEach((a, i) => {
      const b = edges[(i + 1) % edges.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.3));
      for (let k = 0; k < n; k++) step.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    });
    step.forEach((a, i) => {
      const b = step[(i + 1) % step.length], c = depth(a, 1), d = depth(b, 1), e = depth(a, -1), f = depth(b, -1);
      put(a, c); put(b, f); put(b, d); put(a, c); put(a, e); put(b, f);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 4));
  g.setAttribute('aOrder', new THREE.Float32BufferAttribute(extra, 1));
  return g;
}

// A small heron in flight: folded neck, trailing legs, two-jointed wings.
function buildHerons(THREE, count) {
  const pos = [], fly = [], rand = rng(77);
  for (let k = 0; k < count; k++) {
    const row = [-k * 1.55 - rand() * 0.5, (k % 2 ? 1 : -1) * k * 0.32 + rand() * 0.3, -k * 0.6], phase = rand() * 6, s = 0.92 - k * 0.05;
    const tri = (...p) => p.forEach(([x, y, z, flap = 0]) => { pos.push(x * s, y * s, z * s); fly.push(row[0], row[1], row[2], phase, flap); });
    const quad = (a, b, c, d) => tri(a, b, c, a, c, d);
    for (const z of [-0.05, 0.05]) {
      tri([0.42, 0.06, 0], [-0.4, 0.02, 0], [0, -0.1, z]);
      tri([0.42, 0.06, 0], [-0.4, 0.02, 0], [0.02, 0.12, z]);
    }
    quad([0.36, 0.1, 0], [0.58, 0.02, 0], [0.62, 0.1, 0], [0.4, 0.17, 0]);
    quad([0.55, 0.03, 0], [0.7, 0.13, 0], [0.68, 0.2, 0], [0.52, 0.12, 0]);
    tri([0.66, 0.2, 0], [0.7, 0.12, 0], [1, 0.12, 0]);
    quad([-0.34, 0.02, 0], [-0.98, -0.05, 0], [-0.98, -0.02, 0], [-0.34, 0.06, 0]);
    for (const w of [-1, 1]) {
      quad([0.24, 0.06, 0.03 * w, 0], [0.3, 0.06, 0.62 * w, 0.62], [-0.2, 0.06, 0.6 * w, 0.62], [-0.26, 0.06, 0.03 * w, 0]);
      quad([0.3, 0.06, 0.62 * w, 0.62], [0.02, 0.06, 1.36 * w, 1.36], [-0.2, 0.06, 1.2 * w, 1.2], [-0.2, 0.06, 0.6 * w, 0.62]);
      tri([-0.2, 0.06, 1.2 * w, 1.2], [-0.34, 0.06, 0.86 * w, 0.9], [-0.2, 0.06, 0.6 * w, 0.62]);
    }
  }
  const g = new THREE.BufferGeometry(), a = new Float32Array(pos.length / 3 * 4), b = new Float32Array(pos.length / 3);
  for (let i = 0; i < b.length; i++) { for (let j = 0; j < 4; j++) a[i * 4 + j] = fly[i * 5 + j]; b[i] = fly[i * 5 + 4]; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aFly', new THREE.BufferAttribute(a, 4));
  g.setAttribute('aFlap', new THREE.BufferAttribute(b, 1));
  return g;
}

const COMMON = `
precision highp float;
uniform float uTime, uNight, uWarm, uFlip, uMoonA;
uniform vec3 uCam, uSun, uMoon;
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }
vec3 mistCol(){ return mix(mix(vec3(.875,.835,.745),vec3(.93,.80,.655),uWarm), vec3(.105,.122,.150), uNight); }
// Azimuth folded back on itself: continuous all the way round.
float turn(vec3 d){ return abs(mod(atan(d.x,-d.z)-2.+3.14159265,6.2831853)-3.14159265); }
vec3 sky(vec3 d){
  float el = d.y, moonD = acos(clamp(dot(d,uMoon),-1.,1.)), sunD = acos(clamp(dot(d,uSun),-1.,1.));
  vec3 mist = mistCol();
  vec3 zen = mix(mix(vec3(.70,.665,.585),vec3(.66,.60,.54),uWarm), vec3(.008,.013,.026), uNight);
  vec3 c = mix(mist, zen, smoothstep(.0,.62,el));
  float cl = fbm(vec2(turn(d)*2.2, el*7.) + vec2(uTime*.006,0.));
  c += (cl-.5)*mix(.09,.022,uNight)*smoothstep(.02,.3,el);
  // stars, moon, vermilion sun
  if(uNight>.01){
    vec2 q = vec2(atan(d.x,-d.z)*46., el*52.); vec2 id=floor(q); float r=h21(id);
    vec2 o=vec2(h21(id+7.1),h21(id+3.3))*.7+.15; float dd=length(fract(q)-o);
    float tw=.65+.35*sin(uTime*(.6+r*1.6)+r*60.);
    c += vec3(1.,.93,.82)*smoothstep(.085*(.4+r),.0,dd)*step(.62,r)*tw*uNight*smoothstep(.05,.3,el)*1.25;
    float disc = smoothstep(.1665,.1645,moonD), sea = fbm(d.xy*17.+4.);
    c += uNight*uMoonA*vec3(.62,.56,.45)*(exp(-max(moonD-.15,0.)*5.5)*.20+exp(-max(moonD-.16,0.)*26.)*.20);
    c = mix(c, vec3(.985,.915,.775)*(.80+.30*sea), disc*uNight*uMoonA);
  }
  float day = 1.-uNight;
  c += day*vec3(.32,.15,.05)*exp(-sunD*7.)*(.32+.7*uWarm);
  c = mix(c, vec3(.70,.19,.115), smoothstep(.0312,.0300,sunD)*day*day*(.9-.25*smoothstep(uSun.y+.01,uSun.y-.03,el)));
  // The moonlit gap in the ranges keeps the lower strokes readable.
  vec2 md = normalize(uMoon.xz); float open = smoothstep(.985,.90,dot(normalize(d.xz+1e-5),md));
  // far ranges, washed out by mist at every foot
  vec2 az = normalize(d.xz+1e-5);
  for(int i=0;i<4;i++){
    float k=float(i), h=(.100-.020*k)*mix(1.,.10+.5*open,uNight)*(.25+1.35*pow(fbm(az*(2.1+k*1.25)+k*9.7),1.35)*1.55);
    vec3 ink = mix(mix(vec3(.62,.60,.545),vec3(.24,.245,.24),k/3.), mix(vec3(.075,.090,.118),vec3(.020,.026,.036),k/3.), uNight);
    float edge = smoothstep(h+.0025,h-.0025,el);
    float veil = smoothstep(h*.05,h*1.02,el);
    float tex = .5+.5*vn(vec2(turn(d)*70.,(el-h)*60.+k*8.));
    c = mix(c, mix(mist, ink, veil*(.62+.2*tex)*(.42+.19*k)), edge);
  }
  float low = fbm(vec2(turn(d)*3.+uTime*.012, el*16.));
  return mix(c, mist, smoothstep(.07,.0,el-.045*low)*mix(.92,.62*open,uNight));
}`;

const QUAD = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }';

const BACK = COMMON + `
varying vec2 vUv;
uniform mat4 uInv; uniform sampler2D tMirror; uniform float uCalm; uniform vec4 uTap[4];
vec2 ripple(vec2 p, float dist){
  vec2 n = vec2(0.); float amp = (1.-uCalm)*.05+.0025;
  float t=uTime*.55;
  for(int i=0;i<3;i++){ float f=1.1+float(i)*1.35; vec2 q=p*f+vec2(t*(.6+.2*float(i)),-t*.42)+float(i)*7.;
    float e=.09; float a=vn(q); n += vec2(vn(q+vec2(e,0.))-a, vn(q+vec2(0.,e))-a)/e*amp/(1.+float(i)*.5); }
  for(int i=0;i<4;i++){ vec4 k=uTap[i]; if(k.w<=0.) continue; vec2 v=p-k.xy; float r=length(v)+1e-4, w=r-k.z*2.1;
    n += v/r*sin(w*7.)*exp(-w*w*1.6)*k.w*.11*exp(-k.z*.55); }
  return n/(1.+dist*.045);
}
void main(){
  vec4 far = uInv*vec4(vUv*2.-1.,1.,1.); vec3 d = normalize(far.xyz/far.w-uCam);
  if(uFlip>.5){ d.y=-d.y; gl_FragColor=vec4(sky(vec3(d.x,max(d.y,.0),d.z)),1.); return; }
  if(d.y>=0.){ gl_FragColor=vec4(sky(d),1.); return; }
  float t=-uCam.y/d.y; vec3 p=uCam+d*t; vec2 n=ripple(p.xz,t);
  vec2 uv=vUv+vec2(n.x*.32,n.y*.95)*(.35+.65*smoothstep(0.,14.,t));
  vec3 re=texture2D(tMirror,clamp(uv,.002,.998)).rgb;
  float fr=.36+.64*pow(1.-clamp(-d.y+n.y*.6,0.,1.),3.);
  vec3 deep=mix(mix(vec3(.40,.395,.36),vec3(.40,.33,.27),uWarm),vec3(.007,.011,.018),uNight);
  vec3 c=mix(deep,re,fr);
  c += (n.x*.8+n.y*1.1)*mix(vec3(.30,.27,.22),vec3(.10,.11,.13),uNight);
  float fog=1.-exp(-t*t*.00042);
  float drift=smoothstep(.42,.78,fbm(p.xz*.12+vec2(uTime*.035,0.)))*smoothstep(4.,22.,t);
  c=mix(c,mistCol(),clamp(max(fog,drift*mix(.55,.35,uNight)),0.,1.));
  gl_FragColor=vec4(c,1.);
}`;

const STONE_V = `
attribute vec4 aInfo; attribute float aOrder;
uniform vec3 uEye; uniform float uGather, uTime, uFlip, uRise;
varying vec3 vW; varying vec4 vI; varying vec3 vL;
void main(){
  float b = aInfo.x*(1.-uGather) + sin(uTime*.32+aInfo.w)*.16*(1.-uGather);
  float z = b + position.z*mix(1.,.62,uGather);
  float s = 1.-z/uEye.z;
  vec3 w = uEye + (vec3(position.xy,0.)-uEye)*s;
  w.y -= (1.-smoothstep(aOrder*.6,aOrder*.6+.4,uRise))*9.;
  vL = vec3(position.xy, position.z); vW = w; vI = aInfo;
  w.y *= uFlip>.5 ? -1. : 1.;
  gl_Position = projectionMatrix*viewMatrix*vec4(w,1.);
}`;

const STONE_F = COMMON + `
uniform float uGather, uGold, uGlow[6], uVis[6], uSolid;
varying vec3 vW; varying vec4 vI; varying vec3 vL;
float rock(vec3 p){ return fbm(p.xy*1.7+p.z*.9)+.55*vn(vec2(p.x*7.+p.z*5.,p.y*2.2)); }
void main(){
  if(vW.y<0.) discard;
  int st=int(vI.z+.5); float glow=0., vis=1.;
  for(int i=0;i<6;i++) if(i==st){ glow=uGlow[i]; vis=uVis[i]; }
  float grain=vis<.999 ? vn(vL.xy*4.5+vI.w)*.62+vn(vL.xy*38.)*.38 : 0.;
  if(vis<.999 && (vis<.001 || grain>vis*1.05)) discard;
  vec3 v=uCam-vW; float dist=length(v); v/=dist;
  vec3 g=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(g,v)<0.) g=-g;
  if(uFlip>.5) g=normalize(g);
  vec3 q=vL*1.4+vI.w; float e=.035, r0=rock(q);
  vec3 bump=vec3(rock(q+vec3(e,0,0))-r0,rock(q+vec3(0,e,0))-r0,rock(q+vec3(0,0,e))-r0)/e;
  vec3 n=normalize(g-bump*.17);
  vec3 L=normalize(mix(uSun+vec3(-.7,.75,.25),uMoon+vec3(.15,.55,0.),uNight));
  float lit=max(dot(n,L),0.), up=n.y*.5+.5, fres=pow(1.-max(dot(n,v),0.),4.);
  vec3 h=normalize(L+v); float spec=pow(max(dot(n,h),0.),46.);
  vec3 mist=mistCol();
  vec3 ink=mix(vec3(.050,.050,.052),vec3(.012,.014,.019),uNight);
  vec3 c=ink*(.55+.9*r0*.6);
  c += mix(vec3(.24,.22,.185),vec3(.085,.092,.11),uNight)*lit*(.55+.75*r0);
  c += mist*up*mix(.055,.10,uNight);
  c += mix(vec3(.62,.57,.48),vec3(.42,.42,.44),uNight)*fres*.34;
  c += mix(vec3(.55,.50,.42),vec3(.62,.60,.56),uNight)*spec*.55;
  c *= mix(1.,.42,uSolid*(1.-uNight));
  float vein=smoothstep(.052,.012,vI.y+(vn(vL.xy*11.+vI.w)-.5)*.045);
  float hair=smoothstep(.022,.0,abs(fbm(vL.xy*1.9+vI.w)-.47))*.28;
  float a=vein*max(uGold,glow)+hair*max(uGold*.35,glow);
  c += vec3(1.28,.90,.40)*a*(.75+.5*vn(vL.xy*5.+uTime*.35))*mix(1.05,1.25,uNight);
  c += vec3(.95,.60,.24)*glow*(.035+.30*fres);
  c += vec3(1.3,.85,.35)*step(.001,grain)*smoothstep(vis*1.05-.07,vis*1.05,grain)*.8;
  float hf=exp(-max(vW.y,0.)*.75)*.62*smoothstep(.25,.72,fbm(vW.xz*.35+vec2(uTime*.05,0.))+.18);
  float df=1.-exp(-max(dist-9.,0.)*max(dist-9.,0.)*.00115);
  c=mix(c,mist,clamp(max(hf*mix(1.,.45,uGather),df*mix(1.,.6,uNight)*mix(1.,.55,uGather)),0.,.96));
  gl_FragColor=vec4(c,1.);
}`;

const BIRD_V = `
attribute vec4 aFly; attribute float aFlap;
uniform float uTime, uBird, uFlip; uniform vec3 uFrom, uTo;
varying vec3 vW;
void main(){
  float beat=sin(uTime*3.4+aFly.w), f=aFlap;
  vec3 p=position; p.y+=f*(beat*.42+.12)-max(f-.62,0.)*(beat*.5-.1); p.z*=1.-.12*abs(beat)*f;
  p.y+=-beat*.06;
  vec3 dir=normalize(uTo-uFrom), side=normalize(cross(dir,vec3(0,1,0))), up=vec3(0,1,0);
  vec3 o=mix(uFrom,uTo,uBird)+dir*aFly.x+up*(aFly.y+sin(uBird*7.+aFly.w)*.35)+side*aFly.z;
  vec3 w=o+(dir*p.x+up*p.y+side*p.z)*1.02;
  vW=w; w.y*=uFlip>.5?-1.:1.;
  gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const BIRD_F = COMMON + `
varying vec3 vW; uniform float uBirdA;
void main(){ float d=length(uCam-vW); vec3 c=mix(vec3(.10,.10,.105),vec3(.13,.135,.15),uNight);
  if(uBirdA<.01) discard;
  gl_FragColor=vec4(mix(mistCol(),c,uBirdA*exp(-d*.006)),1.); }`;

const BLUR = `precision highp float; varying vec2 vUv; uniform sampler2D tA; uniform vec2 uStep; uniform float uCut;
void main(){ vec3 s=vec3(0.); float w=0.;
  for(int i=-5;i<=5;i++){ float g=exp(-float(i*i)/11.); vec3 c=texture2D(tA,vUv+uStep*float(i)).rgb;
    if(uCut>0.){ float l=max(max(c.r,c.g),c.b), gold=max(c.r-c.b*1.35,0.); c*=smoothstep(uCut,uCut+.35,l)*.55+smoothstep(.22,.7,gold)*.8; }
    s+=c*g; w+=g; } gl_FragColor=vec4(s/w,1.); }`;
const FINAL = COMMON + `
varying vec2 vUv; uniform sampler2D tA, tB; uniform float uDim, uVeil;
void main(){
  vec2 p=vUv-.5; vec3 c=texture2D(tA,vUv).rgb+texture2D(tB,vUv).rgb*mix(.55,.95,uNight);
  float m=max(max(c.r,c.g),c.b); c*=1./(1.+max(m-.86,0.)*.9);
  vec2 px=gl_FragCoord.xy;
  float weave=(sin(px.x*1.55)*sin(px.y*1.55))*.006, fib=(vn(px*vec2(.9,.06))+vn(px*vec2(.05,.8))-1.)*.018;
  c*=1.+(weave+fib)*mix(1.,.45,uNight)+(h21(px+fract(uTime)*91.)-.5)*mix(.018,.045,uNight);
  c*=1.-dot(p,p)*mix(.34,.72,uNight);
  vec3 page=mix(mix(vec3(.80,.755,.66),vec3(.845,.735,.61),uWarm),vec3(.022,.027,.038),uNight);
  c=mix(c,page,uDim);
  c=mix(c,page,smoothstep(uVeil,uVeil*.35,vUv.y)*mix(.86,.80,uNight));
  gl_FragColor=vec4(c,1.);
}`;

export function createWorld(shards, { query, win = globalThis } = {}) {
  let T = null, renderer, cam, scene, back, stone, bird, quadScene, quadCam, quad, blur, final, rt, sizeKey = '', failed = false;
  let quality = 1, slow = 0, smooth = 0, retries = 6, lastAt = 0;
  const fixed = query?.get('quality') === 'high';
  const U = {}, uni = (k, v) => (U[k] ||= { value: v });
  const canvas = win.document?.createElement?.('canvas');
  const ready = (async () => {
    try {
      if (!canvas) throw new Error('no canvas');
      const m = await import(/* @vite-ignore */ THREE_CDN);
      init(m);
    } catch (e) { failed = true; console.warn('WebGL unavailable, using the 2D painting:', e?.message || e); }
  })();

  function init(THREE) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.autoClear = false;
    renderer.setPixelRatio(1);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); failed = true; });
    cam = new THREE.PerspectiveCamera(34, 1, 0.1, 400);
    const V = a => new THREE.Vector3(...a);
    const shared = {
      uTime: uni('uTime', 0), uNight: uni('uNight', 0), uWarm: uni('uWarm', 0), uFlip: uni('uFlip', 0), uMoonA: uni('uMoonA', 1),
      uCam: uni('uCam', V([0, 0, 0])),
      uSun: uni('uSun', V([0.30, 0.285, -1]).normalize()), uMoon: uni('uMoon', V(MOON.dir).normalize()),
    };
    const mat = (vertexShader, fragmentShader, more = {}, opt = {}) =>
      new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...more }, toneMapped: false, ...opt });
    const plane = new THREE.PlaneGeometry(2, 2);
    scene = new THREE.Scene();
    back = new THREE.Mesh(plane, mat(QUAD, BACK, {
      uInv: uni('uInv', new THREE.Matrix4()), tMirror: uni('tMirror', null), uCalm: uni('uCalm', 0),
      uTap: uni('uTap', [0, 1, 2, 3].map(() => new THREE.Vector4())),
    }, { depthWrite: false, depthTest: false }));
    back.renderOrder = -1;
    stone = new THREE.Mesh(buildGeometry(THREE, shards), mat(STONE_V, STONE_F, {
      uEye: uni('uEye', V(EYE)), uGather: uni('uGather', 0), uRise: uni('uRise', 1), uGold: uni('uGold', 0), uSolid: uni('uSolid', 0),
      uGlow: uni('uGlow', new Array(6).fill(0)), uVis: uni('uVis', new Array(6).fill(1)),
    }, { side: THREE.DoubleSide }));
    bird = new THREE.Mesh(buildHerons(THREE, 5), mat(BIRD_V, BIRD_F, {
      uBird: uni('uBird', 0), uBirdA: uni('uBirdA', 0), uFrom: uni('uFrom', V([-14, 3.1, -5])), uTo: uni('uTo', V([17, 7.2, -8])),
    }, { side: THREE.DoubleSide }));
    for (const o of [back, stone, bird]) { o.frustumCulled = false; scene.add(o); }
    quadScene = new THREE.Scene(); quadCam = new THREE.Camera();
    blur = mat(QUAD, BLUR, { tA: { value: null }, uStep: { value: new THREE.Vector2() }, uCut: { value: 0 } }, { depthTest: false, depthWrite: false });
    final = mat(QUAD, FINAL, { tA: { value: null }, tB: { value: null }, uDim: uni('uDim', 0), uVeil: uni('uVeil', 0.2) }, { depthTest: false, depthWrite: false });
    quad = new THREE.Mesh(plane, final); quad.frustumCulled = false; quadScene.add(quad);
    T = THREE;
  }

  function resize(w, h) {
    const key = w + 'x' + h;
    if (key === sizeKey) return;
    sizeKey = key;
    renderer.setSize(w, h, false);
    for (const t of Object.values(rt || {})) t.dispose();
    const make = (k, samples = 0, depthBuffer = false) => new T.WebGLRenderTarget(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)),
      { type: T.HalfFloatType, samples, depthBuffer });
    rt = { main: make(1, 4, true), mirror: make(0.6, 0, true), a: make(0.25), b: make(0.25) };
  }

  const pass = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };

  return {
    ready,
    get live() { return !!T && !failed; },
    get settled() { return !!T || failed; },
    get quality() { return quality; },
    canvas,
    render(view, s, sw, sh, dpr) {
      const now = win.performance.now(), gap = now - lastAt;
      lastAt = now;
      if (!fixed && gap < 2000) {
        // Shed resolution first; a machine that still cannot keep up gets the 2D painting.
        // A steady 30 fps is a display cap or a brief stall, not a weak GPU.
        slow = gap > 40 ? slow + Math.min(8, gap / 25) : Math.max(0, slow - 0.4);
        smooth = gap < 22 ? smooth + 1 : 0;
        if (smooth > 150 && quality < 1 && retries > 0) {
          smooth = 0; retries--; quality = Math.min(1, quality / 0.72);
        }
        if (slow > 28) {
          slow = 0; smooth = 0;
          if (quality > 0.4) quality *= 0.72;
          else if (gap > 110) { failed = true; return; }
        }
      }
      const k = Math.min(dpr, 1.6) * quality;
      resize(Math.max(2, Math.round(sw * k)), Math.max(2, Math.round(sh * k)));
      cam.fov = view.fov; cam.aspect = sw / sh; cam.updateProjectionMatrix();
      cam.projectionMatrix.elements[9] = view.shift; cam.projectionMatrix.elements[8] = view.shiftX;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      cam.position.set(...view.pos); cam.up.set(Math.sin(view.roll || 0), 1, 0); cam.lookAt(...CENTER); cam.updateMatrixWorld();
      U.uInv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
      U.uCam.value.copy(cam.position);
      for (const name of ['uTime', 'uNight', 'uWarm', 'uCalm', 'uGather', 'uGold', 'uSolid', 'uRise', 'uBird', 'uBirdA', 'uMoonA', 'uDim', 'uVeil']) U[name].value = s[name];
      for (let i = 0; i < 6; i++) { U.uGlow.value[i] = s.uGlow[i]; U.uVis.value[i] = s.uVis[i]; }
      U.uTap.value.forEach((v, i) => { const t = s.taps[i]; if (t) v.set(t.x, t.z, t.age, 1); else v.w = 0; });
      U.uFlip.value = 1; U.tMirror.value = null;
      renderer.setRenderTarget(rt.mirror); renderer.clear(); renderer.render(scene, cam);
      U.uFlip.value = 0; U.tMirror.value = rt.mirror.texture;
      renderer.setRenderTarget(rt.main); renderer.clear(); renderer.render(scene, cam);
      const { tA, uStep, uCut } = blur.uniforms, px = 1 / rt.a.width, py = 1 / rt.a.height;
      tA.value = rt.main.texture; uCut.value = 1.02; uStep.value.set(px, 0); pass(blur, rt.a);
      uCut.value = 0; tA.value = rt.a.texture; uStep.value.set(0, py); pass(blur, rt.b);
      tA.value = rt.b.texture; uStep.value.set(px * 2.4, 0); pass(blur, rt.a);
      tA.value = rt.a.texture; uStep.value.set(0, py * 2.4); pass(blur, rt.b);
      final.uniforms.tA.value = rt.main.texture; final.uniforms.tB.value = rt.b.texture;
      pass(final, null);
    },
  };
}
