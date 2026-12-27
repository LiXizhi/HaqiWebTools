// A walled courtyard drawn in parallel projection, measured in 尺. North is +z.
// Every shadow is traced from the real sun at 34.4°N, so an 8-尺 pole casts
// about 12.7 尺 at winter-solstice noon and about 1.55 尺 at summer solstice.
const RAD = Math.PI / 180, LAT = 34.4 * RAD, YAW = .56;
export const POLE = 8;

export function sunAt(day, dec) {
  const d = dec * RAD, h = day * hours(dec) * RAD;
  return [-Math.cos(d) * Math.sin(h), Math.sin(LAT) * Math.sin(d) + Math.cos(LAT) * Math.cos(d) * Math.cos(h), Math.cos(LAT) * Math.sin(d) - Math.sin(LAT) * Math.cos(d) * Math.cos(h)];
}
const hours = dec => 47 + (dec + 23.4) * .62;
export const noonLength = dec => POLE / Math.tan((90 - 34.4 + dec) * RAD);

// Camera: `top` 0 is the courtyard view, 1 looks straight down at bare ground.
export function viewOf(w, sw, sh) {
  const tall = sw < sh, t = w.top, pitch = .70 + (Math.PI / 2 - .02 - .70) * t, sa = Math.sin(YAW), ca = Math.cos(YAW), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const base = tall ? [1.6, 0, 7.2] : [-1.2, 0, 7.4], c = base.map((v, i) => v + ([15, 0, -30][i] - v) * t);
  const span = tall ? 19 : 23.5, px = (tall ? sw : sh) / (span * (w.zoom || 1));
  return { c, px, sw, sh, R: [ca, 0, sa], U: [-sa * sp, cp, ca * sp], F: [-sa * cp, -sp, ca * cp] };
}
export function project(v, x, y, z) {
  const d = [x - v.c[0], y - v.c[1], z - v.c[2]], dot = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  return { x: v.sw / 2 + dot(v.R) * v.px, y: v.sh * .5 - dot(v.U) * v.px };
}
export function groundAt(v, sx, sy) {
  const a = (sx - v.sw / 2) / v.px, b = (v.sh * .5 - sy) / v.px, p = v.c.map((c, i) => c + v.R[i] * a + v.U[i] * b), k = -p[1] / v.F[1];
  return { x: p[0] + v.F[0] * k, z: p[2] + v.F[2] * k };
}

const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform vec3 uC, uR, uU, uF, uSun, uDad; uniform sampler2D uAtlas, uMask;
uniform float uPx, uTime, uSnow, uLeaf, uNight, uTop, uForm, uMelt, uDapple, uDoor, uLine, uDadA, uKid, uPole;
float h(vec2 p){ p = fract(p*vec2(127.1,311.7)); p += dot(p, p+34.5); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for(int i=0;i<4;i++){ v += a*n(p); p = mat2(.8,.6,-.6,.8)*p*2.05+3.1; a *= .5; } return v/.94; }
const int N = 13;
const vec3 LO[N] = vec3[N](vec3(-17.,0.,13.6), vec3(2.4,0.,13.6), vec3(-17.,0.,-9.), vec3(-17.5,6.3,13.2), vec3(3.1,6.3,13.2), vec3(-17.5,4.5,-9.3), vec3(-3.1,6.2,13.3), vec3(-2.4,0.,13.5), vec3(-3.1,0.,13.3), vec3(2.4,0.,13.3), vec3(-3.9,7.3,12.3), vec3(-3.3,7.7,12.9), vec3(-2.5,8.1,13.4));
const vec3 HI[N] = vec3[N](vec3(-2.4,6.4,14.6), vec3(40.,6.4,14.6), vec3(-16.,4.6,13.6), vec3(-3.1,6.75,15.), vec3(40.,6.75,15.), vec3(-15.5,4.95,13.2), vec3(3.1,7.3,14.9), vec3(2.4,.32,14.7), vec3(-2.4,6.2,14.9), vec3(3.1,6.2,14.9), vec3(3.9,7.7,15.9), vec3(3.3,8.1,15.3), vec3(2.5,8.5,14.8));
bool slab(vec3 ro, vec3 ird, vec3 lo, vec3 hi, out float t, out vec3 nn){
  vec3 a = (lo-ro)*ird, b = (hi-ro)*ird, mi = min(a,b), ma = max(a,b);
  t = max(max(mi.x,mi.y),mi.z); float f = min(min(ma.x,ma.y),ma.z);
  nn = -sign(ird)*step(vec3(t), mi); return f > max(t, 0.); }
