// Top #53 Hanzi v2 Story: 行 (xíng) — 十字青街，稳步前行
// Bespoke twilight bluestone crossroads in an ancient water-town with signpost lantern & glowing footsteps on hanzi-runtime@2.0.0. Design card: hanzi/docs/top053_xing.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'xing',
  glyph: '行',
  pinyin: 'xíng',
  title: '十字青街，稳步前行',
  subtitle: '暮色古镇四通八达的青石街口，指路灯一亮，稳稳迈开前“行”的脚步。',
  tag: '汉字互动故事 · 常用第 53 字',
  meta: '六笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '象形字，甲骨文象四通八达的十字大道，本义道路与迈步前行；古镇十字街口点亮指路灯迈步前行为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_xing.html',
  theme: {
    bg: '#122129',
    paper: '#f0f4f5',
    accent: '#ffb265',
    accentHi: '#ffe8bd',
    cinnabar: '#c24938',
    ink: '#182126',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sStride', label: '迈步' },
    { id: 'sAvenue', label: '通衢' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['撇', '撇', '竖', '横', '横', '竖钩'],
    introCaption: '行一共六笔：先写左边双人旁三笔，再写右边的两横与挺拔竖钩。',
    doneCaption: '写好了！行，行走的行，旅行的行。',
  },
  texts: [
    '十字青街，稳步前行',
    '暮色古镇四通八达的青石街口，指路灯一亮，稳稳迈开前“行”的脚步。',
    '汉字互动故事 · 常用第 53 字',
    '六笔规范描红 · 青砖拓片 · 建议开启声音',
    '象形字，甲骨文象四通八达的十字大道，本义道路与迈步前行；古镇十字街口点亮指路灯迈步前行为教学情景，书写依规范楷书。',
    '初见', '迈步', '通衢', '成字', '写字', '词意', '余韵',
    '点亮街灯迈步前行',
    '暮色笼罩白墙黛瓦的古镇，四通八达的十字青石街口静静立着指路灯。',
    '轻轻一点，点亮街口暖杏指路灯，顺着宽敞大道稳稳向前行走。',
    '街灯映亮十字长街，一串暖金脚印稳健向前延伸，条条大路畅通无阻！',
    '甲骨文正是四通八达的十字街口，人们在路上迈步向前就是“行”。',
    '行一共六笔：先写左边双人旁三笔，再写右边的两横与挺拔竖钩。',
    '写好了！行，行走的行，旅行的行。',
    '行走：迈开双脚稳稳往前迈进。',
    '旅行：走出家门去看看远方风景。',
    '行动：想到好主意就立刻动手去做。',
    '看清街口方向，勇敢迈出行动的第一步，世界就在脚下铺开。',
    '轻点青石街口，亮起一串串远行的金色足迹',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'night');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261253,
    layout: {
      wide: { stage: { cx: 1200, cy: 540 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 595 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        stride: { x: 1200, y: 500, z: 1.07 },
        avenue: { x: 1200, y: 490, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        stride: { x: 1200, y: 545, z: 1.05 },
        avenue: { x: 1200, y: 535, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        go: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steps: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        go: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steps: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.steps.length - 1; i >= 0; i--) {
        W.steps[i].life -= dt / 1900;
        if (W.steps[i].life <= 0) W.steps.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffe8bd';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(18, 30); g.quadraticCurveTo(34, 42, 34, 84);
      g.moveTo(14, 48); g.lineTo(34, 48);
      g.moveTo(82, 30); g.quadraticCurveTo(66, 42, 66, 84);
      g.moveTo(66, 48); g.lineTo(86, 48);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const go = ease.out(W.go);

      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, '#0d1920');
      bg.addColorStop(0.6, mixCol('#192f3b', '#264554', go));
      bg.addColorStop(1, '#112028');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Perspective bluestone crossroads echoing Oracle-bone "行"!
        g.fillStyle = '#2d4450';
        // Horizontal cross street
        g.fillRect(280, st.cy - 55, 1840, 125);
        // Vertical perspective main street
        g.beginPath();
        g.moveTo(st.cx - 95, 220); g.lineTo(st.cx + 95, 220);
        g.lineTo(st.cx + 260, 980); g.lineTo(st.cx - 260, 980);
        g.closePath(); g.fill();

        // Corner whitewashed walls & dark eaves framing the 4 corners of the crossroads
        for (const [dx, dy] of [[-340, -170], [340, -170], [-390, 180], [390, 180]]) {
          g.fillStyle = '#dce5e8';
          g.fillRect(st.cx + dx - 110, st.cy + dy - 75, 220, 95);
          g.fillStyle = '#22323a';
          g.fillRect(st.cx + dx - 122, st.cy + dy - 92, 244, 24);
        }

        // Signpost lantern at the intersection center
        const lx = st.cx + 150, ly = st.cy - 110;
        g.strokeStyle = '#6c4936';
        g.lineWidth = 8;
        g.beginPath(); g.moveTo(lx, st.cy + 10); g.lineTo(lx, ly - 35); g.stroke();
        if (go > 0.05) {
          const glw = g.createRadialGradient(lx, ly, 8, lx, ly, 220);
          glw.addColorStop(0, `rgba(255,178,101,${(0.75 * go).toFixed(3)})`);
          glw.addColorStop(1, 'rgba(255,178,101,0)');
          g.fillStyle = glw;
          g.beginPath(); g.arc(lx, ly, 220, 0, TAU); g.fill();
        }
        g.fillStyle = mixCol('#66564c', '#ffe8bd', go);
        g.beginPath(); g.arc(lx, ly, 18, 0, TAU); g.fill();

        // Glowing footsteps striding forward through the crossroads
        for (let i = 0; i < 6; i++) {
          const p = clamp((go * 1.35 - i * 0.16) / 0.25);
          if (p <= 0) continue;
          const fx = st.cx + (i % 2 === 0 ? -24 : 24);
          const fy = st.cy + 230 - i * 76;
          g.fillStyle = `rgba(255,178,101,${(0.8 * p).toFixed(3)})`;
          g.beginPath(); g.ellipse(fx, fy, 12, 20, 0, 0, TAU); g.fill();
        }

        for (const sp of W.steps) {
          g.fillStyle = `rgba(255,232,189,${clamp(sp.life).toFixed(3)})`;
          g.beginPath(); g.ellipse(sp.x, sp.y, 13, 20, 0, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle-bone 4-way crossroads -> Kaishu "行"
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
            inkColor: '#f0f4f5',
            ghostColor: 'rgba(255,178,101,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '行走', sub: '迈开双脚稳稳往前迈进', badge: '迈步' },
          { word: '旅行', sub: '走出家门去看看远方风景', badge: '远游' },
          { word: '行动', sub: '想到好主意就立刻动手去做', badge: '实干' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(18,33,41,0.92)';
          g.strokeStyle = 'rgba(255,178,101,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#c24938';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f0f4f5';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ffb265';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,20,26,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '暮色笼罩白墙黛瓦的古镇，四通八达的十字青石街口静静立着指路灯。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sStride',
        label: '迈步',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('stride', 800, tk));
          ctx.mode('interact');
          ctx.hint('点亮街灯迈步前行');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('点亮街灯迈步前行', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.D5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('迈步', '轻轻一点，点亮街口暖杏指路灯，顺着宽敞大道稳稳向前行走。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.go = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
        },
      },
      {
        id: 'sAvenue',
        label: '通衢',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('avenue', 800, tk));
          await ctx.caption('通衢', '街灯映亮十字长街，一串暖金脚印稳健向前延伸，条条大路畅通无阻！', tk);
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
          await ctx.caption('成字', '甲骨文正是四通八达的十字街口，人们在路上迈步向前就是“行”。', tk);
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
            '行走：迈开双脚稳稳往前迈进。',
            '旅行：走出家门去看看远方风景。',
            '行动：想到好主意就立刻动手去做。',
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
          ctx.hint('轻点青石街口，亮起一串串远行的金色足迹');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.steps.push({ x: ev.world.x - 16, y: ev.world.y + 12, life: 1 });
            c.state.steps.push({ x: ev.world.x + 16, y: ev.world.y - 14, life: 1 });
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '看清街口方向，勇敢迈出行动的第一步，世界就在脚下铺开。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
