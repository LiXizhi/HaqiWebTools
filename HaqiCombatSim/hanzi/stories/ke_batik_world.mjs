// Batik cloth: the page paints wax in greyscale; this turns it into indigo, crackle and weave.
const VS = `#version 300 es
in vec2 p;out vec2 q;void main(){q=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FS = `#version 300 es
precision highp float;in vec2 q;out vec4 o;uniform sampler2D wax;uniform vec2 res;uniform vec3 cam;uniform float dye,melt,time,line,crack;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
float cells(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=g+vec2(h(i+g),h(i+g+31.7))-f;float d=dot(c,c);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
void main(){
 vec2 uv=vec2(q.x,1.-q.y),px=1./res,w=(uv-.5)*vec2(res.x/res.y,1.)/cam.z+cam.xy;
 vec2 wob=(vec2(fbm(w*38.),fbm(w*38.+9.))-.5)*.0035*cam.z;
 vec2 s=uv+wob;float m=texture(wax,s).r;float soft=0.;for(int i=0;i<8;i++){float a=float(i)*.785;soft+=texture(wax,s+vec2(cos(a),sin(a))*px*4.).r;}soft/=8.;
 float wx=smoothstep(.28,.66,mix(m,soft,.35)+(fbm(w*60.)-.5)*.16);
 vec2 cw=w+.035*(vec2(fbm(w*7.),fbm(w*7.+4.))-.5);
 float c1=1.-smoothstep(.0,.045,cells(cw*7.)),c2=1.-smoothstep(.0,.06,cells(cw*17.+3.));
 float vein=clamp(c1*.85*smoothstep(.35,.62,fbm(w*5.+2.))+c2*.5*smoothstep(.5,.7,fbm(w*8.+7.)),0.,1.)*crack;
 float level=line+(fbm(w*6.+time*.12)-.5)*.05,wet=smoothstep(level-.012,level+.012,uv.y);float d=clamp(max(dye,wet*.92),0.,1.);
 vec3 cloth=vec3(.945,.925,.865),pale=vec3(.42,.60,.74),mid=vec3(.12,.29,.50),deep=vec3(.035,.095,.235);
 float tone=d*(.80+.34*(fbm(w*3.)-.5)+.16*(fbm(w*22.)-.5));
 vec3 blue=tone<.34?mix(cloth,pale,tone/.34):tone<.62?mix(pale,mid,(tone-.34)/.28):mix(mid,deep,(tone-.62)/.38);
 float grey=smoothstep(.06,.28,m)*(1.-smoothstep(.28,.6,m));blue=mix(blue,mix(cloth,pale,clamp(d*1.6,0.,1.)),grey*.62);
 vec3 bare=mix(cloth,mix(pale,mid,.55),vein*.8*d);
 vec3 amber=mix(vec3(.80,.60,.30),vec3(.93,.78,.48),fbm(w*30.))*(.9+.22*vein);amber=mix(amber,amber*vec3(.55,.62,.72),d*.25);
 vec2 e=vec2(texture(wax,s+vec2(px.x*2.,0)).r-texture(wax,s-vec2(px.x*2.,0)).r,texture(wax,s+vec2(0,px.y*2.)).r-texture(wax,s-vec2(0,px.y*2.)).r);
 amber+=(e.x+e.y)*.16;
 float ml=smoothstep(0.,.25,melt*1.3-fbm(w*4.)*.3);
 vec3 col=mix(blue,mix(amber,bare,ml),wx);
 vec2 th=w*res.y*cam.z/2.6;float weave=.965+.035*sin(th.x*3.1416)*sin(th.y*3.1416)+.03*(n(vec2(th.x*.5,th.y*.03))-.5)+.03*(n(vec2(th.x*.03,th.y*.5))-.5);
 float fold=.955+.09*fbm(vec2(w.x*1.4+.2*sin(w.y*2.+time*.25),w.y*.35));
 col*=weave*fold;col*=1.-.26*pow(length(q-.5)*1.28,3.);o=vec4(col,1.);}`;

export function createBatik() {
  const wax = document.createElement('canvas'), g = wax.getContext('2d'), B = { wax, g, live: false, canvas: null };
  let gl, U, tex, amber;
  try {
    const c = document.createElement('canvas'); gl = c.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (gl && gl.createShader) {
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); gl.useProgram(p);
      U = Object.fromEntries(['res', 'cam', 'dye', 'melt', 'time', 'line', 'crack'].map(k => [k, gl.getUniformLocation(p, k)]));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      B.live = true; B.canvas = c; c.addEventListener('webglcontextlost', e => { e.preventDefault(); B.live = false; });
    }
  } catch (e) { console.warn('batik: 2D fallback', e.message); B.live = false; }

  let quality = 1, slow = 0, last = 0;
  B.auto = !/quality=high/.test(globalThis.location?.search || '');
  // The page draws wax in CSS pixels: white is wax, black is bare cloth, mid grey is a half-tone.
  B.begin = (sw, sh, dpr) => { const k = B.k = Math.min(dpr, 2) * quality, W = Math.max(1, Math.round(sw * k)), H = Math.max(1, Math.round(sh * k)); if (wax.width !== W || wax.height !== H) { wax.width = W; wax.height = H; } g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, sw, sh); return g; };
  B.render = ({ x = 0, y = 0, zoom = 1, dye = 1, melt = 1, line = 2, crack = 1 }, time) => {
    if (B.auto && last) { const d = performance.now() - last; if (d < 2000) slow = d > 42 ? slow + (d > 150 ? 8 : 1) : Math.max(0, slow - 2); if (slow > 40) { slow = 0; if (quality > .5 && d < 150) quality *= .8; else B.live = false; } } last = performance.now();
    const c = B.canvas; if (c.width !== wax.width || c.height !== wax.height) { c.width = wax.width; c.height = wax.height; } gl.viewport(0, 0, c.width, c.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, wax);
    gl.uniform2f(U.res, c.width, c.height); gl.uniform3f(U.cam, x, y, zoom); for (const [k, v] of Object.entries({ dye, melt, line, crack, time })) gl.uniform1f(U[k], v); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // Without WebGL: flat indigo, the wax multiplied to a clean white print.
  B.flat = (t, sw, sh, { dye = 1, melt = 1, line = 2 }) => {
    const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`, cloth = [241, 236, 220], ink = [18, 44, 92];
    t.fillStyle = mix(cloth, ink, dye); t.fillRect(0, 0, sw, sh); if (line < 1) { t.fillStyle = mix(cloth, ink, Math.max(dye, .9)); t.fillRect(0, sh * line, sw, sh); }
    if (dye > .15 || line < 1) { t.save(); t.globalCompositeOperation = 'screen'; t.globalAlpha = .9; t.drawImage(wax, 0, 0, sw, sh); t.restore(); }
    if (melt < 1) {
      amber ||= document.createElement('canvas'); if (amber.width !== wax.width || amber.height !== wax.height) { amber.width = wax.width; amber.height = wax.height; }
      const a = amber.getContext('2d'), W = amber.width, H = amber.height; a.globalCompositeOperation = 'source-over'; a.fillStyle = '#fff'; a.fillRect(0, 0, W, H); a.globalCompositeOperation = 'difference'; a.drawImage(wax, 0, 0); a.globalCompositeOperation = 'lighten'; a.fillStyle = '#c9974a'; a.fillRect(0, 0, W, H);
      t.save(); t.globalCompositeOperation = 'multiply'; t.globalAlpha = 1 - melt; t.drawImage(amber, 0, 0, sw, sh); t.restore();
    }
  };
  return B;
}
