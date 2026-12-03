// Top #51 Hanzi v2 Story: 用 (yòng) — 汲水木桶，派上用场
// Bespoke sunlit courtyard stone well, windlass, banded cedar bucket & lush garden sprouts on hanzi-runtime@2.0.0. Design card: hanzi/docs/top051_yong.md.

export const meta = {
  id: 'yong',
  glyph: '用',
  pinyin: 'yòng',
  title: '汲水木桶，派上用场',
  subtitle: '转动小院古井辘轳，提起箍得结结实实的杉木桶，浇绿整片菜畦。',
  tag: '汉字互动故事 · 常用第 51 字',
  meta: '五笔规范描红 · 竹简底板 · 建议开启声音',
  note: '象形字，甲骨文象有桶箍与提梁的木桶器皿，造器物以备使用；古井提木桶汲水润圃为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_yong.html',
  theme: {
    bg: '#162620',
    paper: '#f6f2e4',
    accent: '#6fd4d6',
    accentHi: '#c4f5f2',
    cinnabar: '#c44d34',
    ink: '#1c211b',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sDraw', label: '汲水' },
    { id: 'sNourish', label: '润圃' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['撇', '横折钩', '横', '横', '竖'],
    introCaption: '用一共五笔：先写外框的竖撇和横折钩，再写里面两道短横，最后一竖居中贯通。',
    doneCaption: '写好了！用，有用的用，用心的用。',
  },
  texts: [
    '汲水木桶，派上用场',
    '转动小院古井辘轳，提起箍得结结实实的杉木桶，浇绿整片菜畦。',
    '汉字互动故事 · 常用第 51 字',
    '五笔规范描红 · 竹简底板 · 建议开启声音',
    '象形字，甲骨文象有桶箍与提梁的木桶器皿，造器物以备使用；古井提木桶汲水润圃为教学情景，书写依规范楷书。',
    '初见', '汲水', '润圃', '成字', '写字', '词意', '余韵',
    '摇起木桶汲水',
    '清晨阳光洒进青石小院，古井轱辘上挂着一只箍得结结实实的杉木桶。',
    '轻轻一点，摇动古井辘轳提起满桶清泉，去滋润井边的翠绿菜畦。',
    '晶莹井水顺着竹槽流进菜畦，嫩芽舒展叶片，好器物派上了大用场！',
    '甲骨文像箍着两道横箍、中间竖着提梁的木桶，造好器物就是拿来“用”。',
    '用一共五笔：先写外框的竖撇和横折钩，再写里面两道短横，最后一竖居中贯通。',
    '写好了！用，有用的用，用心的用。',
    '有用：关键时刻能帮上真忙。',
    '用心：把注意力稳稳放在一件事上。',
    '作用：每样事物发挥出来的本领。',
    '双手勤快、做事用心，小小的本领也能派上大大的用场！',
    '轻点晴空小院，洒下清亮水珠滋润新芽',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeSunMotes(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 24 }, () => ({
      x: 420 + r() * 1560,
      y: 90 + r() * 380,
      rad: 2 + r() * 3.5,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261251,
    layout: {
      wide: { stage: { cx: 1200, cy: 590 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 645 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        draw: { x: 1170, y: 490, z: 1.07 },
        nourish: { x: 1220, y: 495, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        draw: { x: 1180, y: 535, z: 1.06 },
        nourish: { x: 1210, y: 540, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        liftProg: 0,
        sproutGrow: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        motes: makeSunMotes(5101),
        drops: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        liftProg: 0,
        sproutGrow: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        motes: makeSunMotes(5101),
        drops: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.drops.length - 1; i >= 0; i--) {
        const d = W.drops[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.vy += 0.00018 * dt;
        d.life -= dt / 1650;
        if (d.life <= 0) W.drops.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;

      // 1. Fresh morning sage-courtyard sky with sunlit warmth
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#10211b');
      sky.addColorStop(0.55, mixCol('#1b382d', '#244b3c', W.sproutGrow));
      sky.addColorStop(1, '#203b2c');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      for (const m of W.motes) {
        const sh = ctx.flags.reduceMotion ? 0.55 : 0.3 + 0.7 * Math.sin(clock * 0.002 + m.ph);
        g.fillStyle = `rgba(246,242,228,${(0.32 * sh).toFixed(3)})`;
        g.beginPath(); g.arc(m.x, m.y, m.rad, 0, TAU); g.fill();
      }

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Slanting morning sunbeams from upper-right courtyard eaves
        const sunG = g.createRadialGradient(1780, 120, 40, 1780, 120, 920);
        sunG.addColorStop(0, 'rgba(255,245,198,0.34)');
        sunG.addColorStop(0.55, 'rgba(111,212,214,0.08)');
        sunG.addColorStop(1, 'rgba(111,212,214,0)');
        g.fillStyle = sunG;
        g.beginPath(); g.arc(1780, 120, 920, 0, TAU); g.fill();

        // Courtyard garden wall & bamboo silhouettes in background
        g.fillStyle = '#243f34';
        g.fillRect(260, 470, 1880, 145);
        g.fillStyle = '#1b3128';
        g.fillRect(240, 458, 1920, 16);

        // Swaying courtyard bamboo stalks at left
        const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0018) * 8;
        g.strokeStyle = '#386b52';
        g.lineWidth = 6;
        for (const bx of [540, 590, 635]) {
          g.beginPath();
          g.moveTo(bx, 610);
          g.quadraticCurveTo(bx + sway * 0.5, 410, bx + sway, 240);
          g.stroke();
        }

        // Courtyard flagstone & garden earth floor
        g.fillStyle = '#283d30';
        g.fillRect(240, 610, 1920, 470);

        // Right-side vegetable garden beds ("翠绿菜畦")
        const bedX = st.cx + 95;
        const bedY = st.cy + 58;
        g.fillStyle = mixCol('#4a3a2a', '#3d3324', W.sproutGrow);
        g.beginPath();
        g.moveTo(bedX, bedY);
        g.lineTo(bedX + 470, bedY);
        g.lineTo(bedX + 540, bedY + 175);
        g.lineTo(bedX - 25, bedY + 175);
        g.closePath();
        g.fill();
        g.strokeStyle = '#6c5840';
        g.lineWidth = 5;
        g.stroke();

        // Irrigated water furrow shimmering inside the vegetable bed
        if (W.sproutGrow > 0.05) {
          g.fillStyle = `rgba(111,212,214,${(0.55 * W.sproutGrow).toFixed(3)})`;
          g.fillRect(bedX + 18, bedY + 52, 465 * W.sproutGrow, 16);
          g.fillRect(bedX + 8, bedY + 118, 485 * W.sproutGrow, 18);
        }

        // Six courtyard sprouts perking up lushly when watered
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            const sx = bedX + 85 + c * 150 + r * 14;
            const sy = bedY + 46 + r * 68;
            const h = lerp(16, 44, W.sproutGrow);
            const spread = lerp(10, 26, W.sproutGrow);
            g.strokeStyle = mixCol('#6da362', '#8cf081', W.sproutGrow);
            g.fillStyle = mixCol('#588c51', '#69db6e', W.sproutGrow);
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(sx, sy);
            g.lineTo(sx, sy - h * 0.55);
            g.stroke();
            g.beginPath();
            g.ellipse(sx - spread * 0.55, sy - h * 0.72, spread * 0.62, 10, -0.45, 0, TAU);
            g.ellipse(sx + spread * 0.55, sy - h * 0.72, spread * 0.62, 10, 0.45, 0, TAU);
            g.fill();
          }
        }

        // Center-left ancient stone well & timber windlass frame
        const wellX = st.cx - 145;
        const wellY = st.cy + 72;

        // Timber windlass posts & small tiled canopy
        g.fillStyle = '#6e492d';
        g.fillRect(wellX - 118, wellY - 290, 18, 265);
        g.fillRect(wellX + 100, wellY - 290, 18, 265);
        g.fillStyle = '#2d473e';
        g.beginPath();
        g.moveTo(wellX - 155, wellY - 280);
        g.quadraticCurveTo(wellX, wellY - 355, wellX + 155, wellY - 280);
        g.closePath();
        g.fill();
        g.strokeStyle = '#bfa066';
        g.lineWidth = 3.5;
        g.stroke();

        // Rotating wooden windlass roller & crank
        const axleY = wellY - 225;
        g.strokeStyle = '#d8be8b';
        g.lineWidth = 8;
        g.beginPath(); g.moveTo(wellX - 118, axleY); g.lineTo(wellX + 128, axleY); g.stroke();
        g.fillStyle = '#9c6c41';
        g.fillRect(wellX - 56, axleY - 18, 112, 36);
        const ang = W.liftProg * TAU * 1.5;
        const hx = wellX + 128 + Math.cos(ang) * 34;
        const hy = axleY + Math.sin(ang) * 34;
        g.strokeStyle = '#e6d3a4';
        g.lineWidth = 6;
        g.beginPath(); g.moveTo(wellX + 128, axleY); g.lineTo(hx, hy); g.stroke();

        // Rope descending to the cedar bucket
        const bucketY = lerp(wellY - 35, wellY - 138, W.liftProg);
        g.strokeStyle = '#d8c396';
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(wellX, axleY + 16); g.lineTo(wellX, bucketY - 52); g.stroke();

        // Bespoke banded cedar bucket (echoing the exact glyph structure of 用!)
        const bx = wellX;
        const by = bucketY;
        // Water glow around brimming bucket
        if (W.liftProg > 0.15) {
          const wg = g.createRadialGradient(bx, by - 10, 10, bx, by - 10, 115);
          wg.addColorStop(0, `rgba(111,212,214,${(0.45 * W.liftProg).toFixed(3)})`);
          wg.addColorStop(1, 'rgba(111,212,214,0)');
          g.fillStyle = wg;
          g.beginPath(); g.arc(bx, by - 10, 115, 0, TAU); g.fill();
        }

        // Bucket body (curved outer staves + two horizontal hoops + central vertical handle stave)
        g.fillStyle = '#b87b45';
        g.beginPath();
        g.moveTo(bx - 42, by - 36);
        g.lineTo(bx + 42, by - 36);
        g.lineTo(bx + 36, by + 44);
        g.lineTo(bx - 36, by + 44);
        g.closePath();
        g.fill();
        g.strokeStyle = '#633c1d';
        g.lineWidth = 4;
        g.stroke();

        // Clear sparkling well water brimming at top of bucket
        g.fillStyle = mixCol('#387c82', '#7ef0f2', W.liftProg);
        g.beginPath(); g.ellipse(bx, by - 36, 40, 10, 0, 0, TAU); g.fill();

        // Two horizontal barrel hoops & central vertical handle-frame (matching 用!)
        g.strokeStyle = '#f6d58e';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(bx - 40, by - 10); g.lineTo(bx + 40, by - 10);
        g.moveTo(bx - 38, by + 18); g.lineTo(bx + 38, by + 18);
        g.moveTo(bx, by - 54); g.lineTo(bx, by + 42);
        g.moveTo(bx - 42, by - 36); g.quadraticCurveTo(bx, by - 62, bx + 42, by - 36);
        g.stroke();

        // Octagonal carved bluestone well curb in foreground lower half
        g.fillStyle = '#6c7c78';
        g.fillRect(wellX - 128, wellY - 26, 256, 86);
        g.fillStyle = '#8fa19c';
        g.fillRect(wellX - 138, wellY - 36, 276, 20);
        g.strokeStyle = '#43524f';
        g.lineWidth = 3;
        g.strokeRect(wellX - 128, wellY - 16, 256, 76);

        // Bamboo water chute & sparkling water stream from well to garden bed
        g.strokeStyle = '#8cb56e';
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(wellX + 86, wellY - 48);
        g.lineTo(bedX + 32, bedY + 38);
        g.stroke();

        if (W.liftProg > 0.35) {
          const flow = clamp((W.liftProg - 0.35) / 0.65);
          g.strokeStyle = `rgba(196,245,242,${(0.85 * flow).toFixed(3)})`;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(bx + 34, by - 30);
          g.quadraticCurveTo(wellX + 76, wellY - 78, wellX + 92, wellY - 46);
          g.lineTo(bedX + 34, bedY + 38);
          g.stroke();
        }

        // Interactive sparkling water drops
        for (const d of W.drops) {
          g.save();
          g.globalAlpha = clamp(d.life) * sceneVis;
          g.fillStyle = '#c4f5f2';
          g.beginPath();
          g.moveTo(d.x, d.y - 10);
          g.quadraticCurveTo(d.x + 8, d.y + 4, d.x, d.y + 10);
          g.quadraticCurveTo(d.x - 8, d.y + 4, d.x, d.y - 10);
          g.fill();
          g.restore();
        }

        g.restore();
      }

      // sGlyph: Oracle-bone wooden bucket with hoops & handle -> Kaishu "用"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#c4f5f2';
          g.lineWidth = 3.8;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          // Outer wooden bucket staves
          g.moveTo(27, 22); g.quadraticCurveTo(26, 62, 18, 82);
          g.moveTo(27, 22); g.lineTo(73, 22); g.lineTo(73, 80); g.quadraticCurveTo(73, 86, 63, 80);
          // Two horizontal barrel hoops
          g.moveTo(27, 41); g.lineTo(73, 41);
          g.moveTo(25, 59); g.lineTo(73, 59);
          // Central vertical lifting beam piercing top-to-bottom
          g.moveTo(50, 12); g.lineTo(50, 82);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#f6f2e4',
            ghostColor: 'rgba(111,212,214,0.28)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '有用', sub: '关键时刻能帮上真忙', badge: '得力' },
          { word: '用心', sub: '把注意力稳稳放在一件事上', badge: '专注' },
          { word: '作用', sub: '每样事物发挥出来的本领', badge: '本领' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(18,35,29,0.93)';
          g.strokeStyle = 'rgba(111,212,214,0.76)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#c44d34';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f6f2e4';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#f6f2e4';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#6fd4d6';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(14,28,22,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.07);
          await ctx.caption('初见', '清晨阳光洒进青石小院，古井轱辘上挂着一只箍得结结实实的杉木桶。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sDraw',
        label: '汲水',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('draw', 800, tk));
          ctx.mode('interact');
          ctx.hint('摇起木桶汲水');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('摇起木桶汲水', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.D5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('汲水', '轻轻一点，摇动古井辘轳提起满桶清泉，去滋润井边的翠绿菜畦。', tk, 120);
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.water(0.55, 0.06);
          await ctx.tween(960 * ctx.flags.motionScale, t => {
            ctx.state.liftProg = ease.out(t);
            ctx.state.sproutGrow = clamp((t - 0.2) / 0.8);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
        },
      },
      {
        id: 'sNourish',
        label: '润圃',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('nourish', 800, tk));
          await ctx.caption('润圃', '晶莹井水顺着竹槽流进菜畦，嫩芽舒展叶片，好器物派上了大用场！', tk);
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
          await ctx.caption('成字', '甲骨文像箍着两道横箍、中间竖着提梁的木桶，造好器物就是拿来“用”。', tk);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.7);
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
            '有用：关键时刻能帮上真忙。',
            '用心：把注意力稳稳放在一件事上。',
            '作用：每样事物发挥出来的本领。',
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
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点晴空小院，洒下清亮水珠滋润新芽');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 6; k++) {
              c.state.drops.push({
                x: ev.world.x + (c.rand() - 0.5) * 44,
                y: ev.world.y + (c.rand() - 0.5) * 20,
                vx: (c.rand() - 0.5) * 0.08,
                vy: -0.09 - c.rand() * 0.07,
                life: 1,
              });
            }
            c.sound.water(0.35, 0.045);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 3], 0.07, 1.1);
          };
          await ctx.caption('余韵', '双手勤快、做事用心，小小的本领也能派上大大的用场！', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
