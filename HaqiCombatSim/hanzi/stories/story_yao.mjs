// Top #26 Hanzi v2 Story: 要 (yào) — 朱红腰带，系住要紧
// Bespoke plum-violet theatre stage & crimson silk sash dance on hanzi-runtime@2.0.0. Design card: hanzi/docs/top026_yao.md.

export const meta = {
  id: 'yao',
  glyph: '要',
  pinyin: 'yào',
  title: '朱红腰带，系住要紧',
  subtitle: '系紧舞衣上的朱红腰带，抓住正中央最“要”紧的那一颗星。',
  tag: '汉字互动故事 · 常用第 26 字',
  meta: '九笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '古字为腰本字，象双手叉腰；系腰带抓重点为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_yao.html',
  theme: {
    bg: '#1b1021',
    paper: '#fff4dc',
    accent: '#f5c85c',
    accentHi: '#ffe6a3',
    cinnabar: '#d4483a',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sSash', label: '系带' },
    { id: 'sDance', label: '翩跹' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['横', '竖', '横折', '竖', '竖', '横', '撇点', '撇', '横'],
    introCaption: '要一共九笔：先写上面的西字头，再写下面的女字底。',
    doneCaption: '写好了！要，重要的要，想要的要。',
  },
  texts: [
    '朱红腰带，系住要紧',
    '系紧舞衣上的朱红腰带，抓住正中央最“要”紧的那一颗星。',
    '汉字互动故事 · 常用第 26 字',
    '九笔规范描红 · 缣帛底板 · 建议开启声音',
    '古字为腰本字，象双手叉腰；系腰带抓重点为教学联想，书写依规范楷书。',
    '初见', '系带', '翩跹', '成字', '写字', '词意', '余韵',
    '系紧朱红腰带',
    '绛紫夜幕的戏台暖灯初亮，两条朱红绸带垂在舞衣两侧等待系起。',
    '轻轻一点，收拢朱红绸带，在正中央扣亮鎏金腰扣。',
    '腰带系稳，彩绸随乐翩跹起舞，正中间正是最关键的要害处。',
    '古字画着双手叉住腰部中央，后来引申为“重要”与“想要”的“要”。',
    '要一共九笔：先写上面的西字头，再写下面的女字底。',
    '写好了！要，重要的要，想要的要。',
    '重要：像腰带正中一样最关键的部分。',
    '想要：心里真切盼望得到的心愿。',
    '只要：抓住关键条件，就能水到渠成。',
    '先稳稳抓住最要紧的那一步，再大胆向心里想要的光走去。',
    '轻点舞台，扬起飘舞的朱红绸光',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeSparks(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 34 }, () => ({
      x: 420 + r() * 1560,
      y: 120 + r() * 680,
      rad: 1.4 + r() * 2.4,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261226,
    layout: {
      wide: { stage: { cx: 1200, cy: 525, floorY: 740 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 575, floorY: 820 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        sash: { x: 1200, y: 500, z: 1.08 },
        dance: { x: 1200, y: 490, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 540, z: 1.0 },
        sash: { x: 1200, y: 535, z: 1.07 },
        dance: { x: 1200, y: 530, z: 1.01 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        sashT: 0,
        danceGlow: 0.15,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        sparks: makeSparks(2601),
        ribbons: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        sashT: 0,
        danceGlow: 0.15,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        sparks: makeSparks(2601),
        ribbons: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.ribbons.length - 1; i >= 0; i--) {
        const rb = W.ribbons[i];
        rb.x += rb.vx * dt;
        rb.y += rb.vy * dt;
        rb.phase += dt * 0.008;
        rb.life -= dt / 1600;
        if (rb.life <= 0) W.ribbons.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;

      // 1. Plum-violet lantern theatre backdrop
      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, '#130a18');
      bg.addColorStop(0.55, mixCol('#24122e', '#3c1d3e', W.danceGlow));
      bg.addColorStop(1, '#190e1f');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      // Ambient warm theatre dust motes
      for (const sp of W.sparks) {
        const tw = ctx.flags.reduceMotion ? 0.65 : 0.35 + 0.65 * Math.sin(clock * 0.0025 + sp.ph);
        g.fillStyle = `rgba(255,232,168,${(0.55 * tw).toFixed(3)})`;
        g.beginPath(); g.arc(sp.x, sp.y, sp.rad, 0, TAU); g.fill();
      }

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Warm spotlight cone from above
        const cone = g.createRadialGradient(st.cx, st.cy - 240, 20, st.cx, st.cy + 20, 440);
        cone.addColorStop(0, `rgba(255,236,184,${(0.24 + W.danceGlow * 0.24).toFixed(3)})`);
        cone.addColorStop(0.6, `rgba(212,72,58,${(0.08 + W.danceGlow * 0.1).toFixed(3)})`);
        cone.addColorStop(1, 'rgba(27,16,33,0)');
        g.fillStyle = cone;
        g.fillRect(st.cx - 520, st.cy - 340, 1040, 680);

        // Lacquered wooden theatre floor & arched backdrop curtains
        g.fillStyle = '#2d1626';
        g.fillRect(360, st.floorY, 1680, 320);
        g.strokeStyle = 'rgba(245,200,92,0.34)';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(420, st.floorY); g.lineTo(1980, st.floorY); g.stroke();

        // Side velvet curtains
        g.fillStyle = '#3b1529';
        g.beginPath();
        g.moveTo(360, 40); g.lineTo(660, 40);
        g.quadraticCurveTo(540, 360, 430, st.floorY);
        g.lineTo(360, st.floorY); g.closePath(); g.fill();
        g.beginPath();
        g.moveTo(2040, 40); g.lineTo(1740, 40);
        g.quadraticCurveTo(1860, 360, 1970, st.floorY);
        g.lineTo(2040, st.floorY); g.closePath(); g.fill();

        // Overhead glowing palace lanterns
        for (const lx of [st.cx - 320, st.cx + 320]) {
          g.strokeStyle = '#f5c85c'; g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(lx, 70); g.lineTo(lx, 175); g.stroke();
          g.fillStyle = '#d4483a';
          g.beginPath(); g.ellipse(lx, 212, 34, 42, 0, 0, TAU); g.fill();
          g.fillStyle = 'rgba(255,240,188,0.55)';
          g.beginPath(); g.ellipse(lx, 212, 16, 26, 0, 0, TAU); g.fill();
          g.fillStyle = '#f5c85c';
          g.fillRect(lx - 18, 168, 36, 9);
          g.fillRect(lx - 18, 250, 36, 9);
        }

        // Stylized traditional dancer silhouette with crimson silk waist sash
        const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0028) * (4 + W.danceGlow * 14);
        const waistX = st.cx + sway * 0.35;
        const waistY = st.cy + 16;

        // Flowing wide robe skirt
        g.fillStyle = '#f5e8cf';
        g.beginPath();
        g.moveTo(waistX - 42, waistY);
        g.quadraticCurveTo(waistX - 110, st.floorY - 70, waistX - 145, st.floorY);
        g.lineTo(waistX + 145, st.floorY);
        g.quadraticCurveTo(waistX + 110, st.floorY - 70, waistX + 42, waistY);
        g.closePath();
        g.fill();

        // Upper garment & sleeves
        g.fillStyle = '#fff4dc';
        g.beginPath();
        g.moveTo(waistX - 52, waistY - 122);
        g.lineTo(waistX + 52, waistY - 122);
        g.lineTo(waistX + 44, waistY);
        g.lineTo(waistX - 44, waistY);
        g.closePath();
        g.fill();

        // Dancer head & hairpin bun
        g.fillStyle = '#2d1c2e';
        g.beginPath(); g.arc(waistX, waistY - 178, 34, 0, TAU); g.fill();
        g.beginPath(); g.arc(waistX, waistY - 216, 18, 0, TAU); g.fill();
        g.strokeStyle = '#f5c85c'; g.lineWidth = 4;
        g.beginPath(); g.moveTo(waistX - 38, waistY - 214); g.lineTo(waistX + 38, waistY - 218); g.stroke();
        g.fillStyle = '#fbe3c4';
        g.beginPath(); g.arc(waistX, waistY - 168, 26, 0, TAU); g.fill();

        // Twin arms gracefully arching to the waist (echoing ancient "hands at waist")
        const handPull = ease.out(W.sashT);
        const handOff = lerp(118, 52, handPull);
        g.strokeStyle = '#fff4dc';
        g.lineWidth = 24;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(waistX - 48, waistY - 106);
        g.quadraticCurveTo(waistX - 122, waistY - 46, waistX - handOff, waistY - 2);
        g.moveTo(waistX + 48, waistY - 106);
        g.quadraticCurveTo(waistX + 122, waistY - 46, waistX + handOff, waistY - 2);
        g.stroke();

        // Crimson silk ribbons flowing outward and tightening into central waist band
        const wave = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0052) * (18 + W.danceGlow * 38);
        const wave2 = ctx.flags.reduceMotion ? 0 : Math.cos(clock * 0.0044) * (14 + W.danceGlow * 32);
        g.strokeStyle = '#d4483a';
        g.lineWidth = 22;
        g.lineCap = 'round';
        // Left flowing ribbon
        g.beginPath();
        g.moveTo(waistX - lerp(130, 12, handPull), waistY);
        g.bezierCurveTo(
          waistX - 190, waistY - 40 + wave,
          waistX - 280, waistY + 70 - wave2,
          waistX - 350, waistY - 20 + wave
        );
        // Right flowing ribbon
        g.moveTo(waistX + lerp(130, 12, handPull), waistY);
        g.bezierCurveTo(
          waistX + 190, waistY - 40 - wave,
          waistX + 280, waistY + 70 + wave2,
          waistX + 350, waistY - 20 - wave
        );
        g.stroke();

        // Tightened crimson waist belt across center
        const beltHalf = lerp(16, 48, handPull);
        g.fillStyle = '#d4483a';
        g.fillRect(waistX - beltHalf, waistY - 15, beltHalf * 2, 30);

        // Gilded waist clasp glowing at exact center when tied
        const claspGlow = 0.25 + handPull * 0.75;
        const halo = g.createRadialGradient(waistX, waistY, 4, waistX, waistY, 68 * claspGlow + 16);
        halo.addColorStop(0, `rgba(255,232,148,${(0.75 * claspGlow).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(245,200,92,0)');
        g.fillStyle = halo;
        g.beginPath(); g.arc(waistX, waistY, 68 * claspGlow + 16, 0, TAU); g.fill();

        g.fillStyle = '#f5c85c';
        g.beginPath();
        g.arc(waistX, waistY, lerp(11, 21, handPull), 0, TAU);
        g.fill();
        g.fillStyle = '#fff4dc';
        g.beginPath();
        g.arc(waistX, waistY, lerp(4, 9, handPull), 0, TAU);
        g.fill();

        // Interactive finale floating ribbon trails
        for (const rb of W.ribbons) {
          g.save();
          g.globalAlpha = clamp(rb.life) * sceneVis;
          g.strokeStyle = rb.gold ? '#f5c85c' : '#e65a4c';
          g.lineWidth = rb.w;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(rb.x - 36, rb.y + Math.sin(rb.phase) * 14);
          g.quadraticCurveTo(rb.x, rb.y - Math.cos(rb.phase) * 20, rb.x + 36, rb.y + Math.sin(rb.phase + 1.4) * 14);
          g.stroke();
          g.restore();
        }
        g.restore();
      }

      // sGlyph: Ancient bronze "hands-on-waist" -> Kaishu "要"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#ffe6a3';
          g.lineWidth = 3.6;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          // Upper head & waist clasp box
          g.arc(50, 26, 11, 0, TAU);
          // Two hands curving around the central waist
          g.moveTo(22, 24); g.quadraticCurveTo(18, 42, 37, 44);
          g.moveTo(78, 24); g.quadraticCurveTo(82, 42, 63, 44);
          g.moveTo(32, 44); g.lineTo(68, 44);
          // Lower graceful seated figure (女 base)
          g.moveTo(50, 44); g.quadraticCurveTo(36, 62, 64, 80);
          g.moveTo(64, 52); g.quadraticCurveTo(56, 70, 32, 82);
          g.moveTo(22, 62); g.lineTo(78, 62);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fff4dc',
            ghostColor: 'rgba(245,200,92,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '重要', sub: '像腰带正中一样最关键的部分', badge: '关键' },
          { word: '想要', sub: '心里真切盼望得到的心愿', badge: '心愿' },
          { word: '只要', sub: '抓住关键条件就能水到渠成', badge: '条件' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(30,15,38,0.92)';
          g.strokeStyle = 'rgba(245,200,92,0.72)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#d4483a';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff4dc';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff4dc';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f5c85c';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(22,12,28,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.07);
          await ctx.caption('初见', '绛紫夜幕的戏台暖灯初亮，两条朱红绸带垂在舞衣两侧等待系起。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sSash',
        label: '系带',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('sash', 800, tk));
          ctx.mode('interact');
          ctx.hint('系紧朱红腰带');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('系紧朱红腰带', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.A4, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('系带', '轻轻一点，收拢朱红绸带，在正中央扣亮鎏金腰扣。', tk, 120);
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.tween(820 * ctx.flags.motionScale, t => {
            ctx.state.sashT = ease.out(t);
            ctx.state.danceGlow = lerp(0.15, 1, t);
          }, tk);
        },
      },
      {
        id: 'sDance',
        label: '翩跹',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('dance', 800, tk));
          await ctx.caption('翩跹', '腰带系稳，彩绸随乐翩跹起舞，正中间正是最关键的要害处。', tk);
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
          await ctx.caption('成字', '古字画着双手叉住腰部中央，后来引申为“重要”与“想要”的“要”。', tk);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.72);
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
            '重要：像腰带正中一样最关键的部分。',
            '想要：心里真切盼望得到的心愿。',
            '只要：抓住关键条件，就能水到渠成。',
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
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点舞台，扬起飘舞的朱红绸光');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 6; k++) {
              const ang = c.rand() * TAU;
              const sp = 0.04 + c.rand() * 0.09;
              c.state.ribbons.push({
                x: ev.world.x, y: ev.world.y,
                vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 0.03,
                w: 4 + c.rand() * 4,
                phase: c.rand() * TAU,
                gold: k % 2 === 0,
                life: 1,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.2);
          };
          await ctx.caption('余韵', '先稳稳抓住最要紧的那一步，再大胆向心里想要的光走去。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
