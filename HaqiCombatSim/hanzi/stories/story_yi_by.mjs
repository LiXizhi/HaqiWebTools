// Top #23 Hanzi v2 Story: 以 (yǐ) — 提锄耕作，用之有道
// Bespoke misty blue-gray terraced paddy & wooden water-gate irrigation on hanzi-runtime@2.0.0. Design card: hanzi/docs/top023_yi_by.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'yi_by',
  glyph: '以',
  pinyin: 'yǐ',
  title: '提锄耕作，用之有道',
  subtitle: '借一把好用的木工具，把山泉轻轻引到梯田每一株新秧旁。',
  tag: '汉字互动故事 · 常用第 23 字',
  meta: '四笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古字象人手用器具之形，本义为用；开木闸引水为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_yi_by.html',
  theme: {
    bg: '#162329',
    paper: '#f3f8f5',
    accent: '#8ad472',
    accentHi: '#dcf7cc',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sGate', label: '开闸' },
    { id: 'sFlow', label: '润田' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['竖提', '点', '撇', '点'],
    introCaption: '以一共四笔：第一笔竖提一气写成，再写点、撇和点。',
    doneCaption: '写好了！以，可以的以，以后的以。',
  },
  texts: [
    '提锄耕作，用之有道',
    '借一把好用的木工具，把山泉轻轻引到梯田每一株新秧旁。',
    '汉字互动故事 · 常用第 23 字',
    '四笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古字象人手用器具之形，本义为用；开木闸引水为教学情景，书写依规范楷书。',
    '初见', '开闸', '润田', '成字', '写字', '词意', '余韵',
    '抬起木闸引清泉',
    '春雨初晴，山腰木闸拦住清泉，下方的梯田正等着润水。',
    '借木杠轻轻抬起水闸，把清亮山泉引入层层梯田。',
    '水光镜面般铺满梯田，新秧喝饱清泉直起身来，好工具真管用。',
    '古字画着人手提着农具劳作，四笔舒展收成“以”字。',
    '以一共四笔：第一笔竖提一气写成，再写点、撇和点。',
    '写好了！以，可以的以，以后的以。',
    '可以：办法管用，放心去做吧。',
    '以后：顺着今天迈向未来的日子。',
    '以为：心里原本猜想的样子。',
    '善用好办法、好工具，就能把平凡日子种出绿意。',
    '轻点水田，荡开清波唤新秧长高',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'harvest');
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261223,
    layout: {
      wide: { gate: { x: 860, y: 450 }, tiers: [530, 625, 725], gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { gate: { x: 1020, y: 470 }, tiers: [575, 675, 780], gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        gate: { x: 1120, y: 495, z: 1.06 },
        flow: { x: 1230, y: 515, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        gate: { x: 1160, y: 535, z: 1.04 },
        flow: { x: 1200, y: 550, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        gateLift: 0,
        fill: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        ripples: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        gateLift: 0,
        fill: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        ripples: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.ripples.length - 1; i >= 0; i--) {
        W.ripples[i].t += dt * 0.0014;
        if (W.ripples[i].t >= 1) W.ripples.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.oracleAlpha * opacity;
      g.strokeStyle = '#dcf7cc';
      g.lineWidth = 3.6;
      g.lineCap = 'round';
      // Oracle 以: curved implement on left + standing person on right
      g.beginPath();
      g.moveTo(26, 26); g.lineTo(26, 66); g.lineTo(46, 52);
      g.arc(38, 28, 6, 0, TAU);
      g.moveTo(72, 22); g.quadraticCurveTo(68, 56, 44, 82);
      g.moveTo(64, 58); g.lineTo(84, 82);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const gt = layout.gate;
      const tiers = layout.tiers;

      // 1. Misty rain-washed slate sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#132026', '#1e3945', W.fill));
      sky.addColorStop(0.55, mixCol('#263d47', '#3f6c78', W.fill));
      sky.addColorStop(1, '#121d21');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Three curved water-filled rice terraces
        for (let i = 0; i < tiers.length; i++) {
          const ty = tiers[i];
          const lit = clamp(W.fill * 3 - i * 0.7);
          g.fillStyle = mixCol('#2b3b3d', '#4f8c9c', lit);
          g.beginPath();
          g.moveTo(220, ty + 140);
          g.lineTo(220, ty);
          g.quadraticCurveTo(1200, ty - 34, 2180, ty + 18);
          g.lineTo(2180, ty + 140);
          g.closePath();
          g.fill();
          // Terrace clay ridge lip
          g.strokeStyle = '#5c4938';
          g.lineWidth = 8;
          g.beginPath();
          g.moveTo(220, ty);
          g.quadraticCurveTo(1200, ty - 34, 2180, ty + 18);
          g.stroke();

          // Sprouting paddy shoots standing taller as water arrives
          const shH = lerp(14, 38, lit);
          g.strokeStyle = mixCol('#587d52', '#92e078', lit);
          g.lineWidth = 3.2;
          for (let sx = 460 + i * 35; sx < 1940; sx += 110) {
            const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0025 + sx) * 4;
            g.beginPath();
            g.moveTo(sx, ty + 32); g.lineTo(sx - 6 + sway, ty + 32 - shH);
            g.moveTo(sx, ty + 32); g.lineTo(sx + 6 + sway, ty + 32 - shH * 0.9);
            g.stroke();
          }
        }

        // Wooden sluice gate & lever on upper-left terrace
        const lift = ease.out(W.gateLift) * 62;
        g.fillStyle = '#734b2b';
        g.fillRect(gt.x - 42, gt.y - 45, 16, 130);
        g.fillRect(gt.x + 26, gt.y - 45, 16, 130);
        // Sliding wooden gate board
        g.fillStyle = '#ba8146';
        g.fillRect(gt.x - 28, gt.y - 6 - lift, 56, 72);
        g.strokeStyle = '#ebd0a2';
        g.lineWidth = 2.4;
        g.strokeRect(gt.x - 28, gt.y - 6 - lift, 56, 72);

        // Sparkling waterfall pouring beneath lifted gate
        if (W.gateLift > 0.08) {
          const wa = clamp(W.gateLift);
          const wf = g.createLinearGradient(gt.x, gt.y + 42, gt.x + 120, tiers[2]);
          wf.addColorStop(0, `rgba(218,248,255,${(0.85 * wa).toFixed(3)})`);
          wf.addColorStop(1, `rgba(120,210,235,${(0.28 * wa).toFixed(3)})`);
          g.strokeStyle = wf;
          g.lineWidth = 18 * wa;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(gt.x, gt.y + 52);
          g.quadraticCurveTo(gt.x + 75, tiers[0] + 25, gt.x + 150, tiers[1] + 20);
          g.stroke();
        }

        // Interactive water ripples
        for (const rp of W.ripples) {
          g.strokeStyle = `rgba(220,248,255,${((1 - rp.t) * 0.85).toFixed(3)})`;
          g.lineWidth = 2.5 * (1 - rp.t) + 0.8;
          g.beginPath();
          g.ellipse(rp.x, rp.y, 14 + rp.t * 140, 5 + rp.t * 28, 0, 0, TAU);
          g.stroke();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle tool-bearer -> Kaishu "以"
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
            inkColor: '#f3f8f5',
            ghostColor: 'rgba(138,212,114,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '可以', sub: '办法管用，放心去做吧', badge: '能够' },
          { word: '以后', sub: '顺着今天迈向未来的日子', badge: '时光' },
          { word: '以为', sub: '心里原本猜想的样子', badge: '思索' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(20,36,42,0.9)';
          g.strokeStyle = 'rgba(138,212,114,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#4c7682';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f3f8f5';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#f3f8f5';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#a8e694';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(18,30,36,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.water(0.45, 0.04);
          await ctx.caption('初见', '春雨初晴，山腰木闸拦住清泉，下方的梯田正等着润水。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGate',
        label: '开闸',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('gate', 800, tk));
          ctx.mode('interact');
          ctx.hint('抬起木闸引清泉');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('抬起木闸引清泉', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.stamp();
              finish();
            }
          };
          await ctx.caption('开闸', '借木杠轻轻抬起水闸，把清亮山泉引入层层梯田。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.water(0.65, 0.06);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.gateLift = ease.out(t);
            ctx.state.fill = ease.inOut(t);
          }, tk);
        },
      },
      {
        id: 'sFlow',
        label: '润田',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('flow', 800, tk));
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.1);
          await ctx.caption('润田', '水光镜面般铺满梯田，新秧喝饱清泉直起身来，好工具真管用。', tk);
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
          await ctx.caption('成字', '古字画着人手提着农具劳作，四笔舒展收成“以”字。', tk);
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
            '可以：办法管用，放心去做吧。',
            '以后：顺着今天迈向未来的日子。',
            '以为：心里原本猜想的样子。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 1) % RT.PENTA.length], 0.09, 1.2);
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
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点水田，荡开清波唤新秧长高');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.ripples.push({ x: ev.world.x, y: Math.max(c.layout.tiers[0] + 10, ev.world.y), t: 0 });
            c.sound.water(0.35, 0.045);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '善用好办法、好工具，就能把平凡日子种出绿意。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
