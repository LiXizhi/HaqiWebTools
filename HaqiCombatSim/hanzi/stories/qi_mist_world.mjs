// One mountain, one lake, and the mist between them. Whatever is painted into
// `mask` (hexagram lines, inscriptions) becomes the density of the mist itself.
const VERT = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
out vec4 o;
uniform vec2 uRes; uniform sampler2D uMask;
uniform float uTime, uTall, uLake, uPeak, uDawn, uRain, uMelt, uForm, uRipple, uLift;
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<5;i++){ s += a*n(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 7.3; a *= .5; } return s; }
// A single peak, off centre, its flank broken by ink-dry ridges.
float peak(float x){ float c = mix(.78, .34, uTall), w = mix(.62, .4, uTall), d = (x-c)/w;
  return -.42 + 1.02*exp(-d*d*1.5)*(1.-.16*abs(sin(x*9.+1.))) + .055*(fbm(vec2(x*7., 2.))-.5) + .02*(n(vec2(x*46., 5.))-.5); }
vec3 sky(vec2 p){ float y = clamp((p.y+.42)/1.4, 0., 1.);
  vec3 night = mix(vec3(.36,.43,.45), vec3(.045,.075,.10), pow(y, .62));
  vec3 day = mix(vec3(.86,.75,.60), vec3(.44,.56,.58), pow(y, .8));
  vec2 s = p - vec2(mix(-.62,-.24,uTall), mix(-.5,.16,uDawn));
  vec3 c = mix(night, day, uDawn) + vec3(1.,.72,.42)*(.20+.06*uDawn)*exp(-dot(s,s)*mix(3.2,5.,uDawn));
  return mix(c, vec3(1.,.97,.88), smoothstep(.1,.5,uDawn)*smoothstep(.078,.066,length(s))); }
vec3 land(vec2 p, vec3 c){ float m = peak(p.x), d = m - p.y, inside = smoothstep(-.003, .004, d);
  float rock = fbm(vec2(p.x*9. + d*5., p.y*3.2)), dry = smoothstep(.42,.72, fbm(vec2(p.x*26.+d*18., p.y*7.)));
  vec3 ink = mix(vec3(.035,.055,.07), vec3(.20,.25,.25), rock*.8) + dry*.10*vec3(.9,1.,.95);
  ink = mix(ink, ink*1.5+vec3(.13,.09,.05), uDawn*.7);
  ink = mix(ink, c, smoothstep(.12,-.42,p.y)*.86);
  return mix(c, ink, inside); }
