// Top #8 Hanzi v2 Story: 有 (yǒu) — 掌心捧月，怀里珍藏
// Bespoke mid-autumn plum-indigo harvest courtyard on hanzi-runtime@2.0.0. Design card: hanzi/docs/top008_you_have.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'you_have',
  glyph: '有',
  pinyin: 'yǒu',
  title: '掌心捧月，怀里珍藏',
  subtitle: '伸出双手捧起丰收与月光，把珍贵的东西收进心里，也分享给朋友。',
  tag: '汉字互动故事 · 常用第 8 字',
  meta: '六笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '古字从手持肉，楷书下部写作月；捧月藏果为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_you_have.html',
  theme: {
    bg: '#181124',
    paper: '#fff6df',
    accent: '#f5c767',
    accentHi: '#ffefc4',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sHold', label: '捧月' },
    { id: 'sShare', label: '丰盈' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['横', '撇', '竖', '横折钩', '横', '横'],
    introCaption: '有一共六笔：先写伸出的横和撇，再写怀里的月字。',
    doneCaption: '写好了！有，拥有的有，有趣的有。',
  },
  texts: [
    '掌心捧月，怀里珍藏',
    '伸出双手捧起丰收与月光，把珍贵的东西收进心里，也分享给朋友。',
    '汉字互动故事 · 常用第 8 字',
    '六笔规范描红 · 缣帛底板 · 建议开启声音',
    '古字从手持肉，楷书下部写作月；捧月藏果为教学联想，书写依规范楷书。',
    '初见', '捧月', '丰盈', '成字', '写字', '词意', '余韵',
    '伸手捧起月光',
    '中秋的桂花院里，一轮银月正缓缓落到庭前。',
    '轻轻伸出手，把这片温柔的月光和秋果稳稳捧住。',
    '手里捧着光，心里装着甜，满院桂花香都是你的宝藏。',
    '上面是一只张开的手，下面稳稳托住圆月，合起来就是“有”。',
    '有一共六笔：先写伸出的横和撇，再写怀里的月字。',
    '写好了！有，拥有的有，有趣的有。',
    '有趣：心里装满新鲜好玩的点子。',
    '朋友：手拉手一起分享快乐的伙伴。',
    '拥有：怀里稳稳捧着最珍贵的礼物。',
    '把拥有的温柔分给身边人，快乐就会越变越多。',
    '轻点桂花夜空，洒下金色桂花雨',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'garden');
  const { TAU, lerp, clamp, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function courtyard(ctx,clock,b) {
    const {ctx:g,state:w,layout:{hands,moon},portrait,flags}=ctx;
    const {oval,glow,line,path,wash}=b;
    const {sin,cos,PI}=Math;
    const t=flags.reduceMotion?0:clock*.001;
    function at(x,y,a,s,draw){
      g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);draw();g.restore();
    }
    function flower(x,y,r,a){
      for(let i=0;i<4;i++){
        const f=i*PI/2+a;
        oval(x+.54*r*cos(f),y+.54*r*sin(f),.63*r,.42*r,i%2?'#ffd575':'#ffedac',f);
      }
      oval(x,y,.29*r,.29*r,'#c76a27');
    }
    g.lineJoin=g.lineCap='round';
    g.translate(hands.x,hands.y);
    for(const d of [-1,1]){
      g.save();g.scale(d,1);
      // Flower clusters hang from the same twigs as the paired leaves.
      g.translate(portrait?153:199,d===1?-420:-374);
      g.rotate(d===1?-.16:.09);
      if(portrait)g.scale(.78,.91);
      path('M910 198Q655 32 487 46L327-34Q234-25 157-53L14-9L152-73L259-63L384-71L508-5Q680-55 935 30Z','#261931');
      path('M671 1L502 10L381-56L264-55M337-38L241-125L129-152M317-42Q203 42 97 68M475 11L415 146L341 204',null,'#56334a',13);
      path('M494 8L380-51L261-51M315-40Q201 44 97 68M465 18L413 141L335 203',null,'#b57045',3);
      for(const [x,y,a] of [[28,-12,2.7],[109,-53,2.4],[180,-55,-.2],[264,-45,1.1],[140,-150,3.3],[218,-126,2],[331,-66,-1],[119,61,2.6],[197,39,1.6],[349,194,2.2],[411,123,1.2],[461,19,2.5],[520,17,-1],[571,32,1.9]]){
        at(x,y,a+.07*sin(t*1.4+x),.91+.21*sin(x),()=>{
          for(const k of [-1,1])at(0,0,k*.55,1,()=>{
            path('M0 0Q28-43 93-8Q37 32 0 0','#143745','#352037',2);
            path('M0 0Q30-40 93-8Q31-11 0 0','#37706a');
            path('M0 0Q42-11 83-8',null,'#b8b57d',1.7);
          });
          for(let j=0;j<8;j++)flower(13+12*sin(j*2.3),13*cos(j*3.6),6+j%4,j);
        });
      }
      g.restore();
    }

    // Arms arrive first. From contact on, both the moon and wrists carry
    // the same downward impulse, settling together above the sleeves.
    const k=w.cradle, reach=RT.smooth(clamp(k/.63)), contact=RT.smooth(clamp((k-.58)/.42));
    const bob=flags.reduceMotion?0:sin(t*1.7)*7;
    const base=40-85*reach+18*sin(PI*contact)-12*contact+bob*contact*.36;
    const r=moon.r;
    const my=lerp(moon.y-hands.y-34+bob,base-r+8,RT.smooth(clamp(k/.61)));
    glow(0,my,445,'#ffcb79',.43+.27*contact);
    glow(0,my,r*1.39,'#ffe499',.97);
    at(0,my,0,r/120,()=>{
      const light=g.createRadialGradient(-21,-28,18,0,0,123);
      light.addColorStop(0,'#fffff1');light.addColorStop(.87,'#fff0c2');light.addColorStop(1,'#e7b565');
      oval(0,0,120,120,light,0,'#fff2bd',3);
      path('M-110 9Q-109-53-50-88Q-74-46-48-35Q-24-31-44-12Q-90-21-72 14Q-99 2-87 43Z M49-87Q103-64 105-19Q92-22 92-8Q53-11 69-51Q40-51 49-87','#e5b47544');
      path('M-96 44Q-42 51-26 69Q43 84 92 38Q61 99 3 108Q-67 103-96 44','#e1aa5540');
      // A moon hare in the pale, ochre lunar markings.
      const fur='#e6b56b90';
      path('M-16 4C-33-3-30-28-12-32Q-23-63-12-74Q3-61-2-34Q20-74 34-68Q32-46 9-27Q17-16 10-6Q46 2 42 33Q56 17 62 32Q68 48 43 49Q28 61-18 50Q-25 47-11 38L-15 19Q-34 34-40 25Q-43 17-16 4Z',fur);
      oval(-15,-16,3,3,'#aa744d');oval(-14,-17,1,1,'#ffefc0');
      for(const [x,y,r] of [[-45,-62,8],[-61,-60,3],[66,2,9],[82,9,5],[63,17,3],[-46,39,6]])oval(x,y,r,r,'#dfa7533d');
    });

    for(const d of [-1,1]){
      g.save();g.scale(d,1);g.translate(48*(1-reach)+5,base);
      g.rotate(.14*(1-reach));
      const sleeve=wash(156,50,280,241,'#559c93','#2f6271','#1c2846','#231634');
      path('M146 83L222-5Q345 42 502 160L1300 1450H554Q306 484 146 83Z',sleeve,'#21182c',5);
      path('M210 69Q294 170 346 315Q235 182 210 69M238 48Q316 76 439 210Q301 116 238 48','#14244180');
      path('M240 28Q395 115 490 216M174 86Q286 261 351 588',null,'#98ccb072',4);
      if(contact>0)at(99,-72+39*contact,0,contact,()=>{
        glow(0,0,97,'#ffac46',.48);
        oval(0,0,40,34,wash(0,-31,0,32,'#ffdb63','#ee772d','#a92827'),0,'#722943',2);
        path('M-2-30Q-23-50-36-38Q-28-25-4-27Q11-8 23-20L6-29Q31-28 34-47Q16-54-2-30','#51713e','#344939',2);
        line([0,-28,6,-52],'#5a3e23',5);
        oval(-21,-12,9,4,'#ffe99f',-.6);
      });
      const skin=wash(60,-24,133,88,'#ffebbd','#ffc58b','#de8260','#a84c46');
      path('M222 17Q187-1 169-38L149-84Q136-100 126-81Q121-69 133-42L137-24Q111-4 74-5L19-22C4-26-1-11 9-4C-2-3-4 9 5 15Q0 25 12 33Q10 42 26 49L90 76Q135 88 163 108Z',skin,'#783b3f',3);
      path('M9-4L65 14L92 14M5 15L62 34L82 35M12 33L64 53M137-24Q125-16 117 12',null,'#bc604a',2.5);
      path('M13-17Q90 9 136-23M131-75L143-46',null,'#fff2c4',4);
      path('M120 98L207-10L253 17L165 139Z',wash(173,13,214,129,'#f2ce78','#af4e3c','#642543'),'#ebac60',4);
      path('M136 106L218 0M157 124L242 11',null,'#f8d47d',3);
      for(let i=0;i<4;i++)flower(158+i*19,101-i*25,8,.6);
      g.restore();
    }
    for(const b of w.blossoms)flower(b.x-hands.x,b.y-hands.y,b.sz,b.ph+t);
    for(const p of w.bursts)flower(p.x-hands.x,p.y-hands.y,p.r*1.9*clamp(p.life),7*p.life);
  }

  function makeBlossoms(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 32 }, () => ({
      x: 420 + r() * 1560,
      y: 80 + r() * 780,
      vx: -0.02 - r() * 0.035,
      vy: 0.015 + r() * 0.025,
      sz: 3 + r() * 4.5,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261208,
    layout: {
      wide: {
        moon: { x: 1200, y: 375, r: 145 },
        hands: { x: 1200, y: 605 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        moon: { x: 1200, y: 405, r: 125 },
        hands: { x: 1200, y: 660 },
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        hold: { x: 1200, y: 500, z: 1.06 },
        share: { x: 1200, y: 480, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        hold: { x: 1200, y: 545, z: 1.04 },
        share: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        cradle: 0,
        warmth: 0.15,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        blossoms: makeBlossoms(801),
        bursts: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        cradle: 0,
        warmth: 0.15,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        blossoms: makeBlossoms(801),
        bursts: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const spd = ctx.flags.reduceMotion ? 0.35 : 1;
      for (const b of W.blossoms) {
        b.x += b.vx * dt * spd;
        b.y += b.vy * dt * spd;
        if (b.x < 320) b.x = 2080;
        if (b.y > 960) { b.y = 60; b.x = 460 + ctx.rand() * 1500; }
      }
      for (let i = W.bursts.length - 1; i >= 0; i--) {
        const p = W.bursts[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.00018 * dt;
        p.life -= dt / p.maxLife;
        if (p.life <= 0) W.bursts.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.oracleAlpha * opacity;
      g.strokeStyle = '#ffe5a8';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      // Top "又" (3-finger hand reaching over)
      g.beginPath();
      g.moveTo(20, 26); g.lineTo(78, 26);
      g.moveTo(50, 12); g.quadraticCurveTo(36, 36, 18, 56);
      // Bottom "肉 / 月" held under hand
      g.moveTo(40, 44); g.lineTo(40, 86);
      g.moveTo(40, 44); g.quadraticCurveTo(68, 42, 68, 52); g.lineTo(68, 86);
      g.moveTo(42, 58); g.lineTo(66, 58);
      g.moveTo(42, 72); g.lineTo(66, 72);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;


      // 1. Mid-autumn deep plum-indigo night sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#140d20', '#241738', W.warmth));
      sky.addColorStop(0.6, mixCol('#241838', '#422749', W.warmth));
      sky.addColorStop(1, mixCol('#181122', '#4a2926', W.warmth));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      const brushes=surroundings(ctx, clock);
      g.save();
      camera.setCam(g, 1);
      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > .02) {
        g.save();
        g.globalAlpha=sceneVis;
        courtyard(ctx,clock,brushes);
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle "又 (hand) + 肉 (meat)" -> Kaishu "有"
      if (W.oracleAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.oracleAlpha > 0.01) {
          const opacity = ctx.flags.reduceMotion ? 1 : clamp(1 - W.kaiAlpha * 5);
          if (opacity > 0) this.drawSketch(g, W, opacity);
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fff5dc',
            ghostColor: 'rgba(245,199,103,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '有趣', sub: '心里装满新鲜好玩的点子', badge: '欢喜' },
          { word: '朋友', sub: '手拉手一起分享快乐的伙伴', badge: '同行' },
          { word: '拥有', sub: '怀里稳稳捧着最珍贵的礼物', badge: '珍藏' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(28,18,42,0.9)';
          g.strokeStyle = 'rgba(245,199,103,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#c96f3c';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff6df';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff6df';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f5c767';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(18,12,28,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 520);
          await ctx.caption('初见', '中秋的桂花院里，一轮银月正缓缓落到庭前。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sHold',
        label: '捧月',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('hold', 800, tk));
          ctx.mode('interact');
          ctx.hint('伸手捧起月光');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('伸手捧起月光', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.G4, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('捧月', '轻轻伸出手，把这片温柔的月光和秋果稳稳捧住。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.11);
          await ctx.tween(1620 * ctx.flags.motionScale, t => {
            ctx.state.cradle = t;
            ctx.state.warmth = lerp(0.15, 0.95, t);
          }, tk);
        },
      },
      {
        id: 'sShare',
        label: '丰盈',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('share', 800, tk));
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.4);
          await ctx.caption('丰盈', '手里捧着光，心里装着甜，满院桂花香都是你的宝藏。', tk);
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
            ctx.state.oracleAlpha = t;
          }, tk);
          await ctx.caption('成字', '上面是一只张开的手，下面稳稳托住圆月，合起来就是“有”。', tk);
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
            '有趣：心里装满新鲜好玩的点子。',
            '朋友：手拉手一起分享快乐的伙伴。',
            '拥有：怀里稳稳捧着最珍贵的礼物。',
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
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点桂花夜空，洒下金色桂花雨');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 10; k++) {
              const ang = c.rand() * TAU;
              const sp = 0.04 + c.rand() * 0.14;
              c.state.bursts.push({
                x: ev.world.x, y: ev.world.y,
                vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 0.05,
                r: 3 + c.rand() * 3.5, life: 1, maxLife: 1100 + c.rand() * 700,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '把拥有的温柔分给身边人，快乐就会越变越多。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
