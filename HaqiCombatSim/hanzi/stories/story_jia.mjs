// Top #56 Hanzi v2 Story: 家 (jiā) — 檐灯映雪，温暖回家
// Bespoke plum-dusk snowy courtyard with sweeping tiled eaves, red lanterns & cheerful pink piglet on hanzi-runtime@2.0.0. Design card: hanzi/docs/top056_jia.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'jia',
  glyph: '家',
  pinyin: 'jiā',
  title: '檐灯映雪，温暖回家',
  subtitle: '暮雪小院点亮檐下红灯笼，宽宽屋顶护着欢快小猪，就是温暖的家！',
  tag: '汉字互动故事 · 常用第 56 字',
  meta: '十笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '会意字，甲骨文上为宝盖屋顶“宀”、下为“豕”，古人屋下蓄豕代表定居富足的家园；雪暮归院点亮红灯笼为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_jia.html',
  theme: {
    bg: '#241928',
    paper: '#fcf4ec',
    accent: '#f6b667',
    accentHi: '#ffebc2',
    cinnabar: '#d94e43',
    ink: '#221820',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sLight', label: '点灯' },
    { id: 'sWarmth', label: '团圆' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['点', '点', '横撇', '横', '撇', '弯钩', '撇', '撇', '撇', '捺'],
    introCaption: '家一共十笔：先写上面的宝盖头三笔，再写下面的豕字，弯钩稳中带弧，左三撇右一短撇一长捺。',
    doneCaption: '写好了！家，回家的家，家人的家。',
  },
  texts: [
    '檐灯映雪，温暖回家',
    '暮雪小院点亮檐下红灯笼，宽宽屋顶护着欢快小猪，就是温暖的家！',
    '汉字互动故事 · 常用第 56 字',
    '十笔规范描红 · 宣纸米字格 · 建议开启声音',
    '会意字，甲骨文上为宝盖屋顶“宀”、下为“豕”，古人屋下蓄豕代表定居富足的家园；雪暮归院点亮红灯笼为教学意境，书写依规范楷书。',
    '初见', '点灯', '团圆', '成字', '写字', '词意', '余韵',
    '点亮屋檐红灯笼',
    '暮雪轻落在大屋飞檐上，院中一只圆润可爱的小粉猪正好奇地望着屋檐。',
    '轻轻一点，点亮飞檐下的两盏红灯笼，让整座小院暖洋洋亮起来。',
    '红灯映亮屋院，袅袅炊烟升上暮空，小猪欢快转圈，这就是安稳温暖的家！',
    '甲骨文上面是遮风挡雨的屋顶，下面是屋下蓄养的“豕”，代表定居安乐的“家”。',
    '家一共十笔：先写上面的宝盖头三笔，再写下面的豕字，弯钩稳中带弧，左三撇右一短撇一长捺。',
    '写好了！家，回家的家，家人的家。',
    '回家：推开暖暖的门，回到最安心的地方。',
    '大家：你我他围坐一起，热热闹闹真欢喜。',
    '家人：彼此牵挂照顾、永远相亲相爱的人。',
    '无论外面的风雪多大，亮着暖灯的家永远张开屋檐拥抱你。',
    '轻点暮雪小院，升起暖洋洋的炊烟星光',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'snow');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261256,
    layout: {
      wide: { stage: { cx: 1200, cy: 590 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 640 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        light: { x: 1200, y: 485, z: 1.24 },
        warmth: { x: 1200, y: 485, z: 1.17 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        light: { x: 1200, y: 532, z: 1.09 },
        warmth: { x: 1200, y: 530, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        lit: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        puffs: [], runAt: -Infinity,
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        lit: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        puffs: [], runAt: -Infinity,
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.puffs.length - 1; i >= 0; i--) {
        const pf = W.puffs[i];
        pf.y += pf.vy * dt;
        pf.r += dt * 0.012;
        pf.life -= dt / 2200;
        if (pf.life <= 0) W.puffs.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffebc2';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(50, 12); g.lineTo(50, 22);
      g.moveTo(18, 38); g.lineTo(22, 24); g.lineTo(78, 24); g.lineTo(82, 38);
      g.moveTo(32, 42); g.lineTo(68, 42);
      g.moveTo(50, 42); g.quadraticCurveTo(64, 62, 48, 86);
      g.moveTo(48, 52); g.lineTo(26, 66);
      g.moveTo(52, 64); g.lineTo(24, 82);
      g.moveTo(56, 56); g.lineTo(80, 78);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const lt = ease.out(W.lit);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#1c1220');
      sky.addColorStop(0.6, mixCol('#2f1f36', '#4a2c44', lt));
      sky.addColorStop(1, '#261c24');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      const { oval, box, glow, line, path, wash } = surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        g.translate(st.cx, st.cy);
        g.lineCap = g.lineJoin = 'round';
        const reduced = ctx.flags.reduceMotion;
        const t = reduced ? 0 : clock / 1000;
        const { sin, cos } = Math;
        const snow = '#fff5ef', blue = '#a7adc9', wood = '#442135';
        const rand = mulberry32(56);

        // Snowdrifts wrap around the porch and recede behind the fence.
        const ground = wash(0, -20, 0, 670, '#898bb0', '#ece6ef', '#aea5bf', '#575474', '#282036');
        path('M-1600 -60 Q-730 -108 -410 -27 Q-170 -52 0 -8 Q380 -50 600 -23 Q980 -99 1600 -55 V1200 H-1600Z',ground);
        for (const side of [-1,1]) {
          g.save();
          g.scale(side,1);
          for (const y of [-60,-26]) {
            box(198,y,1040,12,wood);
            box(196,y-6,1042,8,snow,4);
          }
          for (let x=275;x<1200;x+=89) {
            box(x,-83,18,89,'#62394a',4);
            oval(x+9,-81,15,8,snow);
            oval(x+11,4,47,14,'#c3c7da');
            oval(x+5,-1,40,11,'#ebeaf5');
          }
          g.restore();
        }
        for(let i=0;i<100;i++) {
          const y=rand()**2*540;
          oval(rand()*1900-950,y,rand()*33+2,1+rand()*2,i%2?'#fff6ee68':'#58588336');
        }
        for(let i=1;i<15;i++){
          const x=19*i+35*sin(i*.52)+(i%2?14:-14), y=56+i*(10+i*1.45);
          for(const d of [-1,1]){
            oval(x+4*d,y,3+i*.13,6+i*.18,'#fff7e3b3',d*.18);
            oval(x+4*d,y-2,3+i*.13,5+i*.18,'#73678756',d*.18);
          }
        }
        oval(0,28,292,44,'#4541666e');
        // Lattice and warm paper, with a sheltered doorway in the middle.
        box(-221,-193,442,215,wash(0,-175,0,27,'#28192b','#663045','#382038'));
        for(const s of [-1,1]){
          g.save(); g.scale(s,1);
          const pane=mixCol('#735261','#ffbd68',lt);
          box(85,-143,119,119,wash(0,-145,0,-26,wood,pane,pane,'#a55440'));
          for(let x=85;x<=204;x+=19) box(x,-143,4,119,wood);
          for(let y=-136;y<-20;y+=29) box(85,y,119,5,wood);
          box(6,-149,68,163,'#814035',4,wood,5);
          box(15,-138,50,138,'#512039',4,'#af6551',2);
          oval(22,-62,7,7,'#f4ab5a');
          box(210,-183,26,212,wash(210,0,236,0,'#642436','#bd5540','#732235',wood));
          box(202,-10,42,47,'#48405c',7);
          box(198,4,50,8,blue,3);
          for(let i=0;i<3;i++)box(170+i*10,-189+13*i,101-i*20,13,i===1?'#d18d51':'#893c38',4,wood,2);
          g.restore();
        }
        box(-239,17,478,22,'#5c4454',6);
        box(-245,14,490,11,'#b8adb8',5);
        oval(-210,37,107,17,'#e8e3ee');
        oval(222,39,104,15,'#e8e3ee');
        glow(0,-59,345,'#ff9646',.08+.35*lt);
        g.save();g.scale(1,.29);
        glow(0,187,311,'#ffc880',.6*lt);
        g.restore();

        // Chimney and wisps carried sideways by the wind.
        box(128,-348,39,95,'#774252');
        box(122,-356,51,14,wood,4);
        oval(148,-356,30,6,snow);
        if(lt>0)for(let i=0;i<27;i++){
          const u=(i/27+t*.26)%1;
          glow(147-u*72+23*sin(u*9-t*2)*u,-358-u*202,14+u*48,'#ffe1ce',.28*(1-u)*lt);
        }

        // Upturned snow caps, ridges and round tile ends.
        path('M-328 -238 Q-238 -205 -148 -293 Q0 -267 148 -293 Q238 -205 328 -238 Q292 -163 0 -168 Q-292 -163 -328 -238Z',
          wash(0,-278,0,-170,'#41415f','#776e8b','#2a233e'),wood,5);
        const rim=x=>-181-51*(x/320)**4;
        for(let i=-17;i<=17;i++){
          const x=i*18,y=rim(x),a=i*8;
          line([a,-284,(x+a)/2,-222,x,y],'#27243e',9);
          line([a,-285,(x+a)/2,-228,x,y-7],blue,5);
          oval(x,y,9,8,'#28243e',0,'#9989a1',1.5);
          oval(x,y,3,3,'#b28b71');
        }
        path('M-328 -244 Q-241 -221 -153 -297 Q-121 -292 -76 -296 Q-48 -300 -23 -294 Q50 -303 150 -298 Q239 -223 328 -244 Q315 -215 285 -217 Q170 -207 107 -252 Q2 -244 -131 -253 Q-221 -214 -277 -218 Q-311 -211 -328 -244Z',
          wash(0,-296,0,-210,'#fffaf0','#e6e3f3','#9d9ec0'));
        path('M-181 -315 Q0 -280 181 -315 Q174 -290 154 -288 Q0 -267 -154 -288 Q-174 -290 -181 -315Z',wood);
        path('M-181 -317 Q-163 -328 -133 -313 Q-69 -307 -39 -311 Q17 -301 87 -312 Q126 -306 161 -322 Q181 -325 181 -312 Q0 -280 -181 -312Z',snow);
        for(const s of [-1,1]){
          g.save();g.scale(s,1);
          path('M-2 -194 Q240 -195 335 -252 Q304 -185 0 -179Z','#f2f1fc');
          for(let j=0;j<6;j++)oval(50*j,-189-42*(j/6)**4,19+j,5,snow);
          g.restore();
        }

        // The silk glows from within. The tassel lags behind the shade.
        for(const s of [-1,1]){
          const light=RT.smooth((W.lit-(s>0?.20:0))/.68);
          const swing=.051*sin(1.8*t+s)+.028*sin(t*.76);
          g.save();g.translate(s*165,-168);g.rotate(swing);
          line([0,0,0,34],'#df9453',3);
          g.translate(0,58);
          glow(0,4,152,'#ff7833',.15+light*.74);
          oval(0,0,39,37,wash(-39,0,39,0,'#861b31','#f94733','#e12a26','#821124'));
          glow(0,-2,39,'#ffea78',light);
          for(let j=-2;j<=2;j++){
            g.beginPath();g.moveTo(j*8,-33);g.quadraticCurveTo(j*22,-4,j*8,33);
            g.strokeStyle='#ffaf54c9';g.lineWidth=1.5;g.stroke();
          }
          for(const a of [-1,1])box(-19,a*34-4,38,8,'#632332',3,'#fbb754',2);
          g.translate(0,39);g.rotate(.09*sin(t*1.8+s-.6));
          oval(0,5,5,6,'#ffc967');
          for(let j=-3;j<=3;j++)line([0,11,j*2,31+cos(j)*3],j%2?'#e82d23':'#fa7e34',2.5);
          g.restore();
        }

        // A single circuit around the doorstep. Turn into depth before
        // changing direction so the head passes behind the shoulders.
        const elapsed=(clock-W.runAt)/1000;
        const p=reduced?0:clamp(elapsed/2.55);
        const a=TAU*RT.smooth(p), side=cos(a), far=sin(a);
        const turn=RT.smooth(far/.65);
        const stride=sin(7*a), moving=sin(Math.PI*p);
        const px=sin(a)*88, py=48+20*(cos(a)-1);
        g.save();g.translate(px,py);g.scale(1.16+side*.12,1.16+side*.12);
        oval(0,2,73,12,'#45223655');
        oval(1,0,50,6,'#47223769');
        g.translate(0,-44-Math.abs(stride)*12*moving);
        const pink=wash(0,-44,0,33,'#ffe7c6','#ffb3a4','#e76976');
        function head(){
          g.save();g.translate((32+turn*25)*side,-19-far*7+sin(2*t)*1.6);
          g.rotate(-side*(.14+.07*sin(t*1.8)));
          for(const e of [-1,1]){
            g.save();g.translate(21*e,-22);g.scale(e,1);g.rotate(.12*sin(4*t+e)+.14*stride);
            path('M-10 0 Q-3 -25 18 -19 Q23 -12 13 13Z','#ffb9ae','#b64d65',2);
            path('M-2 -2 Q4 -14 14 -15 L10 5Z','#dc5e72');g.restore();
          }
          oval(0,0,41,35,pink,0,'#ad455c',1.7);
          if(turn<1){
            g.globalAlpha*=1-turn;
            g.translate(side*11*turn,0);
            const blink=reduced?1:clamp((Math.abs((t+1)%3.9-2)-.03)*13);
            for(const e of [-1,1]){
              const x=e*18+side*8;
              oval(x+e*6,7,7,4,'#f16c78');
              oval(x,-6,5,1+6*blink,'#401f32');
              if(blink>.6)oval(x+1,-9,2,2,snow);
            }
            g.translate(side*12,6);
            oval(0,1,17,12,'#ef7584',0,'#ab405a',1.6);
            oval(0,-2,15,8,'#ff9390');
            for(const e of [-1,1])oval(6*e,0,2.8,4,'#983451');
            path('M-6 16 Q0 22 6 16',null,wood,2);
            if(side>.8&&moving<.01)for(let i=0;i<3;i++){
              const u=(t*.52+i*.12)%1;
              oval(19+u*27,-6-u*34,3+10*u,3+8*u,'rgba(255,247,223,'+(.34*(1-u))+')');
            }
          }
          g.restore();
        }
        function tail(){
          g.save();g.translate(-48*side,-10);g.rotate(Math.acos(clamp(side,-1,1))*.77);

          g.rotate(.21*sin(t*4));
          path('M0 2 C-26 1 -18 -23 -9 -13 C-5 -4 -28 -4 -24 -20',null,'#ef8391',5);
          g.restore();
        }
        tail();
        for(const e of [-1,1])for(const d of [-1,1]){
          g.save();g.translate(22*e+d*10+stride*d*e*9*moving,d*3-10*Math.max(0,e*d*stride)*moving);
          box(-7,15,15,28,d<0?'#cf6473':'#fdada5',7);
          box(-7,36,15,8,'#763c4b',4);g.restore();
        }
        function body(){
          oval(0,0,40+12*Math.abs(side),34,pink,0,'#ba536a',1.8);
          oval(-side*24,-17,8,4,'#fff4db91');
        }
        body();
        head();
        if(turn>0){
          g.save();
          g.globalAlpha*=turn;
          body();
          tail();
          g.restore();
        }
        g.restore();

        // Flakes in front of the house fall faster than the distant snow.
        for(let i=0;i<78;i++){
          const r=rand()*3+1;
          const x=rand()*1610-805+23*sin(t*.9+i);
          const y=(rand()*1560+t*(35+15*r))%1560-860;
          oval(x,y,r,r,'#fffcf0ad');
        }
        g.translate(-st.cx,-st.cy);
        for (const pf of W.puffs) {
          g.fillStyle = `rgba(255,235,194,${(clamp(pf.life) * 0.65).toFixed(3)})`;
          g.beginPath(); g.arc(pf.x, pf.y, pf.r, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle-bone roof 宀 + pig 豕 -> Kaishu "家"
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
            inkColor: '#fcf4ec',
            ghostColor: 'rgba(246,182,103,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '回家', sub: '推开暖暖的门回到最安心的地方', badge: '归宿' },
          { word: '大家', sub: '你我他围坐一起热热闹闹真欢喜', badge: '集体' },
          { word: '家人', sub: '彼此牵挂照顾永远相亲相爱的人', badge: '亲情' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(36,25,40,0.92)';
          g.strokeStyle = 'rgba(246,182,103,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#d94e43';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fcf4ec';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f6b667';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(22,14,26,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '暮雪轻落在大屋飞檐上，院中一只圆润可爱的小粉猪正好奇地望着屋檐。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sLight',
        label: '点灯',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('light', 800, tk));
          ctx.mode('interact');
          ctx.hint('点亮屋檐红灯笼');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('点亮屋檐红灯笼', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('点灯', '轻轻一点，点亮飞檐下的两盏红灯笼，让整座小院暖洋洋亮起来。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.lit = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.1);
        },
      },
      {
        id: 'sWarmth',
        label: '团圆',
        async enter(ctx, tk) {
          ctx.state.runAt = ctx.clock;
          ctx.bg(ctx.camTo('warmth', 800, tk));
          await ctx.caption('团圆', '红灯映亮屋院，袅袅炊烟升上暮空，小猪欢快转圈，这就是安稳温暖的家！', tk);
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
          await ctx.caption('成字', '甲骨文上面是遮风挡雨的屋顶，下面是屋下蓄养的“豕”，代表定居安乐的“家”。', tk);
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
            '回家：推开暖暖的门，回到最安心的地方。',
            '大家：你我他围坐一起，热热闹闹真欢喜。',
            '家人：彼此牵挂照顾、永远相亲相爱的人。',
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
            ctx.state.morphFade = 1 - t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
          ctx.mode('play');
          ctx.hint('轻点暮雪小院，升起暖洋洋的炊烟星光');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.puffs.push({ x: ev.world.x, y: ev.world.y, vy: -0.05, r: 8, life: 1 });
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '无论外面的风雪多大，亮着暖灯的家永远张开屋檐拥抱你。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