void main(){
  vec2 uv = gl_FragCoord.xy/uRes, p = (gl_FragCoord.xy - .5*uRes)/min(uRes.y, uRes.x*mix(1.,1.5,uTall));
  p.y += uLift;
  float t = uTime, shore = -.42;
  vec3 c;
  if(p.y > shore) c = land(p, sky(p));
  else { float d = shore - p.y; vec2 q = vec2(p.x, shore + d);
    float r = length((p - vec2(mix(-.45,-.1,uTall), -.62))*vec2(1.,3.4));
    q.x += (n(vec2(p.x*4., d*46. - t*.35))-.5)*.05*(.3+d*4.) + uRipple*.018*sin(r*38.-t*5.)*exp(-r*2.6);
    c = land(q, sky(q))*mix(.86,.34,clamp(d*2.1,0.,1.)) + vec3(.01,.025,.035);
    c += .05*smoothstep(.62,.9, n(vec2(p.x*5.+t*.05, d*90.)))*(1.-d); }
  // Mist: drifting banks over water and peak, plus the shape held in the mask.
  vec2 drift = vec2(t*.018, -t*.012);
  float f = fbm(p*vec2(2.2,4.6)+drift), g = fbm(p*vec2(5.,8.)-drift*1.7+f*1.5);
  float bank = exp(-pow((p.y-shore-.02-uLake*.26*(.6+f))/(.05+.20*uLake),2.))*(.30+.75*uLake);
  bank *= mix(1., smoothstep(.75,-.55,p.x), .65);
  float mx = mix(.78,.34,uTall), cap = exp(-pow((p.x-mx+.16)/.40,2.))*exp(-pow((p.y-mix(.44,.06,uPeak*.6))/.17,2.))*uPeak;
  float a = (1.-exp(-(bank+cap)*1.15))*smoothstep(.2,.95,f*.62+g*.6)*.95;
  vec2 warp = (vec2(fbm(p*5.+drift*3.), fbm(p*5.+9.-drift*3.))-.5)*(.012+.36*uMelt);
  vec2 mu = uv + warp*vec2(uRes.y/uRes.x,1.);
  vec2 mv = vec2(mu.x, 1.-mu.y);
  float k = textureLod(uMask, mv, 2.2).r, wide = textureLod(uMask, mv, 5.).r;
  float w2 = fbm(p*vec2(9.,15.)-drift*5.);
  float body = smoothstep(.12,.92, k*1.35-(w2-.42)*.85)*(.30+.95*smoothstep(.2,.75,w2*.6+g*.45)) + wide*.6*(.25+g);
  a = max(a*(1.-.55*wide*uForm), clamp(body*uForm*(1.-.72*uMelt), 0., .97));
  vec3 mist = mix(vec3(.80,.88,.87), vec3(1.,.955,.87), uDawn*.8+.15*k);
  c = mix(c, mist, a);
  // Rain: long threads, more felt than seen.
  if(uRain > 0.){ float s = 0.; for(int i=0;i<3;i++){ float z = 1.+float(i)*.7; vec2 q = vec2(p.x*70.*z+p.y*5., p.y*2.6*z+t*(2.3+z)); float id = h(vec2(floor(q.x), float(i)));
      s += smoothstep(.42,0.,abs(fract(q.x)-.5))*smoothstep(.72,1.,fract(q.y+id*9.))*step(.55,id)/z; }
    c = mix(c, vec3(.88,.93,.92), clamp(s*.34*uRain,0.,1.)); }
  c = clamp(c, 0., 1.); c = mix(c, c*c*(3.-2.*c), .38);
  c *= 1.-.32*pow(length((uv-.5)*vec2(1.,.9))*1.35, 2.4);
  c += (h(gl_FragCoord.xy+fract(t)*91.)-.5)*.022;
  o = vec4(c, 1.);
}`;

export function createMistWorld() {
  const canvas = document.createElement('canvas'), mask = document.createElement('canvas'), pen = mask.getContext('2d');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  const world = { canvas, mask, pen, live: false, render() {} };
  if (!gl) return world;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('雾景改用平面画面', gl.getShaderInfoLog(s)); return world; }
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return world;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const slot = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const at = Object.fromEntries(['uRes', 'uTime', 'uTall', 'uLake', 'uPeak', 'uDawn', 'uRain', 'uMelt', 'uForm', 'uRipple', 'uLift'].map(k => [k, gl.getUniformLocation(program, k)]));
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); world.live = false; });
  world.live = true;
  // Mist has no hard edges, so slow devices can render it far below screen
  // resolution. A single hitch never counts; steady 30 fps keeps full detail.
  let quality = 1, ceiling = 1, last = 0, slow = 0, fast = 0;
  const pace = () => {
    const now = performance.now(), gap = now - last; last = now;
    if (gap > 1000) return;
    if (gap > 55) { fast = 0; if (++slow >= 4 && quality > .2) { slow = 0; ceiling = quality; quality = Math.max(.2, quality * .6); } }
    else { slow = 0; if (gap < 24 && quality < 1 && ++fast > 240) { fast = 0; quality = Math.min(1, ceiling, quality / .6); ceiling = 1; } }
  };
  world.render = (state, sw, sh, dpr) => {
    pace();
    const k = Math.min(dpr, 1.5, Math.sqrt(1500000 / (sw * sh))) * quality, w = Math.round(sw * k), h = Math.round(sh * k);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask); gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform2f(at.uRes, w, h); gl.uniform1f(at.uTall, sw < sh ? 1 : 0);
    for (const name of ['uTime', 'uLake', 'uPeak', 'uDawn', 'uRain', 'uMelt', 'uForm', 'uRipple', 'uLift']) gl.uniform1f(at[name], state[name] || 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return world;
}
