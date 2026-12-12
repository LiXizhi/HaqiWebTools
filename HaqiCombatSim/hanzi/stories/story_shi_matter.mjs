// Top #58 Hanzi v2 Story: 事 (shì) — 灯下展简，记事有条
// Bespoke pine-ink scholar's desk with celadon lamp, bamboo slips & upright brush recording items on hanzi-runtime@2.0.0. Design card: hanzi/docs/top058_shi_matter.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'shi_matter',
  glyph: '事',
  pinyin: 'shì',
  title: '灯下展简，记事有条',
  subtitle: '青瓷灯下铺开竹简，提稳毛笔把一件件事情记清做好！',
  tag: '汉字互动故事 · 常用第 58 字',
  meta: '八笔规范描红 · 竹简底板 · 建议开启声音',
  note: '会意字，甲骨文象手执简册旌旗记事治事之形，本义职事、事情；灯下展竹简提笔记录故事为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_shi_matter.html',
  theme: {
    bg: '#171e1b',
    paper: '#f7f1df',
    accent: '#e8b856',
    accentHi: '#fbedb8',
    cinnabar: '#c44b36',
    ink: '#1a1e1b',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sRecord', label: '记简' },
    { id: 'sOrder', label: '井然' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['横', '竖', '横折', '横', '横折', '横', '横', '竖钩'],
    introCaption: '事一共八笔：先写长横与扁口，再写横折与两横（中横伸出框外），最后一笔竖钩居中贯通。',
    doneCaption: '写好了！事，故事的事，事情的事。',
  },
  texts: [
    '灯下展简，记事有条',
    '青瓷灯下铺开竹简，提稳毛笔把一件件事情记清做好！',
    '汉字互动故事 · 常用第 58 字',
    '八笔规范描红 · 竹简底板 · 建议开启声音',
    '会意字，甲骨文象手执简册旌旗记事治事之形，本义职事、事情；灯下展竹简提笔记录故事为教学意境，书写依规范楷书。',
    '初见', '记简', '井然', '成字', '写字', '词意', '余韵',
    '展卷提笔记录竹简',
    '安静的书斋亮着温润青瓷灯，案上整齐铺开一卷竹简，毛笔正笔直悬立。',
    '轻轻一点，握稳毛笔在竹简上一笔笔写下今天要做的事情。',
    '竹简泛起温暖金墨光泽，一件件事情井井有条，心明手稳真可靠！',
    '甲骨文画着手握住竖直笔杆与简册记事，一竖贯通上下正是“事”。',
    '事一共八笔：先写长横与扁口，再写横折与两横（中横伸出框外），最后一笔竖钩居中贯通。',
    '写好了！事，故事的事，事情的事。',
    '故事：竹简与书页里讲不完的奇妙经历。',
    '事情：每天要认真对待、一件件做好的事。',
    '本事：靠勤学苦练攒下来的真本领。',
    '手握笔杆心有条理，认真做好手头每一件小事，就能练出大本事。',
    '轻点灯下书斋，飘起闪亮的金色墨星',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'studio');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261258,
    layout: {
      wide: { stage: { cx: 1200, cy: 540 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 595 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        record: { x: 1200, y: 500, z: 1.07 },
        order: { x: 1200, y: 490, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        record: { x: 1200, y: 545, z: 1.05 },
        order: { x: 1200, y: 535, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        ink: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        dots: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        ink: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        dots: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.dots.length - 1; i >= 0; i--) {
        const d = W.dots[i];
        d.y += d.vy * dt;
        d.life -= dt / 1900;
        if (d.life <= 0) W.dots.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#fbedb8';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(20, 26); g.lineTo(80, 26);
      g.rect(32, 34, 36, 14);
      g.moveTo(28, 56); g.lineTo(72, 56); g.lineTo(72, 74); g.lineTo(28, 74);
      g.moveTo(16, 65); g.lineTo(84, 65);
      g.moveTo(50, 12); g.lineTo(50, 88); g.lineTo(38, 82);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const ik = ease.out(W.ink);

      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, '#121815');
      bg.addColorStop(0.6, mixCol('#1f2a25', '#2a3b33', ik));
      bg.addColorStop(1, '#141b18');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Celadon oil lamp warm glow on left
        const lx = st.cx - 310, ly = st.cy - 45;
        const lg = g.createRadialGradient(lx, ly - 24, 10, lx, ly - 24, 290);
        lg.addColorStop(0, `rgba(232,184,86,${(0.45 + ik * 0.35).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(232,184,86,0)');
        g.fillStyle = lg;
        g.beginPath(); g.arc(lx, ly - 24, 290, 0, TAU); g.fill();
        g.fillStyle = '#7fa89b';
        g.beginPath(); g.ellipse(lx, ly + 22, 46, 20, 0, 0, TAU); g.fill();
        g.fillStyle = '#fbedb8';
        g.beginPath(); g.ellipse(lx, ly - 10, 9, 18, 0, 0, TAU); g.fill();

        // Unrolled bamboo slip mat on scholar's desk
        g.fillStyle = '#3a2a1e';
        camera.fillGround(g, st.cy + 85);
        const slips = 9;
        const sw = 44;
        const startX = st.cx - (slips * sw) / 2;
        for (let i = 0; i < slips; i++) {
          const sx = startX + i * sw;
          g.fillStyle = i % 2 === 0 ? '#d8be86' : '#cfb276';
          g.fillRect(sx + 2, st.cy - 95, sw - 5, 185);
          const lit = clamp((ik * 1.25 - i * 0.1) / 0.25);
          if (lit > 0.02) {
            g.strokeStyle = `rgba(36,28,20,${(0.85 * lit).toFixed(3)})`;
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(sx + sw * 0.5, st.cy - 65);
            g.lineTo(sx + sw * 0.5, st.cy - 65 + 125 * lit);
            g.stroke();
          }
        }
        // Silk binding cords across bamboo slips (echoing the horizontal strokes of 事!)
        g.strokeStyle = '#c44b36';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(startX - 12, st.cy - 68); g.lineTo(startX + slips * sw + 12, st.cy - 68);
        g.moveTo(startX - 12, st.cy + 62); g.lineTo(startX + slips * sw + 12, st.cy + 62);
        g.stroke();

        // Upright calligraphy brush gliding smoothly across the slips (the central spine of 事!)
        const bx = lerp(startX + 24, startX + (slips - 1) * sw, ik);
        const by = st.cy - 30;
        g.strokeStyle = '#6c442b';
        g.lineWidth = 12;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(bx, by - 185); g.lineTo(bx, by - 22); g.stroke();
        g.fillStyle = '#1a1e1b';
        g.beginPath();
        g.moveTo(bx - 9, by - 22); g.lineTo(bx + 9, by - 22); g.lineTo(bx, by + 12);
        g.closePath(); g.fill();

        for (const d of W.dots) {
          g.fillStyle = `rgba(251,237,184,${clamp(d.life).toFixed(3)})`;
          g.beginPath(); g.arc(d.x, d.y, 5.2, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle-bone hand 彐 holding upright brush/banner -> Kaishu "事"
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
            inkColor: '#f7f1df',
            ghostColor: 'rgba(232,184,86,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '故事', sub: '竹简与书页里讲不完的奇妙经历', badge: '见闻' },
          { word: '事情', sub: '每天要认真对待一件件做好的事', badge: '条理' },
          { word: '本事', sub: '靠勤学苦练攒下来的真本领', badge: '才干' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(23,30,27,0.92)';
          g.strokeStyle = 'rgba(232,184,86,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#c44b36';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f7f1df';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#e8b856';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,16,14,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '安静的书斋亮着温润青瓷灯，案上整齐铺开一卷竹简，毛笔正笔直悬立。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sRecord',
        label: '记简',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('record', 800, tk));
          ctx.mode('interact');
          ctx.hint('展卷提笔记录竹简');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('展卷提笔记录竹简', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.D5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('记简', '轻轻一点，握稳毛笔在竹简上一笔笔写下今天要做的事情。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.ink = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
        },
      },
      {
        id: 'sOrder',
        label: '井然',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('order', 800, tk));
          await ctx.caption('井然', '竹简泛起温暖金墨光泽，一件件事情井井有条，心明手稳真可靠！', tk);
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
          await ctx.caption('成字', '甲骨文画着手握住竖直笔杆与简册记事，一竖贯通上下正是“事”。', tk);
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
            '故事：竹简与书页里讲不完的奇妙经历。',
            '事情：每天要认真对待、一件件做好的事。',
            '本事：靠勤学苦练攒下来的真本领。',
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
          ctx.hint('轻点灯下书斋，飘起闪亮的金色墨星');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 4; k++) {
              c.state.dots.push({
                x: ev.world.x + (c.rand() - 0.5) * 34,
                y: ev.world.y + (c.rand() - 0.5) * 16,
                vy: -0.05 - c.rand() * 0.04,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '手握笔杆心有条理，认真做好手头每一件小事，就能练出大本事。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
