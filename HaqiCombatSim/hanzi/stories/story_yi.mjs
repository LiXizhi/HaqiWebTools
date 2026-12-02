// Top #2 Hanzi v2 Story: 一 (yī) — 开天辟地第一笔
// Bespoke ink-wash dawn horizon & sea world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top002_yi.md.

export const meta = {
  id: 'yi',
  glyph: '一',
  pinyin: 'yī',
  title: '开天辟地第一笔',
  subtitle: '一笔划开混沌，万物都从“一”开始。',
  tag: '汉字互动故事 · 常用第 2 字',
  meta: '单笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古字以一横记数；画开海天是艺术意境，书写依规范楷书。',
  output: 'hanzi/hanzi_yi.html',
  theme: {
    bg: '#080d18',
    paper: '#fff2cf',
    accent: '#f2ba59',
    accentHi: '#ffecc0',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sDraw', label: '划开' },
    { id: 'sDawn', label: '万物' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横'],
    introCaption: '一只有一笔：从左到右，稳稳写出一条长横。',
    doneCaption: '写好了！一，第一的一，一起的一。',
  },
  texts: [
    '开天辟地第一笔',
    '一笔划开混沌，万物都从“一”开始。',
    '汉字互动故事 · 常用第 2 字',
    '单笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古字以一横记数；画开海天是艺术意境，书写依规范楷书。',
    '初见', '划开', '万物', '成字', '写字', '词意', '余韵',
    '划开海天',
    '天和海连成一片墨雾，故事还没有第一笔。',
    '轻轻一笔从左向右，划开清朗的天与海。',
    '一道光分开了昼夜，山海和星辰都有了起点。',
    '从左到右稳稳一横，就是最先学会的“一”字。',
    '一只有一笔：从左到右，稳稳写出一条长横。',
    '写好了！一，第一的一，一起的一。',
    '一起：手拉手走在一条路上，有伴就不孤单。',
    '一心一意：把心收成一条直线，专心做好眼前事。',
    '第一：迈出最前面的那一步，就是新的开始。',
    '再长的路，再大的梦，都从勇敢的这一笔开始。',
    '轻点海面，荡开金色水纹',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeNebula(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 16 }, () => ({
      x: 420 + r() * 1560,
      y: 120 + r() * 760,
      rx: 120 + r() * 190,
      ry: 45 + r() * 90,
      ph: r() * TAU,
    }));
  }

  function makeStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 54 }, () => ({
      x: 340 + r() * 1720,
      y: 40 + r() * 440,
      rad: 0.9 + r() * 2.1,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261202,
    layout: {
      wide: {
        horizonY: 505,
        span: [640, 1760],
        gl: { cx: 1200, cy: 470, s: 3.4 },
        wordPos: { x: 1200, y: 450 },
      },
      tall: {
        horizonY: 540,
        span: [820, 1580],
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 500, z: 1.0 },
        draw: { x: 1200, y: 505, z: 1.04 },
        dawn: { x: 1200, y: 485, z: 1.0 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 540, z: 1.0 },
        draw: { x: 1200, y: 540, z: 1.04 },
        dawn: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        split: 0,
        dawn: 0,
        sunRise: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: [0],
        wordIdx: -1,
        wordFade: 0,
        nebula: makeNebula(201),
        stars: makeStars(202),
        ripples: [],
        birds: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        split: 0,
        dawn: 0,
        sunRise: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: [0],
        wordIdx: -1,
        wordFade: 0,
        nebula: makeNebula(201),
        stars: makeStars(202),
        ripples: [],
        birds: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.ripples.length - 1; i >= 0; i--) {
        const rp = W.ripples[i];
        rp.t += dt * 0.0011;
        if (rp.t >= 1) W.ripples.splice(i, 1);
      }
      for (let i = W.birds.length - 1; i >= 0; i--) {
        const b = W.birds[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.t += dt * 0.004;
        if (b.x > 2100) W.birds.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const hy = layout.horizonY;
      const [x0, x1] = layout.span;

      // 1. Sky above horizon & deep sea below horizon
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#070b14', '#162c4a', W.dawn));
      sky.addColorStop(0.52, mixCol('#0d1424', '#396082', W.dawn));
      sky.addColorStop(0.65, mixCol('#0b101d', '#e59a55', W.dawn * 0.92));
      sky.addColorStop(1, mixCol('#060910', '#18344c', W.dawn));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      // Primordial ink-wash clouds parting vertically as split increases
      const cloudVis = clamp(1 - W.dawn * 0.88);
      if (cloudVis > 0.02) {
        for (const c of W.nebula) {
          const drift = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0007 + c.ph) * 28;
          const push = (c.y < hy ? -1 : 1) * W.split * 130;
          g.fillStyle = `rgba(34,48,74,${(0.28 * cloudVis).toFixed(3)})`;
          g.beginPath();
          g.ellipse(c.x + drift, c.y + push, c.rx, c.ry, 0, 0, TAU);
          g.fill();
        }
      }

      // Upper stars
      for (const st of W.stars) {
        const tw = ctx.flags.reduceMotion ? 0.7 : 0.4 + 0.6 * Math.sin(clock * 0.002 + st.ph);
        const alpha = (0.35 + (1 - W.dawn * 0.55) * 0.55) * tw;
        g.fillStyle = `rgba(255,243,210,${alpha.toFixed(3)})`;
        g.beginPath();
        g.arc(st.x, st.y, st.rad, 0, TAU);
        g.fill();
      }

      // Rising golden dawn sun clipped above horizon
      if (W.sunRise > 0.01) {
        g.save();
        g.beginPath();
        g.rect(100, -100, 2200, hy + 100);
        g.clip();
        const sunY = lerp(hy + 75, hy - 58, ease.out(W.sunRise));
        const glow = g.createRadialGradient(1200, sunY, 20, 1200, sunY, 310);
        glow.addColorStop(0, `rgba(255,244,205,${(0.85 * W.sunRise).toFixed(3)})`);
        glow.addColorStop(0.45, `rgba(242,186,89,${(0.35 * W.sunRise).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(242,186,89,0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(1200, sunY, 310, 0, TAU); g.fill();

        g.fillStyle = '#fff3cf';
        g.beginPath(); g.arc(1200, sunY, 56, 0, TAU); g.fill();
        g.restore();
      }

      // Sea surface below horizon with shimmering golden reflection lines
      if (W.split > 0.02) {
        const sea = g.createLinearGradient(0, hy, 0, 1200);
        sea.addColorStop(0, mixCol('#101c2d', '#244866', W.dawn));
        sea.addColorStop(1, '#08101c');
        g.fillStyle = sea;
        g.globalAlpha = clamp(W.split * 1.1);
        g.fillRect(100, hy, 2200, 720);
        g.globalAlpha = 1;

        for (let i = 0; i < 14; i++) {
          const y = hy + 16 + i * 24;
          const w = (240 - i * 11) * (0.4 + 0.6 * W.dawn) * W.split;
          const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0022 + i * 0.9) * 14;
          g.strokeStyle = `rgba(255,226,158,${((0.52 - i * 0.03) * W.split).toFixed(3)})`;
          g.lineWidth = Math.max(1.2, 3.6 - i * 0.18);
          g.beginPath();
          g.moveTo(1200 - w + sway, y);
          g.lineTo(1200 + w + sway, y);
          g.stroke();
        }
      }

      // The radiant first horizontal line ("一") across horizon
      const lineRight = lerp(x0, x1, clamp(W.split));
      const pulse = ctx.flags.reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.004);
      if (W.split > 0.005) {
        g.save();
        g.shadowColor = '#f2ba59';
        g.shadowBlur = 18 + pulse * 14;
        g.strokeStyle = '#fff3d0';
        g.lineWidth = 6 + W.dawn * 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x0, hy);
        g.lineTo(lineRight, hy);
        g.stroke();
        g.restore();
      } else {
        // Breathing golden spark at left origin waiting to be drawn
        g.fillStyle = `rgba(255,232,168,${(0.45 + pulse * 0.45).toFixed(3)})`;
        g.beginPath();
        g.arc(x0, hy, 8 + pulse * 5, 0, TAU);
        g.fill();
      }

      // Flying seabirds in a line
      if (W.dawn > 0.25) {
        g.strokeStyle = 'rgba(255,244,218,0.85)';
        g.lineWidth = 2.6;
        for (let i = 0; i < 5; i++) {
          const bx = 760 + i * 76 + (ctx.flags.reduceMotion ? 0 : ((clock * 0.045) % 900) - 220);
          const by = hy - 145 - Math.abs(i - 2) * 10;
          const flap = ctx.flags.reduceMotion ? 5 : Math.sin(clock * 0.008 + i) * 7;
          g.beginPath();
          g.moveTo(bx - 12, by + flap);
          g.quadraticCurveTo(bx - 4, by - 6, bx, by);
          g.quadraticCurveTo(bx + 4, by - 6, bx + 12, by + flap);
          g.stroke();
        }
      }
      for (const b of W.birds) {
        const flap = Math.sin(b.t) * 7;
        g.strokeStyle = '#fff2cf';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(b.x - 13, b.y + flap);
        g.quadraticCurveTo(b.x - 4, b.y - 6, b.x, b.y);
        g.quadraticCurveTo(b.x + 4, b.y - 6, b.x + 13, b.y + flap);
        g.stroke();
      }

      // Interactive water ripples
      for (const rp of W.ripples) {
        const a = 1 - rp.t;
        g.strokeStyle = `rgba(255,232,175,${(a * 0.78).toFixed(3)})`;
        g.lineWidth = 2.6 * a + 0.8;
        g.beginPath();
        g.ellipse(rp.x, rp.y, 18 + rp.t * 165, 6 + rp.t * 34, 0, 0, TAU);
        g.stroke();
      }

      // sGlyph: Oracle counting bar -> Kaishu "一"
      if (W.oracleAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.oracleAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.oracleAlpha;
          g.strokeStyle = '#ffe5a6';
          g.lineWidth = 6.5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(12, 50);
          g.lineTo(88, 50);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fff3d4',
            ghostColor: 'rgba(242,186,89,0.22)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '一起', sub: '手拉手走在一条路上', badge: '同行' },
          { word: '一心一意', sub: '把心收成一条直线', badge: '专心' },
          { word: '第一', sub: '勇敢迈出最前面的一步', badge: '起点' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(12,24,42,0.88)';
          g.strokeStyle = 'rgba(242,186,89,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#c2402c';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff5e4';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff3d0';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f2ca80';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(8,13,24,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.5, 0.028, 420);
          await ctx.caption('初见', '天和海连成一片墨雾，故事还没有第一笔。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sDraw',
        label: '划开',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('draw', 750, tk));
          ctx.mode('interact');
          ctx.hint('划开海天');
          let done = false;
          let dragging = false;
          const finish = () => { done = true; };
          ctx.action('划开海天', finish);
          this.onPointer = (c, ev) => {
            const [x0, x1] = c.layout.span;
            if (ev.type === 'down') {
              dragging = true;
              const u = clamp((ev.world.x - x0) / Math.max(1, x1 - x0));
              c.state.split = Math.max(c.state.split, Math.max(0.25, u));
              c.sound.pluck(c.sound.NOTE.C4, 0.09, 1.0);
            } else if (ev.type === 'move' && dragging) {
              const u = clamp((ev.world.x - x0) / Math.max(1, x1 - x0));
              c.state.split = Math.max(c.state.split, u);
              if (c.state.split >= 0.85) finish();
            } else if (ev.type === 'up') {
              dragging = false;
              if (c.state.split >= 0.22) finish();
            }
          };
          await ctx.caption('划开', '轻轻一笔从左向右，划开清朗的天与海。', tk, 120);
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          const startSplit = ctx.state.split;
          ctx.sound.pluck(ctx.sound.NOTE.G4, 0.12, 1.4);
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.split = lerp(startSplit, 1, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sDawn',
        label: '万物',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('dawn', 900, tk));
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.11);
          ctx.sound.water(0.55, 0.04);
          await ctx.tween(1150 * ctx.flags.motionScale, t => {
            ctx.state.dawn = t;
            ctx.state.sunRise = ease.out(t);
          }, tk);
          await ctx.caption('万物', '一道光分开了昼夜，山海和星辰都有了起点。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(700 * ctx.flags.motionScale, t => {
            ctx.state.veil = t * 0.68;
            ctx.state.oracleAlpha = t;
          }, tk);
          await ctx.caption('成字', '从左到右稳稳一横，就是最先学会的“一”字。', tk);
          await ctx.tween(800 * ctx.flags.motionScale, t => {
            ctx.state.oracleAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            ctx.state.kaiProg[0] = ease.inOut(t);
          }, tk);
          await ctx.captionDone(tk);
          await ctx.tween(320 * ctx.flags.motionScale, t => {
            ctx.state.kaiAlpha = 1 - t;
          }, tk);
        },
      },
      {
        id: 'sWrite',
        label: '写字',
      },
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
            '一起：手拉手走在一条路上，有伴就不孤单。',
            '一心一意：把心收成一条直线，专心做好眼前事。',
            '第一：迈出最前面的那一步，就是新的开始。',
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
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点海面，荡开金色水纹');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            const hy = c.layout.horizonY;
            c.state.ripples.push({ x: ev.world.x, y: Math.max(hy + 18, ev.world.y), t: 0 });
            c.state.birds.push({ x: ev.world.x - 40, y: Math.min(hy - 40, ev.world.y), vx: 0.16, vy: -0.025, t: 0 });
            c.sound.water(0.35, 0.04);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 5) + 3], 0.08, 1.1);
          };
          await ctx.caption('余韵', '再长的路，再大的梦，都从勇敢的这一笔开始。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
