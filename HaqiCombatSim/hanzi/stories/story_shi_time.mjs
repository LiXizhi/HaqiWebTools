// Top #25 Hanzi v2 Story: 时 (shí) — 沙漏流金，四季流转
// Bespoke indigo starlight observatory & golden hourglass turning seasons on hanzi-runtime@2.0.0. Design card: hanzi/docs/top025_shi_time.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'shi_time',
  glyph: '时',
  pinyin: 'shí',
  title: '沙漏流金，四季流转',
  subtitle: '翻转星穹沙漏，看金沙细细流淌，每一寸光阴都闪闪发光。',
  tag: '汉字互动故事 · 常用第 25 字',
  meta: '七笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '繁体从日寺声，简体作日寸喻一寸光阴；星穹沙漏为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_shi_time.html',
  theme: {
    bg: '#0b1224',
    paper: '#eef4fa',
    accent: '#f4c158',
    accentHi: '#ffebb3',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sFlip', label: '翻转' },
    { id: 'sCycle', label: '流转' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['竖', '横折', '横', '横', '横', '竖钩', '点'],
    introCaption: '时一共七笔：先写左边的日字旁，再写右边的寸字。',
    doneCaption: '写好了！时，时间的时，按时的时。',
  },
  texts: [
    '沙漏流金，四季流转',
    '翻转星穹沙漏，看金沙细细流淌，每一寸光阴都闪闪发光。',
    '汉字互动故事 · 常用第 25 字',
    '七笔规范描红 · 青砖拓片 · 建议开启声音',
    '繁体从日寺声，简体作日寸喻一寸光阴；星穹沙漏为教学意境，书写依规范楷书。',
    '初见', '翻转', '流转', '成字', '写字', '词意', '余韵',
    '翻转金色沙漏',
    '星穹塔里静静立着一座青铜沙漏，细金沙停在上层等待出发。',
    '轻轻翻转沙漏，看金色细沙一粒粒落下，启动时光的齿轮。',
    '日月轮转，星轨轻移，一寸光阴一寸金，每刻都在悄悄成长。',
    '左边明亮的日，右边一寸的寸，合起来就是珍贵的“时”。',
    '时一共七笔：先写左边的日字旁，再写右边的寸字。',
    '写好了！时，时间的时，按时的时。',
    '时间：一分一秒往前走的宝贵河流。',
    '小时：滴答走满一圈的一段时光。',
    '按时：守好约定、准时到达。',
    '珍惜眼前闪闪发亮的每一刻，时光会送你最好的礼物。',
    '轻点星穹，播撒金色光阴星沙',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'night');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 48 }, () => ({
      x: 340 + r() * 1720,
      y: 60 + r() * 780,
      rad: 1 + r() * 2.2,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261225,
    layout: {
      wide: { glass: { cx: 1200, cy: 470, h: 290, w: 150 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { glass: { cx: 1200, cy: 525, h: 270, w: 140 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        flip: { x: 1200, y: 475, z: 1.06 },
        cycle: { x: 1200, y: 470, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        flip: { x: 1200, y: 525, z: 1.05 },
        cycle: { x: 1200, y: 525, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        flipRot: 0,
        sandFlow: 0,
        orbitGlow: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeStars(2501),
        grains: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        flipRot: 0,
        sandFlow: 0,
        orbitGlow: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeStars(2501),
        grains: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.grains.length - 1; i >= 0; i--) {
        const p = W.grains[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt / 1500;
        if (p.life <= 0) W.grains.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffebb3';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      g.beginPath();
      if (g.roundRect) g.roundRect(14, 24, 24, 48, 6);
      else g.rect(14, 24, 24, 48);
      g.moveTo(16, 48); g.lineTo(36, 48);
      g.moveTo(46, 42); g.lineTo(88, 42);
      g.moveTo(72, 16); g.lineTo(72, 84); g.lineTo(60, 78);
      g.moveTo(50, 56); g.lineTo(58, 66);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const gls = layout.glass;

      // 1. Deep starlight observatory indigo sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#070c1a');
      sky.addColorStop(0.55, mixCol('#101d36', '#1e3556', W.orbitGlow));
      sky.addColorStop(1, '#091020');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      // Twinkling starfield
      for (const st of W.stars) {
        const tw = ctx.flags.reduceMotion ? 0.7 : 0.4 + 0.6 * Math.sin(clock * 0.0024 + st.ph);
        g.fillStyle = `rgba(220,238,255,${(0.75 * tw).toFixed(3)})`;
        g.beginPath(); g.arc(st.x, st.y, st.rad, 0, TAU); g.fill();
      }

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Rotating celestial sun & moon orbit rings behind hourglass
        const rot = ctx.flags.reduceMotion ? 0.4 : clock * 0.0004 * (1 + W.orbitGlow * 2);
        g.strokeStyle = `rgba(139,196,232,${(0.22 + W.orbitGlow * 0.35).toFixed(3)})`;
        g.lineWidth = 2;
        g.beginPath(); g.arc(gls.cx, gls.cy, 240, 0, TAU); g.stroke();
        g.beginPath(); g.arc(gls.cx, gls.cy, 310, 0, TAU); g.stroke();
        // Orbiting golden Sun & silver Moon
        const sunX = gls.cx + Math.cos(rot) * 240;
        const sunY = gls.cy + Math.sin(rot) * 240;
        const moonX = gls.cx + Math.cos(rot + Math.PI) * 240;
        const moonY = gls.cy + Math.sin(rot + Math.PI) * 240;
        g.fillStyle = '#ffda78';
        g.beginPath(); g.arc(sunX, sunY, 18, 0, TAU); g.fill();
        g.fillStyle = '#dceeff';
        g.beginPath(); g.arc(moonX, moonY, 14, 0, TAU); g.fill();

        // Bronze-framed hourglass rotating cleanly on flip
        g.save();
        g.translate(gls.cx, gls.cy);
        g.rotate(W.flipRot);
        const hw = gls.w / 2;
        const hh = gls.h / 2;

        // Glass bulbs outline
        g.fillStyle = 'rgba(180,218,246,0.14)';
        g.strokeStyle = 'rgba(216,236,255,0.68)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(-hw + 12, -hh + 12);
        g.quadraticCurveTo(-hw + 14, -18, -6, 0);
        g.quadraticCurveTo(-hw + 14, 18, -hw + 12, hh - 12);
        g.lineTo(hw - 12, hh - 12);
        g.quadraticCurveTo(hw - 14, 18, 6, 0);
        g.quadraticCurveTo(hw - 14, -18, hw - 12, -hh + 12);
        g.closePath();
        g.fill(); g.stroke();

        // Upper & lower golden sand piles
        const topRem = clamp(1 - W.sandFlow * 0.82);
        const botAmt = clamp(0.12 + W.sandFlow * 0.82);
        g.fillStyle = '#f4c158';
        // Top sand triangle
        g.beginPath();
        g.moveTo(-hw * 0.72 * topRem, -16 - (hh - 36) * topRem);
        g.lineTo(hw * 0.72 * topRem, -16 - (hh - 36) * topRem);
        g.lineTo(0, -4);
        g.closePath();
        g.fill();
        // Bottom sand mound
        g.beginPath();
        g.moveTo(-hw * 0.76, hh - 14);
        g.lineTo(hw * 0.76, hh - 14);
        g.lineTo(0, hh - 14 - (hh - 34) * botAmt);
        g.closePath();
        g.fill();
        // Fine streaming golden sand line
        if (W.sandFlow > 0.02) {
          g.strokeStyle = '#ffebb3';
          g.lineWidth = 3;
          g.beginPath(); g.moveTo(0, -4); g.lineTo(0, hh - 16); g.stroke();
        }

        // Bronze end-caps & pillars
        g.fillStyle = '#9c743c';
        g.fillRect(-hw - 8, -hh, gls.w + 16, 16);
        g.fillRect(-hw - 8, hh - 16, gls.w + 16, 16);
        g.fillStyle = '#735328';
        g.fillRect(-hw - 2, -hh + 16, 8, gls.h - 32);
        g.fillRect(hw - 6, -hh + 16, 8, gls.h - 32);
        g.restore();

        // Golden starlight sand bursts in finale
        for (const p of W.grains) {
          g.fillStyle = `rgba(255,232,162,${clamp(p.life).toFixed(3)})`;
          g.beginPath(); g.arc(p.x, p.y, p.r, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Schematic "日 + 寸" -> Kaishu "时"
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
            inkColor: '#eef4fa',
            ghostColor: 'rgba(244,193,88,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '时间', sub: '一分一秒往前走的河流', badge: '光阴' },
          { word: '小时', sub: '滴答走满一圈的时光', badge: '刻度' },
          { word: '按时', sub: '守好约定准时到达', badge: '守信' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(13,22,42,0.9)';
          g.strokeStyle = 'rgba(244,193,88,0.72)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#3b5d69';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#ffebb3';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#eef4fa';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f4c158';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(9,16,32,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '星穹塔里静静立着一座青铜沙漏，细金沙停在上层等待出发。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sFlip',
        label: '翻转',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('flip', 800, tk));
          ctx.mode('interact');
          ctx.hint('翻转金色沙漏');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('翻转金色沙漏', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.A4, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('翻转', '轻轻翻转沙漏，看金色细沙一粒粒落下，启动时光的齿轮。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(700 * ctx.flags.motionScale, t => {
            ctx.state.flipRot = lerp(0, Math.PI, ease.inOut(t));
          }, tk);
          ctx.state.flipRot = 0;
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.sandFlow = ease.out(t);
            ctx.state.orbitGlow = lerp(0.2, 1, t);
          }, tk);
        },
      },
      {
        id: 'sCycle',
        label: '流转',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('cycle', 800, tk));
          await ctx.caption('流转', '日月轮转，星轨轻移，一寸光阴一寸金，每刻都在悄悄成长。', tk);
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
          await ctx.caption('成字', '左边明亮的日，右边一寸的寸，合起来就是珍贵的“时”。', tk);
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
            '时间：一分一秒往前走的宝贵河流。',
            '小时：滴答走满一圈的一段时光。',
            '按时：守好约定、准时到达。',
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
          ctx.hint('轻点星穹，播撒金色光阴星沙');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 10; k++) {
              const ang = c.rand() * TAU;
              const sp = 0.03 + c.rand() * 0.1;
              c.state.grains.push({
                x: ev.world.x, y: ev.world.y,
                vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp + 0.04,
                r: 2.5 + c.rand() * 3,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 3], 0.07);
          };
          await ctx.caption('余韵', '珍惜眼前闪闪发亮的每一刻，时光会送你最好的礼物。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
