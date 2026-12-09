// Top #217 Hanzi v2 Story: 气 (qì) — 山谷云气，一呼一吸
// Bespoke Song-style celadon dawn mountain valley where warm sunrise breath lifts three layered
// vapor bands echoing the oracle-bone & seal glyph "气", flowing gently through misty pines.

export const meta = {
  id: 'qi',
  glyph: '气',
  pinyin: 'qì',
  title: '山谷云气，一呼一吸',
  subtitle: '清晨薄雾随日光缓缓升腾，三层云气在松岭间舒卷流动。',
  tag: '汉字互动故事 · 常用第 217 字',
  meta: '四笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '象形字，甲骨文与小篆以三道舒展横波象云气升腾之形；晨谷吐纳为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_qi.html',
  theme: {
    bg: '#101d24',
    paper: '#f7f3e6',
    accent: '#82d4c2',
    accentHi: '#d8fff4',
    cinnabar: '#c64b34',
    ink: '#1a2024',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sBreathe', label: '吐纳' },
    { id: 'sFlow', label: '舒卷' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '横', '横', '横斜钩'],
    introCaption: '气一共四笔：先写短撇和上面两横，最后一笔横斜钩要写得舒展轻盈。',
    doneCaption: '写好了！气，节气的气，元气满满的气。',
  },
  texts: [
    '山谷云气，一呼一吸',
    '清晨薄雾随日光缓缓升腾，三层云气在松岭间舒卷流动。',
    '汉字互动故事 · 常用第 217 字',
    '四笔规范描红 · 宣纸米字格 · 建议开启声音',
    '象形字，甲骨文与小篆以三道舒展横波象云气升腾之形；晨谷吐纳为教学意境，书写依规范楷书。',
    '初见', '吐纳', '舒卷', '成字', '写字', '词意', '余韵',
    '深吸一口晨风唤起云气',
    '轻拂山谷让云气舒卷成波',
    '舒展三层云气',
    '破晓青绿山谷里，一泓温润山泉静静冒着轻烟，松枝沾满晨露。',
    '轻轻一点，像深呼吸一样迎着朝阳，看三层青白云气袅袅升起。',
    '三道云气随清风舒展回环，整座山谷都透出清爽通畅的生机！',
    '古字里的三道云纹就是流动的空气与云气，舒展收笔成了“气”。',
    '气一共四笔：先写短撇和上面两横，最后一笔横斜钩要写得舒展轻盈。',
    '写好了！气，节气的气，元气满满的气。',
    '节气：一年二十四节里天地气候的节拍。',
    '元气：身心饱满、神采奕奕的好状态。',
    '和气：轻声细语、让人舒心的温柔脾气。',
    '一呼一吸顺应天时，心静气顺，步步从容。',
    '轻点晨雾山谷，放飞一缕缕青白云气',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makePines(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 11 }, (_, i) => ({
      x: 340 + i * 172 + (r() - 0.5) * 48,
      h: 72 + r() * 64,
      w: 36 + r() * 24,
    }));
  }

  function drawVaporBand(g, cx, y, span, thick, phase, amp, alpha, hookTail) {
    if (alpha <= 0.01) return;
    g.save();
    g.globalAlpha = alpha;
    const grad = g.createLinearGradient(cx - span / 2, y, cx + span / 2, y);
    grad.addColorStop(0, 'rgba(216,255,244,0.08)');
    grad.addColorStop(0.22, 'rgba(216,255,244,0.88)');
    grad.addColorStop(0.75, 'rgba(130,212,194,0.92)');
    grad.addColorStop(1, 'rgba(248,243,230,0.2)');
    g.strokeStyle = grad;
    g.lineWidth = thick;
    g.lineCap = 'round';
    g.beginPath();
    const x0 = cx - span / 2;
    const x1 = cx + span / 2;
    g.moveTo(x0, y + Math.sin(phase) * amp);
    g.bezierCurveTo(
      lerp(x0, x1, 0.33), y - amp * 1.15 + Math.cos(phase) * amp * 0.5,
      lerp(x0, x1, 0.68), y + amp * 1.05 + Math.sin(phase + 1.1) * amp * 0.5,
      x1, hookTail ? y + 48 : y + Math.sin(phase + 2) * amp * 0.6
    );
    if (hookTail) {
      g.quadraticCurveTo(x1 + 48, y + 72, x1 + 68, y + 36);
    }
    g.stroke();
    g.restore();
  }

  return {
    ...meta,
    seed: 20261217,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 650 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 218 },
      },
      tall: {
        stage: { cx: 1200, cy: 700 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 510, z: 1.0 },
        breathe: { x: 1200, y: 495, z: 1.06 },
        flow: { x: 1200, y: 475, z: 1.02 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        breathe: { x: 1200, y: 540, z: 1.05 },
        flow: { x: 1200, y: 525, z: 1.01 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 540, z: 0.97 },
      },
    },
    createState() {
      return {
        lift: 0.08,
        flow: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pines: makePines(2171),
        wisps: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        lift: 0.08,
        flow: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pines: makePines(2171),
        wisps: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.wisps.length - 1; i >= 0; i--) {
        const w = W.wisps[i];
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.life -= dt / 2400;
        if (w.life <= 0) W.wisps.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const lift = clamp(W.lift);
      const fl = clamp(W.flow);
      const glow = clamp(lift * 0.55 + fl * 0.45);

      // 1. Dawn celadon-to-pearl gradient warming smoothly as breath rises
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#0e1c24', '#1d4350', glow));
      sky.addColorStop(0.55, mixCol('#1f3b44', '#4f8c8a', glow));
      sky.addColorStop(1, '#192a2e');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Soft pearl sunrise halo behind peaks
        const sunY = lerp(st.cy - 220, st.cy - 375, glow);
        const sun = g.createRadialGradient(st.cx, sunY, 16, st.cx, sunY, 390);
        sun.addColorStop(0, `rgba(255,248,224,${(0.32 + glow * 0.52).toFixed(3)})`);
        sun.addColorStop(0.5, `rgba(148,224,206,${(0.14 + glow * 0.24).toFixed(3)})`);
        sun.addColorStop(1, 'rgba(148,224,206,0)');
        g.fillStyle = sun;
        g.beginPath();
        g.arc(st.cx, sunY, 390, 0, TAU);
        g.fill();

        // Far Song ink-wash mountain peaks
        g.fillStyle = mixCol('#172c36', '#26535e', glow);
        g.beginPath();
        g.moveTo(180, st.cy + 40);
        g.quadraticCurveTo(560, st.cy - 310, 980, st.cy - 140);
        g.quadraticCurveTo(1460, st.cy - 350, 1960, st.cy - 120);
        g.lineTo(2220, st.cy + 40);
        g.closePath();
        g.fill();

        // Closer mountain valley ridges
        g.fillStyle = mixCol('#1e383f', '#2e6163', glow);
        g.beginPath();
        g.moveTo(180, st.cy + 50);
        g.quadraticCurveTo(640, st.cy - 135, 1180, st.cy - 45);
        g.quadraticCurveTo(1700, st.cy - 170, 2220, st.cy + 50);
        g.closePath();
        g.fill();

        // Pine silhouettes along ridge
        g.fillStyle = '#14262b';
        for (const p of W.pines) {
          g.beginPath();
          g.moveTo(p.x, st.cy - 8 - p.h);
          g.lineTo(p.x - p.w * 0.5, st.cy - 4);
          g.lineTo(p.x + p.w * 0.5, st.cy - 4);
          g.closePath();
          g.fill();
        }

        // Warm spring pool at valley floor radiating mist
        const pool = g.createRadialGradient(st.cx, st.cy + 36, 18, st.cx, st.cy + 36, 360);
        pool.addColorStop(0, 'rgba(196,246,238,0.68)');
        pool.addColorStop(0.55, 'rgba(92,168,166,0.34)');
        pool.addColorStop(1, 'rgba(25,42,46,0)');
        g.fillStyle = pool;
        g.beginPath();
        g.ellipse(st.cx, st.cy + 36, 350, 74, 0, 0, TAU);
        g.fill();

        // Three iconic floating celadon cloud-vapor ribbons echoing the 3 tiers of "气"!
        const breath = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0022) * (10 + fl * 12);
        const ph = ctx.flags.reduceMotion ? 0.5 : clock * 0.0018;
        const baseY = lerp(st.cy + 10, st.cy - 95, lift);
        drawVaporBand(g, st.cx - 34, baseY - 175 * lift + breath * 0.7, lerp(180, 420, lift), 14 + fl * 4, ph, 14 + fl * 8, 0.25 + lift * 0.72, false);
        drawVaporBand(g, st.cx + 12, baseY - 96 * lift - breath * 0.5, lerp(160, 390, lift), 13 + fl * 4, ph + 1.4, 12 + fl * 8, 0.2 + lift * 0.76, false);
        drawVaporBand(g, st.cx + 28, baseY - 12 * lift + breath * 0.9, lerp(210, 480, lift), 15 + fl * 5, ph + 2.6, 15 + fl * 10, 0.3 + lift * 0.7, fl > 0.25);

        // Breathing rhythm halo ring around center when interacting
        if (lift > 0.15) {
          const rBreath = 90 + (ctx.flags.reduceMotion ? 30 : (0.5 + 0.5 * Math.sin(clock * 0.0024)) * 75);
          g.strokeStyle = `rgba(216,255,244,${(0.18 + fl * 0.22).toFixed(3)})`;
          g.lineWidth = 2.4;
          g.beginPath();
          g.arc(st.cx, st.cy - 180, rBreath, 0, TAU);
          g.stroke();
        }

        // User-created drifting cloud wisps
        for (const w of W.wisps) {
          drawVaporBand(g, w.x, w.y, w.span, 9, w.ph + clock * 0.002, 10, clamp(w.life) * 0.85, false);
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(14,26,32,${(0.54 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan paper + Oracle-bone 3 horizontal vapor waves -> Small Seal -> Kaishu "气"
      if (W.plateAlpha > 0.01 || W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);

        if (W.plateAlpha > 0.01) drawWritingBoard(g, 'xuan', W.plateAlpha);

        if (W.sealAlpha > 0.01) {
          const stg = clamp(W.ancientStage);
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#25605f';
          g.lineWidth = 4.4;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Top rising cloud band
          g.beginPath();
          g.moveTo(22, lerp(30, 26, stg));
          g.quadraticCurveTo(50, lerp(18, 22, stg), 78, lerp(28, 24, stg));
          // Middle floating band
          g.moveTo(24, 50);
          g.quadraticCurveTo(50, lerp(44, 48, stg), 74, 48);
          // Bottom curving vapor tail (transitioning toward 横斜钩!)
          g.moveTo(20, 70);
          g.quadraticCurveTo(54, 64, 72, lerp(72, 82, stg));
          if (stg > 0.25) {
            g.quadraticCurveTo(84, 88, 86, 76);
          }
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#1a2024',
            ghostColor: 'rgba(138,74,28,0.2)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords banner
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '节气', sub: '一年二十四节里天地气候的节拍。', badge: '天时' },
          { word: '元气', sub: '身心饱满、神采奕奕的好状态。', badge: '充沛' },
          { word: '和气', sub: '轻声细语、让人舒心的温柔脾气。', badge: '温润' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(247,243,230,0.96)';
          g.strokeStyle = '#62b3a3';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#25605f';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f7f3e6';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#1a2024';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#25605f';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#d8fff4' : 'rgba(247,243,230,0.5)';
            g.font = `${on ? 600 : 400} 22px "Kaiti SC","STKaiti","KaiTi",serif`;
            g.fillText(it.word, (idx - 1) * 125, ch / 2 + 28);
          });
          g.restore();
        }
      }

      g.restore();
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.3, 0.028, 520);
          await ctx.caption('初见', '破晓青绿山谷里，一泓温润山泉静静冒着轻烟，松枝沾满晨露。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sBreathe',
        label: '吐纳',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('breathe', 800, tk));
          ctx.mode('interact');
          ctx.hint('深吸一口晨风唤起云气');
          let busy = false;
          let idleSince = ctx.clock;

          const inhale = async () => {
            if (busy || ctx.state.lift >= 0.99) return;
            busy = true;
            const from = ctx.state.lift;
            const to = clamp(from + 0.48, 0, 1);
            ctx.sound.wind(0.85, 0.04, 680);
            ctx.sound.bell(RT.PENTA[Math.min(9, 4 + Math.round(to * 4))], 0.08);
            await ctx.tween(540 * ctx.flags.motionScale, t => {
              ctx.state.lift = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('深吸一口晨风唤起云气', () => ctx.bg(inhale()));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') c.bg(inhale());
          };

          await ctx.caption('吐纳', '轻轻一点，像深呼吸一样迎着朝阳，看三层青白云气袅袅升起。', tk, 120);
          while (ctx.state.lift < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) await inhale();
          }
          ctx.state.lift = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sFlow',
        label: '舒卷',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('flow', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻拂山谷让云气舒卷成波');
          let flowed = false;
          const release = async () => {
            if (flowed) return;
            flowed = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.wind(1.1, 0.036, 760);
            ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
            await ctx.tween(760 * ctx.flags.motionScale, t => {
              ctx.state.flow = ease.out(t);
            }, tk);
          };

          ctx.action('舒展三层云气', () => ctx.bg(release()));
          this.onPointer = (c, ev) => { if (ev.type === 'down') c.bg(release()); };

          await ctx.caption('舒卷', '三道云气随清风舒展回环，整座山谷都透出清爽通畅的生机！', tk, 120);
          const t0 = ctx.clock;
          while (!flowed) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await release();
          }
          this.onPointer = null;
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(680 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t * 0.82;
            ctx.state.veil = t * 0.46;
            ctx.state.plateAlpha = ease.out(t);
            ctx.state.sealAlpha = ease.out(t);
            ctx.state.ancientStage = 0;
          }, tk);
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.09, 1.4);
          await ctx.caption('成字', '古字里的三道云纹就是流动的空气与云气，舒展收笔成了“气”。', tk);
          await ctx.tween(540 * ctx.flags.motionScale, t => {
            ctx.state.ancientStage = ease.inOut(t);
          }, tk);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.72);
          }, tk);
          await ctx.captionDone(tk);
          await ctx.tween(260 * ctx.flags.motionScale, t => { ctx.state.kaiAlpha = 1 - t; }, tk);
        },
      },
      { id: 'sWrite', label: '写字' },
      {
        id: 'sWords',
        label: '词意',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('words', 720, tk));
          await ctx.tween(480 * ctx.flags.motionScale, t => {
            ctx.writeStage.boardAlpha = 1 - t;
            ctx.writeStage.glyphAlpha = 1 - t;
            ctx.writeStage.stampProgress = 1 - t;
            ctx.state.plateAlpha = 1 - t;
            ctx.state.morphFade = lerp(0.82, 0.14, t);
            ctx.state.veil = lerp(0.46, 0.14, t);
          }, tk);
          const rows = [
            '节气：一年二十四节里天地气候的节拍。',
            '元气：身心饱满、神采奕奕的好状态。',
            '和气：轻声细语、让人舒心的温柔脾气。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.bell(RT.PENTA[(i * 2 + 4) % RT.PENTA.length], 0.08);
            await ctx.tween(320 * ctx.flags.motionScale, t => { ctx.state.wordFade = t; }, tk);
            await ctx.caption('词意', rows[i], tk, 200);
            await ctx.captionDone(tk);
            await ctx.tween(220 * ctx.flags.motionScale, t => { ctx.state.wordFade = 1 - t; }, tk);
          }
          ctx.state.wordIdx = -1;
        },
      },
      {
        id: 'sFinale',
        label: '余韵',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('finale', 820, tk));
          await ctx.tween(680 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.14, 0, t);
            ctx.state.morphFade = lerp(0.14, 0, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点晨雾山谷，放飞一缕缕青白云气');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.wisps.push({
              x: ev.world.x,
              y: ev.world.y,
              vx: 0.03 + c.rand() * 0.03,
              vy: -0.025 - c.rand() * 0.02,
              span: 130 + c.rand() * 110,
              ph: c.rand() * TAU,
              life: 1,
            });
            c.sound.wind(0.5, 0.025, 720);
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 3], 0.07);
          };
          await ctx.caption('余韵', '一呼一吸顺应天时，心静气顺，步步从容。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
