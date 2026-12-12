// Top #57 Hanzi v2 Story: 种 (zhǒng) — 垄中播谷，新禾抽穗
// Bespoke sunlit terracotta spring furrow where a golden grain seed is planted dead-center & sprouts on hanzi-runtime@2.0.0. Design card: hanzi/docs/top057_zhong_seed.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'zhong_seed',
  glyph: '种',
  pinyin: 'zhǒng',
  title: '垄中播谷，新禾抽穗',
  subtitle: '把饱满发光的金谷种播进春泥正中，看嫩绿新禾破土挺拔生长！',
  tag: '汉字互动故事 · 常用第 57 字',
  meta: '九笔规范描红 · 竹简底板 · 建议开启声音',
  note: '形声字，禾木旁表庄稼谷物、中字表音；春耕田垄正中播下金谷种为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_zhong_seed.html',
  theme: {
    bg: '#173a42',
    paper: '#faf6e8',
    accent: '#f2c14e',
    accentHi: '#ffefb5',
    cinnabar: '#c45335',
    ink: '#1a2422',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sSow', label: '播种' },
    { id: 'sGrain', label: '抽禾' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['撇', '横', '竖', '撇', '点', '竖', '横折', '横', '竖'],
    introCaption: '种一共九笔：先写左边禾木旁五笔（第五笔是短点），再写右边端端正正的中字。',
    doneCaption: '写好了！种，种子的种，种树的种。',
  },
  texts: [
    '垄中播谷，新禾抽穗',
    '把饱满发光的金谷种播进春泥正中，看嫩绿新禾破土挺拔生长！',
    '汉字互动故事 · 常用第 57 字',
    '九笔规范描红 · 竹简底板 · 建议开启声音',
    '形声字，禾木旁表庄稼谷物、中字表音；春耕田垄正中播下金谷种为教学情景，书写依规范楷书。',
    '初见', '播种', '抽禾', '成字', '写字', '词意', '余韵',
    '播下饱满金谷种',
    '春风拂过刚翻松的赭红田垄，一颗金灿灿的谷种悬在土窝正上方。',
    '轻轻一点，把饱满的金谷种稳稳播进田垄正中，唤醒沉睡的绿芽。',
    '谷种落入暖泥，一株翠绿新禾笔直抽出穗叶，一颗小种藏着满田秋收！',
    '左边禾木旁代表庄稼谷物，右边“中”字提示读音，合起来就是播种与种子的“种”。',
    '种一共九笔：先写左边禾木旁五笔（第五笔是短点），再写右边端端正正的中字。',
    '写好了！种，种子的种，种树的种。',
    '种子：睡在泥土里、藏着绿芽梦的小颗粒。',
    '种树：亲手把小树苗栽进土里陪它长大。',
    '各种各样：一类又一类，丰富奇妙数不清。',
    '今天在心里播下一颗好习惯的种子，明天就会收获绿树成荫。',
    '轻点春耕田垄，播撒闪闪发亮的金谷种',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'harvest');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261257,
    layout: {
      wide: { stage: { cx: 1200, cy: 610 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 655 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        sow: { x: 1200, y: 505, z: 1.07 },
        grain: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        sow: { x: 1200, y: 550, z: 1.05 },
        grain: { x: 1200, y: 530, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        sow: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        seeds: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        sow: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        seeds: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.seeds.length - 1; i >= 0; i--) {
        const sd = W.seeds[i];
        sd.y += sd.vy * dt;
        sd.life -= dt / 1900;
        if (sd.life <= 0) W.seeds.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffefb5';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(40, 18); g.lineTo(18, 28);
      g.moveTo(14, 44); g.lineTo(44, 44);
      g.moveTo(30, 24); g.lineTo(30, 86);
      g.moveTo(30, 46); g.lineTo(14, 72);
      g.moveTo(32, 52); g.lineTo(42, 62);
      g.rect(52, 36, 34, 24);
      g.moveTo(69, 14); g.lineTo(69, 88);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const sw = ease.out(W.sow);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#14333b');
      sky.addColorStop(0.55, mixCol('#245a66', '#388591', sw));
      sky.addColorStop(1, '#3d2518');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Terracotta plowed spring furrows converging cleanly toward center ("垄中")
        g.fillStyle = '#5c3322';
        camera.fillGround(g, st.cy - 20);
        g.strokeStyle = 'rgba(242,193,78,0.28)';
        g.lineWidth = 4;
        for (let k = -3; k <= 3; k++) {
          g.beginPath();
          g.moveTo(st.cx + k * 75, st.cy - 20);
          g.lineTo(st.cx + k * 240, 1060);
          g.stroke();
        }

        // Target furrow pit right in the middle ("中")
        g.strokeStyle = '#f2c14e';
        g.lineWidth = 3.5;
        g.strokeRect(st.cx - 75, st.cy + 10, 150, 48);

        // Phase 1: Golden seed dropping into the center pit; Phase 2: Young grain stalk ("禾") rising!
        const dropP = clamp(sw / 0.45);
        const sproutP = clamp((sw - 0.35) / 0.65);
        const seedY = lerp(st.cy - 180, st.cy + 34, dropP);
        g.fillStyle = '#f2c14e';
        g.beginPath(); g.ellipse(st.cx, seedY, 16, 24, 0, 0, TAU); g.fill();

        if (sproutP > 0.02) {
          const sh = 240 * sproutP;
          g.strokeStyle = '#8ce06c';
          g.lineWidth = 10;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(st.cx, st.cy + 30);
          g.lineTo(st.cx, st.cy + 30 - sh);
          g.quadraticCurveTo(st.cx - 24, st.cy + 14 - sh, st.cx - 52, st.cy + 28 - sh);
          g.stroke();
          g.fillStyle = '#f2c14e';
          for (let e = 0; e < 4; e++) {
            g.beginPath();
            g.ellipse(st.cx - 14 - e * 10, st.cy + 22 - sh + e * 4, 9, 5, -0.4, 0, TAU);
            g.fill();
          }
        }

        for (const sd of W.seeds) {
          g.fillStyle = `rgba(255,239,181,${clamp(sd.life).toFixed(3)})`;
          g.beginPath(); g.ellipse(sd.x, sd.y, 7, 11, 0.2, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Grain stalk 禾 + center 中 -> Kaishu "种"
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
            inkColor: '#faf6e8',
            ghostColor: 'rgba(242,193,78,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '种子', sub: '睡在泥土里藏着绿芽梦的小颗粒', badge: '希望' },
          { word: '种树', sub: '亲手把小树苗栽进土里陪它长大', badge: '绿荫' },
          { word: '各种各样', sub: '一类又一类丰富奇妙数不清', badge: '缤纷' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 540 : 640;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(23,58,66,0.92)';
          g.strokeStyle = 'rgba(242,193,78,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#c45335';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#faf6e8';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 76px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f2c14e';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(14,34,40,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '春风拂过刚翻松的赭红田垄，一颗金灿灿的谷种悬在土窝正上方。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sSow',
        label: '播种',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('sow', 800, tk));
          ctx.mode('interact');
          ctx.hint('播下饱满金谷种');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('播下饱满金谷种', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.D5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('播种', '轻轻一点，把饱满的金谷种稳稳播进田垄正中，唤醒沉睡的绿芽。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.sow = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.09);
        },
      },
      {
        id: 'sGrain',
        label: '抽禾',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('grain', 800, tk));
          await ctx.caption('抽禾', '谷种落入暖泥，一株翠绿新禾笔直抽出穗叶，一颗小种藏着满田秋收！', tk);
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
          await ctx.caption('成字', '左边禾木旁代表庄稼谷物，右边“中”字提示读音，合起来就是播种与种子的“种”。', tk);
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
            '种子：睡在泥土里、藏着绿芽梦的小颗粒。',
            '种树：亲手把小树苗栽进土里陪它长大。',
            '各种各样：一类又一类，丰富奇妙数不清。',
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
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点春耕田垄，播撒闪闪发亮的金谷种');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 4; k++) {
              c.state.seeds.push({
                x: ev.world.x + (c.rand() - 0.5) * 42,
                y: ev.world.y - 10,
                vy: 0.05 + c.rand() * 0.04,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '今天在心里播下一颗好习惯的种子，明天就会收获绿树成荫。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
