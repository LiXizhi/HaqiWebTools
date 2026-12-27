// Suzhou embroidery. Every stitch is painted twice: once in its dye, once as the direction it lies in.
// The shader turns that direction into the running sheen of floss silk; the cloth beneath is satin.
const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = vec2(a.x,-a.y)*.5+.5; gl_Position = vec4(a,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 v; uniform sampler2D uDye, uLay; uniform vec2 uRes, uEye, uHome, uMove; uniform float uUnit, uWarm, uNight, uShow, uZoom, uFlap; out vec4 o;
float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 p = (v-.5)*uRes/uUnit, e = p-uEye, q = (p-uHome-uMove)/uZoom;
  // Above the shoulder the picture folds and spreads, so the wings beat.
  if (q.y < 0.) q.y /= mix(uFlap, 1., smoothstep(1.7,2.5,q.x));
  vec2 s = (q+uHome)*uUnit/uRes+.5; float in_ = step(0.,s.x)*step(s.x,1.)*step(0.,s.y)*step(s.y,1.)*uShow;
  vec4 dye = texture(uDye,s)*in_, lay = texture(uLay,s); lay.b *= lay.a*in_; dye.rgb /= max(dye.a,.001);
  float fold = n(p*vec2(.22,.5)+3.)*.6+n(p*.8+9.)*.25, weave = .5+.5*sin(v.y*uRes.y*1.9);
  vec3 cloth = mix(vec3(.60,.66,.69), vec3(.84,.87,.85), fold); cloth *= .985+.015*weave;
  cloth += vec3(.20,.20,.17)*pow(max(0.,1.-abs(e.x*.11+e.y*.21-.15+fold*.5)),5.);
  cloth *= 1.-lay.b*.42*(1.-dye.a);
  // Doubled angle keeps a thread and its reverse the same.
  vec2 d2 = lay.rg*2.-1.; float th = .5*atan(d2.y,d2.x); vec2 dir = vec2(cos(th),sin(th)); vec3 L = normalize(vec3(-e*.16,1.)+vec3(-.35,-.5,.2));
  float along = dot(vec3(dir,0.),L), sheen = pow(max(0.,1.-along*along),9.), twist = n(vec2(dot(p,vec2(-dir.y,dir.x))*70.,dot(p,dir)*9.));
  vec3 silk = dye.rgb*(.46+.34*sheen+.22*twist)+vec3(.95,.93,.86)*pow(sheen,5.)*(.03+.09*twist);
  vec3 c = mix(cloth, silk, dye.a); c *= mix(vec3(1.), vec3(1.06,.99,.86), uWarm); c *= mix(vec3(1.), vec3(.50,.58,.74), uNight); c *= 1.-.32*smoothstep(.45,1.05,length((v-.5)*vec2(1.,.95))*1.35); o = vec4(c,1.);
}`;

export function createSilkWorld() {
  const make = () => document.createElement('canvas'), canvas = make(), dye = make(), lay = make(), D = dye.getContext('2d'), Y = lay.getContext('2d');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }), world = { canvas, dye, lay, D, Y, live: false, render() {} };
  world.fit = (sw, sh, dpr) => { const k = Math.min(dpr, 2, 1900 / Math.max(sw, sh)), W = Math.max(2, Math.round(sw * k)), H = Math.max(2, Math.round(sh * k)), changed = dye.width !== W || dye.height !== H; if (changed) for (const c of [dye, lay]) { c.width = W; c.height = H; } world.k = k; return changed; };
  world.clear = () => { for (const g of [D, Y]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, dye.width, dye.height); } };
  // One stitch from (x1, y1) to (x2, y2), in screen pixels.
  world.stitch = (x1, y1, x2, y2, width, color) => {
    const k = world.k, a = 2 * Math.atan2(y2 - y1, x2 - x1), code = `rgb(${Math.round(127.5 + 127.5 * Math.cos(a))},${Math.round(127.5 + 127.5 * Math.sin(a))},0)`;
    for (const [g, c, o, w] of [[Y, 'rgba(128,128,255,.5)', 1.6, 1.5], [Y, code, 0, 1], [D, color, 0, 1]]) { g.strokeStyle = c; g.lineWidth = width * k * w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1 * k + o, y1 * k + o); g.lineTo(x2 * k + o, y2 * k + o); g.stroke(); }
  };
  if (!gl) return world;
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('绣面改用平面画面', gl.getShaderInfoLog(s)); return world; } gl.attachShader(program, s); }
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return world; gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const slot = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
  const at = k => gl.getUniformLocation(program, k), spots = {}; for (const [i, k] of ['uDye', 'uLay'].entries()) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [p, q] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, q); gl.uniform1i(at(k), i); } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const k of ['uRes', 'uEye', 'uHome', 'uMove', 'uUnit', 'uWarm', 'uNight', 'uShow', 'uZoom', 'uFlap']) spots[k] = at(k);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); world.live = false; }); world.live = true;
  world.render = (v, eye, w, fresh) => {
    const W = dye.width, H = dye.height; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); fresh = true; }
    if (fresh) for (const [i, c] of [dye, lay].entries()) { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); }
    gl.uniform2f(spots.uRes, W, H); gl.uniform2f(spots.uEye, ...eye); gl.uniform2f(spots.uHome, 0, (v.y - v.sh / 2) / v.u); gl.uniform2f(spots.uMove, w.mx, w.my); for (const k of ['uWarm', 'uNight', 'uShow', 'uZoom', 'uFlap']) gl.uniform1f(spots[k], w[k]); gl.uniform1f(spots.uUnit, v.u * world.k); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return world;
}
