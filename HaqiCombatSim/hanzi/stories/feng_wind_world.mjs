// 3D world of 风: a silvergrass meadow. Wind is only ever seen through what it bends.
// A stroke is grass lying along the brush direction, so the character shows as sheen, not paint.
const THREE_CDN = 'https://cdn.keepwork.com/keepwork/cdn/vendor/three/three.module.js';
export const SIZE = 15;
const FLOW = 40, CELLS = 80, MARK = 384, SPAN = SIZE * 1.06, SEEDS = 420;
export const ground = (x, y) => [(x - 512) / 1024 * SIZE, (388 - y) / 1024 * SIZE];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function rng(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Air moved by the hand: a coarse velocity grid that drifts downwind and fades.
export function createFlow() {
  const n = CELLS * CELLS, bytes = new Uint8Array(n * 4).fill(128);
  let vx = new Float32Array(n), vz = new Float32Array(n), ax = new Float32Array(n), az = new Float32Array(n);
  const cell = v => (v / FLOW + 0.5) * CELLS - 0.5;
  const pick = (f, x, z) => {
    const i = clamp(Math.floor(x), 0, CELLS - 2), j = clamp(Math.floor(z), 0, CELLS - 2), u = clamp(x - i), v = clamp(z - j), k = j * CELLS + i;
    return (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + CELLS] * (1 - u) + f[k + CELLS + 1] * u) * v;
  };
  return {
    bytes,
    clear() { vx.fill(0); vz.fill(0); bytes.fill(128); },
    at: (x, z) => [pick(vx, cell(x), cell(z)), pick(vz, cell(x), cell(z))],
    push(x, z, dx, dz, radius = 2.2) {
      const cx = cell(x), cz = cell(z), r = radius / FLOW * CELLS, l = Math.hypot(dx, dz);
      if (l > 1.6) { dx *= 1.6 / l; dz *= 1.6 / l; }
      for (let j = Math.max(0, Math.floor(cz - r * 2)); j < Math.min(CELLS, cz + r * 2); j++)
        for (let i = Math.max(0, Math.floor(cx - r * 2)); i < Math.min(CELLS, cx + r * 2); i++) {
          const g = Math.exp(-((i - cx) ** 2 + (j - cz) ** 2) / (r * r)), k = j * CELLS + i;
          vx[k] += (dx - vx[k]) * g * 0.55; vz[k] += (dz - vz[k]) * g * 0.55;
        }
    },
    step(s) {
      const keep = Math.exp(-s * 0.40), drift = s * 3.2 / FLOW * CELLS;
      for (let j = 0, k = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++, k++) {
        const x = i - vx[k] * drift, z = j - vz[k] * drift;
        ax[k] = pick(vx, x, z) * keep; az[k] = pick(vz, x, z) * keep;
        bytes[k * 4] = clamp(128 + ax[k] * 70, 0, 255); bytes[k * 4 + 1] = clamp(128 + az[k] * 70, 0, 255);
      }
      [vx, ax] = [ax, vx]; [vz, az] = [az, vz];
    },
  };
}

// Per texel: brush direction, distance along the stroke, stroke number.
function markTexture(strokes, medians) {
  const data = new Uint8Array(MARK * MARK * 4), c = document.createElement('canvas');
  c.width = c.height = MARK;
  const g = c.getContext('2d', { willReadFrequently: true }), k = MARK / (SPAN / SIZE * 1024);
  strokes.forEach((d, n) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, MARK, MARK);
    g.setTransform(k, 0, 0, -k, MARK / 2 - 512 * k, MARK / 2 + 388 * k);
    g.fill(new Path2D(d));
    const a = g.getImageData(0, 0, MARK, MARK).data, pts = [];
    const m = medians[n].map(([x, y]) => [MARK / 2 + (x - 512) * k, MARK / 2 - (y - 388) * k]);
    let total = 0;
    for (let i = 1; i < m.length; i++) {
      const [px, py] = m[i - 1], dx = m[i][0] - px, dy = m[i][1] - py, l = Math.hypot(dx, dy) || 1, q = Math.ceil(l / 3);
      for (let j = 0; j < q; j++) pts.push([px + dx * j / q, py + dy * j / q, dx / l, dy / l, total + l * j / q]);
      total += l;
    }
    for (let i = 0; i < MARK * MARK; i++) {
      if (a[i * 4 + 3] < 128 || data[i * 4 + 3]) continue; // where strokes cross, the earlier one owns the grass
      const x = i % MARK, y = Math.floor(i / MARK);
      let best = 1e9, p = pts[0], sx = 0, sy = 0;
      for (const o of pts) {
        const e = (o[0] - x) ** 2 + (o[1] - y) ** 2, w = 1 / (e + 40) ** 2;
        sx += o[2] * w; sy += o[3] * w;
        if (e < best) { best = e; p = o; }
      }
      const l = Math.hypot(sx, sy) || 1;
      data.set([128 + sx / l * 120, 128 + sy / l * 120, p[4] / total * 255, (n + 1) * 20], i * 4);
    }
  });
  return data;
}

