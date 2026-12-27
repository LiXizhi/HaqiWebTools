// A sheet of six engraved stamps: tones are painted once, then cut into swelling lines on the GPU, the way an intaglio plate is.
const W = 512, H = 640, K = W / 400, TAU = Math.PI * 2;
export const CELLS = [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1], [0, 1]];
const INKS = ['#7c2f22', '#16505a', '#27366f', '#8a4a16', '#1d2450', '#135246'], PAPER = '#f4ecd6', PAGE = '#17201f';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// Sheet units: a stamp is 4 wide and 5 tall, and the sheet is centred on the origin.
export const at = (k, x, y) => [(CELLS[k][0] - 1.5) * 4 + x / 100, (CELLS[k][1] - 1) * 5 + y / 100];

// ---- the pictures ---------------------------------------------------------------
function paintSheet(canvases) {
  const pens = canvases.map(c => c.getContext('2d')), poly = pts => new Path2D(`M${pts.map(q => q.join(' ')).join('L')}Z`);
  const blob = (x, y, rx, ry = rx, a = 0) => { const c = Math.cos(a) * rx, d = Math.sin(a) * rx, arc = `A${rx} ${ry} ${a * 180 / Math.PI} 1 1 `; return new Path2D(`M${x - c} ${y - d}${arc}${x + c} ${y + d}${arc}${x - c} ${y - d}Z`); }, svg = d => new Path2D(d);
  const shade = v => { const n = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${n},${n},${n})`; };
  const style = (g, v) => { if (typeof v === 'number') return shade(v); const q = v.length === 4 ? g.createLinearGradient(0, v[0], 0, v[2]) : v.length === 5 ? g.createRadialGradient(v[0], v[1], 0, v[0], v[1], v[2]) : g.createLinearGradient(v[0], v[1], v[3], v[4]); const [a, b] = v.length === 4 ? [v[1], v[3]] : v.length === 5 ? [v[3], v[4]] : [v[2], v[5]]; q.addColorStop(0, shade(a)); q.addColorStop(1, shade(b)); return q; };
  // Every shape carries a tone (how much ink), a height (how far it bends the lines) and a glow.
  const put = (path, tone, high = null, glow = 0) => [tone, high, glow].forEach((v, i) => { if (v === null) return; pens[i].fillStyle = style(pens[i], v); pens[i].fill(path); });
  const line = (d, tone, w, high = null) => [tone, high].forEach((v, i) => { if (v === null) return; const g = pens[i]; g.strokeStyle = shade(v); g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(typeof d === 'string' ? svg(d) : d); });
  const ALL = svg('M0 0H400V500H0Z');
  const ridge = (r, base, amp, rough = 1) => { const pts = [[0, 500]]; for (let x = 0; x <= 400; x += 5) pts.push([x, base - amp * (.5 + .5 * Math.sin(x * .011 * rough + r)) - amp * .35 * Math.sin(x * .031 * rough + r * 2.3) - amp * .1 * Math.sin(x * .09 + r)]); pts.push([400, 500]); return poly(pts); };
  const pine = (x, y, s, t = .82) => { for (let i = 0; i < 4; i++) put(poly([[x, y - s * (1 - i * .17)], [x - s * (.1 + i * .075), y - s * (.62 - i * .19)], [x + s * (.1 + i * .075), y - s * (.62 - i * .19)]]), [x - s * .3, y, t, x + s * .3, y, t - .34], .3 + i * .1); line(`M${x} ${y}v${-s * .1}`, .9, s * .06); };
  const scenes = [
    r => { // home at dusk
      put(ALL, [300, 250, 330, .02, .42], [300, 250, 330, 1, 0]); put(blob(300, 250, 34), .0, 1, .55); put(ridge(1.2, 300, 70), [220, .3, 380, .12], [220, .8, 380, .3]); put(ridge(4, 335, 40, 1.6), [290, .5, 400, .2], [290, .9, 400, .4]);
      put(svg('M0 372Q120 352 230 366T400 372V500H0Z'), [360, .16, 500, .5], [360, .2, 500, .7]); put(svg('M112 408H188Q270 388 400 390V412Q280 404 176 452H60Q104 434 112 408Z'), .04, .35);
      put(svg('M62 268H216V396H62Z'), [62, 0, .16, 216, 0, .34], .5); put(svg('M36 278Q84 256 96 206H190Q204 256 246 276Q140 262 36 278Z'), [200, .58, 280, .92], [200, 0, 280, 1]); line('M92 206Q142 198 194 206', .96, 7, .1);
      for (let i = 0; i < 9; i++) line(`M${102 + i * 10} 210Q${96 + i * 11.5} 246 ${72 + i * 17} 268`, .3, 1.6); put(svg('M118 306H166V398H118Z'), .0, .5, 1); line('M118 398V306H166V398', .9, 4); put(svg('M182 312H206V344H182Z'), .02, .5, .9); line('M182 312H206V344H182ZM194 312V344M182 328H206', .85, 2); put(svg('M76 312H100V344H76Z'), .02, .5, .7); line('M76 312H100V344H76ZM88 312V344M76 328H100', .85, 2); put(svg('M104 396H182L190 408H96Z'), .3, .2);
      line('M330 392Q326 330 338 286M334 330Q306 304 300 276M336 312Q362 290 368 262M334 350Q352 330 372 322', .9, 6); for (let i = 0; i < 46; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 62; put(blob(336 + Math.cos(a) * d, 262 + Math.sin(a) * d * .72, 9 + r() * 7), .42 + r() * .42, r()); } for (let i = 0; i < 13; i++) { const a = r() * TAU, d = 20 + r() * 42; put(blob(336 + Math.cos(a) * d, 264 + Math.sin(a) * d * .72, 5), .06, 1, 1); }
      line('M62 396H20M20 372V412M40 374V410', .6, 4); 
    },
    r => { // the crossing
      put(ALL, [120, 120, 380, .03, .3], [120, 120, 380, .8, 0]); put(blob(120, 120, 26), 0, 1, .25); put(ridge(2, 236, 90, .8), [130, .2, 300, .06], [130, .9, 300, .1]); put(ridge(5.4, 262, 60, 1.5), [190, .5, 300, .18], [190, 1, 300, .2]); put(ridge(.4, 286, 26, 2.2), [250, .8, 300, .5], [250, .8, 300, .2]);
      const sea = pens; put(svg('M0 284H400V500H0Z'), [284, .16, 500, .62], .3); for (let y = 292; y < 500; y += 5 + (y - 284) * .05) { const s = (y - 284) / 216; let d = ''; for (let x = -20; x < 420; x += 24 + s * 46) d += `M${x + r() * 20} ${y}q${6 + s * 12} ${-3 - s * 6} ${14 + s * 26} 0`; line(d, r() > .45 ? .02 : .78, 1.2 + s * 2.2, r()); } void sea;
      put(svg('M0 392L72 396L78 408L0 412Z'), .5, .7); line('M20 410V440M48 410V436M70 408V430', .88, 5); put(svg('M400 384L336 392L330 404L400 408Z'), .5, .7); line('M346 404V430M374 406V436', .88, 5);
      for (let i = 0; i < 34; i++) { const x = r() * 90 + (i % 2 ? 0 : 318), y = 500, h = 50 + r() * 74, b = (r() - .5) * 34; line(`M${x} ${y}q${b * .2} ${-h * .6} ${b} ${-h}`, .92, 2.2); put(blob(x + b, y - h, 2.8, 10, b * .02), .9); }
    },
    r => { // the pass
      put(ALL, [0, .34, 260, .04], [0, 0, 260, .6]); put(ridge(3, 300, 90, .9), [170, .22, 330, .08], [170, .7, 330, .2]);
      const peak = [[40, 400], [96, 300], [128, 268], [170, 160], [206, 92], [232, 138], [262, 176], [288, 240], [330, 300], [392, 400]]; put(poly(peak), [120, 200, .02, 360, 260, .12], [92, 1, 400, .1]);
      for (const [p, t] of [[[[206, 92], [232, 138], [262, 176], [288, 240], [330, 300], [392, 400], [250, 400], [226, 320], [244, 256], [214, 190], [222, 140]], .74], [[[170, 160], [184, 210], [166, 262], [186, 330], [150, 400], [110, 400], [140, 330], [130, 290]], .5], [[[128, 268], [122, 320], [84, 400], [56, 400], [100, 330]], .62]]) put(poly(p), [100, t, 400, t * .55], [100, .2, 400, 1]);
      for (let i = 0; i < 26; i++) { const y = 130 + r() * 230, x = 206 + (r() - .5) * (y - 92) * .85; line(`M${x} ${y}l${6 + r() * 12} ${18 + r() * 26}`, r() > .5 ? .03 : .8, 1.6 + r() * 2); }
      put(svg('M0 380Q110 344 210 372T400 360V500H0Z'), [350, .1, 500, .4], [350, .9, 500, .2]); put(svg('M0 392Q90 398 150 376Q210 352 262 372Q300 392 252 420Q196 446 186 500H222Q226 456 276 430Q330 398 280 362Q214 332 142 362Q84 386 0 376Z'), .0, .5); line('M0 392Q90 398 150 376Q210 352 262 372Q300 392 252 420Q196 446 186 500', .6, 2);
      for (const [x, y, s] of [[34, 384, 66], [62, 420, 88], [104, 446, 70], [22, 476, 104], [140, 486, 80], [338, 396, 74], [372, 430, 106], [320, 470, 92], [282, 492, 60]]) pine(x, y, s);
    },
    r => { // the dunes
      put(ALL, [286, 130, 330, .0, .4], [286, 130, 330, 1, 0]); put(blob(286, 130, 46), .0, 1, .7);
      const dune = (d, s, a, b) => { put(svg(d), a, b); put(svg(s), [150, .72, 460, .42], [150, .1, 460, 1]); };
      dune('M0 250Q90 236 160 196Q240 236 400 226V500H0Z', 'M160 196Q176 232 252 262Q330 280 400 276V226Q240 236 160 196Z', [190, .1, 330, .26], [190, .9, 330, .1]); dune('M0 330Q110 316 262 256Q318 306 400 312V500H0Z', 'M262 256Q256 300 330 350Q364 372 400 380V312Q318 306 262 256Z', [250, .06, 420, .3], [250, 1, 420, 0]); dune('M0 398Q60 352 118 344Q210 402 400 408V500H0Z', 'M118 344Q120 396 220 446Q300 482 400 492V408Q210 402 118 344Z', [340, .08, 500, .34], [340, 1, 500, 0]);
      for (let i = 0; i < 24; i++) { const y = 300 + r() * 190, x = r() * 190; line(`M${x} ${y}q20 -7 44 0t42 -2`, .5, 1.3); } put(svg('M186 0H214Q222 120 176 206Q150 262 186 292Q200 322 96 326L0 338V320L92 308Q150 300 140 276Q124 230 160 180Q190 120 186 0Z'), .0, .4); line('M186 0Q190 120 160 180Q124 230 140 276Q150 300 92 308L0 320', .5, 1.6);
      line('M330 470q8 -26 4 -52M334 440q16 -8 18 -24M333 452q-16 -6 -20 -22', .9, 4);
    },
    r => { // grassland by night
      put(ALL, [0, .96, 320, .62], [96, 110, 300, 1, 0]); put(blob(96, 110, 90), [96, 110, 90, .3, .86], null, .12); put(blob(96, 110, 30), 0, 1, .4); put(blob(108, 102, 27), .8, .5); for (let i = 0; i < 120; i++) { const y = r() ** 1.3 * 280, s = r() ** 5 * 3.2 + .9; put(blob(r() * 400, y, s), .0, null, .35); } put(svg('M400 20Q290 90 210 180T60 300L30 290Q150 190 220 120T360 0Z'), .56, .7); for (let i = 0; i < 80; i++) { const t = r(), x = 390 - t * 340, y = 18 + t * 270 + (r() - .5) * 36; put(blob(x, y, .8 + r() * 1.2), 0, null, .3); }
      put(ridge(2.6, 318, 34, 1.2), .94, [270, .9, 340, .3]); put(svg('M0 312Q180 296 400 316V500H0Z'), [300, .6, 500, .9], [300, .2, 500, .8]); put(svg('M0 322Q200 312 400 322V342Q200 334 0 342Z'), .16, .4);
      put(svg('M246 300Q250 262 296 246Q342 262 346 300V322H246Z'), [246, 0, .1, 346, 0, .5], .6, .3); line('M246 300H346M262 272L296 246L330 272M246 322V300M346 322V300', .92, 2.6); put(svg('M284 322V290H308V322Z'), 0, .5, 1); line('M284 322V290H308V322', .95, 3); line('M296 246q6 -18 -4 -30t6 -28', .2, 3);
      for (let i = 0; i < 150; i++) { const x = r() * 400, y = 360 + r() * 150, h = 12 + (y - 350) * .24; line(`M${x} ${y}q${h * .1} ${-h * .6} ${h * .5} ${-h}`, r() > .6 ? .2 : .98, 1.3 + (y - 360) * .008); }
    },
    r => { // the lighthouse
      put(ALL, [0, .6, 300, .14], [206, 118, 330, 1, 0]); put(poly([[206, 116], [400, 40], [400, 176]]), .02, null, .6); put(poly([[206, 116], [0, 62], [0, 160]]), .05, null, .4); for (let i = 0; i < 5; i++) put(blob(70 + i * 66, 214 + (i % 2) * 22, 52, 7), .32, .8);
      put(svg('M0 262H400V500H0Z'), [262, .3, 500, .8], .3); for (let y = 268; y < 500; y += 5 + (y - 262) * .05) { const s = (y - 262) / 238; let d = ''; for (let x = -20; x < 420; x += 30 + s * 40) d += `M${x + r() * 22} ${y}q${8 + s * 10} ${-4 - s * 8} ${18 + s * 24} 0`; line(d, r() > .5 ? .03 : .9, 1.2 + s * 2.4, r()); }
      put(svg('M400 316Q300 306 240 312Q170 300 118 318Q96 352 116 392Q90 420 104 460Q150 430 210 440Q300 420 400 436Z'), [310, .16, 450, .8], [310, .2, 450, 1]); for (let i = 0; i < 30; i++) { const x = 112 + r() * 280, y = 352 + r() * 60; line(`M${x} ${y}l${(r() - .5) * 14} ${14 + r() * 22}`, r() > .5 ? .06 : .95, 2); } put(svg('M400 322Q290 316 236 324L230 336Q300 332 400 342Z'), .02, .4);
      put(svg('M184 312L192 140H220L230 312Z'), [184, 0, .02, 230, 0, .52], .5); for (const y of [172, 222, 272]) put(poly([[190 - (y - 172) * .045, y], [222 + (y - 172) * .055, y], [223 + (y - 172) * .055, y + 24], [189 - (y - 172) * .045, y + 24]]), [184, 0, .6, 230, 0, .96], .5); put(svg('M186 140H226V132H186ZM194 132V102H218V132Z'), .85, .5); put(svg('M197 130V105H215V130Z'), 0, .5, 1); put(svg('M188 102Q206 78 224 102Z'), .92, .5);
      put(svg('M250 316V282L274 262L300 282V316Z'), [250, 0, .1, 300, 0, .4], .5); put(svg('M242 286L274 258L308 286L300 288L274 268L250 290Z'), .9, .5); put(svg('M268 316V292H284V316Z'), 0, .5, 1); line('M268 316V292H284V316', .9, 2.4);
      for (const [x, y, s] of [[60, 90, 9], [92, 74, 7], [330, 212, 8]]) line(`M${x - s} ${y - s * .4}q${s * .6} ${-s * .5} ${s} ${s * .4}q${s * .5} ${-s * .9} ${s} ${-s * .4}`, .9, 2.4);
    },
  ];
  const names = ['家', '河', '山', '沙', '夜', '海'];
  scenes.forEach((draw, k) => { const [c, r] = CELLS[k]; pens.forEach(g => { g.save(); g.setTransform(K, 0, 0, K, c * W, r * H); g.beginPath(); g.rect(26, 26, 348, 424); g.clip(); }); draw(seeded(41 + k * 7)); pens.forEach(g => g.restore()); const g = pens[0]; g.save(); g.setTransform(K, 0, 0, K, c * W, r * H); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(26, 26, 348, 424); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '19px "Kaiti SC","STKaiti","KaiTi",serif'; g.fillText(names[k], 28, 464); g.textAlign = 'right'; g.font = '17px Georgia,serif'; g.fillText(`${k + 1}`, 372, 464); g.restore(); });
}

const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;uniform sampler2D sheet,form;uniform vec2 res;uniform vec3 cam;uniform vec4 plate;uniform float ink[6],lamp,px,cut,dim;uniform vec3 inks[6],paper,page;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
// One family of lines: thicker where the tone is darker, blurring to plain grey once they are too fine to see.
float lines(float f,float t,float w){float d=abs(fract(f)-.5)*2.,s=max(w*2.,.02);return mix(smoothstep(t+s,t-s,1.-d),t,smoothstep(.34,.62,w));}
float engrave(vec2 p,float t,float h,float n,float w){t=clamp(t,0.,1.);float a=lines((p.y+h*.42)*n,min(t*1.22,.8)*step(.015,t),w*n),b=lines((p.x*.8+p.y*.6-h*.3)*n,clamp((t-.42)*1.25,0.,.7),w*n)*step(.44,t);return max(max(a,b),smoothstep(.9,.98,t));}
void main(){vec2 s=gl_FragCoord.xy;s.y=res.y-s.y;vec2 p=(s-res*.5)*cam.z+cam.xy;float grain=noise(s*.7/px)*.5+noise(s*.13/px)*.5;
vec3 c=page*(.82+.3*grain)+.012*step(.5,fract((s.x+s.y)/px*.25));
vec2 q=p+vec2(6.,5.),cell=floor(q/vec2(4.,5.)),l=q-cell*vec2(4.,5.);vec2 e=max(vec2(-q.x,-q.y),vec2(q.x-12.,q.y-10.));float out_=max(e.x,e.y);
c*=1.-.5*smoothstep(.45,.0,max(out_-.02,0.))*step(0.,out_);
if(out_<0.){int k=cell.y<.5?int(cell.x+.5):5-int(cell.x+.5);float I=0.;vec3 col=vec3(0.);for(int i=0;i<6;i++)if(i==k){I=ink[i];col=inks[i];}
vec3 m=texture2D(sheet,vec2(q.x/12.,q.y/10.)).rgb;float r=length(l-vec2(2.,3.2)),on=smoothstep(r-.7,r,I*4.6);
vec3 pa=paper*(.95+.07*grain);pa=mix(pa,vec3(1.,.78,.36),m.b*lamp*on);float t=m.r*mix(.09,1.,on);float a=engrave(p,t,m.g,31.,cam.z);
c=mix(pa,col*(.9+.2*grain),a*.95);}
vec2 g=vec2(4.,5.),n=.2*vec2(1.),d1=vec2(abs(mod(q.x+2.,4.)-2.),mod(q.y+.1,.2)-.1),d2=vec2(mod(q.x+.1,.2)-.1,abs(mod(q.y+2.5,5.)-2.5));float hole=min(length(d1),length(d2));if(out_<.1){float z=smoothstep(.062+cam.z,.062-cam.z,hole);c=mix(c,page*.62,z);}
c*=1.-dim*.72;
if(plate.w>.001){vec2 u=(p-plate.xy)/plate.z;float b=max(abs(u.x),abs(u.y)*.94),r=length(u),th=atan(u.y,u.x);vec4 f=texture2D(form,u*.62+.5);float in_=step(max(abs(u.x),abs(u.y)),.8);float ros=.5+.5*sin(r*21.-sin(th*12.)*1.6*r),ros2=.5+.5*sin(th*24.+r*17.);float h=f.g*in_*.9,t=.09+.13*ros*ros2+smoothstep(.62,1.05,r)*.2;t=mix(t,.93-.3*smoothstep(.25,1.,f.g),f.r*in_*cut);
float a=max(lines((u.y+h*.13*cut+.022*sin(r*19.)*cos(th*8.))*62.,t,cam.z/plate.z*62.),lines((u.x*.8+u.y*.6-h*.1)*62.,clamp((t-.5)*1.5,0.,.7),cam.z/plate.z*62.)*step(.52,t));a*=step(b,.9);a=max(a,smoothstep(.004,.0,abs(b-.93)-.006));
vec3 pa=paper*(.95+.07*grain),v=mix(pa,mix(vec3(.16,.33,.3),vec3(.42,.12,.08),f.r*in_*cut),a*.95);float edge=smoothstep(1.,1.-cam.z/plate.z*2.,b),hz=min(length(vec2(abs(abs(u.x)-1.),mod(u.y+.035,.07)-.035)),length(vec2(mod(u.x+.035,.07)-.035,abs(abs(u.y)*.94-1.))));edge*=smoothstep(.02,.024,hz);
c*=1.-.5*plate.w*smoothstep(1.16,.98,b);c=mix(c,v,edge*plate.w);}
gl_FragColor=vec4(c,1.);}`;

export function createSheet() {
  const S = { live: false, canvas: document.createElement('canvas'), ink: [0, 0, 0, 0, 0, 0] }, make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const art = [0, 1, 2].map(() => make(W * 3, H * 2)); for (const c of art) { const g = c.getContext('2d'); if (!g) return S; g.fillStyle = '#000'; g.fillRect(0, 0, W * 3, H * 2); } paintSheet(art);
  const mark = make(512, 512), M = mark.getContext('2d'), soft = make(512, 512), F = soft.getContext('2d'); let fresh = false;
  // A glyph is a tone plus a softened copy of itself, so the lines swell over it like a relief.
  S.form = paint => { for (const [g, blur] of [[M, 0], [F, 1]]) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); if (!paint) continue; g.save(); if (blur) g.filter = 'blur(13px)'; g.translate(256, 256); g.scale(3.9, 3.9); g.translate(-50, -50); paint(g, '#fff'); g.restore(); } S.paint = paint; fresh = true; };
  // Where a sheet point lands on screen, and back.
  S.to = (v, x, y) => [v.sw / 2 + (x - v.x) * v.u, v.sh * v.mid + (y - v.y) * v.u]; S.from = (v, x, y) => [(x - v.sw / 2) / v.u + v.x, (y - v.sh * v.mid) / v.u + v.y];
  const merge = (a, b, c) => { const w = a.width, h = a.height, o = a.getContext('2d').getImageData(0, 0, w, h), p = b.getContext('2d').getImageData(0, 0, w, h).data, q = c?.getContext('2d').getImageData(0, 0, w, h).data; for (let i = 0; i < p.length; i += 4) { o.data[i + 1] = p[i]; o.data[i + 2] = q ? q[i] : 0; } return o; };
  let quality = 1, slow = 0, calm = 0, tries = 4, last = 0; const fixed = globalThis.location?.search.includes('quality=high');
  const pace = () => { const now = performance.now(), gap = now - last; last = now; if (fixed || gap > 2500) return; slow = gap > 40 ? slow + Math.min(10, gap / 25) : Math.max(0, slow - .4); calm = gap < 22 ? calm + 1 : 0; if (calm > 150 && quality < 1 && tries > 0) { calm = 0; tries--; quality = Math.min(1, quality / .72); } if (slow > 28) { slow = calm = 0; if (quality > .4 && gap < 400) quality *= .72; else if (gap > 110) S.live = false; } };

  // Without WebGL each stamp is a plain two-colour print.
  let plain = null; const prints = () => CELLS.map(([c, r], k) => { const o = make(W, H), g = o.getContext('2d'), d = art[0].getContext('2d').getImageData(c * W, r * H, W, H); if (!d?.data) return o; const l = art[2].getContext('2d').getImageData(c * W, r * H, W, H).data, a = rgb(INKS[k]), b = rgb(PAPER), y = [1, .78, .36]; for (let i = 0; i < l.length; i += 4) { const t = d.data[i] / 255, s = l[i] / 255; for (let j = 0; j < 3; j++) d.data[i + j] = 255 * ((b[j] * (1 - s) + y[j] * s) * (1 - t) + a[j] * t); } g.putImageData(d, 0, 0); return o; });
  S.flat = (g, v, w) => { plain ||= prints(); g.fillStyle = PAGE; g.fillRect(0, 0, v.sw, v.sh); CELLS.forEach((_, k) => { const [x, y] = S.to(v, ...at(k, 0, 0)), a = 4 * v.u, b = 5 * v.u; if (x > v.sw || y > v.sh || x + a < 0 || y + b < 0) return; g.fillStyle = PAPER; g.fillRect(x, y, a, b); g.save(); g.globalAlpha = .1 + .9 * Math.min(1, S.ink[k]); g.drawImage(plain[k], x, y, a, b); g.restore(); g.save(); g.strokeStyle = PAGE; g.lineWidth = v.u * .11; g.lineCap = 'round'; g.setLineDash([.01, v.u * .2]); g.strokeRect(x, y, a, b); g.restore(); }); if (w.dim > .01) { g.fillStyle = `rgba(16,22,22,${w.dim * .72})`; g.fillRect(0, 0, v.sw, v.sh); } if (w.plate > .01) { const [x, y] = S.to(v, w.px, w.py), z = w.pz * v.u; g.save(); g.globalAlpha = w.plate; g.fillStyle = PAPER; g.fillRect(x - z, y - z, z * 2, z * 2); g.strokeStyle = '#29544c'; g.lineWidth = Math.max(1, z * .012); g.strokeRect(x - z * .92, y - z * .92, z * 1.84, z * 1.84); g.globalAlpha = w.plate * w.cut; g.translate(x, y); g.scale(z * .01228, z * .01228); g.translate(-50, -50); S.paint?.(g, '#6b1f14'); g.restore(); } };

  const gl = S.canvas.getContext('webgl', { alpha: false, antialias: false }); if (!gl?.createShader || !gl.getExtension) return S;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); return o; }, prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return S;
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n), u = Object.fromEntries(['sheet', 'form', 'res', 'cam', 'plate', 'ink', 'lamp', 'px', 'cut', 'dim', 'inks', 'paper', 'page'].map(n => [n, U(n)]));
  const tex = (i, d) => { gl.activeTexture(gl.TEXTURE0 + i); if (!tex[i]) { gl.bindTexture(gl.TEXTURE_2D, tex[i] = gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, d); };
  tex(0, merge(...art)); S.form(null); gl.uniform1i(u.sheet, 0); gl.uniform1i(u.form, 1); gl.uniform3fv(u.inks, INKS.flatMap(rgb)); gl.uniform3fv(u.paper, rgb(PAPER)); gl.uniform3fv(u.page, rgb(PAGE)); S.live = true; S.canvas.addEventListener('webglcontextlost', () => { S.live = false; });
  S.render = (v, w, dpr) => {
    pace(); if (!S.live) return; const k = Math.min(dpr, 2, 2200 / Math.max(v.sw, v.sh)) * quality, a = Math.max(2, Math.round(v.sw * k)), b = Math.max(2, Math.round(v.sh * k)); if (S.canvas.width !== a || S.canvas.height !== b) { S.canvas.width = a; S.canvas.height = b; } gl.viewport(0, 0, a, b); if (fresh) { fresh = false; tex(1, merge(mark, soft)); }
    const z = 1 / (v.u * k); gl.uniform2f(u.res, a, b); gl.uniform3f(u.cam, v.x, v.y + (.5 - v.mid) * v.sh / v.u, z); gl.uniform4f(u.plate, w.px, w.py, w.pz, w.plate); gl.uniform1fv(u.ink, S.ink); gl.uniform1f(u.lamp, w.lamp); gl.uniform1f(u.px, Math.max(1, k)); gl.uniform1f(u.cut, w.cut); gl.uniform1f(u.dim, w.dim); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return S;
}
