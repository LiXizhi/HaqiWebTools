// Top #46 Hanzi v2 Story: 过 (guò) — 红伞过桥，步入桃溪
// Bespoke Jiangnan half-moon stone arch bridge & vermilion oil-paper umbrella crossing on hanzi-runtime@2.0.0. Design card: hanzi/docs/top046_guo_pass.md.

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
        cross: { x: 1200, y: 495, z: 1.06 },
        across: { x: 1230, y: 490, z: 1.02 },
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
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const cr = ease.out(W.cross);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#12222b');
      sky.addColorStop(0.55, mixCol('#24414f', '#356173', cr));
      sky.addColorStop(1, '#14303a');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Creek water & round moon-reflection under arch
        g.fillStyle = '#1b4754';
        g.fillRect(260, st.cy + 10, 1880, 420);
        g.strokeStyle = 'rgba(243,197,124,0.34)';
        g.lineWidth = 5;
        g.beginPath(); g.arc(st.cx, st.cy + 25, 165, 0, Math.PI, false); g.stroke();

        // Right-bank blooming peach tree
        g.strokeStyle = '#52362a';
        g.lineWidth = 14;
        g.beginPath(); g.moveTo(1610, st.cy + 20); g.lineTo(1610, 460); g.stroke();
        for (const bl of W.blossoms) {
          g.fillStyle = '#f7a8b8';
          g.beginPath(); g.arc(bl.x, bl.y, bl.rad, 0, TAU); g.fill();
        }

        // Half-moon bluestone arch bridge spanning left to right
        g.fillStyle = '#6c7d86';
        g.beginPath();
        g.moveTo(st.cx - 310, st.cy + 20);
        g.quadraticCurveTo(st.cx, st.cy - 220, st.cx + 310, st.cy + 20);
        g.lineTo(st.cx + 170, st.cy + 20);
        g.arc(st.cx, st.cy + 20, 170, 0, Math.PI, true);
        g.closePath();
        g.fill();

        // Traveler with vermilion oil-paper umbrella walking across the bridge arch!
        const ux = lerp(st.cx - 260, st.cx + 250, cr);
        const tNorm = (ux - (st.cx - 310)) / 620;
        const archY = st.cy + 20 - Math.sin(clamp(tNorm) * Math.PI) * 125;
        g.fillStyle = '#f7f5f0';
        g.beginPath(); g.arc(ux, archY - 62, 16, 0, TAU); g.fill();
        g.fillStyle = '#3b6478';
        g.fillRect(ux - 14, archY - 46, 28, 46);
        // Vermilion umbrella canopy
        g.strokeStyle = '#f3c57c';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(ux + 6, archY - 44); g.lineTo(ux + 6, archY - 96); g.stroke();
        g.fillStyle = '#d94b3b';
        g.beginPath();
        g.arc(ux + 6, archY - 82, 46, Math.PI, 0, false);
        g.closePath();
        g.fill();

        for (const pt of W.petals) {
          g.fillStyle = `rgba(247,168,184,${clamp(pt.life).toFixed(3)})`;
          g.beginPath(); g.arc(pt.x, pt.y, 6, 0, TAU); g.fill();
        }
        g.restore();
      }

      // sGlyph: Walking radical 辶 + 寸 -> Kaishu "过"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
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
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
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
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(980 * ctx.flags.motionScale, t => {
            ctx.state.cross = ease.out(t);
          }, tk);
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
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.7);
          }, tk);
          await ctx.captionDone(tk);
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
