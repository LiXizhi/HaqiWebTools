// Top #33 Hanzi v2 Story: 对 (duì) — 双佩相合，严丝合缝
// Bespoke vermilion-lacquer scholar desk with brocade mat, twin bronze lamps, and interlocking celadon
// jade half-pendants inlaid with glowing gilded cloud scrolls & twin silk tassels. Design card: hanzi/docs/top033_dui.md.

export const meta = {
  id: 'dui',
  glyph: '对',
  pinyin: 'duì',
  title: '双佩相合，严丝合缝',
  subtitle: '左右两枚云纹青玉佩严丝合缝拼在一起，金纹亮起，正好配成一对！',
  tag: '汉字互动故事 · 常用第 33 字',
  meta: '五笔规范描红 · 竹简底板 · 建议开启声音',
  note: '会意字，古从丵从寸、简化从又从寸，本义应答相合；双玉佩合拢亮纹为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_dui.html',
  theme: {
    bg: '#221012',
    paper: '#f9f3e6',
    accent: '#ffd470',
    accentHi: '#fff1bd',
    cinnabar: '#cf4836',
    ink: '#221817',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sMatch', label: '相合' },
    { id: 'sRight', label: '成双' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['横撇', '点', '横', '竖钩', '点'],
    introCaption: '对一共五笔：先写左边又字的横撇和长点，再写右边寸字的横、竖钩和点。',
    doneCaption: '写好了！对，成对的对，答对的对。',
  },
  texts: [
    '双佩相合，严丝合缝',
    '左右两枚云纹青玉佩严丝合缝拼在一起，金纹亮起，正好配成一对！',
    '汉字互动故事 · 常用第 33 字',
    '五笔规范描红 · 竹简底板 · 建议开启声音',
    '会意字，古从丵从寸、简化从又从寸，本义应答相合；双玉佩合拢亮纹为教学情景，书写依规范楷书。',
    '初见', '相合', '成双', '成字', '写字', '词意', '余韵',
    '拼合双枚青玉佩',
    '轻点合璧中心唤醒鎏金云纹',
    '点亮鎏金云纹',
    '雕花朱漆案几上，左右分放着两半云纹青玉佩，齿口正遥遥相对。',
    '轻轻一点，把左右两半青玉佩推拢拼合，看看纹路能不能对得刚刚好。',
    '咔哒一声严丝合缝，玉面鎏金云纹瞬间点亮，分毫不差正好成对！',
    '左边像伸手比对的“又”，右边是衡量分寸的“寸”，合在一起就是准确成双的“对”。',
    '对一共五笔：先写左边又字的横撇和长点，再写右边寸字的横、竖钩和点。',
    '写好了！对，成对的对，答对的对。',
    '成对：一左一右恰巧配成一双。',
    '对面：正前方遥遥相望的位置。',
    '答对：动脑筋想出了准确的答案。',
    '做事细心核对分寸，每一步都能走得稳稳当当、准准确确。',
    '轻点朱漆案面，绽开成双的鎏金云星',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeSilkMotes(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 28 }, () => ({
      x: 360 + r() * 1680,
      y: 100 + r() * 680,
      rad: 1.4 + r() * 2.2,
      ph: r() * TAU,
    }));
  }

  // Interlocking S-cloud seam path from top (0, -R) to bottom (0, R)
  function traceSeamTopToBottom(g, R) {
    g.bezierCurveTo(34, -R * 0.55, 34, -R * 0.12, 0, 0);
    g.bezierCurveTo(-34, R * 0.12, -34, R * 0.55, 0, R);
  }
  function traceSeamBottomToTop(g, R) {
    g.bezierCurveTo(-34, R * 0.55, -34, R * 0.12, 0, 0);
    g.bezierCurveTo(34, -R * 0.12, 34, -R * 0.55, 0, -R);
  }

  function drawSilkTassel(g, x, y, dir, sway) {
    g.save();
    g.translate(x, y);
    g.rotate(sway + dir * 0.12);
    // Cord & Chinese knot diamond
    g.strokeStyle = '#d64836';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, 26);
    g.stroke();
    g.fillStyle = '#e04f3d';
    g.beginPath();
    g.moveTo(0, 18);
    g.lineTo(12, 30);
    g.lineTo(0, 42);
    g.lineTo(-12, 30);
    g.closePath();
    g.fill();
    g.strokeStyle = '#ffd470';
    g.lineWidth = 1.6;
    g.stroke();
    // Gold bead & silky fringe strands
    g.fillStyle = '#ffd470';
    g.beginPath();
    g.arc(0, 46, 4.5, 0, TAU);
    g.fill();
    g.strokeStyle = '#d64836';
    g.lineWidth = 2.2;
    for (let k = -2; k <= 2; k++) {
      g.beginPath();
      g.moveTo(k * 2.2, 49);
      g.quadraticCurveTo(k * 4.5, 76, k * 6, 98);
      g.stroke();
    }
    g.restore();
  }

  function drawBronzeLamp(g, x, y, lit, flicker) {
    g.save();
    g.translate(x, y);
    if (lit > 0.03) {
      const lg = g.createRadialGradient(0, -54, 4, 0, -54, 115);
      lg.addColorStop(0, `rgba(255,232,158,${(0.75 * lit).toFixed(3)})`);
      lg.addColorStop(1, 'rgba(255,196,92,0)');
      g.fillStyle = lg;
      g.beginPath();
      g.arc(0, -54, 115, 0, TAU);
      g.fill();
    }
    // Bronze base & stem
    g.fillStyle = '#756348';
    g.beginPath();
    g.ellipse(0, 0, 34, 10, 0, 0, TAU);
    g.fill();
    g.fillRect(-5, -42, 10, 42);
    g.fillStyle = '#947d58';
    g.beginPath();
    g.ellipse(0, -42, 26, 8, 0, 0, TAU);
    g.fill();
    if (lit > 0.05) {
      const fh = (18 + flicker * 4) * lit;
      g.fillStyle = '#fff5cf';
      g.beginPath();
      g.moveTo(0, -44 - fh);
      g.quadraticCurveTo(9 * lit, -48, 0, -42);
      g.quadraticCurveTo(-9 * lit, -48, 0, -44 - fh);
      g.fill();
    }
    g.restore();
  }

  return {
    ...meta,
    seed: 20261233,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 545, matW: 880, matH: 430 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 215 },
      },
      tall: {
        stage: { cx: 1200, cy: 590, matW: 600, matH: 430 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 260 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        match: { x: 1200, y: 515, z: 1.07 },
        right: { x: 1200, y: 505, z: 1.05 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 490, z: 1.0 },
        finale: { x: 1200, y: 505, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        match: { x: 1200, y: 560, z: 1.05 },
        right: { x: 1200, y: 550, z: 1.03 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 535, z: 0.98 },
        finale: { x: 1200, y: 550, z: 0.97 },
      },
    },
    createState() {
      return {
        join: 0, // 0..1 sliding halves together
        goldVein: 0, // 0..1 gilded cloud inlays & twin bronze lamps lighting up
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        motes: makeSilkMotes(3301),
        rings: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        join: 0,
        goldVein: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        motes: makeSilkMotes(3301),
        rings: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.rings.length - 1; i >= 0; i--) {
        const rg = W.rings[i];
        rg.r += dt * 0.095;
        rg.life -= dt / 1650;
        if (rg.life <= 0) W.rings.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const jn = ease.out(W.join);
      const gv = ease.out(W.goldVein);

      // Rich vermilion-lacquer study backdrop
      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, '#180b0d');
      bg.addColorStop(0.55, mixCol('#2e1417', '#481f22', clamp(jn * 0.4 + gv * 0.6)));
      bg.addColorStop(1, '#160a0c');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        for (const m of W.motes) {
          const tw = ctx.flags.reduceMotion ? 0.6 : 0.35 + 0.65 * Math.sin(clock * 0.0026 + m.ph);
          g.fillStyle = `rgba(255,216,122,${(0.55 * tw).toFixed(3)})`;
          g.beginPath();
          g.arc(m.x, m.y, m.rad, 0, TAU);
          g.fill();
        }

        // Ornate vermilion lacquer table & silk brocade mat with fretwork corners
        const mx = st.cx - st.matW / 2;
        const my = st.cy - st.matH / 2;
        const matGrad = g.createLinearGradient(mx, my, mx, my + st.matH);
        matGrad.addColorStop(0, '#3a1a1d');
        matGrad.addColorStop(1, '#261013');
        g.fillStyle = matGrad;
        g.beginPath();
        if (g.roundRect) g.roundRect(mx, my, st.matW, st.matH, 16);
        else g.rect(mx, my, st.matW, st.matH);
        g.fill();

        g.strokeStyle = mixCol('rgba(255,212,112,0.34)', 'rgba(255,212,112,0.78)', gv);
        g.lineWidth = 3;
        g.stroke();
        g.strokeStyle = 'rgba(255,212,112,0.22)';
        g.lineWidth = 1.6;
        g.strokeRect(mx + 16, my + 16, st.matW - 32, st.matH - 32);

        // Pair of bronze lamps at top-left & top-right of desk ("成双成对")
        const flicker = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.012);
        const lampOff = st.matW * 0.38;
        drawBronzeLamp(g, st.cx - lampOff, st.cy - 125, clamp(0.25 + gv * 0.75), flicker);
        drawBronzeLamp(g, st.cx + lampOff, st.cy - 125, clamp(0.25 + gv * 0.75), -flicker);

        // Radiant golden halo when jade halves lock & veins ignite
        if (jn > 0.85 || gv > 0.02) {
          const hk = clamp((jn - 0.85) * 3 + gv * 0.85);
          const halo = g.createRadialGradient(st.cx, st.cy, 18, st.cx, st.cy, 265);
          halo.addColorStop(0, `rgba(255,224,132,${(0.62 * hk).toFixed(3)})`);
          halo.addColorStop(0.55, `rgba(142,238,210,${(0.2 * hk).toFixed(3)})`);
          halo.addColorStop(1, 'rgba(255,212,112,0)');
          g.fillStyle = halo;
          g.beginPath();
          g.arc(st.cx, st.cy, 265, 0, TAU);
          g.fill();
        }

        // Alignment guide slot on brocade mat before fully joined
        const R = 142;
        if (jn < 0.95) {
          g.strokeStyle = `rgba(255,212,112,${((1 - jn) * 0.35).toFixed(3)})`;
          g.lineWidth = 2;
          g.setLineDash([7, 7]);
          g.beginPath();
          g.arc(st.cx, st.cy, R + 6, 0, TAU);
          g.stroke();
          g.setLineDash([]);
        }

        const gap = lerp(portrait ? 84 : 112, 0, jn);
        const skewRot = (1 - jn) * 0.11;
        const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.003) * 0.06;
        const jadeFill = mixCol('#5eb59f', '#8ee6cd', gv * 0.7 + jn * 0.3);
        const rimCol = mixCol('#bcefe1', '#ffd470', gv);
        const veinCol = mixCol('rgba(196,245,230,0.45)', '#ffe89a', gv);

        // LEFT HALF PENDANT
        g.save();
        g.translate(st.cx - gap, st.cy);
        g.rotate(-skewRot);
        drawSilkTassel(g, -62, R - 18, -1, sway);

        g.fillStyle = 'rgba(12,5,6,0.42)';
        g.beginPath();
        g.arc(-4, 10, R, Math.PI * 0.5, Math.PI * 1.5, false);
        g.closePath();
        g.fill();

        const lGrad = g.createRadialGradient(-45, -40, 12, 0, 0, R);
        lGrad.addColorStop(0, mixCol('#9be3cf', '#c4faea', gv));
        lGrad.addColorStop(1, jadeFill);
        g.fillStyle = lGrad;
        g.beginPath();
        g.arc(0, 0, R, Math.PI * 0.5, Math.PI * 1.5, false);
        traceSeamTopToBottom(g, R);
        g.closePath();
        g.fill();
        g.strokeStyle = rimCol;
        g.lineWidth = 4;
        g.stroke();

        // Carved cloud scroll veins inside left half (echoing "又" curves!)
        g.strokeStyle = veinCol;
        g.lineWidth = 3 + gv * 2.2;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(-52, -32, 30, Math.PI * 0.2, Math.PI * 1.65);
        g.moveTo(-88, -6);
        g.quadraticCurveTo(-42, -8, -64, 52);
        g.moveTo(-82, 12);
        g.quadraticCurveTo(-46, 36, -26, 62);
        g.stroke();
        // Central jade hole left half
        g.strokeStyle = rimCol;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(-48, 0, 14, 0, TAU);
        g.stroke();
        g.restore();

        // RIGHT HALF PENDANT
        g.save();
        g.translate(st.cx + gap, st.cy);
        g.rotate(skewRot);
        drawSilkTassel(g, 62, R - 18, 1, -sway);

        g.fillStyle = 'rgba(12,5,6,0.42)';
        g.beginPath();
        g.arc(4, 10, R, -Math.PI * 0.5, Math.PI * 0.5, false);
        g.closePath();
        g.fill();

        const rGrad = g.createRadialGradient(45, -40, 12, 0, 0, R);
        rGrad.addColorStop(0, mixCol('#9be3cf', '#c4faea', gv));
        rGrad.addColorStop(1, jadeFill);
        g.fillStyle = rGrad;
        g.beginPath();
        g.arc(0, 0, R, -Math.PI * 0.5, Math.PI * 0.5, false);
        traceSeamBottomToTop(g, R);
        g.closePath();
        g.fill();
        g.strokeStyle = rimCol;
        g.lineWidth = 4;
        g.stroke();

        // Carved cloud scroll veins inside right half (echoing "寸" measure & dot!)
        g.strokeStyle = veinCol;
        g.lineWidth = 3 + gv * 2.2;
        g.lineCap = 'round';
        g.beginPath();
        g.arc(52, -32, 30, -Math.PI * 0.65, Math.PI * 0.8);
        g.moveTo(32, -8);
        g.lineTo(92, -8);
        g.moveTo(68, -46);
        g.lineTo(68, 58);
        g.lineTo(54, 50);
        g.stroke();
        g.fillStyle = veinCol;
        g.beginPath();
        g.arc(44, 24, 5 + gv * 2, 0, TAU);
        g.fill();

        g.strokeStyle = rimCol;
        g.lineWidth = 2.5;
        g.beginPath();
        g.arc(48, 0, 14, 0, TAU);
        g.stroke();
        g.restore();

        // Glowing golden seam shimmer once fully locked
        if (gv > 0.05) {
          g.save();
          g.translate(st.cx, st.cy);
          g.strokeStyle = `rgba(255,244,196,${(0.9 * gv).toFixed(3)})`;
          g.lineWidth = 4.5;
          g.beginPath();
          g.moveTo(0, -R);
          traceSeamTopToBottom(g, R);
          g.stroke();
          g.restore();
        }

        // Paired golden cloud rings
        for (const rg of W.rings) {
          g.strokeStyle = `rgba(255,218,122,${(clamp(rg.life) * 0.8).toFixed(3)})`;
          g.lineWidth = 2.8;
          g.beginPath();
          g.arc(rg.x, rg.y, rg.r, 0, TAU);
          g.stroke();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(22,10,12,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Bamboo slip board + 又 (left hand) & 寸 (right measure) -> Kaishu "对"
      if (W.plateAlpha > 0.01 || W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);

        if (W.plateAlpha > 0.01) {
          drawWritingBoard(g, 'bamboo', W.plateAlpha);
        }

        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.lineWidth = 4.0;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Left 又 in warm cinnabar-brown
          g.strokeStyle = '#9c3628';
          g.beginPath();
          g.moveTo(15, 35);
          g.lineTo(43, 35);
          g.quadraticCurveTo(34, 60, 15, 78);
          g.moveTo(19, 46);
          g.lineTo(44, 73);
          g.stroke();
          // Right 寸 in deep ink-brown
          g.strokeStyle = '#3b2414';
          g.beginPath();
          g.moveTo(52, 41);
          g.lineTo(88, 41);
          g.moveTo(74, 18);
          g.lineTo(74, 84);
          g.lineTo(62, 77);
          g.moveTo(56, 56);
          g.lineTo(64, 66);
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.2,
            inkColor: '#221817',
            ghostColor: 'rgba(90,60,30,0.22)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords upper scroll banner
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '成对', sub: '一左一右恰巧配成一双。', badge: '相配' },
          { word: '对面', sub: '正前方遥遥相望的位置。', badge: '相望' },
          { word: '答对', sub: '动脑筋想出了准确的答案。', badge: '准确' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(41,20,22,0.94)';
          g.strokeStyle = 'rgba(255,212,112,0.82)';
          g.lineWidth = 2.6;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#cf4836';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f9f3e6';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#f9f3e6';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#ffd470';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#fff1bd' : 'rgba(249,243,230,0.42)';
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
          await ctx.caption('初见', '雕花朱漆案几上，左右分放着两半云纹青玉佩，齿口正遥遥相对。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sMatch',
        label: '相合',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('match', 800, tk));
          ctx.mode('interact');
          ctx.hint('拼合双枚青玉佩');

          let busy = false;
          let idleSince = ctx.clock;
          let dragStartDist = null;

          const snapStep = async delta => {
            if (busy || ctx.state.join >= 0.99) return;
            busy = true;
            const from = ctx.state.join;
            const to = clamp(from + delta, 0, 1);
            ctx.sound.pluck(to >= 0.98 ? ctx.sound.NOTE.G5 : ctx.sound.NOTE.D5, 0.11, 1.3);
            await ctx.tween(440 * ctx.flags.motionScale, t => {
              ctx.state.join = lerp(from, to, ease.out(t));
            }, tk);
            if (to >= 0.98) ctx.sound.bell(ctx.sound.NOTE.A5, 0.1);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('拼合双枚青玉佩', () => ctx.bg(snapStep(0.5)));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            const st = c.layout.stage;
            const dist = Math.abs(ev.world.x - st.cx);
            if (ev.type === 'down') {
              dragStartDist = Math.max(60, dist);
              c.bg(snapStep(0.5));
            } else if (ev.type === 'move' && dragStartDist !== null) {
              const pull = clamp(1 - dist / dragStartDist, 0, 1);
              c.state.join = Math.max(c.state.join, pull);
            }
          };

          await ctx.caption('相合', '轻轻一点，把左右两半青玉佩推拢拼合，看看纹路能不能对得刚刚好。', tk, 120);
          while (ctx.state.join < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3500)) {
              await snapStep(0.52);
            }
          }
          ctx.state.join = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sRight',
        label: '成双',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('right', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点合璧中心唤醒鎏金云纹');
          let lit = false;
          const igniteVeins = async () => {
            if (lit) return;
            lit = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            const st = ctx.layout.stage;
            ctx.state.rings.push({ x: st.cx - 48, y: st.cy, r: 14, life: 1 });
            ctx.state.rings.push({ x: st.cx + 48, y: st.cy, r: 14, life: 1 });
            ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
            ctx.sound.bell(ctx.sound.NOTE.B5 || 987.77, 0.08);
            await ctx.tween(760 * ctx.flags.motionScale, t => {
              ctx.state.goldVein = ease.out(t);
            }, tk);
          };

          ctx.action('点亮鎏金云纹', () => ctx.bg(igniteVeins()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(igniteVeins());
          };

          await ctx.caption('成双', '咔哒一声严丝合缝，玉面鎏金云纹瞬间点亮，分毫不差正好成对！', tk, 120);
          const t0 = ctx.clock;
          while (!lit) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await igniteVeins();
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
          ctx.sound.pluck(ctx.sound.NOTE.D5, 0.09, 1.3);
          await ctx.caption('成字', '左边像伸手比对的“又”，右边是衡量分寸的“寸”，合在一起就是准确成双的“对”。', tk);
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
            '成对：一左一右恰巧配成一双。',
            '对面：正前方遥遥相望的位置。',
            '答对：动脑筋想出了准确的答案。',
          ];
          const st = ctx.layout.stage;
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.rings.push({ x: st.cx - 56, y: st.cy, r: 12, life: 0.9 });
            ctx.state.rings.push({ x: st.cx + 56, y: st.cy, r: 12, life: 0.9 });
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
            ctx.state.morphFade = lerp(0.12, 0, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点朱漆案面，绽开成双的鎏金云星');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            const dx = ev.world.x - c.layout.stage.cx;
            c.state.rings.push({ x: c.layout.stage.cx + dx, y: ev.world.y, r: 12, life: 1 });
            c.state.rings.push({ x: c.layout.stage.cx - dx, y: ev.world.y, r: 12, life: 1 });
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '做事细心核对分寸，每一步都能走得稳稳当当、准准确确。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
