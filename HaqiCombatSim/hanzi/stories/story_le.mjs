// Top #5 Hanzi v2 Story: 了 (le / liǎo) — 合卷点灯，心里明了
// Bespoke summer-night bamboo study with scroll, warm lantern, and fireflies on hanzi-runtime@2.0.0. Design card: hanzi/docs/top005_le.md.

import { shade, grain, local, speck, shadow } from './atelier_c.mjs';

export const meta = {
  id: 'le',
  glyph: '了',
  pinyin: 'le',
  title: '合卷点灯，心里明了',
  subtitle: '读完最后一页合上卷轴，心里亮起一盏“明白了”的小灯。',
  tag: '汉字互动故事 · 常用第 5 字',
  meta: '两笔规范描红 · 竹简底板 · 建议开启声音',
  note: '古字象襁褓小儿，后引申为明了与完毕；合卷点灯为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_le.html',
  theme: {
    bg: '#0c1917',
    paper: '#fff2d2',
    accent: '#f4b756',
    accentHi: '#ffebb8',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sRoll', label: '收卷' },
    { id: 'sGlow', label: '明了' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['横撇', '竖钩'],
    introCaption: '了一共两笔：第一笔横撇，第二笔竖钩。',
    doneCaption: '写好了！了，明了的了，好了的了。',
  },
  texts: [
    '合卷点灯，心里明了',
    '读完最后一页合上卷轴，心里亮起一盏“明白了”的小灯。',
    '汉字互动故事 · 常用第 5 字',
    '两笔规范描红 · 竹简底板 · 建议开启声音',
    '古字象襁褓小儿，后引申为明了与完毕；合卷点灯为教学联想，书写依规范楷书。',
    '初见', '收卷', '明了', '成字', '写字', '词意', '余韵',
    '合卷点灯',
    '故事读到最后一页，还有一点小小的弯钩没收尾。',
    '轻轻把读完的书卷收好，点亮桌前的小灯。',
    '一件事稳稳做完，心里也跟着亮堂明了。',
    '先一笔横撇轻轻转弯，再一笔竖钩稳稳收尾，就是“了”。',
    '了一共两笔：第一笔横撇，第二笔竖钩。',
    '写好了！了，明了的了，好了的了。',
    '明了：心里像点起小灯，一下子看明白。',
    '好了：认真做完一件事，开心地说一声好了。',
    '来了：听见脚步和风声，好朋友正走过来。',
    '做完一件事说一声好了，新的故事又来了。',
    '轻点竹窗，召来更多流萤围灯飞舞',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  const { smooth } = RT;
  const { sin, cos, PI } = Math;
  const outlines = new Map();
  function pen(g) {
    function path(d, ink, edge, width = 2) {
      if (!outlines.has(d)) outlines.set(d, new Path2D(d));
      const p = outlines.get(d);
      if (ink) { g.fillStyle = ink; g.fill(p); }
      if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(p); }
    }
    function oval(x,y,w,h,ink,angle = 0,edge,width = 2) {
      g.beginPath();
      g.ellipse(x,y,w,h,angle,0,TAU);
      if (ink) { g.fillStyle = ink; g.fill(); }
      if (edge) { g.strokeStyle = edge; g.lineWidth = width; g.stroke(); }
    }
    function rect(x,y,w,h,color) {
      g.fillStyle = color;
      g.fillRect(x,y,w,h);
    }
    function line(x,y,u,v,color,width = 2) {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath(); g.moveTo(x,y); g.lineTo(u,v); g.stroke();
    }
    return { g,path,oval,rect,line, wash:(a,b,...c) => shade(g,0,a,0,b,...c) };
  }

  function bamboo(b, x, y, angle, size, color) {
    const { g,path } = b;
    local(g,x,y,() => {
      path('M-11 8 Q-4-195 -86-434 Q5-237 11 8Z',color);
      path('M-9-167 Q63-272 135-281 M-24-246 Q-62-313-128-318 M-52-329 Q3-408 56-410',null,color,5);
      for (const [u,v,r] of [[114,-274,0],[74,-254,.69],[-107,-316,2.99],[32,-405,-.25]]) {
        local(g,u,v,() => {
          path('M0 0Q31-34 88-32Q50-6 0 0Q70-10 92 29Q32 18 0 0Q49 28 43 90Q13 61 0 0Q-23 38-41 51Q-31 13 0 0',color);
        },r);
      }
    },angle,size);
  }

  // The moon and the distant hills share a horizon with the reflection.
  // Cache the still study separately so the reeds and water can move.
  function study(b, layout) {
    const {g,oval,rect,path,line,wash} = b;
    const {win, desk} = layout;
    rect(-520,-650,3440,2800,wash(-300,desk,'#101b24','#263e3f','#1e3535','#172c2d'));
    for (let x=0;x<2550;x+=240) {
      rect(x,-650,3,1400,'#091a203b');
      rect(x+3,-650,2,1400,'#66795d26');
    }
    for (let i=0;i<6;i++) bamboo(b,1300+i*148,desk,.32-i*.18,1.5,'#0d212747');
    for (const x of [294, 361, 1890, 1957]) {
      rect(x,-650,46,1400,shade(g,x,0,x+46,0,'#231f25','#704239','#4a2d2c','#1b1a20'));
      rect(x+4,-650,2,1400,'#c68c52');
      for (const y of [38,427]) {
        rect(x,y,46,68,wash(y,y+68,'#774928','#e3ac69','#744029'));
        for (const u of [11,53]) oval(x+23,y+u,4,4,'#593929');
      }
    }
    rect(-520,desk-93,3440,105,wash(desk-93,desk,'#ba8554','#4e312b','#1b171f'));
    for (let x=0;x<2250;x+=83) {
      local(g,x,desk-77,() => path('M0 0H68V58H0ZM10 20L34 6L58 20L34 42Z',null,'#ad704631',3));
    }
    local(g,win.x,win.y,()=>{
      oval(0,8,284,284,'#0c1421a8');
      oval(0,0,272,272,wash(-270,270,'#903e29','#421d20','#b4683a'),0,'#241c21',5);
      oval(0,0,266,266,null,0,'#f4c880',2);
      oval(0,0,251,251,null,0,'#bb8154',5);
      oval(0,0,244,244,wash(-240,188,'#172f53','#346783','#73b2ac','#e4cc98'));
      g.save(); g.clip();
      shadow(g,46,-94,183,183,'#f7e8a8bc');
      oval(46,-94,57,57,wash(-151,-37,'#fffde2','#ffdf94'));
      oval(42,-96,49,49,'#fffad6a0');
      path('M-199-87H56Q21-91 13-99Q-2-119-27-110Q-61-154-94-114Q-128-120-140-96Z','#d5efdb72');
      path('M63-64Q99-67 105-77Q119-98 147-89Q173-106 193-89Q224-91 234-64Z','#e6f4d691');
      path('M-260-55Q-219-84-172-53T-89-21Q-48-65 7-30T103-8Q198-87 265-53V135H-260Z','#40767e');
      path('M-260-28Q-198-62-105 5T63 44Q129-4 172 0T260-31V112H-260Z','#225663');
      rect(-256,71,512,200,wash(71,227,'#71a5a0','#327179','#153a49'));
      path('M-255 21Q-170 38-61 94H-262ZM268 0Q167 36 105 84H268Z','#133a46');
      for (let i=0;i<14;i++) {
        const x=116+i*9;
        pathTree(x,77-(x-116)*.35,16+speck(i)*48);
      }
      function pathTree(x,y,h) {
        local(g,x,y,()=>path('M0 0H-8L-3-9H-7L-3-18H-5L0-32L6-18H3L8-9H4L9 0Z','#123844'),0,h/32);
      }
      // An old pavilion on the far bank.
      local(g,-81,63,()=>{
        rect(-24,-31,48,49,'#16343e');
        path('M-49-38Q-22-29-2-62L0-74L3-61Q26-29 49-38Q31-20 0-24Q-34-21-49-38Z','#142e39');
        for (const x of [-18,-7,5,15]) rect(x,-21,6,25,'#fec674');
        rect(-39,10,78,4,'#122f3d');
      },0,.77);
      bamboo(b,-195,167,.07,1.26,'#234753');
      bamboo(b,216,172,.19,1.06,'#1b4551');
      g.restore();
    },0,win.r/244);

    rect(-520,desk,3440,1470,wash(desk,desk+485,'#af6846','#764435','#512e29','#211b22'));
    for(let i=0;i<7;i++) {
      const v=desk+6+i*67;
      rect(-520,v,3440,3,'#1d121b80');
      rect(-520,v+3,3440,1,'#ffe0a66a');
    }
    grain(b,-20,desk,2450,500,467,'#ffce8118','#34132223');
    shadow(g,764,desk+84,520,108,'#62baba47',-.12);
    for (const d of [-1,1]) {
      local(g,1200,desk,()=>{
        g.scale(d,1);
        path('M601-821Q916-309 797-128Q868 52 672 340H1710V-850Z',shade(g,710,0,1160,0,'#5c292e','#88402c','#3f1d28','#261828'));
        path('M610-800Q927-324 805-128Q880 60 686 327',null,'#cf8448',6);
        path('M771-760Q833-390 902-134L813 338H948Q889 132 945-134Z','#2e192374');
        path('M797-155Q908-137 1080-190L1074-129Q922-87 790-115Z','#ac6138','#e6a356',4);
      });
    }
  }
  let room;
  function backdrop(b,layout,camera) {
    const k=Math.min(1.5,Math.ceil(camera.dpr*camera.cv.k/camera.cam.z*2)/2);
    if (!globalThis.OffscreenCanvas) return study(b,layout);
    if (!room || room.layout!==layout || room.k!==k) {
      const canvas=new OffscreenCanvas(2520*k,2040*k);
      const layer=canvas.getContext('2d');
      layer.scale(k,k); layer.translate(60,455);
      study(pen(layer),layout);
      room={layout,k,canvas};
    }
    b.g.drawImage(room.canvas,-60,-455,2520,2040);
  }
  function breeze(b,win,t) {
    const {g,oval,line} = b;
    local(g,win.x,win.y,()=>{
      oval(0,0,243,243,null);
      g.clip();
      for(let i=0;i<34;i++){
        const x=46+sin(i*17+sin(t*1.33+i)*.86)*(10+i*1.5);
        const v=77+i*3.7;
        line(x-9,v,x+20*speck(i),v,'#ffd99b96',1.8);
      }
      bamboo(b,-244,190,-.008+.021*sin(t*1.38),1.28,'#0d2b34');
      bamboo(b,213,212,.18+.033*cos(t*1.64),.78,'#0e3237');
      for (const d of [-1,1]) {
        for (const j of [173,198]) {
          line(d*j,-208,d*j,241,'#33262a',9);
          line(d*j+2,-208,d*j+2,241,'#975c37',3);
        }
        for (const v of [-91,91]) {
          line(d*150,v,d*239,v,'#372a28',8);
          line(d*150,v-15,d*150,v+15,'#824932',6);
        }
      }
    },0,win.r/244);
  }

  function kitten(b, layout, t, light, target, word, call) {
    const { g,path,oval,rect,line,wash }=b;
    const { x,y,s }=layout.cat;
    const warm=lerp(.02,.4,light);
    const breath=Math.sin(t*2.6);
    const turn=clamp((target.x-x)/370,-1,1);
    const lift=clamp((y-target.y)/340,-.16,1);
    local(g,x,y,()=>{
      shadow(g,0,77,233,36);
      for(let i=0;i<3;i++) {
        local(g,14-9*i,61-24*i,()=>{
          rect(-148,-9,296,23,['#804636','#31554d','#224153'][i]);
          rect(-123,-6,263,16,wash(-6,10,'#dfc495','#8d6643'));
          for(const v of [-3,1,7]) line(-122,v,140,v,'#70422e7d',1.2);
          rect(-146,-11,295,3,'#ba9565');
          for(const u of [-134,-129])line(u,-10,u,11,'#efc586',2);
        },i===1?.028:-.017);
      }
      oval(-24,-38,113,54+2*breath,wash(-89,8,'#e2aa67','#db8244','#8a4836'),.08,'#57302a',4);
      for (let i=0;i<3;i++) local(g,-91+32*i,-81-i*4,()=>path('M-9 0Q-6 29 10 37L8 0Z','#995236'),-.32);
      // The tail curls around the books and swings from its root.
      local(g,-114,-40,()=>{
        path('M-7-17C-87 4-30 143 37 88Q54 71 33 65C-17 86-39 11 8 6Z','#d78449','#663229',3);
        path('M-47 14L-23 20L-22 33L-47 28ZM-40 53L-17 47L-10 57L-32 66Z','#9a4b36');
        path('M5 71Q21 73 33 65Q54 71 37 88Q22 100 3 98Z','#ffe2ae');
      },.07*breath);
      const look=light+.32*call;
      local(g,38+turn*9,-62-27*look+breath*1.6,()=>{
        const fur=wash(-81,64,'#ffefbc','#ffdda0','#d8895a');
        path('M-68-15Q-82-86-65-88Q-54-90-23-62Q0-69 26-59Q63-90 70-81Q81-71 69-11C114 84-114 79-68-15Z',fur,'#5e382e',4);
        path('M-61-29Q-70-71-61-75L-37-53ZM38-53Q66-79 64-65L63-28Z','#da8162');
        path('M-71-6Q-34-8-11-64Q-47-67-71-43Z','#c9753d');
        path('M18-61Q39-26 73-17L68-42Q54-58 18-61Z','#524244');
        path('M-70 11 Q-36 58-10 6Q4-10 20 7Q37 38 73 14Q59 56 0 58Q-57 56-70 11Z','#fff2d9');
        const blink=word===1 ? 0 : 1-smooth((cos(t*1.39+1.2)-.983)/.017);
        for(const d of [-1,1]) {
          const ex=d*34+turn*7, ey=-5-7*lift;
          oval(ex,ey+18,12,5,'#ed9678');
          if(blink>.1) {
            oval(ex,ey,10,(9+6*look)*blink,'#4b2c25');
            oval(ex+2*turn,ey-1,7,(7+4*look)*blink,'#211d28');
            oval(ex+4,ey-5,3.5,3.5*blink,'#fff9cf');
            if (light>.4) oval(ex-3,ey+5,1.9,1.9*blink,'#ffc678');
          } else local(g,ex,ey,()=>path('M-12 3Q-2-6 12 2',null,'#492d24',4));
          for(let i=0;i<3;i++) line(d*55,7+i*7,d*92,i*15-3,'#f7e5bc',1.8);
        }
        local(g,turn*8,4-lift*5,()=>{
          path('M-6 0Q0-5 6 0Q0 9-6 0','#ab5550');
          path('M-11 9Q-4 13 0 5Q5 13 11 9',null,'#74382d',2.3);
        });
      },-.05-.08*lift+.06*breath);
      for (const u of [3,82]){
        oval(u,-6,28,16,'#ffe4b2',-.08,'#824832',2);
        for (const v of [-4,6]) line(u+v,1,u+v+1,8,'#b5734d',2);
      }
      g.globalAlpha*=warm;
      shadow(g,97,-72,170,160,'#ffc3649c');
    },0,s);
  }

  function scroll(b, scr, roll, t) {
    const {g,oval,path,line,rect,wash}=b;
    const half=scr.w*.5;
    const close=smooth(roll/.8);
    const tie=smooth((roll-.66)/.34);
    const r=25+31*Math.sqrt(close);
    const end=lerp(half,54,close);
    local(g,scr.x,scr.y,()=>{
      shadow(g,0,19,end+r+75,147);
      // The open pages remain stationary, so the lettering disappears
      // under each roller without changing shape.
      g.save();
      g.beginPath();g.rect(-end,-103,2*end,208);g.clip();
      rect(-half,-99,scr.w,198,'#54291e');
      const count=16, dx=scr.w/count;
      const ink='故事读到最后一页还有一点小小的弯钩没收尾';
      g.font='22px KaiTi,STKaiti,serif';
      g.textAlign='center';
      for(let j=0;j<count;j++){
        const x=-half+j*dx;
        rect(x,-97,dx-2,194,shade(g,x,0,x+dx,0,'#c79857','#ffe2a2','#e8bd77','#ad733e'));
        line(x+dx*.24,-96,x+dx*.3,96,'#fff2b439',2);
        if(j>=8&&j<13){
          g.fillStyle='#51362d';
          for(let i=0;i<4;i++)g.fillText(ink[(12-j)*4+i],x+dx/2,-35+29*i);
        }
      }
      local(g,-half*.5,9,()=>{
        oval(33,-32,20,20,'#ca5b38');
        path('M-105 33Q-72-15-50-8Q-25-25-6 0Q36 21 97 36Z','#778672b0');
        path('M-115 40Q-79 13-61 19Q-35 28-3 35Q57-12 111 40Z','#405e50aa');
        path('M-108 42H100M-91 49H-36M-54 55H20M24 47H79M-11-35Q2-43 8-36Q12-44 25-46',null,'#524d38',2);
        rect(-87,-51,20,23,'#ac4430');
        path('M-82-44H-72V-33H-81V-39H-76',null,'#ffe39e',2);
      },0,scr.w/625);
      for (const v of [-72,72]){
        for(const d of [-4,4]) {
          line(-half,v+d,half,v+d,'#66382a',5);
          line(-half,v+d-1,half,v+d-1,'#be8446',1);
        }
      }
      g.restore();
      for(const d of [-1,1]){
        local(g,end*d,-close*15,()=>{
          const lacquer=shade(g,-r,0,r,0,'#4e201e','#b13622','#f17642','#b03528','#471924');
          const cane=shade(g,-r,0,r,0,'#7b4029','#c99356','#ffdb8d','#bd8346','#754127');
          shadow(g,0,10,r*1.8,155,'#351120b5');
          rect(-r,-102,2*r,202,lacquer);
          g.save();
          g.globalAlpha*=smooth(close*11);
          rect(-r,-90,2*r,180,cane);
          g.restore();
          for (const v of [-98,98]) {
            rect(-r,v-9,2*r,18,lacquer);
            rect(-r,v-5,2*r,3,'#f3bc6a');
            oval(0,v*1.09,r,7,lacquer);
          }
          g.save();g.globalAlpha*=smooth(close*8);
          for(let k=0;k<7;k++){
            const a=(k*PI/7+close*4.2)%PI;
            const x=r*d*cos(a);
            line(x,-89,x,89,'#5b342cb0',2);
          }
          for(const y of [-73,73])rect(-r,y-5,r*2,10,'#6e4027');
          g.restore();
        });
      }
      if(tie>0){
        g.save();g.globalAlpha*=tie;
        g.translate(0,-14);
        rect(-101,-12,202,25,wash(-12,13,'#ffbc69','#b02421','#e85431'));
        local(g,0,0,()=>{
          path('M0 0C-62 34-94-44-42-43Q-18-42 0 0C67 22 79-47 40-46Q14-44 0 0Z',null,'#741c2a',18);
          path('M0 0C-62 34-94-44-42-43Q-18-42 0 0C67 22 79-47 40-46Q14-44 0 0Z',null,'#f2633a',11);
          path('M-6 0Q-26 52-102 68L-68 77Q-25 65 0 18Q-6 65 46 103L39 84L66 90Q10 56 11 1Z','#c03622','#ff9455',2);
          oval(0,0,14,14,'#f5b352',0,'#811b23',4);
          oval(0,0,7,7,'#6da481');
        },sin(t*2)*.02,tie);
        g.restore();
      }
    },0,scr.s);
  }

  function lamp(b,lan,t,light,roll) {
    const { g,oval,rect,path,line,wash }=b;
    const turn=.035*sin(1.54*t)*(1-roll);
    const red=mixCol('#803932','#ff7137',light);
    const gold=mixCol('#d78847','#fff4b0',light);
    local(g,lan.x,lan.y,()=>{
      shadow(g,0,0,245+175*light,239+196*light,'#ff9440ac');
      line(0,-930,0,-128,'#5e3722',9);
      line(2,-930,2,-128,'#f2bd73',2);
      g.rotate(turn);
      const paper=g.createRadialGradient(0,22,0,0,0,144);
      paper.addColorStop(0,gold);
      paper.addColorStop(.42,mixCol('#bd6339','#ffcd61',light));
      paper.addColorStop(.83,red);
      paper.addColorStop(1,'#802423');
      oval(0,0,107,130,paper,0,'#712724',4);
      for (let j=-4;j<=4;j++) oval(0,0,10+j*j*6,130,null,0,'#85371a44',1.8);
      for (let j=-8;j<=8;j++) {
        const v=12*j, w=105*Math.sqrt(1-(v/130)**2);
        line(-w,v,w,v,'#82201632',1.8);
      }
      for(const d of [-1,1]){
        const y=d*124;
        rect(-54,y-11,108,22,wash(y-11,y+11,'#673321','#381928','#873c22'));
        rect(-55,y-7,110,3,'#f9ad4c');
        rect(-56,y+6,112,2,'#d49742');
      }
      for(let j=0;j<8;j++) {
        local(g,0,0,()=>path('M0-41C22-25 11-8 0 0C-13-9-14-24 0-41Z',null,'#8d411ec0',2.3),j*PI/4);
      }
      oval(0,0,11,11,'#ce672b');
      line(0,134,0,173,'#a93625',6);
      oval(0,155,10,12,'#70ad88',0,'#ecac5a',3);
      g.translate(0,171);
      g.rotate(.057*sin(1.54*t-.83)*(1-roll));
      path('M-7 0Q0 47-15 85Q3 95 21 81Q5 62 9 0Z',shade(g,-13,0,14,0,'#672129','#ea5236','#9e201b'));
      rect(-9,-4,19,14,'#cc813a');
      line(-10,0,11,0,'#ffda90',3);
      line(0,16,-3,79,'#ff9770');
      g.globalAlpha*=.44*light;
      shadow(g,0,-168,178,161,'#ffe98bce');
    },0,lan.s);
  }

  function painting(ctx,clock) {
    const {ctx:g,camera,state:w,layout,portrait}=ctx;
    const {lantern:lan,scroll:scr,win,desk}=layout;
    const b=pen(g);
    const {oval,path,line,rect,wash}=b;
    const t=ctx.flags.reduceMotion?0:clock*.001;
    const roll=w.rolled, flight=ctx.flags.reduceMotion?Math.round(roll):smooth((roll-.57)/.40);
    const light=clamp((w.lamp-.2)*1.18+(w.wordIdx===0?.12*w.wordFade:0));
    const lead={
      x:lerp(scr.x-17,lan.x,flight)+13*sin(t*2),
      y:lerp(scr.y-91*scr.s,lan.y,flight)-85*sin(PI*flight)+8*cos(t*2.6),
    };
    const call=ctx.flags.reduceMotion?0:clamp(1-(clock-w.call)/1470);
    const look=w.wordIdx===2?win:lead;
    g.lineCap=g.lineJoin='round';
    backdrop(b,layout,camera);
    breeze(b,win,t);
    g.save();
    g.globalAlpha*=.18+light*.66;
    shadow(g,lan.x,desk+69,548,147,'#ffa541be',-.12);
    g.restore();

    kitten(b,layout,t,light,look,w.wordIdx,call);
    local(g,portrait?1370:1712,portrait?desk+5:scr.y+1,()=>{
      shadow(g,0,57,178,64);
      oval(0,14,115,67,wash(-43,81,'#947256','#37252a','#191621'),0,'#251721',4);
      oval(0,0,115,64,wash(-55,58,'#746051','#2a2930'),0,'#b48359',3);
      oval(-9,-3,91,44,'#111a24',0,'#8a7452',4);
      path('M-75 14Q-59 36 13 32Q-39 42-75 14Z','#56757a');
      local(g,4,-35,()=>{
        rect(-78,-10,235,20,wash(-10,10,'#824728','#ffba64','#894425'));
        for (let u of [-92,143]) {
          rect(u,-11,28,22,'#271c20');
          rect(u+8,-11,3,22,'#ffe57d');
        }
        path('M-92-9Q-123-16-157 6Q-121 1-120 10Q-110 15-92 9Z','#e8c28d');
        path('M-127-6Q-145 0-157 6Q-131 5-120 10Z','#17242a');
      },-.68);
    },.04,portrait?.62:1);
    scroll(b,scr,roll,t);
    lamp(b,lan,t,light,roll);
    for(const ff of w.fireflies){
      const gather=ff.birth==null?light*.59:ctx.flags.reduceMotion?0:smooth((clock-ff.birth)/1660);
      const spread=ff.birth==null?1:smooth((clock-ff.birth)/560);
      const x=lerp(ff.x,lan.x,gather)+cos(ff.ang)*(ff.rad+82*gather)*spread;
      const y=lerp(ff.y,lan.y,gather)+sin(ff.ang*1.25)*(ff.rad+70*gather)*spread;
      const size=ff.sz*(.62+.35*cos(t*2.1+ff.ph));
      shadow(g,x,y,size*6,size*6,'#b5fa8bac');
      oval(x,y,size,size,'#e8ffad');
    }
    if(flight<1) {
      shadow(g,lead.x,lead.y,62,62,'#e3ff8efd');
      for(const d of [-1,1])oval(lead.x+9*d,lead.y-8,10,4,'#fff4c8cb',d*(-.54+.32*sin(45*t)));
      oval(lead.x,lead.y,7,8,'#fffed0');
    }
    const dim=Math.max(w.veil*.62,w.morphFade*.87);
    if(dim>0){
      g.save();
      camera.resetTransform(g);
      g.globalAlpha=dim;
      rect(0,0,camera.sw,camera.sh,'#081818');
      g.restore();
    }
  }

  function makeFireflies(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 24 }, () => ({
      x: 480 + r() * 1440,
      y: 120 + r() * 680,
      ang: r() * TAU,
      rad: 22 + r() * 95,
      spd: 0.0009 + r() * 0.0014,
      ph: r() * TAU,
      sz: 2.2 + r() * 2.8,
    }));
  }

  return {
    ...meta,
    seed: 20261205,
    layout: {
      wide: {
        lantern: { x:1540, y:276, s:1 },
        scroll: { x:1200, y:581, w:584, s:1 },
        win: { x:904, y:257, r:233 },
        desk:478, cat:{x:700,y:528,s:1.04},
        gl: { cx: 1200, cy: 465, s: 4.2 },
        wordPos: { x: 1200, y: 309 },
      },
      tall: {
        lantern: { x:1368, y:273, s:.75 },
        scroll: { x:1200, y:712, w:566, s:.84 },
        win: { x:1094, y:321, r:215 },
        desk:552, cat:{x:1051,y:552,s:.74},
        gl: { cx: 1200, cy: 525, s: 4.7 },
        wordPos: { x: 1200, y: 961 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        roll: { x: 1200, y: 515, z: 1.05 },
        glow: { x: 1245, y: 470, z: 1.04 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        roll: { x: 1200, y: 560, z: 1.04 },
        glow: { x: 1200, y: 500, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        rolled: 0,
        lamp: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        fireflies: makeFireflies(501), call: -Infinity,
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        rolled: 0,
        lamp: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        fireflies: makeFireflies(501), call: -Infinity,
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const spd = ctx.flags.reduceMotion ? 0 : 1;
      for (const ff of W.fireflies) {
        ff.ang += ff.spd * dt * spd;
      }
    },
    morphSource({ layout: { lantern:l, scroll:s } }) {
      const x=s.x, y=s.y-14*s.s, z=s.s;
      const loop=[];
      for(let j=0;j<=32;j++){
        const angle=PI*.5+TAU*j/32;
        loop.push(50+13*cos(angle),26+13*sin(angle));
      }
      return { origin:[0,0], rows:[
        [[x-22*z,y+7*z,x-54*z,y-7*z,x-55*z,y-31*z,x-35*z,y-42*z,x-12*z,y-26*z,x,y],
          loop,'#ffbc66','#ffe6a8'],
        [[l.x,l.y+136*l.s,l.x,l.y+199*l.s,l.x-4*l.s,l.y+252*l.s,l.x-14*l.s,l.y+256*l.s],
          [50,39,51.5,51,52,62,51.5,73,50,82,49,84,46,85,43,84.7,39,83,36,80],'#ffc26e','#ffe6a8']
      ]};
    },
    draw(ctx, clock) {
      const { ctx:g, camera, state:W, layout }=ctx;
      g.save();
      camera.setCam(g);
      painting(ctx,clock);

      // sGlyph: Small-seal swaddled child schematic -> Kaishu "了"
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
            inkColor: '#fff2d0',
            ghostColor: 'rgba(244,183,86,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '明了', sub: '心里像点起小灯一样明白', badge: '读 liǎo' },
          { word: '好了', sub: '一件事认真顺利完成', badge: '完成' },
          { word: '来了', sub: '好朋友正朝你走过来', badge: '变化' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = 474, ch = 180;
          ctx.placeWordCard(g, wp, cw, ch);
          const {rect,line,wash}=pen(g);
          const half = cw / 2;
          const p=ctx.flags.reduceMotion?1:smooth(W.wordFade);
          g.translate(0,16*(1-p));
          rect(-half,-74,cw,164,'#100d1866');
          rect(-half,-80,cw,160,wash(-80,80,'#ddab65','#f5ddab','#fff0c9','#f3d6a3','#cf914c'));
          for (const d of [-1,1]) {
            const x = d*(half-8);
            line(-half,70*d,half,70*d,'#ba864f',2);
            rect(x-8,-90,16,180,shade(g,x-8,0,x+8,0,'#541f23','#c35529','#501e22'));
            for (const v of [-83,80]) rect(x-9,v,18,4,'#e4ac52');
          }
          rect(-191,-46,93,40,'#a83c2a');
          g.fillStyle = '#fff5e4';
          g.font = '20px "Segoe UI",KaiTi,sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -144, -25);
          g.font = '600 74px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillStyle = '#272020';
          g.fillText(item.word[0], -36, -17);
          g.fillStyle = '#ab3623';
          g.fillText(item.word[1], 39, -17);
          g.fillStyle = '#633720';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 42);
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
          ctx.sound.wind(1.2, 0.02, 540);
          await ctx.caption('初见', '故事读到最后一页，还有一点小小的弯钩没收尾。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sRoll',
        label: '收卷',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('roll', 800, tk));
          ctx.mode('interact');
          ctx.hint('合卷点灯');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('合卷点灯', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E4, 0.09, 1.0);
              finish();
            }
          };
          await ctx.caption('收卷', '轻轻把读完的书卷收好，点亮桌前的小灯。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.pluck(ctx.sound.NOTE.A4, 0.11, 1.3);
          await ctx.tween(2260 * ctx.flags.motionScale, t => {
            ctx.state.rolled = t;
            ctx.state.lamp = lerp(0.2, 1, smooth((t-.83)/.17));
          }, tk, ease.lin);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlow',
        label: '明了',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glow', 800, tk));
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.1);
          await ctx.caption('明了', '一件事稳稳做完，心里也跟着亮堂明了。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(1940 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = smooth((t-.28)/.65);
            ctx.state.veil = t * 0.65;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '先一笔横撇轻轻转弯，再一笔竖钩稳稳收尾，就是“了”。', tk);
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
            ctx.state.morphFade = 1 - t;
          }, tk);
          const rows = [
            '明了：心里像点起小灯，一下子看明白。',
            '好了：认真做完一件事，开心地说一声好了。',
            '来了：听见脚步和风声，好朋友正走过来。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 5) % RT.PENTA.length], 0.09, 1.2);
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
            ctx.state.morphFade = 0;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点竹窗，召来更多流萤围灯飞舞');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.call = c.clock;
            for (let k = 0; k < 4; k++) {
              c.state.fireflies.push({
                birth:c.clock, x: ev.world.x,
                y: ev.world.y,
                ang: c.rand() * TAU,
                rad: 36 + c.rand() * 88,
                spd: 0.0012 + c.rand() * 0.0014,
                ph: c.rand() * TAU,
                sz: 2.5 + c.rand() * 2.5,
              });
            }
            if (c.state.fireflies.length > 60) c.state.fireflies.splice(0, 4);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 3], 0.08, 1.1);
          };
          await ctx.caption('余韵', '做完一件事说一声好了，新的故事又来了。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
