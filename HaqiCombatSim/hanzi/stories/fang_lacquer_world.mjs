// Black lacquer inlaid with shell (螺钿) and sprinkled with gold. The seven pieces are
// exact tangram tiles in lattice units: the box is 4 by 4 and every figure uses all seven.
const TAU = Math.PI * 2, R = Math.SQRT2;
const BASE = { L: [[0, 0], [4, 0], [2, 2]], M: [[0, 0], [2, 0], [0, 2]], S: [[0, 0], [2, 0], [1, 1]], Q: [[0, 0], [1, 1], [2, 0], [1, -1]], P: [[0, 0], [2, 0], [3, 1], [1, 1]] };
export const KINDS = 'LLPQMSS';
export const TURN = { L: 8, M: 8, S: 8, Q: 2, P: 4 };
// Each entry is [centre x, centre y, eighth turns, mirrored].
export const FIGURES = {
  square: [[-1.3333, 0, 6, 0], [0, 1.3333, 4, 0], [-.5, -1.5, 0, 0], [1, 0, 0, 0], [1.3333, -1.3333, 2, 0], [0, -.6667, 0, 0], [1.6667, 1, 2, 0]],
  boat: [[-1.5, -1.6667, 4, 0], [-2.1667, 1, 2, 0], [1, -1.5, 2, 1], [2.5, 0, 0, 0], [-.1667, -2.3333, 2, 0], [-.5, -.6667, 0, 0], [-1.1667, 2, 6, 0]],
  bird: [[-1.5, 1.3333, 4, 0], [-1.5, -1.3333, 0, 0], [1, .5, 0, 1], [-.5, 0, 0, 0], [-2.7428, 0, 3, 0], [2.5, .6667, 4, 0], [.5, -.6667, 0, 0]],
  house: [[-.857, .5286, 5, 0], [1.0286, .5286, 3, 0], [-1.4142, -1.9142, 0, 1], [.0858, -1.4142, 0, 0], [1.4191, -1.7475, 2, 0], [-.9142, -.7475, 4, 0], [1.0858, -.7475, 4, 0]],
  arrow: [[.5286, .857, 3, 0], [.5286, -1.0286, 1, 0], [-1.9142, 1.4142, 2, 1], [-1.4142, -.0858, 0, 0], [-1.7475, -1.4191, 0, 0], [-.7475, .9142, 2, 0], [-.7475, -1.0858, 2, 0]],
  twin: [[-3, -1.6667, 4, 0], [1, -1.6667, 4, 0], [-.5, -.5, 0, 0], [4, 2, 0, 0], [-3.6667, -.3333, 2, 0], [1.6667, 0, 2, 0], [1, -.6667, 0, 0]],
};
const CENTRED = Object.fromEntries(Object.entries(BASE).map(([k, v]) => { const c = [0, 1].map(i => v.reduce((s, p) => s + p[i], 0) / v.length); return [k, v.map(p => [p[0] - c[0], p[1] - c[1]])]; }));

