// Top #9 Hanzi v2 Story: 我 (wǒ) — 持戈照影，认识自己
// Bespoke obsidian-bronze mirror hall & inlaid gold ceremonial halberd on hanzi-runtime@2.0.0. Design card: hanzi/docs/top009_wo.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'wo',
  glyph: '我',
  pinyin: 'wǒ',
  title: '持戈照影，认识自己',
  subtitle: '擦亮铜镜看见挺拔的身影，大大方方介绍独一无二的“我”。',
  tag: '汉字互动故事 · 常用第 9 字',
  meta: '七笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '古字象古代长柄齿兵器，后假借为第一人称；铜镜照影为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_wo.html',
  theme: {
    bg: '#0e1318',
    paper: '#edf3f7',
    accent: '#f0be58',
    accentHi: '#ffe6a8',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sPolish', label: '擦镜' },
    { id: 'sShine', label: '照影' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['撇', '横', '竖钩', '提', '斜钩', '撇', '点'],
    introCaption: '我一共七笔：先写左边撇横竖钩提，再写右边斜钩撇和点。',
    doneCaption: '写好了！我，独一无二的我，我们的我。',
  },
  texts: [
    '持戈照影，认识自己',
    '擦亮铜镜看见挺拔的身影，大大方方介绍独一无二的“我”。',
    '汉字互动故事 · 常用第 9 字',
    '七笔规范描红 · 青砖拓片 · 建议开启声音',
    '古字象古代长柄齿兵器，后假借为第一人称；铜镜照影为教学联想，书写依规范楷书。',
    '初见', '擦镜', '照影', '成字', '写字', '词意', '余韵',
    '擦亮青铜古镜',
    '殿中立着一面古老的青铜镜，镜面蒙着一层淡淡的尘雾。',
    '轻轻拂去镜上的尘雾，看看镜子里挺拔的身影。',
    '错金花纹与清亮镜光一起亮起，站得直直的，这就是我。',
    '左边的三齿与右边的长戈交错，凝成端正有力的“我”字。',
    '我一共七笔：先写左边撇横竖钩提，再写右边斜钩撇和点。',
    '写好了！我，独一无二的我，我们的我。',
    '我们：把你和我都放进同一个温暖的圈。',
    '自我：认识自己的声音与模样。',
    '忘我：专心投入热爱的事，连时间都忘了。',
    '勇敢说出自己的名字，世界就多了一道独特的光。',
    '轻点铜镜，漾开错金星环',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'studio');
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261209,
    layout: {
      wide: {
        mirror: { cx: 1200, cy: 465, r: 210 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        mirror: { cx: 1200, cy: 525, r: 190 },
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        polish: { x: 1200, y: 470, z: 1.08 },
        shine: { x: 1200, y: 465, z: 1.04 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        polish: { x: 1200, y: 525, z: 1.06 },
        shine: { x: 1200, y: 525, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        clarity: 0.08,
        aura: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        rings: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        clarity: 0.08,
        aura: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        rings: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.rings.length - 1; i >= 0; i--) {
        W.rings[i].t += dt * 0.0014;
        if (W.rings[i].t >= 1) W.rings.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.oracleAlpha * opacity;
      g.strokeStyle = '#ffe29c';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      // Oracle 我: left vertical with 3 serrated teeth + right halberd shaft
      g.beginPath();
      g.moveTo(35, 18); g.lineTo(35, 84);
      g.moveTo(16, 26); g.lineTo(35, 32);
      g.moveTo(14, 48); g.lineTo(35, 50);
      g.moveTo(16, 70); g.lineTo(35, 66);
      g.moveTo(35, 48); g.lineTo(74, 48);
      g.moveTo(56, 14); g.quadraticCurveTo(64, 58, 84, 84);
      g.moveTo(74, 56); g.lineTo(52, 82);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const m = layout.mirror;

      // 1. Obsidian-bronze hall background
      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, '#0a0e13');
      bg.addColorStop(0.55, mixCol('#162328', '#22454a', W.aura));
      bg.addColorStop(1, '#0d1217');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Carved bronze mirror pedestal
        g.fillStyle = '#1b2b30';
        g.fillRect(m.cx - 125, m.cy + m.r - 12, 250, 36);
        g.fillStyle = '#131f24';
        g.fillRect(m.cx - 165, m.cy + m.r + 22, 330, 26);

        // Radiant inlaid-gold aura behind mirror
        const hg = g.createRadialGradient(m.cx, m.cy, m.r * 0.4, m.cx, m.cy, m.r * (1.7 + W.aura * 0.6));
        hg.addColorStop(0, `rgba(240,190,88,${(0.18 + W.aura * 0.42).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(240,190,88,0)');
        g.fillStyle = hg;
        g.beginPath(); g.arc(m.cx, m.cy, m.r * (1.7 + W.aura * 0.6), 0, TAU); g.fill();

        // Outer bronze ornate rim
        g.fillStyle = '#2c4c4f';
        g.beginPath(); g.arc(m.cx, m.cy, m.r + 22, 0, TAU); g.fill();
        g.strokeStyle = '#f0be58';
        g.lineWidth = 4;
        g.stroke();

        // Decorative bronze studs around rim
        for (let k = 0; k < 16; k++) {
          const ang = (k / 16) * TAU;
          g.fillStyle = '#e8c474';
          g.beginPath();
          g.arc(m.cx + Math.cos(ang) * (m.r + 11), m.cy + Math.sin(ang) * (m.r + 11), 3.4, 0, TAU);
          g.fill();
        }

        // Mirror silver surface
        const mg = g.createRadialGradient(m.cx - 40, m.cy - 45, 20, m.cx, m.cy, m.r);
        mg.addColorStop(0, mixCol('#38464d', '#eef6fa', W.clarity));
        mg.addColorStop(0.65, mixCol('#243137', '#8cb0b8', W.clarity));
        mg.addColorStop(1, mixCol('#162024', '#3d636b', W.clarity));
        g.fillStyle = mg;
        g.beginPath(); g.arc(m.cx, m.cy, m.r, 0, TAU); g.fill();

        // Inside mirror: proud upright child silhouette + ceremonial serrated halberd emblem
        g.save();
        g.beginPath(); g.arc(m.cx, m.cy, m.r - 4, 0, TAU); g.clip();

        // Upright silhouette revealed with clarity
        g.fillStyle = `rgba(18,32,38,${(0.2 + W.clarity * 0.65).toFixed(3)})`;
        g.beginPath();
        g.arc(m.cx - 26, m.cy - 44, 30, 0, TAU);
        g.fill();
        g.beginPath();
        g.moveTo(m.cx - 72, m.cy + 145);
        g.quadraticCurveTo(m.cx - 66, m.cy + 10, m.cx - 26, m.cy - 12);
        g.quadraticCurveTo(m.cx + 18, m.cy + 10, m.cx + 22, m.cy + 145);
        g.closePath();
        g.fill();

        // Ornate gold ceremonial serrated halberd beside silhouette (ancient origin of 我)
        g.strokeStyle = `rgba(240,190,88,${(0.28 + W.clarity * 0.72).toFixed(3)})`;
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(m.cx + 42, m.cy - 125);
        g.lineTo(m.cx + 62, m.cy + 135);
        // Three ceremonial teeth blades
        g.moveTo(m.cx + 46, m.cy - 88); g.lineTo(m.cx - 10, m.cy - 74);
        g.moveTo(m.cx + 50, m.cy - 42); g.lineTo(m.cx - 8, m.cy - 28);
        g.moveTo(m.cx + 54, m.cy + 6); g.lineTo(m.cx + 4, m.cy + 16);
        g.stroke();

        // Dust mist overlay fading as user polishes
        if (W.clarity < 0.98) {
          const dust = 1 - W.clarity;
          g.fillStyle = `rgba(38,48,54,${(dust * 0.74).toFixed(3)})`;
          g.fillRect(m.cx - m.r, m.cy - m.r, m.r * 2, m.r * 2);
          // Diagonal sheen band
          const sx = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.002) * 80;
          g.fillStyle = `rgba(255,244,210,${(0.14 * dust).toFixed(3)})`;
          g.fillRect(m.cx - 28 + sx, m.cy - m.r, 56, m.r * 2);
        }
        g.restore();

        // Inlaid-gold ripple rings on click
        for (const r of W.rings) {
          g.strokeStyle = `rgba(240,190,88,${((1 - r.t) * 0.85).toFixed(3)})`;
          g.lineWidth = 3 * (1 - r.t) + 1;
          g.beginPath();
          g.arc(r.x, r.y, 16 + r.t * 170, 0, TAU);
          g.stroke();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle serrated ceremonial weapon -> Kaishu "我"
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
            inkColor: '#edf3f7',
            ghostColor: 'rgba(240,190,88,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '我们', sub: '把你和我都放进温暖的圈', badge: '同行' },
          { word: '自我', sub: '认识自己的声音与模样', badge: '自信' },
          { word: '忘我', sub: '专心投入热爱的事', badge: '专注' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(16,26,32,0.9)';
          g.strokeStyle = 'rgba(240,190,88,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#2b5558';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#ffe6a8';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#edf3f7';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f0be58';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,18,22,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.02, 480);
          await ctx.caption('初见', '殿中立着一面古老的青铜镜，镜面蒙着一层淡淡的尘雾。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sPolish',
        label: '擦镜',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('polish', 800, tk));
          ctx.mode('interact');
          ctx.hint('擦亮青铜古镜');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('擦亮青铜古镜', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down' || ev.type === 'move') {
              c.state.clarity = Math.min(1, c.state.clarity + (ev.type === 'down' ? 0.45 : 0.06));
              if (ev.type === 'down') {
                c.state.rings.push({ x: ev.world.x, y: ev.world.y, t: 0 });
                c.sound.pluck(c.sound.NOTE.D4, 0.09, 1.0);
              }
              if (c.state.clarity >= 0.85) finish();
            } else if (ev.type === 'up' && c.state.clarity > 0.4) {
              finish();
            }
          };
          await ctx.caption('擦镜', '轻轻拂去镜上的尘雾，看看镜子里挺拔的身影。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          const fromC = ctx.state.clarity;
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.11);
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.clarity = lerp(fromC, 1, ease.out(t));
            ctx.state.aura = ease.out(t);
          }, tk);
        },
      },
      {
        id: 'sShine',
        label: '照影',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('shine', 800, tk));
          ctx.state.rings.push({ x: ctx.layout.mirror.cx, y: ctx.layout.mirror.cy, t: 0 });
          await ctx.caption('照影', '错金花纹与清亮镜光一起亮起，站得直直的，这就是我。', tk);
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
            ctx.state.oracleAlpha = t;
          }, tk);
          await ctx.caption('成字', '左边的三齿与右边的长戈交错，凝成端正有力的“我”字。', tk);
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
            '我们：把你和我都放进同一个温暖的圈。',
            '自我：认识自己的声音与模样。',
            '忘我：专心投入热爱的事，连时间都忘了。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 3) % RT.PENTA.length], 0.09, 1.2);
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
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点铜镜，漾开错金星环');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.rings.push({ x: ev.world.x, y: ev.world.y, t: 0 });
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 5) + 4], 0.08);
          };
          await ctx.caption('余韵', '勇敢说出自己的名字，世界就多了一道独特的光。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
