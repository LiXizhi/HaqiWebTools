// Five bowls seen from above, each in its own glaze: celadon, white, hare's-fur black, Jun blue, coarse clay.
// The profile is r^2.2, so more water means a wider surface; ripples bend everything beneath them.
export const CURVE = 2.2;
export const LAYOUT = {
  wide: [[0, .2, 1.72], [-3.55, 1.15, 1.32], [3.35, 1.35, 1.16], [-2.75, -2.0, 1.08], [3.05, -1.75, 1.4]],
  tall: [[0, .35, 1.5], [-1.75, 3.05, 1.18], [1.8, 2.75, 1.0], [-1.95, -2.1, .98], [1.55, -2.45, 1.26]],
};
const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uCentre; uniform float uUnit, uTime, uLamp, uMoon, uForm, uGap, uStaple, uDuo, uWarm, uRain; uniform vec4 uB[5]; uniform vec4 uR[5]; uniform vec4 uS[5]; uniform sampler2D uMask;
out vec4 o;
float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+17.1; a*=.5; } return s; }
// Crackle: distance to the nearest Voronoi border.
float crackle(vec2 p){ vec2 i=floor(p), f=fract(p); float a=9., b=9.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float d=length(g+vec2(h1(i+g),h1(i+g+37.))-f); if(d<a){ b=a; a=d; } else b=min(b,d); } return b-a; }
const vec3 LAMP = vec3(1.,.74,.47), MOON = vec3(.56,.72,.95);
vec3 floorAt(vec2 p){
  float w = 1.55, k = floor(p.y/w), y = fract(p.y/w), s = h1(vec2(k,3.)), x = p.x+s*20.;
  float g = fbm(vec2(x*.35,p.y*5.+s*9.)), v = fbm(vec2(x*.9+g*1.4,p.y*17.));
  vec3 c = mix(vec3(.17,.105,.07), vec3(.33,.215,.14), g*.75+v*.35)*(.8+.35*s);
  c *= smoothstep(0.,.018,y)*smoothstep(1.,.985,y)*.75+.25; float wet = smoothstep(.52,.66,fbm(p*.55+3.)); return mix(c, c*.52+vec3(.01,.02,.022), wet*uRain*.8);
}
vec3 glaze(int k, vec2 q, float r){
  float a = atan(q.y,q.x), n = fbm(q*5.+float(k)*7.); vec3 c;
  if(k==0){ c = mix(vec3(.38,.56,.47), vec3(.66,.79,.67), smoothstep(.1,.95,r)+.25*(n-.5)); float e = crackle(q*5.6+2.); c = mix(c*vec3(.72,.62,.50), c, smoothstep(.0,.035,e)*.5+.5); }
  else if(k==1){ c = mix(vec3(.60,.61,.57), vec3(.76,.74,.68), smoothstep(0.,.9,r)+.2*(n-.5)); }
  else if(k==2){ float f = fbm(vec2(a*13.,r*2.2-1.)), f2 = n2(vec2(a*46.,r*3.)); c = mix(vec3(.035,.03,.035), vec3(.50,.29,.13), smoothstep(.36,.95,f*.75+f2*.35)*smoothstep(.12,.9,r)); c += vec3(.24,.27,.30)*smoothstep(.72,.98,f2)*smoothstep(.3,.8,r)*.5; }
  else if(k==3){ float s = smoothstep(.50,.72,fbm(q*2.1+5.)); c = mix(vec3(.36,.52,.70), vec3(.66,.79,.87), smoothstep(.1,.95,r)+.4*(n-.5)); c = mix(c, vec3(.56,.20,.38), s*.8); }
  else { c = mix(vec3(.36,.215,.13), vec3(.60,.40,.26), .45+.5*sin(r*46.+n*3.)*.3+.3*n); c *= .82+.3*step(.12,h1(floor(q*46.))); }
  float rim = smoothstep(.90,.95,r); c = mix(c, k==1 ? vec3(.86,.80,.68) : k==4 ? c*.8 : vec3(.42,.26,.15), rim*.72); return c;
}
void main(){
  vec2 px = vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y), p = (px-uCentre)/uUnit*vec2(1.,-1.), scr = px/uRes-.5; float aa = 1./uUnit;
  vec3 light = LAMP*uLamp*(1.12*exp(-dot(scr-vec2(-.16,-.22),scr-vec2(-.16,-.22))*3.4)+.12) + vec3(.045,.065,.085) + MOON*uMoon*.16;
  vec3 base = floorAt(p); float sh = 1., waves = 0., pool = 0.;
  for(int i=0;i<5;i++){ vec2 v = p-uB[i].xy; float R = uB[i].z, d = length(v)-R; sh *= 1.-uS[i].w*.62*smoothstep(.5,-.15,length(v-vec2(.22,-.26)*R*uLamp)-R); sh *= 1.-uS[i].w*.35*smoothstep(.18,0.,d);
    float g = uS[i].x; waves += g*cos(d*5.6-uTime*2.1)*exp(-max(d,0.)*.42); pool += exp(-pow(length(v)/(R*1.36),6.)); }
  vec3 c = base*light*sh*1.5 + (vec3(dot(base,vec3(.4)))*.8+base*.2)*vec3(.50,.70,1.)*uMoon*min(pool,1.)*2.5*sh + vec3(1.,.77,.42)*smoothstep(.10,.62,waves)*.24*(.6+.4*uLamp);
  for(int i=0;i<5;i++){
    vec4 B = uB[i]; if(uS[i].w < .01) continue; vec2 q = (p-B.xy)/B.z; float e = aa/B.z;
    if(i==1 && uGap > .001){ float j = (abs(fract(q.y*2.6)-.5)-.25)*.26+q.y*.22, s = q.x > j ? 1. : -1.; vec2 t = q-vec2(s*uGap,s*uGap*.18); float jj = (abs(fract(t.y*2.6)-.5)-.25)*.26+t.y*.22; if((t.x > jj) != (s > 0.)) continue; q = t; }
    float r = length(q); if(r > 1.+e) continue; vec2 dir = q/max(r,1e-3);
    float fill = B.w, rw = pow(max(fill,1e-4),1./${CURVE}), slope = ${CURVE}*pow(r,${CURVE - 1})*.62;
    vec3 N = normalize(vec3(-dir*slope,1.)); if(r > .93){ float t = (r-.965)/.035; N = normalize(vec3(dir*t*1.6,1.)); }
    vec3 Ld = normalize(vec3(-.55,.62,.75)); vec2 bend = vec2(0.); float crest = 0.; bool wet = r < rw && fill > .004;
    if(wet){ for(int k=0;k<3;k++){ float t = uR[i][k]; if(t > 6.) continue; float w = r-t*.42, env = exp(-t*.75)*exp(-w*w*26.); float ph = w*44.; bend += dir*cos(ph)*env; crest += sin(ph)*env; float back = r-(2.*rw-t*.42), en2 = exp(-t*1.05)*exp(-back*back*26.)*step(rw,t*.42); bend -= dir*cos(back*44.)*en2*.7; crest += sin(back*44.)*en2*.6; }
      if(i==0 && uDuo > .01){ bend *= 1.-uDuo; crest *= 1.-uDuo; for(int k=0;k<2;k++){ vec2 z = q-vec2(k==0 ? -.42 : .42, 0.); float l = length(z); for(int m=0;m<2;m++){ float t = (k==0 ? uR[0].x : uR[0].w)+float(m)*1.24; if(t > 6.) continue; float w = l-t*.42, env = exp(-t*.42)*exp(-w*w*22.); bend += uDuo*z/max(l,1e-3)*cos(w*40.)*env*1.3; crest += uDuo*sin(w*40.)*env*1.3; } } }
      bend += .05*vec2(n2(q*3.+uTime*.25)-.5, n2(q*3.+9.-uTime*.22)-.5); }
    vec2 s = wet ? q*(1.-.10*(rw-r))+bend*.075 : q; float rs = min(length(s),.985); vec3 g = glaze(i,s,rs);
    float dif = max(dot(N,Ld),0.); vec3 col = g*light*(.42+1.35*dif) + g*MOON*uMoon*(.24+.62*max(dot(N,normalize(vec3(.3,.4,.9))),0.));
    float gl = pow(max(dot(reflect(-Ld,N),vec3(0,0,1)),0.),38.); if(i != 4) col += (LAMP*uLamp*gl*.55+MOON*uMoon*gl*.30)*(1.-float(wet));
    if(i==1 && uStaple > .01){ float j = (abs(fract(q.y*2.6)-.5)-.25)*.26+q.y*.22, d = abs(q.x-j); col *= 1.-.55*smoothstep(.014,.004,d);
      for(int k=0;k<5;k++){ float y = -.66+float(k)*.33, on = clamp(uStaple*5.-float(k),0.,1.), jy = (abs(fract(y*2.6)-.5)-.25)*.26+y*.22; vec2 v = q-vec2(jy,y); float m = max(abs(v.x)-.105*on,abs(v.y)-.017); if(on > 0.){ col *= 1.-.4*smoothstep(.03,.0,max(abs(v.x-.01)-.105*on,abs(v.y+.02)-.017)); col = mix(col, vec3(.88,.66,.34)*(.35+light*.9)*(1.+.6*smoothstep(.0,.014,v.y)), smoothstep(e,-e,m)); } } }
    float mk = uS[i].y; if(mk > .005){ float rt = pow(uS[i].z,1./${CURVE}); col += vec3(1.,.74,.30)*mk*(smoothstep(.016+e,.004,abs(r-rt))*.95+.16*exp(-abs(r-rt)*26.)); }
    if(wet){
      float depth = fill-pow(rs,${CURVE}); vec3 tint = mix(vec3(1.),vec3(.66,.86,.84),clamp(depth*1.3,0.,1.)); col = col*tint*(1.+crest*.32)+light*crest*.035;
      vec2 wn = bend; vec2 lp = q-vec2(-.30,.36)*rw+wn*.30; float hl = smoothstep(.17,.03,length(lp*vec2(1.,1.5))); col += LAMP*uLamp*hl*.85;
      // The same moon in every bowl.
      vec2 mp = q-vec2(.20,.16)*rw+wn*.26; float mr = .19*rw, md = length(mp); col += uMoon*(vec3(1.25,1.22,1.05)*smoothstep(mr,mr-.022,md)*(.84+.3*fbm(mp*14.))+MOON*.5*exp(-md*4.2));
      col += (light*.10+MOON*uMoon*.07)*pow(1.-max(0.,1.-r/rw),3.);
      if(i==0 && uForm > .005){ vec2 uv = px/uRes+vec2(wn.x,-wn.y)*B.z*uUnit*.085/uRes; float m = texture(uMask,uv).r, soft = 0.; for(int k=0;k<6;k++){ float t = float(k)*1.047; soft += texture(uMask,uv+vec2(cos(t),sin(t))*uUnit*.07/uRes).r; } float f = fbm(p*2.2+4.), show = smoothstep(f*.8,f*.8+.25,uForm*1.06); col *= 1.-.25*uForm; col += vec3(1.,.70,.36)*soft/6.*.30*uForm; col = mix(col, vec3(1.,.93,.76)*(.90+.25*crest), m*show); }
      col += (light*.8+MOON*uMoon*.5)*smoothstep(.024,.0,abs(r-rw))*.28;
    }
    if(uWarm > .01 && i==0){ float st = 0.; for(int k=0;k<3;k++){ float z = float(k); vec2 v = p*(.7-.12*z)+vec2(sin(p.y*1.1+uTime*.5+z*2.)*.32,-uTime*(.42+.1*z)); st += smoothstep(.46,.86,fbm(v*1.25+z*9.)); } col += vec3(.95,.86,.74)*st*.20*uWarm*smoothstep(1.05,.2,r); }
    c = mix(c, col, smoothstep(1.+e,1.-e,r)*uS[i].w);
  }
  c *= 1.-.5*smoothstep(.4,1.05,length(scr*vec2(1.,.92))*1.3); c = c/(1.+c*.32)*1.24; c = pow(max(c,0.),vec3(.82)); o = vec4(c+(h1(px)-.5)/255.,1.);
}`;

export function createBowlWorld() {
  const canvas = document.createElement('canvas'), mask = document.createElement('canvas'), pen = mask.getContext('2d'), gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  const world = { canvas, mask, pen, live: false, render() {} }; if (!gl) return world;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('五只碗改用平面画面', gl.getShaderInfoLog(s)); return world; } gl.attachShader(program, s);
  }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return world; gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const slot = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const cache = {}, at = k => cache[k] ??= gl.getUniformLocation(program, k); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); world.live = false; }); world.live = true;
  // Slow devices trade resolution for motion; steady 30 fps keeps full detail.
  let quality = 1, ceiling = 1, last = 0, slow = 0, fast = 0;
  const pace = () => {
    const now = performance.now(), gap = now - last; last = now; if (gap > 1000) return;
    if (gap > 55) { fast = 0; if (++slow >= 4 && quality > .22) { slow = 0; ceiling = quality; quality = Math.max(.22, quality * .6); } }
    else { slow = 0; if (gap < 24 && quality < 1 && ++fast > 240) { fast = 0; quality = Math.min(1, ceiling, quality / .6); ceiling = 1; } }
  };
  const B = new Float32Array(20), R = new Float32Array(20), S = new Float32Array(20);
  world.render = (w, v, spots, dpr) => {
    pace(); const k = Math.min(dpr, 2, 2200 / Math.max(v.sw, v.sh)) * quality, W = Math.max(2, Math.round(v.sw * k)), H = Math.max(2, Math.round(v.sh * k)); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
    w.bowls.forEach((b, i) => { B.set([...spots[i], b.fill], i * 4); R.set([...b.rings, b.echo ?? 9], i * 4); S.set([b.sing, b.mark, b.goal, b.show], i * 4); });
    gl.uniform2f(at('uRes'), W, H); gl.uniform2f(at('uCentre'), v.x * k, v.y * k); gl.uniform1f(at('uUnit'), v.u * k); for (const n of ['uTime', 'uLamp', 'uMoon', 'uForm', 'uGap', 'uStaple', 'uDuo', 'uWarm', 'uRain']) gl.uniform1f(at(n), w[n]);
    gl.uniform4fv(at('uB'), B); gl.uniform4fv(at('uR'), R); gl.uniform4fv(at('uS'), S); if (w.uForm > .005) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return world;
}