const COMMON = `
precision highp float;
uniform float uTime, uNight, uSpring, uWind, uLow;
uniform vec3 uCam, uSun;
uniform sampler2D tFlow, tMark, tOld;
uniform float uPress[4], uOld[9], uHot[2], uSheen;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }
vec3 tone(vec3 dusk, vec3 night, vec3 spring){ return mix(mix(dusk,night,uNight),spring,uSpring); }
vec3 mist(){ return tone(vec3(.86,.545,.44),vec3(.115,.150,.235),vec3(.90,.80,.74)); }
// Long travelling fronts: what an eye reads as wind crossing a field.
float gust(vec2 p){ vec2 q=vec2(p.x*.90+p.y*.44,-p.x*.44+p.y*.90);
  float a=vn(vec2(q.x*.17-uTime*.62,q.y*.075+3.)), b=vn(vec2(q.x*.46-uTime*1.15,q.y*.20));
  return smoothstep(.28,.86,a*.72+b*.34); }
vec2 air(vec2 p){ vec2 f=(texture2D(tFlow,p/${FLOW}.+.5).rg-.50196)*3.64; return f*smoothstep(${FLOW / 2}.,${FLOW / 2 - 3}.,max(abs(p.x),abs(p.y))); }
// xy: lie direction, z: how far the blade is down, w: highlight
vec4 mark(vec2 p){
  vec2 uv=p/${SPAN.toFixed(2)}+.5; if(max(abs(uv.x-.5),abs(uv.y-.5))>.499) return vec4(0.);
  vec4 o=vec4(0.), a=texture2D(tMark,uv), b=texture2D(tOld,uv);
  int i=int(a.a*12.75+.5)-1, j=int(b.a*12.75+.5)-1;
  if(j>=0){ float v=0.; for(int k=0;k<9;k++) if(k==j) v=uOld[k];
    o=vec4((b.rg-.502)*2.1,smoothstep(0.,.10,v*1.1-b.b),j<3?uHot[0]:uHot[1]); }
  if(i>=0){ float v=0.; for(int k=0;k<4;k++) if(k==i) v=uPress[k];
    float d=smoothstep(0.,.10,v*1.1-a.b); if(d>o.z) o=vec4((a.rg-.502)*2.1,d,0.); }
  return o; }
vec3 sky(vec3 d){
  float el=max(d.y,0.), sd=acos(clamp(dot(d,uSun),-1.,1.));
  vec3 c=mix(mist(),tone(vec3(.60,.40,.46),vec3(.055,.085,.165),vec3(.70,.74,.76)),smoothstep(.0,.20,el));
  c=mix(c,tone(vec3(.17,.17,.30),vec3(.012,.022,.058),vec3(.36,.52,.64)),smoothstep(.12,.72,el));
  float cl=fbm(vec2(atan(d.x,-d.z)*2.2+uTime*.008,el*11.)); cl=smoothstep(.46,.80,cl)*smoothstep(.02,.12,el)*smoothstep(.62,.2,el);
  c=mix(c,tone(vec3(1.02,.60,.42),vec3(.13,.16,.25),vec3(1.,.93,.88)),cl*.55);
  c+=tone(vec3(1.,.42,.16),vec3(.16,.2,.3),vec3(.7,.48,.3))*(exp(-sd*6.)*.42+exp(-sd*22.)*.5);
  c=mix(c,tone(vec3(1.5,.96,.58),vec3(.90,.93,.98),vec3(1.35,1.12,.88)),smoothstep(.050,.0475,sd));
  if(uNight>.02){ vec2 q=vec2(atan(d.x,-d.z)*52.,el*58.), id=floor(q); float r=h21(id);
    vec2 o=vec2(h21(id+7.1),h21(id+3.3))*.7+.15;
    c+=vec3(.9,.95,1.)*smoothstep(.08*(.4+r),0.,length(fract(q)-o))*step(.72,r)*(.7+.3*sin(uTime*(1.+r)+r*60.))*uNight*(1.-uSpring)*smoothstep(.06,.3,el); }
  for(int i=0;i<3;i++){ float k=float(i),a=atan(d.x,-d.z),h=(.066-.017*k)*(.35+1.3*fbm(vec2(a*(2.4+k*1.9)+k*9.,k)));
    vec3 far=tone(vec3(.50,.32,.36),vec3(.075,.105,.175),vec3(.56,.60,.61))*(1.-.2*k);
    c=mix(c,mix(mist(),far,smoothstep(-.01,h,d.y)*(.60+.13*k)),smoothstep(h+.0016,h-.0016,d.y)); }
  return c; }
vec3 grass(float patchy, float up, float shine, float rnd){
  vec3 root=tone(vec3(.045,.052,.060),vec3(.012,.034,.056),vec3(.045,.085,.040));
  vec3 body=mix(tone(vec3(.150,.132,.105),vec3(.030,.078,.112),vec3(.165,.225,.120)),tone(vec3(.31,.215,.135),vec3(.052,.118,.150),vec3(.275,.325,.165)),patchy*.75+rnd*.35);
  vec3 tip=tone(vec3(.82,.50,.30),vec3(.180,.300,.370),vec3(.64,.64,.38));
  vec3 c=mix(root,mix(body,tip,up*up*.62),smoothstep(-.1,.75,up));
  return c+tone(vec3(1.05,.62,.40),vec3(.46,.66,.80),vec3(.80,.78,.50))*shine; }
vec3 press(vec3 c, float down, float hot, float n){
  vec3 silver=tone(vec3(1.10,.80,.60),vec3(.80,.93,1.02),vec3(1.02,.99,.80))*(.52+.62*n);
  c=mix(c,silver,down*mix(.70,.92,uSheen)); return mix(c,vec3(1.22,.60,.30)*(.6+.6*n),down*hot*.85); }
vec3 haze(vec3 c, float d){ return mix(c,mist(),clamp(1.-exp(-pow(max(d-7.,0.),1.35)*mix(.0030,.0058,uLow)),0.,1.)); }`;

