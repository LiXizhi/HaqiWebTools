// Cultural/TCM Hanzi v2 Story: 药 (yào) — 露采百草，幽香入药
// Bespoke sunlit morning mountain herb terrace: glistening medicinal herb sprigs gathered into
// a woven bamboo basket, warm terracotta clay pot simmering aromatic herbal steam ribbons,
// phono-semantic structure ("艹" grass radical + "约" phonetic) -> 9-stroke GB Kaishu "药".

export const meta = {
  id: 'yao_herb',
  glyph: '药',
  pinyin: 'yào',
  title: '露采百草，幽香入药',
  subtitle: '清晨露水沾湿山间百草，采入竹篮温火慢煎，清香飘满小院。',
  tag: '汉字互动故事 · 本草文化',
  meta: '九笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '形声字，上从艹表草木本草、下从约表音（繁体作藥，从樂表舒缓调和）；采草煎香为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_yao_herb.html',
  theme: {
    bg: '#132018',
    paper: '#fbf6e6',
    accent: '#8cd47e',
    accentHi: '#e6ffd6',
    cinnabar: '#c95c3c',
    ink: '#1c211b',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sGather', label: '采草' },
    { id: 'sSteep', label: '煎香' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横', '竖', '竖', '撇折', '撇折', '提', '撇', '横折钩', '点'],
    introCaption: '药一共九笔：先写上面的草字头，再写左下绞丝旁和右边勺字。',
    doneCaption: '写好了！药，草药的药，本草良药的药。',
  },
  texts: [
    '露采百草，幽香入药',
    '清晨露水沾湿山间百草，采入竹篮温火慢煎，清香飘满小院。',
    '汉字互动故事 · 本草文化',
    '九笔规范描红 · 宣纸米字格 · 建议开启声音',
    '形声字，上从艹表草木本草、下从约表音（繁体作藥，从樂表舒缓调和）；采草煎香为教学意境，书写依规范楷书。',
    '初见', '采草', '煎香', '成字', '写字', '词意', '余韵',
    '采摘沾露青草放入竹篮',
    '轻扇暖炉升起本草清香',
    '温火慢煎清香',
    '清晨山坡青草舒展，野菊与薄荷挂着晶莹露珠，小竹篮静静放在石阶旁。',
    '轻轻一点，采下新鲜青草装进竹篮，露珠折射出柔和晨光。',
    '红泥小壶在微火上咕嘟轻响，清润草木香气化作丝带缓缓升腾！',
    '上面的草字头代表自然本草，下面的约字提示读音，合起来就是“药”。',
    '药一共九笔：先写上面的草字头，再写左下绞丝旁和右边勺字。',
    '写好了！药，草药的药，本草良药的药。',
    '草药：来自山林草木的天然本草药材。',
    '本草：古人记录百草性味的经典典籍。',
    '良药：对症相宜、助人康复的好药方。',
    '一草一木皆有性味，识百草、懂节制，更要尊医嘱。',
    '轻点阳光草坡，长出更多青翠本草与花苞',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeHerbs(seed) {
    const r = mulberry32(seed);
    return [
      { dx: -260, h: 138, bloom: '#ffe278', kind: 'chrysanthemum', ph: r() * TAU },
      { dx: -115, h: 154, bloom: '#b8f29c', kind: 'mint', ph: r() * TAU },
      { dx: 120, h: 148, bloom: '#ffe278', kind: 'chrysanthemum', ph: r() * TAU },
      { dx: 270, h: 132, bloom: '#d8b4f8', kind: 'sage', ph: r() * TAU },
    ];
  }

  function drawHerbPlant(g, x, baseY, h, bloom, sway, lift) {
    g.save();
    g.translate(x, baseY - lift * 68);
    g.strokeStyle = '#6ec268';
    g.lineWidth = 6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(sway * 0.5, -h * 0.5, sway, -h);
    g.stroke();

    // Paired leaves along stem
    for (const frac of [0.35, 0.65]) {
      const ly = -h * frac;
      const lx = sway * frac;
      for (const side of [-1, 1]) {
        g.save();
        g.translate(lx, ly);
        g.rotate(side * 0.65);
        g.fillStyle = side < 0 ? '#84d478' : '#5bb25c';
        g.beginPath();
        g.ellipse(side * 22, 0, 24, 9.5, 0, 0, TAU);
        g.fill();
        g.restore();
      }
    }

    // Flower / herb blossom crown
    g.fillStyle = bloom;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      g.beginPath();
      g.arc(sway + Math.cos(a) * 12, -h + Math.sin(a) * 12, 7.5, 0, TAU);
      g.fill();
    }
    g.fillStyle = '#fff5cf';
    g.beginPath();
    g.arc(sway, -h, 6.5, 0, TAU);
    g.fill();
    g.restore();
  }

  function drawClayPot(g, x, y, steamAmt, clock, reduceMotion) {
    g.save();
    g.translate(x, y);
    // Warm hearth stone + glowing ember bed
    g.fillStyle = '#332822';
    g.beginPath();
    g.roundRect ? g.roundRect(-84, 34, 168, 34, 10) : g.rect(-84, 34, 168, 34);
    g.fill();
    const ember = g.createRadialGradient(0, 44, 6, 0, 44, 68);
    ember.addColorStop(0, `rgba(255,186,88,${(0.35 + steamAmt * 0.6).toFixed(3)})`);
    ember.addColorStop(1, 'rgba(201,92,60,0)');
    g.fillStyle = ember;
    g.beginPath();
    g.arc(0, 44, 68, 0, TAU);
    g.fill();

    // Terracotta clay decoction pot (砂锅)
    const potGrad = g.createLinearGradient(-74, -40, 74, 42);
    potGrad.addColorStop(0, '#d87a52');
    potGrad.addColorStop(0.55, '#b25434');
    potGrad.addColorStop(1, '#7a341e');
    g.fillStyle = potGrad;
    g.beginPath();
    g.ellipse(0, 2, 72, 46, 0, 0, TAU);
    g.fill();
    // Side handle & spout
    g.strokeStyle = '#9a4328';
    g.lineWidth = 12;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(64, -6);
    g.lineTo(108, -14);
    g.moveTo(-66, -4);
    g.lineTo(-92, -26);
    g.stroke();
    // Domed clay lid with knob
    g.fillStyle = '#c86843';
    g.beginPath();
    g.ellipse(0, -34, 52, 16, 0, Math.PI, TAU);
    g.fill();
    g.fillStyle = '#e59a6e';
    g.beginPath();
    g.arc(0, -52, 9, 0, TAU);
    g.fill();

    // Fragrant golden-jade curling steam ribbons rising from pot!
    if (steamAmt > 0.04) {
      const t = reduceMotion ? 0.6 : clock * 0.0024;
      for (let s = -1; s <= 1; s++) {
        g.save();
        g.globalAlpha = steamAmt * 0.78;
        g.strokeStyle = s === 0 ? '#e6ffd6' : '#ffeaa8';
        g.lineWidth = 7 - Math.abs(s) * 1.5;
        g.lineCap = 'round';
        g.beginPath();
        const bx = s * 28;
        g.moveTo(bx, -58);
        g.bezierCurveTo(
          bx + Math.sin(t + s) * 34, -125,
          bx - Math.cos(t + s) * 38, -185,
          bx + Math.sin(t * 0.7 + s) * 24, -245 * steamAmt - 60
        );
        g.stroke();
        g.restore();
      }
    }
    g.restore();
  }

  return {
    ...meta,
    seed: 20261291,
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
        intro: { x: 1200, y: 510, z: 1.0 },
        gather: { x: 1200, y: 520, z: 1.06 },
        steep: { x: 1200, y: 485, z: 1.04 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        gather: { x: 1200, y: 565, z: 1.05 },
        steep: { x: 1200, y: 530, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 540, z: 0.97 },
      },
    },
    createState() {
      return {
        gathered: 0,
        steep: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        herbs: makeHerbs(9101),
        dewdrops: [],
        extras: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        gathered: 0,
        steep: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        herbs: makeHerbs(9101),
        dewdrops: [],
        extras: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.dewdrops.length - 1; i >= 0; i--) {
        const d = W.dewdrops[i];
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt / 1200;
        if (d.life <= 0) W.dewdrops.splice(i, 1);
      }
      for (let i = W.extras.length - 1; i >= 0; i--) {
        const ex = W.extras[i];
        ex.g = Math.min(1, ex.g + dt * 0.0028);
        ex.life -= dt / 3800;
        if (ex.life <= 0) W.extras.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const gath = clamp(W.gathered);
      const stp = clamp(W.steep);
      const warm = clamp(gath * 0.45 + stp * 0.55);

      // 1. Fresh morning herbal garden sky warming into golden courtyard light
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#122219', '#254c36', warm));
      sky.addColorStop(0.58, mixCol('#243f2d', '#548b5e', warm));
      sky.addColorStop(1, '#1d271c');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Morning sunbeam mist
        const sun = g.createRadialGradient(st.cx, st.cy - 410, 18, st.cx, st.cy - 410, 440);
        sun.addColorStop(0, `rgba(255,248,208,${(0.32 + warm * 0.5).toFixed(3)})`);
        sun.addColorStop(1, 'rgba(255,248,208,0)');
        g.fillStyle = sun;
        g.beginPath();
        g.arc(st.cx, st.cy - 410, 440, 0, TAU);
        g.fill();

        // Lush rolling mountain herb slopes
        g.fillStyle = mixCol('#1f3827', '#356642', warm);
        g.beginPath();
        g.moveTo(180, st.cy + 25);
        g.quadraticCurveTo(680, st.cy - 210, 1180, st.cy - 105);
        g.quadraticCurveTo(1680, st.cy - 220, 2220, st.cy + 25);
        g.lineTo(2220, 1080);
        g.lineTo(180, 1080);
        g.closePath();
        g.fill();

        // Terraced herb garden stone & loam ledge
        g.fillStyle = '#3c2e20';
        g.beginPath();
        g.moveTo(180, st.cy + 14);
        g.quadraticCurveTo(1200, st.cy - 34, 2220, st.cy + 14);
        g.lineTo(2220, 1080);
        g.lineTo(180, 1080);
        g.closePath();
        g.fill();

        // Herb sprigs across the hillside (gently lifting toward basket as user gathers!)
        for (let i = 0; i < W.herbs.length; i++) {
          const hb = W.herbs[i];
          const sway = ctx.flags.reduceMotion ? 5 : Math.sin(clock * 0.0024 + hb.ph) * 9;
          const picked = clamp(gath * 1.4 - i * 0.16);
          const hx = lerp(st.cx + hb.dx, st.cx + (i - 1.5) * 26, picked * 0.65);
          drawHerbPlant(g, hx, st.cy + 6, hb.h * (1 - picked * 0.25), hb.bloom, sway, picked * 0.35);
        }

        // Woven bamboo basket in center (before clay pot appears)
        const basketVis = clamp(1 - stp * 1.15);
        if (basketVis > 0.02) {
          g.save();
          g.globalAlpha = sceneVis * basketVis;
          g.translate(st.cx, st.cy + 12);
          g.fillStyle = '#b9884a';
          g.beginPath();
          g.moveTo(-98, -28);
          g.lineTo(98, -28);
          g.lineTo(74, 48);
          g.lineTo(-74, 48);
          g.closePath();
          g.fill();
          // Woven bamboo lattice stripes
          g.strokeStyle = '#7c5526';
          g.lineWidth = 3;
          for (let rx = -66; rx <= 66; rx += 26) {
            g.beginPath();
            g.moveTo(rx, -26);
            g.lineTo(rx * 0.82, 46);
            g.stroke();
          }
          g.beginPath();
          g.moveTo(-90, -2); g.lineTo(90, -2);
          g.moveTo(-82, 22); g.lineTo(82, 22);
          g.stroke();
          // Basket rim
          g.strokeStyle = '#e5bd7c';
          g.lineWidth = 7;
          g.beginPath();
          g.moveTo(-104, -28);
          g.lineTo(104, -28);
          g.stroke();
          g.restore();
        }

        // Clay herbal decoction pot steaming in sSteep, sWords, sFinale
        if (stp > 0.02) {
          g.save();
          g.globalAlpha = sceneVis * clamp(stp * 1.3);
          drawClayPot(g, st.cx, st.cy - 22, stp, clock, ctx.flags.reduceMotion);
          g.restore();
        }

        // Sparkles / fragrant motes
        for (const d of W.dewdrops) {
          g.fillStyle = `rgba(230,255,214,${clamp(d.life).toFixed(3)})`;
          g.beginPath();
          g.arc(d.x, d.y, d.r, 0, TAU);
          g.fill();
        }

        // Finale planted blooming herbs
        for (const ex of W.extras) {
          g.save();
          g.globalAlpha = clamp(ex.life) * sceneVis;
          drawHerbPlant(g, ex.x, ex.y, 92 * ex.g, ex.bloom, 4, 0);
          g.restore();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(16,26,18,${(0.54 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan paper + highlighted 艹 (herbs) + 约 (phonetic) -> Kaishu "药"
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
          // Top 艹 grass radical in botanical emerald
          g.strokeStyle = '#347a3a';
          g.lineWidth = 4.2;
          g.beginPath();
          g.moveTo(18, 26); g.lineTo(82, 26);
          g.moveTo(36, 14); g.lineTo(38, 34);
          g.moveTo(64, 14); g.lineTo(62, 34);
          g.stroke();

          // Bottom 约 (纟 + 勺) in warm ink-ochre
          g.strokeStyle = '#6f4222';
          g.lineWidth = 3.8;
          g.beginPath();
          // 纟
          g.moveTo(34, 42); g.lineTo(22, 58); g.lineTo(36, 58);
          g.moveTo(42, 52); g.lineTo(26, 70); g.lineTo(42, 68);
          g.moveTo(18, 84); g.lineTo(44, 76);
          // 勺
          g.moveTo(60, 40); g.lineTo(50, 58);
          g.moveTo(58, 52); g.lineTo(80, 52); g.quadraticCurveTo(80, 82, 68, 86); g.lineTo(60, 80);
          g.moveTo(58, lerp(65, 67, stg)); g.lineTo(64, lerp(70, 72, stg));
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#1c211b',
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
          { word: '草药', sub: '来自山林草木的天然本草药材。', badge: '草木' },
          { word: '本草', sub: '古人记录百草性味的经典典籍。', badge: '典籍' },
          { word: '良药', sub: '对症相宜、助人康复的好药方。', badge: '济世' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(251,246,230,0.96)';
          g.strokeStyle = '#73be68';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#347a3a';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#fbf6e6';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#1c211b';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#347a3a';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#e6ffd6' : 'rgba(251,246,230,0.5)';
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
          ctx.sound.wind(1.0, 0.025, 620);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.07);
          await ctx.caption('初见', '清晨山坡青草舒展，野菊与薄荷挂着晶莹露珠，小竹篮静静放在石阶旁。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGather',
        label: '采草',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('gather', 800, tk));
          ctx.mode('interact');
          ctx.hint('采摘沾露青草放入竹篮');
          let busy = false;
          let idleSince = ctx.clock;

          const pick = async () => {
            if (busy || ctx.state.gathered >= 0.99) return;
            busy = true;
            const from = ctx.state.gathered;
            const to = clamp(from + 0.5, 0, 1);
            const st = ctx.layout.stage;
            for (let k = 0; k < 10; k++) {
              ctx.state.dewdrops.push({
                x: st.cx + (ctx.rand() - 0.5) * 380,
                y: st.cy - 60 - ctx.rand() * 80,
                vx: (ctx.rand() - 0.5) * 0.06,
                vy: -0.05 - ctx.rand() * 0.07,
                r: 2.5 + ctx.rand() * 3,
                life: 1,
              });
            }
            ctx.sound.pluck(RT.PENTA[Math.min(9, 3 + Math.round(to * 5))], 0.1, 1.3);
            await ctx.tween(500 * ctx.flags.motionScale, t => {
              ctx.state.gathered = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('采摘沾露青草放入竹篮', () => ctx.bg(pick()));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') c.bg(pick());
          };

          await ctx.caption('采草', '轻轻一点，采下新鲜青草装进竹篮，露珠折射出柔和晨光。', tk, 120);
          while (ctx.state.gathered < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) await pick();
          }
          ctx.state.gathered = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sSteep',
        label: '煎香',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('steep', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻扇暖炉升起本草清香');
          let steeped = false;
          const simmer = async () => {
            if (steeped) return;
            steeped = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.water(0.5, 0.04);
            ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
            await ctx.tween(780 * ctx.flags.motionScale, t => {
              ctx.state.steep = ease.out(t);
            }, tk);
          };

          ctx.action('温火慢煎清香', () => ctx.bg(simmer()));
          this.onPointer = (c, ev) => { if (ev.type === 'down') c.bg(simmer()); };

          await ctx.caption('煎香', '红泥小壶在微火上咕嘟轻响，清润草木香气化作丝带缓缓升腾！', tk, 120);
          const t0 = ctx.clock;
          while (!steeped) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await simmer();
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
            ctx.state.veil = t * 0.46;
            ctx.state.plateAlpha = ease.out(t);
            ctx.state.sealAlpha = ease.out(t);
            ctx.state.ancientStage = 0;
          }, tk);
          ctx.sound.pluck(ctx.sound.NOTE.D5, 0.09, 1.4);
          await ctx.caption('成字', '上面的草字头代表自然本草，下面的约字提示读音，合起来就是“药”。', tk);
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
            ctx.state.veil = lerp(0.46, 0.14, t);
          }, tk);
          const rows = [
            '草药：来自山林草木的天然本草药材。',
            '本草：古人记录百草性味的经典典籍。',
            '良药：对症相宜、助人康复的好药方。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i * 2 + 3) % RT.PENTA.length], 0.09, 1.3);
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
          ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
          ctx.mode('play');
          ctx.hint('轻点阳光草坡，长出更多青翠本草与花苞');
          const blooms = ['#ffe278', '#b8f29c', '#f8b8cc', '#d8b4f8'];
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.extras.push({
              x: ev.world.x,
              y: Math.max(ev.world.y, c.layout.stage.cy - 10),
              g: 0.15,
              bloom: blooms[Math.floor(c.rand() * blooms.length)],
              life: 1,
            });
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 3], 0.08, 1.2);
          };
          await ctx.caption('余韵', '一草一木皆有性味，识百草、懂节制，更要尊医嘱。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
