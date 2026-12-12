// Top #29 Hanzi v2 Story: 会 (huì) — 揭笼聚气，围炉相会
// Bespoke cozy winter tea-house bamboo steamer lifting lid & rising steam clouds on hanzi-runtime@2.0.0. Design card: hanzi/docs/top029_hui.md.

import { local,shadow } from './atelier_c.mjs';
import { createSetting } from './setting.mjs';

export const meta = {
  id: 'hui',
  glyph: '会',
  pinyin: 'huì',
  title: '揭笼聚气，围炉相会',
  subtitle: '冬日清晨揭开竹蒸笼，香喷喷的热气云朵升起，朋友围坐相“会”。',
  tag: '汉字互动故事 · 常用第 29 字',
  meta: '六笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '繁体古字象蒸具相合表聚合，简体作人下云；揭笼聚气为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_hui.html',
  theme: {
    bg: '#1f2429',
    paper: '#f8f6f0',
    accent: '#eb7342',
    accentHi: '#ffc299',
    cinnabar: '#c4462c',
    ink: '#1e1c1a',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sLift', label: '揭笼' },
    { id: 'sGather', label: '相聚' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '捺', '横', '横', '撇折', '点'],
    introCaption: '会一共六笔：先写上面舒展的人字头，再写下面的云字。',
    doneCaption: '写好了！会，学会的会，开会的会。',
  },
  texts: [
    '揭笼聚气，围炉相会',
    '冬日清晨揭开竹蒸笼，香喷喷的热气云朵升起，朋友围坐相“会”。',
    '汉字互动故事 · 常用第 29 字',
    '六笔规范描红 · 宣纸米字格 · 建议开启声音',
    '繁体古字象蒸具相合表聚合，简体作人下云；揭笼聚气为教学联想，书写依规范楷书。',
    '初见', '揭笼', '相聚', '成字', '写字', '词意', '余韵',
    '揭开暖暖竹蒸笼',
    '冬日清晨的暖瓦茶肆里，竹蒸笼正冒着细细热气，茶杯排在木桌旁。',
    '轻轻一点，揭开编织的竹蒸笼盖，让香甜的白气云朵升起来。',
    '热腾腾的白云聚在一起，朋友循着暖香围坐相会，屋里顿时融融暖暖。',
    '上面像合拢的盖顶“人”，下面像升腾聚合的“云”，合起来就是相会与学会的“会”。',
    '会一共六笔：先写上面舒展的人字头，再写下面的云字。',
    '写好了！会，学会的会，开会的会。',
    '学会：把新本领装进脑袋瓜里。',
    '开会：大家聚在一起商量好主意。',
    '一会儿：转眼很快就能办好的短时光。',
    '聚起好奇心和好朋友，很多本领你很快就会学会！',
    '轻点竹蒸笼，冒出暖暖蒸气小云朵',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'studio');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  const { smooth }=RT;
  const { sin,cos,PI }=Math;
  const cone='M-228 0Q-139-83 0-96Q134-85 228 0Q0 62-228 0Z';

  const lid=typeof Path2D==='function'?new Path2D(cone):null;
  function diningRoom(b,ctx,clock) {
    const g=ctx.ctx;
    const {oval,path,box,line,wash,glow}=b;
    const {state:w,layout:{pot},portrait,flags}=ctx;
    const t=flags.reduceMotion?0:clock/1000;
    const lift=w.lidLift, heat=w.warmth;
    const v=(a,z,...colors)=>wash(0,a,0,z,...colors);
    const h=(a,z,...colors)=>wash(a,0,z,0,...colors);
    g.translate(pot.cx,pot.cy);
    g.lineJoin=g.lineCap='round';

    // Frost and snowy roofs on the other side of the studio's lattice.
    const edge=portrait?156:342;
    g.save();
    g.beginPath();g.rect(-edge,-1140,edge*2,1140+710-pot.cy+.53*(ctx.camera.cv.y-(portrait?540:528))-2);g.clip();
    box(-edge,-1140,2*edge,1248,v(-570,-45,'#334054','#7084a1','#f6be92'));
    glow(-150,-219,247,'#ffcd8d',.44);
    path('M-375-184Q-340-224-278-220L-147-312Q-111-309-3-210Q108-324 176-304L370-191V99H-370Z','#615f7d');
    path('M-298-222L-147-312Q-123-315-79-276L-128-290L-138-278L-161-288L-186-277L-191-282Z','#abb8ca');
    path('M-371-182Q-303-158-164-227Q-128-219-19-160Q180-254 370-156V99H-371Z','#38405c');
    path('M-349-156Q-265-143-181-216Q-101-154 0-141M38-153Q166-242 378-155',null,'#bacbd7',8);
    for(let i=0;i<45;i++){
      const x=sin(i*12.8)*332+14*sin(i+t);
      const y=-484+(i*169+t*(31+i%12))%487;
      oval(x,y,1+i%3,1+i%3,'#fff9e5a8');
    }
    for(const x of [-edge,-edge*.57,0,edge*.57,edge]){
      box(x-7,-1140,14,1248,'#462a2c');
      line([x+3,-1140,x+3,108],'#ae754b',2);
    }
    for (const y of [-427,-255,-86]) {
      box(-edge,y,2*edge,13,'#492a31');
      line([-edge,y+1,edge,y+1],'#a46748',3);
    }
    g.restore();

    // Steam reserves a narrow column above each cake. The three columns
    // slowly mingle below the lid instead of popping into view as discs.
    function mist(x,y,width,height,alpha) {
      g.save();
      g.translate(x,y);
      g.scale(width,height);
      glow(0,0,1,'#fffaf0',alpha);
      g.restore();
    }
    function ribbon(x,y,length,width,phase,alpha) {
      g.save();
      g.translate(x,y);
      g.scale(width,length);
      g.globalAlpha*=alpha;
      g.beginPath();
      const point=(k,side)=>{
        const u=k/21;
        const xx=(sin(7.4*u+phase-2.8*t)*.53+sin(u*3-phase+1.3*t)*.35)*(.32+u);
        const span=(.15+.6*u)*sin(PI*u);
        g.lineTo(xx+side*span,-u);
      };
      for(let k=0;k<=21;k++)point(k,1);
      for(let k=21;k>=0;k--)point(k,-1);
      g.fillStyle=v(0,-1,'#fff6e100','#fff9ec','#fffdfa00');
      g.fill();
      g.restore();
    }

    function tea(x,y,s) {
      local(g,x,y,()=>{
        shadow(g,6,3,118,23);
        oval(0,-4,92,17,v(-16,12,'#96d1c4','#4c898d','#204553'),0,'#253440',3);
        oval(0,-8,86,11,'#397075',0,'#e5deb4',2);
        box(-28,-24,56,22,h(-28,28,'#163e53','#8abaa8','#406370'),6);
        path('M-64-83Q-60-14 0-11Q55-11 64-83Z',h(-64,64,'#407477','#d0eed1','#94c7b6','#367075','#225569'),'#203441',3);
        path('M-58-69Q0-44 58-69M-47-43Q0-19 46-43',null,'#f4cd88',2);
        for(let j=-2;j<=2;j++) local(g,21*j,-45-1.6*j*j,()=>{
          path('M0 8Q-18-7 0-10Q18-7 0 8M0 4V-9',null,'#2d6865',2);
        });
        oval(0,-83,65,17,'#f8edc9',0,'#644342',2);
        oval(0,-83,59,12,v(-97,-73,'#448388','#f3d8a7'));
        oval(0,-81,56,10,v(-91,-72,'#853f24','#c86c29','#f4ad49'));
        oval(-25+2*sin(t*3),-81,16,2.5,'#ffdda0');
        line([-44,-63,-40,-54],'#fffbea',3);
        ribbon(-17,-83,110,12,x,.38);
        ribbon(12,-83,123,14,x+2,.29);
      },0,s);
    }
    // The cups draw together a little as the warmth spreads.
    glow(0,-85,422,'#ff9d42',.17+.32*heat);
    shadow(g,0,102,346,59);
    const side=portrait?198:351;
    if(!portrait)for(const d of [-1,1])tea(d*(side-19*heat),115,.98);

    // Terracotta foot, dark firebox, two tongues of flame.
    path('M-175-11H175L158 82Q145 115 0 114Q-151 115-158 82Z',
      h(-170,170,'#5e2728','#d77740','#b3492b','#9b3627','#51242b'),'#381a21',5);
    path('M-157 79Q0 119 157 79M-160 70Q0 110 160 70',null,'#6d2b20',5);
    oval(0,67,60,30,'#42191d',0,'#ffac56',5);
    glow(0,69,89,'#ff7b1e',.64+.12*cos(t*7));
    for(const d of [-1,1])local(g,d*13,90,()=>{
      g.scale(d,.86+.12*sin(t*7+d));
      path('M0 0Q-37-4-23-39Q-16-26-10-35Q-14-45 3-64Q-1-46 15-31Q29-5 0 0',v(-59,0,'#ff9129','#ffbf45','#ffffa0'));
      path('M-11-4Q-21-14-6-27Q-5-21 4-18Q10-24 11-27Q19-3-11-4','#fff4ac');
    });
    const cane=h(-212,212,'#71391e','#d79142','#fbc06d','#e2994b','#b2672c','#70311c');
    // Side wall follows elliptical hoops. Bamboo splits alternate over/under.
    path('M-216-97V0C-210 55 208 55 216 0V-97Z',cane,'#58291c',4);
    for(let i=0;i<36;i++) {
      const a=PI*i/36, x=-213*cos(a), y=37*sin(a);
      line([x,-85+y,x,1+y],'#843d205c',2);
      line([x+3,-85+y,x+3,y],'#ffe08b7a',1.6);
    }
    for(const y of [-74,-28,-7])local(g,0,y,()=>{
      path('M-217 0C-210 51 211 51 217 0',null,'#803e1f',11);
      path('M-217-2C-210 49 211 49 217-2',null,'#f2bb61',5);
    });
    for(const x of [-161,-82,82,161]) {
      const y=31-x*x*.00054;
      for(let j=0;j<4;j++)line([x-9,y-56+6*j,x+9,y-46+6*j],'#6d3822',4);
    }

    // Recessed tray with a scalloped liner. The glazed buns are occluded by
    // the closed lid, then spring back from the weight of the steam.
    oval(0,-97,218,47,'#61301f',0,'#ffce73',8);
    oval(0,-92,200,32,'#c18949');
    if(lift>0) {
      g.save();
      g.globalAlpha*=smooth(lift*11);
      g.beginPath();
      g.moveTo(-228,-85-203*lift);
      g.quadraticCurveTo(0,-28-203*lift,228,-85-203*lift);
      g.lineTo(228,0);g.lineTo(-228,0);g.clip();
      for(let j=-1;j<=1;j++){
        const y=j===0?-92:-108;
        const rise=flags.reduceMotion?0:sin(PI*lift)*sin(lift*11+j)*5;
        local(g,j*124,y+rise,()=>{
          oval(0,2,75,17,'#5226228f');
          oval(0,-6,73,17,'#a9c572',0,'#5c7737',2);
          const pastry=g.createRadialGradient(-17,-52,4,0,-26,67);
          pastry.addColorStop(0,'#ffffef');
          pastry.addColorStop(.57,j===0?'#fff1d4':'#ffe0cb');
          pastry.addColorStop(1,'#c98756');
          path('M-65-15Q-71-48-43-61Q-39-72-23-71Q-12-85 4-75Q24-80 33-65Q65-52 64-23Q67 8 0 8Q-58 9-65-15Z',pastry,'#a5664a',2);
          path('M-13-65Q-41-63-51-35Q-25-58-13-57ZM0-67Q-23-53-16-33Q-11-55 4-59ZM9-66Q39-46 40-29Q43-49 19-63ZM1-59Q10-49 15-35Q19-57 1-59Z','#dc9b658f');
          oval(0,-67,12,6,'#c48a5d');
          for(let k=0;k<5;k++)oval(9*cos(TAU*k/5),-67+4*sin(TAU*k/5),6,3,'#d64b37',k*TAU/5);
          oval(0,-67,4,3,'#ffb743');
        },0,j===0?1:.91);
      }
      g.restore();
    }
    path('M-218-97C-216-35 216-35 218-97',null,'#723b20',12);
    path('M-218-100C-216-38 216-38 218-100',null,'#ffce74',6);

    // A sloping weave changes direction at each crossing.
    local(g,0,-99-203*lift,()=>{
      path('M-36-85C-46-154 46-154 36-85',null,'#6e321e',17);
      path('M-36-85C-46-154 46-154 36-85',null,'#fab35d',8);
      path(cone,h(-228,228,'#95552a','#fdd788','#f9bf68','#b56d32','#64301d'),'#562918',5);
      g.save();
      g.clip(lid);
      for(let j=-11;j<=11;j++){
        const x=j*24;
        line([x-104,-100,x+56,51],'#67321f76',5);
        line([x+104,-100,x-56,51],'#ac5b2866',6);
        line([x+109,-100,x-51,51],'#ffe49594',2);
        for(let k=-4;k<=1;k++) {
          const y=k*23;
          line([x-10,y-9,x+10,y+10],'#ffdc7a9c',6);
        }
      }
      g.restore();
      for(const d of [-1,1]) {
        g.save();g.scale(d,1);
        path('M0-94Q59-64 112 20M0-94L0 30',null,'#85402174',7);
        path('M0-94Q59-64 112 20',null,'#f9c572',3);
        g.restore();
      }
      path('M-227-4Q0 51 227-4L227 14Q0 71-227 14Z',cane,'#69361e',4);
      path('M-227-3Q0 52 227-3',null,'#ffe5a2',4);
      for(const x of [-203,-135,-68,0,68,135,203]){
        const y=26-.00054*x*x;
        for(let d=0;d<3;d++)line([x+d*4-6,y-2,x+d*4-4,y+19],'#6b3924',2.6);
      }
      oval(0,-94,44,9,'#bf7135',0,'#69321e',4);
      oval(0,-97,42,6,'#f2b454');
    },.027*sin(PI*lift*2));
    for(const [j,p] of w.steam.entries()){
      const u=flags.reduceMotion?(j+.5)/w.steam.length:(t*.43*p.sp+p.ph)%1;
      const x=lerp(j%2?-203:203,p.ox*1.2,lift)*(1-.57*u)+18*sin(5*u+p.ph+t);
      const y=-100-57*lift-u*(180+lift*24);
      mist(x,y,p.rad*(.51+.91*u),p.rad*1.15,sin(PI*u)*(.16+.34*lift));
    }
    for(const d of [-1,0,1])ribbon(95*d,-147,187,31,d*3,lift*.65);
    if(portrait)for(const d of [-1,1])tea(d*(side-12*heat),146,.82);
    for(const pf of w.puffs){
      mist(pf.x-pot.cx,pf.y-pot.cy,pf.r*1.47,pf.r*1.21,.68*pf.life);
    }
  }

  function makeAmbientSteam(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 14 }, (_, i) => ({
      ox: (r() - 0.5) * 160,
      ph: i * 0.48 + r(),
      rad: 24 + r() * 28,
      sp: 0.7 + r() * 0.5,
    }));
  }

  return {
    ...meta,
    seed: 20261229,
    layout: {
      wide: { pot: { cx: 1200, cy: 610 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { pot: { cx: 1200, cy: 660 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        lift: { x: 1200, y: 485, z: 1.07 },
        gather: { x: 1200, y: 465, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        lift: { x: 1200, y: 535, z: 1.06 },
        gather: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        lidLift: 0,
        warmth: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steam: makeAmbientSteam(2901),
        puffs: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        lidLift: 0,
        warmth: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steam: makeAmbientSteam(2901),
        puffs: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.puffs.length - 1; i >= 0; i--) {
        const pf = W.puffs[i];
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.r += dt * 0.015;
        pf.life -= dt / 1900;
        if (pf.life <= 0) W.puffs.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffc299';
      g.lineWidth = 3.6;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      // Conical lid roof 人
      g.moveTo(50, 14); g.quadraticCurveTo(36, 36, 16, 48);
      g.moveTo(50, 14); g.quadraticCurveTo(64, 36, 84, 48);
      // Rising gathered steam cloud 云
      g.moveTo(32, 48); g.lineTo(68, 48);
      g.moveTo(22, 60); g.lineTo(78, 60);
      g.moveTo(46, 60); g.lineTo(30, 80); g.lineTo(68, 76);
      g.moveTo(62, 68); g.lineTo(74, 82);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;


      // 1. Cozy slate-tile morning tea house interior
      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, '#181d22');
      bg.addColorStop(0.6, mixCol('#242a31', '#3b2c26', W.warmth));
      bg.addColorStop(1, '#261e1a');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);
      const brush=surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        diningRoom(brush,ctx,clock);
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Conical lid "人" over gathered steam "云" -> Kaishu "会"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          const opacity = ctx.flags.reduceMotion ? 1 : clamp(1 - W.kaiAlpha * 5);
          if (opacity > 0) this.drawSketch(g, W, opacity);
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#f8f6f0',
            ghostColor: 'rgba(235,115,66,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '学会', sub: '把新本领装进脑袋瓜里', badge: '本领' },
          { word: '开会', sub: '大家聚在一起商量好主意', badge: '相聚' },
          { word: '一会儿', sub: '转眼很快就能办好的短时光', badge: '片刻' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(30,34,39,0.92)';
          g.strokeStyle = 'rgba(217,173,98,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#eb7342';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f8f6f0';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#f8f6f0';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#d9ad62';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(26,30,35,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.07);
          await ctx.caption('初见', '冬日清晨的暖瓦茶肆里，竹蒸笼正冒着细细热气，茶杯排在木桌旁。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sLift',
        label: '揭笼',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('lift', 800, tk));
          ctx.mode('interact');
          ctx.hint('揭开暖暖竹蒸笼');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('揭开暖暖竹蒸笼', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.G4, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('揭笼', '轻轻一点，揭开编织的竹蒸笼盖，让香甜的白气云朵升起来。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.tween(1580 * ctx.flags.motionScale, t => {
            ctx.state.lidLift = t;
            ctx.state.warmth = lerp(0.2, 1, t);
          }, tk);
        },
      },
      {
        id: 'sGather',
        label: '相聚',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('gather', 800, tk));
          await ctx.caption('相聚', '热腾腾的白云聚在一起，朋友循着暖香围坐相会，屋里顿时融融暖暖。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(720 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t;
            ctx.state.veil = t * 0.68;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '上面像合拢的盖顶“人”，下面像升腾聚合的“云”，合起来就是相会与学会的“会”。', tk);
          await RT.formGlyph(ctx, tk);
          if (ctx.flags.GLYPH_ONLY) return;
          await ctx.tween(320 * ctx.flags.motionScale, t => { ctx.state.kaiAlpha = 1 - t; }, tk);
        },
      },
      { id: 'sWrite', label: '写字' },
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
            '学会：把新本领装进脑袋瓜里。',
            '开会：大家聚在一起商量好主意。',
            '一会儿：转眼很快就能办好的短时光。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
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
          await ctx.tween(800 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
            ctx.state.morphFade = 1 - t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点竹蒸笼，冒出暖暖蒸气小云朵');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 6; k++) {
              c.state.puffs.push({
                x: ev.world.x + (c.rand() - 0.5) * 44,
                y: ev.world.y + (c.rand() - 0.5) * 24,
                vx: (c.rand() - 0.5) * 0.04,
                vy: -0.05 - c.rand() * 0.06,
                r: 16 + c.rand() * 14,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.07);
          };
          await ctx.caption('余韵', '聚起好奇心和好朋友，很多本领你很快就会学会！', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