const QUAD = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }';
const BACK = COMMON + `
varying vec2 vUv; uniform mat4 uInv;
void main(){
  vec4 far=uInv*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(far.xyz/far.w-uCam);
  if(d.y>=-.0005){ gl_FragColor=vec4(sky(d),1.); return; }
  float t=-uCam.y/d.y; vec2 p=uCam.xz+d.xz*t; float g=gust(p)*uWind; vec4 m=mark(p);
  float near=smoothstep(38.,9.,length(p)), fine=vn(p*vec2(9.,22.)), low=smoothstep(.02,.35,-d.y);
  vec3 c=grass(fbm(p*.21),mix(.62,.30+.22*fine,near*low),g*.24*(.5+fine)*(1.-near*.45),fine);
  c*=mix(1.,.55+.4*fine,near*low);
  c=press(c,m.z*.8,m.w,fine);
  gl_FragColor=vec4(haze(c,t),1.); }`;

const BEND = `
// Skip the wind maths for anything the camera cannot see.
bool unseen(vec2 p){ vec4 q=projectionMatrix*viewMatrix*vec4(p.x,.3,p.y,1.); return q.w<-1.5||max(abs(q.x),abs(q.y))>q.w+2.6; }
vec2 lean(vec2 p, vec4 r, out float down, out float hot){
  float g=gust(p); vec4 m=mark(p); down=m.z; hot=m.w; vec2 a=air(p);
  vec2 w=vec2(.92,.40)*(g*1.25*uWind+.10)+(r.xy-.5)*.75;
  w+=vec2(sin(uTime*(2.1+r.z)+r.w*40.+p.x),cos(uTime*(1.7+r.z)+r.w*31.))*.07*(uWind+.25)*(1.+g);
  w+=a*1.9; w+=vec2(sin(uTime*9.+r.w*50.),cos(uTime*8.+r.z*50.))*.10*min(length(a),1.);
  vec2 l=m.xy+(r.xy-.5)*.42; return mix(w,l*2.05+w*.06,down); }`;

const BLADE_V = COMMON + BEND + `
attribute vec4 aAt, aRnd; varying vec3 vP, vT; varying vec4 vK; varying vec3 vG;
void main(){
  vec2 p=aAt.xy; if(unseen(p)){ gl_Position=vec4(2.,2.,2.,1.); return; } float down,hot; vec2 l=lean(p,aRnd,down,hot); float th=clamp(length(l),.02,2.15); vec2 d=l/max(length(l),1e-3);
  float t=position.y, h=aAt.z*mix(1.,1.18,down), a=th*t;
  vec3 c=vec3(p.x,0.,p.y)+vec3(d.x,0.,d.y)*h*(1.-cos(a))/th+vec3(0.,h*sin(a)/th+.02+aRnd.w*.05,0.);
  c.y=max(c.y,.015+aRnd.w*.06);
  vT=normalize(vec3(d.x*sin(a),cos(a),d.y*sin(a))+1e-4);
  vec3 v=normalize(uCam-c), side=normalize(cross(vT,v)+1e-5);
  float dist=length(uCam-c), wide=aAt.w*(1.-t*t*.94)*mix(1.,1.35,down)*(1.+smoothstep(8.,34.,dist)*2.2)*(.22+.78*smoothstep(.5,4.5,dist))*step(.55,dist);
  c+=side*position.x*wide; vP=c; vK=vec4(t,down,hot,aRnd.w); vG=vec3(fbm(p*.21),gust(c.xz)*uWind,min(length(air(c.xz)),1.));
  gl_Position=projectionMatrix*viewMatrix*vec4(c,1.); }`;