export function outline(i, p) {
  const c = Math.cos(p.a * TAU / 8), s = Math.sin(p.a * TAU / 8);
  return CENTRED[KINDS[i]].map(([x, y]) => { x *= 1 - 2 * p.f; return [x * c - y * s + p.x, x * s + y * c + p.y]; });
}
export function viewOf(w, sw, sh) {
  const tall = sh > sw, u = (tall ? Math.min(sw / 9.8, sh / 17) : Math.min(sw / 15, sh / 11.6)) * w.zoom;
  return { u, x: sw / 2, y: sh * (tall ? .4 : .43), tall, sw, sh };
}

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uCentre, uEye; uniform float uUnit, uTime, uSea, uPeak, uNight, uBox, uForm, uDark;
uniform vec2 uV[28]; uniform vec4 uP[7]; uniform vec4 uQ[7]; uniform sampler2D uMask;
out vec4 o;
float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<4;i++){ s += a*n2(p); p = p*2.03+17.1; a *= .5; } return s; }
float shape(int k, vec2 p){
  float d = 1e9, s = 1.; vec2 prev = uV[k*4+3];
  for(int i=0;i<4;i++){
    vec2 c = uV[k*4+i], e = prev-c, w = p-c; float l = dot(e,e);
    if(l > 1e-6){ vec2 b = w - e*clamp(dot(w,e)/l,0.,1.); d = min(d, dot(b,b));
      bvec3 q = bvec3(p.y >= c.y, p.y < prev.y, e.x*w.y > e.y*w.x); if(all(q) || all(not(q))) s = -s; }
    prev = c;
  }
  return s*sqrt(d);
}
// Split shell: thin slices, each tilted a little, so the colour runs as the eye moves.
vec3 shell(vec2 q, vec2 p, float hue, float spread){
  float row = q.y*3.1 + n2(q*vec2(.7,2.))*.9, id = floor(row), cut = q.x*.62 + h1(vec2(id,3.7))*5., jd = floor(cut);
  float tilt = h1(vec2(id,jd)+hue*7.), grain = fbm(q*vec2(1.3,5.)+id*3.);
  float ph = hue + spread*((tilt-.5)*.55 + (grain-.5)*.95 + dot(p-uEye, vec2(.055,.085)));
  vec3 c = .56 + .44*cos(6.2832*(ph+vec3(.02,.36,.62)));
  c = mix(vec3(dot(c,vec3(.3,.55,.15))), c, .60)*vec3(.97,1.,1.03);
  float shine = .5 + .5*cos(6.2832*(tilt + dot(p-uEye, vec2(.09,-.13)) + grain*.7));
  c = mix(c, vec3(.93,.95,.90), .20+.22*shine)*(.46+.62*shine*shine+.2*grain);
  vec2 e = min(vec2(fract(cut),fract(row)), 1.-vec2(fract(cut),fract(row)))*vec2(1.6,.32);
  return c*(.52+.48*smoothstep(0.,.022,min(e.x,e.y)));
}
float ridge(float x, float k){ return .9*sin(x*.42+k*2.1)+.55*sin(x*.93+k*4.3)+.34*abs(fract(x*.31+k*.37)-.5)*4.+.12*fbm(vec2(x*2.6,k))*3.; }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y), p = (px-uCentre)/uUnit*vec2(1.,-1.); float aa = 1./uUnit;
  vec2 e = p-uEye;
  float cloud = fbm(p*.33+4.);
  vec3 c = mix(vec3(.022,.014,.016), vec3(.075,.022,.018), smoothstep(.3,.8,cloud));
  c += vec3(.12,.115,.13)*exp(-pow(abs(e.x*.32+e.y*.5-1.2),2.)*1.1)*(.35+.4*fbm(p*vec2(.4,.9)+9.));
  // Gold: ink-thin lines, and powder that thins out as it falls away from them.
  float dust = .012*smoothstep(.45,.8,cloud), line = 0.;
  if(uSea > .01) for(int i=0;i<7;i++){ float k = float(i), y = -2.35-k*(.34+.05*k)+.13*sin(p.x*(1.25-.09*k)+k*1.7+uTime*.42)+.05*sin(p.x*3.1-uTime*.3+k);
    float fade = smoothstep(9.5,2.,abs(p.x-sin(k*2.4)*2.)); line += uSea*fade*smoothstep(1.4*aa+.012,.2*aa,abs(p.y-y))*(1.-k*.09); dust += uSea*fade*.16*exp(-max(y-p.y,0.)*7.)*step(p.y,y); }
  if(uPeak > .01) for(int i=0;i<3;i++){ float k = float(i), y = -3.9+k*.95+ridge(p.x+k*5.-uTime*(.16-.04*k),k)*(.95-.2*k), b = y-p.y;
    float on = uPeak*(1.-k*.27); if(b > 0.) dust *= .35; dust += on*step(0.,b)*(.62*exp(-b*1.5)); line += on*.7*smoothstep(1.3*aa+.008,.2*aa,abs(b)); }
  if(uNight > .01){
    float y = -2.42+.16*sin(p.x*.5+1.)+.07*sin(p.x*1.7), b = y-p.y; dust += uNight*step(0.,b)*.7*exp(-b*1.1); line += uNight*.7*smoothstep(1.3*aa+.008,.2*aa,abs(b));
    float m = length(p-vec2(3.7,3.3)); dust += uNight*(smoothstep(.78,.74,m)*(.25+.75*fbm(p*2.6+8.))+.12*exp(-max(m-.75,0.)*1.3)); if(m < .74) line += uNight*.18;
    dust += uNight*.035*smoothstep(-1.,4.,p.y);
  }
  if(uBox > .01){ vec2 q = abs(p)-2.17; float d = max(q.x,q.y); line += uBox*(smoothstep(1.5*aa+.018,.3*aa,abs(d))+.55*smoothstep(1.2*aa+.008,.2*aa,abs(d-.17))); dust += uBox*.10*exp(-abs(d-.1)*3.)*step(0.,d); }
  vec3 gold = mix(vec3(.62,.38,.13), vec3(1.,.80,.42), .5+.5*sin(e.x*.7-e.y*.9+cloud*5.));
  float grit = 0.;
  for(int i=0;i<2;i++){ float s = i==0 ? 26. : 47.; vec2 g = p*s+float(i)*31.7, id = floor(g), f = fract(g)-.5-(vec2(h1(id+1.3),h1(id+7.1))-.5)*.92; float r = h1(id);
    grit += step(r, dust*(i==0 ? .9 : 1.))*smoothstep(.34,.10,length(f))*(.35+.85*pow(.5+.5*sin(r*4000.+e.x*2.3+e.y*3.1),3.)); }
  c += gold*(grit*.95+dust*.10); c = mix(c, gold*.95, clamp(line,0.,1.)*.86);
  // Every piece throws its own light and shadow on the lacquer first.
  for(int k=0;k<7;k++){ vec4 m = uQ[k]; if(m.z < .01) continue; vec2 v = p-uP[k].xy; if(dot(v,v) > (m.y > .01 ? 30. : 9.+m.x*6.)) continue;
    float d = shape(k, p-vec2(.10,-.14)*(m.x*2.2+.25)); c *= 1.-m.z*.72*smoothstep(.07+m.x*.42,-.05,d);
    if(m.y > .01){ float g = max(shape(k,p),0.); c += m.y*vec3(1.,.62,.24)*(.34*exp(-g*1.5)+.10*exp(-g*.45)); } }
  for(int k=0;k<7;k++){ vec4 m = uQ[k]; if(m.z < .01) continue; vec2 v = p-uP[k].xy; if(dot(v,v) > 7.2) continue;
    float d = shape(k,p), in_ = smoothstep(aa*.8,-aa*.8,d); if(in_ < .001) continue;
    float s = sin(uP[k].z), z = cos(uP[k].z); vec2 q = vec2(v.x*z+v.y*s, -v.x*s+v.y*z);
    vec3 t = shell(q+float(k)*7.3, p, m.w, .42);
    vec2 n = vec2(shape(k,p+vec2(.03,0))-d, shape(k,p+vec2(0,.03))-d)/.03; float rim = smoothstep(-.11,0.,d);
    t *= 1.+rim*dot(n,normalize(vec2(-.6,.8)))*.75; t = mix(t, gold*1.05, smoothstep(-.045-aa,-.03,d)*.9);
    t += m.y*vec3(1.,.66,.30)*(.55+.3*smoothstep(-.7,-.1,d)); t *= 1.+m.x*.16;
    c = mix(c, t, in_*m.z); }
  if(uForm > .005){
    vec2 uv = px/uRes; float a = texture(uMask,uv).r, f = fbm(p*1.7+3.), show = smoothstep(f*.8,f*.8+.22,uForm*1.05);
    float b = texture(uMask,uv+vec2(1.6,1.6)/uRes*uUnit*.02).r; vec3 t = shell(p*vec2(1.,1.2)+3., p, .52, .95)*1.12+max(a-b,0.)*.5;
    c = mix(c, t, a*show); }
  c *= 1.-uDark*.55; c *= 1.-.42*smoothstep(.45,1.05,length((px/uRes-.5)*vec2(1.,.9))*1.25);
  c = pow(clamp(c*1.12,0.,1.), vec3(.86)); o = vec4(c+(h1(px)-.5)/255., 1.);
}`;

export const HUES = [.50, .60, .74, .06, .42, .86, .66];

export function createLacquerWorld() {
  const canvas = document.createElement('canvas'), mask = document.createElement('canvas');
  const pen = mask.getContext('2d'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  const world = { canvas, mask, pen, live: false, render() {} };
  if (!gl) return world;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('漆盘改用平面画面', gl.getShaderInfoLog(s)); return world; }
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return world;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const slot = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const cache = {}, at = k => cache[k] ??= gl.getUniformLocation(program, k);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); world.live = false; });
  world.live = true;
  // Slow devices trade resolution for motion; steady 30 fps keeps full detail.
  let quality = 1, ceiling = 1, last = 0, slow = 0, fast = 0;
  const pace = () => {
    const now = performance.now(), gap = now - last; last = now;
    if (gap > 1000) return;
    if (gap > 55) { fast = 0; if (++slow >= 4 && quality > .22) { slow = 0; ceiling = quality; quality = Math.max(.22, quality * .6); } }
    else { slow = 0; if (gap < 24 && quality < 1 && ++fast > 240) { fast = 0; quality = Math.min(1, ceiling, quality / .6); ceiling = 1; } }
  };
  const verts = new Float32Array(56), place = new Float32Array(28), mood = new Float32Array(28);
  world.render = (w, v, dpr) => {
    pace();
    const k = Math.min(dpr, 2, 2200 / Math.max(v.sw, v.sh)) * quality, W = Math.max(2, Math.round(v.sw * k)), H = Math.max(2, Math.round(v.sh * k));
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
    w.pieces.forEach((p, i) => {
      const o = outline(i, p); for (let j = 0; j < 4; j++) verts.set(o[Math.min(j, o.length - 1)], (i * 4 + j) * 2);
      place.set([p.x, p.y, p.a * TAU / 8, p.f], i * 4); mood.set([p.lift, p.glow, p.show * w.uPieces, HUES[i]], i * 4);
    });
    gl.uniform2f(at('uRes'), W, H); gl.uniform2f(at('uCentre'), v.x * k, v.y * k); gl.uniform1f(at('uUnit'), v.u * k); gl.uniform2f(at('uEye'), w.eyeX, w.eyeY);
    for (const n of ['uTime', 'uSea', 'uPeak', 'uNight', 'uBox', 'uForm', 'uDark']) gl.uniform1f(at(n), w[n]);
    gl.uniform2fv(at('uV'), verts); gl.uniform4fv(at('uP'), place); gl.uniform4fv(at('uQ'), mood);
    if (w.uForm > .005) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return world;
}
