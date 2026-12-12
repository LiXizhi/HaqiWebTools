// Top #2 Hanzi v2 Story: 一 (yī) — 开天辟地第一笔
// Bespoke ink-wash dawn horizon & sea world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top002_yi.md.

export const meta = {
  id: 'yi',
  glyph: '一',
  pinyin: 'yī',
  title: '开天辟地第一笔',
  subtitle: '一笔划开混沌，万物都从“一”开始。',
  tag: '汉字互动故事 · 常用第 2 字',
  meta: '单笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古字以一横记数；画开海天是艺术意境，书写依规范楷书。',
  output: 'hanzi/hanzi_yi.html',
  theme: {
    bg: '#080d18',
    paper: '#fff2cf',
    accent: '#f2ba59',
    accentHi: '#ffecc0',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sDraw', label: '划开' },
    { id: 'sDawn', label: '万物' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横'],
    introCaption: '一只有一笔：从左到右，稳稳写出一条长横。',
    doneCaption: '写好了！一，第一的一，一起的一。',
  },
  texts: [
    '开天辟地第一笔',
    '一笔划开混沌，万物都从“一”开始。',
    '汉字互动故事 · 常用第 2 字',
    '单笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古字以一横记数；画开海天是艺术意境，书写依规范楷书。',
    '初见', '划开', '万物', '成字', '写字', '词意', '余韵',
    '划开海天',
    '天和海连成一片墨雾，故事还没有第一笔。',
    '轻轻一笔从左向右，划开清朗的天与海。',
    '一道光分开了昼夜，山海和星辰都有了起点。',
    '从左到右稳稳一横，就是最先学会的“一”字。',
    '一只有一笔：从左到右，稳稳写出一条长横。',
    '写好了！一，第一的一，一起的一。',
    '一起：手拉手走在一条路上，有伴就不孤单。',
    '一心一意：把心收成一条直线，专心做好眼前事。',
    '第一：迈出最前面的那一步，就是新的开始。',
    '再长的路，再大的梦，都从勇敢的这一笔开始。',
    '轻点海面，荡开金色水纹',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  const { sin, cos, PI } = Math;
  const { smooth } = RT;
  const random = mulberry32(20261202);
  // The same stars and wavelets persist across camera moves and replays.
  const stars = Array.from({ length: 176 }, () => {
    const x = random()*2260-1130;
    const y = random() < .6 ? random()*1120 - 850 : -242 + .19*x + random()*228;
    return { x, y, r: .55 + random()**3 * 3.1, ph: random()*TAU };
  });
  const waves = Array.from({ length: 195 }, () => {
    const y = 6+random()**2*906;
    return { x: random()*2320-1160, y, w: 7+random()*(50+y*.21), phase: random()*TAU };
  });

  const contours = new Map();
  function path(g, d, color, stroke, width = 2) {
    if (!contours.has(d)) contours.set(d,new Path2D(d));
    const p = contours.get(d);
    if (color) { g.fillStyle = color; g.fill(p); }
    if (stroke) { g.lineWidth = width; g.strokeStyle = stroke; g.stroke(p); }
  }
  function oval(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x,y,w,h,0,0,TAU);
    g.fill();
  }
  function wash(g, y0, y1, ...colors) {
    const grad = g.createLinearGradient(0,y0,0,y1);
    colors.forEach((c,i) => grad.addColorStop(i/(colors.length-1), c));
    return grad;
  }
  function light(g, x, y, w, h, color) {
    g.save();
    g.translate(x,y);
    g.scale(w,h);
    const halo = g.createRadialGradient(0,0,0,0,0,1);
    halo.addColorStop(0,color);
    halo.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle = halo;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }
  function glint(g, x,y,r) {
    g.save();
    g.translate(x,y);
    g.scale(r,r);
    path(g,'M0-1.4Q.06-.08 1.7 0Q.06.07 0 1.4Q-.06.07-1.7 0Q-.06-.08 0-1.4','#fff4c6');
    g.restore();
  }
  function cloud(g, x, y, dx, dy, color, rim) {
    g.save();
    g.translate(x,y);
    g.scale(dx,dy);
    path(g,'M-176 16Q-157-4-123 0Q-92-40-47-22C-18-95 83-75 66-20Q125-24 145 4H229Q257 4 270 16Z', color);
    path(g,'M-176 16H208M-132 29H25M47 29H89M68-19Q27 7 6-16Q-8-34 16-41Q37-44 35-25Q31-14 19-21M-116 1Q-55 18-47-22Q-20-16-43 9', null, rim,3.4);
    g.restore();
  }

  function sky(g, tall, dawn, rise, t) {
    const height = tall ? 845 : 530;
    g.fillStyle = wash(g,-height,0,'#101c40','#305687','#a58093','#fa8661','#ffd997');
    g.fillRect(-1320,-1080,2640,1082);
    light(g,0,0,836,546,'#ffc174ba');
    const sun = lerp(90, tall ? -148 : -118, rise);
    light(g,0,sun,424,380,'#ffb233d9');
    light(g,0,sun,196,196,'#fff4a1');
    oval(g,0,sun,84,84,wash(g,sun-84,sun+84,'#ffffed','#fff5bf','#fff2a8'));
    g.save();
    g.translate(19 * sin(t*.27),0);
    path(g,'M-782-174Q-487-249-217-158Q-386-190-533-149ZM-620-108Q-448-143-284-112Q-162-125-38-97ZM-88-64Q-21-76 39-68Q151-111 324-99Q491-128 691-114Q360-86 299-62Z','#ffdfb4a0');
    path(g,'M-288-91H-62M41-79H187M185-145H507M-511-136H-335',null,'#ffecb799',3);
    g.restore();
    cloud(g,-497+42*sin(t*.21),tall?-512:-264,1.26,.88,'#5149758c','#ffd7bd86');
    cloud(g,442+51*cos(t*.19),tall?-413:-237,-1.03,.66,'#61457295','#ffe1bdbb');
    if (tall) cloud(g,159+40*sin(t*.13),-538,-1.4,.68,'#514975','#ffc09799');
    g.save();
    g.globalAlpha *= dawn;
    g.translate(0,sun);
    g.rotate(.038*sin(.31*t));
    const rays = wash(g,-552,0,'#ffe29e00','#ffcc6944','#ffefb800');
    for (let i=0;i<9;i++) {
      g.save();
      g.rotate(-1.28+i*.32);
      path(g,'M0 0L-61-570H21Z',rays);
      g.restore();
    }
    g.restore();

    // Reflected colour progressively softens the farther mountains.
    g.save();
    if (tall) g.scale(.56,1.22);
    path(g,'M-1320-274L-1191-191Q-1028-348-915-251L-814-124L-647-218L-531-154L-457-191L-251-76L-218-83L-85 4H-1320ZM1320-211L1000-311L927-168L740-239L626-181L491-206L351-102L285-126L108 2H1320Z',wash(g,-255,6,'#474069','#91657b','#f3b78a'));
    path(g,'M-812-124L-647-218L-681-147L-714-150L-790-106ZM-457-191L-251-76L-397-135ZM491-206L351-102L475-163L413-110L524-164Z','#ffc99e71');
    path(g,'M-1320-180L-985-262L-782-119L-688-135L-551-77L-422-91L-263 2H-1320ZM1320-190L862-157L708-184L477-53L409-73L230 4H1320Z',wash(g,-190,0,'#303560','#775578','#cd9085'));
    path(g,'M-927-84Q-587-103-350-45L-501-53L-282-25Q-704-42-927-84ZM274-52Q504-95 904-108Q643-78 343-48Z','#ffe0ad6b');
    g.restore();
  }

  function sea(g,tall,dawn,t) {
    const depth = tall ? 840 : 501;
    g.fillStyle = wash(g,0,depth,'#e29178','#53809a','#215981','#15395d','#081835');
    g.fillRect(-1320,0,2640,1100);
    light(g,0,47,405,378,'#ffaf4a9e');
    for (const {x,y,w,phase} of waves) {
      if (y>depth+42) continue;
      const u = sin(phase+t*1.37);
      oval(g,x+u*w*.38,y+u*y*.018,w*(.8+.21*u),1.1+.005*y,
        phase>3 ? '#12305469' : '#9fe2ed61');
    }
    g.save();
    g.globalAlpha *= .45 + .55*dawn;
    for (let j=0; j<58; j++) {
      const y = 3+depth*.94*(j/58)**1.57;
      const ratio = y/depth;
      const x = (86+142*ratio)*sin(7.54*j+.32*t)*cos(3.7*j+.68*t);
      const r = 1+sin(j*3.63+t*2.18);
      g.globalAlpha = (.45 + .55*dawn)*(.25 + .34*r)*(1-ratio*.88);
      oval(g,x,y,15+37*r,1.2+3*ratio,'#fff6ac');
      if(j%6 === 4 && r>1) glint(g,x-10,y,6*(r-1));
    }
    g.restore();
    for (const side of [-1,1]) {
      g.save();
      g.scale(side*(tall ? .49 : 1),1);
      // Mirror the low cliffs, breaking their reflection with narrow tide lines.
      for (const reflection of [true,false]) {
        g.save();
        if (reflection) { g.scale(1,-.59); g.globalAlpha*=.49; }
        path(g,'M421 0L511-16L570-9L714-77L762-68L893-149L976-128L1051-179L1320-176V1Z',wash(g,-150,0,'#201d3a','#354368'));
        for(let i=0;i<16;i++) {
          g.save();
          g.translate(635+i*27,-21-i*7);
          g.scale(.5+.41*sin(41*i),.42+.38*cos(i*37));
          path(g,'M-32 0L-7-29L-28-23L-5-58L-21-53L0-99L18-55L5-60L26-24L7-32L31 0Z','#292b49');
          g.restore();
        }
        g.restore();
      }
      path(g,'M512 18H847M640 34H984M775 51H1021',null,'#d49e9d77',2.4);
      g.restore();
    }
  }

  function boat(g,x,y,s,t) {
    g.save();
    g.translate(x,y+4*sin(t*1.7));
    g.scale(s,s);
    g.rotate(.032*sin(t*1.5));
    for (const reflection of [true,false]) {
      g.save();
      if (reflection) { g.scale(1,-.48); g.globalAlpha*=.29; }
      path(g,'M-108-22Q-8-11 99-31Q83-5 60 0H-75Z','#412439','#1f243f',4);
      path(g,'M-95-14Q-10-2 87-21M-51-22H36',null,'#e89c62',4);
      path(g,'M5-20V-183M-92-22L4-169L86-32',null,'#593543',4);
      path(g,'M-13-167Q-79-130-72-47L-8-38ZM13-161Q71-124 65-43L15-39Z',wash(g,-167,-38,'#ffca70','#e56234','#9f2740'),'#7f323d',3);
      path(g,'M-49-135L-12-125M-66-103L-10-92M-72-75L-9-65M13-127L47-137M14-96L58-105M14-65L65-72',null,'#ffca72',3);
      path(g,'M4-183Q-14-197-51-175L5-168Z','#d94238');
      g.restore();
    }
    path(g,'M-111 7H85M-64 18H53M-116 34H-6M24 34H72',null,'#ffe4a9ac',3);
    g.restore();
  }

  function gull(g,x,y,size,flap,bank=0) {
    g.save();
    g.translate(x,y);
    g.rotate(bank);
    g.scale(size,size);
    const lift = sin(flap);
    for (const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      // A bent leading edge supports the outer, slightly trailing primaries.
      const elbow = -14-20*lift, tip = -6-47*sin(flap-.35);
      g.beginPath();
      g.moveTo(0,1);
      g.quadraticCurveTo(22,elbow-12,41,elbow);
      g.quadraticCurveTo(69,elbow+4,89,tip);
      g.quadraticCurveTo(71,tip+14,53,elbow+17);
      g.quadraticCurveTo(23,elbow+14,6,11);
      g.closePath();
      g.fillStyle = '#fffae2';
      g.fill();
      g.strokeStyle = '#5d5770';
      g.lineWidth = 1.5;
      g.stroke();
      g.beginPath();
      g.moveTo(43,elbow+2);
      g.quadraticCurveTo(69,elbow+4,89,tip);
      g.quadraticCurveTo(71,tip+14,53,elbow+16);
      g.fillStyle = '#536584';
      g.fill();
      g.restore();
    }
    path(g,'M-5 0L-14 24L0 19L13 24L5 0Z','#bfccd8');
    oval(g,0,5,11,12,'#eae5dc');
    oval(g,0,-3,10,9,'#ffffeb');
    for(const side of [-1,1]) oval(g,side*5,-4,1.65,1.65,'#20263b');
    path(g,'M-4-2H4L0 5Z','#f59a3f');
    g.restore();
  }

  function shore(g,tall,t) {
    for (const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      g.translate(tall?463:983,tall?(side===1?474:422):side===1?287:228);
      if (tall) g.scale(.59,.86);
      g.save();
      g.translate(9*sin(t*.8),3*cos(t*1.2));
      path(g,'M-402 42Q-361 9-281 24T-113 37Q-14 9 124 28M-338 63Q-236 37-174 54T34 88M-492 11H-347',
        null,'#a0dee5ab',5);
      path(g,'M-382 60L-241 48L-172 62L-243 57ZM-435 81L-301 66L-286 75Z','#ffc88b90');
      g.restore();
      path(g,'M-345 43L-295-25L-215-68L-177-56L-124-141L-32-186L71-149L141-214L881-206V672H-141L-151 265L-232 182L-221 97Z',
        wash(g,-185,357,'#384166','#132743','#08142b'));
      path(g,'M-344 43L-295-25L-215-68L-273 4L-257 28ZM-177-56L-124-141L-32-186L-111-92L-117-11ZM-31-186L-1-57L32-22L76-146Z',
        '#a5786c');
      path(g,'M-344 43L-295-25L-215-68L-177-56L-124-141L-32-186M-242 77L-115 34L-80-21',null,'#ffd27d',4);
      path(g,'M-138 611L-165 243L-63 185L-113 59L-53 98L94-54L168-29L423-109V625Z','#091628');
      if (side < 0) {
        path(g,'M117-146Q-48-172-84-266Q-102-326-222-325Q-137-350-69-285Q-24-234 108-252L66-218L-5-219Z','#141e34');
        path(g,'M-52-255L-47-375M-81-291L-258-260M-47-321L-160-425M-21-240L-187-210',null,'#14253a',10);
        for (const [x,y,k] of [[-220,-332,1],[-251,-264,.82],[-158,-421,1.21],[-26,-369,1.06],[-171,-212,.77]]) {
          g.save();
          g.translate(x,y);
          g.scale(k,k);
          path(g,'M-111 5Q-91-20-62-17Q-34-51 12-38Q62-49 109 5Q71 16 39 8Q11 20-21 8Q-66 21-111 5Z',
            '#142d40');
          path(g,'M-103-1Q-89-17-64-16Q-31-47 8-37L-41-19L-67-12Z','#9e786a');
          g.restore();
        }
      }
      g.restore();
    }
  }

  // The mist lifts first where the travelling pen has already passed.
  function night(g,tall,split,dawn,t,front) {
    if (dawn === 1) return;
    g.save();
    g.globalAlpha *= 1-dawn;
    if (split < 1) {
      const mist = g.createLinearGradient(front-292,0,front+63,0);
      const amount = (1-smooth(split))* .99;
      mist.addColorStop(0,'rgba(13,26,62,'+amount*.36+')');
      mist.addColorStop(1,'rgba(10,20,48,'+Math.min(1,(1-split)*4)+')');
      g.fillStyle = mist;
      g.fillRect(-1320,-1080,2640,2180);
    }
    g.save();
    g.globalAlpha *= 1-split;
    g.fillStyle = wash(g,-900,900,'#0c1735','#172745','#143251','#1b2649','#081427');
    g.fillRect(-1320,-1080,2640,2180);
    g.translate(-55, tall ? -85 : -24);
    g.rotate(.29);
    light(g,0,-66,1210,314,'#365496ac');
    light(g,-129,-65,885,154,'#c38cb42c');
    path(g,'M-1104-50Q-523-259-191-143T679-113Q293-5-168-87T-1104-50Z','#c4e0ff0d');
    g.restore();
    for (const {x,y,r,ph} of stars) {
      const tw = .68+.31*sin(t*1.83+ph);
      g.save();
      g.globalAlpha *= (1-smooth(split*(y>0?2:1))) * tw;
      if(r>2.9) glint(g,x,y,r*2.15);
      oval(g,x,y,r,r,'#fff4df');
      g.restore();
    }
    for (let j=0;j<10;j++) {
      const side = j%2===0 ? -1 : 1;
      const x = side*(155 + j*83) + 34*sin(t*.33+j);
      const swept = smooth((front-x+96)/217) * smooth(split*6);
      const y = (j%4<2?-1:1)*(98+j*18 + swept*184 + 14*cos(t*.44+j));
      g.save();
      g.globalAlpha *= (1-.75*swept) * (1-split) * .94;
      cloud(g,x,y,side*(1.25+j*.14),j%4<2?1.37:-1.22,
        j%3 ? '#162948ba' : '#1f395cbd','#75bfc64d');
      g.restore();
    }
    g.restore();
  }

  return {
    ...meta,
    seed: 20261202,
    layout: {
      wide: {
        horizonY: 505,
        span: [640, 1760],
        gl: { cx: 1200, cy: 470, s: 3.4 },
        wordPos: { x: 1200, y: 450 },
      },
      tall: {
        horizonY: 540,
        span: [940, 1460],
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 500, z: 1.0 },
        draw: { x: 1200, y: 505, z: 1.04 },
        dawn: { x: 1200, y: 485, z: 1.0 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 540, z: 1.0 },
        draw: { x: 1200, y: 540, z: 1.04 },
        dawn: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    morphSource({ layout: { span, horizonY } }) {
      return { origin: [0, horizonY], rows: [
        [[span[0], 0, span[1], 0], [12, 50, 88, 50], '#fff3d0', '#ffe5a6'],
      ] };
    },
    createState() {
      return {
        split: 0,
        dawn: 0,
        sunRise: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: [0],
        wordIdx: -1,
        wordFade: 0,
        dawnAt: null,
        wordAt: 0,
        ripples: [],
        birds: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        split: 0,
        dawn: 0,
        sunRise: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: [0],
        wordIdx: -1,
        wordFade: 0,
        dawnAt: null,
        wordAt: 0,
        ripples: [],
        birds: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.ripples.length - 1; i >= 0; i--) {
        const rp = W.ripples[i];
        rp.t += dt * 0.0011;
        if (rp.t >= 1) W.ripples.splice(i, 1);
      }
      for (let i = W.birds.length - 1; i >= 0; i--) {
        const b = W.birds[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.t += dt * 0.004;
        if (b.x > 2360 || b.t > 14) W.birds.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const hy = layout.horizonY;
      const [x0, x1] = layout.span;

      const reduced = ctx.flags.reduceMotion;
      const t = reduced ? 0 : clock/1000;
      const dawn = W.dawn;
      const front = lerp(x0,x1,W.split)-1200;
      g.save();
      camera.setCam(g);
      g.save();
      g.translate(1200,hy);
      g.lineCap = g.lineJoin = 'round';
      if (W.split > 0) {
        sky(g,portrait,dawn,W.sunRise,t);
        sea(g,portrait,dawn,t);
        boat(g,portrait ? -168 : -428,portrait ? 207 : 183,portrait ? .78 : .84,t);
        boat(g,portrait ? 220 : 376,101,.42,t+2);
        shore(g,portrait,t);
      }
      night(g,portrait,W.split,dawn,t,front);
      const age = W.dawnAt === null ? 0 : Math.max(0,(clock-W.dawnAt)/1000);
      const pulse = .5+.5*sin(t*3.6);
      g.save();
      g.globalAlpha = (1-clamp(W.veil/.68)) * (1 - .82 * W.wordFade);
      if (W.split > 0) {
        g.beginPath();
        g.moveTo(x0-1200,0);
        g.lineTo(front,0);
        g.strokeStyle = wash(g,-23,23,'#ffae3c00','#ffae3c69','#ffffd9','#ffae3c69','#ffae3c00');
        g.lineWidth = 46;
        g.stroke();
        g.strokeStyle = '#fff5c8';
        g.lineWidth = 7;
        g.stroke();
      }
      if (dawn < 1) {
        g.globalAlpha *= 1-dawn;
        light(g,front,0,114,84,'#ffc272');
        glint(g,front,0,20+11*pulse);
        oval(g,front,0,8,8,'#fff8d4');
        if(W.split>0) {
          for(let i=0; i<16;i++) {
            const p = (i*.73+t*.84)%1;
            if(front-p*150 < x0-1200) continue;
            oval(g,front-150*p,38*sin(i*12.1)*sin(p*PI),3*(1-p),3*(1-p),'#ffe496');
          }
        }
      }
      g.restore();

      // The lead gull escorts the first stroke, then banks to join the flock.
      const takeoff = reduced ? dawn : smooth(age/3.59);
      const flight = reduced ? .5 : smooth((age-.57)/4.1);
      const width = x1-1200;
      const flockX = lerp(width*.83,-width*.97,flight);
      const flockY = portrait?-225:-173;
      const fade = reduced ? 1-smooth(W.veil/.68) : 1-smooth((age-4.2)/1.15);
      if (fade > 0) {
        g.save();
        g.globalAlpha = fade;
        const arc = sin(PI*takeoff);
        const x = lerp(front,flockX,takeoff) + arc*width*.13;
        const y = lerp(-85,flockY,takeoff)-100*arc+8*sin(t*2.2);
        gull(g,x,y,lerp(.95,.46,takeoff),t*6.5,.1*sin(t*2)-.29*arc);
        g.globalAlpha *= reduced ? dawn : smooth(age/1.6);
        for(let i=1;i<=4;i++) {
          gull(g,flockX + i*(portrait?53:79),flockY+18*i+9*cos(t*1.5+i),.39-i*.035,t*7.2+i*.74,.16);
        }
        g.restore();
      }

      // A dark surround keeps the final white glyph separate from the sun.
      if (W.veil) {
        g.fillStyle = 'rgba(8,13,33,'+W.veil+')';
        g.fillRect(-1320,-1080,2640,2180);
      }
      if (W.wordIdx >= 0 && W.wordFade > 0) {
        const p = reduced ? .56 : smooth((clock-W.wordAt)/5400);
        const x = lerp(-width*.58,width*.61,p);
        const y = portrait ? -364 : -246;
        g.save();
        g.globalAlpha = W.wordFade;
        for (const side of [-1,1]) {
          const dy = W.wordIdx===0 ? side*13*cos(2*t) : W.wordIdx===1 ? 0 : side>0 ? -76*p : 15;
          gull(g,x+side*78,y+dy,.68,t*6.2+side*.51,.1);
        }
        g.restore();
      }
      g.restore();

      for (const rp of W.ripples) {
        const a = 1-rp.t;
        g.save();
        g.globalAlpha = a;
        for (let ring=0;ring<3;ring++) {
          const p = reduced ? .68 : clamp(rp.t*1.2-ring*.15);
          if (p<=0) continue;
          g.beginPath();
          g.ellipse(rp.x,rp.y,18+p*147,6+p*30,0,0,TAU);
          g.lineWidth = 1.6+2.3*a;
          g.strokeStyle = '#fff3c6';
          g.stroke();
        }
        if (!reduced) for(let i=0;i<11;i++) {
          const h = (96+56*sin(i*18))*rp.t*(1-rp.t);
          oval(g,rp.x+(i-5)*rp.t*24,rp.y-h,3*a,6*a,'#fff8b2');
        }
        g.restore();
      }
      for (const b of W.birds) {
        const p = clamp(b.t/4.2);
        const by = reduced ? b.y : lerp(b.water,b.y-66,smooth(p));
        g.save();
        g.globalAlpha = clamp(1-(b.t-8)/6);
        gull(g,reduced ? b.start : b.x,by,.55+.22*p,reduced ? .35 : b.t*2.34,.18);
        g.restore();
      }

      // sGlyph: Oracle counting bar -> Kaishu "一"
      if (W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        g.globalAlpha = W.kaiAlpha;
        drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
          ghostAlpha: 0.16,
          inkColor: '#fff3d4',
          ghostColor: 'rgba(242,186,89,0.22)',
        });
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '一起', sub: '手拉手走在一条路上', badge: '同行' },
          { word: '一心一意', sub: '把心收成一条直线', badge: '专心' },
          { word: '第一', sub: '勇敢迈出最前面的一步', badge: '起点' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(12,24,42,0.88)';
          g.strokeStyle = 'rgba(242,186,89,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#c2402c';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff5e4';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff3d0';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f2ca80';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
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
          ctx.sound.wind(1.5, 0.028, 420);
          await ctx.caption('初见', '天和海连成一片墨雾，故事还没有第一笔。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sDraw',
        label: '划开',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('draw', 750, tk));
          await RT.createStoryDrag(ctx, tk, this, {
            label: '划开海天',
            caption: ['划开', '轻轻一笔从左向右，划开清朗的天与海。'],
            key: 'split', duration: 750,
            guide({ layout: { span, horizonY } }) { return [span[0], horizonY, span[1], horizonY]; },
            cue() { ctx.sound.pluck(ctx.sound.NOTE.C4, 0.09, 1.0); },
            change(p, old) {
              if (Math.floor(p * 4) > Math.floor(old * 4)) ctx.sound.pluck(RT.PENTA[3 + Math.floor(p * 4)], 0.08, 1);
            },
          });
        },
      },
      {
        id: 'sDawn',
        label: '万物',
        async enter(ctx, tk) {
          ctx.state.dawnAt = ctx.clock;
          ctx.bg(ctx.camTo('dawn', 900, tk));
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.11);
          ctx.sound.water(0.55, 0.04);
          await ctx.tween(1150 * ctx.flags.motionScale, t => {
            ctx.state.dawn = t;
            ctx.state.sunRise = t;
          }, tk);
          await ctx.caption('万物', '一道光分开了昼夜，山海和星辰都有了起点。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(1250 * ctx.flags.motionScale, t => {
            ctx.state.veil = t * 0.68;
            ctx.state.oracleAlpha = t;
          }, tk);
          await ctx.caption('成字', '从左到右稳稳一横，就是最先学会的“一”字。', tk);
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
            ctx.state.veil = lerp(0.68, 0.3, t);
          }, tk);
          const rows = [
            '一起：手拉手走在一条路上，有伴就不孤单。',
            '一心一意：把心收成一条直线，专心做好眼前事。',
            '第一：迈出最前面的那一步，就是新的开始。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.wordAt = ctx.clock;
            ctx.sound.pluck(RT.PENTA[(i + 1) % RT.PENTA.length], 0.09, 1.2);
            await ctx.tween(340 * ctx.flags.motionScale, t => { ctx.state.wordFade = t; }, tk);
            await ctx.caption('词意', rows[i], tk, 220);
            await ctx.captionDone(tk);
            await ctx.tween(240 * ctx.flags.motionScale, t => { ctx.state.wordFade = 1 - t; }, tk);
          }
          ctx.state.wordIdx = -1;
        },
      },
      {
        id: 'sFinale',
        label: '余韵',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('finale', 850, tk));
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点海面，荡开金色水纹');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            const hy = c.layout.horizonY;
            c.state.ripples.push({ x: ev.world.x, y: Math.max(hy + 18, ev.world.y), t: 0 });
            c.state.birds.push({ x: ev.world.x, start: ev.world.x, water: Math.max(hy + 18, ev.world.y),
              y: Math.min(hy - 40, ev.world.y), vx: 0.16, vy: -0.025, t: 0 });
            c.sound.water(0.35, 0.04);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 5) + 3], 0.08, 1.1);
          };
          await ctx.caption('余韵', '再长的路，再大的梦，都从勇敢的这一笔开始。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
