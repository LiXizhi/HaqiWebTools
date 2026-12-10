// Top #32 Hanzi v2 Story: 你 (nǐ) — 萤溪挥灯，遇见你好
// Bespoke summer-night willow creek arched wooden footbridge, two expressive children with hair buns,
// woven bamboo lanterns, water reflections & firefly swarms. Design card: hanzi/docs/top032_ni.md.

export const meta = {
  id: 'ni',
  glyph: '你',
  pinyin: 'nǐ',
  title: '萤溪挥灯，遇见你好',
  subtitle: '夏夜萤溪木栈道上，向迎面提灯走来的伙伴微笑挥手说“你好”！',
  tag: '汉字互动故事 · 常用第 32 字',
  meta: '七笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '形声字，单人旁表人、尔字表音；萤溪木栈挥灯问好为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_ni.html',
  theme: {
    bg: '#0e1d2e',
    paper: '#f7f4e8',
    accent: '#ffbe66',
    accentHi: '#ffecb8',
    cinnabar: '#cf4c38',
    ink: '#1a1f24',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sGreet', label: '问好' },
    { id: 'sSmile', label: '相迎' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['撇', '竖', '撇', '横钩', '竖钩', '撇', '点'],
    introCaption: '你一共七笔：先写左边的单人旁，再写右边的尔字，小字竖钩居中。',
    doneCaption: '写好了！你，你好的你，你们的你。',
  },
  texts: [
    '萤溪挥灯，遇见你好',
    '夏夜萤溪木栈道上，向迎面提灯走来的伙伴微笑挥手说“你好”！',
    '汉字互动故事 · 常用第 32 字',
    '七笔规范描红 · 缣帛底板 · 建议开启声音',
    '形声字，单人旁表人、尔字表音；萤溪木栈挥灯问好为教学情景，书写依规范楷书。',
    '初见', '问好', '相迎', '成字', '写字', '词意', '余韵',
    '挥起竹灯问声好',
    '轻碰竹灯点亮同心光晕',
    '碰亮双灯',
    '夏夜流萤绕着溪上木栈飞舞，对面走来一位提着暖杏竹灯的小朋友。',
    '轻轻一点，举起竹灯挥挥手，向眼前的伙伴大声问一句“你好”！',
    '伙伴开心地走近挥手回应，两盏竹灯的光晕交融在一起，格外亲切。',
    '左边单人旁代表面对面的人，右边“尔”字提示读音，合起来就是亲切的“你”。',
    '你一共七笔：先写左边的单人旁，再写右边的尔字，小字竖钩居中。',
    '写好了！你，你好的你，你们的你。',
    '你好：见面时最温暖有礼貌的问候。',
    '你们：面对好几位伙伴时的亲切称呼。',
    '你的：属于你一个人的心爱之物。',
    '每一次真诚看向对方说声“你好”，都能点亮一段温暖的友谊。',
    '轻点萤溪夜色，唤出成群翠金流萤',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeAmbientFlies(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 38 }, () => ({
      x: 340 + r() * 1720,
      y: 120 + r() * 540,
      rad: 2.0 + r() * 2.6,
      ph: r() * TAU,
      sp: 0.6 + r() * 0.9,
    }));
  }

  function makeWillows(seed) {
    const r = mulberry32(seed);
    const list = [];
    for (let i = 0; i < 12; i++) {
      const left = i < 6;
      list.push({
        x: left ? 320 + i * 52 : 1780 + (i - 6) * 52,
        len: 170 + r() * 110,
        ph: r() * TAU,
      });
    }
    return list;
  }

  function bridgeDeckY(x, cx, cy, halfSpan) {
    const u = clamp((x - cx) / halfSpan, -1, 1);
    return cy - (1 - u * u) * 44;
  }

  function drawChildWithLantern(g, { x, footY, facing, robe, sash, twinBuns, waveAmt, lanternGlow, smile }) {
    g.save();
    g.translate(x, footY);

    // Soft boots
    g.fillStyle = '#2d2420';
    g.beginPath();
    g.ellipse(-8, -3, 9, 5, 0, 0, TAU);
    g.ellipse(9, -3, 9, 5, 0, 0, TAU);
    g.fill();

    // Traditional robe with curved hem & collar sash
    g.fillStyle = robe;
    g.beginPath();
    g.moveTo(-26, -6);
    g.quadraticCurveTo(-22, -52, -16, -82);
    g.lineTo(16, -82);
    g.quadraticCurveTo(22, -52, 26, -6);
    g.closePath();
    g.fill();

    // Sash & lapel
    g.fillStyle = sash;
    g.fillRect(-19, -50, 38, 9);
    g.strokeStyle = 'rgba(255,244,218,0.65)';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-8 * facing, -81);
    g.lineTo(10 * facing, -50);
    g.stroke();

    // Head & hair buns
    g.fillStyle = '#231c1d';
    g.beginPath();
    g.arc(0, -108, 23, 0, TAU);
    g.fill();
    if (twinBuns) {
      g.beginPath();
      g.arc(-18, -124, 9, 0, TAU);
      g.arc(18, -124, 9, 0, TAU);
      g.fill();
      g.fillStyle = '#f58b76';
      g.beginPath();
      g.arc(-14, -118, 3.5, 0, TAU);
      g.arc(14, -118, 3.5, 0, TAU);
      g.fill();
    } else {
      g.beginPath();
      g.arc(-4 * facing, -130, 10, 0, TAU);
      g.fill();
    }

    // Warm face & bangs
    g.fillStyle = '#ffe5cc';
    g.beginPath();
    g.arc(2 * facing, -104, 19.5, 0, TAU);
    g.fill();
    g.fillStyle = '#231c1d';
    g.beginPath();
    g.arc(2 * facing, -110, 19.5, Math.PI * 1.12, Math.PI * 1.88);
    g.fill();

    // Expressive eyes, rosy cheeks & smile!
    const ex = 4 * facing;
    g.strokeStyle = '#261b18';
    g.lineWidth = 2.2;
    g.lineCap = 'round';
    if (smile > 0.45) {
      g.beginPath();
      g.arc(ex - 6, -105, 3.5, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
      g.beginPath();
      g.arc(ex + 6, -105, 3.5, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    } else {
      g.fillStyle = '#261b18';
      g.beginPath();
      g.arc(ex - 6, -105, 2.3, 0, TAU);
      g.arc(ex + 6, -105, 2.3, 0, TAU);
      g.fill();
    }
    g.fillStyle = 'rgba(240,120,110,0.42)';
    g.beginPath();
    g.arc(ex - 10, -99, 4, 0, TAU);
    g.arc(ex + 10, -99, 4, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(ex + 1, -98, 4.8, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();

    // Outer waving arm!
    const armAng = -0.55 - waveAmt * 0.85;
    const shoulderX = -12 * facing;
    const shoulderY = -74;
    const handX = shoulderX - facing * Math.cos(armAng) * 28;
    const handY = shoulderY + Math.sin(armAng) * 34;
    g.strokeStyle = robe;
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(shoulderX, shoulderY);
    g.lineTo(handX, handY);
    g.stroke();
    g.fillStyle = '#ffe5cc';
    g.beginPath();
    g.arc(handX, handY, 5.5, 0, TAU);
    g.fill();

    // Forward arm holding bamboo lantern pole
    const inHandX = 20 * facing;
    const inHandY = -66 - waveAmt * 8;
    g.strokeStyle = robe;
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(10 * facing, -74);
    g.lineTo(inHandX, inHandY);
    g.stroke();

    // Bamboo lantern stick & glowing woven apricot lantern
    const lx = inHandX + 26 * facing;
    const ly = inHandY + 12;
    g.strokeStyle = '#cfa76e';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(inHandX - 4 * facing, inHandY + 2);
    g.lineTo(lx, inHandY - 14);
    g.lineTo(lx, ly - 17);
    g.stroke();

    const lg = g.createRadialGradient(lx, ly, 3, lx, ly, 58 + lanternGlow * 38);
    lg.addColorStop(0, `rgba(255,236,184,${(0.75 + lanternGlow * 0.22).toFixed(3)})`);
    lg.addColorStop(1, 'rgba(255,190,102,0)');
    g.fillStyle = lg;
    g.beginPath();
    g.arc(lx, ly, 58 + lanternGlow * 38, 0, TAU);
    g.fill();

    g.fillStyle = mixCol('#f5ab52', '#ffd98a', lanternGlow);
    g.beginPath();
    g.ellipse(lx, ly, 15, 20, 0, 0, TAU);
    g.fill();
    g.strokeStyle = '#8c4e27';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(lx - 14, ly - 6); g.lineTo(lx + 14, ly - 6);
    g.moveTo(lx - 14, ly + 6); g.lineTo(lx + 14, ly + 6);
    g.stroke();
    g.fillStyle = '#6b381b';
    g.fillRect(lx - 9, ly - 22, 18, 5);
    g.fillRect(lx - 9, ly + 17, 18, 5);
    // Red silk tassel under lantern
    g.strokeStyle = '#cf4c38';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(lx, ly + 22);
    g.lineTo(lx + Math.sin(waveAmt * 3) * 4, ly + 35);
    g.stroke();

    g.restore();
    return { lx: x + lx, ly: footY + ly };
  }

  return {
    ...meta,
    seed: 20261232,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 590, halfSpan: 520 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 225 },
      },
      tall: {
        stage: { cx: 1200, cy: 640, halfSpan: 340 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 265 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        greet: { x: 1200, y: 490, z: 1.06 },
        smile: { x: 1200, y: 480, z: 1.1 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        greet: { x: 1200, y: 540, z: 1.05 },
        smile: { x: 1200, y: 530, z: 1.08 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        greet: 0, // 0..1 walking closer across bridge
        clink: 0, // 0..1 touching lanterns warmly in sSmile
        wavePulse: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        flies: makeAmbientFlies(3201),
        willows: makeWillows(3207),
        rings: [],
        sparks: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        greet: 0,
        clink: 0,
        wavePulse: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        flies: makeAmbientFlies(3201),
        willows: makeWillows(3207),
        rings: [],
        sparks: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      W.wavePulse = Math.max(0, W.wavePulse - dt * 0.0022);
      for (let i = W.rings.length - 1; i >= 0; i--) {
        const rg = W.rings[i];
        rg.r += dt * 0.11;
        rg.life -= dt / 1400;
        if (rg.life <= 0) W.rings.splice(i, 1);
      }
      for (let i = W.sparks.length - 1; i >= 0; i--) {
        const sp = W.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.ph += dt * 0.008;
        sp.life -= dt / 2300;
        if (sp.life <= 0) W.sparks.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const gr = ease.out(W.greet);
      const ck = ease.out(W.clink);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0a1624');
      sky.addColorStop(0.55, mixCol('#142b40', '#214561', clamp(gr * 0.6 + ck * 0.4)));
      sky.addColorStop(1, '#0e262b');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Soft crescent moon & distant summer hills
        g.fillStyle = 'rgba(255,244,210,0.88)';
        g.beginPath();
        g.arc(st.cx + 310, 155, 34, 0, TAU);
        g.fill();
        g.fillStyle = '#0d1e2e';
        g.beginPath();
        g.arc(st.cx + 324, 146, 30, 0, TAU);
        g.fill();

        g.fillStyle = '#122838';
        g.beginPath();
        g.moveTo(220, 650);
        g.quadraticCurveTo(760, 450, 1220, 555);
        g.quadraticCurveTo(1720, 445, 2180, 610);
        g.lineTo(2180, 1080);
        g.lineTo(220, 1080);
        g.closePath();
        g.fill();

        // Shimmering creek water below the bridge
        const waterGrad = g.createLinearGradient(0, st.cy + 10, 0, 1060);
        waterGrad.addColorStop(0, '#184252');
        waterGrad.addColorStop(0.5, '#11303d');
        waterGrad.addColorStop(1, '#0a1d26');
        g.fillStyle = waterGrad;
        g.fillRect(220, st.cy + 10, 1960, 460);

        // Hanging willow fronds swaying at both creek banks
        g.strokeStyle = 'rgba(66,128,112,0.55)';
        g.lineWidth = 2.6;
        for (const wl of W.willows) {
          const sw = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0018 + wl.ph) * 14;
          g.beginPath();
          g.moveTo(wl.x, 80);
          g.quadraticCurveTo(wl.x + sw * 0.5, 80 + wl.len * 0.55, wl.x + sw, 80 + wl.len);
          g.stroke();
        }

        // Arched wooden creek bridge pilings, curved deck & railings
        const xL = st.cx - st.halfSpan - 90;
        const xR = st.cx + st.halfSpan + 90;
        for (let u = -0.85; u <= 0.86; u += 0.34) {
          const px = st.cx + u * st.halfSpan;
          const py = bridgeDeckY(px, st.cx, st.cy, st.halfSpan);
          g.fillStyle = '#3f281b';
          g.fillRect(px - 8, py, 16, st.cy + 115 - py);
          g.fillStyle = '#6b4730';
          g.fillRect(px - 6, py - 46, 12, 50);
        }

        // Top & mid wooden railings
        g.strokeStyle = '#8b6243';
        g.lineWidth = 6;
        g.beginPath();
        for (let s = 0; s <= 32; s++) {
          const bx = lerp(xL, xR, s / 32);
          const by = bridgeDeckY(bx, st.cx, st.cy, st.halfSpan) - 44;
          if (s === 0) g.moveTo(bx, by);
          else g.lineTo(bx, by);
        }
        g.stroke();

        // Curved bridge timber deck
        g.strokeStyle = '#5c3c28';
        g.lineWidth = 22;
        g.lineCap = 'round';
        g.beginPath();
        for (let s = 0; s <= 32; s++) {
          const bx = lerp(xL, xR, s / 32);
          const by = bridgeDeckY(bx, st.cx, st.cy, st.halfSpan);
          if (s === 0) g.moveTo(bx, by);
          else g.lineTo(bx, by);
        }
        g.stroke();

        // Two children walking toward bridge center & waving bamboo lanterns
        const startGap = portrait ? 215 : 275;
        const endGap = 78;
        const gap = lerp(startGap, endGap, gr);
        const leftX = st.cx - gap;
        const rightX = st.cx + gap;
        const leftFootY = bridgeDeckY(leftX, st.cx, st.cy, st.halfSpan) - 6;
        const rightFootY = bridgeDeckY(rightX, st.cx, st.cy, st.halfSpan) - 6;
        const autoWave = ctx.flags.reduceMotion ? 0.35 : 0.5 + 0.5 * Math.sin(clock * 0.0075);
        const waveAmt = clamp(W.wavePulse + (gr * 0.45 + ck * 0.4) * autoWave);

        // Shared warm friendship halo when lanterns meet
        if (gr > 0.25 || ck > 0.01) {
          const haloK = clamp(gr * 0.4 + ck * 0.75);
          const mg = g.createRadialGradient(st.cx, leftFootY - 65, 12, st.cx, leftFootY - 65, 210 + ck * 90);
          mg.addColorStop(0, `rgba(255,214,128,${(0.55 * haloK).toFixed(3)})`);
          mg.addColorStop(1, 'rgba(255,190,102,0)');
          g.fillStyle = mg;
          g.beginPath();
          g.arc(st.cx, leftFootY - 65, 210 + ck * 90, 0, TAU);
          g.fill();
        }

        const L1 = drawChildWithLantern(g, {
          x: leftX,
          footY: leftFootY,
          facing: 1,
          robe: '#3f79a6',
          sash: '#f0b85d',
          twinBuns: false,
          waveAmt,
          lanternGlow: clamp(0.35 + gr * 0.35 + ck * 0.3),
          smile: gr * 0.6 + ck * 0.6,
        });

        const L2 = drawChildWithLantern(g, {
          x: rightX,
          footY: rightFootY,
          facing: -1,
          robe: '#cf4c38',
          sash: '#ffd27d',
          twinBuns: true,
          waveAmt: waveAmt * (0.4 + 0.6 * gr),
          lanternGlow: clamp(0.35 + gr * 0.35 + ck * 0.3),
          smile: gr * 0.6 + ck * 0.6,
        });

        // Extra third little friend waving on bank when wordIdx === 1 ("你们")!
        if (W.wordIdx === 1 && W.wordFade > 0.05) {
          g.save();
          g.globalAlpha = sceneVis * W.wordFade;
          const thirdX = st.cx + gap + 125;
          drawChildWithLantern(g, {
            x: thirdX,
            footY: bridgeDeckY(thirdX, st.cx, st.cy, st.halfSpan) - 6,
            facing: -1,
            robe: '#539c7e',
            sash: '#ffe08c',
            twinBuns: false,
            waveAmt: 0.7,
            lanternGlow: 0.7,
            smile: 1,
          });
          g.restore();
        }

        // Golden lantern reflections shimmering on creek water below
        for (const lp of [L1, L2]) {
          for (let r = 0; r < 4; r++) {
            const wy = st.cy + 58 + r * 24;
            const wob = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.004 + r + lp.lx * 0.02) * 8;
            g.strokeStyle = `rgba(255,204,116,${(0.36 - r * 0.07).toFixed(3)})`;
            g.lineWidth = 4 - r * 0.6;
            g.beginPath();
            g.moveTo(lp.lx - 22 + wob, wy);
            g.lineTo(lp.lx + 22 + wob, wy);
            g.stroke();
          }
        }

        // Greeting light-wave rings
        for (const rg of W.rings) {
          g.strokeStyle = `rgba(255,222,140,${(clamp(rg.life) * 0.72).toFixed(3)})`;
          g.lineWidth = 2.6;
          g.beginPath();
          g.arc(rg.x, rg.y, rg.r, 0, TAU);
          g.stroke();
        }

        // Ambient & interactive fireflies
        for (const fl of W.flies) {
          const tw = ctx.flags.reduceMotion ? 0.7 : 0.3 + 0.7 * Math.sin(clock * 0.0032 * fl.sp + fl.ph);
          const dx = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0011 + fl.ph) * 20;
          const dy = ctx.flags.reduceMotion ? 0 : Math.cos(clock * 0.0014 + fl.ph) * 10;
          g.fillStyle = `rgba(186,245,132,${(0.84 * tw).toFixed(3)})`;
          g.beginPath();
          g.arc(fl.x + dx, fl.y + dy, fl.rad, 0, TAU);
          g.fill();
        }
        for (const sp of W.sparks) {
          const x = sp.x + Math.sin(sp.ph) * 9;
          g.fillStyle = `rgba(196,250,142,${clamp(sp.life).toFixed(3)})`;
          g.beginPath();
          g.arc(x, sp.y, 4.4, 0, TAU);
          g.fill();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,20,32,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Silk board + 亻 (semantic person in cinnabar) + 尔 (phonetic in warm gold) -> Kaishu "你"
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
          g.lineWidth = 3.8;
          g.lineCap = 'round';
          g.lineJoin = 'round';

          // Left semantic radical 亻 (bowing person facing partner) highlighted in warm cinnabar-coral
          g.strokeStyle = mixCol('#ff9d7a', '#ffecb8', stg * 0.5);
          g.beginPath();
          g.moveTo(33, 17);
          g.quadraticCurveTo(22, 34, 14, 48);
          g.moveTo(25, 35);
          g.lineTo(25, 86);
          g.stroke();

          // Right phonetic component 尔 in silk gold
          g.strokeStyle = '#ffecb8';
          g.beginPath();
          g.moveTo(57, 16);
          g.lineTo(42, 41);
          g.moveTo(46, 33);
          g.lineTo(83, 33);
          g.lineTo(74, 45);
          g.moveTo(63, 36);
          g.lineTo(63, 84);
          g.lineTo(54, 77);
          g.moveTo(49, 55);
          g.lineTo(38, 74);
          g.moveTo(75, 55);
          g.lineTo(87, 74);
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
          { word: '你好', sub: '见面时最温暖有礼貌的问候。', badge: '问候' },
          { word: '你们', sub: '面对好几位伙伴时的亲切称呼。', badge: '伙伴' },
          { word: '你的', sub: '属于你一个人的心爱之物。', badge: '珍藏' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(19,35,52,0.93)';
          g.strokeStyle = 'rgba(255,190,102,0.82)';
          g.lineWidth = 2.6;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#cf4c38';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f7f4e8';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#f7f4e8';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#ffbe66';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#ffecb8' : 'rgba(247,244,232,0.42)';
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
          ctx.sound.wind(1.2, 0.022, 540);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '夏夜流萤绕着溪上木栈飞舞，对面走来一位提着暖杏竹灯的小朋友。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGreet',
        label: '问好',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('greet', 800, tk));
          ctx.mode('interact');
          ctx.hint('挥起竹灯问声好');

          let step = 0;
          let busy = false;
          let idleSince = ctx.clock;
          let lastSwipeX = null;

          const waveOnce = async () => {
            if (busy || step >= 3) return;
            busy = true;
            const from = ctx.state.greet;
            step++;
            const to = step / 3;
            ctx.state.wavePulse = 1;
            const st = ctx.layout.stage;
            ctx.state.rings.push({ x: st.cx - lerp(220, 80, from), y: st.cy - 92, r: 16, life: 1 });
            ctx.sound.pluck(RT.PENTA[4 + step], 0.11, 1.3);
            await ctx.tween(480 * ctx.flags.motionScale, t => {
              ctx.state.greet = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('挥起竹灯问声好', () => ctx.bg(waveOnce()));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              lastSwipeX = ev.world.x;
              c.bg(waveOnce());
            } else if (ev.type === 'move' && lastSwipeX !== null && Math.abs(ev.world.x - lastSwipeX) > 95) {
              lastSwipeX = ev.world.x;
              c.bg(waveOnce());
            }
          };

          await ctx.caption('问好', '轻轻一点，举起竹灯挥挥手，向眼前的伙伴大声问一句“你好”！', tk, 120);
          while (step < 3) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) {
              await waveOnce();
            }
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sSmile',
        label: '相迎',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('smile', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻碰竹灯点亮同心光晕');
          let clinked = false;
          const doClink = async () => {
            if (clinked) return;
            clinked = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            const st = ctx.layout.stage;
            ctx.sound.bell(ctx.sound.NOTE.G5, 0.1);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
            ctx.state.rings.push({ x: st.cx, y: st.cy - 98, r: 18, life: 1 });
            for (let k = 0; k < 8; k++) {
              ctx.state.sparks.push({
                x: st.cx + (ctx.rand() - 0.5) * 48,
                y: st.cy - 95 + (ctx.rand() - 0.5) * 28,
                vx: (ctx.rand() - 0.5) * 0.06,
                vy: -0.05 - ctx.rand() * 0.05,
                ph: ctx.rand() * TAU,
                life: 1,
              });
            }
            await ctx.tween(680 * ctx.flags.motionScale, t => {
              ctx.state.clink = ease.out(t);
            }, tk);
          };

          ctx.action('碰亮双灯', () => ctx.bg(doClink()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(doClink());
          };

          await ctx.caption('相迎', '伙伴开心地走近挥手回应，两盏竹灯的光晕交融在一起，格外亲切。', tk, 120);
          const t0 = ctx.clock;
          while (!clinked) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await doClink();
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
          await ctx.caption('成字', '左边单人旁代表面对面的人，右边“尔”字提示读音，合起来就是亲切的“你”。', tk);
          await ctx.tween(560 * ctx.flags.motionScale, t => {
            ctx.state.ancientStage = ease.inOut(t);
          }, tk);
          await ctx.tween(920 * ctx.flags.motionScale, t => {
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
            '你好：见面时最温暖有礼貌的问候。',
            '你们：面对好几位伙伴时的亲切称呼。',
            '你的：属于你一个人的心爱之物。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.wavePulse = 0.85;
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
          ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
          ctx.mode('play');
          ctx.hint('轻点萤溪夜色，唤出成群翠金流萤');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.wavePulse = 0.9;
            for (let k = 0; k < 7; k++) {
              c.state.sparks.push({
                x: ev.world.x + (c.rand() - 0.5) * 44,
                y: ev.world.y + (c.rand() - 0.5) * 26,
                vx: (c.rand() - 0.5) * 0.055,
                vy: -0.05 - c.rand() * 0.05,
                ph: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '每一次真诚看向对方说声“你好”，都能点亮一段温暖的友谊。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
