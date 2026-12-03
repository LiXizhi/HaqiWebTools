// Top #38 Hanzi v2 Story: 那 (nà) — 登台远眺，点亮那边
// Bespoke crisp autumn maple pavilion terrace in foreground, layered cloud valleys & migrating geese,
// golden swallowtail kite soaring to ignite "那" distant walled town beacon tower! Design card: hanzi/docs/top038_na.md.

export const meta = {
  id: 'na',
  glyph: '那',
  pinyin: 'nà',
  title: '登台远眺，点亮那边',
  subtitle: '站在晴秋望远台上顺着风向远望，点亮云山尽头“那”座暖金灯塔！',
  tag: '汉字互动故事 · 常用第 38 字',
  meta: '六笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '右耳刀由“邑”演变表城邑远地，后用作远指代词“那里、那边”；秋台远眺点亮远山风车塔为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_na.html',
  theme: {
    bg: '#13233a',
    paper: '#f7f4eb',
    accent: '#f7bf59',
    accentHi: '#ffecb5',
    cinnabar: '#cc4d38',
    ink: '#1a2029',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sPoint', label: '远眺' },
    { id: 'sAfar', label: '彼处' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横折钩', '横', '横', '撇', '横撇弯钩', '竖'],
    introCaption: '那一共六笔：先写左边横折钩、两横和竖撇，再写右耳刀的横撇弯钩与悬针竖。',
    doneCaption: '写好了！那，那里的那，那边的那。',
  },
  texts: [
    '登台远眺，点亮那边',
    '站在晴秋望远台上顺着风向远望，点亮云山尽头“那”座暖金灯塔！',
    '汉字互动故事 · 常用第 38 字',
    '六笔规范描红 · 宣纸米字格 · 建议开启声音',
    '右耳刀由“邑”演变表城邑远地，后用作远指代词“那里、那边”；秋台远眺点亮远山风车塔为教学情景，书写依规范楷书。',
    '初见', '远眺', '彼处', '成字', '写字', '词意', '余韵',
    '放眼点亮远方高塔',
    '轻点远山城塔绽放灿烂灯火',
    '点亮那边灯塔',
    '秋高气爽的观景木台前铺着层层白云，远远的青山顶上立着一座小小城塔。',
    '轻轻一点，顺着目光送出一缕金风，去点亮远方山头上的那座灯塔。',
    '金风掠过云海，远山那边的城塔亮起灿烂灯火，看得清清楚楚！',
    '右边双耳旁本代表远处的城邑，后来专门指代离我们较远的“那”。',
    '那一共六笔：先写左边横折钩、两横和竖撇，再写右耳刀的横撇弯钩与悬针竖。',
    '写好了！那，那里的那，那边的那。',
    '那里：离我们有一段距离的远方位置。',
    '那边：手指望过去的对岸或远处。',
    '那时：记忆里曾经走过的某段时光。',
    '近看脚下每一步，也常抬头望望远方那里闪亮的风景。',
    '轻点晴秋长空，放飞飞往远方的金色纸鸢光点',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeValleyClouds(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 10 }, (_, i) => ({
      x: 420 + i * 165 + r() * 35,
      y: 505 + (i % 3) * 44,
      rx: 120 + r() * 65,
      ry: 24 + r() * 10,
      ph: r() * TAU,
    }));
  }

  function drawSwallowKite(g, x, y, ang, scale) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.scale(scale, scale);
    // Golden diamond wings
    g.fillStyle = '#ffdf85';
    g.strokeStyle = '#c84b36';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(18, 0);
    g.lineTo(-4, -18);
    g.lineTo(-14, 0);
    g.lineTo(-4, 18);
    g.closePath();
    g.fill();
    g.stroke();
    // Twin fluttering swallowtail ribbons
    g.strokeStyle = '#f7bf59';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-14, -3);
    g.quadraticCurveTo(-30, -10, -44, -6);
    g.moveTo(-14, 3);
    g.quadraticCurveTo(-30, 10, -44, 6);
    g.stroke();
    g.restore();
  }

  return {
    ...meta,
    seed: 20261238,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 590, nearX: 930, farX: 1490, farY: 360 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 215 },
      },
      tall: {
        stage: { cx: 1200, cy: 640, nearX: 1020, farX: 1380, farY: 395 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        point: { x: 1215, y: 495, z: 1.05 },
        afar: { x: 1285, y: 455, z: 1.1 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        point: { x: 1205, y: 540, z: 1.04 },
        afar: { x: 1245, y: 495, z: 1.08 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        kiteProg: 0, // 0..1 kite flying from foreground terrace to distant peak
        towerLit: 0, // 0..1 distant walled town & beacon tower lighting up
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        clouds: makeValleyClouds(3801),
        kites: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        kiteProg: 0,
        towerLit: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        clouds: makeValleyClouds(3801),
        kites: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.kites.length - 1; i >= 0; i--) {
        const kt = W.kites[i];
        kt.x += kt.vx * dt;
        kt.y += kt.vy * dt;
        kt.life -= dt / 2300;
        if (kt.life <= 0) W.kites.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const kp = ease.out(W.kiteProg);
      const tl = ease.out(W.towerLit);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0f1d33');
      sky.addColorStop(0.55, mixCol('#244369', '#386899', clamp(kp * 0.4 + tl * 0.6)));
      sky.addColorStop(1, '#de965d');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Migrating autumn geese V-flock high in the sky
        const gx0 = st.cx - 80 + (ctx.flags.reduceMotion ? 0 : ((clock * 0.018) % 420));
        const gy0 = 215;
        g.strokeStyle = 'rgba(255,244,225,0.68)';
        g.lineWidth = 2.2;
        for (let b = 0; b < 5; b++) {
          const bx = gx0 - b * 22;
          const by = gy0 + Math.abs(b - 2) * 11;
          const flap = ctx.flags.reduceMotion ? 3 : Math.sin(clock * 0.01 + b) * 4;
          g.beginPath();
          g.moveTo(bx - 7, by + flap);
          g.quadraticCurveTo(bx, by - 3, bx + 7, by + flap);
          g.stroke();
        }

        // Far horizon ridge & prominent distant mountain peak ("那" — over there!)
        const tx = st.farX;
        const ty = st.farY;
        g.fillStyle = '#253d5e';
        g.beginPath();
        g.moveTo(220, 740);
        g.quadraticCurveTo(720, 465, 1140, 565);
        g.quadraticCurveTo(tx - 60, ty + 10, tx, ty + 24);
        g.quadraticCurveTo(tx + 120, ty + 45, 2180, 620);
        g.lineTo(2180, 1080);
        g.lineTo(220, 1080);
        g.closePath();
        g.fill();

        // Distant walled town battlements ("邑"!) & crimson beacon watchtower on the peak
        if (tl > 0.02 || kp > 0.8) {
          const glowAmt = clamp((kp - 0.8) * 1.5 + tl * 0.9);
          const tg = g.createRadialGradient(tx, ty - 48, 8, tx, ty - 48, 220);
          tg.addColorStop(0, `rgba(255,240,188,${(0.88 * glowAmt).toFixed(3)})`);
          tg.addColorStop(0.5, `rgba(247,191,89,${(0.32 * glowAmt).toFixed(3)})`);
          tg.addColorStop(1, 'rgba(247,191,89,0)');
          g.fillStyle = tg;
          g.beginPath();
          g.arc(tx, ty - 48, 220, 0, TAU);
          g.fill();

          // Sweeping lighthouse beams when tower is lit!
          if (tl > 0.2) {
            const sweep = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.002) * 0.14;
            g.save();
            g.translate(tx, ty - 44);
            g.rotate(sweep);
            g.fillStyle = `rgba(255,234,168,${(0.22 * tl).toFixed(3)})`;
            g.beginPath();
            g.moveTo(0, 0); g.lineTo(-260, -68); g.lineTo(-260, 26); g.closePath();
            g.moveTo(0, 0); g.lineTo(260, -68); g.lineTo(260, 26); g.closePath();
            g.fill();
            g.restore();
          }
        }

        // Stone city wall with crenellations ("邑" ancient walled town!)
        g.fillStyle = '#3a4f69';
        g.fillRect(tx - 78, ty + 2, 156, 38);
        for (let cx = tx - 74; cx <= tx + 62; cx += 22) {
          g.fillRect(cx, ty - 7, 13, 10);
        }
        // Warm town gate arch & windows
        g.fillStyle = mixCol('#242f40', '#ffd97d', tl);
        g.beginPath();
        g.arc(tx, ty + 40, 11, Math.PI, 0, false);
        g.fill();

        // Crimson multi-eave beacon tower
        g.fillStyle = '#cc4d38';
        g.fillRect(tx - 24, ty - 60, 48, 64);
        g.fillStyle = '#253347';
        g.beginPath();
        g.moveTo(tx - 38, ty - 56);
        g.quadraticCurveTo(tx, ty - 84, tx + 38, ty - 56);
        g.closePath();
        g.fill();
        g.beginPath();
        g.moveTo(tx - 32, ty - 26);
        g.quadraticCurveTo(tx, ty - 44, tx + 32, ty - 26);
        g.closePath();
        g.fill();
        // Glowing beacon lantern window
        g.fillStyle = mixCol('#66564a', '#fff4c7', clamp(kp * 0.35 + tl * 0.85));
        g.beginPath();
        g.arc(tx, ty - 44, 12 + tl * 3, 0, TAU);
        g.fill();

        // Cloud sea ribbons drifting across the wide valley between "here" & "there"
        for (const cl of W.clouds) {
          const dx = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0011 + cl.ph) * 22;
          g.fillStyle = 'rgba(247,244,235,0.36)';
          g.beginPath();
          g.ellipse(cl.x + dx, cl.y, cl.rx, cl.ry, 0, 0, TAU);
          g.fill();
        }

        // Graceful golden breeze ribbon & soaring swallowtail kite!
        const startX = st.nearX + 54;
        const startY = st.cy - 54;
        const endX = tx - 28;
        const endY = ty - 42;
        const ctrlX = (startX + endX) * 0.48;
        const ctrlY = Math.min(startY, endY) - 125;

        if (kp > 0.02) {
          g.strokeStyle = 'rgba(255,222,138,0.68)';
          g.lineWidth = 3.5;
          g.lineCap = 'round';
          g.beginPath();
          const steps = 28;
          for (let s = 0; s <= Math.ceil(steps * kp); s++) {
            const u = Math.min(kp, s / steps);
            const mu = 1 - u;
            const px = mu * mu * startX + 2 * mu * u * ctrlX + u * u * endX;
            const py = mu * mu * startY + 2 * mu * u * ctrlY + u * u * endY;
            if (s === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.stroke();

          const ku = kp;
          const mku = 1 - ku;
          const kx = mku * mku * startX + 2 * mku * ku * ctrlX + ku * ku * endX;
          const ky = mku * mku * startY + 2 * mku * ku * ctrlY + ku * ku * endY;
          const vx = 2 * mku * (ctrlX - startX) + 2 * ku * (endX - ctrlX);
          const vy = 2 * mku * (ctrlY - startY) + 2 * ku * (endY - ctrlY);
          drawSwallowKite(g, kx, ky, Math.atan2(vy, vx), lerp(1.05, 0.72, kp));
        }

        // Foreground carved wooden overlook terrace, red maple branch & pointing child!
        const deckRight = st.nearX + 115;
        g.fillStyle = '#3d261d';
        g.fillRect(220, st.cy + 58, deckRight - 220, 420);
        // Wooden balustrade posts & top rail
        g.fillStyle = '#6b4330';
        for (let rx = 440; rx <= deckRight - 18; rx += 82) {
          g.fillRect(rx, st.cy + 8, 12, 54);
        }
        g.fillStyle = '#8f5b3e';
        g.fillRect(220, st.cy + 4, deckRight - 210, 12);

        // Overhanging crimson autumn maple foliage at top-left framing the view
        g.strokeStyle = '#4a2c20';
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(360, 190);
        g.quadraticCurveTo(580, 225, 735, 205);
        g.stroke();
        for (const [mx, my, mr, mc] of [
          [520, 210, 48, '#c94634'],
          [620, 222, 44, '#e05b3c'],
          [715, 204, 38, '#f07d46'],
        ]) {
          g.fillStyle = mc;
          g.beginPath();
          g.ellipse(mx, my, mr, mr * 0.56, 0, 0, TAU);
          g.fill();
        }

        // Expressive child pointing joyfully toward "那" distant tower!
        const px = st.nearX;
        const py = st.cy + 58;
        // Robe & sash
        g.fillStyle = '#cc4d38';
        g.beginPath();
        g.moveTo(px - 28, py);
        g.lineTo(px + 28, py);
        g.lineTo(px + 18, py - 86);
        g.lineTo(px - 18, py - 86);
        g.closePath();
        g.fill();
        g.fillStyle = '#f7bf59';
        g.fillRect(px - 20, py - 52, 40, 8);
        // Pointing arm & hand
        g.strokeStyle = '#cc4d38';
        g.lineWidth = 12;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(px + 10, py - 76);
        g.lineTo(px + 54, py - 108);
        g.stroke();
        g.fillStyle = '#ffe5cc';
        g.beginPath();
        g.arc(px + 58, py - 111, 6, 0, TAU);
        g.fill();
        // Head, hair bun & side-profile eye/smile
        g.fillStyle = '#ffe5cc';
        g.beginPath();
        g.arc(px + 2, py - 110, 21, 0, TAU);
        g.fill();
        g.fillStyle = '#231b1c';
        g.beginPath();
        g.arc(px - 4, py - 114, 21, Math.PI * 0.65, Math.PI * 1.85);
        g.arc(px - 18, py - 128, 10, 0, TAU);
        g.fill();
        g.fillStyle = '#231b1c';
        g.beginPath();
        g.arc(px + 11, py - 112, 2.4, 0, TAU);
        g.fill();

        // Interactive flying kites in finale
        for (const kt of W.kites) {
          g.save();
          g.globalAlpha = clamp(kt.life) * sceneVis;
          drawSwallowKite(g, kt.x, kt.y, -0.55, 0.72);
          g.restore();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,22,36,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan board + Left phonetic + Right 邑 (walled town -> 阝) -> Kaishu "那"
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
          g.lineWidth = 3.8;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Left phonetic strokes in deep ink-brown
          g.strokeStyle = '#3b2b20';
          g.beginPath();
          g.moveTo(15, 24);
          g.lineTo(44, 24);
          g.quadraticCurveTo(46, 70, 32, 80);
          g.moveTo(16, 42);
          g.lineTo(42, 42);
          g.moveTo(14, 58);
          g.lineTo(42, 58);
          g.moveTo(28, 24);
          g.quadraticCurveTo(28, 62, 14, 84);
          g.stroke();

          // Right 邑 (walled enclosure 口 + kneeling person -> 阝) highlighted in cinnabar!
          g.strokeStyle = '#b53f2e';
          g.beginPath();
          if (stg < 0.5) {
            // Ancient 邑: top walled city square + lower curved figure
            g.rect(58, 18, 22, 18);
            g.moveTo(60, 44);
            g.lineTo(80, 44);
            g.quadraticCurveTo(84, 62, 66, 66);
            g.moveTo(60, 44);
            g.lineTo(60, 86);
          } else {
            g.moveTo(60, 22);
            g.lineTo(80, 22);
            g.lineTo(72, 46);
            g.quadraticCurveTo(86, 62, 68, 68);
            g.moveTo(60, 22);
            g.lineTo(60, 88);
          }
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#1a2029',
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
          { word: '那里', sub: '离我们有一段距离的远方位置。', badge: '远方' },
          { word: '那边', sub: '手指望过去的对岸或远处。', badge: '彼岸' },
          { word: '那时', sub: '记忆里曾经走过的某段时光。', badge: '回忆' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(247,244,235,0.95)';
          g.strokeStyle = '#d49a45';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#cc4d38';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f7f4eb';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#1a2029';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#7a4924';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#ffecb5' : 'rgba(247,244,235,0.45)';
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
          ctx.sound.wind(1.3, 0.024, 580);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '秋高气爽的观景木台前铺着层层白云，远远的青山顶上立着一座小小城塔。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sPoint',
        label: '远眺',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('point', 800, tk));
          ctx.mode('interact');
          ctx.hint('放眼点亮远方高塔');

          let busy = false;
          let idleSince = ctx.clock;

          const flyStep = async delta => {
            if (busy || ctx.state.kiteProg >= 0.99) return;
            busy = true;
            const from = ctx.state.kiteProg;
            const to = clamp(from + delta, 0, 1);
            ctx.sound.wind(0.6, 0.025, 720);
            ctx.sound.pluck(RT.PENTA[Math.min(9, 4 + Math.round(to * 4))], 0.1, 1.3);
            await ctx.tween(480 * ctx.flags.motionScale, t => {
              ctx.state.kiteProg = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('放眼点亮远方高塔', () => ctx.bg(flyStep(0.5)));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              c.bg(flyStep(0.5));
            } else if (ev.type === 'move') {
              const st = c.layout.stage;
              const u = clamp((ev.world.x - st.nearX) / Math.max(120, st.farX - st.nearX), 0, 1);
              c.state.kiteProg = Math.max(c.state.kiteProg, u);
            }
          };

          await ctx.caption('远眺', '轻轻一点，顺着目光送出一缕金风，去点亮远方山头上的那座灯塔。', tk, 120);
          while (ctx.state.kiteProg < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) {
              await flyStep(0.52);
            }
          }
          ctx.state.kiteProg = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sAfar',
        label: '彼处',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('afar', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点远山城塔绽放灿烂灯火');
          let lit = false;
          const lightBeacon = async () => {
            if (lit) return;
            lit = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.bell(ctx.sound.NOTE.G5, 0.1);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
            await ctx.tween(760 * ctx.flags.motionScale, t => {
              ctx.state.towerLit = ease.out(t);
            }, tk);
          };

          ctx.action('点亮那边灯塔', () => ctx.bg(lightBeacon()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(lightBeacon());
          };

          await ctx.caption('彼处', '金风掠过云海，远山那边的城塔亮起灿烂灯火，看得清清楚楚！', tk, 120);
          const t0 = ctx.clock;
          while (!lit) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await lightBeacon();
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
          await ctx.caption('成字', '右边双耳旁本代表远处的城邑，后来专门指代离我们较远的“那”。', tk);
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
            '那里：离我们有一段距离的远方位置。',
            '那边：手指望过去的对岸或远处。',
            '那时：记忆里曾经走过的某段时光。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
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
          ctx.hint('轻点晴秋长空，放飞飞往远方的金色纸鸢光点');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 3; k++) {
              c.state.kites.push({
                x: ev.world.x + (c.rand() - 0.5) * 34,
                y: ev.world.y + (c.rand() - 0.5) * 22,
                vx: 0.065 + c.rand() * 0.05,
                vy: -0.045 - c.rand() * 0.035,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '近看脚下每一步，也常抬头望望远方那里闪亮的风景。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
