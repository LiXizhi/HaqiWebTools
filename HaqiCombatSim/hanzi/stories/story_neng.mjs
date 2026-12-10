// Top #35 Hanzi v2 Story: 能 (néng) — 架木过涧，我能做到
// Bespoke alpine snow-cedar canyon rapids: sturdy brown bear gripping & heaving a textured cedar log
// across rushing whitewater to meet a cheering squirrel friend! Design card: hanzi/docs/top035_neng.md.

export const meta = {
  id: 'neng',
  glyph: '能',
  pinyin: 'néng',
  title: '架木过涧，我能做到',
  subtitle: '雪松溪涧边，壮实有力的小棕熊稳稳托起杉木桥，大声说“我能行”！',
  tag: '汉字互动故事 · 常用第 35 字',
  meta: '十笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '象形字，金文象熊属猛兽，身壮掌厚有力，引申为有本领、能够；小棕熊架木桥过涧为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_neng.html',
  theme: {
    bg: '#122127',
    paper: '#eef4fa',
    accent: '#f6c453',
    accentHi: '#ffecb3',
    cinnabar: '#c84b36',
    ink: '#1a2024',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sBridge', label: '架桥' },
    { id: 'sCapable', label: '本领' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['撇折', '点', '竖', '横折钩', '横', '横', '撇', '竖弯钩', '撇', '竖弯钩'],
    introCaption: '能一共十笔：先写左上撇折点与左下月字，右边上下两个匕都先写短撇再写竖弯钩。',
    doneCaption: '写好了！能，能够的能，能力的能。',
  },
  texts: [
    '架木过涧，我能做到',
    '雪松溪涧边，壮实有力的小棕熊稳稳托起杉木桥，大声说“我能行”！',
    '汉字互动故事 · 常用第 35 字',
    '十笔规范描红 · 青砖拓片 · 建议开启声音',
    '象形字，金文象熊属猛兽，身壮掌厚有力，引申为有本领、能够；小棕熊架木桥过涧为教学情景，书写依规范楷书。',
    '初见', '架桥', '本领', '成字', '写字', '词意', '余韵',
    '帮小棕熊架稳木桥',
    '轻点木桥让小熊踏桥击掌',
    '踏上木桥击掌',
    '清晨雪松峡谷间奔流着碧绿山涧，憨厚壮实的小棕熊正抱起一根大杉木。',
    '轻轻一点，给小棕熊加把劲，把圆圆的杉木稳稳架成过溪木桥。',
    '杉木桥稳稳横跨两岸，金星在溪谷间闪耀，有力量有办法就能把事做成！',
    '金文画着身躯健壮、四掌有力的大熊，后来引申为充满本领的“能”。',
    '能一共十笔：先写左上撇折点与左下月字，右边上下两个匕都先写短撇再写竖弯钩。',
    '写好了！能，能够的能，能力的能。',
    '能够：凭着努力与方法把事做成。',
    '能力：学会并掌握的真本领。',
    '本能：生来就会的自然本领。',
    '相信双手与头脑的力量，遇到难题先试一试，你会发现“我能行”！',
    '轻点松林山涧，跃起充满能量的金星',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makePines(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 14 }, (_, i) => ({
      x: 290 + i * 140 + (r() - 0.5) * 34,
      h: 145 + r() * 95,
      s: 0.8 + r() * 0.4,
    }));
  }

  function drawLayeredCedar(g, x, baseY, h, s) {
    g.save();
    g.translate(x, baseY);
    g.scale(s, 1);
    g.fillStyle = '#183638';
    for (let t = 0; t < 3; t++) {
      const yTop = -h + t * (h * 0.25);
      const yBot = -h * 0.52 + t * (h * 0.26);
      const w = 28 + t * 14;
      g.beginPath();
      g.moveTo(0, yTop);
      g.lineTo(-w, yBot);
      g.lineTo(w, yBot);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  function drawStarShape(g, x, y, r, rot) {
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

  function drawBrownBear(g, { x, footY, handTarget, cheering }) {
    g.save();
    g.translate(x, footY);

    // Sturdy hind paws ("能" strong paws!)
    g.fillStyle = '#6c3e20';
    g.beginPath();
    g.ellipse(-20, -6, 16, 9, 0, 0, TAU);
    g.ellipse(18, -6, 16, 9, 0, 0, TAU);
    g.fill();

    // Plump muscular torso & cream belly patch
    g.fillStyle = '#995c33';
    g.beginPath();
    g.ellipse(0, -48, 44, 48, 0.04, 0, TAU);
    g.fill();
    g.fillStyle = '#d8ae82';
    g.beginPath();
    g.ellipse(5, -44, 24, 30, 0.04, 0, TAU);
    g.fill();

    // Round ears & inner ears
    g.fillStyle = '#734121';
    g.beginPath();
    g.arc(-25, -118, 13, 0, TAU);
    g.arc(23, -118, 13, 0, TAU);
    g.fill();
    g.fillStyle = '#d8ae82';
    g.beginPath();
    g.arc(-25, -118, 6.5, 0, TAU);
    g.arc(23, -118, 6.5, 0, TAU);
    g.fill();

    // Head & muzzle
    g.fillStyle = '#a36439';
    g.beginPath();
    g.arc(0, -96, 33, 0, TAU);
    g.fill();
    g.fillStyle = '#ecc8a1';
    g.beginPath();
    g.ellipse(4, -89, 16, 12, 0, 0, TAU);
    g.fill();
    // Nose, eyes & determined/happy smile
    g.fillStyle = '#241812';
    g.beginPath();
    g.ellipse(6, -93, 5.5, 4, 0, 0, TAU);
    g.arc(-9, -101, 3.2, 0, TAU);
    g.arc(13, -101, 3.2, 0, TAU);
    g.fill();
    g.strokeStyle = '#241812';
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(5, -88, 6.5, 0.15 * Math.PI, 0.85 * Math.PI);
    g.stroke();

    // Thick powerful front arms reaching toward the log OR raised high in victory!
    const tx = cheering > 0.5 ? 36 : (handTarget.x - x);
    const ty = cheering > 0.5 ? -108 : (handTarget.y - footY);
    g.strokeStyle = '#8b512b';
    g.lineWidth = 17;
    g.beginPath();
    g.moveTo(-14, -68);
    g.quadraticCurveTo(tx * 0.45, ty - 14, tx - 6, ty + 4);
    g.stroke();

    g.strokeStyle = '#a36439';
    g.lineWidth = 17;
    g.beginPath();
    g.moveTo(14, -66);
    g.quadraticCurveTo(tx * 0.55 + 8, ty - 6, tx + 6, ty);
    g.stroke();
    // Thick bear paw pad
    g.fillStyle = '#6c3e20';
    g.beginPath();
    g.arc(tx + 6, ty, 10, 0, TAU);
    g.fill();

    g.restore();
  }

  function drawSquirrel(g, x, footY, hop) {
    g.save();
    g.translate(x, footY - hop);
    // Fluffy curled tail
    g.fillStyle = '#c85c32';
    g.beginPath();
    g.ellipse(22, -26, 18, 26, 0.45, 0, TAU);
    g.fill();
    // Body & head
    g.fillStyle = '#de6f42';
    g.beginPath();
    g.ellipse(0, -20, 15, 19, 0, 0, TAU);
    g.arc(-3, -44, 13, 0, TAU);
    g.fill();
    // Pointy ears & eye
    g.beginPath();
    g.moveTo(-10, -54); g.lineTo(-6, -65); g.lineTo(-1, -55);
    g.moveTo(2, -54); g.lineTo(7, -64); g.lineTo(10, -53);
    g.fill();
    g.fillStyle = '#1f1612';
    g.beginPath();
    g.arc(-7, -46, 2.4, 0, TAU);
    g.fill();
    // Little waving paw
    g.strokeStyle = '#de6f42';
    g.lineWidth = 5.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-10, -26);
    g.lineTo(-24, -38 - hop * 0.4);
    g.stroke();
    g.restore();
  }

  return {
    ...meta,
    seed: 20261235,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 595, gapHalf: 185 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 220 },
      },
      tall: {
        stage: { cx: 1200, cy: 645, gapHalf: 145 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 260 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        bridge: { x: 1200, y: 495, z: 1.07 },
        capable: { x: 1200, y: 485, z: 1.05 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        bridge: { x: 1200, y: 545, z: 1.05 },
        capable: { x: 1200, y: 535, z: 1.03 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        bridge: 0, // 0..1 bear lowering & locking cedar log across gorge
        cross: 0, // 0..1 bear walking onto bridge & high-fiving squirrel
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pines: makePines(3501),
        stars: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        bridge: 0,
        cross: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pines: makePines(3501),
        stars: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.stars.length - 1; i >= 0; i--) {
        const s = W.stars[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += dt * 0.004;
        s.life -= dt / 1950;
        if (s.life <= 0) W.stars.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const br = ease.out(W.bridge);
      const cr = ease.out(W.cross);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0d1b20');
      sky.addColorStop(0.55, mixCol('#1a353d', '#2b5864', clamp(br * 0.5 + cr * 0.5)));
      sky.addColorStop(1, '#102429');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Snow-capped distant alpine mountain range
        g.fillStyle = '#19323a';
        g.beginPath();
        g.moveTo(220, st.cy + 10);
        g.lineTo(620, st.cy - 285);
        g.lineTo(980, st.cy - 135);
        g.lineTo(1420, st.cy - 310);
        g.lineTo(1820, st.cy - 150);
        g.lineTo(2180, st.cy + 10);
        g.closePath();
        g.fill();
        // Snow caps
        g.fillStyle = 'rgba(235,247,248,0.32)';
        g.beginPath();
        g.moveTo(620, st.cy - 285); g.lineTo(555, st.cy - 195); g.lineTo(685, st.cy - 195); g.closePath();
        g.moveTo(1420, st.cy - 310); g.lineTo(1345, st.cy - 205); g.lineTo(1495, st.cy - 205); g.closePath();
        g.fill();

        // Layered cedar forest silhouettes
        for (const p of W.pines) {
          if (Math.abs(p.x - st.cx) > st.gapHalf - 25) {
            drawLayeredCedar(g, p.x, st.cy + 8, p.h, p.s);
          }
        }

        // Rushing turquoise canyon stream with animated whitewater foam!
        const gw = st.gapHalf * 2;
        const streamGrad = g.createLinearGradient(st.cx - st.gapHalf, st.cy, st.cx + st.gapHalf, st.cy + 420);
        streamGrad.addColorStop(0, '#2a8291');
        streamGrad.addColorStop(1, '#154752');
        g.fillStyle = streamGrad;
        g.fillRect(st.cx - st.gapHalf - 16, st.cy + 8, gw + 32, 450);

        for (let f = 0; f < 6; f++) {
          const cyc = ctx.flags.reduceMotion ? f / 6 : ((clock * 0.0007 + f / 6) % 1);
          const fy = st.cy + 34 + cyc * 340;
          const fw = lerp(gw * 0.55, gw * 0.85, cyc);
          g.strokeStyle = `rgba(230,252,250,${((1 - cyc) * 0.65).toFixed(3)})`;
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(st.cx - fw * 0.35, fy);
          g.quadraticCurveTo(st.cx, fy + 10, st.cx + fw * 0.35, fy);
          g.stroke();
        }

        // Left & right rocky canyon cliffs with green moss ledges
        g.fillStyle = '#2d3f45';
        g.beginPath();
        g.moveTo(220, st.cy);
        g.lineTo(st.cx - st.gapHalf, st.cy);
        g.lineTo(st.cx - st.gapHalf + 24, 1080);
        g.lineTo(220, 1080);
        g.closePath();
        g.fill();

        g.beginPath();
        g.moveTo(st.cx + st.gapHalf, st.cy);
        g.lineTo(2180, st.cy);
        g.lineTo(2180, 1080);
        g.lineTo(st.cx + st.gapHalf - 24, 1080);
        g.closePath();
        g.fill();

        g.fillStyle = '#3f6e52';
        g.fillRect(220, st.cy - 8, st.cx - st.gapHalf - 220 + 6, 14);
        g.fillRect(st.cx + st.gapHalf - 6, st.cy - 8, 2180 - (st.cx + st.gapHalf) + 6, 14);

        // Golden warmth halo once bridge locks into place
        if (br > 0.85) {
          const hk = clamp((br - 0.85) * 4 + cr * 0.5);
          const glow = g.createRadialGradient(st.cx, st.cy - 28, 12, st.cx, st.cy - 28, 235);
          glow.addColorStop(0, `rgba(246,196,83,${(0.54 * hk).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(246,196,83,0)');
          g.fillStyle = glow;
          g.beginPath();
          g.arc(st.cx, st.cy - 28, 235, 0, TAU);
          g.fill();
        }

        // Pivot point & textured cedar log bridge with bark lines + annual rings!
        const pivotX = st.cx - st.gapHalf - 22;
        const pivotY = st.cy - 6;
        const logLen = gw + 56;
        const logAng = lerp(-0.74, 0, br);
        const gripDist = 78;
        const handWorld = {
          x: pivotX + Math.cos(logAng) * gripDist,
          y: pivotY + Math.sin(logAng) * gripDist - 8,
        };

        // Bear walks from left bank onto center of bridge during sCapable!
        const bearX = lerp(pivotX - 52, st.cx - 38, cr);
        const bearY = lerp(st.cy - 6, st.cy - 22, cr) - Math.sin(cr * Math.PI) * 14;
        drawBrownBear(g, {
          x: bearX,
          footY: bearY,
          handTarget: handWorld,
          cheering: cr,
        });

        // Draw the heavy cedar log (in front of far arm, gripped cleanly)
        g.save();
        g.translate(pivotX, pivotY);
        g.rotate(logAng);
        const logGrad = g.createLinearGradient(0, -20, 0, 18);
        logGrad.addColorStop(0, '#b57848');
        logGrad.addColorStop(0.55, '#8a532c');
        logGrad.addColorStop(1, '#5e361b');
        g.fillStyle = logGrad;
        g.beginPath();
        if (g.roundRect) g.roundRect(-12, -20, logLen, 36, 10);
        else g.rect(-12, -20, logLen, 36);
        g.fill();
        // Bark grain lines
        g.strokeStyle = 'rgba(62,33,15,0.55)';
        g.lineWidth = 2.2;
        for (let gx = 24; gx < logLen - 30; gx += 68) {
          g.beginPath();
          g.moveTo(gx, -8);
          g.lineTo(gx + 42, -5);
          g.moveTo(gx + 14, 6);
          g.lineTo(gx + 52, 8);
          g.stroke();
        }
        // Cut wood cross-section with annual rings at far end
        g.fillStyle = '#ecc896';
        g.beginPath();
        g.ellipse(logLen - 12, -2, 9, 17, 0, 0, TAU);
        g.fill();
        g.strokeStyle = '#9e6238';
        g.lineWidth = 1.6;
        g.beginPath();
        g.ellipse(logLen - 12, -2, 4.5, 9, 0, 0, TAU);
        g.stroke();
        g.restore();

        // Cheerful red squirrel friend on right bank hopping in celebration!
        const sqX = lerp(st.cx + st.gapHalf + 48, st.cx + 46, cr);
        const sqY = lerp(st.cy - 6, st.cy - 22, cr);
        const sqHop = ctx.flags.reduceMotion ? 0 : Math.abs(Math.sin(clock * 0.007)) * (4 + cr * 12);
        drawSquirrel(g, sqX, sqY, sqHop);

        // Capability golden 5-point stars!
        for (const s of W.stars) {
          g.fillStyle = `rgba(255,216,102,${clamp(s.life).toFixed(3)})`;
          drawStarShape(g, s.x, s.y, s.r, s.rot);
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,22,26,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Stone rubbing plate + Bronze bear form (head + torso + two paws) -> Kaishu "能"
      if (W.plateAlpha > 0.01 || W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);

        if (W.plateAlpha > 0.01) {
          drawWritingBoard(g, 'stone', W.plateAlpha);
        }

        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.lineWidth = 3.6;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Left head (厶) & muscular body (月) in warm amber-ivory
          g.strokeStyle = '#ffecb3';
          g.beginPath();
          g.moveTo(32, 16); g.lineTo(18, 34); g.lineTo(44, 34);
          g.moveTo(38, 24); g.lineTo(46, 38);
          g.moveTo(22, 44); g.lineTo(22, 86);
          g.moveTo(22, 44); g.lineTo(42, 44); g.lineTo(42, 84);
          g.moveTo(24, 58); g.lineTo(40, 58);
          g.moveTo(24, 70); g.lineTo(40, 70);
          g.stroke();
          // Right twin bear paws (two 匕) highlighted in warm gold-coral
          g.strokeStyle = '#ffb878';
          g.beginPath();
          g.moveTo(78, 22); g.lineTo(58, 34);
          g.moveTo(56, 18); g.lineTo(56, 42); g.lineTo(82, 42);
          g.moveTo(80, 58); g.lineTo(58, 70);
          g.moveTo(56, 54); g.lineTo(56, 82); g.lineTo(86, 82);
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.2,
            inkColor: '#eef4fa',
            ghostColor: 'rgba(210,224,238,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords upper scroll banner
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '能够', sub: '凭着努力与方法把事做成。', badge: '做到' },
          { word: '能力', sub: '学会并掌握的真本领。', badge: '本领' },
          { word: '本能', sub: '生来就会的自然本领。', badge: '天性' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(20,35,41,0.94)';
          g.strokeStyle = 'rgba(246,196,83,0.82)';
          g.lineWidth = 2.6;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#c84b36';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f5f4ee';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#f5f4ee';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#f6c453';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#ffecb3' : 'rgba(245,244,238,0.42)';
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
          ctx.sound.water(0.5, 0.04);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '清晨雪松峡谷间奔流着碧绿山涧，憨厚壮实的小棕熊正抱起一根大杉木。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sBridge',
        label: '架桥',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('bridge', 800, tk));
          ctx.mode('interact');
          ctx.hint('帮小棕熊架稳木桥');

          let step = 0;
          let busy = false;
          let idleSince = ctx.clock;
          let dragStartX = null;

          const heaveOnce = async () => {
            if (busy || step >= 3) return;
            busy = true;
            const from = ctx.state.bridge;
            step++;
            const to = step / 3;
            ctx.sound.pluck(RT.PENTA[2 + step * 2], 0.11, 1.3);
            await ctx.tween(420 * ctx.flags.motionScale, t => {
              ctx.state.bridge = lerp(from, to, ease.out(t));
            }, tk);
            if (step === 3) {
              ctx.sound.stamp();
              ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
            }
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('帮小棕熊架稳木桥', () => ctx.bg(heaveOnce()));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              dragStartX = ev.world.x;
              c.bg(heaveOnce());
            } else if (ev.type === 'move' && dragStartX !== null && ev.world.x - dragStartX > 90) {
              dragStartX = ev.world.x;
              c.bg(heaveOnce());
            }
          };

          await ctx.caption('架桥', '轻轻一点，给小棕熊加把劲，把圆圆的杉木稳稳架成过溪木桥。', tk, 120);
          while (step < 3 && ctx.state.bridge < 0.99) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) {
              await heaveOnce();
            }
          }
          ctx.state.bridge = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sCapable',
        label: '本领',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('capable', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点木桥让小熊踏桥击掌');
          let crossed = false;
          const walkAcross = async () => {
            if (crossed) return;
            crossed = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.3);
            await ctx.tween(780 * ctx.flags.motionScale, t => {
              ctx.state.cross = ease.inOut(t);
            }, tk);
            const st = ctx.layout.stage;
            for (let k = 0; k < 8; k++) {
              ctx.state.stars.push({
                x: st.cx + (ctx.rand() - 0.5) * 60,
                y: st.cy - 90 + (ctx.rand() - 0.5) * 30,
                vx: (ctx.rand() - 0.5) * 0.08,
                vy: -0.06 - ctx.rand() * 0.06,
                r: 7 + ctx.rand() * 4,
                rot: ctx.rand() * TAU,
                life: 1,
              });
            }
            ctx.sound.bell(ctx.sound.NOTE.A5, 0.1);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
          };

          ctx.action('踏上木桥击掌', () => ctx.bg(walkAcross()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(walkAcross());
          };

          await ctx.caption('本领', '杉木桥稳稳横跨两岸，金星在溪谷间闪耀，有力量有办法就能把事做成！', tk, 120);
          const t0 = ctx.clock;
          while (!crossed) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await walkAcross();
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
          await ctx.caption('成字', '金文画着身躯健壮、四掌有力的大熊，后来引申为充满本领的“能”。', tk);
          await ctx.tween(540 * ctx.flags.motionScale, t => {
            ctx.state.ancientStage = ease.inOut(t);
          }, tk);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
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
            ctx.state.morphFade = lerp(0.82, 0.12, t);
            ctx.state.veil = lerp(0.45, 0.14, t);
          }, tk);
          const rows = [
            '能够：凭着努力与方法把事做成。',
            '能力：学会并掌握的真本领。',
            '本能：生来就会的自然本领。',
          ];
          const st = ctx.layout.stage;
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.stars.push({
              x: st.cx + (i - 1) * 70,
              y: st.cy - 95,
              vx: 0,
              vy: -0.05,
              r: 8,
              rot: i,
              life: 0.9,
            });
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
          ctx.hint('轻点松林山涧，跃起充满能量的金星');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.stars.push({
                x: ev.world.x + (c.rand() - 0.5) * 36,
                y: ev.world.y + (c.rand() - 0.5) * 20,
                vx: (c.rand() - 0.5) * 0.065,
                vy: -0.06 - c.rand() * 0.05,
                r: 6 + c.rand() * 4,
                rot: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '相信双手与头脑的力量，遇到难题先试一试，你会发现“我能行”！', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
