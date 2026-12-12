// Top #24 Hanzi v2 Story: 说 (shuō) — 围炉夜话，娓娓道来
// Bespoke autumn-night hearthside tea chat with rising warm speech clouds on hanzi-runtime@2.0.0. Design card: hanzi/docs/top024_shuo.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'shuo',
  glyph: '说',
  pinyin: 'shuō',
  title: '围炉夜话，娓娓道来',
  subtitle: '秋夜围在暖炉旁，把心里甜甜的小故事轻轻“说”给朋友听。',
  tag: '汉字互动故事 · 常用第 24 字',
  meta: '九笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '形声字，言字旁表话语、兑字表音；围炉夜话为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_shuo.html',
  theme: {
    bg: '#1d1216',
    paper: '#fdf4e6',
    accent: '#f5a956',
    accentHi: '#ffebb8',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sTell', label: '开讲' },
    { id: 'sWarm', label: '畅谈' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['点', '横折提', '点', '撇', '竖', '横折', '横', '撇', '竖弯钩'],
    introCaption: '说一共九笔：先写左边的言字旁，再写右边的兑字。',
    doneCaption: '写好了！说，说话的说，传说的说。',
  },
  texts: [
    '围炉夜话，娓娓道来',
    '秋夜围在暖炉旁，把心里甜甜的小故事轻轻“说”给朋友听。',
    '汉字互动故事 · 常用第 24 字',
    '九笔规范描红 · 缣帛底板 · 建议开启声音',
    '形声字，言字旁表话语、兑字表音；围炉夜话为教学情景，书写依规范楷书。',
    '初见', '开讲', '畅谈', '成字', '写字', '词意', '余韵',
    '沏茶讲故事',
    '秋风渐凉，炭火茶炉上的陶壶咕嘟咕嘟冒着热气。',
    '轻轻点一盏暖茶，把心里的奇妙故事说给围坐的朋友听。',
    '话语像发光的金色云朵飘满小院，每个人都听得眉开眼笑。',
    '左边言字旁代表话语，右边兑字表音又带笑意，合成“说”。',
    '说一共九笔：先写左边的言字旁，再写右边的兑字。',
    '写好了！说，说话的说，传说的说。',
    '说话：把心里的想法清楚表达出来。',
    '传说：一代代口口相传的奇妙故事。',
    '听说：耳朵捕捉到的新鲜消息。',
    '温柔真诚地把心里话说出来，心与心就靠得更近。',
    '轻点炉火夜空，放飞发光的话语小云朵',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'studio');
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261224,
    layout: {
      wide: { hearth: { x: 1200, y: 615 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { hearth: { x: 1200, y: 685 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        tell: { x: 1200, y: 510, z: 1.06 },
        warm: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        tell: { x: 1200, y: 555, z: 1.05 },
        warm: { x: 1200, y: 525, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        glow: 0.25,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        bubbles: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        glow: 0.25,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        bubbles: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.bubbles.length - 1; i >= 0; i--) {
        const b = W.bubbles[i];
        b.y -= b.vy * dt;
        b.x += Math.sin(ctx.clock * 0.002 + b.ph) * 0.025 * dt;
        b.life -= dt / b.maxLife;
        if (b.life <= 0) W.bubbles.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffdf9c';
      g.lineWidth = 3.4;
      g.lineCap = 'round';
      // Left "讠" + Right "兑"
      g.beginPath();
      g.moveTo(22, 18); g.lineTo(30, 26);
      g.moveTo(12, 46); g.lineTo(28, 46); g.lineTo(28, 78); g.lineTo(38, 66);
      g.moveTo(48, 18); g.lineTo(54, 28);
      g.moveTo(74, 16); g.lineTo(66, 28);
      if (g.roundRect) g.roundRect(46, 36, 32, 22, 5);
      else g.rect(46, 36, 32, 22);
      g.moveTo(54, 60); g.quadraticCurveTo(48, 76, 36, 86);
      g.moveTo(66, 60); g.lineTo(66, 78); g.quadraticCurveTo(66, 86, 80, 86); g.lineTo(88, 86); g.lineTo(88, 76);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const hr = layout.hearth;

      // 1. Deep jujube-red autumn night courtyard
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#160d11');
      sky.addColorStop(0.58, mixCol('#2b171c', '#452221', W.glow));
      sky.addColorStop(1, '#1a0f12');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Warm charcoal hearth glow pool
        const rad = 240 + W.glow * 240;
        const hg = g.createRadialGradient(hr.x, hr.y - 20, 20, hr.x, hr.y - 20, rad);
        hg.addColorStop(0, `rgba(255,220,130,${(0.45 + W.glow * 0.42).toFixed(3)})`);
        hg.addColorStop(0.5, `rgba(235,132,60,${(0.18 + W.glow * 0.25).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(235,132,60,0)');
        g.fillStyle = hg;
        g.beginPath(); g.arc(hr.x, hr.y - 20, rad, 0, TAU); g.fill();

        // Low wooden tea table & ceramic brazier
        g.fillStyle = '#3b241d';
        g.beginPath();
        g.ellipse(hr.x, hr.y + 42, 240, 62, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#5c3324';
        g.beginPath();
        g.ellipse(hr.x, hr.y + 18, 86, 36, 0, 0, TAU);
        g.fill();
        // Glowing charcoal embers
        const flick = ctx.flags.reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.008);
        g.fillStyle = mixCol('#e05828', '#ffca5c', flick * W.glow);
        g.beginPath();
        g.ellipse(hr.x, hr.y + 8, 52, 18, 0, 0, TAU);
        g.fill();

        // Clay teapot & two steaming teacups
        g.fillStyle = '#8c4430';
        g.beginPath();
        g.ellipse(hr.x, hr.y - 32, 42, 34, 0, 0, TAU);
        g.fill();
        g.strokeStyle = '#c98055';
        g.lineWidth = 6;
        g.beginPath(); g.arc(hr.x + 40, hr.y - 34, 18, -1.2, 1.2); g.stroke();
        g.fillStyle = '#f5e8d0';
        g.fillRect(hr.x - 140, hr.y + 16, 34, 24);
        g.fillRect(hr.x + 106, hr.y + 16, 34, 24);

        // Two seated silhouettes chatting across the hearth
        for (const [ox, dir] of [[-260, 1], [260, -1]]) {
          g.fillStyle = '#241419';
          g.beginPath(); g.arc(hr.x + ox, hr.y - 78, 28, 0, TAU); g.fill();
          g.beginPath();
          g.moveTo(hr.x + ox - 42, hr.y + 78);
          g.quadraticCurveTo(hr.x + ox - 32, hr.y - 42, hr.x + ox, hr.y - 46);
          g.quadraticCurveTo(hr.x + ox + 36, hr.y - 42, hr.x + ox + 46, hr.y + 78);
          g.closePath();
          g.fill();
          // Warm acoustic speech ripples radiating between friends when talking
          if (W.glow > 0.4) {
            const a = clamp((W.glow - 0.4) / 0.6);
            for (let k = 0; k < 3; k++) {
              const r = 44 + k * 28 + (ctx.flags.reduceMotion ? 0 : ((clock * 0.04 + k * 24) % 45));
              g.strokeStyle = `rgba(255,220,130,${(a * (0.45 - k * 0.12)).toFixed(3)})`;
              g.lineWidth = 2.6;
              g.beginPath();
              g.arc(hr.x + ox + dir * 24, hr.y - 78, r, dir > 0 ? -0.6 : Math.PI - 0.6, dir > 0 ? 0.6 : Math.PI + 0.6);
              g.stroke();
            }
          }
        }

        // Rising luminous tea-steam & story bubbles
        for (const b of W.bubbles) {
          g.fillStyle = `rgba(255,236,184,${(clamp(b.life) * 0.55).toFixed(3)})`;
          g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill();
          g.strokeStyle = `rgba(255,244,214,${(clamp(b.life) * 0.85).toFixed(3)})`;
          g.lineWidth = 2;
          g.stroke();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Schematic "讠 + 兑" -> Kaishu "说"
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
            inkColor: '#fdf4e6',
            ghostColor: 'rgba(245,169,86,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '说话', sub: '把心里的想法清楚表达', badge: '表达' },
          { word: '传说', sub: '一代代口口相传的故事', badge: '故事' },
          { word: '听说', sub: '耳朵捕捉到的新鲜消息', badge: '耳闻' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(34,20,24,0.9)';
          g.strokeStyle = 'rgba(245,169,86,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#c45a32';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fdf4e6';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fdf4e6';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ffdc82';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(24,14,18,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.fire(0.4, 0.04);
          await ctx.caption('初见', '秋风渐凉，炭火茶炉上的陶壶咕嘟咕嘟冒着热气。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sTell',
        label: '开讲',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('tell', 800, tk));
          ctx.mode('interact');
          ctx.hint('沏茶讲故事');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('沏茶讲故事', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.G4, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('开讲', '轻轻点一盏暖茶，把心里的奇妙故事说给围坐的朋友听。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          for (let k = 0; k < 8; k++) {
            ctx.state.bubbles.push({
              x: ctx.layout.hearth.x + (ctx.rand() - 0.5) * 260,
              y: ctx.layout.hearth.y - 40 - ctx.rand() * 80,
              r: 12 + ctx.rand() * 18,
              vy: 0.04 + ctx.rand() * 0.04,
              ph: ctx.rand() * TAU,
              life: 1,
              maxLife: 2400,
            });
          }
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.1);
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.glow = lerp(0.25, 1, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sWarm',
        label: '畅谈',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('warm', 800, tk));
          await ctx.caption('畅谈', '话语像发光的金色云朵飘满小院，每个人都听得眉开眼笑。', tk);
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
          await ctx.caption('成字', '左边言字旁代表话语，右边兑字表音又带笑意，合成“说”。', tk);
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
            '说话：把心里的想法清楚表达出来。',
            '传说：一代代口口相传的奇妙故事。',
            '听说：耳朵捕捉到的新鲜消息。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 4) % RT.PENTA.length], 0.09, 1.2);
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
          ctx.hint('轻点炉火夜空，放飞发光的话语小云朵');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.bubbles.push({
              x: ev.world.x, y: ev.world.y,
              r: 14 + c.rand() * 18,
              vy: 0.045 + c.rand() * 0.03,
              ph: c.rand() * TAU,
              life: 1,
              maxLife: 2200,
            });
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '温柔真诚地把心里话说出来，心与心就靠得更近。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
