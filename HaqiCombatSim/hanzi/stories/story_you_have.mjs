// Top #8 Hanzi v2 Story: 有 (yǒu) — 掌心捧月，怀里珍藏
// Bespoke mid-autumn plum-indigo harvest courtyard on hanzi-runtime@2.0.0. Design card: hanzi/docs/top008_you_have.md.

export const meta = {
  id: 'you_have',
  glyph: '有',
  pinyin: 'yǒu',
  title: '掌心捧月，怀里珍藏',
  subtitle: '伸出双手捧起丰收与月光，把珍贵的东西收进心里，也分享给朋友。',
  tag: '汉字互动故事 · 常用第 8 字',
  meta: '六笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '古字从手持肉，楷书下部写作月；捧月藏果为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_you_have.html',
  theme: {
    bg: '#181124',
    paper: '#fff6df',
    accent: '#f5c767',
    accentHi: '#ffefc4',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sHold', label: '捧月' },
    { id: 'sShare', label: '丰盈' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['横', '撇', '竖', '横折钩', '横', '横'],
    introCaption: '有一共六笔：先写伸出的横和撇，再写怀里的月字。',
    doneCaption: '写好了！有，拥有的有，有趣的有。',
  },
  texts: [
    '掌心捧月，怀里珍藏',
    '伸出双手捧起丰收与月光，把珍贵的东西收进心里，也分享给朋友。',
    '汉字互动故事 · 常用第 8 字',
    '六笔规范描红 · 缣帛底板 · 建议开启声音',
    '古字从手持肉，楷书下部写作月；捧月藏果为教学联想，书写依规范楷书。',
    '初见', '捧月', '丰盈', '成字', '写字', '词意', '余韵',
    '伸手捧起月光',
    '中秋的桂花院里，一轮银月正缓缓落到庭前。',
    '轻轻伸出手，把这片温柔的月光和秋果稳稳捧住。',
    '手里捧着光，心里装着甜，满院桂花香都是你的宝藏。',
    '上面是一只张开的手，下面稳稳托住圆月，合起来就是“有”。',
    '有一共六笔：先写伸出的横和撇，再写怀里的月字。',
    '写好了！有，拥有的有，有趣的有。',
    '有趣：心里装满新鲜好玩的点子。',
    '朋友：手拉手一起分享快乐的伙伴。',
    '拥有：怀里稳稳捧着最珍贵的礼物。',
    '把拥有的温柔分给身边人，快乐就会越变越多。',
    '轻点桂花夜空，洒下金色桂花雨',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeBlossoms(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 32 }, () => ({
      x: 420 + r() * 1560,
      y: 80 + r() * 780,
      vx: -0.02 - r() * 0.035,
      vy: 0.015 + r() * 0.025,
      sz: 3 + r() * 4.5,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261208,
    layout: {
      wide: {
        moon: { x: 1200, y: 375, r: 96 },
        hands: { x: 1200, y: 605 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        moon: { x: 1200, y: 405, r: 88 },
        hands: { x: 1200, y: 660 },
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        hold: { x: 1200, y: 500, z: 1.06 },
        share: { x: 1200, y: 480, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        hold: { x: 1200, y: 545, z: 1.04 },
        share: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        cradle: 0,
        warmth: 0.15,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        blossoms: makeBlossoms(801),
        bursts: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        cradle: 0,
        warmth: 0.15,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        blossoms: makeBlossoms(801),
        bursts: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const spd = ctx.flags.reduceMotion ? 0.35 : 1;
      for (const b of W.blossoms) {
        b.x += b.vx * dt * spd;
        b.y += b.vy * dt * spd;
        if (b.x < 320) b.x = 2080;
        if (b.y > 960) { b.y = 60; b.x = 460 + ctx.rand() * 1500; }
      }
      for (let i = W.bursts.length - 1; i >= 0; i--) {
        const p = W.bursts[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.00018 * dt;
        p.life -= dt / p.maxLife;
        if (p.life <= 0) W.bursts.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const moon = layout.moon;
      const hands = layout.hands;

      // 1. Mid-autumn deep plum-indigo night sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#140d20', '#241738', W.warmth));
      sky.addColorStop(0.6, mixCol('#241838', '#422749', W.warmth));
      sky.addColorStop(1, mixCol('#181122', '#4a2926', W.warmth));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 0.85);
      // Courtyard pavilion roof eaves & osmanthus boughs
      g.fillStyle = '#1b1228';
      g.beginPath();
      g.moveTo(200, 1140);
      g.lineTo(200, 740);
      g.quadraticCurveTo(640, 700, 1200, 735);
      g.quadraticCurveTo(1760, 700, 2200, 740);
      g.lineTo(2200, 1140);
      g.closePath();
      g.fill();

      // Osmanthus tree canopy upper left & right
      g.fillStyle = '#251735';
      g.beginPath();
      g.arc(540, 220, 210, 0, TAU);
      g.arc(1870, 235, 195, 0, TAU);
      g.fill();
      g.restore();

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Floating harvest moon settling down into cupped hands
        const bob = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.002) * 8;
        const my = lerp(moon.y - 45, hands.y - 102, ease.inOut(W.cradle)) + bob * (1 - W.cradle * 0.6);
        const mx = moon.x;

        // Warm golden halo
        const haloR = moon.r * (2.4 + W.warmth * 1.1);
        const hg = g.createRadialGradient(mx, my, moon.r * 0.25, mx, my, haloR);
        hg.addColorStop(0, `rgba(255,246,216,${(0.55 + W.warmth * 0.3).toFixed(3)})`);
        hg.addColorStop(0.45, `rgba(245,199,103,${(0.2 + W.warmth * 0.26).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(245,199,103,0)');
        g.fillStyle = hg;
        g.beginPath(); g.arc(mx, my, haloR, 0, TAU); g.fill();

        // Moon disc with warm golden rim
        g.fillStyle = '#fff6df';
        g.beginPath(); g.arc(mx, my, moon.r, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(245,199,103,0.75)';
        g.lineWidth = 4;
        g.stroke();

        // Subtle autumn harvest fruit silhouettes glowing inside cradle when held
        if (W.warmth > 0.2) {
          const fa = clamp((W.warmth - 0.2) / 0.8);
          for (const [ox, oy, rad, col] of [[-195, 6, 26, '#e06b3c'], [195, 4, 28, '#f0a647'], [-138, 36, 20, '#f5c767'], [142, 34, 22, '#e07b42']]) {
            g.fillStyle = col;
            g.globalAlpha = sceneVis * fa;
            g.beginPath();
            g.arc(hands.x + ox, hands.y + oy, rad, 0, TAU);
            g.fill();
          }
          g.globalAlpha = sceneVis;
        }

        // Stylized cradling sleeves & open hands lifting toward the moon
        const lift = ease.out(W.cradle) * 32;
        const hy = hands.y - lift;
        g.strokeStyle = '#c96f3c';
        g.lineWidth = 14;
        g.lineCap = 'round';
        // Left arm & palm arc
        g.beginPath();
        g.moveTo(hands.x - 270, hy + 115);
        g.quadraticCurveTo(hands.x - 140, hy + 28, hands.x - 24, hy + 12);
        // Right arm & palm arc
        g.moveTo(hands.x + 270, hy + 115);
        g.quadraticCurveTo(hands.x + 140, hy + 28, hands.x + 24, hy + 12);
        g.stroke();

        // Golden ribbon cradle connecting palms
        g.strokeStyle = `rgba(255,232,168,${(0.35 + W.cradle * 0.6).toFixed(3)})`;
        g.lineWidth = 5;
        g.beginPath();
        g.arc(mx, my + 8, moon.r + 18, 0.18 * Math.PI, 0.82 * Math.PI);
        g.stroke();
        g.restore();
      }

      // Osmanthus golden blossoms
      for (const b of W.blossoms) {
        const tw = ctx.flags.reduceMotion ? 0.8 : 0.45 + 0.55 * Math.sin(clock * 0.003 + b.ph);
        g.fillStyle = `rgba(245,199,103,${(0.75 * tw).toFixed(3)})`;
        g.beginPath();
        g.arc(b.x, b.y, b.sz, 0, TAU);
        g.fill();
      }
      for (const p of W.bursts) {
        g.fillStyle = `rgba(255,234,170,${clamp(p.life).toFixed(3)})`;
        g.beginPath();
        g.arc(p.x, p.y, p.r * clamp(p.life), 0, TAU);
        g.fill();
      }

      // sGlyph: Oracle "又 (hand) + 肉 (meat)" -> Kaishu "有"
      if (W.oracleAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.oracleAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.oracleAlpha;
          g.strokeStyle = '#ffe5a8';
          g.lineWidth = 3.5;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Top "又" (3-finger hand reaching over)
          g.beginPath();
          g.moveTo(20, 26); g.lineTo(78, 26);
          g.moveTo(50, 12); g.quadraticCurveTo(36, 36, 18, 56);
          // Bottom "肉 / 月" held under hand
          g.moveTo(40, 44); g.lineTo(40, 86);
          g.moveTo(40, 44); g.quadraticCurveTo(68, 42, 68, 52); g.lineTo(68, 86);
          g.moveTo(42, 58); g.lineTo(66, 58);
          g.moveTo(42, 72); g.lineTo(66, 72);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fff5dc',
            ghostColor: 'rgba(245,199,103,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '有趣', sub: '心里装满新鲜好玩的点子', badge: '欢喜' },
          { word: '朋友', sub: '手拉手一起分享快乐的伙伴', badge: '同行' },
          { word: '拥有', sub: '怀里稳稳捧着最珍贵的礼物', badge: '珍藏' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(28,18,42,0.9)';
          g.strokeStyle = 'rgba(245,199,103,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#c96f3c';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff6df';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff6df';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f5c767';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(18,12,28,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 520);
          await ctx.caption('初见', '中秋的桂花院里，一轮银月正缓缓落到庭前。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sHold',
        label: '捧月',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('hold', 800, tk));
          ctx.mode('interact');
          ctx.hint('伸手捧起月光');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('伸手捧起月光', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.G4, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('捧月', '轻轻伸出手，把这片温柔的月光和秋果稳稳捧住。', tk, 120);
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.11);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.cradle = ease.out(t);
            ctx.state.warmth = lerp(0.15, 0.95, t);
          }, tk);
        },
      },
      {
        id: 'sShare',
        label: '丰盈',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('share', 800, tk));
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.4);
          await ctx.caption('丰盈', '手里捧着光，心里装着甜，满院桂花香都是你的宝藏。', tk);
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
          await ctx.caption('成字', '上面是一只张开的手，下面稳稳托住圆月，合起来就是“有”。', tk);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.oracleAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.68);
          }, tk);
          await ctx.captionDone(tk);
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
            '有趣：心里装满新鲜好玩的点子。',
            '朋友：手拉手一起分享快乐的伙伴。',
            '拥有：怀里稳稳捧着最珍贵的礼物。',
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
          ctx.hint('轻点桂花夜空，洒下金色桂花雨');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 10; k++) {
              const ang = c.rand() * TAU;
              const sp = 0.04 + c.rand() * 0.14;
              c.state.bursts.push({
                x: ev.world.x, y: ev.world.y,
                vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 0.05,
                r: 3 + c.rand() * 3.5, life: 1, maxLife: 1100 + c.rand() * 700,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '把拥有的温柔分给身边人，快乐就会越变越多。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
