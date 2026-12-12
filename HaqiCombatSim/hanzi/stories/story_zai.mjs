// Top #6 Hanzi v2 Story: 在 (zài) — 嫩芽扎根，就在这里
// Bespoke spring hillside & terracotta soil cross-section world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top006_zai.md.

export const meta = {
  id: 'zai',
  glyph: '在',
  pinyin: 'zài',
  title: '嫩芽扎根，就在这里',
  subtitle: '嫩芽把根稳稳扎进泥土，不管去哪儿，心总有落脚的地方。',
  tag: '汉字互动故事 · 常用第 6 字',
  meta: '六笔规范描红 · 竹简底板 · 建议开启声音',
  note: '古字从土才声，才本象草木初生；剖面看根为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_zai.html',
  theme: {
    bg: '#16241f',
    paper: '#f7f1de',
    accent: '#a2e087',
    accentHi: '#e3facf',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sRoot', label: '扎根' },
    { id: 'sStand', label: '存立' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['横', '撇', '竖', '横', '竖', '横'],
    introCaption: '在一共六笔：先写外面的横撇竖，再写里面的土。',
    doneCaption: '写好了！在，在这里的在，在家的在。',
  },
  texts: [
    '嫩芽扎根，就在这里',
    '嫩芽把根稳稳扎进泥土，不管去哪儿，心总有落脚的地方。',
    '汉字互动故事 · 常用第 6 字',
    '六笔规范描红 · 竹简底板 · 建议开启声音',
    '古字从土才声，才本象草木初生；剖面看根为教学联想，书写依规范楷书。',
    '初见', '扎根', '存立', '成字', '写字', '词意', '余韵',
    '洒露扎根',
    '一棵小芽刚钻出泥土，根须还没稳稳抓紧大地。',
    '给泥土洒一点春露，看小根向下扎稳。',
    '扎进了厚厚的泥土，风再吹它也稳稳在这里。',
    '外边像初生的草芽，里面守着一方厚土，就是“在”。',
    '在一共六笔：先写外面的横撇竖，再写里面的土。',
    '写好了！在，在这里的在，在家的在。',
    '在这里：双脚踩稳暖暖的泥土，亮出自己的位置。',
    '在家：门窗透出暖黄灯光，是最安心的小屋。',
    '自在：把根扎稳以后，吹着春风心里轻松又自在。',
    '知道根扎在哪里，走到哪里都心里踏实。',
    '轻点春山泥土，种出更多小嫩芽',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  const { sin, cos, PI } = Math;
  const { smooth } = RT;
  const contours = new Map();
  function path(g,d,fill,stroke,width=2) {
    if(!contours.has(d)) contours.set(d,new Path2D(d));
    const shape = contours.get(d);
    if(fill) { g.fillStyle=fill; g.fill(shape); }
    if(stroke) { g.strokeStyle=stroke; g.lineWidth=width; g.stroke(shape); }
  }
  function wash(g,top,bottom,...colors) {
    const grad = g.createLinearGradient(0,top,0,bottom);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    return grad;
  }
  function oval(g,x,y,w,h,color,rotation=0) {
    g.beginPath();
    g.ellipse(x,y,w,h,rotation,0,TAU);
    g.fillStyle=color;
    g.fill();
  }
  function glow(g,x,y,r,color) {
    const light = g.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);
    light.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle=light;
    g.fillRect(x-r,y-r,2*r,2*r);
  }
  function star(g,x,y,r) {
    if(r<=0) return;
    g.save();
    g.translate(x,y);
    g.scale(r,r);
    path(g,'M0-1.4Q.04-.05 1 0Q.04.1 0 1.4Q-.07.06-1 0Q-.07-.04 0-1.4','#fff8c4');
    g.restore();
  }
  function flower(g,x,y,size) {
    for (let i=0;i<5;i++) {
      const a=i*TAU/5;
      oval(g,x+size*sin(a),y-size*cos(a),size*.63,size*.95,'#ffb4ad',a);
    }
    oval(g,x,y,size*.53,size*.53,'#ffde83');
  }
  function cottage(g,x,y,s,t,lamps) {
    g.save();
    g.translate(x,y);
    g.scale(s,s);
    for(let i=0;i<5;i++) {
      const rise=(t*.21+i*.2)%1;
      oval(g,42+74*rise,-130-97*rise,22*rise,7+10*rise,'rgba(255,247,224,'+
        (.35*sin(PI*rise))+')',-.31);
    }
    g.fillStyle='#825a49';
    g.fillRect(33,-137,17,76);
    path(g,'M-112 0V-63L-54-98L92-89V0Z','#e9c894','#6d4f41',4);
    path(g,'M-114-66L-60-100L-6-66V-3H-114Z','#fff2c9');
    path(g,'M-140-57Q-88-79-56-121Q10-102 84-114Q90-74 124-58H-13L-57-99L-99-57Z',
      wash(g,-120,-56,'#1e3541','#466471','#253743'),'#242f38',5);
    path(g,'M-55-119Q20-102 87-114M-116-61L-58-103M-18-60H110',null,'#ffce80',4);
    path(g,'M-15-102L18-66M12-102L43-66M40-102L66-66M67-102L91-66',null,'#739092',3);
    g.fillStyle='#713a2c';
    g.fillRect(-78,-54,34,54);
    for(const u of [2,47]) {
      g.fillStyle='#593931';
      g.fillRect(u,-47,31,31);
      g.fillStyle=mixCol('#9b6953','#ffeb85',lamps);
      g.fillRect(u+3,-44,25,25);
      if (lamps) glow(g,u+15,-32,50,'#ffc954b0');
      g.fillStyle='#7b432a';
      g.fillRect(u+14,-45,3,25);
      g.fillRect(u+3,-33,25,3);
    }
    path(g,'M-117-4H99M-113-53V0M-11-57V0M92-52V0',null,'#654537',7);
    oval(g,-91,-34,10,13,'#d74523');
    g.restore();
  }

  function hills(g,tall,W,t,wind) {
    const m=W.morning, y=tall ? -473 : -288;
    g.fillStyle=wash(g,tall?-863:-571,-143,mixCol('#314461','#45999f',m),
      mixCol('#789a9b','#b7dbb2',m),mixCol('#d4b185','#ffe799',m));
    g.fillRect(-1360,-1100,2720,1250);
    const sunX=tall?-92:-279, sunY=y-59*m;
    glow(g,sunX,sunY,290,'#ffda7d');
    oval(g,sunX,sunY,64,64,wash(g,sunY-64,sunY+64,'#fffaee','#ffd174'));
    g.save();
    g.translate(68*sin(t*.14),y);
    path(g,'M-900 29Q-708-10-603 14Q-510-49-411 18H-263Q-213 12-172 29ZM-244-10Q-121-39-59-20Q-41-33 67-16Q140-54 212-21Q308-26 407-10Z M40-122Q132-150 265-143Q348-185 412-141Q579-155 604-122Z','#ffeed08a');
    g.restore();

    g.save();
    if(tall) g.scale(.63,1.49);
    path(g,'M-1340-361Q-856-617-592-351L-490-386L-391-299L-242-275Q-133-242-41-274T223-336L339-313L442-371L655-297Q793-466 945-414L1330-309V10H-1340Z',
      wash(g,-457,-131,'#456172','#689192','#b0bd95'));
    path(g,'M-1150-270Q-805-462-483-260T-49-221L151-297L238-226Q437-260 492-315L695-206L846-315L1320-231V20H-1320Z',
      wash(g,-338,-81,'#245b61','#528b77','#9db769'));
    path(g,'M-1070-257Q-845-306-415-233Q-830-251-848-214ZM105-209Q299-247 346-224Q666-253 902-226Z','#ffecd95e');
    // Water-filled rice terraces reflect the light between the curved banks.
    for(const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      if(side===-1) g.translate(-53,39);
      path(g,'M0-49Q423-353 1076-188L1330-101V36H-32Z',
        wash(g,-258,0,'#83a342','#92bc42','#446232'));
      for(let i=0;i<5;i++) {
        g.save();
        g.translate(i*23,i*39);
        path(g,'M39-62Q306-260 855-217Q527-212 312-159T39-62Z','#294d3e');
        path(g,'M39-62Q279-270 874-217Q293-249 39-62Z',
          wash(g,-223,-71,'#8cc7bd','#ffdf87'));
        path(g,'M39-62Q306-260 855-217',null,'#d9d858',4);
        g.restore();
      }
      g.restore();
    }
    g.restore();
    g.save();
    g.translate(tall?213:515,tall?-205:-130);
    for(let i=0;i<5;i++) {
      const x=75+i*34,h=78+37*sin(i*15);
      oval(g,x,-h*.5,21,h*.74,'#21574b',.04);
      oval(g,x-6,-h*.63,12,h*.50,'#428054',.06);
    }
    const lit=W.wordIdx===1?W.wordFade:0;
    cottage(g,0,4,tall ? .61 : .93,t,lit);
    path(g,'M-160-3Q-88-10 21-6T219-28Q180-5 137 2T-160-3Z','#496634');
    g.restore();
    g.save();
    g.translate(sunX,sunY);
    g.rotate(.14+.025*sin(t*.86));
    const rays=wash(g,0,tall?513:370,'#fff5ae00','#ffe19248','#fff0ae00');
    path(g,'M-50 0L44 566H194L-8 14ZM-44 18L-72 572H-7L-22 7ZM21 27L234 587H540L57 2Z',rays);
    g.restore();

    // The flowering branches and close grass register the same gust as the seedling.
    for(const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      g.translate(tall?432:1012,tall?-623:-362);
      g.rotate(.022*wind);
      if(tall) g.scale(.48,.69);
      if(side===1) g.translate(105,-50);
      path(g,'M98-187Q22-68-123-6Q-240 29-406 4Q-249 60-121 17Q74-3 151-124Z M-182 10Q-258-66-329-52Q-226-43-198 19ZM-113 0Q-139 71-260 100Q-144 82-88-4Z','#43343b');
      for(const [x,y,r] of [[-393,5,12],[-318,20,14],[-290,13,8],[-256,-29,16],[-317,-52,8],[-154,15,10],[-189,77,16],[-247,96,11],[-88,3,10],[-43,-34,13],[-212,26,11]]) {
        flower(g,x,y,r);
      }
      g.restore();
    }
    path(g,'M-1380-132Q-763-92-517-80Q-341-73-143-24L184-22Q751-87 1368-121V20H-1380Z',
      wash(g,-104,15,'#4e8e49','#5f9c47','#276346'));
    for(const side of [-1,1]) {
      g.save();
      g.scale(side,1);
      for(let i=0;i<26;i++) {
        g.save();
        g.translate(154+i*38,8-46*Math.sin(i*.12));
        g.rotate(.26*sin(i*129+side)+wind*.18);
        g.scale(.68, .55+.37*sin(7.58*i+side));
        path(g,'M-9 0Q-17-65-62-99Q-18-88-8-55Q-21-110 14-139Q4-82 13-39Q34-83 65-87Q20-49 18 0Z',
          i%2 ? '#256047':'#397642');
        path(g,'M-4 0Q-21-36-29-87Q3-59 0-7Q6-55 42-57Q15-28 13 0Z','#a3c953');
        if(i%4===1) {
          path(g,'M-3 4Q8-64-10-97',null,'#cadd60',3);
          oval(g,-10,-96,9,15,'#ffbf67',-.19);
        }
        g.restore();
      }
      g.restore();
    }
  }

  function dirt(g,W,p) {
    g.fillStyle=wash(g,0,801,'#a55a38','#6b3626','#4d2a25','#301f21','#211422');
    g.fillRect(-1360,0,2720,1170);
    path(g,'M-1360-77Q-808-84-318-26T269-14Q728-64 1360-92V20Q873-23 507 9T-312 22Q-649-20-1360 17Z',
      wash(g,-74,41,'#719233','#a9ca4b','#b98835','#764025'));
    path(g,'M-1350-77Q-808-84-318-26T269-14Q728-64 1360-92',null,'#eed974',4);
    for(let i=0;i<3;i++) {
      g.save();
      g.translate(0,81+i*124);
      g.scale(i===1?-1:1,1);
      path(g,'M-1380-24Q-721 62-338-1T338 17Q834-55 1380-19V31Q732 1 390 46Q150 65-303 30T-1380 24Z','#2f17163d');
      path(g,'M-1380-24Q-721 62-338-1T338 17Q834-55 1380-19',null,'#efb06054',3);
      g.restore();
    }
    for(const pb of W.pebbles) {
      const x=pb.x-1200,y=pb.y;
      oval(g,x,y+4,pb.rx*1.16,pb.ry*1.2,'#32151a88',.2);
      oval(g,x,y,pb.rx,pb.ry,'#a65b42',.2);
      oval(g,x-2,y-3,pb.rx*.77,pb.ry*.61,'#c087615e',.2);
    }
    if(p>0) {
      g.save();
      g.globalAlpha *= p*.73;
      glow(g,-13,53,198,'#2b182a');
      g.restore();
    }
  }

  function drop(g,x,y,r) {
    oval(g,x,y,r,r,wash(g,y-r,y+r,'#f8fffd','#63cee1','#468fb9','#d9ffff'));
    oval(g,x-.32*r,y-.41*r,.33*r,.24*r,'#fff',-.5);
  }

  // Reaching a fork starts its side root. The tips taper continuously even
  // between the first and second showers.
  const roots = [
    [0,18,1,[0,0,-7,28,-5,55,11,101,0,135,-4,175,7,202]],
    [1/6,10,.83,[-7,28,-21,44,-71,62,-94,87,-130,94,-158,119,-190,117]],
    [1/6,11,.86,[-7,28,46,44,67,71,118,78,147,99,164,127,192,136]],
    [2/6,7,.99,[-5,55,-35,92,-48,121,-89,148,-98,181,-132,211]],
    [3/6,9,1,[11,101,49,123,67,155,97,178,102,208]],
    [.50,5,.88,[-94,87,-100,131,-135,151,-154,176]],
    [.52,4,.92,[118,78,145,58,183,66]],
    [.52,5,.87,[118,78,109,113,129,140,177,170]],
    [4/6,4,1,[0,135,-33,162,-42,196,-61,217]],
    [.73,4,.88,[-89,148,-59,156,-42,170]],
    [.88,3,.95,[97,178,132,191,158,187]],
    [5/6,4,1,[-4,175,22,184,36,207]],
  ];
  function underground(g,p,beacon,lit) {
    glow(g,0,53,186,'#e28a357a');
    const color=mixCol('#ffcf90','#fff3ae',beacon);
    for(const [delay,width,end,points] of roots) {
      const count=points.length/2-1;
      const progress=clamp((.22+.78*p-delay)/(end-delay))*count;
      let x=points[0],y=points[1];
      for(let i=0;i<progress;i++) {
        const q=clamp(progress-i);
        const u=lerp(x,points[i*2+2],q),v=lerp(y,points[i*2+3],q);
        g.strokeStyle=color;
        g.lineWidth=Math.max(.65,width*(1-(i+.5)/(count+.5)));
        g.beginPath();
        g.moveTo(x,y);
        g.lineTo(u,v);
        g.stroke();
        if(i>0 && width>5) {
          g.lineWidth=1.4;
          g.beginPath();
          g.moveTo(x,y);
          g.quadraticCurveTo(x-6,y+10*q,x+(i%2?11:-15)*q,y+17*q);
          g.stroke();
        }
        x=u;y=v;
      }
      if(progress>0 && width>6) {
        glow(g,x,y,22,'#ffd456ab');
        if(lit) star(g,x,y,10*lit);
      }
    }
  }

  function shoot(g,p,t,wind,beacon,lit) {
    const lift=100+83*p;
    const sway=wind*lerp(24,4,p);
    const bend=sway*.36;
    if(beacon) {
      g.save();
      g.globalAlpha*=beacon;
      glow(g,0,-10,164,'#fcd66975');
      g.beginPath();
      g.ellipse(0,0,91+17*lit,14+8*lit,0,0,TAU);
      g.strokeStyle='#ffe67c';
      g.lineWidth=3;
      g.stroke();
      star(g,91+17*lit,0,10+8*lit);
      g.restore();
    }
    g.beginPath();
    g.moveTo(0,0);
    g.bezierCurveTo(3+bend,-61,-31+bend,-lift*.73,sway,-lift);
    g.strokeStyle='#315a23';
    g.lineWidth=20;
    g.stroke();
    g.strokeStyle=wash(g,-lift,0,'#eaff9d','#8cdb3f','#638321');
    g.lineWidth=14;
    g.stroke();
    g.save();
    g.translate(sway,-lift);
    g.rotate(.16*wind);
    path(g,'M0 8Q-13-37 35-59Q40-18 0 8Z',wash(g,-62,9,'#fffb83','#90cc21','#3b9b39'),'#406b21',3);
    path(g,'M0 7Q10-38 31-54',null,'#fff19a',3);
    g.restore();
    for(const side of [-1,1]) {
      g.save();
      g.translate(sway,-lift);
      const scale=.59+.51*p;
      g.scale(side*scale,scale);
      g.rotate(.64-.91*p+.1*wind*side);
      path(g,'M0 2Q22-46 67-35T122-16Q96 40 46 29Q20 24 0 2Z',
        wash(g,-34,36,'#ffff87','#9fdd41','#2c883c'),'#245b29',3.4);
      path(g,'M0 2Q62 10 122-16Q91 36 46 29Z','#18884669');
      path(g,'M0 2Q62 10 120-15M27 3Q34-15 49-28M55 1Q64-18 83-26M72-3Q87-13 99-16M28 4Q33 16 48 22M54 1Q63 14 80 17',
        null,'#eef982',2.3);
      path(g,'M1 0Q23-45 67-35T120-16',null,'#ffffbb',3.2);
      if(side===1 && p>.08) {
        drop(g,92,-14,12*p);
        drop(g,68,-23,6*p);
        star(g,89,-20,6*p*(1+sin(t*3)));
      }
      if(side<0) {
        g.translate(54+29*p+6*sin(1.67*t),-33);
        g.rotate(.31);
        oval(g,1,5,19,6,'#16433973');
        oval(g,15,-6,9,10,'#2a2432');
        oval(g,19,-8,2,2,'#fff5d2');
        path(g,'M-18 0Q-15-27 4-22Q14-19 16 0Z','#d52d20','#65212c',2);
        path(g,'M-18 0H17',null,'#342532',4);
        for(const [x,y] of [[-9,-7],[1,-16],[8,-7]]) oval(g,x,y,3.5,3.5,'#2b1c2e');
        oval(g,-5,-16,4,2,'#ffd59b',-.51);
        path(g,'M15-12Q15-20 22-23M21-11Q25-17 30-16',null,'#463034',2);
      }
      g.restore();
    }
  }

  function makePebbles(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 34 }, () => ({
      x: 340 + r() * 1720,
      y: 20 + r() * 340,
      rx: 6 + r() * 14,
      ry: 4 + r() * 7,
      a: 0.14 + r() * 0.22,
    }));
  }

  return {
    ...meta,
    seed: 20261206,
    layout: {
      wide: {
        soilY: 540,
        plantX: 1200,
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 239 },
      },
      tall: {
        soilY: 585,
        plantX: 1200,
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 149 },
      },
      viewsWide: {
        intro: { x: 1200, y: 500, z: 1.0 },
        root: { x: 1200, y: 525, z: 1.06 },
        stand: { x: 1200, y: 485, z: 1.0 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 540, z: 1.0 },
        root: { x: 1200, y: 575, z: 1.05 },
        stand: { x: 1200, y: 525, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    interactionProgress({ state }) { return (state.growth - 0.12) / 0.88; },
    createState() {
      return {
        growth: 0.12,
        morning: 0.15,
        beacon: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pebbles: makePebbles(601),
        drops: [],
        extraSprouts: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        growth: 0.12,
        morning: 0.15,
        beacon: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pebbles: makePebbles(601),
        drops: [],
        extraSprouts: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.drops.length - 1; i >= 0; i--) {
        const d = W.drops[i];
        d.y += d.vy * dt;
        d.vy += 0.0007 * dt;
        if (d.y > 97) W.drops.splice(i, 1);
      }
      for (const sp of W.extraSprouts) {
        if (sp.g < 1) sp.g = Math.min(1, sp.g + dt * 0.0018);
      }
    },
    morphSource({ layout: {plantX,soilY} }) {
      const growthColor='#ddff9e', earthColor='#ffdd92';
      return {origin:[plantX,soilY],rows:[
        [[-125,-236,-63,-202,0,-183,63,-202,125,-236],[22,26,78,26],growthColor,'#dff5c6'],
        [[35,-242,-12,-168,-9,-94,0,0,-71,62,-94,87],[50,12,34,49,14,72],growthColor,'#dff5c6'],
        [[-94,87,-100,131,-135,151,-154,176],[30,50,30,86],earthColor,'#dff5c6'],
        [[-46,-6,71,-4,157,-6],[46,58,76,58],earthColor,'#ffdb93'],
        [[0,-21,-5,55,11,101,-4,175],[61,40,61,82],earthColor,'#ffdb93'],
        [[-178,168,-71,165,80,201,182,225],[40,83,86,83],earthColor,'#ffdb93'],
      ]};
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const sy = layout.soilY;
      const px = layout.plantX;

      const reduced=ctx.flags.reduceMotion;
      const t=reduced?0:clock/1000;
      const p=clamp((W.growth-.12)/.88);
      const gust=W.beacon+.7*(W.wordIdx===2?W.wordFade:0);
      const wind=(sin(t*2.36)+.23*sin(t*3.91)+gust*.72*sin(t*1.73))*(1-W.morphFade);
      const lit=W.wordIdx===0?W.wordFade:0;
      g.save();
      camera.setCam(g,1);
      g.save();
      g.translate(px,sy);
      g.lineCap=g.lineJoin='round';
      hills(g,portrait,W,t,wind);
      dirt(g,W,p);
      underground(g,p,W.beacon,lit);
      for(const sp of W.extraSprouts) {
        g.save();
        g.translate(sp.x-px,0);
        const k=ease.out(sp.g);
        g.scale(k,k);
        path(g,'M0 0Q-7 26-32 41M0 0V57M0 13Q4 28 36 36',null,'#ffca86',3);
        path(g,'M0 0Q-8-25 0-63',null,'#81d35b',7);
        path(g,'M0-53Q-31-84-44-57Q-13-29 0-53Q9-80 40-78Q33-42 0-53Z',wash(g,-78,-40,'#faff81','#50b635'),'#367933',2);
        drop(g,20,-66,6);
        g.restore();
      }
      shoot(g,p,t,wind,W.beacon,lit);
      if(!reduced) {
        for(const d of W.drops) {
          if (d.y<=0) drop(g,d.x,d.y,d.r);
          else {
            const u=d.y/97;
            oval(g,d.x,0,u*27,u*5,'#a5edf999');
            for(const side of [-1,1]) drop(g,d.x+29*side*u,-56*u*(1-u),d.r*.37*(1-u));
          }
        }
        for(let i=0;i<17;i++) {
          const age=(i*.673+t*.082)%1;
          const x=lerp(-1120,1120,age),y=-32-(i*57%427)+34*sin(3*age*TAU+i);
          oval(g,x,y,4+(i%4),3,'#ffcfacb5',TAU*age*4);
        }
      }
      if (W.morphFade>0) {
        g.globalAlpha=.83*W.morphFade;
        g.fillStyle='#14282d';
        g.fillRect(-1380,-1110,2760,2290);
      }
      g.restore();

      // sGlyph: Small-seal "才 + 土" -> Kaishu "在"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#f7f1de',
            ghostColor: 'rgba(162,224,135,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '在这里', sub: '双脚踩稳暖暖的泥土', badge: '定位' },
          { word: '在家', sub: '亮着暖灯的安心小屋', badge: '安居' },
          { word: '自在', sub: '扎稳根后心里轻松踏实', badge: '舒心' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(22,36,31,0.9)';
          g.strokeStyle = 'rgba(162,224,135,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#6e4429';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f7f1de';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#f7f1de';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#a2e087';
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
          ctx.sound.wind(1.2, 0.022, 580);
          await ctx.caption('初见', '一棵小芽刚钻出泥土，根须还没稳稳抓紧大地。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sRoot',
        label: '扎根',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('root', 800, tk));
          ctx.mode('interact');
          ctx.hint('洒露扎根');
          let watered=0;
          const pour=()=>{ watered=Math.min(2,watered+1); };
          ctx.action('洒露扎根',pour);
          this.onPointer=(c,ev)=>{ if (ev.type==='down') pour(); };
          await ctx.caption('扎根', '给泥土洒一点春露，看小根向下扎稳。', tk, 120);
          // Queue rapid taps. Both showers get their own splash and root growth.
          for (let round=0;round<2;round++) {
            if(ctx.flags.AUTO) pour();
            while(watered<=round) await ctx.frame(tk);
            if(!ctx.flags.reduceMotion) for(let k=0;k<9;k++) {
              ctx.state.drops.push({
                x:(ctx.rand()-.5)*181, y:-239-ctx.rand()*85,
                vy:.46+ctx.rand()*.17, r:6+ctx.rand()*5,
              });
            }
            ctx.sound.water(.4,.05);
            await ctx.wait(285 * ctx.flags.motionScale,tk);
            ctx.sound.pluck(RT.PENTA[round+2],.09,1.1);
            await ctx.tween(830 * ctx.flags.motionScale, q=>{
              ctx.state.growth=.12+.44*(round+q);
              ctx.state.morning=.15+.385*(round+q);
            },tk);
            ctx.state.drops.length=0;
          }
          this.onPointer=null;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
        },
      },
      {
        id: 'sStand',
        label: '存立',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('stand', 800, tk));
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.beacon = ease.out(t);
          }, tk);
          await ctx.caption('存立', '扎进了厚厚的泥土，风再吹它也稳稳在这里。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(1680 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t;
            ctx.state.veil = t * 0.65;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '外边像初生的草芽，里面守着一方厚土，就是“在”。', tk);
          await RT.formGlyph(ctx, tk);
          if (ctx.flags.GLYPH_ONLY) return;
          await ctx.tween(320 * ctx.flags.motionScale, t => { ctx.state.kaiAlpha = 1 - t; }, tk);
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
            ctx.state.veil = lerp(0.65, 0.3, t);
            ctx.state.morphFade = lerp(1, 0.16, t);
          }, tk);
          const rows = [
            '在这里：双脚踩稳暖暖的泥土，亮出自己的位置。',
            '在家：门窗透出暖黄灯光，是最安心的小屋。',
            '自在：把根扎稳以后，吹着春风心里轻松又自在。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 2) % RT.PENTA.length], 0.09, 1.2);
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
          await ctx.tween(800 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
            ctx.state.morphFade = 0.16 * (1 - t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.09);
          ctx.mode('play');
          const plant = x => {
            const row = ctx.state.extraSprouts;
            row.push({ x: clamp(x, 200, 2200), g: 0.05 });
            if (row.length > 18) row.shift();
            ctx.sound.water(0.32, 0.04);
            ctx.sound.pluck(RT.PENTA[Math.floor(ctx.rand() * 6) + 2], 0.08, 1.1);
          };
          let slot = 0;
          ctx.action('轻点春山泥土，种出更多小嫩芽', () => {
            const offset = (slot % 2 ? 1 : -1) * (111 + Math.floor(slot / 2) * 86);
            plant(ctx.layout.plantX + offset);
            slot = (slot + 1) % (ctx.portrait ? 6 : 14);
          });
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') plant(ev.world.x);
          };
          await ctx.caption('余韵', '知道根扎在哪里，走到哪里都心里踏实。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