// Standing figures are flat cut-outs that always face whoever is looking, sun included.
vec4 cut(vec3 p, vec3 d, vec3 at, vec2 size, vec4 cell, float sway, float soft, out float t){
  vec2 f = normalize(d.xz); t = dot(at.xz-p.xz, f)/dot(d.xz, f);
  vec3 q = p + d*t; vec2 uv = vec2(dot(q.xz-at.xz, vec2(f.y,-f.x))*-1./size.x + .5, (q.y-at.y)/size.y);
  uv.x += sin(uTime*.9+q.y*.35)*sway*uv.y;
  if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) return vec4(0.);
  uv.y = 1.-uv.y; return textureLod(uAtlas, cell.xy+uv*cell.zw, soft); }
const vec4 TREE = vec4(0.,0.,.6667,1.), DAD = vec4(.6667,0.,.3333,.5), KID = vec4(.6667,.5,.3333,.5);
const vec3 TP = vec3(-9.5,0.,7.6), KP = vec3(3.4,0.,-4.2);
const vec2 TS = vec2(14.5), DS = vec2(7.4), KS = vec2(4.7);
float light(vec3 p){
  vec3 ird = 1./uSun, nn; float t, s = 1.;
  for(int i=0;i<N;i++) if(slab(p, ird, LO[i], HI[i], t, nn)) return 0.;
  float w = 2.4*(1.-uDoor); if(slab(p, ird, vec3(-2.4,.3,14.05), vec3(-2.4+w,6.2,14.25), t, nn) || slab(p, ird, vec3(2.4-w,.3,14.05), vec3(2.4,6.2,14.25), t, nn)) return 0.;
  t = -dot(p.xz,uSun.xz)/dot(uSun.xz,uSun.xz); vec3 q = p+uSun*t; float pen = .025+.012*t;
  if(t > 0.) s *= 1.-uPole*smoothstep(.15+pen,.15-pen,length(q.xz))*smoothstep(8.+pen,8.-pen,q.y);
  float a = cut(p, uSun, TP, TS, TREE, .006, 1., t).a; if(t > 0.) { a = cut(p, uSun, TP, TS, TREE, .006, clamp(log2(1.+t*.45),0.,4.), t).a; s *= 1.-a*.94; }
  a = cut(p, uSun, KP, KS, KID, 0., 1.2, t).a*uKid; if(t > 0.) s *= 1.-a;
  a = cut(p, uSun, uDad, DS, DAD, 0., 1.2, t).a*uDadA; if(t > 0.) s *= 1.-a;
  return s; }
