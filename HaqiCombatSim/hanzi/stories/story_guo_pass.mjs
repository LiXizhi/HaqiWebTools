// Top #46 Hanzi v2 Story: 过 (guò) — 红伞过桥，步入桃溪
// Bespoke Jiangnan half-moon stone arch bridge & vermilion oil-paper umbrella crossing on hanzi-runtime@2.0.0. Design card: hanzi/docs/top046_guo_pass.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'guo_pass',
  glyph: '过',
  pinyin: 'guò',
  title: '红伞过桥，步入桃溪',
  subtitle: '撑起朱红油纸伞，踏上弯弯石拱桥，从垂柳岸稳稳走“过”桃花溪！',
  tag: '汉字互动故事 · 常用第 46 字',
  meta: '六笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '形声字，走之底表行走经过，繁体从咼声、简化从寸；撑油纸伞走过溪上石拱桥为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_guo_pass.html',
  theme: {
    bg: '#14222b',
    paper: '#f7f5f0',
    accent: '#f3c57c',
    accentHi: '#ffedc2',
    cinnabar: '#d94b3b',
    ink: '#1a2126',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sCross', label: '过桥' },
    { id: 'sAcross', label: '彼岸' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横', '竖钩', '点', '点', '横折折撇', '捺'],
    introCaption: '过一共六笔：先写里面的寸字三笔，再写外面的走之底，平捺舒展托住全字。',
    doneCaption: '写好了！过，经过的过，过桥的过。',
  },
  texts: [
    '红伞过桥，步入桃溪',
    '撑起朱红油纸伞，踏上弯弯石拱桥，从垂柳岸稳稳走“过”桃花溪！',
    '汉字互动故事 · 常用第 46 字',
    '六笔规范描红 · 宣纸米字格 · 建议开启声音',
    '形声字，走之底表行走经过，繁体从咼声、简化从寸；撑油纸伞走过溪上石拱桥为教学情景，书写依规范楷书。',
    '初见', '过桥', '彼岸', '成字', '写字', '词意', '余韵',
    '撑起红伞走过拱桥',
    '烟雨春溪上架着弯弯的青石拱桥，左岸垂柳下撑起了一把朱红油纸伞。',
    '轻轻一点，踏着拱桥石阶稳稳走过去，去到对岸盛开的桃花林。',
    '红伞掠过桥心，倒影在清溪里轻轻滑动，顺顺利利走过了石拱桥！',
    '外面走之底代表迈步经过，里面“寸”字简洁表音，合起来就是走过的“过”。',
    '过一共六笔：先写里面的寸字三笔，再写外面的走之底，平捺舒展托住全字。',
    '写好了！过，经过的过，过桥的过。',
    '经过：顺着大路从一旁走过去。',
    '过去：已经留在身后的旧时光。',
    '过桥：踏着石阶从这岸走到那岸。',
    '遇到小溪就搭座桥走过去，每一次跨过阻碍都会看见更美的春光。',
    '轻点春溪拱桥，飘起粉白桃花瓣与清波',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'garden');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeBlossoms(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 22 }, () => ({
      x: 1470 + r() * 340,
      y: 350 + r() * 160,
      rad: 6 + r() * 6,
    }));
  }

  return {
    ...meta,
    seed: 20261246,
    layout: {
      wide: { stage: { cx: 1200, cy: 590 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 640 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        cross: { x: 1190, y: 473, z: 1.4 },
        across: { x: 1280, y: 493, z: 1.22 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        cross: { x: 1200, y: 540, z: 1.05 },
        across: { x: 1210, y: 535, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        cross: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        blossoms: makeBlossoms(4601),
        petals: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        cross: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        blossoms: makeBlossoms(4601),
        petals: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.petals.length - 1; i >= 0; i--) {
        const pt = W.petals[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt / 2100;
        if (pt.life <= 0) W.petals.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffedc2';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(44, 38); g.lineTo(84, 38);
      g.moveTo(68, 18); g.lineTo(68, 72); g.lineTo(58, 66);
      g.moveTo(50, 50); g.lineTo(56, 58);
      g.moveTo(20, 22); g.lineTo(28, 30);
      g.moveTo(14, 46); g.lineTo(28, 46); g.lineTo(22, 62); g.lineTo(30, 74);
      g.moveTo(14, 76); g.quadraticCurveTo(48, 84, 88, 84);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const cr = W.cross;

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#12222b');
      sky.addColorStop(0.55, mixCol('#24414f', '#356173', cr));
      sky.addColorStop(1, '#14303a');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      const {wash,path,oval,line,glow} = surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Creek water & round moon-reflection under arch
        g.fillStyle = '#1b4754';
        camera.fillGround(g, st.cy + 10);
        surroundings.water(ctx, clock, st.cy + 10, st.cx);
        g.save();
        g.translate(st.cx,st.cy+10);
        const t=ctx.flags.reduceMotion ? 0 : clock/1000;
        const ux=lerp(-260,250,cr), step=cr*TAU*7;
        const deck = x => -148+154*(x/310)**2;

        // The tree grows out of the right bank. The left bank has trailing willow.
        for(const side of [-1,1]){
          g.save();
          g.scale(side,1);
          path('M239 7Q272-49 417-58Q593-99 875-60L1200-20V16H239Z',
            wash(0,-80,0,40,'#82b79e','#1a3c43','#081c2d'));
          path('M348-37Q421-58 381-146L359-177L298-199L242-234L301-207L349-197L326-236L288-266L331-246L379-190L395-194Q390-265 457-314Q410-259 417-230L478-258L545-263L476-246L415-208Q372-146 424-79L467-45Q422-57 409-47L428-30L392-43Z',
            wash(310,-140,423,-130,'#251d26','#6b4236','#261d26'));
          path('M396-57Q425-74 395-145M391-145Q404-164 371-188M411-208Q398-230 406-238',null,'#c4947680',2);
          for(let i=0;i<29;i++){
            const x=228+i*13, y=-246-35*Math.cos(1.97*i)-i*1.7;
            const bx=clamp(x,300,482), by=bx<390?-204:-239;
            line([bx,by,bx+(x-bx)*.7,y+23,x,y],'#35272c',3);
            if(side<0) {
              const sway=Math.sin(i*.13+t*1.6)*22;
              const len=60+(i*41)%169;
              line([x,y,x-5,y+len*.7,x+sway,y+len],'#4b8a78',2);
              for(let j=0;j<7;j++)
                oval(x+sway*j/8,y+j*len/7,4,14,j%2?'#66a879cc':'#326953db',j%2?.5:-.5);
            } else {
              oval(x,y,39,26,i%2?'#bc6076d4':'#dd7e87d4',.45*Math.sin(i));
              for(let j=0;j<7;j++){
                const u=x+36*Math.cos(j*7+i),v=y-6+26*Math.sin(j*8.92+i);
                const tint=j%3?'#ffafbded':'#ffdfd0ec';
                for(let k=0;k<3;k++) oval(u,v,10,3.6,tint,k*Math.PI/3+i);
                oval(u,v,2,2,'#fff3b7');
              }
            }
          }
          g.restore();
        }
        for(const [i,bl] of W.blossoms.entries()){
          const age = (t*.13+i*.29)%1;
          oval(bl.x-st.cx-142*age+17*Math.sin(i+t*2),-236*(1-age),bl.rad*.7,3.7,'#ffb9be',i+3*t);
        }

        // A shallow, mirrored vault leaves the stone crown intact.
        const vault = 'M-310 6Q0-302 310 6H154C154-141-154-141-154 6Z';
        g.save();
        g.scale(1,-.74);
        path(vault,'#acbbc638','#ffefba59',3);
        g.restore();
        for(let i=0;i<25;i++){
          const u=i/25;
          const x=ux+Math.sin(i*3+t*4)*7, y=69-deck(ux)*.44+u*64;
          const r=55*(1-u)*(.5+.5*Math.cos(i*8.9+t*3));
          line([x-r,y,x+r,y],'#ff967ec4',2.2);
        }
        path(vault,wash(0,-151,0,20,'#aac8ba','#4f737b','#203946'),'#202d3b',3);
        path('M-165 5C-165-156 165-156 165 5',null,'#aec7b4',14);
        for(let i=1;i<12;i++){
          const a=i*Math.PI/12;
          line([158*Math.cos(a),5-110*Math.sin(a),183*Math.cos(a),5-125*Math.sin(a)],'#294857',3);
        }
        for(let i=0;i<2;i++)
          path('M-310 6Q0-302 310 6',null,i?'#efddb0':'#355060',i?5:15);
        for(let x=-270;x<=270;x+=45){
          const y=deck(x);
          line([x,y-35,x,y-4],'#a65732',7);
          oval(x,y-39,5,6,'#ffcd79');
          if(x<270)line([x,y-29,x+45,deck(x+45)-29],'#dd8f4a',5);
        }

        // Feet sample the same curve as the deck. The umbrella lags each step.
        g.translate(ux,deck(ux)-3);
        const swing = ctx.flags.reduceMotion ? 0 : Math.sin(step);
        for(const side of [-1,1]){
          const x=side*(6+11*swing), y=deck(ux+x)-deck(ux)-Math.max(0,side*Math.cos(step))*6;
          line([0,-29,x,y],'#29364b',8);
          oval(x+3,y,9,4,'#1a1d2d');
        }
        g.translate(0,-Math.abs(swing)*3);
        path('M-10-61Q-17-26-29-17Q-11-6 21-15L10-58Z',wash(-15,0,16,0,'#30526a','#99e0d1','#499484'),'#273148',2);
        oval(-2,-77,20,20,'#ffdfb9');
        path('M-22-73Q-26-106 4-101Q18-99 20-84Q-3-88-6-70L-18-57Z','#2b2131');
        oval(-18,-92,10,12,'#2a1b2b');
        oval(11,-77,2,3,'#342132');
        oval(7,-69,4,2,'#ed9177');
        line([-6,-56,8,-43,21,-54],'#a4e1d2',12);
        g.translate(19,-53);
        g.rotate(.07*swing+.13);
        line([0,12,0,-94],'#f7c883',3);
        oval(1,0,6,5,'#ffdeb5');
        glow(0,-60,104,'#ff7e4b',.24);
        path('M-68-54Q-53-84 0-88Q53-84 68-54Q0-64-68-54Z',
          wash(-68,-74,68,-74,'#a51c38','#ff8050','#ea4734','#952433'),'#ffba71',2);
        for(let x=-60;x<=60;x+=15) line([0,-87,x*.67,-76,x,-58],'#ffc68891',1.6);
        const cord=66+(ctx.flags.reduceMotion?0:Math.sin(step-.9)*5);
        line([67,-54,cord,-34],'#ffe59f',2);
        oval(cord,-32,3,6,'#ef3a2b');
        g.restore();

        for (const pt of W.petals) {
          g.fillStyle = `rgba(247,168,184,${clamp(pt.life).toFixed(3)})`;
          g.beginPath(); g.arc(pt.x, pt.y, 6, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Walking radical 辶 + 寸 -> Kaishu "过"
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
            inkColor: '#f7f5f0',
            ghostColor: 'rgba(243,197,124,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '经过', sub: '顺着大路从一旁走过去', badge: '途经' },
          { word: '过去', sub: '已经留在身后的旧时光', badge: '往昔' },
          { word: '过桥', sub: '踏着石阶从这岸走到那岸', badge: '跨越' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(20,34,43,0.92)';
          g.strokeStyle = 'rgba(243,197,124,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#d94b3b';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f7f5f0';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f3c57c';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,22,28,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '烟雨春溪上架着弯弯的青石拱桥，左岸垂柳下撑起了一把朱红油纸伞。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sCross',
        label: '过桥',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('cross', 800, tk));
          ctx.mode('interact');
          ctx.hint('撑起红伞走过拱桥');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('撑起红伞走过拱桥', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('过桥', '轻轻一点，踏着拱桥石阶稳稳走过去，去到对岸盛开的桃花林。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
          await ctx.tween(3720 * ctx.flags.motionScale, t => {
            ctx.state.cross = t;
          }, tk, ease.sine);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
        },
      },
      {
        id: 'sAcross',
        label: '彼岸',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('across', 800, tk));
          await ctx.caption('彼岸', '红伞掠过桥心，倒影在清溪里轻轻滑动，顺顺利利走过了石拱桥！', tk);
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
          await ctx.caption('成字', '外面走之底代表迈步经过，里面“寸”字简洁表音，合起来就是走过的“过”。', tk);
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
            '经过：顺着大路从一旁走过去。',
            '过去：已经留在身后的旧时光。',
            '过桥：踏着石阶从这岸走到那岸。',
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
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点春溪拱桥，飘起粉白桃花瓣与清波');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.petals.push({
                x: ev.world.x + (c.rand() - 0.5) * 32,
                y: ev.world.y + (c.rand() - 0.5) * 16,
                vx: 0.03 + c.rand() * 0.04,
                vy: -0.04 + c.rand() * 0.03,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '遇到小溪就搭座桥走过去，每一次跨过阻碍都会看见更美的春光。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