const BLADE_F = COMMON + `
varying vec3 vP, vT; varying vec4 vK; varying vec3 vG;
void main(){
  vec3 v=normalize(uCam-vP), t=normalize(vT), h=normalize(uSun+v);
  float th=dot(t,h), s=pow(max(1.-th*th,0.),18.), back=pow(max(dot(-v,uSun),0.),3.);
  float g=vG.y, shine=s*(.10+.34*g)*vK.x+g*g*.13*vK.x+back*vK.x*vK.x*.34*(1.-uNight*.6);
  vec3 c=grass(vG.x,vK.x,shine,vK.w); c+=tone(vec3(.62,.40,.27),vec3(.22,.32,.40),vec3(.46,.47,.26))*vG.z*vK.x;
  c=press(c,vK.y*(.35+.65*vK.x),vK.z,vK.w*.6+s*.6);
  gl_FragColor=vec4(haze(c,length(uCam-vP)),1.); }`;

const PLUME_V = COMMON + BEND + `
attribute vec4 aAt, aRnd; varying vec2 vQ; varying vec3 vP; varying float vR;
void main(){
  vec2 p=aAt.xy; if(unseen(p)){ gl_Position=vec4(2.,2.,2.,1.); return; } float down,hot; vec2 l=lean(p,aRnd,down,hot)*.62; float th=clamp(length(l),.02,1.6); vec2 d=l/max(length(l),1e-3);
  float stem=step(position.y,.5), t=position.y, h=aAt.z*smoothstep(1.7,2.8,length(uCam-vec3(p.x,.8,p.y))), a=th*t*t*1.15;
  vec3 c=vec3(p.x,0.,p.y)+vec3(d.x,0.,d.y)*h*t*sin(a)+vec3(0.,h*t*cos(a),0.);
  vec3 tg=normalize(vec3(d.x*sin(a*1.6),cos(a*1.6),d.y*sin(a*1.6))+1e-4), side=normalize(cross(tg,normalize(uCam-c)));
  c+=side*position.x*mix(.10*h,.006,stem); vQ=vec2(position.x,t); vP=c; vR=aRnd.w;
  gl_Position=projectionMatrix*viewMatrix*vec4(c,1.); }`;
const PLUME_F = COMMON + `
varying vec2 vQ; varying vec3 vP; varying float vR;
void main(){
  float u=(vQ.y-.52)/.48, d=length(uCam-vP); vec3 c;
  if(vQ.y<.501) c=grass(.5,.5,.02,vR); else if(u<0.) discard;
  else { float e=abs(vQ.x)*2., w=sin(pow(u,.62)*3.0)*.85+.05, br=vn(vec2(vQ.x*26.+u*9.*sign(vQ.x),u*30.-abs(vQ.x)*34.+vR*40.));
    float k=e/max(w,.02); if(k>.35+br*.75) discard;
    float back=pow(max(dot(normalize(vP-uCam),uSun),0.),4.);
    c=mix(tone(vec3(.40,.27,.24),vec3(.13,.17,.24),vec3(.62,.56,.46)),tone(vec3(1.02,.72,.55),vec3(.44,.52,.63),vec3(1.,.95,.84)),(1.-k*.55)*(.35+.65*br));
    c+=tone(vec3(1.1,.62,.34),vec3(.25,.3,.38),vec3(.6,.5,.35))*back*(.25+.7*k); }
  gl_FragColor=vec4(haze(c,d),1.); }`;