float path(float z){ return 4.6*sin(max(z-14.,0.)*.085); }
void main(){
  vec2 uv = gl_FragCoord.xy/uRes, s = (gl_FragCoord.xy-.5*uRes)/uPx;
  vec3 ro = uC + uR*s.x + uU*s.y - uF*70., ird = 1./uF, nn, N0 = vec3(0,1,0); float T = -ro.y/uF.y, t; int id = -1;
  for(int i=0;i<N;i++) if(slab(ro, ird, LO[i], HI[i], t, nn) && t < T){ T = t; N0 = nn; id = i; }
  float w = 2.4*(1.-uDoor);
  if(slab(ro, ird, vec3(-2.4,.3,14.05), vec3(-2.4+w,6.2,14.25), t, nn) && t < T){ T = t; N0 = nn; id = 20; }
  if(slab(ro, ird, vec3(2.4-w,.3,14.05), vec3(2.4,6.2,14.25), t, nn) && t < T){ T = t; N0 = nn; id = 20; }
  vec3 p = ro+uF*T; float grain = n(p.xz*9.+p.y*7.), big = fbm(p.xz*.42+p.y*.3), low = 1.-smoothstep(.12,.7,uSun.y);
  vec3 sunC = mix(vec3(1.06,1.0,.90), vec3(1.18,.70,.38), low), skyC = mix(vec3(.25,.35,.56), vec3(.27,.27,.47), low);
  vec3 al; float dif = max(dot(N0,uSun),0.), snow = 0.;
  if(id < 0){
    al = mix(vec3(.66,.60,.50), vec3(.56,.49,.39), big) + (grain-.5)*.05;
    al *= 1.-.10*smoothstep(.55,.8,fbm(p.xz*1.7+4.));
    float crack = abs(fbm(p.xz*1.15+9.)-.5); al *= 1.-.11*smoothstep(.02,.0,crack);
    float out1 = max(smoothstep(14.6,15.2,p.z), smoothstep(-16.,-17.2,p.x)*step(-9.,p.z));
    float road = smoothstep(1.9,1.3,abs(p.x-path(p.z))+(big-.5)*.7);
    float furrow = smoothstep(.25,.75,abs(fract((p.x*.35+p.z*.94)*.62+big*.5)-.5)*2.);
    vec3 field = mix(vec3(.44,.36,.27), mix(vec3(.62,.62,.32), vec3(.30,.42,.22), uLeaf), max(uLeaf, .25*(1.-uSnow))*(.35+.65*furrow));
    al = mix(al, mix(field, vec3(.72,.63,.50), road), out1);
    snow = uSnow*smoothstep(.34,.62, big*.75+.25*fbm(p.xz*2.3)+out1*.13-.20*road+.10*smoothstep(3.,0.,13.6-p.z)*step(p.z,13.6)-.10*(1.-out1)*smoothstep(9.,0.,length(p.xz)));
    float ao = exp(-max(13.6-p.z,0.)*.9)*step(p.z,13.6)*step(-16.,p.x)*step(abs(p.x+40.),80.) + exp(-max(p.x+16.,0.)*.9)*step(-16.,p.x)*step(-9.,p.z)*step(p.z,13.6);
    al *= 1.-.34*min(ao,1.);
    // The noon line runs due north from the pole to the threshold.
    float ln = smoothstep(.075,.03,abs(p.x))*step(.3,p.z)*step(p.z,13.2)*uLine; al *= 1.-.55*ln; snow *= 1.-ln;
    dif = .55+.45*smoothstep(.1,.9,uSun.y);
  } else if(id < 3){
    float u = N0.x != 0. ? p.z : p.x, st = fbm(vec2(u*.9, p.y*.5+u*.1)), drip = fbm(vec2(u*3.1, p.y*.22));
    al = mix(vec3(.56,.31,.21), vec3(.45,.23,.155), st) + (n(vec2(u*11.,p.y*11.))-.5)*.035;
    al = mix(al, vec3(.68,.52,.40), .34*smoothstep(.52,.75,drip)); al = mix(al, vec3(.35,.27,.24), smoothstep(1.3+st*1.2,.1,p.y)*.75);
    if(p.y > 6.3 || (id==2 && p.y > 4.5)) al *= .7;
    dif = smoothstep(0.,.75,dif);
  } else if(id < 7 || (id > 9 && id < 20)){
    float u = N0.x != 0. || id==5 ? p.z : p.x, r = abs(fract(u*1.45)-.5)*2.;
    al = vec3(.20,.225,.25)*(.62+.55*smoothstep(.1,.8,r)) + (grain-.5)*.03; if(id==6) al = vec3(.30,.14,.10);
    snow = uSnow*step(.5,N0.y)*smoothstep(.1,.45,big+.25*r); dif = max(dif, .35*N0.y);
  } else {
    float b = abs(fract(p.x*1.25)-.5); al = vec3(.30,.115,.085)*(.85+.3*n(vec2(p.x*14.,p.y*1.2)));
    if(id==20){ al *= .72+.28*smoothstep(.46,.42,b); vec2 k = vec2(abs(p.x)-.42, p.y-3.1); al = mix(al, vec3(.72,.55,.28), smoothstep(.2,.15,length(k))*(1.-uDoor)); }
    if(id==7) al = vec3(.55,.53,.50); dif = smoothstep(0.,.75,dif);
  }
  al = mix(al, vec3(.80,.84,.90), snow);
  float L = dif > .001 ? light(p+N0*.02) : 0.;
  // In the overhead view, letters are shadows with nothing standing over them.
  vec2 q = s*.22; vec2 warp = (vec2(fbm(q*3.+uTime*.05), fbm(q*3.+7.-uTime*.05))-.5)*(.004+.5*uMelt);
  vec2 mu = uv+warp*vec2(uRes.y/uRes.x,1.); mu.y = 1.-mu.y;
  float ink = textureLod(uMask, mu, 1.2+3.*uMelt).r*uForm*(1.-.8*uMelt);
  if(uDapple > 0.){ vec2 v = (uv-.5)*vec2(uRes.x/uRes.y,1.); float wd = sin(uTime*.5)*.012, asp = uRes.x/uRes.y*.5;
    vec2 a1 = (v-vec2(-asp,.5))*mat2(.8,.6,-.6,.8)*.62+vec2(.52+wd,.34), a2 = (v-vec2(asp,-.5))*mat2(.5,-.86,.86,.5)*.62+vec2(.48-wd,.36);
    float d1 = textureLod(uAtlas, TREE.xy+clamp(a1,0.,1.)*TREE.zw, 2.6).a, d2 = textureLod(uAtlas, TREE.xy+clamp(a2,0.,1.)*TREE.zw, 2.6).a;
    L *= 1.-uDapple*.86*max(d1,d2)*(1.-.75*smoothstep(.0,.3,ink)); }
  L *= 1.-ink;
  vec3 c = al*(skyC*(1.05+.25*N0.y) + sunC*.98*dif*L);
  c += al*vec3(.10,.055,.03)*(1.-uTop)*(1.-L)*step(float(id),.5)*smoothstep(7.,0.,13.6-p.z);
  if(id >= 0) c += al*vec3(.30,.24,.17)*smoothstep(.5,1.,uSun.y)*(1.-dif)*(1.-snow)*exp(-p.y*.16);
  float far = smoothstep(17.,46.,p.z)*step(float(id),-.5); vec3 haze = mix(mix(vec3(.74,.80,.82),vec3(.86,.88,.90),uSnow), vec3(.95,.72,.52), low);
  c = mix(c, haze, far*.92);
  float tt; vec4 k; vec3 tint = skyC*1.15+sunC*(.35+.5*smoothstep(.1,.8,uSun.y));
  k = cut(ro, uF, uDad, DS, DAD, 0., .6, tt); if(tt < T) c = mix(c, mix(k.rgb/max(k.a,.01)*tint, haze, far*.7), k.a*uDadA);
  k = cut(ro, uF, TP, TS, TREE, .006, .5, tt); if(tt < T+1.) c = mix(c, k.rgb/max(k.a,.01)*tint, k.a);
  t = -dot(ro.xz,uF.xz)/dot(uF.xz,uF.xz); vec3 pq = ro+uF*t; float px = 1./uPx;
  float cov = smoothstep(.17+px,.17-px,abs(dot(pq.xz, uR.xz)))*step(0.,pq.y)*smoothstep(8.+px,8.-px,pq.y)*uPole;
  if(t < T){ float side = dot(pq.xz,uR.xz)/.17, lit = .5+.5*dot(normalize(uSun.xz), normalize(uR.xz*side - uF.xz)); float joint = smoothstep(.06,.02,abs(fract(pq.y*.62)-.5)*1.6);
    c = mix(c, vec3(.74,.68,.36)*(1.-.45*joint)*(skyC*.9+sunC*lit*1.0), cov); }
  k = cut(ro, uF, KP, KS, KID, 0., .6, tt); if(tt < T+1.) c = mix(c, k.rgb/max(k.a,.01)*tint, k.a*uKid);
  if(uSnow > .3){ float f = 0.; for(int i=0;i<3;i++){ float z = 1.+float(i)*.6; vec2 g = s*z*.9+vec2(sin(uTime*.5+float(i))*.5, uTime*(1.1+.3*z)); vec2 e = fract(g)-.5; float r = h(floor(g)+float(i)*17.); f += step(.80,r)*smoothstep(.09/z+.03,.02,length(e+(r-.9)*3.)); } c += f*.5*(uSnow-.3)*vec3(.9,.95,1.); }
  c = mix(c, c*vec3(.16,.22,.42)+vec3(.004,.010,.028), uNight);
  c = clamp(c,0.,1.); c = mix(c, c*c*(3.-2.*c), .42); c *= 1.-.30*pow(length((uv-.5)*vec2(1.,.92))*1.32, 2.6);
  o = vec4(c+(h(gl_FragCoord.xy+fract(uTime)*71.)-.5)*.018, 1.);
}`;

// Cut-outs for tree, father and child, painted with their own form shading.
function paintAtlas(g, w, rand) {
  const T = 1024, r = rand;
  g.clearRect(0, 0, 1536, T);
  g.lineCap = 'round'; const tips = [];
  const limb = (x, y, a, len, wide, depth) => {
    const mx = x + Math.cos(a) * len * .5 + (r() - .5) * len * .22, my = y + Math.sin(a) * len * .5, ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    for (const [dx, c, k] of [[0, '#33251f', 1], [-wide * .16, '#6d5647', .5]]) { g.strokeStyle = c; g.lineWidth = wide * k; g.beginPath(); g.moveTo(x + dx, y); g.quadraticCurveTo(mx + dx, my, ex + dx, ey); g.stroke(); }
    if (w.uSnow > .3 && wide < 34 && Math.abs(Math.cos(a)) > .3) { g.strokeStyle = '#eef3f8'; g.lineWidth = Math.max(2, wide * .5); g.beginPath(); g.moveTo(x, y - wide * .45); g.quadraticCurveTo(mx, my - wide * .45, ex, ey - wide * .4); g.stroke(); }
    if (depth < 5) tips.push([ex, ey, depth]);
    if (!depth) return;
    const n = depth > 4 ? 3 : 2 + (r() > .62 ? 1 : 0);
    for (let i = 0; i < n; i++) limb(ex, ey, a + (i - (n - 1) / 2) * (.62 + r() * .3) + (r() - .5) * .24 - Math.cos(a) * -.07, len * (.68 + r() * .14), wide * .62, depth - 1);
  };
  g.save(); g.beginPath(); g.rect(6, 6, 1012, T); g.clip();
  limb(500, 1030, -1.54, 188, 54, 6);
  const dot = (x, y, s, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, s, s * .55, a, 0, 7); g.fill(); };
  if (w.uLeaf > .02) {
    const greens = ['#2d4a26', '#3d6130', '#54783a', '#7f9c49', '#a9b95c'];
    for (let layer = 0; layer < 3; layer++) for (const [x, y] of tips) for (let i = 0; i < 6; i++) {
      const a = r() * 7, d = Math.sqrt(r()) * 62, py = y + Math.sin(a) * d * .8 - layer * 9, k = r(); if (k > w.uLeaf) continue;
      dot(x + Math.cos(a) * d, py, 7 + r() * 8, r() * 3, greens[Math.min(4, Math.max(0, layer + (py < 400 ? 1 : 0) + (r() > .6 ? 1 : 0)))]);
    }
  }
  if (w.uBloom > .02) for (const [x, y] of tips) for (let i = 0; i < 8; i++) { const a = r() * 7, d = r() * 44, k = r(); if (k > w.uBloom) continue; dot(x + Math.cos(a) * d, y + Math.sin(a) * d, 6 + r() * 6, r() * 3, ['#f6e3e0', '#eec3c0', '#fff6f0', '#d99b9d'][Math.floor(r() * 4)]); }
  g.restore();
  const grad = (x0, x1, ...c) => { const q = g.createLinearGradient(x0, 0, x1, 0); c.forEach((s, i) => q.addColorStop(i / (c.length - 1), s)); return q; };
  const poly = (fill, d) => { g.fillStyle = fill; g.fill(new Path2D(d)); };
  g.save(); g.translate(1024, 0);
  poly('#241d1b', 'M206 486h40v20h-48zM262 486h40l8 20h-48z'); poly(grad(170, 344, '#5d6f86', '#3c4c62', '#1c2534'), 'M212 176C190 210 176 330 166 484Q256 510 346 484C338 330 322 210 300 176Z');
  poly('#141b28', 'M256 300Q262 400 270 498L252 499Q254 400 256 300Z'); poly(grad(140, 372, '#6a7d95', '#3b4a60', '#1b2433'), 'M214 172Q166 210 150 330Q164 346 184 338Q196 260 226 220ZM298 172Q346 210 362 330Q348 346 328 338Q316 260 286 220Z');
  poly('#8c3a28', 'M190 292Q256 312 322 292L324 312Q256 332 188 312Z'); poly(grad(286, 400, '#c4a673', '#8d6c42', '#5b4227'), 'M282 188Q352 160 382 204Q392 262 344 276Q292 272 282 188Z');
  poly('#b98f6c', 'M232 118h48v54h-48z'); poly(grad(120, 392, '#e2c98f', '#b89556', '#6f542d'), 'M256 44Q300 92 398 140Q256 178 114 140Q212 92 256 44Z');
  g.strokeStyle = '#6f542d66'; g.lineWidth = 3; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(256, 48); g.quadraticCurveTo(256 + i * 9, 96, 256 + i * 26, 150 - Math.abs(i)); g.stroke(); }
  g.translate(0, 512);
  poly('#2b2220', 'M204 478h38v28h-46zM268 478h38l8 28h-46z'); poly(grad(200, 320, '#5b6b5f', '#3b4840', '#222b27'), 'M202 380h108l4 108h-46l-10-62l-12 62h-48z');
  poly(grad(160, 350, '#d9654a', '#b23c2a', '#6c1f18'), 'M214 226C184 262 176 330 172 408Q256 432 340 408C336 330 328 262 298 226Z'); poly(grad(136, 376, '#dd6b50', '#aa3727', '#611b15'), 'M218 224Q168 250 146 344Q160 364 184 354Q202 292 234 262ZM294 224Q344 250 366 344Q352 364 328 354Q310 292 278 262Z');
  poly('#3a2a26', 'M182 338Q256 356 330 338L332 354Q256 372 180 354Z'); poly('#c99a78', 'M236 196h40v36h-40z');
  g.fillStyle = '#1e1917'; for (const [x, y, s] of [[256, 150, 60], [214, 92, 21], [298, 92, 21]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  g.strokeStyle = '#d9654a'; g.lineWidth = 8; for (const x of [218, 294]) { g.beginPath(); g.moveTo(x - 13, 108); g.lineTo(x + 13, 108); g.stroke(); }
  g.fillStyle = '#4a3d38'; g.beginPath(); g.ellipse(236, 126, 22, 13, -.6, 0, 7); g.fill(); g.restore();
}

export function createCourtWorld(seeded) {
  const canvas = document.createElement('canvas'), mask = document.createElement('canvas'), atlas = document.createElement('canvas');
  atlas.width = 1536; atlas.height = 1024;
  const pen = mask.getContext('2d'), paint = atlas.getContext('2d'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  const world = { canvas, mask, pen, atlas, live: false, render() {} };
  let key = '';
  world.dress = w => { const next = [w.uSnow > .3 ? 1 : 0, Math.round(w.uLeaf * 6), Math.round(w.uBloom * 6)].join(); if (next === key) return false; key = next; paintAtlas(paint, w, seeded(41)); return true; };
  if (!gl) return world;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('小院改用平面画面', gl.getShaderInfoLog(s)); return world; }
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return world;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const slot = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const texture = unit => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); };
  texture(0); texture(1);
  const upload = (unit, source) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); };
  const cache = {}, at = k => cache[k] ??= gl.getUniformLocation(program, k);
  gl.uniform1i(at('uAtlas'), 0); gl.uniform1i(at('uMask'), 1);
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
  world.render = (w, v, dpr) => {
    pace();
    const { sw, sh } = v, k = Math.min(dpr, 2, Math.sqrt(3200000 / (sw * sh))) * quality, W = Math.round(sw * k), H = Math.round(sh * k);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
    if (world.dress(w)) upload(0, atlas);
    upload(1, mask);
    gl.uniform2f(at('uRes'), W, H); gl.uniform1f(at('uPx'), v.px * k);
    for (const [name, a] of [['uC', v.c], ['uR', v.R], ['uU', v.U], ['uF', v.F], ['uSun', sunAt(w.day, w.dec)], ['uDad', [w.dadX, 0, w.dadZ]]]) gl.uniform3f(at(name), ...a);
    gl.uniform1f(at('uTop'), w.top);
    for (const name of ['uTime', 'uSnow', 'uLeaf', 'uNight', 'uForm', 'uMelt', 'uDapple', 'uDoor', 'uLine', 'uDadA', 'uKid', 'uPole']) gl.uniform1f(at(name), w[name] || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return world;
}
