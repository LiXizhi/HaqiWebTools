// Top #260 Hanzi v2 Story: 金 (jīn) — 熔金铸钟，百炼成金
// Bespoke bronze-age foundry & chime-bell pavilion: glowing ore nuggets in dark earth,
// interactive bellows stoking molten gold flow into a bell mold, resonant bronze chime bell,
// bronze-script ("金文": roof + two ore nuggets + earth) -> seal -> 8-stroke GB Kaishu "金",
// and an interactive 5-bell Bianzhong pavilion finale.

export const meta = {
  id: 'jin',
  glyph: '金',
  pinyin: 'jīn',
  title: '熔金铸钟，百炼成金',
  subtitle: '山中矿石经烈火熔炼，铸成澄亮编钟，敲出一声清越金音。',
  tag: '汉字互动故事 · 五行金部',
  meta: '八笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古金文由屋盖、土块与两侧矿金两点会意而成；熔炉铸钟为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_jin.html',
  theme: {
    bg: '#15120f',
    paper: '#fbf3e0',
    accent: '#ecc05a',
    accentHi: '#fff0be',
    cinnabar: '#c8472e',
    ink: '#1d1915',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sSmelt', label: '熔炼' },
    { id: 'sChime', label: '鸣钟' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '捺', '横', '横', '竖', '点', '撇', '横'],
    introCaption: '金一共八笔：先写顶上人字盖，再写两横一竖、左右点撇，最后长横稳稳托底。',
    doneCaption: '写好了！金，金光的金，百炼成金的金。',
  },
  texts: [
    '熔金铸钟，百炼成金',
    '山中矿石经烈火熔炼，铸成澄亮编钟，敲出一声清越金音。',
    '汉字互动故事 · 五行金部',
    '八笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古金文由屋盖、土块与两侧矿金两点会意而成；熔炉铸钟为教学意境，书写依规范楷书。',
    '初见', '熔炼', '鸣钟', '成字', '写字', '词意', '余韵',
    '拉动风箱熔炼金矿',
    '轻轻敲响新铸铜钟',
    '敲响清越铜钟',
    '暮色矿山脚下，褐土深处闪着两粒金星，炉膛炭火正静静等待。',
    '轻轻一点，鼓风升温熔化矿石，看金液汇流进青铜钟模里。',
    '铜钟脱模悬上木架，轻轻一敲，浑厚清亮的金音回荡山谷！',
    '金文上面像炉盖，下面土中藏着两点金矿，凝炼成端正的“金”。',
    '金一共八笔：先写顶上人字盖，再写两横一竖、左右点撇，最后长横稳稳托底。',
    '写好了！金，金光的金，百炼成金的金。',
    '金光：像熔金与晨阳一样明亮耀眼。',
    '金秋：秋风送爽、稻果金黄的丰收季节。',
    '真金：经得起考验的珍贵品质。',
    '千锤百炼方见真金，清越钟声里藏着专注与坚韧。',
    '轻点高架上的编钟，奏出清越金声五音',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeOreSpecks(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 26 }, () => ({
      dx: (r() - 0.5) * 860,
      dy: 32 + r() * 200,
      rad: 2 + r() * 4.5,
      ph: r() * TAU,
    }));
  }

  function drawBianzhong(g, x, y, w, h, swing, glow) {
    g.save();
    g.translate(x, y);
    g.rotate(swing);
    // Hanging loop & handle (甬)
    g.strokeStyle = '#c89b44';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, -18);
    g.lineTo(0, 6);
    g.stroke();
    g.fillStyle = '#9c742e';
    g.fillRect(-w * 0.14, 0, w * 0.28, h * 0.18);

    // Bell body trapezoid with concave mouth (铣)
    const bodyGrad = g.createLinearGradient(-w / 2, 0, w / 2, h);
    bodyGrad.addColorStop(0, mixCol('#7b6c48', '#f5ce6b', 0.45 + glow * 0.55));
    bodyGrad.addColorStop(0.5, mixCol('#4a6659', '#d49e38', 0.55 + glow * 0.45));
    bodyGrad.addColorStop(1, mixCol('#2f443d', '#8c5d1d', 0.5 + glow * 0.4));
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.moveTo(-w * 0.34, h * 0.16);
    g.lineTo(w * 0.34, h * 0.16);
    g.lineTo(w * 0.52, h);
    g.quadraticCurveTo(0, h * 0.87, -w * 0.52, h);
    g.closePath();
    g.fill();
    g.strokeStyle = `rgba(255,240,190,${(0.45 + glow * 0.5).toFixed(3)})`;
    g.lineWidth = 2.2;
    g.stroke();

    // Decorative bronze bosses (枚)
    g.fillStyle = '#fff0be';
    for (let row = 0; row < 2; row++) {
      for (const side of [-1, 1]) {
        for (let col = 0; col < 2; col++) {
          g.beginPath();
          g.arc(side * (w * 0.16 + col * w * 0.12), h * (0.34 + row * 0.16), Math.max(2.2, w * 0.032), 0, TAU);
          g.fill();
        }
      }
    }
    g.restore();
  }

  return {
    ...meta,
    seed: 20261260,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 640 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 218 },
      },
      tall: {
        stage: { cx: 1200, cy: 690 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 510, z: 1.0 },
        smelt: { x: 1200, y: 530, z: 1.07 },
        chime: { x: 1200, y: 475, z: 1.04 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 490, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        smelt: { x: 1200, y: 575, z: 1.05 },
        chime: { x: 1200, y: 525, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 535, z: 0.97 },
      },
    },
    createState() {
      return {
        heat: 0.12,
        castDone: 0,
        chimeGlow: 0,
        bellSwing: 0,
        bellVel: 0,
        rackShow: 0,
        bellSwings: [0, 0, 0, 0, 0],
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        specks: makeOreSpecks(2601),
        sparks: [],
        rings: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        heat: 0.12,
        castDone: 0,
        chimeGlow: 0,
        bellSwing: 0,
        bellVel: 0,
        rackShow: 0,
        bellSwings: [0, 0, 0, 0, 0],
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        specks: makeOreSpecks(2601),
        sparks: [],
        rings: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const step = Math.min(40, dt) * 0.001;
      // Spring damper for hero bell
      const acc = -24 * W.bellSwing - 3.4 * W.bellVel;
      W.bellVel += acc * step;
      W.bellSwing += W.bellVel * step;
      for (let i = 0; i < W.bellSwings.length; i++) {
        W.bellSwings[i] *= Math.exp(-step * 2.2);
      }
      for (let i = W.sparks.length - 1; i >= 0; i--) {
        const s = W.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy -= 0.00004 * dt;
        s.life -= dt / 1100;
        if (s.life <= 0) W.sparks.splice(i, 1);
      }
      for (let i = W.rings.length - 1; i >= 0; i--) {
        W.rings[i].t += dt * 0.0011;
        if (W.rings[i].t >= 1) W.rings.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const heat = clamp(W.heat);
      const cast = clamp(W.castDone);

      // 1. Deep obsidian foundry twilight warming with molten gold radiance
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#121011', '#261b12', heat * 0.7 + W.chimeGlow * 0.3));
      sky.addColorStop(0.58, mixCol('#241c17', '#4a2e16', heat * 0.8));
      sky.addColorStop(1, '#19120d');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Distant bronze-veined mineral ridges
        g.fillStyle = '#241e1a';
        g.beginPath();
        g.moveTo(180, st.cy + 40);
        g.quadraticCurveTo(640, st.cy - 270, 1180, st.cy - 140);
        g.quadraticCurveTo(1660, st.cy - 290, 2220, st.cy - 80);
        g.lineTo(2220, st.cy + 80);
        g.lineTo(180, st.cy + 80);
        g.closePath();
        g.fill();

        // Warm foundry glow halo behind kiln / bell rack
        const glowR = 260 + heat * 220 + W.chimeGlow * 140;
        const halo = g.createRadialGradient(st.cx, st.cy - 140, 24, st.cx, st.cy - 140, glowR);
        halo.addColorStop(0, `rgba(255,220,124,${(0.22 + heat * 0.48 + W.chimeGlow * 0.25).toFixed(3)})`);
        halo.addColorStop(0.55, `rgba(224,132,46,${(0.08 + heat * 0.24).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(224,132,46,0)');
        g.fillStyle = halo;
        g.beginPath();
        g.arc(st.cx, st.cy - 140, glowR, 0, TAU);
        g.fill();

        // Dark mineral earth strata ("土" foundation of 金)
        const earth = g.createLinearGradient(0, st.cy - 12, 0, st.cy + 340);
        earth.addColorStop(0, '#3a2c22');
        earth.addColorStop(0.4, '#271d17');
        earth.addColorStop(1, '#16100d');
        g.fillStyle = earth;
        g.fillRect(180, st.cy - 12, 2040, 440);

        // Shimmering gold ore specks buried in strata
        for (const sp of W.specks) {
          const tw = ctx.flags.reduceMotion ? 0.7 : 0.35 + 0.65 * Math.sin(clock * 0.0036 + sp.ph);
          g.fillStyle = `rgba(246,204,96,${(0.28 + 0.62 * tw * (0.4 + heat * 0.6)).toFixed(3)})`;
          g.beginPath();
          g.arc(st.cx + sp.dx, st.cy + sp.dy, sp.rad, 0, TAU);
          g.fill();
        }

        // Foundry crucible & pitched roof shelter ("亼" roof echoing top of 金!) when castDone < 0.95
        const kilnVis = clamp(1 - cast * 1.15);
        if (kilnVis > 0.02) {
          g.save();
          g.globalAlpha = sceneVis * kilnVis;
          // Timber-and-stone gable roof ("人" roof of 金)
          g.strokeStyle = '#d4a353';
          g.lineWidth = 12;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          g.moveTo(st.cx - 250, st.cy - 190);
          g.lineTo(st.cx, st.cy - 345);
          g.lineTo(st.cx + 250, st.cy - 190);
          g.stroke();

          // Supporting furnace walls
          g.fillStyle = '#2d2520';
          g.strokeStyle = '#6f5a44';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(st.cx - 175, st.cy - 12);
          g.lineTo(st.cx - 138, st.cy - 195);
          g.lineTo(st.cx + 138, st.cy - 195);
          g.lineTo(st.cx + 175, st.cy - 12);
          g.closePath();
          g.fill();
          g.stroke();

          // Molten crucible interior glowing brighter as heat rises
          const fireGrad = g.createRadialGradient(st.cx, st.cy - 78, 12, st.cx, st.cy - 92, 130);
          fireGrad.addColorStop(0, mixCol('#d87c2b', '#fff5cc', heat));
          fireGrad.addColorStop(0.55, mixCol('#7c3416', '#f2a936', heat));
          fireGrad.addColorStop(1, 'rgba(72,28,12,0.1)');
          g.fillStyle = fireGrad;
          g.beginPath();
          g.ellipse(st.cx, st.cy - 78, 92, 68, 0, 0, TAU);
          g.fill();

          // Two hero nuggets of gold ore flanking the central molten stream (echoing the two dots in 金!)
          const pulse = ctx.flags.reduceMotion ? 1 : 0.92 + 0.14 * Math.sin(clock * 0.006);
          for (const side of [-1, 1]) {
            g.fillStyle = mixCol('#c99535', '#fff0a8', heat);
            g.beginPath();
            g.ellipse(st.cx + side * 66, st.cy + 42, 22 * pulse, 14 * pulse, side * 0.3, 0, TAU);
            g.fill();
          }

          // Pouring molten gold ribbon flowing down the center column
          if (heat > 0.25) {
            const flow = clamp((heat - 0.25) / 0.75);
            g.strokeStyle = '#ffe58c';
            g.lineWidth = 8 + flow * 8;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(st.cx, st.cy - 140);
            g.lineTo(st.cx, lerp(st.cy - 120, st.cy - 12, flow));
            g.stroke();
          }
          g.restore();
        }

        // Cast Bronze Chime Bell & Lacquered Timber Rack (sChime, sWords, sFinale)
        if (cast > 0.02) {
          g.save();
          g.globalAlpha = sceneVis * cast;
          // Lacquered red-and-gold bell frame with pitched pavilion roof
          const rackW = W.rackShow > 0.2 ? (portrait ? 560 : 760) : 440;
          const beamY = st.cy - 295;
          g.strokeStyle = '#9c3424';
          g.lineWidth = 14;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(st.cx - rackW / 2, st.cy - 12);
          g.lineTo(st.cx - rackW / 2, beamY);
          g.moveTo(st.cx + rackW / 2, st.cy - 12);
          g.lineTo(st.cx + rackW / 2, beamY);
          g.moveTo(st.cx - rackW / 2 - 42, beamY);
          g.lineTo(st.cx + rackW / 2 + 42, beamY);
          g.stroke();

          // Gold gilded roof ridge above rack
          g.strokeStyle = '#ecc05a';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(st.cx - rackW / 2 - 34, beamY - 12);
          g.lineTo(st.cx, beamY - 68);
          g.lineTo(st.cx + rackW / 2 + 34, beamY - 12);
          g.stroke();

          if (W.rackShow < 0.5) {
            // Single hero bronze bell
            drawBianzhong(g, st.cx, beamY + 18, 152, 208, W.bellSwing, W.chimeGlow);
          } else {
            // Full 5-bell pentatonic Bianzhong rack in sFinale!
            const spacing = rackW * 0.19;
            for (let i = 0; i < 5; i++) {
              const bx = st.cx + (i - 2) * spacing;
              const scale = 1.08 - i * 0.09;
              const sw = Math.sin(clock * 0.014 + i) * W.bellSwings[i];
              drawBianzhong(g, bx, beamY + 18, 108 * scale, 158 * scale, sw, clamp(W.chimeGlow * 0.7 + W.bellSwings[i] * 2.5));
            }
          }
          g.restore();
        }

        // Golden sparks rising
        for (const s of W.sparks) {
          g.fillStyle = `rgba(255,228,138,${clamp(s.life).toFixed(3)})`;
          g.beginPath();
          g.arc(s.x, s.y, s.r, 0, TAU);
          g.fill();
        }

        // Concentric resonant soundwave rings
        for (const rg of W.rings) {
          g.strokeStyle = `rgba(255,236,168,${((1 - rg.t) * 0.85).toFixed(3)})`;
          g.lineWidth = 3.6 * (1 - rg.t) + 1;
          g.beginPath();
          g.arc(rg.x, rg.y, 26 + rg.t * 270, 0, TAU);
          g.stroke();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(16,13,10,${(0.55 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan paper board + Bronze-script "金" (roof + earth + 2 ore dots) -> Seal -> Kaishu "金"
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
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Top furnace roof (亼/人)
          g.strokeStyle = '#7c4d18';
          g.lineWidth = 4.2;
          g.beginPath();
          g.moveTo(50, 14);
          g.lineTo(18, lerp(42, 46, stg));
          g.moveTo(50, 14);
          g.lineTo(82, lerp(42, 46, stg));
          // Inner crossbars & central vertical (土)
          g.moveTo(33, 46);
          g.lineTo(67, 46);
          g.moveTo(30, 62);
          g.lineTo(70, 62);
          g.moveTo(50, 46);
          g.lineTo(50, 84);
          g.moveTo(18, 84);
          g.lineTo(82, 84);
          g.stroke();
          // Two cinnabar-gold ore nuggets flanking the central shaft
          g.fillStyle = '#c8472e';
          g.beginPath();
          g.ellipse(34, 73, 4.2, 5.2, -0.35, 0, TAU);
          g.ellipse(66, 73, 4.2, 5.2, 0.35, 0, TAU);
          g.fill();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#1d1915',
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
          { word: '金光', sub: '像熔金与晨阳一样明亮耀眼。', badge: '澄明' },
          { word: '金秋', sub: '秋风送爽、稻果金黄的丰收季节。', badge: '丰年' },
          { word: '真金', sub: '经得起考验的珍贵品质。', badge: '淬炼' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(251,243,224,0.96)';
          g.strokeStyle = '#d4a348';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#c8472e';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#fbf3e0';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#1d1915';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#7c4d18';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#fff0be' : 'rgba(251,243,224,0.5)';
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
          ctx.sound.fire(0.5, 0.035);
          ctx.sound.bell(ctx.sound.NOTE.G4, 0.07);
          await ctx.caption('初见', '暮色矿山脚下，褐土深处闪着两粒金星，炉膛炭火正静静等待。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sSmelt',
        label: '熔炼',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('smelt', 800, tk));
          ctx.mode('interact');
          ctx.hint('拉动风箱熔炼金矿');
          let busy = false;
          let idleSince = ctx.clock;

          const burstSparks = () => {
            const st = ctx.layout.stage;
            for (let k = 0; k < 12; k++) {
              ctx.state.sparks.push({
                x: st.cx + (ctx.rand() - 0.5) * 120,
                y: st.cy - 65,
                vx: (ctx.rand() - 0.5) * 0.16,
                vy: -0.1 - ctx.rand() * 0.14,
                r: 2.2 + ctx.rand() * 3.5,
                life: 1,
              });
            }
          };

          const stoke = async () => {
            if (busy || ctx.state.heat >= 0.99) return;
            busy = true;
            const from = ctx.state.heat;
            const to = clamp(from + 0.45, 0, 1);
            burstSparks();
            ctx.sound.fire(0.45, 0.06);
            ctx.sound.bell(RT.PENTA[Math.min(8, 2 + Math.round(to * 4))], 0.08);
            await ctx.tween(480 * ctx.flags.motionScale, t => {
              ctx.state.heat = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('拉动风箱熔炼金矿', () => ctx.bg(stoke()));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') c.bg(stoke());
          };

          await ctx.caption('熔炼', '轻轻一点，鼓风升温熔化矿石，看金液汇流进青铜钟模里。', tk, 120);
          while (ctx.state.heat < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) await stoke();
          }
          ctx.state.heat = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sChime',
        label: '鸣钟',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('chime', 800, tk));
          await ctx.tween(620 * ctx.flags.motionScale, t => {
            ctx.state.castDone = ease.out(t);
          }, tk);
          ctx.mode('interact');
          ctx.hint('轻轻敲响新铸铜钟');
          let struck = false;
          const strike = async () => {
            if (struck) return;
            struck = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.state.bellVel = 1.65;
            ctx.state.rings.push({ x: ctx.layout.stage.cx, y: ctx.layout.stage.cy - 170, t: 0 });
            ctx.sound.bell(ctx.sound.NOTE.C5, 0.13);
            ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
            await ctx.tween(760 * ctx.flags.motionScale, t => {
              ctx.state.chimeGlow = ease.out(t);
            }, tk);
          };

          ctx.action('敲响清越铜钟', () => ctx.bg(strike()));
          this.onPointer = (c, ev) => { if (ev.type === 'down') c.bg(strike()); };

          await ctx.caption('鸣钟', '铜钟脱模悬上木架，轻轻一敲，浑厚清亮的金音回荡山谷！', tk, 120);
          const t0 = ctx.clock;
          while (!struck) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await strike();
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
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
          await ctx.caption('成字', '金文上面像炉盖，下面土中藏着两点金矿，凝炼成端正的“金”。', tk);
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
            ctx.state.veil = lerp(0.48, 0.16, t);
          }, tk);
          const rows = [
            '金光：像熔金与晨阳一样明亮耀眼。',
            '金秋：秋风送爽、稻果金黄的丰收季节。',
            '真金：经得起考验的珍贵品质。',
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
            ctx.state.veil = lerp(0.16, 0, t);
            ctx.state.morphFade = lerp(0.14, 0, t);
            ctx.state.rackShow = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点高架上的编钟，奏出清越金声五音');
          const notes = [ctx.sound.NOTE.C4, ctx.sound.NOTE.D4, ctx.sound.NOTE.E4, ctx.sound.NOTE.G4, ctx.sound.NOTE.A4];
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            const idx = clamp(Math.floor(((ev.world.x - (c.layout.stage.cx - 380)) / 760) * 5), 0, 4);
            c.state.bellSwings[idx] = 0.24;
            c.state.rings.push({ x: ev.world.x, y: ev.world.y, t: 0 });
            for (let k = 0; k < 7; k++) {
              c.state.sparks.push({
                x: ev.world.x,
                y: ev.world.y,
                vx: (c.rand() - 0.5) * 0.16,
                vy: -0.08 - c.rand() * 0.1,
                r: 2 + c.rand() * 2.5,
                life: 1,
              });
            }
            c.sound.bell(notes[idx] * 2, 0.11);
          };
          await ctx.caption('余韵', '千锤百炼方见真金，清越钟声里藏着专注与坚韧。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
