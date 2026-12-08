// Top #482 Hanzi v2 Story: 医 (yī) — 杏林暖灯，仁心济世
// Bespoke dusk apricot-blossom apothecary courtyard ("杏林"): timber Baizi herb cabinet,
// warm paper lanterns illuminating drifting apricot petals, ancient "匚 + 矢" (tidy case
// enclosing fine instrument) -> 7-stroke GB Kaishu "医" (top heng -> inner 矢 -> closing 竖折).

export const meta = {
  id: 'yi_med',
  glyph: '医',
  pinyin: 'yī',
  title: '杏林暖灯，仁心济世',
  subtitle: '暮色杏林亮起一盏暖灯，百子柜整洁有序，守护万家安康。',
  tag: '汉字互动故事 · 常用第 482 字',
  meta: '七笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古文字“医”由盛具“匚”与细矢“矢”组成，寓意妥善收纳器具、精细施治；杏林暖灯为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_yi_med.html',
  theme: {
    bg: '#1c1512',
    paper: '#fcf5e6',
    accent: '#f2b879',
    accentHi: '#ffebd0',
    cinnabar: '#c84a34',
    ink: '#211915',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sLight', label: '点灯' },
    { id: 'sCare', label: '仁心' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横', '撇', '横', '横', '撇', '点', '竖折'],
    introCaption: '医一共七笔：先写顶上一横，再写里面的矢字，最后竖折一笔稳稳托住外框。',
    doneCaption: '写好了！医，中医的医，仁心妙手的医。',
  },
  texts: [
    '杏林暖灯，仁心济世',
    '暮色杏林亮起一盏暖灯，百子柜整洁有序，守护万家安康。',
    '汉字互动故事 · 常用第 482 字',
    '七笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古文字“医”由盛具“匚”与细矢“矢”组成，寓意妥善收纳器具、精细施治；杏林暖灯为教学意境，书写依规范楷书。',
    '初见', '点灯', '仁心', '成字', '写字', '词意', '余韵',
    '点亮杏林檐下暖灯',
    '打开整洁百子柜送出仁心暖光',
    '绽放杏林春暖',
    '晚霞渐褪的杏花小院里，青瓦医馆檐下挂着纸灯笼，满树杏花轻轻摇曳。',
    '轻轻一点，点亮檐下暖黄纸灯笼，温暖的灯光漫过青石台阶。',
    '百子柜井然有序，杏花随春风飘落，暖光照亮每一位来问安的人！',
    '外框像齐整的药匣，里面端正放着精细器具“矢”，合起来就是“医”。',
    '医一共七笔：先写顶上一横，再写里面的矢字，最后竖折一笔稳稳托住外框。',
    '写好了！医，中医的医，仁心妙手的医。',
    '中医：传承千年、讲究望闻问切的中华医学。',
    '名医：医术精湛、心怀仁爱的良医前辈。',
    '医馆：守护邻里安康的温暖处所。',
    '但愿世间人无病，杏林暖灯常相守。',
    '轻点暮色杏林，放飞一朵朵春暖杏花与暖灯',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makePetals(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 24 }, () => ({
      x: 260 + r() * 1880,
      y: 90 + r() * 520,
      r: 4 + r() * 4.5,
      sp: 0.015 + r() * 0.02,
      ph: r() * TAU,
    }));
  }

  function drawLantern(g, x, y, lit, sway) {
    g.save();
    g.translate(x, y);
    g.rotate(sway);
    // Cord
    g.strokeStyle = '#d4a35c';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, -34);
    g.lineTo(0, -10);
    g.stroke();

    if (lit > 0.05) {
      const halo = g.createRadialGradient(0, 26, 8, 0, 26, 155 * lit + 35);
      halo.addColorStop(0, `rgba(255,222,138,${(0.62 * lit).toFixed(3)})`);
      halo.addColorStop(0.55, `rgba(242,158,82,${(0.24 * lit).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(242,158,82,0)');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(0, 26, 155 * lit + 35, 0, TAU);
      g.fill();
    }

    // Lantern body
    const bodyGrad = g.createRadialGradient(0, 24, 4, 0, 24, 42);
    bodyGrad.addColorStop(0, mixCol('#7c5a44', '#fff3c4', lit));
    bodyGrad.addColorStop(0.65, mixCol('#5a392b', '#ee9446', lit));
    bodyGrad.addColorStop(1, mixCol('#3d251c', '#b9412a', lit));
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.ellipse(0, 26, 28, 36, 0, 0, TAU);
    g.fill();
    // Wooden top/bottom caps & tassel
    g.fillStyle = '#382218';
    g.fillRect(-15, -12, 30, 7);
    g.fillRect(-14, 59, 28, 7);
    g.strokeStyle = '#c84a34';
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(0, 66);
    g.lineTo(0, 96);
    g.stroke();
    g.restore();
  }

  return {
    ...meta,
    seed: 20261482,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 645 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 218 },
      },
      tall: {
        stage: { cx: 1200, cy: 695 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        light: { x: 1200, y: 495, z: 1.06 },
        care: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        light: { x: 1200, y: 540, z: 1.04 },
        care: { x: 1200, y: 530, z: 1.01 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 540, z: 0.97 },
      },
    },
    createState() {
      return {
        lit: 0.08,
        warmth: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        petals: makePetals(4821),
        wishes: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        lit: 0.08,
        warmth: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        petals: makePetals(4821),
        wishes: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      if (!ctx.flags.reduceMotion) {
        for (const p of W.petals) {
          p.x += Math.sin(p.ph + p.y * 0.01) * 0.02 * dt;
          p.y += p.sp * dt;
          if (p.y > 760) p.y = 80;
        }
      }
      for (let i = W.wishes.length - 1; i >= 0; i--) {
        const w = W.wishes[i];
        w.y -= 0.045 * dt;
        w.x += Math.sin(w.ph + w.y * 0.02) * 0.015 * dt;
        w.life -= dt / 3200;
        if (w.life <= 0) W.wishes.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const lit = clamp(W.lit);
      const wm = clamp(W.warmth);
      const glow = clamp(lit * 0.6 + wm * 0.4);

      // 1. Warm dusk apricot-grove twilight brightening into amber comfort
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#181318', '#302026', glow));
      sky.addColorStop(0.56, mixCol('#2e2024', '#693c34', glow));
      sky.addColorStop(1, '#201614');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Warm courtyard stone floor
        g.fillStyle = '#2d211d';
        g.fillRect(180, st.cy + 14, 2040, 440);
        g.strokeStyle = 'rgba(242,184,121,0.22)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(180, st.cy + 14);
        g.lineTo(2220, st.cy + 14);
        g.stroke();

        // Apricot blossom branches framing left & right ("杏林")
        for (const side of [-1, 1]) {
          g.strokeStyle = '#3d2820';
          g.lineWidth = 10;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(st.cx + side * 560, st.cy + 18);
          g.quadraticCurveTo(st.cx + side * 460, st.cy - 220, st.cx + side * 260, st.cy - 335);
          g.stroke();
          // Blossom clusters
          const clusters = [
            [side * 420, -240],
            [side * 340, -295],
            [side * 270, -330],
            [side * 480, -165],
          ];
          for (const [bx, by] of clusters) {
            g.fillStyle = mixCol('#c97a82', '#ffd2c8', glow);
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * TAU;
              g.beginPath();
              g.arc(st.cx + bx + Math.cos(a) * 14, st.cy + by + Math.sin(a) * 14, 9.5, 0, TAU);
              g.fill();
            }
            g.fillStyle = '#fff0c4';
            g.beginPath();
            g.arc(st.cx + bx, st.cy + by, 5, 0, TAU);
            g.fill();
          }
        }

        // Apothecary Timber Pavilion with Baizi Herb Cabinet ("百子柜")
        const pavW = portrait ? 460 : 560;
        const pavH = 290;
        const pavX = st.cx - pavW / 2;
        const pavY = st.cy - pavH + 14;

        // Warm interior backdrop illuminated as lanterns light
        const interior = g.createRadialGradient(st.cx, pavY + 135, 16, st.cx, pavY + 135, 340);
        interior.addColorStop(0, mixCol('#33241e', '#f8d288', glow * 0.85));
        interior.addColorStop(0.65, mixCol('#241814', '#8e512e', glow * 0.8));
        interior.addColorStop(1, '#1f1512');
        g.fillStyle = interior;
        g.fillRect(pavX + 18, pavY + 26, pavW - 36, pavH - 26);

        // Tidy wooden Baizi herb drawers grid (echoing the tidy enclosure "匚" of 医!)
        const cols = 6;
        const rows = 4;
        const gw = (pavW - 92) / cols;
        const gh = 34;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const dx = pavX + 46 + c * gw;
            const dy = pavY + 84 + r * (gh + 8);
            g.fillStyle = mixCol('#4a2f22', '#7c4c2f', glow);
            g.strokeStyle = mixCol('#2b1a12', '#d49a56', glow);
            g.lineWidth = 1.6;
            g.fillRect(dx + 3, dy, gw - 6, gh);
            g.strokeRect(dx + 3, dy, gw - 6, gh);
            // Tiny brass drawer pull
            g.fillStyle = mixCol('#8a6b42', '#ffe094', glow);
            g.beginPath();
            g.arc(dx + gw / 2, dy + gh / 2, 3.2, 0, TAU);
            g.fill();
          }
        }

        // Curved Chinese tiled roof eaves
        g.fillStyle = '#2d2326';
        g.beginPath();
        g.moveTo(pavX - 56, pavY + 34);
        g.quadraticCurveTo(st.cx, pavY - 76, pavX + pavW + 56, pavY + 34);
        g.lineTo(pavX + pavW + 24, pavY + 46);
        g.quadraticCurveTo(st.cx, pavY - 20, pavX - 24, pavY + 46);
        g.closePath();
        g.fill();
        g.strokeStyle = '#f2b879';
        g.lineWidth = 3;
        g.stroke();

        // Vermilion pavilion pillars
        g.fillStyle = '#8e3224';
        g.fillRect(pavX + 10, pavY + 38, 18, pavH - 38);
        g.fillRect(pavX + pavW - 28, pavY + 38, 18, pavH - 38);

        // Hanging lanterns under left and right eaves
        const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0022) * 0.08;
        drawLantern(g, pavX + 54, pavY + 56, lit, sway);
        drawLantern(g, pavX + pavW - 54, pavY + 56, lit, -sway);

        // Warm benevolent halo when sCare completes
        if (wm > 0.05) {
          const halo = g.createRadialGradient(st.cx, st.cy - 125, 22, st.cx, st.cy - 125, 360);
          halo.addColorStop(0, `rgba(255,235,200,${(0.32 * wm).toFixed(3)})`);
          halo.addColorStop(1, 'rgba(255,235,200,0)');
          g.fillStyle = halo;
          g.beginPath();
          g.arc(st.cx, st.cy - 125, 360, 0, TAU);
          g.fill();
        }

        // Drifting apricot petals
        for (const p of W.petals) {
          g.fillStyle = `rgba(255,210,204,${(0.35 + glow * 0.45).toFixed(3)})`;
          g.beginPath();
          g.ellipse(p.x, p.y, p.r, p.r * 0.62, p.ph + p.y * 0.01, 0, TAU);
          g.fill();
        }

        // Finale floating warm sky-lanterns
        for (const w of W.wishes) {
          g.save();
          g.globalAlpha = clamp(w.life) * sceneVis;
          drawLantern(g, w.x, w.y, 1, 0);
          g.restore();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(22,16,14,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan paper + Ancient "匚" (tidy case) + "矢" (fine instrument) -> Kaishu "医"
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
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Outer tidy container "匚" in warm vermilion-brown
          g.strokeStyle = '#9c3e2c';
          g.lineWidth = 4.4;
          g.beginPath();
          g.moveTo(84, 18);
          g.lineTo(18, 18);
          g.lineTo(18, 84);
          g.lineTo(86, 84);
          g.stroke();

          // Inner fine arrow/instrument "矢" in crisp dark ink
          g.strokeStyle = '#2c2420';
          g.lineWidth = 4.0;
          g.beginPath();
          g.moveTo(44, 26); g.lineTo(34, 44);
          g.moveTo(42, 37); g.lineTo(72, 37);
          g.moveTo(30, 56); g.lineTo(78, 56);
          g.moveTo(54, 37); g.quadraticCurveTo(52, 62, 36, lerp(76, 74, stg));
          g.moveTo(56, 58); g.lineTo(74, 74);
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#211915',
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
          { word: '中医', sub: '传承千年、讲究望闻问切的中华医学。', badge: '传承' },
          { word: '名医', sub: '医术精湛、心怀仁爱的良医前辈。', badge: '仁心' },
          { word: '医馆', sub: '守护邻里安康的温暖处所。', badge: '守望' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(252,245,230,0.96)';
          g.strokeStyle = '#d99858';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#c84a34';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#fcf5e6';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#211915';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#8a4028';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#ffebd0' : 'rgba(252,245,230,0.5)';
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
          ctx.sound.wind(1.0, 0.024, 560);
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.07);
          await ctx.caption('初见', '晚霞渐褪的杏花小院里，青瓦医馆檐下挂着纸灯笼，满树杏花轻轻摇曳。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sLight',
        label: '点灯',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('light', 800, tk));
          ctx.mode('interact');
          ctx.hint('点亮杏林檐下暖灯');
          let busy = false;
          let idleSince = ctx.clock;

          const ignite = async () => {
            if (busy || ctx.state.lit >= 0.99) return;
            busy = true;
            const from = ctx.state.lit;
            const to = clamp(from + 0.5, 0, 1);
            ctx.sound.bell(RT.PENTA[Math.min(9, 3 + Math.round(to * 4))], 0.1);
            await ctx.tween(520 * ctx.flags.motionScale, t => {
              ctx.state.lit = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('点亮杏林檐下暖灯', () => ctx.bg(ignite()));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') c.bg(ignite());
          };

          await ctx.caption('点灯', '轻轻一点，点亮檐下暖黄纸灯笼，温暖的灯光漫过青石台阶。', tk, 120);
          while (ctx.state.lit < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) await ignite();
          }
          ctx.state.lit = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sCare',
        label: '仁心',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('care', 780, tk));
          ctx.mode('interact');
          ctx.hint('打开整洁百子柜送出仁心暖光');
          let cared = false;
          const bloom = async () => {
            if (cared) return;
            cared = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.pluck(ctx.sound.NOTE.G5, 0.1, 1.5);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
            await ctx.tween(760 * ctx.flags.motionScale, t => {
              ctx.state.warmth = ease.out(t);
            }, tk);
          };

          ctx.action('绽放杏林春暖', () => ctx.bg(bloom()));
          this.onPointer = (c, ev) => { if (ev.type === 'down') c.bg(bloom()); };

          await ctx.caption('仁心', '百子柜井然有序，杏花随春风飘落，暖光照亮每一位来问安的人！', tk, 120);
          const t0 = ctx.clock;
          while (!cared) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await bloom();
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
            ctx.state.morphFade = t * 0.84;
            ctx.state.veil = t * 0.48;
            ctx.state.plateAlpha = ease.out(t);
            ctx.state.sealAlpha = ease.out(t);
            ctx.state.ancientStage = 0;
          }, tk);
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.09, 1.4);
          await ctx.caption('成字', '外框像齐整的药匣，里面端正放着精细器具“矢”，合起来就是“医”。', tk);
          await ctx.tween(540 * ctx.flags.motionScale, t => {
            ctx.state.ancientStage = ease.inOut(t);
          }, tk);
          await ctx.tween(940 * ctx.flags.motionScale, t => {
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
            ctx.state.morphFade = lerp(0.84, 0.14, t);
            ctx.state.veil = lerp(0.48, 0.14, t);
          }, tk);
          const rows = [
            '中医：传承千年、讲究望闻问切的中华医学。',
            '名医：医术精湛、心怀仁爱的良医前辈。',
            '医馆：守护邻里安康的温暖处所。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.bell(RT.PENTA[(i * 2 + 2) % RT.PENTA.length], 0.09);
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
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点暮色杏林，放飞一朵朵春暖杏花与暖灯');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.wishes.push({
              x: ev.world.x,
              y: ev.world.y,
              ph: c.rand() * TAU,
              life: 1,
            });
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '但愿世间人无病，杏林暖灯常相守。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
