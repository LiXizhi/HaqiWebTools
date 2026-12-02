// Top #12 Hanzi v2 Story: 个 (gè) — 独枝翠竹，清脆一数
// Bespoke emerald bamboo ravine with morning dew droplets on hanzi-runtime@2.0.0. Design card: hanzi/docs/top012_ge.md.

export const meta = {
  id: 'ge',
  glyph: '个',
  pinyin: 'gè',
  title: '独枝翠竹，清脆一数',
  subtitle: '晨雾里一枝挺拔翠竹，滴答数清每一颗晶莹露珠。',
  tag: '汉字互动故事 · 常用第 12 字',
  meta: '三笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古字象半竹之形，与竹同源；摇落竹露计数为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_ge.html',
  theme: {
    bg: '#0b1c17',
    paper: '#ecfaef',
    accent: '#6fd18e',
    accentHi: '#d4f7dc',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sDew', label: '数露' },
    { id: 'sClear', label: '清朗' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '捺', '竖'],
    introCaption: '个一共三笔：先写上面的撇和捺，再写中间挺直的一竖。',
    doneCaption: '写好了！个，一个的个，个人的个。',
  },
  texts: [
    '独枝翠竹，清脆一数',
    '晨雾里一枝挺拔翠竹，滴答数清每一颗晶莹露珠。',
    '汉字互动故事 · 常用第 12 字',
    '三笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古字象半竹之形，与竹同源；摇落竹露计数为教学情景，书写依规范楷书。',
    '初见', '数露', '清朗', '成字', '写字', '词意', '余韵',
    '轻摇翠竹数露珠',
    '山涧晨雾还没散，一枝翠竹梢头挂着晶莹的露珠。',
    '轻轻碰一碰翠竹，听露珠一颗一颗清脆滴落。',
    '竹叶张成伞盖，竹干笔直向上，每一颗露珠都数得清清楚楚。',
    '两片竹叶合为人字冠，一节直竹立中央，就是一个“个”字。',
    '个一共三笔：先写上面的撇和捺，再写中间挺直的一竖。',
    '写好了！个，一个的个，个人的个。',
    '一个：最简单也最亲切的数量词。',
    '个人：独自闪亮的一个人。',
    '个个：每一颗露珠都同样晶莹。',
    '用心数清眼前的每一个瞬间，日子就格外清亮。',
    '轻点竹枝，摇落晶莹竹露听清音',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261212,
    layout: {
      wide: {
        bamboo: { x: 1200, topY: 295, baseY: 775 },
        gl: { cx: 1200, cy: 465, s: 3.4 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        bamboo: { x: 1200, topY: 325, baseY: 855 },
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        dew: { x: 1200, y: 500, z: 1.06 },
        clear: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        dew: { x: 1200, y: 545, z: 1.05 },
        clear: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        swayImpulse: 0,
        sunMist: 0.15,
        dewCount: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        drops: [],
        ripples: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        swayImpulse: 0,
        sunMist: 0.15,
        dewCount: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        drops: [],
        ripples: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const baseY = ctx.layout.bamboo.baseY;
      if (W.swayImpulse > 0) W.swayImpulse = Math.max(0, W.swayImpulse - dt * 0.0022);
      for (let i = W.drops.length - 1; i >= 0; i--) {
        const d = W.drops[i];
        d.y += d.vy * dt;
        d.vy += 0.0008 * dt;
        if (d.y >= baseY - 20) {
          W.ripples.push({ x: d.x, y: baseY - 12, t: 0 });
          W.drops.splice(i, 1);
        }
      }
      for (let i = W.ripples.length - 1; i >= 0; i--) {
        W.ripples[i].t += dt * 0.0016;
        if (W.ripples[i].t >= 1) W.ripples.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const bm = layout.bamboo;

      // 1. Emerald bamboo misty dawn sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#081612', '#14382c', W.sunMist));
      sky.addColorStop(0.6, mixCol('#122c23', '#275945', W.sunMist));
      sky.addColorStop(1, '#091511');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 0.78);
      // Distant pale bamboo silhouettes in background mist
      g.strokeStyle = 'rgba(72,135,102,0.22)';
      for (const [bx, w] of [[520, 12], [680, 9], [840, 14], [1560, 14], [1720, 10], [1890, 12]]) {
        g.lineWidth = w;
        g.beginPath();
        g.moveTo(bx, 1020);
        g.lineTo(bx + 18, 60);
        g.stroke();
      }
      g.restore();

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Clear brook pool at bottom
        const pool = g.createLinearGradient(0, bm.baseY - 40, 0, 1180);
        pool.addColorStop(0, 'rgba(30,68,55,0.68)');
        pool.addColorStop(1, '#081410');
        g.fillStyle = pool;
        g.fillRect(180, bm.baseY - 40, 2040, 440);

        // Main solo emerald bamboo stalk ("个" vertical stem + symmetrical crown leaves!)
        const bend = (ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.002) * 8)
          + Math.sin(W.swayImpulse * Math.PI * 4) * 26 * W.swayImpulse;
        const cx = bm.x;
        const tipX = cx + bend;
        const tipY = bm.topY;

        // Bamboo stalk segments
        g.strokeStyle = mixCol('#42945e', '#76d692', W.sunMist);
        g.lineWidth = 18;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(cx, bm.baseY);
        g.quadraticCurveTo(cx + bend * 0.35, lerp(bm.baseY, tipY, 0.5), tipX, tipY + 26);
        g.stroke();

        // Bamboo joints
        g.strokeStyle = '#d4f7dc';
        g.lineWidth = 4;
        for (const f of [0.28, 0.55, 0.8]) {
          const jy = lerp(bm.baseY, tipY + 26, f);
          const jx = cx + bend * f * f;
          g.beginPath(); g.moveTo(jx - 13, jy); g.lineTo(jx + 13, jy); g.stroke();
        }

        // Symmetrical left & right sweeping bamboo leaves forming "人" crown
        const drawLeaf = (side) => {
          g.save();
          g.translate(tipX, tipY + 12);
          g.fillStyle = side < 0 ? '#5bc27c' : '#74db94';
          g.beginPath();
          g.moveTo(0, -18);
          g.quadraticCurveTo(side * 95, 36, side * 185, 138);
          g.quadraticCurveTo(side * 86, 86, 0, 12);
          g.closePath();
          g.fill();
          // Leaf vein highlight
          g.strokeStyle = 'rgba(230,255,238,0.5)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(0, -4);
          g.quadraticCurveTo(side * 82, 48, side * 158, 118);
          g.stroke();
          g.restore();
        };
        drawLeaf(-1);
        drawLeaf(1);

        // Glowing morning dew droplets clinging to leaf tips
        const pulse = ctx.flags.reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.0045);
        for (const [dx, dy] of [[tipX - 155, tipY + 125], [tipX + 155, tipY + 125], [tipX, tipY - 8]]) {
          g.fillStyle = `rgba(235,252,245,${(0.75 + pulse * 0.25).toFixed(3)})`;
          g.beginPath(); g.arc(dx, dy, 8 + pulse * 2.5, 0, TAU); g.fill();
        }

        // Falling dew droplets & water ripples
        g.fillStyle = '#e8fff6';
        for (const d of W.drops) {
          g.beginPath(); g.ellipse(d.x, d.y, 6, 9, 0, 0, TAU); g.fill();
        }
        for (const rp of W.ripples) {
          g.strokeStyle = `rgba(212,247,220,${((1 - rp.t) * 0.85).toFixed(3)})`;
          g.lineWidth = 2.5 * (1 - rp.t) + 0.8;
          g.beginPath();
          g.ellipse(rp.x, rp.y, 16 + rp.t * 145, 5 + rp.t * 28, 0, 0, TAU);
          g.stroke();
        }
        g.restore();
      }

      // sGlyph: Oracle half-bamboo -> Kaishu "个"
      if (W.oracleAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.oracleAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.oracleAlpha;
          g.strokeStyle = '#c8f5d6';
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(50, 16); g.quadraticCurveTo(32, 38, 16, 54);
          g.moveTo(50, 16); g.quadraticCurveTo(68, 38, 84, 54);
          g.moveTo(50, 16); g.lineTo(50, 88);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#ecfaef',
            ghostColor: 'rgba(111,209,142,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '一个', sub: '最简单也最亲切的数量词', badge: '计数' },
          { word: '个人', sub: '独自闪亮的一个人', badge: '个体' },
          { word: '个个', sub: '每一颗露珠都同样晶莹', badge: '全部' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(12,30,24,0.9)';
          g.strokeStyle = 'rgba(111,209,142,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#3c8556';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#ecfaef';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#ecfaef';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#a0e8b7';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(9,22,18,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 620);
          await ctx.caption('初见', '山涧晨雾还没散，一枝翠竹梢头挂着晶莹的露珠。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sDew',
        label: '数露',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('dew', 800, tk));
          ctx.mode('interact');
          ctx.hint('轻摇翠竹数露珠');
          const shake = () => {
            ctx.state.dewCount++;
            ctx.state.swayImpulse = 1;
            const bm = ctx.layout.bamboo;
            const off = (ctx.state.dewCount % 2 === 0 ? 1 : -1) * 145;
            ctx.state.drops.push({ x: bm.x + off, y: bm.topY + 125, vy: 0.12 });
            ctx.sound.water(0.32, 0.05);
            ctx.sound.pluck(RT.PENTA[(ctx.state.dewCount + 2) % RT.PENTA.length], 0.1, 1.2);
          };
          ctx.action('轻摇翠竹数露珠', shake);
          this.onPointer = (c, ev) => { if (ev.type === 'down') shake(); };
          await ctx.caption('数露', '轻轻碰一碰翠竹，听露珠一颗一颗清脆滴落。', tk, 120);
          const t0 = ctx.clock;
          while (ctx.state.dewCount < 2) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) { shake(); shake(); }
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.sunMist = lerp(0.15, 0.95, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sClear',
        label: '清朗',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('clear', 800, tk));
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.caption('清朗', '竹叶张成伞盖，竹干笔直向上，每一颗露珠都数得清清楚楚。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(700 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t;
            ctx.state.veil = t * 0.68;
            ctx.state.oracleAlpha = t;
          }, tk);
          await ctx.caption('成字', '两片竹叶合为人字冠，一节直竹立中央，就是一个“个”字。', tk);
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.oracleAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.6);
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
            '一个：最简单也最亲切的数量词。',
            '个人：独自闪亮的一个人。',
            '个个：每一颗露珠都同样晶莹。',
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
          ctx.hint('轻点竹枝，摇落晶莹竹露听清音');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.swayImpulse = 0.85;
            c.state.drops.push({ x: ev.world.x, y: Math.min(c.layout.bamboo.baseY - 90, ev.world.y), vy: 0.14 });
            c.sound.water(0.32, 0.045);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '用心数清眼前的每一个瞬间，日子就格外清亮。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
