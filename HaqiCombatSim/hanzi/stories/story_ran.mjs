// Top #55 Hanzi v2 Story: 然 (rán) — 星谷篝火，照见自然
// Bespoke deep-indigo starry mountain meadow with four lively golden-amber bonfire flames on hanzi-runtime@2.0.0. Design card: hanzi/docs/top055_ran.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'ran',
  glyph: '然',
  pinyin: 'rán',
  title: '星谷篝火，照见自然',
  subtitle: '深蓝星夜的溪谷草甸上，四簇暖金火苗跃起，照见草木最本真的模样。',
  tag: '汉字互动故事 · 常用第 55 字',
  meta: '十二笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '会意兼声字，为“燃”本字，下方四点底即跳动火苗，后假借表“如此、自然”；星夜山谷篝火映照草木本真为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_ran.html',
  theme: {
    bg: '#121328',
    paper: '#f9f3e6',
    accent: '#ff9b42',
    accentHi: '#ffe5a8',
    cinnabar: '#d4472f',
    ink: '#1d1924',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sKindle', label: '跃焰' },
    { id: 'sNature', label: '本真' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['撇', '横撇', '点', '点', '横', '撇', '捺', '点', '点', '点', '点', '点'],
    introCaption: '然一共十二笔：先写左上四笔与右上犬字四笔，最后在底部写四点底跳动如火。',
    doneCaption: '写好了！然，自然的然，果然的然。',
  },
  texts: [
    '星谷篝火，照见自然',
    '深蓝星夜的溪谷草甸上，四簇暖金火苗跃起，照见草木最本真的模样。',
    '汉字互动故事 · 常用第 55 字',
    '十二笔规范描红 · 缣帛底板 · 建议开启声音',
    '会意兼声字，为“燃”本字，下方四点底即跳动火苗，后假借表“如此、自然”；星夜山谷篝火映照草木本真为教学意境，书写依规范楷书。',
    '初见', '跃焰', '本真', '成字', '写字', '词意', '余韵',
    '点起四簇暖金篝火',
    '满天繁星垂在静谧山谷，鹅卵石围成的柴堆旁长满了翠绿蕨草与松枝。',
    '轻轻一点，升起温暖明亮的四簇小火苗，照亮四周山野的草木。',
    '四簇琥珀火苗欢快跳动，映亮清溪与草叶，万物都显出最自在自然的模样！',
    '古字底下四点正是跳动的火焰，本为“燃”字，后来用来表示如此与“自然”的“然”。',
    '然一共十二笔：先写左上四笔与右上犬字四笔，最后在底部写四点底跳动如火。',
    '写好了！然，自然的然，果然的然。',
    '自然：山川草木本来最真实的模样。',
    '忽然：眨眼之间意想不到地发生了。',
    '果然：事情真的和猜想的一模一样。',
    '静下心看星光与草木生长，大自然处处藏着温暖奇妙的答案。',
    '轻点星夜草甸，升起温暖跳跃的篝火星萤',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'night');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 36 }, () => ({
      x: 340 + r() * 1720,
      y: 55 + r() * 380,
      rad: 1.2 + r() * 2.0,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261255,
    layout: {
      wide: { stage: { cx: 1200, cy: 610 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 655 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        kindle: { x: 1200, y: 510, z: 1.07 },
        nature: { x: 1200, y: 490, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        kindle: { x: 1200, y: 555, z: 1.05 },
        nature: { x: 1200, y: 535, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        fire: 0.08,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeStars(5501),
        embers: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        fire: 0.08,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeStars(5501),
        embers: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.embers.length - 1; i >= 0; i--) {
        const em = W.embers[i];
        em.x += em.vx * dt;
        em.y += em.vy * dt;
        em.life -= dt / 2000;
        if (em.life <= 0) W.embers.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffe5a8';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(32, 16); g.lineTo(16, 44); g.moveTo(30, 28); g.lineTo(44, 28); g.lineTo(22, 58);
      g.moveTo(52, 34); g.lineTo(82, 34); g.moveTo(64, 16); g.lineTo(48, 56); g.moveTo(66, 36); g.lineTo(86, 56);
      g.moveTo(22, 72); g.lineTo(16, 86);
      g.moveTo(40, 72); g.lineTo(42, 86);
      g.moveTo(60, 72); g.lineTo(62, 86);
      g.moveTo(78, 72); g.lineTo(84, 86);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const fr = ease.out(W.fire);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0c0d1f');
      sky.addColorStop(0.58, mixCol('#181b38', '#2a2448', fr));
      sky.addColorStop(1, '#142126');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      for (const s of W.stars) {
        const tw = ctx.flags.reduceMotion ? 0.7 : 0.35 + 0.65 * Math.sin(clock * 0.0026 + s.ph);
        g.fillStyle = `rgba(249,243,230,${(0.75 * tw).toFixed(3)})`;
        g.beginPath(); g.arc(s.x, s.y, s.rad, 0, TAU); g.fill();
      }

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Meadow valley illuminated progressively by campfire warmth
        g.fillStyle = mixCol('#162924', '#2e5942', fr);
        g.beginPath();
        g.moveTo(240, st.cy + 10);
        g.quadraticCurveTo(1200, st.cy - 45, 2160, st.cy + 10);
        g.lineTo(2160, camera.bottomEdge(1080)); g.lineTo(240, camera.bottomEdge(1080)); g.closePath(); g.fill();

        const halo = g.createRadialGradient(st.cx, st.cy - 55, 16, st.cx, st.cy - 55, 340);
        halo.addColorStop(0, `rgba(255,155,66,${(0.18 + fr * 0.55).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(255,155,66,0)');
        g.fillStyle = halo;
        g.beginPath(); g.arc(st.cx, st.cy - 55, 340, 0, TAU); g.fill();

        // Crossed firewood logs & river stone circle
        g.strokeStyle = '#6b4228';
        g.lineWidth = 18;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(st.cx - 115, st.cy + 25); g.lineTo(st.cx + 115, st.cy - 12);
        g.moveTo(st.cx - 115, st.cy - 12); g.lineTo(st.cx + 115, st.cy + 25);
        g.stroke();

        // Four dancing flame tongues echoing 灬 (the 4-dot fire base of 然)!
        const xs = [-96, -32, 32, 96];
        xs.forEach((dx, idx) => {
          const flk = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.009 + idx * 1.4) * 10 * fr;
          const fh = lerp(18, idx === 1 || idx === 2 ? 135 : 102, fr) + flk;
          g.fillStyle = '#ff9b42';
          g.beginPath();
          g.moveTo(st.cx + dx - 22, st.cy + 8);
          g.quadraticCurveTo(st.cx + dx, st.cy - fh, st.cx + dx + 22, st.cy + 8);
          g.closePath();
          g.fill();
          g.fillStyle = '#ffe5a8';
          g.beginPath();
          g.moveTo(st.cx + dx - 11, st.cy + 6);
          g.quadraticCurveTo(st.cx + dx, st.cy - fh * 0.62, st.cx + dx + 11, st.cy + 6);
          g.closePath();
          g.fill();
        });

        for (const em of W.embers) {
          g.fillStyle = `rgba(255,229,168,${clamp(em.life).toFixed(3)})`;
          g.beginPath(); g.arc(em.x, em.y, 4.8, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Upper components + 4-flame base 火/灬 -> Kaishu "然"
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
            inkColor: '#f9f3e6',
            ghostColor: 'rgba(255,155,66,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '自然', sub: '山川草木本来最真实的模样', badge: '天地' },
          { word: '忽然', sub: '眨眼之间意想不到地发生了', badge: '刹那' },
          { word: '果然', sub: '事情真的和猜想的一模一样', badge: '印证' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(18,19,40,0.92)';
          g.strokeStyle = 'rgba(255,155,66,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#d4472f';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f9f3e6';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ff9b42';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,11,24,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '满天繁星垂在静谧山谷，鹅卵石围成的柴堆旁长满了翠绿蕨草与松枝。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sKindle',
        label: '跃焰',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('kindle', 800, tk));
          ctx.mode('interact');
          ctx.hint('点起四簇暖金篝火');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('点起四簇暖金篝火', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('跃焰', '轻轻一点，升起温暖明亮的四簇小火苗，照亮四周山野的草木。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.fire = lerp(0.08, 1, ease.out(t));
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.09);
        },
      },
      {
        id: 'sNature',
        label: '本真',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('nature', 800, tk));
          await ctx.caption('本真', '四簇琥珀火苗欢快跳动，映亮清溪与草叶，万物都显出最自在自然的模样！', tk);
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
          await ctx.caption('成字', '古字底下四点正是跳动的火焰，本为“燃”字，后来用来表示如此与“自然”的“然”。', tk);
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
            '自然：山川草木本来最真实的模样。',
            '忽然：眨眼之间意想不到地发生了。',
            '果然：事情真的和猜想的一模一样。',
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
          ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
          ctx.mode('play');
          ctx.hint('轻点星夜草甸，升起温暖跳跃的篝火星萤');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.embers.push({
                x: ev.world.x + (c.rand() - 0.5) * 32,
                y: ev.world.y + (c.rand() - 0.5) * 18,
                vx: (c.rand() - 0.5) * 0.05,
                vy: -0.06 - c.rand() * 0.05,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '静下心看星光与草木生长，大自然处处藏着温暖奇妙的答案。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
