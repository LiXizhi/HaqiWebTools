// Top #44 Hanzi v2 Story: 之 (zhī) — 茶山折径，拾级而之
// Bespoke celadon-green misty tea mountain with a winding zigzag flagstone trail on hanzi-runtime@2.0.0. Design card: hanzi/docs/top044_zhi_of.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'zhi_of',
  glyph: '之',
  pinyin: 'zhī',
  title: '茶山折径，拾级而之',
  subtitle: '顺着云雾茶山的之字青石小径一步步往前走，登上山顶小亭看晴光！',
  tag: '汉字互动故事 · 常用第 44 字',
  meta: '三笔规范描红 · 竹简底板 · 建议开启声音',
  note: '会意兼指事字，甲骨文上为脚趾“止”、下为一横表起点，本义前往；茶山之字石径登高为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_zhi_of.html',
  theme: {
    bg: '#132620',
    paper: '#f4f7ee',
    accent: '#f0c768',
    accentHi: '#fbedbd',
    cinnabar: '#c94c38',
    ink: '#1a241e',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sClimb', label: '折径' },
    { id: 'sSummit', label: '登亭' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['点', '横撇', '捺'],
    introCaption: '之一共三笔：第一笔居中写点，第二笔写横撇折弯，第三笔写舒展平捺。',
    doneCaption: '写好了！之，之前的之，之后的之。',
  },
  texts: [
    '茶山折径，拾级而之',
    '顺着云雾茶山的之字青石小径一步步往前走，登上山顶小亭看晴光！',
    '汉字互动故事 · 常用第 44 字',
    '三笔规范描红 · 竹简底板 · 建议开启声音',
    '会意兼指事字，甲骨文上为脚趾“止”、下为一横表起点，本义前往；茶山之字石径登高为教学意境，书写依规范楷书。',
    '初见', '折径', '登亭', '成字', '写字', '词意', '余韵',
    '踏亮茶山之字径',
    '翠绿茶山缭绕着淡淡晨雾，一条弯弯折折的之字青石径通向山顶红亭。',
    '轻轻一点，顺着之字山径一步步踏亮路旁石灯，向山顶晴亭前往。',
    '折径石灯一路亮到峰顶，晨光洒满翠茗梯田，步步前行终达高处！',
    '甲骨文下面是出发线，上面是朝前迈进的脚丫，楷书化作弯折舒展的“之”。',
    '之一共三笔：第一笔居中写点，第二笔写横撇折弯，第三笔写舒展平捺。',
    '写好了！之，之前的之，之后的之。',
    '之前：事情还没有开始的那一刻。',
    '之后：顺着脚步继续往后的时光。',
    '总而言之：把许多话收拢成最清楚的一句。',
    '山路弯弯也不怕，认准山顶一步步前往，每道转弯都有好风景。',
    '轻点翠绿茶山，飘起清香嫩茶与暖金晨露',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'ridge');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makePathNodes() {
    return [
      { x: 1185, y: 280 },
      { x: 1410, y: 410 },
      { x: 960, y: 585 },
      { x: 1490, y: 745 },
    ];
  }

  return {
    ...meta,
    seed: 20261244,
    layout: {
      wide: { stage: { cx: 1200, cy: 560 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 615 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        climb: { x: 1200, y: 510, z: 1.06 },
        summit: { x: 1200, y: 475, z: 1.03 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        climb: { x: 1200, y: 555, z: 1.05 },
        summit: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        walk: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pts: makePathNodes(),
        leaves: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        walk: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pts: makePathNodes(),
        leaves: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.leaves.length - 1; i >= 0; i--) {
        const lf = W.leaves[i];
        lf.x += lf.vx * dt;
        lf.y += lf.vy * dt;
        lf.life -= dt / 2000;
        if (lf.life <= 0) W.leaves.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#fbedbd';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(50, 20); g.lineTo(50, 74);
      g.moveTo(50, 46); g.lineTo(70, 38);
      g.moveTo(32, 42); g.lineTo(32, 74);
      g.moveTo(16, 78); g.quadraticCurveTo(50, 74, 86, 82);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const wk = ease.out(W.walk);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0f211b');
      sky.addColorStop(0.55, mixCol('#1d3d32', '#316954', wk));
      sky.addColorStop(1, '#142b22');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Tea mountain rounded terraces
        for (let r = 0; r < 5; r++) {
          g.fillStyle = r % 2 === 0 ? '#234f3d' : '#2c614b';
          g.beginPath();
          g.moveTo(260, 420 + r * 110);
          g.quadraticCurveTo(1200, 310 + r * 105, 2140, 440 + r * 110);
          g.lineTo(2140, camera.bottomEdge(1080)); g.lineTo(260, camera.bottomEdge(1080)); g.closePath(); g.fill();
        }

        // Summit pavilion ("点" top of 之!)
        const px = 1185, py = 265;
        if (wk > 0.65) {
          const glw = g.createRadialGradient(px, py, 10, px, py, 180);
          glw.addColorStop(0, `rgba(240,199,104,${((wk - 0.65) * 1.8).toFixed(3)})`);
          glw.addColorStop(1, 'rgba(240,199,104,0)');
          g.fillStyle = glw;
          g.beginPath(); g.arc(px, py, 180, 0, TAU); g.fill();
        }
        g.fillStyle = '#c94c38';
        g.beginPath();
        g.moveTo(px - 62, py); g.quadraticCurveTo(px, py - 44, px + 62, py);
        g.closePath(); g.fill();
        g.fillStyle = '#5c3c2a';
        g.fillRect(px - 36, py, 10, 38);
        g.fillRect(px + 26, py, 10, 38);

        // Zigzag flagstone path ("之" shape: top pavilion -> right turn -> left turn -> bottom-right sweep!)
        g.strokeStyle = mixCol('#7c8e82', '#f0c768', wk);
        g.lineWidth = 22;
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        g.moveTo(980, 395);
        g.lineTo(1395, 405);
        g.lineTo(960, 615);
        g.moveTo(860, 600);
        g.quadraticCurveTo(1180, 665, 1540, 760);
        g.stroke();

        // Lit stone lanterns along path
        const lamps = [
          { x: 1460, y: 735, at: 0.1 },
          { x: 1180, y: 655, at: 0.3 },
          { x: 970, y: 590, at: 0.5 },
          { x: 1375, y: 405, at: 0.72 },
        ];
        for (const lm of lamps) {
          const lit = clamp((wk - lm.at) / 0.22);
          g.fillStyle = mixCol('#4f5c56', '#fbedbd', lit);
          g.beginPath(); g.arc(lm.x, lm.y - 14, 11 + lit * 4, 0, TAU); g.fill();
        }

        for (const lf of W.leaves) {
          g.fillStyle = `rgba(154,230,148,${clamp(lf.life).toFixed(3)})`;
          g.beginPath(); g.ellipse(lf.x, lf.y, 10, 5, -0.4, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle-bone foot 止 stepping from line 一 -> Kaishu "之"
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
            inkColor: '#f4f7ee',
            ghostColor: 'rgba(240,199,104,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '之前', sub: '事情还没有开始的那一刻', badge: '先前' },
          { word: '之后', sub: '顺着脚步继续往后的时光', badge: '随后' },
          { word: '总而言之', sub: '把许多话收拢成最清楚的一句', badge: '归纳' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 540 : 640;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(19,38,32,0.92)';
          g.strokeStyle = 'rgba(240,199,104,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#c94c38';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f4f7ee';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 76px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f0c768';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,26,20,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '翠绿茶山缭绕着淡淡晨雾，一条弯弯折折的之字青石径通向山顶红亭。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sClimb',
        label: '折径',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('climb', 800, tk));
          ctx.mode('interact');
          ctx.hint('踏亮茶山之字径');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('踏亮茶山之字径', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.D5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('折径', '轻轻一点，顺着之字山径一步步踏亮路旁石灯，向山顶晴亭前往。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.walk = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.09);
        },
      },
      {
        id: 'sSummit',
        label: '登亭',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('summit', 800, tk));
          await ctx.caption('登亭', '折径石灯一路亮到峰顶，晨光洒满翠茗梯田，步步前行终达高处！', tk);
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
          await ctx.caption('成字', '甲骨文下面是出发线，上面是朝前迈进的脚丫，楷书化作弯折舒展的“之”。', tk);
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
            '之前：事情还没有开始的那一刻。',
            '之后：顺着脚步继续往后的时光。',
            '总而言之：把许多话收拢成最清楚的一句。',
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
          ctx.hint('轻点翠绿茶山，飘起清香嫩茶与暖金晨露');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.leaves.push({
                x: ev.world.x + (c.rand() - 0.5) * 36,
                y: ev.world.y + (c.rand() - 0.5) * 18,
                vx: (c.rand() - 0.5) * 0.05,
                vy: -0.05 - c.rand() * 0.04,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '山路弯弯也不怕，认准山顶一步步前往，每道转弯都有好风景。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
