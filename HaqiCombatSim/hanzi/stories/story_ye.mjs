// Top #31 Hanzi v2 Story: 也 (yě) — 双杓分泉，同亮莲灯
// Bespoke indigo-jade twilight courtyard: mossy rock spring flume, pivoting bamboo 匜 spout ladle,
// twin carved lotus basins with koi fish & multi-petal lotus lamps. Design card: hanzi/docs/top031_ye.md.

export const meta = {
  id: 'ye',
  glyph: '也',
  pinyin: 'yě',
  title: '双杓分泉，同亮莲灯',
  subtitle: '清泉顺着竹杓分流而下，左边石盆亮起，右边石盆“也”亮起！',
  tag: '汉字互动故事 · 常用第 31 字',
  meta: '三笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古字为匜本字，象流口注水器皿，后假借表“同样、也是”；双竹杓分泉点灯为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_ye.html',
  theme: {
    bg: '#0d1c26',
    paper: '#f6f4ec',
    accent: '#f7c96b',
    accentHi: '#fff0be',
    cinnabar: '#c84b36',
    ink: '#1a2124',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sPour', label: '分泉' },
    { id: 'sTwin', label: '同亮' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横折钩', '竖', '竖弯钩'],
    introCaption: '也一共三笔：先写横折钩，再写中间一竖，最后写舒展的竖弯钩。',
    doneCaption: '写好了！也，也是的也，也许的也。',
  },
  texts: [
    '双杓分泉，同亮莲灯',
    '清泉顺着竹杓分流而下，左边石盆亮起，右边石盆“也”亮起！',
    '汉字互动故事 · 常用第 31 字',
    '三笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古字为匜本字，象流口注水器皿，后假借表“同样、也是”；双竹杓分泉点灯为教学情景，书写依规范楷书。',
    '初见', '分泉', '同亮', '成字', '写字', '词意', '余韵',
    '倾注清泉点双灯',
    '传一缕灯火点亮右池莲灯',
    '点亮右池莲灯',
    '暮色竹庭的石槽旁，左边石盆浮着一盏暖黄莲灯，右边石盆正静静等候清泉。',
    '轻轻一点，倾下竹杓里的清泉，让右边的莲花水灯也一起亮起来。',
    '清泉潺潺注满石盆，右边的莲灯也绽放金光，一左一右同样明亮！',
    '古字画着长嘴注水器皿的弧线，后来用它表示“你亮我也亮”的“也”。',
    '也一共三笔：先写横折钩，再写中间一竖，最后写舒展的竖弯钩。',
    '写好了！也，也是的也，也许的也。',
    '也是：你喜欢看星星，我也是。',
    '也许：说不定转角藏着小惊喜。',
    '也好：换一种新办法试试，这样也好。',
    '分享一瓢清泉、一份欢喜，身边的伙伴也会跟着亮起笑脸。',
    '轻点竹庭水面，荡开成双的金波水纹',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, smooth, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeBamboo(seed) {
    const r = mulberry32(seed);
    const stalks = [];
    for (let i = 0; i < 14; i++) {
      const side = i < 7 ? -1 : 1;
      const idx = i % 7;
      stalks.push({
        x: 1200 + side * (440 + idx * 66) + (r() - 0.5) * 22,
        w: 8 + r() * 7,
        sway: r() * TAU,
        tone: r(),
        leaves: [0.28 + r() * 0.14, 0.54 + r() * 0.15, 0.76 + r() * 0.12],
      });
    }
    return stalks;
  }

  function makeStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 34 }, () => ({
      x: 300 + r() * 1800,
      y: 50 + r() * 320,
      rad: 1.0 + r() * 1.8,
      ph: r() * TAU,
    }));
  }

  function drawBambooLeaf(g, x, y, ang, len) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.48, -len * 0.17, len, 0);
    g.quadraticCurveTo(len * 0.48, len * 0.15, 0, 0);
    g.fill();
    g.restore();
  }

  function drawLotusLamp(g, cx, cy, lit, scale, bob) {
    g.save();
    g.translate(cx, cy + bob);
    g.scale(scale, scale);

    // Emerald lotus leaf pad underneath
    g.fillStyle = mixCol('#244f4c', '#388573', lit);
    g.beginPath();
    g.ellipse(0, 12, 48, 15, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(180,242,222,0.35)';
    g.lineWidth = 1.4;
    g.stroke();

    // Outer petalsunfurling with `lit`
    const open = 0.35 + 0.65 * lit;
    for (const k of [-3, 3, -2, 2, -1, 1, 0]) {
      const spread = k * (0.2 + 0.08 * open);
      const px = k * 8.5 * open;
      const py = Math.abs(k) * 1.4;
      g.save();
      g.translate(px, py);
      g.rotate(spread);
      const pGrad = g.createLinearGradient(0, -24, 0, 12);
      pGrad.addColorStop(0, mixCol('#9c777e', '#ffdbe2', lit));
      pGrad.addColorStop(0.65, mixCol('#705359', '#f59aa4', lit));
      pGrad.addColorStop(1, mixCol('#4f3c42', '#d96b7d', lit));
      g.fillStyle = pGrad;
      g.beginPath();
      g.moveTo(0, -24 - (k === 0 ? 4 : 0));
      g.quadraticCurveTo(13, -6, 0, 12);
      g.quadraticCurveTo(-13, -6, 0, -24 - (k === 0 ? 4 : 0));
      g.fill();
      g.restore();
    }

    // Golden candle core
    const flame = 0.15 + 0.85 * lit;
    g.fillStyle = mixCol('#6e5b3e', '#ffcf66', lit);
    g.beginPath();
    g.ellipse(0, -2, 11, 7, 0, 0, TAU);
    g.fill();
    if (lit > 0.05) {
      g.fillStyle = `rgba(255,246,204,${(0.95 * lit).toFixed(3)})`;
      g.beginPath();
      g.moveTo(0, -20 * flame - 4);
      g.quadraticCurveTo(8 * flame, -8, 0, -1);
      g.quadraticCurveTo(-8 * flame, -8, 0, -20 * flame - 4);
      g.fill();
    }
    g.restore();
  }

  function drawKoi(g, cx, cy, rx, ry, ang, color, alpha) {
    if (alpha <= 0.02) return;
    const x = cx + Math.cos(ang) * rx;
    const y = cy + Math.sin(ang) * ry;
    const dir = Math.atan2(Math.cos(ang) * ry, -Math.sin(ang) * rx);
    g.save();
    g.globalAlpha *= alpha;
    g.translate(x, y);
    g.rotate(dir);
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(0, 0, 13, 4.8, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(-11, 0);
    g.lineTo(-19, -5.5);
    g.lineTo(-16, 0);
    g.lineTo(-19, 5.5);
    g.closePath();
    g.fill();
    g.restore();
  }

  return {
    ...meta,
    seed: 20261231,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 585, span: 235 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 225 },
      },
      tall: {
        stage: { cx: 1200, cy: 635, span: 155 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 265 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        pour: { x: 1200, y: 485, z: 1.07 },
        twin: { x: 1200, y: 500, z: 1.04 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        pour: { x: 1200, y: 535, z: 1.05 },
        twin: { x: 1200, y: 545, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        pour: 0,
        rightWater: 0.12,
        sparkArc: 0,
        secondLit: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0, // 0..1 bronze 匜, 1..2 small seal, 2..3 kaishu
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        bamboo: makeBamboo(3101),
        stars: makeStars(3109),
        drops: [],
        ripples: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        pour: 0,
        rightWater: 0.12,
        sparkArc: 0,
        secondLit: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        bamboo: makeBamboo(3101),
        stars: makeStars(3109),
        drops: [],
        ripples: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const st = ctx.layout.stage;
      // Spawn live water droplets while pouring
      if (W.pour > 0.12 && W.morphFade < 0.8 && W.drops.length < 28 && ctx.rand() < 0.48) {
        W.drops.push({
          u: 0,
          speed: 0.0014 + ctx.rand() * 0.0007,
          jit: (ctx.rand() - 0.5) * 14,
          rad: 2.5 + ctx.rand() * 2.5,
        });
      }
      for (let i = W.drops.length - 1; i >= 0; i--) {
        const d = W.drops[i];
        d.u += d.speed * dt;
        if (d.u >= 1) {
          W.drops.splice(i, 1);
          if (W.ripples.length < 18) {
            W.ripples.push({ x: st.cx + st.span * 0.88, y: st.cy + 46, r: 8, life: 0.72, twin: false });
          }
        }
      }
      for (let i = W.ripples.length - 1; i >= 0; i--) {
        const rp = W.ripples[i];
        rp.r += dt * 0.078;
        rp.life -= dt / 1850;
        if (rp.life <= 0) W.ripples.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const wordBoost = W.wordIdx >= 0 ? 0.15 * W.wordFade : 0;

      // 1. Deep indigo-jade courtyard night sky warming as both lamps shine
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#08131b');
      sky.addColorStop(0.55, mixCol('#112936', '#1b4250', clamp(W.secondLit + wordBoost)));
      sky.addColorStop(1, '#0c1f26');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Twinkling twilight stars (brighter on wordIdx === 0 "看星星，我也是")
        const starBoost = W.wordIdx === 0 ? 1.35 : 1;
        for (const s of W.stars) {
          const tw = ctx.flags.reduceMotion ? 0.65 : 0.35 + 0.65 * Math.sin(clock * 0.0024 + s.ph);
          g.fillStyle = `rgba(255,244,206,${clamp(0.68 * tw * starBoost).toFixed(3)})`;
          g.beginPath();
          g.arc(s.x, s.y, s.rad * (W.wordIdx === 0 ? 1.25 : 1), 0, TAU);
          g.fill();
        }

        // Distant moonlit courtyard garden wall & misty mountain ridge
        g.fillStyle = '#10242d';
        g.beginPath();
        g.moveTo(220, st.cy + 30);
        g.quadraticCurveTo(720, st.cy - 220, 1200, st.cy - 150);
        g.quadraticCurveTo(1680, st.cy - 230, 2180, st.cy + 30);
        g.lineTo(2180, 1080);
        g.lineTo(220, 1080);
        g.closePath();
        g.fill();

        // Swaying segmented bamboo stalks & leaves framing left and right
        for (const b of W.bamboo) {
          const sw = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0017 + b.sway) * 10;
          const col = mixCol('#1a3d40', '#2b5e57', b.tone);
          g.strokeStyle = col;
          g.lineWidth = b.w;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(b.x, st.cy + 110);
          g.quadraticCurveTo(b.x + sw * 0.5, st.cy - 140, b.x + sw, 110);
          g.stroke();

          // Bamboo nodes & leaves
          g.strokeStyle = 'rgba(176,230,206,0.28)';
          g.lineWidth = 2;
          for (let n = 1; n <= 4; n++) {
            const u = n / 5;
            const nx = b.x + sw * u * u;
            const ny = lerp(st.cy + 90, 130, u);
            g.beginPath();
            g.moveTo(nx - b.w * 0.65, ny);
            g.lineTo(nx + b.w * 0.65, ny);
            g.stroke();
          }
          g.fillStyle = mixCol('#24524e', '#3c7a6b', b.tone);
          for (const lu of b.leaves) {
            const lx = b.x + sw * lu * lu;
            const ly = lerp(st.cy + 90, 130, lu);
            const dir = b.x < 1200 ? 1 : -1;
            drawBambooLeaf(g, lx, ly, dir * 0.35 + sw * 0.01, 38);
            drawBambooLeaf(g, lx, ly + 4, dir * 0.78 + sw * 0.01, 30);
          }
        }

        // Courtyard mossy bluestone terrace & carved slab paving
        const stoneGrad = g.createLinearGradient(0, st.cy + 25, 0, st.cy + 380);
        stoneGrad.addColorStop(0, '#1a353d');
        stoneGrad.addColorStop(0.45, '#13282f');
        stoneGrad.addColorStop(1, '#0b191e');
        g.fillStyle = stoneGrad;
        g.fillRect(220, st.cy + 25, 1960, 440);
        g.strokeStyle = 'rgba(132,204,196,0.18)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(320, st.cy + 26);
        g.lineTo(2080, st.cy + 26);
        g.stroke();

        // Central mossy rockery & bamboo A-frame stand supporting the pouring ladle (NO floating shapes!)
        g.fillStyle = '#213c42';
        g.beginPath();
        g.moveTo(st.cx - 115, st.cy + 36);
        g.quadraticCurveTo(st.cx - 95, st.cy - 210, st.cx - 18, st.cy - 245);
        g.quadraticCurveTo(st.cx + 72, st.cy - 225, st.cx + 92, st.cy + 36);
        g.closePath();
        g.fill();
        // Moss patches on rockery
        g.fillStyle = 'rgba(78,150,112,0.42)';
        g.beginPath();
        g.ellipse(st.cx - 32, st.cy - 195, 42, 16, -0.2, 0, TAU);
        g.ellipse(st.cx + 28, st.cy - 120, 34, 13, 0.25, 0, TAU);
        g.fill();

        // Upper feed bamboo flume bringing mountain spring water into the central vessel
        g.save();
        g.translate(st.cx - 135, st.cy - 235);
        g.rotate(0.24);
        g.fillStyle = '#589665';
        g.fillRect(0, -8, 128, 16);
        g.strokeStyle = '#9ad49b';
        g.lineWidth = 2;
        g.strokeRect(0, -8, 128, 16);
        g.restore();

        // Trickle from upper flume into the vessel
        const tricklePulse = ctx.flags.reduceMotion ? 0.8 : 0.7 + 0.3 * Math.sin(clock * 0.008);
        g.strokeStyle = `rgba(136,232,218,${(0.76 * tricklePulse).toFixed(3)})`;
        g.lineWidth = 5.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(st.cx - 14, st.cy - 204);
        g.lineTo(st.cx - 8, st.cy - 156);
        g.stroke();

        // Left trickle groove feeding the left basin continuously
        g.strokeStyle = 'rgba(116,210,198,0.42)';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(st.cx - 48, st.cy - 126);
        g.quadraticCurveTo(st.cx - st.span * 0.65, st.cy - 75, st.cx - st.span * 0.88, st.cy + 36);
        g.stroke();

        // Wooden pivot post holding the curved bamboo 匜 ladle
        g.strokeStyle = '#6d4e35';
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(st.cx - 16, st.cy + 32);
        g.lineTo(st.cx - 6, st.cy - 142);
        g.moveTo(st.cx + 18, st.cy + 32);
        g.lineTo(st.cx + 4, st.cy - 142);
        g.stroke();

        // Twin carved stone lotus basins
        const leftX = st.cx - st.span;
        const rightX = st.cx + st.span;
        const basinY = st.cy + 52;
        const basins = [
          { cx: leftX, cy: basinY, water: 1, lit: 1, koiPhase: 0.4 },
          { cx: rightX, cy: basinY, water: clamp(W.rightWater), lit: clamp(W.secondLit), koiPhase: 3.5 },
        ];

        for (const bs of basins) {
          // Ambient golden halo on stone & water when lamp is lit
          if (bs.lit > 0.02) {
            const glw = g.createRadialGradient(bs.cx, bs.cy - 18, 12, bs.cx, bs.cy - 18, 185);
            glw.addColorStop(0, `rgba(247,201,107,${(0.58 * bs.lit).toFixed(3)})`);
            glw.addColorStop(0.55, `rgba(126,226,212,${(0.16 * bs.lit).toFixed(3)})`);
            glw.addColorStop(1, 'rgba(247,201,107,0)');
            g.fillStyle = glw;
            g.beginPath();
            g.arc(bs.cx, bs.cy - 18, 185, 0, TAU);
            g.fill();
          }

          // Carved stone pedestal & lotus-petal rim
          g.fillStyle = '#243a40';
          g.beginPath();
          g.ellipse(bs.cx, bs.cy + 24, 134, 46, 0, 0, TAU);
          g.fill();
          g.fillStyle = '#3b575e';
          g.beginPath();
          g.ellipse(bs.cx, bs.cy + 10, 138, 46, 0, 0, TAU);
          g.fill();
          g.strokeStyle = mixCol('#56777e', '#f7c96b', bs.lit * 0.55);
          g.lineWidth = 3;
          g.stroke();

          // Basin interior & rising spring water
          g.fillStyle = '#152b30';
          g.beginPath();
          g.ellipse(bs.cx, bs.cy + 6, 116, 35, 0, 0, TAU);
          g.fill();

          const wScale = 0.45 + 0.55 * bs.water;
          const wGrad = g.createRadialGradient(bs.cx, bs.cy + 4, 8, bs.cx, bs.cy + 6, 114);
          wGrad.addColorStop(0, mixCol('#245960', '#7ee2d4', 0.35 + 0.65 * bs.lit));
          wGrad.addColorStop(1, mixCol('#163c42', '#2f8280', 0.3 + 0.7 * bs.water));
          g.fillStyle = wGrad;
          g.beginPath();
          g.ellipse(bs.cx, bs.cy + 8 - bs.water * 3, 114 * wScale, 33 * wScale, 0, 0, TAU);
          g.fill();

          // Swimming little red-gold koi when water is full
          const koiAng = (ctx.flags.reduceMotion ? 0 : clock * 0.0014) + bs.koiPhase;
          drawKoi(g, bs.cx, bs.cy + 8, 68, 17, koiAng, '#f2785c', clamp((bs.water - 0.55) * 2.2));

          // Floating lotus lamp
          const bob = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0028 + bs.koiPhase) * 3;
          drawLotusLamp(g, bs.cx, bs.cy - 2 - bs.water * 4, bs.lit, portrait ? 0.92 : 1.04, bob);
        }

        // Pivoting bamboo-and-jade 匜 pouring vessel (shaped like ancient bronze 匜 / 也!)
        const tilt = ease.out(W.pour) * 0.44;
        g.save();
        g.translate(st.cx, st.cy - 144);
        g.rotate(tilt);

        // Curved rear handle loop (鋬耳 -> echoes left loop of 也)
        g.strokeStyle = '#9ad49b';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(-58, -16);
        g.quadraticCurveTo(-96, -24, -88, 12);
        g.quadraticCurveTo(-80, 32, -48, 18);
        g.stroke();

        // Rounded deep vessel belly + elongated pouring spout (流口 -> echoes curved hook of 也)
        const bodyGrad = g.createLinearGradient(-56, -34, 96, 36);
        bodyGrad.addColorStop(0, '#84c788');
        bodyGrad.addColorStop(0.55, '#559965');
        bodyGrad.addColorStop(1, '#396f4a');
        g.fillStyle = bodyGrad;
        g.beginPath();
        g.moveTo(-56, -24);
        g.quadraticCurveTo(18, -32, 98, -18);
        g.quadraticCurveTo(88, 6, 56, 22);
        g.quadraticCurveTo(4, 42, -52, 22);
        g.closePath();
        g.fill();
        g.strokeStyle = '#c8f0be';
        g.lineWidth = 2.6;
        g.stroke();

        // Carved bronze-gold band around the vessel
        g.strokeStyle = 'rgba(247,201,107,0.75)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(-48, -2);
        g.quadraticCurveTo(16, 6, 70, -6);
        g.stroke();

        // Pivot pin
        g.fillStyle = '#f7c96b';
        g.beginPath();
        g.arc(0, 4, 6.5, 0, TAU);
        g.fill();
        g.restore();

        // Flowing turquoise spring stream from spout into right basin
        if (W.pour > 0.06) {
          const sx = st.cx + Math.cos(tilt) * 92 - Math.sin(tilt) * (-12);
          const sy = st.cy - 144 + Math.sin(tilt) * 92 + Math.cos(tilt) * (-12);
          const ex = rightX - 18;
          const ey = basinY + 2;
          const flowAlpha = clamp(W.pour * 1.25);

          g.strokeStyle = `rgba(126,226,212,${(0.78 * flowAlpha).toFixed(3)})`;
          g.lineWidth = 6 + W.pour * 6;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo((sx + ex) * 0.54, sy + 28, ex, ey);
          g.stroke();

          g.strokeStyle = `rgba(232,255,250,${(0.62 * flowAlpha).toFixed(3)})`;
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(sx, sy);
          g.quadraticCurveTo((sx + ex) * 0.54, sy + 24, ex, ey);
          g.stroke();

          for (const d of W.drops) {
            const u = d.u;
            const mu = 1 - u;
            const cx = (sx + ex) * 0.54;
            const cy = sy + 28;
            const dx = mu * mu * sx + 2 * mu * u * cx + u * u * ex + d.jit * u;
            const dy = mu * mu * sy + 2 * mu * u * cy + u * u * ey;
            g.fillStyle = 'rgba(210,252,245,0.85)';
            g.beginPath();
            g.arc(dx, dy, d.rad, 0, TAU);
            g.fill();
          }
        }

        // Golden flame-passing arc from left lotus lamp to right lotus lamp in sTwin!
        if (W.sparkArc > 0.01 && W.sparkArc < 0.99) {
          const u = ease.inOut(W.sparkArc);
          const fx = lerp(leftX, rightX, u);
          const fy = basinY - 18 - Math.sin(u * Math.PI) * 145;
          g.strokeStyle = `rgba(255,228,142,${(Math.sin(u * Math.PI) * 0.85).toFixed(3)})`;
          g.lineWidth = 4;
          g.setLineDash([8, 8]);
          g.beginPath();
          g.moveTo(leftX, basinY - 18);
          g.quadraticCurveTo(st.cx, basinY - 165, rightX, basinY - 18);
          g.stroke();
          g.setLineDash([]);

          const sg = g.createRadialGradient(fx, fy, 2, fx, fy, 36);
          sg.addColorStop(0, '#fff9d6');
          sg.addColorStop(0.5, 'rgba(247,201,107,0.8)');
          sg.addColorStop(1, 'rgba(247,201,107,0)');
          g.fillStyle = sg;
          g.beginPath();
          g.arc(fx, fy, 36, 0, TAU);
          g.fill();
        }

        // Twin interactive & ambient water ripples
        for (const rp of W.ripples) {
          g.strokeStyle = `rgba(247,201,107,${(clamp(rp.life) * 0.76).toFixed(3)})`;
          g.lineWidth = 2.6;
          g.beginPath();
          g.ellipse(rp.x, rp.y, rp.r, rp.r * 0.34, 0, 0, TAU);
          g.stroke();
          if (rp.twin) {
            g.strokeStyle = `rgba(126,226,212,${(clamp(rp.life) * 0.62).toFixed(3)})`;
            g.beginPath();
            g.ellipse(2400 - rp.x, rp.y, rp.r * 0.88, rp.r * 0.3, 0, 0, TAU);
            g.stroke();
          }
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(9,20,27,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan paper plate + Bronze 匜 -> Small Seal -> Standard Kaishu "也"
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
          const stg = clamp(W.ancientStage); // 0 = bronze pictograph, 1 = small seal
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = mixCol('#8a4622', '#5b2e18', stg);
          g.lineWidth = 4.2;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          // Upper curved spout & cross-arm -> 横折钩
          g.moveTo(16, lerp(44, 48, stg));
          g.quadraticCurveTo(50, lerp(28, 34, stg), 74, 40);
          g.quadraticCurveTo(80, 56, 62, 62);
          // Central vertical stem -> 竖
          g.moveTo(47, 18);
          g.lineTo(47, 68);
          // Sweeping vessel base & upturned spout tail -> 竖弯钩
          g.moveTo(28, 28);
          g.lineTo(28, 72);
          g.quadraticCurveTo(32, 86, 86, 81);
          g.lineTo(84, 65);
          g.stroke();

          // Cinnabar spout highlight dot showing direction of pouring flow
          g.fillStyle = `rgba(200,75,54,${(0.75 * (1 - stg * 0.3)).toFixed(3)})`;
          g.beginPath();
          g.arc(85, 65, 2.8, 0, TAU);
          g.fill();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#1a2124',
            ghostColor: 'rgba(138,74,28,0.2)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords: Refined upper scroll banner keeping the twin lotus ponds visible below!
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '也是', sub: '你喜欢看星星，我也是。', badge: '同样' },
          { word: '也许', sub: '说不定转角藏着小惊喜。', badge: '猜想' },
          { word: '也好', sub: '换一种新办法试试，这样也好。', badge: '宽心' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(246,244,236,0.95)';
          g.strokeStyle = '#c89b54';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          // Cinnabar seal tag
          g.fillStyle = '#c84b36';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#fff8ee';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          // Main compound word + sentence
          g.fillStyle = '#1a2124';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#6e4726';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          // Three-word progress strip beneath the scroll
          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#f7c96b' : 'rgba(246,244,236,0.45)';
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
          await ctx.caption('初见', '暮色竹庭的石槽旁，左边石盆浮着一盏暖黄莲灯，右边石盆正静静等候清泉。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sPour',
        label: '分泉',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('pour', 800, tk));
          ctx.mode('interact');
          ctx.hint('倾注清泉点双灯');

          let busy = false;
          let idleSince = ctx.clock;
          const pourStep = async delta => {
            if (busy || ctx.state.rightWater >= 0.99) return;
            busy = true;
            const fromP = ctx.state.pour;
            const fromW = ctx.state.rightWater;
            const toW = clamp(fromW + delta, 0, 1);
            ctx.sound.water(0.42, 0.055);
            ctx.sound.pluck(RT.PENTA[Math.min(8, 3 + Math.round(toW * 4))], 0.1, 1.3);
            await ctx.tween(460 * ctx.flags.motionScale, t => {
              ctx.state.pour = lerp(fromP, 1, ease.out(t));
              ctx.state.rightWater = lerp(fromW, toW, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('倾注清泉点双灯', () => ctx.bg(pourStep(0.45)));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              c.bg(pourStep(0.45));
            } else if (ev.type === 'move' && c.state.rightWater < 1) {
              const st = c.layout.stage;
              const ratio = clamp((ev.world.x - (st.cx - 120)) / 280, 0.2, 1);
              c.state.pour = Math.max(c.state.pour, ratio);
              c.state.rightWater = clamp(c.state.rightWater + 0.032, 0, 1);
            }
          };

          await ctx.caption('分泉', '轻轻一点，倾下竹杓里的清泉，让右边的莲花水灯也一起亮起来。', tk, 120);
          while (ctx.state.rightWater < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3600)) {
              await pourStep(0.48);
            }
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sTwin',
        label: '同亮',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('twin', 780, tk));
          ctx.mode('interact');
          ctx.hint('传一缕灯火点亮右池莲灯');
          let litDone = false;
          const ignite = async () => {
            if (litDone) return;
            litDone = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.4);
            await ctx.tween(780 * ctx.flags.motionScale, t => {
              ctx.state.sparkArc = t;
              ctx.state.secondLit = smooth(clamp((t - 0.35) / 0.65));
            }, tk);
            ctx.state.sparkArc = 1;
            ctx.state.secondLit = 1;
            const st = ctx.layout.stage;
            ctx.state.ripples.push({ x: st.cx + st.span, y: st.cy + 52, r: 14, life: 1, twin: true });
            ctx.sound.bell(ctx.sound.NOTE.G5, 0.1);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.07);
          };

          ctx.action('点亮右池莲灯', () => ctx.bg(ignite()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(ignite());
          };

          await ctx.caption('同亮', '清泉潺潺注满石盆，右边的莲灯也绽放金光，一左一右同样明亮！', tk, 120);
          const t0 = ctx.clock;
          while (!litDone) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await ignite();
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
          // Fade in Xuan paper plate & Bronze 匜 pictograph
          await ctx.tween(680 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t * 0.82;
            ctx.state.veil = t * 0.45;
            ctx.state.plateAlpha = ease.out(t);
            ctx.state.sealAlpha = ease.out(t);
            ctx.state.ancientStage = 0;
          }, tk);
          ctx.sound.pluck(ctx.sound.NOTE.D5, 0.09, 1.3);
          await ctx.caption('成字', '古字画着长嘴注水器皿的弧线，后来用它表示“你亮我也亮”的“也”。', tk);

          // Evolve Bronze 匜 -> Small Seal
          await ctx.tween(620 * ctx.flags.motionScale, t => {
            ctx.state.ancientStage = ease.inOut(t);
          }, tk);

          // Evolve Small Seal -> Standard Kaishu strokes on Xuan board
          await ctx.tween(920 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.65);
          }, tk);
          await ctx.captionDone(tk);
          // Fade only preview ink while keeping plateAlpha = 1 so sWrite transitions without a dark flash!
          await ctx.tween(260 * ctx.flags.motionScale, t => {
            ctx.state.kaiAlpha = 1 - t;
          }, tk);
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
            '也是：你喜欢看星星，我也是。',
            '也许：说不定转角藏着小惊喜。',
            '也好：换一种新办法试试，这样也好。',
          ];
          const st = ctx.layout.stage;
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.ripples.push({ x: st.cx - st.span, y: st.cy + 52, r: 12, life: 0.9, twin: true });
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
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点竹庭水面，荡开成双的金波水纹');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.ripples.push({ x: ev.world.x, y: ev.world.y, r: 12, life: 1, twin: true });
            c.sound.water(0.32, 0.035);
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '分享一瓢清泉、一份欢喜，身边的伙伴也会跟着亮起笑脸。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
