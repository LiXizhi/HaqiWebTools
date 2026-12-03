// Top #43 Hanzi v2 Story: 自 (zì) — 清荷闻香，照见自己
// Bespoke morning lotus pond boardwalk: veined lotus pads with dewdrops, multi-petal pink lotus,
// golden fragrance wisps rising to the nose ("自" = nose!), and clear water mirror reflecting a bright
// smiling child's face! Design card: hanzi/docs/top043_zi_self.md.

export const meta = {
  id: 'zi_self',
  glyph: '自',
  pinyin: 'zì',
  title: '清荷闻香，照见自己',
  subtitle: '清晨荷塘闻一缕清香，在澄澈如镜的水面里看见微笑的“自”己！',
  tag: '汉字互动故事 · 常用第 43 字',
  meta: '六笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '象形字，甲骨文象正面鼻子之形，古人指鼻表示“自己”；荷塘清波照见自信笑脸为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_zi_self.html',
  theme: {
    bg: '#0e2624',
    paper: '#f6f7f0',
    accent: '#f5cf73',
    accentHi: '#fff1c4',
    cinnabar: '#d65248',
    ink: '#182422',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sScent', label: '闻香' },
    { id: 'sMirror', label: '见己' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '竖', '横折', '横', '横', '横'],
    introCaption: '自一共六笔：先写顶上短撇，再写竖和横折，最后在框里写两横并封底横。',
    doneCaption: '写好了！自，自己的自，自信的自。',
  },
  texts: [
    '清荷闻香，照见自己',
    '清晨荷塘闻一缕清香，在澄澈如镜的水面里看见微笑的“自”己！',
    '汉字互动故事 · 常用第 43 字',
    '六笔规范描红 · 宣纸米字格 · 建议开启声音',
    '象形字，甲骨文象正面鼻子之形，古人指鼻表示“自己”；荷塘清波照见自信笑脸为教学意境，书写依规范楷书。',
    '初见', '闻香', '见己', '成字', '写字', '词意', '余韵',
    '轻嗅荷香平水波',
    '轻点水镜映出自信笑脸',
    '照亮清澈水镜',
    '清晨碧绿荷塘上浮着圆圆荷叶与粉荷苞，水波微微晃动着岸边的倒影。',
    '轻轻一点，深吸一缕清甜荷香，让水面静成一面透亮的水镜。',
    '荷香袅袅升起，清澈水镜里映出一张阳光自信的笑脸，这就是我自己！',
    '甲骨文画着鼻子正面的轮廓，古人指着鼻尖说“我自己”，演变成今天的“自”。',
    '自一共六笔：先写顶上短撇，再写竖和横折，最后在框里写两横并封底横。',
    '写好了！自，自己的自，自信的自。',
    '自己：独一无二、最值得珍惜的本人。',
    '自然：山川草木本来最舒服的模样。',
    '自信：相信自己一定能做好的阳光心态。',
    '认识独一无二的自己，保持真诚与自信，每天都闪闪发光。',
    '轻点晨曦荷塘，绽开粉色花瓣与金光水纹',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makePads() {
    return [
      { dx: -395, dy: 45, rx: 118, ry: 38, dew: 1 },
      { dx: -250, dy: 145, rx: 92, ry: 30, dew: 0 },
      { dx: 365, dy: 55, rx: 124, ry: 40, dew: 1 },
      { dx: 255, dy: 155, rx: 88, ry: 28, dew: 0 },
    ];
  }

  function drawLotusPad(g, x, y, rx, ry, hasDew, clock, reduceMotion) {
    g.save();
    g.translate(x, y);
    const pg = g.createRadialGradient(0, -4, 6, 0, 0, rx);
    pg.addColorStop(0, '#4ca36d');
    pg.addColorStop(1, '#286947');
    g.fillStyle = pg;
    g.beginPath();
    g.ellipse(0, 0, rx, ry, 0, 0.06, TAU - 0.06);
    g.lineTo(0, 0);
    g.closePath();
    g.fill();

    // Radiating leaf veins
    g.strokeStyle = 'rgba(182,238,196,0.34)';
    g.lineWidth = 1.6;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU + 0.3;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * rx * 0.86, Math.sin(a) * ry * 0.86);
      g.stroke();
    }

    if (hasDew) {
      const roll = reduceMotion ? 0 : Math.sin(clock * 0.0024 + x) * 6;
      g.fillStyle = 'rgba(238,255,250,0.88)';
      g.beginPath();
      g.ellipse(roll, -2, 7.5, 5.5, 0, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  function drawLotusFlower(g, x, y, bloom) {
    g.save();
    g.translate(x, y);
    // Stem
    g.strokeStyle = '#3d8558';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, 8);
    g.lineTo(0, 52);
    g.stroke();

    const open = 0.42 + 0.58 * bloom;
    for (const k of [-3, 3, -2, 2, -1, 1, 0]) {
      g.save();
      g.translate(k * 7 * open, Math.abs(k) * 1.5);
      g.rotate(k * 0.22 * open);
      const lg = g.createLinearGradient(0, -34, 0, 12);
      lg.addColorStop(0, '#ffdde6');
      lg.addColorStop(0.65, '#f69eb0');
      lg.addColorStop(1, '#db6b84');
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(0, -34);
      g.quadraticCurveTo(14, -8, 0, 12);
      g.quadraticCurveTo(-14, -8, 0, -34);
      g.fill();
      g.restore();
    }
    // Golden stamen receptacle
    g.fillStyle = '#ffd66b';
    g.beginPath();
    g.ellipse(0, -4, 11 * open, 6, 0, 0, TAU);
    g.fill();
    g.restore();
  }

  // Draws the crystal-clear water-mirror reflection of a smiling child pointing at their nose ("我自己")!
  function drawMirrorFace(g, cx, cy, clarity, jitter) {
    g.save();
    g.translate(cx + jitter, cy);

    // Outer & inner golden water-mirror rings
    g.strokeStyle = `rgba(245,207,115,${(0.32 + clarity * 0.62).toFixed(3)})`;
    g.lineWidth = 3.5;
    g.beginPath();
    g.ellipse(0, 0, 152, 86, 0, 0, TAU);
    g.stroke();

    const mFill = g.createRadialGradient(0, -10, 12, 0, 0, 150);
    mFill.addColorStop(0, mixCol('#1d5852', '#3d998d', clarity));
    mFill.addColorStop(1, mixCol('#143e3a', '#1e615a', clarity));
    g.fillStyle = mFill;
    g.beginPath();
    g.ellipse(0, 0, 148, 82, 0, 0, TAU);
    g.fill();

    // Reflected smiling child face inside the water mirror!
    g.save();
    g.beginPath();
    g.ellipse(0, 0, 144, 78, 0, 0, TAU);
    g.clip();
    g.globalAlpha *= 0.26 + clarity * 0.72;

    // Shoulders / turquoise collar
    g.fillStyle = '#d65248';
    g.beginPath();
    g.ellipse(0, 68, 62, 34, 0, 0, TAU);
    g.fill();

    // Hair & twin buns
    g.fillStyle = '#1e2426';
    g.beginPath();
    g.arc(0, -4, 52, 0, TAU);
    g.arc(-48, -32, 16, 0, TAU);
    g.arc(48, -32, 16, 0, TAU);
    g.fill();

    // Bright smiling face
    g.fillStyle = '#ffe9cf';
    g.beginPath();
    g.arc(0, 2, 44, 0, TAU);
    g.fill();
    // Soft bangs
    g.fillStyle = '#1e2426';
    g.beginPath();
    g.arc(0, -8, 45, Math.PI * 1.12, Math.PI * 1.88);
    g.fill();

    // Sparkling crescent eyes & rosy cheeks
    g.strokeStyle = '#1c2422';
    g.lineWidth = 3.2;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(-17, -2, 7.5, Math.PI * 1.12, Math.PI * 1.88);
    g.stroke();
    g.beginPath();
    g.arc(17, -2, 7.5, Math.PI * 1.12, Math.PI * 1.88);
    g.stroke();

    g.fillStyle = 'rgba(240,118,116,0.45)';
    g.beginPath();
    g.arc(-26, 10, 7, 0, TAU);
    g.arc(26, 10, 7, 0, TAU);
    g.fill();

    // Prominent cute front nose ("自" = nose pictograph!) highlighted gently when clear
    g.strokeStyle = mixCol('#9c684c', '#c84b36', clarity * 0.65);
    g.lineWidth = 3.2;
    g.beginPath();
    g.moveTo(0, -4);
    g.lineTo(-4, 11);
    g.quadraticCurveTo(0, 14, 5, 11);
    g.stroke();

    // Warm confident smile
    g.strokeStyle = '#b8433a';
    g.lineWidth = 3.2;
    g.beginPath();
    g.arc(0, 17, 13, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();

    // Little finger pointing cheerfully toward own nose ("指鼻自称：我自己"!)
    if (clarity > 0.45) {
      const fk = (clarity - 0.45) / 0.55;
      g.strokeStyle = '#ffe9cf';
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(42, 56);
      g.lineTo(lerp(36, 14, fk), lerp(42, 18, fk));
      g.stroke();
    }
    g.restore();

    // Shimmer ripples across water before fully calm
    if (clarity < 0.92) {
      g.strokeStyle = `rgba(255,245,210,${((1 - clarity) * 0.45).toFixed(3)})`;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(-85, -18); g.lineTo(75, -18);
      g.moveTo(-95, 14); g.lineTo(88, 14);
      g.stroke();
    }
    g.restore();
  }

  return {
    ...meta,
    seed: 20261243,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 575 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 215 },
      },
      tall: {
        stage: { cx: 1200, cy: 625 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        scent: { x: 1200, y: 495, z: 1.06 },
        mirror: { x: 1200, y: 515, z: 1.07 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 500, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        scent: { x: 1200, y: 540, z: 1.05 },
        mirror: { x: 1200, y: 560, z: 1.06 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        scent: 0, // 0..1 blooming lotus & inhaling 3 golden scent wisps
        calm: 0, // 0..1 water calming into crystal-clear mirror reflection
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pads: makePads(),
        petals: [],
        ripples: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        scent: 0,
        calm: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pads: makePads(),
        petals: [],
        ripples: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.petals.length - 1; i >= 0; i--) {
        const pt = W.petals[i];
        pt.y += pt.vy * dt;
        pt.x += Math.sin(pt.ph) * 0.03 * dt;
        pt.ph += dt * 0.007;
        pt.life -= dt / 2200;
        if (pt.life <= 0) W.petals.splice(i, 1);
      }
      for (let i = W.ripples.length - 1; i >= 0; i--) {
        const rp = W.ripples[i];
        rp.r += dt * 0.08;
        rp.life -= dt / 1700;
        if (rp.life <= 0) W.ripples.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const sc = ease.out(W.scent);
      const cm = ease.out(W.calm);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0d2624');
      sky.addColorStop(0.42, mixCol('#1c4d47', '#32786e', clamp(sc * 0.5 + cm * 0.5)));
      sky.addColorStop(1, '#0f3330');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Emerald morning lotus pond water surface
        const pond = g.createLinearGradient(0, st.cy - 120, 0, 1080);
        pond.addColorStop(0, mixCol('#1b524c', '#2b7d73', cm));
        pond.addColorStop(1, '#0c2927');
        g.fillStyle = pond;
        g.fillRect(220, st.cy - 120, 1960, 640);

        // Wooden lakeside boardwalk deck at top edge where the viewer leans over the pond!
        g.fillStyle = '#5c3f2c';
        g.fillRect(st.cx - 320, st.cy - 142, 640, 28);
        g.strokeStyle = '#8c6345';
        g.lineWidth = 3;
        for (let px = st.cx - 300; px <= st.cx + 300; px += 40) {
          g.beginPath();
          g.moveTo(px, st.cy - 142);
          g.lineTo(px, st.cy - 114);
          g.stroke();
        }

        // Veined lotus pads with rolling silver dewdrops
        for (const p of W.pads) {
          if (portrait && Math.abs(p.dx) > 310) {
            drawLotusPad(g, st.cx + Math.sign(p.dx) * 235, st.cy + p.dy, p.rx * 0.8, p.ry * 0.8, p.dew, clock, ctx.flags.reduceMotion);
          } else {
            drawLotusPad(g, st.cx + p.dx, st.cy + p.dy, p.rx, p.ry, p.dew, clock, ctx.flags.reduceMotion);
          }
        }

        // Twin pink lotus flowers flanking the mirror reflection
        const lotX1 = st.cx - (portrait ? 175 : 225);
        const lotY1 = st.cy - 8;
        const lotX2 = st.cx + (portrait ? 180 : 235);
        const lotY2 = st.cy + 14;
        drawLotusFlower(g, lotX1, lotY1, sc);
        drawLotusFlower(g, lotX2, lotY2, clamp(sc * 0.85));

        // Golden lotus fragrance wisps curling from the blooming flowers toward the center nose!
        if (sc > 0.04) {
          const wWave = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0035) * 12;
          g.strokeStyle = `rgba(255,224,132,${(0.75 * sc).toFixed(3)})`;
          g.lineWidth = 3.2;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(lotX1, lotY1 - 36);
          g.quadraticCurveTo(st.cx - 95, st.cy - 92 + wWave, st.cx - 8, st.cy - 112);
          g.moveTo(lotX2, lotY2 - 34);
          g.quadraticCurveTo(st.cx + 95, st.cy - 86 - wWave, st.cx + 8, st.cy - 112);
          g.stroke();
        }

        // Central pond water-mirror reflection showing the smiling child & nose ("我自己")!
        const jitter = (1 - cm) * (ctx.flags.reduceMotion ? 5 : Math.sin(clock * 0.008) * 14);
        drawMirrorFace(g, st.cx, st.cy + 62, clamp(sc * 0.25 + cm * 0.75), jitter);

        // Soft morning mist wisps before scent clears them
        if (sc < 0.92) {
          g.fillStyle = `rgba(226,246,242,${((1 - sc) * 0.26).toFixed(3)})`;
          g.beginPath();
          g.ellipse(st.cx - 90, st.cy + 36, 175, 36, 0, 0, TAU);
          g.ellipse(st.cx + 95, st.cy + 78, 165, 34, 0, 0, TAU);
          g.fill();
        }

        // Interactive golden ripples & pink lotus petals
        for (const rp of W.ripples) {
          g.strokeStyle = `rgba(245,207,115,${(clamp(rp.life) * 0.75).toFixed(3)})`;
          g.lineWidth = 2.6;
          g.beginPath();
          g.ellipse(rp.x, rp.y, rp.r, rp.r * 0.44, 0, 0, TAU);
          g.stroke();
        }
        for (const pt of W.petals) {
          g.fillStyle = `rgba(246,158,176,${clamp(pt.life).toFixed(3)})`;
          g.beginPath();
          g.ellipse(pt.x, pt.y, 11, 6.5, pt.ph, 0, TAU);
          g.fill();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(9,24,22,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan board + Oracle-bone front nose pictograph -> Small Seal -> Kaishu "自"
      if (W.plateAlpha > 0.01 || W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);

        if (W.plateAlpha > 0.01) {
          drawWritingBoard(g, 'xuan', W.plateAlpha);
        }

        if (W.sealAlpha > 0.01) {
          const stg = clamp(W.ancientStage);
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.lineWidth = 4.0;
          g.lineCap = 'round';
          g.lineJoin = 'round';

          // Top nose bridge crest highlighted in cinnabar
          g.strokeStyle = '#b84236';
          g.beginPath();
          g.moveTo(52, 13);
          g.lineTo(44, 29);
          g.stroke();

          // Symmetrical oracle-bone nose wings -> square regular box in deep ink-brown
          g.strokeStyle = '#2d3a36';
          g.beginPath();
          g.moveTo(30, 30);
          g.quadraticCurveTo(lerp(22, 30, stg), 60, 32, 84);
          g.moveTo(30, 30);
          g.lineTo(70, 30);
          g.quadraticCurveTo(lerp(78, 70, stg), 60, 68, 84);
          g.moveTo(31, 48);
          g.lineTo(69, 48);
          g.moveTo(31, 66);
          g.lineTo(69, 66);
          g.moveTo(32, 84);
          g.lineTo(68, 84);
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#182422',
            ghostColor: 'rgba(138,74,28,0.2)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords upper scroll banner
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '自己', sub: '独一无二、最值得珍惜的本人。', badge: '本我' },
          { word: '自然', sub: '山川草木本来最舒服的模样。', badge: '天地' },
          { word: '自信', sub: '相信自己一定能做好的阳光心态。', badge: '阳光' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(246,247,240,0.95)';
          g.strokeStyle = '#c89e4b';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#d65248';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f6f7f0';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#182422';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#2d6352';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#fff1c4' : 'rgba(246,247,240,0.45)';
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
          ctx.sound.water(0.45, 0.035);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '清晨碧绿荷塘上浮着圆圆荷叶与粉荷苞，水波微微晃动着岸边的倒影。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sScent',
        label: '闻香',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('scent', 800, tk));
          ctx.mode('interact');
          ctx.hint('轻嗅荷香平水波');

          let busy = false;
          let idleSince = ctx.clock;

          const inhaleStep = async delta => {
            if (busy || ctx.state.scent >= 0.99) return;
            busy = true;
            const from = ctx.state.scent;
            const to = clamp(from + delta, 0, 1);
            ctx.sound.pluck(RT.PENTA[Math.min(9, 4 + Math.round(to * 4))], 0.1, 1.4);
            await ctx.tween(460 * ctx.flags.motionScale, t => {
              ctx.state.scent = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('轻嗅荷香平水波', () => ctx.bg(inhaleStep(0.5)));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              c.bg(inhaleStep(0.5));
            } else if (ev.type === 'move') {
              c.state.scent = clamp(c.state.scent + 0.035, 0, 1);
            }
          };

          await ctx.caption('闻香', '轻轻一点，深吸一缕清甜荷香，让水面静成一面透亮的水镜。', tk, 120);
          while (ctx.state.scent < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) {
              await inhaleStep(0.52);
            }
          }
          ctx.state.scent = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sMirror',
        label: '见己',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('mirror', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点水镜映出自信笑脸');
          let clear = false;
          const calmMirror = async () => {
            if (clear) return;
            clear = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            const st = ctx.layout.stage;
            ctx.state.ripples.push({ x: st.cx, y: st.cy + 62, r: 24, life: 1 });
            ctx.sound.water(0.36, 0.032);
            ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
            await ctx.tween(780 * ctx.flags.motionScale, t => {
              ctx.state.calm = ease.out(t);
            }, tk);
          };

          ctx.action('照亮清澈水镜', () => ctx.bg(calmMirror()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(calmMirror());
          };

          await ctx.caption('见己', '荷香袅袅升起，清澈水镜里映出一张阳光自信的笑脸，这就是我自己！', tk, 120);
          const t0 = ctx.clock;
          while (!clear) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await calmMirror();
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
            ctx.state.morphFade = t * 0.82;
            ctx.state.veil = t * 0.45;
            ctx.state.plateAlpha = ease.out(t);
            ctx.state.sealAlpha = ease.out(t);
            ctx.state.ancientStage = 0;
          }, tk);
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.09, 1.3);
          await ctx.caption('成字', '甲骨文画着鼻子正面的轮廓，古人指着鼻尖说“我自己”，演变成今天的“自”。', tk);
          await ctx.tween(560 * ctx.flags.motionScale, t => {
            ctx.state.ancientStage = ease.inOut(t);
          }, tk);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.7);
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
            ctx.state.morphFade = lerp(0.82, 0.12, t);
            ctx.state.veil = lerp(0.45, 0.14, t);
          }, tk);
          const rows = [
            '自己：独一无二、最值得珍惜的本人。',
            '自然：山川草木本来最舒服的模样。',
            '自信：相信自己一定能做好的阳光心态。',
          ];
          const st = ctx.layout.stage;
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.ripples.push({ x: st.cx, y: st.cy + 62, r: 22, life: 0.9 });
            ctx.sound.pluck(RT.PENTA[(i * 2 + 4) % RT.PENTA.length], 0.09, 1.3);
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
            ctx.state.morphFade = lerp(0.12, 0, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点晨曦荷塘，绽开粉色花瓣与金光水纹');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.ripples.push({ x: ev.world.x, y: ev.world.y, r: 16, life: 1 });
            for (let k = 0; k < 5; k++) {
              c.state.petals.push({
                x: ev.world.x + (c.rand() - 0.5) * 40,
                y: ev.world.y + (c.rand() - 0.5) * 18,
                vy: -0.045 - c.rand() * 0.04,
                ph: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '认识独一无二的自己，保持真诚与自信，每天都闪闪发光。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