const BLOOM_V = COMMON + BEND + `
attribute vec4 aAt, aRnd; varying vec2 vQ; varying vec3 vP; varying float vR;
void main(){
  vec2 p=aAt.xy; if(unseen(p)){ gl_Position=vec4(2.,2.,2.,1.); return; } float down,hot; vec2 l=lean(p,aRnd,down,hot)*.5;
  float o=smoothstep(0.,.22,uSpring*1.45-.15-aAt.w*.95+.0*l.x); o=o*(1.+.35*sin(o*3.14159))*(1.-smoothstep(.1,.6,down))*step(.30,fbm(p*.33+5.)+aRnd.y*.12-.12);
  vec3 n=normalize(vec3(l.x*.7,1.,l.y*.7+.42)), x=normalize(cross(n,vec3(0.,.2,1.))), y=cross(x,n);
  vec3 c=vec3(p.x+l.x*aAt.z*.6,aAt.z*(1.-.16*dot(l,l)),p.y+l.y*aAt.z*.6)+(x*position.x+y*position.y)*(.060+.075*aRnd.z)*o;
  vQ=position.xy; vP=c; vR=aRnd.w; gl_Position=projectionMatrix*viewMatrix*vec4(c,1.); if(o<.01) gl_Position=vec4(2.,2.,2.,1.); }`;
const BLOOM_F = COMMON + `
varying vec2 vQ; varying vec3 vP; varying float vR;
void main(){ float r=length(vQ), a=atan(vQ.y,vQ.x)+vR*6.; if(r>.60+.38*abs(cos(a*2.5))) discard;
  vec3 c=mix(vec3(1.03,.97,.93),mix(vec3(.97,.74,.73),vec3(.82,.36,.38),step(.90,vR)),step(.58,vR)*(.45+.55*(1.-r)));
  c*=.78+.26*abs(cos(a*2.5)); c=mix(vec3(.95,.70,.22),c,smoothstep(.16,.24,r)); gl_FragColor=vec4(haze(c,length(uCam-vP)),1.); }`;

const SEED_V = COMMON + `
attribute vec4 aAt; varying vec2 vQ; varying float vA; uniform float uPetal;
void main(){ vec3 c=aAt.xyz; float d=length(uCam-c), s=(.022+.020*fract(aAt.w*7.))*(1.+uPetal*.9); vA=smoothstep(.5,1.8,d)*smoothstep(34.,18.,d);
  float r=uTime*(1.+fract(aAt.w*3.))+aAt.w*20.; vec2 q=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy; vQ=position.xy;
  vec4 m=viewMatrix*vec4(c,1.); m.xy+=q*s*vec2(1.,mix(1.,.55+.4*sin(r*1.7),uPetal)); gl_Position=projectionMatrix*m; }`;
const SEED_F = COMMON + `
varying vec2 vQ; varying float vA; uniform float uPetal, uSeeds;
void main(){ float r=length(vQ), a=mix(exp(-r*r*7.)+.45*exp(-abs(vQ.x)*22.)*step(r,.95)+.45*exp(-abs(vQ.y)*22.)*step(r,.95),smoothstep(1.,.8,length(vQ*vec2(1.,1.5))),uPetal);
  gl_FragColor=vec4(mix(tone(vec3(1.35,.98,.72),vec3(.78,.88,1.),vec3(1.1,1.,.9)),vec3(1.05,.68,.66),uPetal),a*vA*uSeeds*.9); }`;

const KITE_V = `
attribute vec3 aCol; attribute float aTail; uniform float uTime; uniform vec3 uKite; varying vec3 vC; varying vec3 vP;
void main(){ vec3 p=position; float w=aTail;
  p.x+=sin(uTime*2.6-w*3.4)*.20*w; p.z+=cos(uTime*2.1-w*2.7)*.26*w; p.y+=sin(uTime*1.7-w*2.)*.05*w;
  float r=.20+sin(uTime*.8)*.12; p.xy=mat2(cos(r),sin(r),-sin(r),cos(r))*p.xy; p.z-=p.y*.42;
  vC=aCol; vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(uKite+p,1.); }`;
const KITE_F = `precision highp float; varying vec3 vC, vP; uniform float uKiteA;
void main(){ if(uKiteA<.01) discard; gl_FragColor=vec4(vC,uKiteA); }`;

const BLUR = `precision highp float; varying vec2 vUv; uniform sampler2D tA; uniform vec2 uStep; uniform float uCut;
void main(){ vec3 s=vec3(0.); float w=0.; for(int i=-5;i<=5;i++){ float g=exp(-float(i*i)/11.); vec3 c=texture2D(tA,vUv+uStep*float(i)).rgb;
  if(uCut>0.) c*=smoothstep(uCut,uCut+.5,max(max(c.r,c.g),c.b)); s+=c*g; w+=g; } gl_FragColor=vec4(s/w,1.); }`;
