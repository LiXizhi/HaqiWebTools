import { photography, ramp } from './photography.mjs';
import { shadow } from './atelier_c.mjs';
// Top #1 Hanzi v2 Story: 的 (de / dì) — 白日靶心，我的星星
// Bespoke autumn archery courtyard world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top001_de.md.

export const meta = {
  id: 'de',
  glyph: '的',
  pinyin: 'de',
  title: '白日靶心，我的星星',
  subtitle: '瞄准亮晶晶的白靶心，认出属于你的那一份心意。',
  tag: '汉字互动故事 · 常用第 1 字',
  meta: '八笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '古字本作旳，原指明亮与靶心；挂玉牌为现代教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_de.html',
  theme: {
    bg: '#181112',
    paper: '#fff6e5',
    accent: '#f4a64a',
    accentHi: '#ffe4b0',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sAim', label: '瞄准' },
    { id: 'sHit', label: '命中' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['撇', '竖', '横折', '横', '横', '撇', '横折钩', '点'],
    introCaption: '的一共八笔：先写左边的白，再写右边的勺。',
    doneCaption: '写好了！的，目的的，也是我的的。',
  },
  texts: [
    '白日靶心，我的星星',
    '瞄准亮晶晶的白靶心，认出属于你的那一份心意。',
    '汉字互动故事 · 常用第 1 字',
    '八笔规范描红 · 缣帛底板 · 建议开启声音',
    '古字本作旳，原指明亮与靶心；挂玉牌为现代教学联想，书写依规范楷书。',
    '初见', '瞄准', '命中', '成字', '写字', '词意', '余韵',
    '拉弓放箭',
    '点画布放飞星羽箭',
    '夕阳下的射圃里，靶心亮得像一颗白玉珠。',
    '瞄准那一点雪白，稳稳放出羽箭。',
    '箭尖正中靶心，心里要找的东西一下明了。',
    '左边一点明白，右边一笔勾勒，合成一个“的”字。',
    '的一共八笔：先写左边的白，再写右边的勺。',
    '写好了！的，目的的，也是我的的。',
    '目的：心里亮着的目标，像远远看得见的靶心。',
    '有的放矢：先瞄准靶心再发箭，做事有方向。',
    '我的书：挂上“的”字小牌，就知道这是属于我的宝贝。',
    '找准心里的靶心，每一份喜欢都写着你的名字。',
    '轻点夜空，放飞带着星标的羽箭',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  // The still layer contains the carved rails and individual maple clusters.
  // Paint the lights, reflections and moving leaves separately at screen DPR.
  const shapes = new Map();
  function brushes(g) {
    function draw(p, fill, stroke, size) {
      if (fill) { g.fillStyle = fill; p ? g.fill(p) : g.fill(); }
      if (stroke) { g.lineWidth = size; g.strokeStyle = stroke; p ? g.stroke(p) : g.stroke(); }
    }
    function path(d, fill, stroke, size = 2) {
      if (!shapes.has(d)) shapes.set(d, new Path2D(d));
      draw(shapes.get(d), fill, stroke, size);
    }
    function oval(x,y,rx,ry,fill,stroke,size=2) {
      g.beginPath(); g.ellipse(x,y,rx,ry,0,0,TAU);
      draw(null,fill,stroke,size);
    }
    function rect(x,y,w,h,c) {
      g.fillStyle = c;
      g.fillRect(x,y,w,h);
    }
    function light(x,y,r,color,p=1) {
      const glow = g.createRadialGradient(x,y,0,x,y,r);
      glow.addColorStop(0,color);
      glow.addColorStop(1,color+'00');
      g.save(); g.globalAlpha *= p;
      rect(x-r,y-r,2*r,2*r,glow);
      g.restore();
    }
    function star(x,y,r,color='#fff2ba') {
      g.save(); g.translate(x,y); g.scale(r,r);
      path('M0-1.3Q.11-.12 1 0Q.11.12 0 1.3Q-.11.12-1 0Q-.11-.12 0-1.3Z',color);
      g.restore();
    }
    function maple(x,y,r,angle,color,vein=false) {
      g.save();
      g.translate(x,y); g.rotate(angle); g.scale(r,r);
      path('M0 .54L-.73 .71L-.58 .42L-1 .04L-.54 .1L-.71-.56L-.24-.28L0-1.1L.23-.28L.78-.64L.53 .08L1 .03L.56 .42L.7 .7Z',color);
      if (vein) path('M0 1V-.83M-.51-.34L0 .47L.57-.42',null,'#ffcf7b9c',.07);
      g.restore();
    }
    return {path,oval,rect,light,star,maple};
  }
  const optics = photography(RT, {rank:1}, brushes);
  const { sin, cos, PI } = Math;
  function court({g,rect,oval,path,maple},tall,floor) {
    const rand = mulberry32(390);
    g.translate(-1200,-500);
    const edge = tall ? 580 : 670;
    // A small open pavilion echoes the curve of the hills across the water.
    g.save();
    g.translate(tall ? 976 : 590,edge-88);
    g.scale(tall ? .66 : 1, tall ? .66 : 1);
    for (const x of [-95,-63,54,86]) {
      rect(x,-103,11,100,'#682e36');
      rect(x,-100,3,98,'#da7850');
    }
    rect(-105,-101,210,12,'#442338');
    rect(-120,-9,240,14,'#673038');
    for(let x=-100;x<=95;x+=19) rect(x,-31,6,22,'#733038');
    rect(-105,-34,211,5,'#f29358');
    for(const [y,k] of [[-103,1],[-148,.69]]) {
      g.save(); g.translate(0,y); g.scale(k,k);
      path('M-154-27Q-99-2 0-78Q94-2 154-27Q115 12 59 8H-59Q-115 12-154-27Z','#48243b','#ffb261',3);
      path('M-132-16Q-50 7 0-73Q50 7 132-16L104-6Q0 8-104-6Z','#774048');
      path('M-121 0Q-84 21-70 5H70Q85 21 121 0',null,'#a3473e',5);
      g.restore();
    }
    path('M-7-190L0-227L7-190Z','#602740');
    oval(0,-204,7,7,'#95473e');
    g.restore();

    // Autumn banks and the shadow beneath the verandah.
    for (let i=0;i<275;i++) {
      const x = rand()*2400;
      const height = (tall?19:48) + 47 * Math.abs(x-1200)/860;
      const y = edge-47 - rand()*height;
      oval(x,y,14+rand()*41,12+rand()*23,['#90353c','#d85632','#f38c42','#982e31'][i%4]);
    }
    rect(0,edge-56,2400,1390,ramp(g,0,edge-56,0,edge+146,'#733038','#422035','#291732'));
    for(let i=0;i<64;i++) {
      const x=rand()*2400;
      oval(x, edge-56, 30+rand()*51, 13+rand()*21,'#733038');
    }
    // Flagstones recede towards the terrace, with narrow inlaid wood seams.
    rect(0,floor-21,2400,1270,ramp(g,0,floor-20,0,floor+523,'#be6846','#6b3230','#261525'));
    for(let j=-12;j<=12;j++) {
      const x=1200+j*110;
      g.beginPath(); g.moveTo(x,floor-18); g.lineTo(x+j*200,floor+820);
      g.lineWidth=3; g.strokeStyle='#4a22368a'; g.stroke();
    }
    for(let j=0;j<12;j++){
      const y=floor-10+j*24+j*j*5;
      rect(0,y,2400,4,'#401e2b8f'); rect(0,y+4,2400,2,'#ffd19347');
    }
    for(let i=0;i<340;i++) {
      const x=rand()*2400, y=floor+rand()*630;
      rect(x,y,20+rand()*100,1.4,i%2?'#f7be7b33':'#35192a30');
      if(i%8===0) maple(x,y,7+rand()*9,rand()*TAU,'#f29046a8');
    }
    // The upper step in portrait keeps the distant subject grounded.
    if (tall) {
      for(const y of [566,614,672]) {
        rect(580,y,1240,19,'#632836');
        rect(580,y,1240,4,'#ffae68');
        rect(580,y+19,1240,5,'#ffb97388');
      }
    }
    for (const side of [-1,1]) {
      g.save(); g.translate(1200,floor); g.scale(side,1);
      const start=tall?166:510;
      for (let x=start;x<1160;x+=130) {
        rect(x,-62,132,13,'#773129');
        rect(x,-62,132,3,'#ffc171');
        rect(x,-35,132,8,'#733133');
        for(let j=1;j<=4;j++) rect(x+25*j,-55,7,38,'#642937');
        rect(x-12,-86,24,81,ramp(g,x-12,0,x+12,0,'#763337','#da6140','#562436'));
        rect(x-17,-89,34,9,'#ffaf66');
        oval(x,-98,13,11,'#963a35','#ffc987',3);
      }
      g.restore();
    }
    // Curved boughs and out-of-focus crowns frame the open centre.
    for (const side of [-1,1]) {
      g.save();
      g.translate(1200, tall ? -11 : 62);
      g.scale(side * (tall ? .52 : 1),1);
      path('M1040 721Q765 622 739 282Q666 163 468 119Q616 121 722 194L616-120H792Q714 84 837 290L1038 76L870 402Q965 501 1109 501Z','#462035');
      path('M841 616Q748 466 748 283L676 194Q755 248 777 341L791 479M770 253L501 50L557 143L716 205','#713038');
      for(let j=0;j<10;j++) {
        const x=375+rand()*640,y=rand()*217-40;
        g.beginPath();g.moveTo(777,249);g.quadraticCurveTo(x+133,y+55,x,y);
        g.strokeStyle='#562438';g.lineWidth=8;g.stroke();
        for(let i=0;i<105;i++){
          const dx=(rand()-.5)*191,dy=(rand()-.5)*115;
          maple(x+dx,y+dy,9+rand()*24,rand()*TAU,
            ['#5d1f35','#8e2635','#b13830','#e95927','#ff9835'][Math.floor(clamp((dy+54)/131+rand()*.23)*4.99)]);
        }
      }
      g.restore();
    }
  }

  function makeLeaves(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 24 }, () => ({
      x: 420 + r() * 1560,
      y: 80 + r() * 820,
      vx: -0.045 - r() * 0.05,
      vy: 0.018 + r() * 0.03,
      rot: r() * TAU,
      vrot: (r() - 0.5) * 0.0028,
      size: 7 + r() * 9,
      hue: r(),
    }));
  }

  function makeStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 42 }, () => ({
      x: 420 + r() * 1560,
      y: 60 + r() * 440,
      rad: 1.1 + r() * 2.1,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261201,
    layout: {
      wide: {
        bow: { x: 820, y: 525 },
        target: { x: 1525, y: 470, r: 122 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 445 },
      },
      tall: {
        bow: { x: 1200, y: 815 },
        target: { x: 1200, y: 365, r: 108 },
        gl: { cx: 1200, cy: 520, s: 4.1 },
        wordPos: { x: 1200, y: 485 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        aim: { x: 1185, y: 490, z: 1.04 },
        hit: { x: 1360, y: 475, z: 1.14 },
        glyph: { x: 1200, y: 465, z: 1.06 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 545, z: 1.0 },
        aim: { x: 1200, y: 570, z: 1.02 },
        hit: { x: 1200, y: 430, z: 1.12 },
        glyph: { x: 1200, y: 520, z: 1.04 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        reveal: 0,
        dusk: 0.25,
        night: 0,
        drawPull: 0,
        arrowT: -1,
        hitGlow: 0,
        ripple: 0,
        veil: 0,
        morphStage: 0,
        sealAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        kaiAlpha: 0,
        wordIdx: -1,
        wordFade: 0,
        leaves: makeLeaves(101),
        stars: makeStars(102),
        sparks: [],
        starArrows: [],
        shake: 0,
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        reveal: 0,
        dusk: 0.25,
        night: 0,
        drawPull: 0,
        arrowT: -1,
        hitGlow: 0,
        ripple: 0,
        veil: 0,
        morphStage: 0,
        sealAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        kaiAlpha: 0,
        wordIdx: -1,
        wordFade: 0,
        leaves: makeLeaves(101),
        stars: makeStars(102),
        sparks: [],
        starArrows: [],
        shake: 0,
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      if (W.shake > 0) W.shake = Math.max(0, W.shake - dt * 0.025);
      const speed = ctx.flags.reduceMotion ? 0 : 1;
      for (const lf of W.leaves) {
        lf.x += lf.vx * dt * speed;
        lf.y += lf.vy * dt * speed;
        lf.rot += lf.vrot * dt * speed;
        if (lf.x < 360) lf.x = 2040;
        if (lf.y > 960) { lf.y = 60; lf.x = 600 + ctx.rand() * 1400; }
      }
      for (let i = W.sparks.length - 1; i >= 0; i--) {
        const p = W.sparks[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.00025 * dt;
        p.life -= dt / p.maxLife;
        if (p.life <= 0) W.sparks.splice(i, 1);
      }
      for (let i = W.starArrows.length - 1; i >= 0; i--) {
        const a = W.starArrows[i];
        a.t += dt * 0.0014;
        if (a.t > 1.35) W.starArrows.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffe4ad';
      g.lineWidth = 3.2;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      // Seal schematic: left "白" (radiant sun-pearl oval with dot/bar), right "勺" (curved ladle/arc with dot)
      g.beginPath();
      g.moveTo(29, 14); g.lineTo(24, 29);
      g.roundRect?.(16, 30, 24, 46, 8);
      if (!g.roundRect) g.rect(16, 30, 24, 46);
      g.moveTo(19, 53); g.lineTo(37, 53);
      g.stroke();
      g.beginPath();
      g.moveTo(64, 15); g.quadraticCurveTo(56, 34, 48, 45);
      g.moveTo(57, 36); g.quadraticCurveTo(84, 34, 80, 66);
      g.quadraticCurveTo(78, 84, 65, 84);
      g.stroke();
      g.fillStyle = '#fff5d8';
      g.beginPath(); g.arc(62, 57, 4, 0, TAU); g.fill();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const bow = layout.bow;
      const tgt = layout.target;

      const quiet = ctx.flags.reduceMotion;
      const t = quiet ? 0 : clock / 1000;
      const {path,rect,oval,maple,light,star} = brushes(g);
      const night = W.night;
      const horizon = portrait ? 384 : 493;
      const floor = portrait ? 554 : 673;
      const sunX = portrait ? 1285 : 1275;
      const sunY = (portrait ? 111 : 247) + 66 * W.dusk - 100 * night;
      g.save();
      camera.resetTransform(g);
      rect(0,0,camera.sw,camera.sh,ramp(g,0,0,0,camera.sh,
        mixCol('#69324d','#10122f',night),mixCol('#eb6d4d','#23294f',night),
        mixCol('#ffbc68','#405482',night),mixCol('#ffec9c','#8b7692',night),'#26182c'));
      camera.setCam(g,.68);
      g.lineCap = 'round';
      if(night) {
        for(const st of W.stars){
          g.globalAlpha = night * (.65+.35*sin(t*2.2+st.ph));
          star(st.x,st.y - 72,st.rad*1.7);
        }
        g.globalAlpha = 1;
      }
      if (night < 1) light(sunX,sunY,358,'#ffe38a',.63*(1-night));
      if (night > 0) light(sunX,sunY,358,'#9fc9ff',.63*night);
      oval(sunX,sunY,72,72,ramp(g,0,sunY-72,0,sunY+72,'#fffbe0','#ffde91'));
      const cloud = mixCol('#ffdb93','#7473a5',night);
      for(const [x,y,s] of [[760,220,1],[1116,346,.68],[1455,243,.81],[976,90,.73]]){
        g.save(); g.globalAlpha=.58;
        g.translate(x+41*sin(t*.17+x),y-(portrait?85:0));g.scale(s,s);
        path('M-156 0H-96Q-80-19-49-14Q-21-62 18-36Q42-37 52-15Q91-20 104 0H156Q182 5 143 9H-156Z',cloud);
        rect(-77,19,135,4,cloud);rect(73,19,44,4,cloud);g.restore();
      }
      for(let j=0;j<3;j++) {
        g.save();
        g.translate(1106 + 116*sin(t*.13) - j*47,horizon-243-j*17+7*sin(t+j));
        g.scale(.8-j*.09,.5+.36*sin(t*5+j));
        g.globalAlpha = 1 - .7*night;
        path('M-19-8Q-7-14 0 0Q9-12 20-7Q7-8 0 8Q-6-5-19-8Z',mixCol('#713146','#efbd92',night));
        g.restore();
      }
      // Several silhouettes drift past one another as the camera moves.
      for(let i=0;i<3;i++) {
        camera.setCam(g,.71+i*.085);
        const y=horizon-127+i*55;
        g.beginPath(); g.moveTo(-200,horizon+120);
        for(let x=-200;x<2601;x+=12){
          const u=x/(130-i*23)+i*5.4;
          g.lineTo(x,y - (59-i*13) * (.89*sin(u)+.57*cos(1.6*u)+.28*sin(4*u)+.063*cos(23*u)));
        }
        g.lineTo(2600,horizon+100);
        g.fillStyle = ramp(g,0,y-58,0,y+64,
          mixCol(['#c26560','#843856','#612841'][i],['#545186','#3d3865','#23203f'][i],night),
          mixCol(['#ffa466','#e58259','#bf5d40'][i],'#50426b',night));
        g.fill();
      }
      camera.setCam(g);
      rect(0,horizon,2400,400,ramp(g,0,horizon,0,floor,
        mixCol('#ffc56b','#706ea0',night),mixCol('#c55441','#28284f',night)));
      for(let i=0;i<30;i++) {
        const x=sunX+cos(i*4.9+t*.42)*52;
        rect(x-i*3,horizon+5*i,33+3*i+13*sin(t*1.7+i),2+sin(i),'#ffeab197');
      }
      g.save();
      g.translate(1200,500);
      optics.still(g,camera,'courtyard',pen=>court(pen,portrait,floor));
      g.restore();
      if (night) {
        // A flat wash over the set leaves the sky's existing colour ramp intact.
        g.save();
        camera.resetTransform(g);
        g.globalAlpha = .40 * night;
        rect(0,0,camera.sw,camera.sh,'#0b1031');
        g.restore();
      }
      optics.expose(g,camera);
      for (const side of [-1,1]) {
        const x = 1200 + side * (portrait ? 224 : 602);
        const y = portrait ? 176 : 235;
        g.save();
        g.translate(x,y-160); g.rotate(.04*sin(1.39*t+side)); g.translate(0,160);
        rect(-2,-480,4,543,'#502338');
        light(0,0,156,'#ff8b37',.24+.58*night);
        oval(0,0,39,53,ramp(g,0,-53,0,53,'#a42a35','#ffab48','#ffce62','#bc2b36'),'#742136',3);
        for(const r of [12,29])oval(0,0,r,51,null,'#a42c2f96',2);
        for(const yy of [-52,46])rect(-17,yy,34,7,'#4f2334');
        path('M-5 68Q-5 92-10 108H9Q5 88 5 68Z','#bc3437');
        oval(0,63,7,8,'#ffc268');
        g.restore();
      }

      // Archery Target Stand (fades gracefully during glyph morph)
      const sceneVis = W.reveal * clamp(1 - W.morphStage * 1.15);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;
        const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0018) * (W.hitGlow > 0.1 ? 1.5 : 5);
        const tx = tgt.x + sway;
        const ty = tgt.y;
        const tr = tgt.r;

        shadow(g,tx,ty+tr*1.64,tr*1.13,20,'#3d1227cd');
        light(tx,ty,tr*1.8,'#ffa334',.14 + W.hitGlow*.17);
        // Tripod legs
        g.strokeStyle = '#5c3621';
        g.lineWidth = 11;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(tx - 18, ty + tr * 0.65); g.lineTo(tx - 78, ty + tr * 1.65);
        g.moveTo(tx + 18, ty + tr * 0.65); g.lineTo(tx + 78, ty + tr * 1.65);
        g.moveTo(tx, ty + tr * 0.5); g.lineTo(tx, ty + tr * 1.58);
        g.stroke();

        // Target halo
        const pulse = ctx.flags.reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.004);
        const haloR = tr * (1.45 + W.hitGlow * 0.75 + pulse * 0.08);
        const hg = g.createRadialGradient(tx, ty, tr * 0.15, tx, ty, haloR);
        hg.addColorStop(0, `rgba(255,248,226,${(0.32 + W.hitGlow * 0.55).toFixed(3)})`);
        hg.addColorStop(0.55, `rgba(244,166,74,${(0.14 + W.hitGlow * 0.3).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(244,166,74,0)');
        g.fillStyle = hg;
        g.beginPath();
        g.arc(tx, ty, haloR, 0, TAU);
        g.fill();

        // Concentric silk rings (outer wood -> crimson -> gold -> pearl-white bullseye)
        g.save();
        g.translate(tx,ty);
        g.scale(tr/120,tr/120);
        oval(4,6,122,122,'#421e2e');
        oval(0,0,120,120,ramp(g,-89,-102,99,100,'#ffcf87','#7a3228','#bc5830','#51252d'),'#552331',3);
        oval(0,0,116,116,null,'#ffdc8d',2);
        oval(0,0,103,103,ramp(g,-75,-90,78,77,'#fff7cb','#dea75c'),'#61312e',4);
        oval(0,0,81,81,ramp(g,-71,-79,67,60,'#ff6740','#be2332','#742035'),'#f89347',3);
        oval(0,0,57,57,ramp(g,-12,-58,48,58,'#fff6aa','#e89033','#ba4429'),'#801e27',3);
        for(let i=0;i<36;i++) {
          g.rotate(TAU/36);
          oval(0,-110,3.3,3.3,'#ffdf97','#74362b',1.4);
          path('M-5-90L0-95L5-90L0-85Z','#af482baa');
        }
        g.setLineDash([3,6]);
        oval(0,0,73,73,null,'#ffb266',2);
        g.setLineDash([]);
        oval(0,0,39,39,'#713033','#ffe798',3);
        const pearl = g.createRadialGradient(-12,-14,0,0,0,36);
        pearl.addColorStop(0,'#fff');
        pearl.addColorStop(.54,'#fffce8');
        pearl.addColorStop(.86,'#b3e6db');
        pearl.addColorStop(1,'#ffedb9');
        oval(0,0,35,35,pearl);
        star(-13,-13,10,'#fff');
        light(-11,-9,49,'#ffffff',.72);
        if(W.hitGlow) {
          const p = W.hitGlow;
          g.globalAlpha *= p;
          for (let i=0;i<8;i++) {
            g.rotate(TAU/8);
            const y=-124-13*p-5*sin(i+t*2);
            light(0,y,32,'#ffdd6d',.8);
            star(0,y,6+4*sin(t*1.4+i));
          }
        }
        g.restore();

        // Golden shockwave ripple on hit
        if (W.ripple > 0.01 && W.ripple < 1) {
          g.strokeStyle = `rgba(255,236,184,${((1 - W.ripple) * 0.85).toFixed(3)})`;
          g.lineWidth = 4 * (1 - W.ripple) + 1;
          g.beginPath();
          g.arc(tx, ty, tr * 0.25 + W.ripple * tr * 2.1, 0, TAU);
          g.stroke();
        }

        // A lacquered stand grounds the token on the steps. The two rims
        // echo the two parts of the character in the next scene.
        g.save();
        g.translate(bow.x,bow.y);
        shadow(g,0,139,148,18,'#270e26c2');
        path('M-101 135Q-56 97-72 65H72Q56 97 101 135Z',ramp(g,0,84,0,135,'#35182b','#a23d2c','#421c2b'),'#42202c',3);
        rect(-108,128,216,11,'#502337');
        rect(-108,128,216,2,'#f9b771');
        light(0,0,192,'#ffe092',.49);
        oval(0,0,116,116,ramp(g,-89,-102,99,100,'#ffe994','#9f3d28','#fe9e40','#8a3a2c'),'#712636',4);
        oval(0,0,109,109,ramp(g,-58,-120,75,123,'#4b9793','#245861','#153544','#326a70'),'#ffedba',3);
        g.setLineDash([3,8]);
        oval(0,0,101,101,null,'#f3d787aa',2);
        g.setLineDash([]);
        for(const s of [-1,1]){
          star(s*68,-48,7);
          maple(s*71,46,15,s*.61,'#ffb469',true);
        }
        g.restore();

        // Bow silhouette & string
        const bx = bow.x;
        const by = bow.y;
        const aimAng = Math.atan2(ty - by, tx - bx);
        g.save();
        g.translate(bx, by);
        g.rotate(aimAng);
        const pull = W.drawPull * 46;
        // Bow wood curve
        g.strokeStyle = '#c88b50';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(10, -86);
        g.quadraticCurveTo(54 - pull * 0.25, 0, 10, 86);
        g.stroke();
        // Bow string
        g.strokeStyle = 'rgba(255,244,218,0.82)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(10, -86);
        g.lineTo(-10 - pull, 0);
        g.lineTo(10, 86);
        g.stroke();
        // Nocked arrow before release
        if (W.arrowT < 0) {
          g.strokeStyle = '#f6dfb0';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(-10 - pull, 0);
          g.lineTo(86 - pull, 0);
          g.stroke();
          g.fillStyle = '#fff8e8';
          g.beginPath();
          g.moveTo(98 - pull, 0); g.lineTo(82 - pull, -7); g.lineTo(82 - pull, 7); g.closePath();
          g.fill();
          // Crimson feather fletching
          g.fillStyle = '#d64933';
          g.beginPath();
          g.moveTo(-10 - pull, 0); g.lineTo(-26 - pull, -11); g.lineTo(-4 - pull, -6); g.closePath();
          g.moveTo(-10 - pull, 0); g.lineTo(-26 - pull, 11); g.lineTo(-4 - pull, 6); g.closePath();
          g.fill();
        }
        g.restore();

        // Flying / lodged arrow
        if (W.arrowT >= 0) {
          const t = clamp(W.arrowT);
          const ax = lerp(bx + 35, tx - 10, t);
          const ay = lerp(by, ty, t) - Math.sin(t * Math.PI) * (portrait ? 20 : 54);
          const nextT = Math.min(1, t + 0.03);
          const nx = lerp(bx + 35, tx - 10, nextT);
          const ny = lerp(by, ty, nextT) - Math.sin(nextT * Math.PI) * (portrait ? 20 : 54);
          const ang = t >= 0.98 ? aimAng : Math.atan2(ny - ay, nx - ax);
          g.save();
          g.translate(ax, ay);
          g.rotate(ang);
          // Trail glow
          if (t < 0.98) {
            const tg = g.createLinearGradient(-150, 0, 0, 0);
            tg.addColorStop(0, 'rgba(255,224,150,0)');
            tg.addColorStop(1, 'rgba(255,235,180,0.75)');
            g.strokeStyle = tg;
            g.lineWidth = 5;
            g.beginPath(); g.moveTo(-150, 0); g.lineTo(0, 0); g.stroke();
          }
          g.strokeStyle = '#f8e4bc';
          g.lineWidth = 4.5;
          g.beginPath(); g.moveTo(-88, 0); g.lineTo(12, 0); g.stroke();
          g.fillStyle = '#fffaf0';
          g.beginPath(); g.moveTo(22, 0); g.lineTo(6, -7); g.lineTo(6, 7); g.closePath(); g.fill();
          g.fillStyle = '#d64933';
          g.beginPath();
          g.moveTo(-88, 0); g.lineTo(-104, -12); g.lineTo(-78, -6); g.closePath();
          g.moveTo(-88, 0); g.lineTo(-104, 12); g.lineTo(-78, 6); g.closePath();
          g.fill();
          g.restore();
        }
        g.restore();
      }

      // 4. Maple leaves drifting
      for (const lf of W.leaves) {
        const x = lf.x + 15 * sin(lf.rot + t);
        const y = lf.y + 6 * cos(2*lf.rot - t);
        if (Math.hypot(x-tgt.x,y-tgt.y)<tgt.r*.8 || Math.hypot(x-bow.x,y-bow.y)<106) continue;
        maple(x,y,lf.size,lf.rot,lf.hue>.47?'#de462ccb':'#ffa741cf',true);
      }

      // 5. Golden sparks
      for (const p of W.sparks) {
        g.fillStyle = `rgba(255,235,176,${clamp(p.life).toFixed(3)})`;
        g.beginPath();
        g.arc(p.x, p.y, p.r * clamp(p.life), 0, TAU);
        g.fill();
      }

      // 6. Interactive star arrows in finale
      for (const a of W.starArrows) {
        const u = clamp(a.t);
        const fade = a.t > 1 ? clamp(1 - (a.t - 1) / 0.35) : 1;
        const x = lerp(a.x0, a.x1, ease.out(u));
        const y = lerp(a.y0, a.y1, ease.out(u)) - Math.sin(u * Math.PI) * 55;
        g.save();
        g.globalAlpha = fade;
        g.strokeStyle = 'rgba(255,226,158,0.85)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(lerp(a.x0, x, 0.72), lerp(a.y0, y, 0.72));
        g.lineTo(x, y);
        g.stroke();
        light(x,y,55,'#ffc661',.77);
        star(x,y,11+13*(1-fade));
        if (fade < 1) for(let i=0;i<6;i++) {
          const angle = i * TAU / 6;
          const spread = 8 + 70 * (1-fade);
          star(x+spread*cos(angle),y+spread*sin(angle),5*(1-fade));
        }
        g.restore();
      }

      // Keep the veil behind the teaching layer, including on small screens.
      if (W.veil > 0) {
        g.save();
        camera.resetTransform(g);
        g.globalAlpha = W.veil*.86;
        rect(0,0,camera.sw,camera.sh,'#1b1020');
        g.restore();
      }
      const lift = W.morphStage;
      if(lift > 0 && lift < 1 && !quiet && !W.night) {
        g.save();
        g.globalAlpha = sin(PI*lift);
        for(const side of [-1,1]){
          const source = side<0 ? tgt : bow;
          for(let i=0;i<9;i++) {
            const v=RT.smooth(lift*1.25-i*.028);
            const x=lerp(source.x,layout.gl.cx+side*layout.gl.s*22,v);
            const y=lerp(source.y,layout.gl.cy,v)-105*side*sin(PI*v);
            light(x,y,28,'#ffd38a',.36);
            star(x,y,13-i);
          }
        }
        g.restore();
      }

      // 7. sGlyph: Ancient seal schematic ("白" + "勺") -> Kaishu morph
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        g.save();
        g.globalAlpha = Math.max(W.sealAlpha,W.kaiAlpha);
        light(50,50,85,'#ffb646',.65);
        oval(50,50,62,62,ramp(g,15,-12,74,112,'#74b9a6','#1b5552','#143845','#0e2436'),'#e8a457',1.1);
        oval(50,50,60,60,null,'#ffdfa3',.43);
        g.setLineDash([.7,1.5]);
        oval(50,50,57,57,null,'#f6cc8b',.43);
        g.setLineDash([]);
        star(50,-8,4);
        star(50,108,4);
        g.restore();

        if (W.sealAlpha > 0.01) {
          const opacity = ctx.flags.reduceMotion ? 1 : clamp(1 - W.kaiAlpha * 5);
          if (opacity > 0) this.drawSketch(g, W, opacity);
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fff4da',
            ghostColor: 'rgba(244,166,74,0.22)',
          });
          g.restore();
        }
        g.restore();
      }

      // 8. sWords: Illustrated word plaque
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '目的', sub: '心里亮着的目标', badge: '靶心' },
          { word: '有的放矢', sub: '瞄准靶心再发箭', badge: '方向' },
          { word: '我的书', sub: '属于我的小宝贝', badge: '归属' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          // Silk banner card
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          const half = cw/2;
          if (!quiet) g.translate(0,16*(1-W.wordFade));
          rect(-half,-ch/2+9,cw,ch,'#32162788');
          rect(-half,-ch/2,cw,ch,ramp(g,0,-ch/2,0,ch/2,'#eec584','#fff8da','#ffefd0','#e9bc87'));
          for(const side of [-1,1]) {
            rect(-half,side*(ch/2-9),cw,2,'#c58a4b');
            const x=side*(half-5);
            rect(x-7,-ch/2-10,14,ch+20,ramp(g,x-7,0,x+7,0,'#633032','#d38a4a','#612331'));
          }
          g.save();
          g.translate(-half+102,0);
          oval(0,0,74,74,ramp(g,0,-74,0,74,'#337b76','#13334a'),'#c87c3e',4);
          oval(0,0,68,68,null,'#f4bb64',1.6);
          if(W.wordIdx===0){
            for(const [r,c] of [[51,'#f6bb60'],[44,'#cb3535'],[32,'#f9bb66'],[23,'#f8ffef']]) oval(0,0,r,r,c);
            light(0,0,43,'#ffeb93',.39+.3*sin(3*t));
          } else if(W.wordIdx===1){
            g.setLineDash([3,6]);
            path('M-41 35Q-34-1 31-28',null,'#ffc665',4);
            g.setLineDash([]);
            light(28,-25,46,'#ffbd53',.74);
            star(28,-25,19+3*sin(t*2));
            maple(-39,35,15,-.56,'#fb6b48',true);
          } else {
            g.rotate(-.16);
            rect(-39,-45,76,99,'#feeac6');
            rect(-39,-49,76,96,'#4271a1');
            rect(-28,-48,2,95,'#1b3858');
            for(let i=0;i<5;i++) rect(-41,i*18-38,14,4,'#ffebba');
            rect(8,-49,3,61,'#f3bb4e');
            g.translate(10,4); g.rotate(.09*sin(2*t));
            rect(-21,-23,42,46,'#9adec5');
            g.fillStyle='#1d493c';
            g.font='bold 32px KaiTi,serif';
            g.textAlign='center'; g.textBaseline='middle';
            g.fillText(meta.glyph,0,2);
          }
          g.restore();
          const size = Math.min(74,(cw-206)/item.word.length);
          const mid=84;
          g.textAlign='center'; g.textBaseline='middle';
          g.font='600 '+size+'px KaiTi,STKaiti,serif';
          [...item.word].forEach((ch,i)=>{
            g.fillStyle=ch===meta.glyph?'#b52928':'#492330';
            g.fillText(ch,mid+size*(i-(item.word.length-1)/2),-7);
          });
          g.fillStyle='#703b2c';
          g.font='500 30px KaiTi,STKaiti,serif';
          g.fillText(item.sub,mid,64);
          rect(mid-35,-99,70,33,'#af342a');
          g.fillStyle='#fff7de';
          g.font='600 22px KaiTi,STKaiti,serif';
          g.fillText(item.badge,mid,-81);
          g.restore();
        }
      }

      g.restore();

    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.3, 0.025, 520);
          // Reserve the opening for the title, especially in portrait where
          // the lower medallion would otherwise sit behind the pinyin.
          ctx.bg(ctx.tween(680 * ctx.flags.motionScale, p => { ctx.state.reveal = p; }, tk));
          await ctx.caption('初见', '夕阳下的射圃里，靶心亮得像一颗白玉珠。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sAim',
        label: '瞄准',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('aim', 850, tk));
          ctx.mode('interact');
          ctx.hint('拉弓放箭');
          let shot = false;
          const fire = () => { shot = true; };
          ctx.action('拉弓放箭', fire);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.state.drawPull = 0.85;
              c.sound.pluck(c.sound.NOTE.D4, 0.08, 0.7);
            } else if (ev.type === 'up') {
              fire();
            }
          };
          while (!shot) {
            ctx.state.drawPull = lerp(ctx.state.drawPull, 0.5 + 0.28 * Math.sin(ctx.clock * 0.004), 0.08);
            await ctx.frame(tk);
            if (ctx.flags.AUTO) shot = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.pluck(ctx.sound.NOTE.G4, 0.14, 1.1);
          await ctx.caption('瞄准', '瞄准那一点雪白，稳稳放出羽箭。', tk, 120);
          await ctx.tween(540 * ctx.flags.motionScale, t => {
            ctx.state.drawPull = 1 - t;
            ctx.state.arrowT = t;
          }, tk, ease.out);
        },
      },
      {
        id: 'sHit',
        label: '命中',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('hit', 750, tk));
          ctx.state.shake = 10;
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.12);
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.5);
          const tgt = ctx.layout.target;
          for (let i = 0; i < 24; i++) {
            const ang = (i / 24) * TAU;
            const sp = 0.16 + ctx.rand() * 0.24;
            ctx.state.sparks.push({
              x: tgt.x, y: tgt.y,
              vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 0.08,
              r: 3 + ctx.rand() * 4, life: 1, maxLife: 650 + ctx.rand() * 450,
            });
          }
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.hitGlow = ease.out(t);
            ctx.state.ripple = t;
            ctx.state.dusk = lerp(0.25, 0.85, t);
          }, tk);
          await ctx.caption('命中', '箭尖正中靶心，心里要找的东西一下明了。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 850, tk));
          await ctx.tween(1450 * ctx.flags.motionScale, t => {
            ctx.state.morphStage = t;
            ctx.state.veil = t * 0.72;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '左边一点明白，右边一笔勾勒，合成一个“的”字。', tk);
          await RT.formGlyph(ctx, tk);
          if (ctx.flags.GLYPH_ONLY) return;
          await ctx.tween(320 * ctx.flags.motionScale, t => {
            ctx.state.kaiAlpha = 1 - t;
          }, tk);
        },
      },
      {
        id: 'sWrite',
        label: '写字',
      },
      {
        id: 'sWords',
        label: '词意',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('words', 700, tk));
          await ctx.tween(480 * ctx.flags.motionScale, t => {
            ctx.writeStage.boardAlpha = 1 - t;
            ctx.writeStage.glyphAlpha = 1 - t;
            ctx.writeStage.stampProgress = 1 - t;
            ctx.state.veil = lerp(0.72, 0.35, t);
          }, tk);
          const rows = [
            '目的：心里亮着的目标，像远远看得见的靶心。',
            '有的放矢：先瞄准靶心再发箭，做事有方向。',
            '我的书：挂上“的”字小牌，就知道这是属于我的宝贝。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 2) % RT.PENTA.length], 0.09, 1.2);
            await ctx.tween(360 * ctx.flags.motionScale, t => { ctx.state.wordFade = t; }, tk);
            await ctx.caption('词意', rows[i], tk, 220);
            await ctx.captionDone(tk);
            await ctx.tween(260 * ctx.flags.motionScale, t => { ctx.state.wordFade = 1 - t; }, tk);
          }
          ctx.state.wordIdx = -1;
        },
      },
      {
        id: 'sFinale',
        label: '余韵',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('finale', 900, tk));
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.35, 0, t);
            ctx.state.morphStage = 1 - t;
            ctx.state.night = t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点夜空，放飞带着星标的羽箭');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            const bow = c.layout.bow;
            c.state.starArrows.push({ x0: bow.x, y0: bow.y, x1: ev.world.x, y1: ev.world.y, t: 0 });
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.09, 1.1);
          };
          await ctx.caption('余韵', '找准心里的靶心，每一份喜欢都写着你的名字。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
