// Top #37 Hanzi v2 Story: 子 (zǐ) — 摇篮风铃，笑展双臂
// Bespoke warm nursery arched lattice window with golden crescent moon outside, 3 real 5-point star
// wind-chimes, woven rattan cradle, and giggling baby with rosy cheeks & outstretched arms! Design card: hanzi/docs/top037_zi.md.

export const meta = {
  id: 'zi',
  glyph: '子',
  pinyin: 'zǐ',
  title: '摇篮风铃，笑展双臂',
  subtitle: '暖黄窗边摇响星星风铃，摇篮里的小娃娃开心地张开双臂！',
  tag: '汉字互动故事 · 常用第 37 字',
  meta: '三笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '象形字，甲骨文象襁褓中张开双臂的幼儿之形，引申为儿女与植物种子；暖灯摇篮轻摇风铃为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_zi.html',
  theme: {
    bg: '#1a1321',
    paper: '#fbf5ea',
    accent: '#f4ba5e',
    accentHi: '#ffecb8',
    cinnabar: '#df5b48',
    ink: '#221a1e',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sChime', label: '摇铃' },
    { id: 'sJoy', label: '欢笑' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['横撇', '弯钩', '横'],
    introCaption: '子一共三笔：先写上面的横撇，再写稳稳的弯钩，最后一长横像张开的双臂。',
    doneCaption: '写好了！子，孩子的子，种子的子。',
  },
  texts: [
    '摇篮风铃，笑展双臂',
    '暖黄窗边摇响星星风铃，摇篮里的小娃娃开心地张开双臂！',
    '汉字互动故事 · 常用第 37 字',
    '三笔规范描红 · 缣帛底板 · 建议开启声音',
    '象形字，甲骨文象襁褓中张开双臂的幼儿之形，引申为儿女与植物种子；暖灯摇篮轻摇风铃为教学意境，书写依规范楷书。',
    '初见', '摇铃', '欢笑', '成字', '写字', '词意', '余韵',
    '轻摇星星风铃',
    '轻点摇篮逗小宝宝笑展双臂',
    '逗宝宝开心张臂',
    '弯月挂在紫夜窗外，暖灯下的藤编摇篮上方垂着一串金色星星风铃。',
    '轻轻一点，拨响窗前的星星风铃，逗摇篮里的小宝宝开心一笑。',
    '风铃叮咚作响，襁褓里的小娃娃咯咯笑着，欢快地向两边张开双臂！',
    '甲骨文上面是圆圆脑袋，下面是襁褓，中间一横正是张开双臂的“子”。',
    '子一共三笔：先写上面的横撇，再写稳稳的弯钩，最后一长横像张开的双臂。',
    '写好了！子，孩子的子，种子的子。',
    '孩子：正在快乐长大的小朋友。',
    '种子：藏着整棵大树希望的小小果实。',
    '子女：父母最疼爱的儿女。',
    '每一个孩子都像一颗充满希望的种子，带着温暖的爱快乐长大。',
    '轻点暖夜窗台，飘起叮咚作响的金色星铃',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeNightStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 26 }, () => ({
      dx: (r() - 0.5) * 440,
      dy: -430 + r() * 380,
      rad: 1.3 + r() * 2.1,
      ph: r() * TAU,
    }));
  }

  function drawStar(g, x, y, r, rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r : r * 0.44;
      const a = (i / 10) * TAU - Math.PI / 2;
      if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    g.closePath();
    g.fill();
    g.restore();
  }

  function drawCrescentMoon(g, cx, cy, r) {
    g.save();
    const mg = g.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.6);
    mg.addColorStop(0, 'rgba(255,238,182,0.52)');
    mg.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = mg;
    g.beginPath();
    g.arc(cx, cy, r * 2.6, 0, TAU);
    g.fill();

    g.fillStyle = '#ffecb2';
    g.beginPath();
    g.arc(cx, cy, r, 0, TAU);
    g.fill();
    g.fillStyle = '#142038';
    g.beginPath();
    g.arc(cx + r * 0.42, cy - r * 0.24, r * 0.86, 0, TAU);
    g.fill();
    g.restore();
  }

  return {
    ...meta,
    seed: 20261237,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 575, winR: 265 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 215 },
      },
      tall: {
        stage: { cx: 1200, cy: 625, winR: 235 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        chime: { x: 1200, y: 485, z: 1.07 },
        joy: { x: 1200, y: 505, z: 1.05 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 490, z: 1.0 },
        finale: { x: 1200, y: 500, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        chime: { x: 1200, y: 530, z: 1.05 },
        joy: { x: 1200, y: 550, z: 1.03 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 535, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        chimes: [0, 0, 0], // 3 star wind-chimes rung
        reach: 0, // 0..1 baby waking & joyfully stretching wide arms!
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeNightStars(3701),
        bells: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        chimes: [0, 0, 0],
        reach: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeNightStars(3701),
        bells: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.bells.length - 1; i >= 0; i--) {
        const b = W.bells[i];
        b.y += b.vy * dt;
        b.x += Math.sin(b.ph) * 0.03 * dt;
        b.ph += dt * 0.008;
        b.life -= dt / 2100;
        if (b.life <= 0) W.bells.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const chimeAvg = (W.chimes[0] + W.chimes[1] + W.chimes[2]) / 3;
      const rc = ease.out(W.reach);

      // Warm plum-violet nursery wall interior
      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, '#16101c');
      bg.addColorStop(0.55, mixCol('#291d30', '#3d2a3a', clamp(chimeAvg * 0.4 + rc * 0.6)));
      bg.addColorStop(1, '#1e1419');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Wooden wainscot windowsill shelf
        g.fillStyle = '#3b261e';
        g.fillRect(260, st.cy + 26, 1880, 420);
        g.fillStyle = '#6c4732';
        g.fillRect(st.cx - st.winR - 46, st.cy + 14, (st.winR + 46) * 2, 22);

        // Arched wooden window framing starry night sky + golden crescent moon!
        g.save();
        g.beginPath();
        g.arc(st.cx, st.cy - 215, st.winR, Math.PI, 0, false);
        g.lineTo(st.cx + st.winR, st.cy + 16);
        g.lineTo(st.cx - st.winR, st.cy + 16);
        g.closePath();
        g.clip();

        const winSky = g.createLinearGradient(0, st.cy - 480, 0, st.cy + 16);
        winSky.addColorStop(0, '#0e192d');
        winSky.addColorStop(1, '#1c3152');
        g.fillStyle = winSky;
        g.fillRect(st.cx - st.winR, st.cy - 490, st.winR * 2, 520);

        for (const s of W.stars) {
          const tw = ctx.flags.reduceMotion ? 0.7 : 0.35 + 0.65 * Math.sin(clock * 0.003 + s.ph);
          g.fillStyle = `rgba(255,238,188,${tw.toFixed(3)})`;
          g.beginPath();
          g.arc(st.cx + s.dx, st.cy + s.dy, s.rad, 0, TAU);
          g.fill();
        }

        // Golden crescent moon outside window ("弯月挂在紫夜窗外"!)
        drawCrescentMoon(g, st.cx - st.winR * 0.46, st.cy - 345, 34);

        // Soft night cloud outside window sill
        g.fillStyle = 'rgba(182,205,235,0.16)';
        g.beginPath();
        g.ellipse(st.cx + 95, st.cy - 24, 155, 32, 0, 0, TAU);
        g.fill();
        g.restore();

        // Draped soft side curtains & carved wooden window arch frame
        g.fillStyle = 'rgba(168,78,76,0.45)';
        g.beginPath();
        g.moveTo(st.cx - st.winR, st.cy - 260);
        g.quadraticCurveTo(st.cx - st.winR + 55, st.cy - 110, st.cx - st.winR + 18, st.cy + 14);
        g.lineTo(st.cx - st.winR, st.cy + 14);
        g.closePath();
        g.fill();
        g.beginPath();
        g.moveTo(st.cx + st.winR, st.cy - 260);
        g.quadraticCurveTo(st.cx + st.winR - 55, st.cy - 110, st.cx + st.winR - 18, st.cy + 14);
        g.lineTo(st.cx + st.winR, st.cy + 14);
        g.closePath();
        g.fill();

        g.strokeStyle = '#754e37';
        g.lineWidth = 14;
        g.beginPath();
        g.arc(st.cx, st.cy - 215, st.winR, Math.PI, 0, false);
        g.lineTo(st.cx + st.winR, st.cy + 16);
        g.lineTo(st.cx - st.winR, st.cy + 16);
        g.closePath();
        g.stroke();

        // Hanging bamboo crossbar & 3 real 5-pointed golden star wind-chimes!
        const barY = st.cy - 285;
        const barSwing = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0036) * (3 + chimeAvg * 12);
        g.strokeStyle = '#d9a45b';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(st.cx, st.cy - 215 - st.winR + 8);
        g.lineTo(st.cx + barSwing * 0.4, barY);
        g.moveTo(st.cx - 118 + barSwing * 0.4, barY);
        g.lineTo(st.cx + 118 + barSwing * 0.4, barY);
        g.stroke();

        const chimeXs = [-88, 0, 88];
        const chimeLens = [56, 72, 56];
        for (let i = 0; i < 3; i++) {
          const lit = ease.out(W.chimes[i]);
          const indivSw = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.006 + i * 1.4) * (2 + lit * 14);
          const ax = st.cx + chimeXs[i] + barSwing * 0.4;
          const sx = ax + indivSw;
          const sy = barY + chimeLens[i];

          g.strokeStyle = '#f4ba5e';
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(ax, barY);
          g.lineTo(sx, sy);
          g.stroke();

          if (lit > 0.05) {
            const sg = g.createRadialGradient(sx, sy, 2, sx, sy, 38);
            sg.addColorStop(0, `rgba(255,244,198,${(0.8 * lit).toFixed(3)})`);
            sg.addColorStop(1, 'rgba(244,186,94,0)');
            g.fillStyle = sg;
            g.beginPath();
            g.arc(sx, sy, 38, 0, TAU);
            g.fill();
          }
          g.fillStyle = mixCol('#cfa05a', '#fff0be', 0.35 + lit * 0.65);
          drawStar(g, sx, sy, 15 + lit * 4, indivSw * 0.02);
        }

        // Warm golden nursery lamp glow enveloping the cradle
        const glow = g.createRadialGradient(st.cx, st.cy + 30, 18, st.cx, st.cy + 30, 270);
        glow.addColorStop(0, `rgba(244,186,94,${(0.34 + rc * 0.38).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(244,186,94,0)');
        g.fillStyle = glow;
        g.beginPath();
        g.arc(st.cx, st.cy + 30, 270, 0, TAU);
        g.fill();

        // Woven rattan cradle & expressive baby stretching wide joyful arms ("子"!)
        const rock = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0032) * (0.03 + rc * 0.055);
        g.save();
        g.translate(st.cx, st.cy + 78);
        g.rotate(rock);

        // Baby swaddle torso
        g.fillStyle = '#df5b48';
        g.beginPath();
        g.ellipse(0, -24, 48, 56, 0, 0, TAU);
        g.fill();
        // Golden cloud embroidery collar on swaddle
        g.strokeStyle = '#ffd98a';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, -56, 28, 0.15 * Math.PI, 0.85 * Math.PI);
        g.stroke();

        // Outstretched joyful arms + little hands (the iconic horizontal stroke of 子!)
        const armSpan = lerp(36, 126, rc);
        const armLift = lerp(-44, -74, rc);
        g.strokeStyle = '#df5b48';
        g.lineWidth = 20;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(-armSpan, armLift);
        g.quadraticCurveTo(0, -52, armSpan, armLift);
        g.stroke();
        g.fillStyle = '#ffe5cc';
        g.beginPath();
        g.arc(-armSpan - 4, armLift, 10, 0, TAU);
        g.arc(armSpan + 4, armLift, 10, 0, TAU);
        g.fill();

        // Baby round head, soft hair curl & rosy cheeks ("圆圆脑袋、咯咯笑着"!)
        g.fillStyle = '#ffe5cc';
        g.beginPath();
        g.arc(0, -110, 35, 0, TAU);
        g.fill();
        // Cute baby hair tuft at crown
        g.strokeStyle = '#33221e';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(-2, -143);
        g.quadraticCurveTo(8, -156, 16, -144);
        g.stroke();

        // Eyes: peacefully sleeping arcs -> happy crescent laughing eyes + open laughing mouth!
        g.strokeStyle = '#2d1c1a';
        g.lineWidth = 2.6;
        if (rc < 0.35) {
          g.beginPath();
          g.arc(-12, -112, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
          g.stroke();
          g.beginPath();
          g.arc(12, -112, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
          g.stroke();
          g.beginPath();
          g.arc(0, -98, 4.5, 0.15 * Math.PI, 0.85 * Math.PI);
          g.stroke();
        } else {
          g.beginPath();
          g.arc(-12, -110, 6, Math.PI * 1.12, Math.PI * 1.88);
          g.stroke();
          g.beginPath();
          g.arc(12, -110, 6, Math.PI * 1.12, Math.PI * 1.88);
          g.stroke();
          g.fillStyle = '#d94d43';
          g.beginPath();
          g.arc(0, -98, 8 * rc, 0, Math.PI, false);
          g.closePath();
          g.fill();
        }
        // Rosy cheeks
        g.fillStyle = 'rgba(242,116,108,0.46)';
        g.beginPath();
        g.arc(-20, -102, 6, 0, TAU);
        g.arc(20, -102, 6, 0, TAU);
        g.fill();

        // Woven rattan cradle basket with cream quilt trim & diagonal rattan weave
        g.fillStyle = '#b37d49';
        g.beginPath();
        g.arc(0, -10, 158, 0, Math.PI, false);
        g.closePath();
        g.fill();
        g.save();
        g.beginPath();
        g.arc(0, -10, 154, 0.04 * Math.PI, 0.96 * Math.PI, false);
        g.closePath();
        g.clip();
        g.strokeStyle = 'rgba(92,55,24,0.45)';
        g.lineWidth = 3;
        for (let k = -180; k <= 180; k += 26) {
          g.beginPath();
          g.moveTo(k, -14); g.lineTo(k + 90, 150);
          g.moveTo(k, -14); g.lineTo(k - 90, 150);
          g.stroke();
        }
        g.restore();

        // Soft cream quilted rim & golden rattan border
        g.strokeStyle = '#fbf5ea';
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(-158, -10);
        g.lineTo(158, -10);
        g.stroke();
        g.strokeStyle = '#f4ba5e';
        g.lineWidth = 4.5;
        g.beginPath();
        g.arc(0, -10, 158, 0, Math.PI, false);
        g.stroke();
        g.restore();

        // Floating golden star-notes
        for (const b of W.bells) {
          g.fillStyle = `rgba(255,238,186,${clamp(b.life).toFixed(3)})`;
          drawStar(g, b.x, b.y, 9, b.ph * 0.3);
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(18,12,22,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Silk board + Oracle-bone swaddled baby -> Small Seal -> Kaishu "子"
      if (W.plateAlpha > 0.01 || W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);

        if (W.plateAlpha > 0.01) {
          drawWritingBoard(g, 'silk', W.plateAlpha);
        }

        if (W.sealAlpha > 0.01) {
          const stg = clamp(W.ancientStage);
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.lineWidth = 4.0;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Head & swaddled curved body
          g.strokeStyle = '#ffecb8';
          g.beginPath();
          g.arc(50, 26, lerp(13, 11, stg), 0, TAU);
          g.moveTo(50, 38);
          g.quadraticCurveTo(57, 68, 45, 86);
          g.lineTo(39, 80);
          g.stroke();
          // Outstretched arms highlighted in warm coral-gold
          g.strokeStyle = '#ff9c7d';
          g.beginPath();
          g.moveTo(16, 52);
          g.quadraticCurveTo(50, lerp(46, 52, stg), 84, 52);
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.2,
            inkColor: '#f7ebd0',
            ghostColor: 'rgba(240,214,158,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords upper scroll banner
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '孩子', sub: '正在快乐长大的小朋友。', badge: '童年' },
          { word: '种子', sub: '藏着整棵大树希望的小小果实。', badge: '希望' },
          { word: '子女', sub: '父母最疼爱的儿女。', badge: '亲情' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(31,21,35,0.94)';
          g.strokeStyle = 'rgba(244,186,94,0.82)';
          g.lineWidth = 2.6;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#df5b48';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#fbf5ea';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#fbf5ea';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#f4ba5e';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#ffecb8' : 'rgba(251,245,234,0.42)';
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
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '弯月挂在紫夜窗外，暖灯下的藤编摇篮上方垂着一串金色星星风铃。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sChime',
        label: '摇铃',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('chime', 800, tk));
          ctx.mode('interact');
          ctx.hint('轻摇星星风铃');

          const notes = [ctx.sound.NOTE.E5, ctx.sound.NOTE.G5, ctx.sound.NOTE.C6];
          let nextIdx = 0;
          let busy = false;
          let idleSince = ctx.clock;

          const ringOne = async idx => {
            if (busy || idx >= 3) return;
            busy = true;
            const st = ctx.layout.stage;
            const sx = st.cx + [-88, 0, 88][idx];
            const sy = st.cy - 220;
            ctx.sound.bell(notes[idx], 0.1);
            ctx.state.bells.push({ x: sx, y: sy, vy: -0.05, ph: idx, life: 1 });
            await ctx.tween(320 * ctx.flags.motionScale, t => {
              ctx.state.chimes[idx] = ease.out(t);
            }, tk);
            nextIdx = Math.max(nextIdx, idx + 1);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('轻摇星星风铃', () => {
            const target = ctx.state.chimes.findIndex(v => v < 0.9);
            if (target >= 0) ctx.bg(ringOne(target));
          });
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              const target = c.state.chimes.findIndex(v => v < 0.9);
              if (target >= 0) c.bg(ringOne(target));
            } else if (ev.type === 'move') {
              const st = c.layout.stage;
              [-88, 0, 88].forEach((dx, idx) => {
                if (c.state.chimes[idx] < 0.1 && Math.abs(ev.world.x - (st.cx + dx)) < 55) {
                  c.state.chimes[idx] = 1;
                  c.sound.bell(notes[idx], 0.09);
                  c.state.bells.push({ x: st.cx + dx, y: st.cy - 220, vy: -0.05, ph: idx, life: 1 });
                }
              });
            }
          };

          await ctx.caption('摇铃', '轻轻一点，拨响窗前的星星风铃，逗摇篮里的小宝宝开心一笑。', tk, 120);
          while (ctx.state.chimes.some(v => v < 0.98)) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3200)) {
              const target = ctx.state.chimes.findIndex(v => v < 0.98);
              if (target >= 0) await ringOne(target);
            }
          }
          ctx.state.chimes = [1, 1, 1];
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sJoy',
        label: '欢笑',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('joy', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点摇篮逗小宝宝笑展双臂');
          let joyDone = false;
          const wakeBaby = async () => {
            if (joyDone) return;
            joyDone = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.pluck(ctx.sound.NOTE.G5, 0.1, 1.3);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.1);
            await ctx.tween(780 * ctx.flags.motionScale, t => {
              ctx.state.reach = ease.out(t);
            }, tk);
          };

          ctx.action('逗宝宝开心张臂', () => ctx.bg(wakeBaby()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(wakeBaby());
          };

          await ctx.caption('欢笑', '风铃叮咚作响，襁褓里的小娃娃咯咯笑着，欢快地向两边张开双臂！', tk, 120);
          const t0 = ctx.clock;
          while (!joyDone) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await wakeBaby();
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
          await ctx.caption('成字', '甲骨文上面是圆圆脑袋，下面是襁褓，中间一横正是张开双臂的“子”。', tk);
          await ctx.tween(540 * ctx.flags.motionScale, t => {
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
            '孩子：正在快乐长大的小朋友。',
            '种子：藏着整棵大树希望的小小果实。',
            '子女：父母最疼爱的儿女。',
          ];
          const st = ctx.layout.stage;
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.bells.push({ x: st.cx + (i - 1) * 85, y: st.cy - 220, vy: -0.04, ph: i, life: 0.9 });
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
          ctx.hint('轻点暖夜窗台，飘起叮咚作响的金色星铃');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 4; k++) {
              c.state.bells.push({
                x: ev.world.x + (c.rand() - 0.5) * 44,
                y: ev.world.y + (c.rand() - 0.5) * 20,
                vy: -0.05 - c.rand() * 0.05,
                ph: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '每一个孩子都像一颗充满希望的种子，带着温暖的爱快乐长大。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