const FINAL = COMMON + `
varying vec2 vUv; uniform sampler2D tA, tB; uniform float uDim, uVeil;
void main(){ vec2 p=vUv-.5; vec3 c=texture2D(tA,vUv).rgb+texture2D(tB,vUv).rgb*.55;
  float m=max(max(c.r,c.g),c.b); c*=1./(1.+max(m-.82,0.)*.85);
  float l=dot(c,vec3(.3,.59,.11)); c=mix(c,c*c*(3.-2.*c),.22); c=mix(vec3(l),c,1.06); c*=mix(vec3(1.),vec3(1.05,.97,1.13),4.*uNight*(1.-uNight));
  c*=1.-dot(p,p)*.62; c+=(h21(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.018;
  vec3 page=tone(vec3(.085,.070,.105),vec3(.012,.020,.045),vec3(.10,.105,.115));
  c=mix(c,page,uDim); c=mix(c,page,smoothstep(uVeil,uVeil*.2,vUv.y)*.66); gl_FragColor=vec4(c,1.); }`;

export function createWorld({ strokes, medians, old, flow, query, win = globalThis }) {
  let T = null, renderer, cam, scene, seeds, flowTex, line, quadScene, quadCam, quad, blur, final, rt, sizeKey = '', failed = false;
  let quality = 1, slow = 0, stuck = 0, blades = null, calm = 0, retries = 6, lastAt = 0;
  const fixed = query?.get('quality') === 'high', U = {}, uni = (k, v) => (U[k] ||= { value: v });
  const pool = [], r = rng(77);
  for (let i = 0; i < SEEDS; i++) pool.push({ x: r() * 40 - 20, y: 0.3 + r() ** 2 * 7, z: r() * 40 - 20, w: r(), vy: 0 });
  const canvas = win.document?.createElement?.('canvas');
  const ready = (async () => {
    try {
      if (!canvas) throw new Error('no canvas');
      init(await import(/* @vite-ignore */ THREE_CDN));
    } catch (e) { failed = true; console.warn('WebGL unavailable, using the 2D painting:', e?.message || e); }
  })();

  function init(THREE) {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.autoClear = false; renderer.setPixelRatio(1);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); failed = true; });
    cam = new THREE.PerspectiveCamera(40, 1, 0.08, 600);
    const tex = (d, n, filter) => { const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = filter; t.needsUpdate = true; return t; };
    flowTex = tex(flow.bytes, CELLS, THREE.LinearFilter);
    const shared = {
      uTime: uni('uTime', 0), uNight: uni('uNight', 0), uSpring: uni('uSpring', 0), uWind: uni('uWind', 0.5), uLow: uni('uLow', 1),
      uCam: uni('uCam', new THREE.Vector3()), uSun: uni('uSun', new THREE.Vector3(0.24, 0.12, -1).normalize()),
      tFlow: { value: flowTex }, tMark: { value: tex(markTexture(strokes, medians), MARK, THREE.NearestFilter) },
      tOld: { value: tex(markTexture(old.strokes, old.medians), MARK, THREE.NearestFilter) },
      uPress: uni('uPress', [0, 0, 0, 0]), uOld: uni('uOld', new Array(9).fill(0)), uHot: uni('uHot', [0, 0]), uSheen: uni('uSheen', 0),
    };
    const mat = (vertexShader, fragmentShader, more = {}, opt = {}) =>
      new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...more }, toneMapped: false, side: THREE.DoubleSide, ...opt });
    const plane = new THREE.PlaneGeometry(2, 2);
    scene = new THREE.Scene();
    const add = (geo, m, order = 0) => { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; };
    const strip = rows => {
      const pos = [], idx = [];
      rows.forEach((t, i) => { pos.push(-0.5, t, 0, 0.5, t, 0); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
    };
    const sow = (geo, count, place) => {
      const a = new Float32Array(count * 4), b = new Float32Array(count * 4);
      for (let i = 0; i < count; i++) { a.set(place(i), i * 4); b.set([r(), r(), r(), r()], i * 4); }
      geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(a, 4)); geo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(b, 4));
      geo.instanceCount = count; return geo;
    };
    const disc = (a, b) => { const q = Math.sqrt(a * a + r() * (b * b - a * a)), th = r() * Math.PI * 2; return [q * Math.cos(th), q * Math.sin(th)]; };
    add(plane, mat(QUAD, BACK, { uInv: uni('uInv', new THREE.Matrix4()) }, { depthTest: false, depthWrite: false }), -1);
    const total = win.matchMedia?.('(pointer: coarse)').matches ? 70000 : 150000;
    blades = sow(strip([0, 0.3, 0.58, 0.82, 1]), total, i => {
      // Even over the character, then thinning outward with no visible border.
      let q; do q = 42 * Math.sqrt(r()); while (r() > 1 / (1 + (q / 12) ** 3.4));
      const th = r() * Math.PI * 2, far = clamp((q - 8) / 14);
      return [q * Math.cos(th), q * Math.sin(th), (0.40 + 0.24 * far) * (0.65 + r() * 0.7), 0.027 + 0.016 * far];
    });
    blades.total = total; add(blades, mat(BLADE_V, BLADE_F));
    add(sow(strip([0, 0.26, 0.5, 0.505, 0.62, 0.74, 0.86, 1]), 3400, () => { const [x, z] = disc(10.8, 40); return [x, z, 1.05 + r() * 0.85, 0]; }), mat(PLUME_V, PLUME_F));
    const card = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', plane.getAttribute('position')); g.setIndex(plane.getIndex()); return g; };
    add(sow(card(), 5200, () => { const [x, z] = disc(0, 24); return [x, z, 0.36 + r() * 0.3, clamp(Math.hypot(x, z - 4) / 26 + r() * 0.12)]; }), mat(BLOOM_V, BLOOM_F));
    const sg = card(); seeds = new THREE.InstancedBufferAttribute(new Float32Array(SEEDS * 4), 4); seeds.setUsage(THREE.DynamicDrawUsage);
    sg.setAttribute('aAt', seeds); sg.instanceCount = SEEDS;
    add(sg, mat(SEED_V, SEED_F, { uPetal: uni('uPetal', 0), uSeeds: uni('uSeeds', 1) }, { transparent: true, depthWrite: false }), 3);

    // Kite: vermilion paper, four lit facets, two silk tails.
    const kp = [], kc = [], kt = [], tri = (pts, col, tail = [0, 0, 0]) => pts.forEach((p, i) => { kp.push(...p); kc.push(...col); kt.push(tail[i]); });
    const top = [0, 0.95, 0], bot = [0, -1.15, 0], lft = [-0.86, 0.2, -0.16], rgt = [0.86, 0.2, -0.16], mid = [0, 0.2, 0.1];
    tri([top, lft, mid], [0.80, 0.21, 0.13]); tri([top, mid, rgt], [0.96, 0.36, 0.20]); tri([bot, mid, lft], [0.62, 0.13, 0.10]); tri([bot, rgt, mid], [0.86, 0.27, 0.16]);
    for (const s of [-1, 1]) for (let i = 0; i < 16; i++) {
      const y = -1.1 - i * 0.2, x = s * 0.1, a = [x - 0.045, y, 0], b = [x + 0.045, y, 0], c = [x - 0.045, y - 0.2, 0], d = [x + 0.045, y - 0.2, 0], u = i / 6, v = (i + 1) / 6;
      tri([a, b, c], [0.98, 0.84, 0.66], [u, u, v]); tri([b, d, c], [0.98, 0.84, 0.66], [u, v, v]);
    }
    const kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3)); kg.setAttribute('aCol', new THREE.Float32BufferAttribute(kc, 3)); kg.setAttribute('aTail', new THREE.Float32BufferAttribute(kt, 1));
    add(kg, mat(KITE_V, KITE_F, { uKite: uni('uKite', new THREE.Vector3()), uKiteA: uni('uKiteA', 0) }, { transparent: true }), 2);
    line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(41 * 3), 3)),
      new THREE.LineBasicMaterial({ color: 0xffe6cc, transparent: true, opacity: 0 }));
    line.frustumCulled = false; line.renderOrder = 2; scene.add(line);

    quadScene = new THREE.Scene(); quadCam = new THREE.Camera();
    blur = mat(QUAD, BLUR, { tA: { value: null }, uStep: { value: new THREE.Vector2() }, uCut: { value: 0 } }, { depthTest: false, depthWrite: false });
    final = mat(QUAD, FINAL, { tA: { value: null }, tB: { value: null }, uDim: uni('uDim', 0), uVeil: uni('uVeil', 0.2) }, { depthTest: false, depthWrite: false });
    quad = new THREE.Mesh(plane, final); quad.frustumCulled = false; quadScene.add(quad);
    T = THREE;
  }

  function resize(w, h) {
    const key = w + 'x' + h;
    if (key === sizeKey) return;
    sizeKey = key; renderer.setSize(w, h, false);
    for (const t of Object.values(rt || {})) t.dispose();
    const make = (k, samples = 0, depthBuffer = false) => new T.WebGLRenderTarget(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), { type: T.HalfFloatType, samples, depthBuffer });
    rt = { main: make(1, 4, true), a: make(0.25), b: make(0.25) };
  }
  const pass = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };

  return {
    ready, canvas, pool,
    get live() { return !!T && !failed; },
    get settled() { return !!T || failed; },
    get quality() { return quality; },
    drift(s, wind) {
      for (const p of pool) {
        const [ax, az] = flow.at(p.x, p.z), k = Math.hypot(ax, az), t = p.w * 30;
        p.vy += (k * 1.6 - 0.05 + Math.sin(t + p.x * 0.6) * 0.12 - p.vy) * (1 - Math.exp(-s * 2));
        p.x += (0.5 + wind * 2.6 + ax * 6) * s * (0.7 + p.w * 0.6); p.z += (0.2 + wind * 1.1 + az * 6) * s * (0.7 + p.w * 0.6); p.y += p.vy * s;
        if (p.x > 20) p.x -= 40; if (p.x < -20) p.x += 40; if (p.z > 20) p.z -= 40; if (p.z < -20) p.z += 40;
        if (p.y < 0.25) p.y = 0.25; if (p.y > 9) p.y = 0.4;
      }
    },
    render(view, s, sw, sh, dpr) {
      const now = win.performance.now(), gap = now - lastAt;
      lastAt = now;
      if (!fixed && gap < 8000) {
        // Shed resolution first; a machine that still cannot keep up gets the 2D painting.
        // A steady 30 fps is a display cap or a brief stall, not a weak GPU.
        slow = gap > 40 ? slow + Math.min(8, gap / 25) : Math.max(0, slow - 0.4);
        stuck = gap > 600 ? stuck + 1 : 0;
        if (stuck > 3) { failed = true; return; }
        calm = gap < 22 ? calm + 1 : 0;
        if (calm > 150 && quality < 1 && retries > 0) { calm = 0; retries--; quality = Math.min(1, quality / 0.72); }
        if (slow > 28) {
          slow = calm = 0;
          if (quality > 0.4) quality *= 0.72; else if (gap > 110) { failed = true; return; }
        }
      }
      blades.instanceCount = Math.round(blades.total * quality);
      const k = Math.min(dpr, 1.6) * quality;
      resize(Math.max(2, Math.round(sw * k)), Math.max(2, Math.round(sh * k)));
      cam.fov = view.fov; cam.aspect = view.ar; cam.updateProjectionMatrix();
      cam.projectionMatrix.elements[8] = view.shiftX; cam.projectionMatrix.elements[9] = view.shiftY;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      cam.position.set(...view.pos); cam.up.set(view.roll || 0, 1, 0); cam.lookAt(...view.at); cam.updateMatrixWorld();
      U.uInv.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse); U.uCam.value.copy(cam.position);
      for (const n of ['uTime', 'uNight', 'uSpring', 'uWind', 'uSheen', 'uPetal', 'uSeeds', 'uKiteA', 'uDim', 'uVeil']) U[n].value = s[n];
      for (const n of ['uPress', 'uOld', 'uHot']) for (let i = 0; i < s[n].length; i++) U[n].value[i] = s[n][i];
      U.uLow.value = clamp(1 - (view.pos[1] - 2) / 9);
      U.uSun.value.set(0.24, 0.12 + 0.16 * s.uNight + 0.1 * s.uSpring, -1).normalize();
      flowTex.needsUpdate = true;
      pool.forEach((p, i) => seeds.array.set([p.x, p.y, p.z, p.w], i * 4)); seeds.needsUpdate = true;
      line.visible = s.uKiteA > 0.01; line.material.opacity = s.uKiteA * 0.55;
      if (line.visible) {
        U.uKite.value.set(...s.kite);
        const a = line.geometry.getAttribute('position'), [x0, y0, z0] = s.hand;
        for (let i = 0; i <= 40; i++) { const t = i / 40, sag = Math.sin(Math.PI * t) * 1.1; a.setXYZ(i, x0 + (s.kite[0] - x0) * t, y0 + (s.kite[1] + 0.2 - y0) * t - sag, z0 + (s.kite[2] - z0) * t); }
        a.needsUpdate = true;
      }
      renderer.setRenderTarget(rt.main); renderer.clear(); renderer.render(scene, cam);
      const { tA, uStep, uCut } = blur.uniforms, px = 1 / rt.a.width, py = 1 / rt.a.height;
      tA.value = rt.main.texture; uCut.value = 0.98; uStep.value.set(px, 0); pass(blur, rt.a);
      uCut.value = 0; tA.value = rt.a.texture; uStep.value.set(0, py); pass(blur, rt.b);
      tA.value = rt.b.texture; uStep.value.set(px * 2.4, 0); pass(blur, rt.a);
      tA.value = rt.a.texture; uStep.value.set(0, py * 2.4); pass(blur, rt.b);
      final.uniforms.tA.value = rt.main.texture; final.uniforms.tB.value = rt.b.texture;
      pass(final, null);
    },
  };
}
