// Top #12 Hanzi v2 Story: 个 (gè) — 独枝翠竹，清脆一数
// Bespoke emerald bamboo ravine with morning dew droplets on hanzi-runtime@2.0.0. Design card: hanzi/docs/top012_ge.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'ge',
  glyph: '个',
  pinyin: 'gè',
  title: '独枝翠竹，清脆一数',
  subtitle: '晨雾里一枝挺拔翠竹，滴答数清每一颗晶莹露珠。',
  tag: '汉字互动故事 · 常用第 12 字',
  meta: '三笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古字象半竹之形，与竹同源；摇落竹露计数为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_ge.html',
  theme: {
    bg: '#0b1c17',
    paper: '#ecfaef',
    accent: '#6fd18e',
    accentHi: '#d4f7dc',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sDew', label: '数露' },
    { id: 'sClear', label: '清朗' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '捺', '竖'],
    introCaption: '个一共三笔：先写上面的撇和捺，再写中间挺直的一竖。',
    doneCaption: '写好了！个，一个的个，个人的个。',
  },
  texts: [
    '独枝翠竹，清脆一数',
    '晨雾里一枝挺拔翠竹，滴答数清每一颗晶莹露珠。',
    '汉字互动故事 · 常用第 12 字',
    '三笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古字象半竹之形，与竹同源；摇落竹露计数为教学情景，书写依规范楷书。',
    '初见', '数露', '清朗', '成字', '写字', '词意', '余韵',
    '轻摇翠竹数露珠',
    '山涧晨雾还没散，一枝翠竹梢头挂着晶莹的露珠。',
    '轻轻碰一碰翠竹，听露珠一颗一颗清脆滴落。',
    '竹叶张成伞盖，竹干笔直向上，每一颗露珠都数得清清楚楚。',
    '两片竹叶合为人字冠，一节直竹立中央，就是一个“个”字。',
    '个一共三笔：先写上面的撇和捺，再写中间挺直的一竖。',
    '写好了！个，一个的个，个人的个。',
    '一个：最简单也最亲切的数量词。',
    '个人：独自闪亮的一个人。',
    '个个：每一颗露珠都同样晶莹。',
    '用心数清眼前的每一个瞬间，日子就格外清亮。',
    '轻点竹枝，摇落晶莹竹露听清音',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'garden');
  const { lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function branch(bm, W, t, reduced=false) {
    const wiggle = reduced ? 0 : W.swayImpulse;
    const bend = Math.sin(t*1.75)*13 + Math.sin(wiggle*Math.PI*3)*26*wiggle;
    const tilt = side => reduced ? 0 : Math.sin(t*1.73+.52*side)*.044 + wiggle*.1*Math.sin(9*wiggle+side) - .045*W.sunMist;
    const tip = f => [bm.x+bend*f*f,lerp(bm.baseY-19,bm.topY,f)];
    return {bend,tip,tilt};
  }

  return {
    ...meta,
    seed: 20261212,
    layout: {
      wide: {
        bamboo: { x: 1200, topY: 295, baseY: 775 },
        gl: { cx: 1200, cy: 465, s: 3.4 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        bamboo: { x: 1200, topY: 325, baseY: 855 },
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        dew: { x: 1200, y: 535, z: 1.12 },
        clear: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        dew: { x: 1200, y: 545, z: 1.18 },
        clear: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    interactionProgress({ state }) { return Math.min(1, state.dewCount / 2); },
    createState() {
      return {
        swayImpulse: 0,
        sunMist: 0.15,
        dewCount: 0,
        returned: false,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        drops: [],
        ripples: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        swayImpulse: 0,
        sunMist: 0.15,
        dewCount: 0,
        returned: false,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        drops: [],
        ripples: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const baseY = ctx.layout.bamboo.baseY;
      if (W.swayImpulse > 0) W.swayImpulse = Math.max(0, W.swayImpulse - dt * 0.0022);
      for (let i = W.drops.length - 1; i >= 0; i--) {
        const d = W.drops[i];
        d.y += d.vy * dt;
        d.vy += 0.0008 * dt;
        if (d.y >= baseY - 20) {
          W.ripples.push({ x: d.x, y: baseY - 12, t: 0 });
          W.drops.splice(i, 1);
        }
      }
      for (let i = W.ripples.length - 1; i >= 0; i--) {
        W.ripples[i].t += dt * 0.0016;
        if (W.ripples[i].t >= 1) W.ripples.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.oracleAlpha * opacity;
      g.strokeStyle = '#c8f5d6';
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(50, 16); g.quadraticCurveTo(32, 38, 16, 54);
      g.moveTo(50, 16); g.quadraticCurveTo(68, 38, 84, 54);
      g.moveTo(50, 16); g.lineTo(50, 88);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const bm = layout.bamboo;

      // 1. Emerald bamboo misty dawn sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#081612', '#14382c', W.sunMist));
      sky.addColorStop(0.6, mixCol('#122c23', '#275945', W.sunMist));
      sky.addColorStop(1, '#091511');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      const {line,path,oval,box,glow,wash} = surroundings(ctx, clock);
      const {sin,cos,PI} = Math;
      const t=ctx.flags.reduceMotion ? 0 : clock/1000;
      const {x:cx,topY,baseY} = bm;
      const {tip,bend,tilt} = branch(bm,W,t,ctx.flags.reduceMotion);
      const sceneVis=clamp(1-W.morphFade);

      // Slender leaves on either side respond a fraction after the stems.
      function spray(x,y,size,angle) {
        g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);
        path('M0 0Q64-52 179-45',null,'#467662',4);
        for(let i=0;i<7;i++){
          const s=i%2?1:-1;
          g.save(); g.translate(32+i*22,-18-i*4.8);
          g.rotate(s*(.7-i*.066)+.09*sin(t*2.2+x+i*.48));
          g.scale(1-.051*i,s);
          path('M0 0Q49-22 99 22Q27 21 0 0',i%3?'#29674f':'#41805a');
          path('M0 0Q49 0 95 20',null,'#ade79d77',1.5);
          g.restore();
        }
        g.restore();
      }
      function bead(x,y,r,stretch=1) {
        g.save();g.translate(x,y);g.scale(r,r*stretch);
        glow(0,0,2.6,'#a5fff1',.52);
        oval(0,0,1,1,wash(0,-1,0,1,'#9ce6ed','#226c75','#51c2bd','#edffec'),0,'#cffdf0',.095);
        oval(-.33,-.42,.29,.18,'#fffef4',-.61);
        oval(.29,.52,.32,.09,'#ebfffa',-.49);
        oval(.38,-.22,.085,.085,'#edffef');
        g.restore();
      }

      g.save();
      camera.setCam(g,.78);
      g.lineCap='round';
      // Long culms extend past the tallest portrait frame. Keep the middle
      // clear so the two contour strokes are easy to recognise.
      for(const side of [-1,1]) for(let i=0;i<5;i++){
        const x = cx+side*((portrait?241:382)+i*(portrait?36:118));
        g.save();
        g.translate(x,baseY);
        g.rotate(side*(i%2?.14:-.035)+.019*sin(t*.98+i*1.6+side));
        const r=5+i*2;
        g.globalAlpha = (.19+i*.085)*(.3+.7*sceneVis);
        box(-r,-1540,r*2,1590,wash(-r,0,r,0,'#103931','#60956e','#204635'));
        for (let j=0;j<6;j++){
          const y=-65-i*37-207*j;
          oval(0,y,r+3,4,'#86b482');
          if(j===1||j===3) spray(0,y,.81,(side<0?-.2:2.8)*.13+(side<0?0:PI));
        }
        g.restore();
      }
      g.restore();
      g.save();
      camera.setCam(g);
      if(sceneVis>.01) {
        g.save();
        g.globalAlpha=sceneVis;
        const water = baseY-19;
        const sun = W.sunMist;
        glow(cx-70,topY+66,390,'#caff94',.19+.34*sun);
        g.fillStyle = wash(0,water-105,0,water+310,'#1c565600','#448e7e','#144c54','#091e30','#081712');
        camera.fillGround(g,water-105);
        for(let i=0;i<75;i++) {
          const x=cx+(i*379%1460)-730+20*sin(t*.6+i);
          const y=water-36+i*89%208;
          const width=8+15*(1+sin(i*4.6+t));
          oval(x,y,width,1.36,i%2?'#91ece560':'#caffbd44');
        }
        for(const side of [-1,1]){
          g.save();
          g.translate(cx+side*(portrait?337:459),water-29);
          g.scale(side,1);
          for(let i=0;i<9;i++){
            const x=i*76,y=19*sin(i*24+side);
            oval(x,y+7,89,13,'#091b23a6');
            oval(x,y-17,74,33,wash(0,y-55,0,y+16,'#568977','#234a4e','#0b2833'));
            oval(x-14,y-39,45,11,'#7da565ad',-.12);
            oval(x+17,y+17,58,2,'#b6fff78a');
            if(i%2===0)spray(x,y-43,.65,-1.31+.075*sin(t+i));
          }
          g.restore();
        }
        for(let i=0;i<18;i++){
          const y=water+5+i*7;
          oval(cx+5*sin(t*1.67+i*.74),y,14+7*cos(i+t),2.7,'#a3f59358');
        }
        for(let i=0;i<2;i++)oval(cx,water+i*4,50+i*29,7+i*5,null,0,'#caffcf75',1.5);

        // Joint-to-joint shading keeps the sections attached while bending.
        const joints=[0,.27,.52,.76,1];
        for(let i=1;i<joints.length;i++) {
          const [x,y]=tip(joints[i-1]), [u,v]=tip(joints[i]);
          const len=Math.hypot(u-x,v-y),r=17-1.38*i;
          g.save();g.translate(x,y);g.rotate(Math.atan2(u-x,y-v));
          const k=ramp=>wash(-r,0,r,0,...ramp);
          box(-r,-len,2*r,len+1,k(['#105245','#72c86b','#a4e477','#3c9961','#136450']));
          for(const dx of [-.71,-.27,.08,.6]){
            line([r*dx,0,r*dx-.56,-len],dx<0?'#eefb9952':'#1754364b',1);
          }
          box(-r,-len,2*r,len*.23,wash(0,-len,0,-len*.77,'#14392580','#14392500'));
          oval(0,-len,r+3,6,'#206948');
          oval(0,-len-2,r+4,4,k(['#7bb858','#dcffa7','#60ae68']));
          g.restore();
        }
        for(const side of [-1,1]){
          g.save();
          g.translate(cx+bend,topY);g.scale(side,1);g.rotate(tilt(side));
          path('M-5 0C40-11 151 38 214 147Q160 125 104 103Q18 73-5 0Z',
            wash(9,26,185,145,'#3c9c56','#a8df69','#60c575','#2e9660'),'#9dea76',1.6);
          path('M-4 1Q74 23 213 146Q135 112 95 99Q28 78-4 1Z',
            wash(0,0,190,123,'#1b704f','#319b59','#369463'));
          for(let i=0;i<8;i++){
            const p=.11+i*.094;
            const x=148*p+65*p*p, y=44*p+102*p*p;
            const h=sin(PI*p);
            line([x-3,y,x+41*h,y+10*h],'#e6fc975b',1.6);
            line([x,y+2,x+20*h,y+37*h],'#a6f39663',1.4);
          }
          path('M-4 0Q74 22 214 147',null,'#d9ff9f',2.8);
          path('M7 1Q98 12 159 79',null,'#ebffbcab',2.3);
          if (W.dewCount < (side<0?1:2) || W.returned) {
            bead(197,143,15+1.25*sin(t*3+side),1.07);
          }
          g.restore();
        }
        bead(cx+bend,topY-6,12);
        for(const d of W.drops) bead(d.x,d.y,12,1+clamp(d.vy)*.83);
        for(const rp of W.ripples){
          const p=rp.t;
          g.save(); g.globalAlpha*=1-p;
          for(const offset of [0,.13,.28]) if(p>=offset){
            const radius=8+155*(p-offset);
            oval(rp.x,rp.y,radius,radius*.21,null,0,'#d5fff4',2.6-1.8*p);
          }
          if(!ctx.flags.reduceMotion) for(let j=0;j<7;j++){
            const s=clamp(p*2);
            const lift=4*s*(1-s);
            if(lift>0) oval(rp.x+(j-3)*29*s,rp.y-(37+29*sin(2*j))*lift,3*lift,5*lift,'#e4fff7');
          }
          g.restore();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle half-bamboo -> Kaishu "个"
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
            inkColor: '#ecfaef',
            ghostColor: 'rgba(111,209,142,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '一个', sub: '最简单也最亲切的数量词', badge: '计数' },
          { word: '个人', sub: '独自闪亮的一个人', badge: '个体' },
          { word: '个个', sub: '每一颗露珠都同样晶莹', badge: '全部' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(12,30,24,0.9)';
          g.strokeStyle = 'rgba(111,209,142,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#3c8556';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#ecfaef';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#ecfaef';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#a0e8b7';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(9,22,18,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 620);
          await ctx.caption('初见', '山涧晨雾还没散，一枝翠竹梢头挂着晶莹的露珠。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sDew',
        label: '数露',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('dew', 800, tk));
          ctx.mode('interact');
          ctx.hint('轻摇翠竹数露珠');
          const shake = () => {
            ctx.state.dewCount++;
            const bm = ctx.layout.bamboo;
            const side = ctx.state.dewCount % 2 === 0 ? 1 : -1;
            const pose = branch(bm,ctx.state,ctx.flags.reduceMotion ? 0 : ctx.clock/1000,ctx.flags.reduceMotion);
            const angle = pose.tilt(side);
            const x = bm.x + pose.bend + side*(197*Math.cos(angle) - 143*Math.sin(angle));
            const y = bm.topY + 197*Math.sin(angle) + 143*Math.cos(angle);
            ctx.state.swayImpulse = 1;
            ctx.state.drops.push({x, y, vy:.12});
            ctx.sound.water(0.32, 0.05);
            ctx.sound.pluck(RT.PENTA[(ctx.state.dewCount + 2) % RT.PENTA.length], 0.1, 1.2);
          };
          ctx.action('轻摇翠竹数露珠', shake);
          this.onPointer = (c, ev) => { if (ev.type === 'down') shake(); };
          await ctx.caption('数露', '轻轻碰一碰翠竹，听露珠一颗一颗清脆滴落。', tk, 120);
          while (ctx.state.dewCount < 2) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) { shake(); await ctx.wait(560,tk); if (ctx.state.dewCount < 2) shake(); }
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.sunMist = lerp(0.15, 0.95, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sClear',
        label: '清朗',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('clear', 800, tk));
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.caption('清朗', '竹叶张成伞盖，竹干笔直向上，每一颗露珠都数得清清楚楚。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(700 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t;
            ctx.state.veil = t * 0.68;
            ctx.state.oracleAlpha = t;
          }, tk);
          await ctx.caption('成字', '两片竹叶合为人字冠，一节直竹立中央，就是一个“个”字。', tk);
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
            '一个：最简单也最亲切的数量词。',
            '个人：独自闪亮的一个人。',
            '个个：每一颗露珠都同样晶莹。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 4) % RT.PENTA.length], 0.09, 1.2);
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
          ctx.state.returned = true;
          ctx.bg(ctx.camTo('finale', 850, tk));
          await ctx.tween(800 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
            ctx.state.morphFade = 1 - t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点竹枝，摇落晶莹竹露听清音');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.swayImpulse = 0.85;
            c.state.drops.push({ x: ev.world.x, y: Math.min(c.layout.bamboo.baseY - 90, ev.world.y), vy: 0.14 });
            c.sound.water(0.32, 0.045);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '用心数清眼前的每一个瞬间，日子就格外清亮。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
