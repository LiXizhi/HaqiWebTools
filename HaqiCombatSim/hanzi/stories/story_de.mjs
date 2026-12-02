// Top #1 Hanzi v2 Story: 的 (de / dì) — 白日靶心，我的星星
// Bespoke autumn archery courtyard world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top001_de.md.

export const meta = {
  id: 'de',
  glyph: '的',
  pinyin: 'de',
  title: '白日靶心，我的星星',
  subtitle: '瞄准亮晶晶的白靶心，认出属于你的那一份心意。',
  tag: '汉字互动故事 · 常用第 1 字',
  meta: '八笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '古字本作旳，原指明亮与靶心；挂玉牌为现代教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_de.html',
  theme: {
    bg: '#181112',
    paper: '#fff6e5',
    accent: '#f4a64a',
    accentHi: '#ffe4b0',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sAim', label: '瞄准' },
    { id: 'sHit', label: '命中' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['撇', '竖', '横折', '横', '横', '撇', '横折钩', '点'],
    introCaption: '的一共八笔：先写左边的白，再写右边的勺。',
    doneCaption: '写好了！的，目的的，也是我的的。',
  },
  texts: [
    '白日靶心，我的星星',
    '瞄准亮晶晶的白靶心，认出属于你的那一份心意。',
    '汉字互动故事 · 常用第 1 字',
    '八笔规范描红 · 缣帛底板 · 建议开启声音',
    '古字本作旳，原指明亮与靶心；挂玉牌为现代教学联想，书写依规范楷书。',
    '初见', '瞄准', '命中', '成字', '写字', '词意', '余韵',
    '拉弓放箭',
    '点画布放飞星羽箭',
    '夕阳下的射圃里，靶心亮得像一颗白玉珠。',
    '瞄准那一点雪白，稳稳放出羽箭。',
    '箭尖正中靶心，心里要找的东西一下明了。',
    '左边一点明白，右边一笔勾勒，合成一个“的”字。',
    '的一共八笔：先写左边的白，再写右边的勺。',
    '写好了！的，目的的，也是我的的。',
    '目的：心里亮着的目标，像远远看得见的靶心。',
    '有的放矢：先瞄准靶心再发箭，做事有方向。',
    '我的书：挂上“的”字小牌，就知道这是属于我的宝贝。',
    '找准心里的靶心，每一份喜欢都写着你的名字。',
    '轻点夜空，放飞带着星标的羽箭',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeLeaves(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 24 }, () => ({
      x: 420 + r() * 1560,
      y: 80 + r() * 820,
      vx: -0.045 - r() * 0.05,
      vy: 0.018 + r() * 0.03,
      rot: r() * TAU,
      vrot: (r() - 0.5) * 0.0028,
      size: 7 + r() * 9,
      hue: r(),
    }));
  }

  function makeStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 42 }, () => ({
      x: 420 + r() * 1560,
      y: 60 + r() * 440,
      rad: 1.1 + r() * 2.1,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261201,
    layout: {
      wide: {
        bow: { x: 820, y: 525 },
        target: { x: 1525, y: 470, r: 122 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 445 },
      },
      tall: {
        bow: { x: 1200, y: 815 },
        target: { x: 1200, y: 365, r: 108 },
        gl: { cx: 1200, cy: 520, s: 4.1 },
        wordPos: { x: 1200, y: 485 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        aim: { x: 1185, y: 490, z: 1.04 },
        hit: { x: 1360, y: 475, z: 1.14 },
        glyph: { x: 1200, y: 465, z: 1.06 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 545, z: 1.0 },
        aim: { x: 1200, y: 570, z: 1.02 },
        hit: { x: 1200, y: 430, z: 1.12 },
        glyph: { x: 1200, y: 520, z: 1.04 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        dusk: 0.25,
        night: 0,
        drawPull: 0,
        arrowT: -1,
        hitGlow: 0,
        ripple: 0,
        veil: 0,
        morphStage: 0,
        sealAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        kaiAlpha: 0,
        wordIdx: -1,
        wordFade: 0,
        leaves: makeLeaves(101),
        stars: makeStars(102),
        sparks: [],
        starArrows: [],
        shake: 0,
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        dusk: 0.25,
        night: 0,
        drawPull: 0,
        arrowT: -1,
        hitGlow: 0,
        ripple: 0,
        veil: 0,
        morphStage: 0,
        sealAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        kaiAlpha: 0,
        wordIdx: -1,
        wordFade: 0,
        leaves: makeLeaves(101),
        stars: makeStars(102),
        sparks: [],
        starArrows: [],
        shake: 0,
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      if (W.shake > 0) W.shake = Math.max(0, W.shake - dt * 0.025);
      const speed = ctx.flags.reduceMotion ? 0.35 : 1;
      for (const lf of W.leaves) {
        lf.x += lf.vx * dt * speed;
        lf.y += lf.vy * dt * speed;
        lf.rot += lf.vrot * dt * speed;
        if (lf.x < 360) lf.x = 2040;
        if (lf.y > 960) { lf.y = 60; lf.x = 600 + ctx.rand() * 1400; }
      }
      for (let i = W.sparks.length - 1; i >= 0; i--) {
        const p = W.sparks[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 0.00025 * dt;
        p.life -= dt / p.maxLife;
        if (p.life <= 0) W.sparks.splice(i, 1);
      }
      for (let i = W.starArrows.length - 1; i >= 0; i--) {
        const a = W.starArrows[i];
        a.t += dt * 0.0014;
        if (a.t > 1.35) W.starArrows.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const bow = layout.bow;
      const tgt = layout.target;

      // 1. Autumn dusk -> starry night sky gradient
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      const topCol = mixCol(mixCol('#2b1718', '#1f1318', W.dusk), '#0b0f1b', W.night);
      const midCol = mixCol(mixCol('#6d3324', '#4d231d', W.dusk), '#192237', W.night);
      const lowCol = mixCol(mixCol('#d88240', '#964c2b', W.dusk), '#242b3c', W.night);
      sky.addColorStop(0, topCol);
      sky.addColorStop(0.58, midCol);
      sky.addColorStop(1, lowCol);
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      // 2. World-space courtyard layers
      g.save();
      camera.setCam(g, 0.72);
      // Stars in night finale
      if (W.night > 0.02) {
        for (const st of W.stars) {
          const tw = ctx.flags.reduceMotion ? 0.75 : 0.45 + 0.55 * Math.sin(clock * 0.0024 + st.ph);
          g.fillStyle = `rgba(255,242,208,${(W.night * tw * 0.85).toFixed(3)})`;
          g.beginPath();
          g.arc(st.x, st.y, st.rad, 0, TAU);
          g.fill();
        }
      }
      // Setting warm autumn sun glow
      if (W.night < 0.95) {
        const sunX = portrait ? 1200 : 1490;
        const sunY = portrait ? 320 : 410;
        const sg = g.createRadialGradient(sunX, sunY, 18, sunX, sunY, 340);
        sg.addColorStop(0, `rgba(255,232,175,${(0.55 * (1 - W.night)).toFixed(3)})`);
        sg.addColorStop(0.45, `rgba(244,142,66,${(0.24 * (1 - W.night)).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(244,142,66,0)');
        g.fillStyle = sg;
        g.beginPath();
        g.arc(sunX, sunY, 340, 0, TAU);
        g.fill();
      }
      // Distant courtyard ridge & eaves silhouettes
      g.fillStyle = mixCol('#2c1716', '#121826', W.night);
      g.beginPath();
      g.moveTo(200, 1080);
      g.lineTo(200, 680);
      g.quadraticCurveTo(700, 560, 1200, 635);
      g.quadraticCurveTo(1680, 540, 2200, 660);
      g.lineTo(2200, 1080);
      g.closePath();
      g.fill();

      // Maple tree silhouettes framing corners
      g.fillStyle = mixCol('#3e1d19', '#171d2c', W.night);
      g.beginPath();
      g.arc(540, 250, 190, 0, TAU);
      g.arc(1890, 230, 175, 0, TAU);
      g.fill();
      g.restore();

      // 3. Main archery ground & target (parallax 1.0)
      g.save();
      camera.setCam(g, 1);

      // Courtyard wooden ground plane
      const gndY = portrait ? 880 : 665;
      const ground = g.createLinearGradient(0, gndY, 0, 1180);
      ground.addColorStop(0, mixCol('#3d2219', '#151c29', W.night));
      ground.addColorStop(1, '#120c0c');
      g.fillStyle = ground;
      g.fillRect(200, gndY, 2000, 540);

      // Wooden courtyard fence rail
      g.strokeStyle = mixCol('rgba(168,108,64,0.34)', 'rgba(130,150,185,0.22)', W.night);
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(300, gndY + 12);
      g.lineTo(2100, gndY + 12);
      g.stroke();

      // Archery Target Stand (fades gracefully during glyph morph)
      const sceneVis = clamp(1 - W.morphStage * 1.15);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;
        const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0018) * (W.hitGlow > 0.1 ? 1.5 : 5);
        const tx = tgt.x + sway;
        const ty = tgt.y;
        const tr = tgt.r;

        // Tripod legs
        g.strokeStyle = '#5c3621';
        g.lineWidth = 11;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(tx - 18, ty + tr * 0.65); g.lineTo(tx - 78, ty + tr * 1.65);
        g.moveTo(tx + 18, ty + tr * 0.65); g.lineTo(tx + 78, ty + tr * 1.65);
        g.moveTo(tx, ty + tr * 0.5); g.lineTo(tx, ty + tr * 1.58);
        g.stroke();

        // Target halo
        const pulse = ctx.flags.reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.004);
        const haloR = tr * (1.45 + W.hitGlow * 0.75 + pulse * 0.08);
        const hg = g.createRadialGradient(tx, ty, tr * 0.15, tx, ty, haloR);
        hg.addColorStop(0, `rgba(255,248,226,${(0.32 + W.hitGlow * 0.55).toFixed(3)})`);
        hg.addColorStop(0.55, `rgba(244,166,74,${(0.14 + W.hitGlow * 0.3).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(244,166,74,0)');
        g.fillStyle = hg;
        g.beginPath();
        g.arc(tx, ty, haloR, 0, TAU);
        g.fill();

        // Concentric silk rings (outer wood -> crimson -> gold -> pearl-white bullseye)
        const rings = [
          [tr, '#7a4528'],
          [tr * 0.88, '#e8d7b7'],
          [tr * 0.68, '#b83c2c'],
          [tr * 0.48, '#e8a24a'],
          [tr * 0.28, '#fffaf0'],
        ];
        for (const [rad, col] of rings) {
          g.fillStyle = col;
          g.beginPath();
          g.arc(tx, ty, rad, 0, TAU);
          g.fill();
        }
        // Bright pearl center dot ("白")
        g.fillStyle = '#ffffff';
        g.shadowColor = 'rgba(255,245,210,0.95)';
        g.shadowBlur = 16 + W.hitGlow * 28;
        g.beginPath();
        g.arc(tx, ty, tr * (0.14 + W.hitGlow * 0.05), 0, TAU);
        g.fill();
        g.shadowBlur = 0;

        // Golden shockwave ripple on hit
        if (W.ripple > 0.01 && W.ripple < 1) {
          g.strokeStyle = `rgba(255,236,184,${((1 - W.ripple) * 0.85).toFixed(3)})`;
          g.lineWidth = 4 * (1 - W.ripple) + 1;
          g.beginPath();
          g.arc(tx, ty, tr * 0.25 + W.ripple * tr * 2.1, 0, TAU);
          g.stroke();
        }

        // Bow silhouette & string
        const bx = bow.x;
        const by = bow.y;
        const aimAng = Math.atan2(ty - by, tx - bx);
        g.save();
        g.translate(bx, by);
        g.rotate(aimAng);
        const pull = W.drawPull * 46;
        // Bow wood curve
        g.strokeStyle = '#c88b50';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(10, -86);
        g.quadraticCurveTo(54 - pull * 0.25, 0, 10, 86);
        g.stroke();
        // Bow string
        g.strokeStyle = 'rgba(255,244,218,0.82)';
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(10, -86);
        g.lineTo(-10 - pull, 0);
        g.lineTo(10, 86);
        g.stroke();
        // Nocked arrow before release
        if (W.arrowT < 0) {
          g.strokeStyle = '#f6dfb0';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(-10 - pull, 0);
          g.lineTo(86 - pull, 0);
          g.stroke();
          g.fillStyle = '#fff8e8';
          g.beginPath();
          g.moveTo(98 - pull, 0); g.lineTo(82 - pull, -7); g.lineTo(82 - pull, 7); g.closePath();
          g.fill();
          // Crimson feather fletching
          g.fillStyle = '#d64933';
          g.beginPath();
          g.moveTo(-10 - pull, 0); g.lineTo(-26 - pull, -11); g.lineTo(-4 - pull, -6); g.closePath();
          g.moveTo(-10 - pull, 0); g.lineTo(-26 - pull, 11); g.lineTo(-4 - pull, 6); g.closePath();
          g.fill();
        }
        g.restore();

        // Flying / lodged arrow
        if (W.arrowT >= 0) {
          const t = clamp(W.arrowT);
          const ax = lerp(bx + 35, tx - 10, t);
          const ay = lerp(by, ty, t) - Math.sin(t * Math.PI) * (portrait ? 20 : 54);
          const nextT = Math.min(1, t + 0.03);
          const nx = lerp(bx + 35, tx - 10, nextT);
          const ny = lerp(by, ty, nextT) - Math.sin(nextT * Math.PI) * (portrait ? 20 : 54);
          const ang = t >= 0.98 ? aimAng : Math.atan2(ny - ay, nx - ax);
          g.save();
          g.translate(ax, ay);
          g.rotate(ang);
          // Trail glow
          if (t < 0.98) {
            const tg = g.createLinearGradient(-150, 0, 0, 0);
            tg.addColorStop(0, 'rgba(255,224,150,0)');
            tg.addColorStop(1, 'rgba(255,235,180,0.75)');
            g.strokeStyle = tg;
            g.lineWidth = 5;
            g.beginPath(); g.moveTo(-150, 0); g.lineTo(0, 0); g.stroke();
          }
          g.strokeStyle = '#f8e4bc';
          g.lineWidth = 4.5;
          g.beginPath(); g.moveTo(-88, 0); g.lineTo(12, 0); g.stroke();
          g.fillStyle = '#fffaf0';
          g.beginPath(); g.moveTo(22, 0); g.lineTo(6, -7); g.lineTo(6, 7); g.closePath(); g.fill();
          g.fillStyle = '#d64933';
          g.beginPath();
          g.moveTo(-88, 0); g.lineTo(-104, -12); g.lineTo(-78, -6); g.closePath();
          g.moveTo(-88, 0); g.lineTo(-104, 12); g.lineTo(-78, 6); g.closePath();
          g.fill();
          g.restore();
        }
        g.restore();
      }

      // 4. Maple leaves drifting
      for (const lf of W.leaves) {
        g.save();
        g.translate(lf.x, lf.y);
        g.rotate(lf.rot);
        g.fillStyle = lf.hue > 0.45 ? 'rgba(214,73,51,0.72)' : 'rgba(244,166,74,0.68)';
        g.beginPath();
        g.ellipse(0, 0, lf.size, lf.size * 0.48, 0, 0, TAU);
        g.fill();
        g.restore();
      }

      // 5. Golden sparks
      for (const p of W.sparks) {
        g.fillStyle = `rgba(255,235,176,${clamp(p.life).toFixed(3)})`;
        g.beginPath();
        g.arc(p.x, p.y, p.r * clamp(p.life), 0, TAU);
        g.fill();
      }

      // 6. Interactive star arrows in finale
      for (const a of W.starArrows) {
        const u = clamp(a.t);
        const fade = a.t > 1 ? clamp(1 - (a.t - 1) / 0.35) : 1;
        const x = lerp(a.x0, a.x1, ease.out(u));
        const y = lerp(a.y0, a.y1, ease.out(u)) - Math.sin(u * Math.PI) * 55;
        g.save();
        g.globalAlpha = fade;
        g.strokeStyle = 'rgba(255,226,158,0.85)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(lerp(a.x0, x, 0.72), lerp(a.y0, y, 0.72));
        g.lineTo(x, y);
        g.stroke();
        g.fillStyle = '#fff6df';
        g.beginPath();
        g.arc(x, y, 6, 0, TAU);
        g.fill();
        g.restore();
      }

      // 7. sGlyph: Ancient seal schematic ("白" + "勺") -> Kaishu morph
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        // Luminous jade-silk medallion behind morph
        const mg = g.createRadialGradient(50, 50, 6, 50, 50, 68);
        mg.addColorStop(0, `rgba(255,234,182,${(0.22 * Math.max(W.sealAlpha, W.kaiAlpha)).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(255,234,182,0)');
        g.fillStyle = mg;
        g.beginPath(); g.arc(50, 50, 68, 0, TAU); g.fill();

        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#ffe4ad';
          g.lineWidth = 3.2;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Seal schematic: left "白" (radiant sun-pearl oval with dot/bar), right "勺" (curved ladle/arc with dot)
          g.beginPath();
          g.moveTo(29, 14); g.lineTo(24, 29);
          g.roundRect?.(16, 30, 24, 46, 8);
          if (!g.roundRect) g.rect(16, 30, 24, 46);
          g.moveTo(19, 53); g.lineTo(37, 53);
          g.stroke();
          g.beginPath();
          g.moveTo(64, 15); g.quadraticCurveTo(56, 34, 48, 45);
          g.moveTo(57, 36); g.quadraticCurveTo(84, 34, 80, 66);
          g.quadraticCurveTo(78, 84, 65, 84);
          g.stroke();
          g.fillStyle = '#fff5d8';
          g.beginPath(); g.arc(62, 57, 4, 0, TAU); g.fill();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fff4da',
            ghostColor: 'rgba(244,166,74,0.22)',
          });
          g.restore();
        }
        g.restore();
      }

      // 8. sWords: Illustrated word plaque
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '目的', sub: '心里亮着的目标', badge: '靶心' },
          { word: '有的放矢', sub: '瞄准靶心再发箭', badge: '方向' },
          { word: '我的书', sub: '属于我的小宝贝', badge: '归属' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          // Silk banner card
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(34,22,19,0.88)';
          g.strokeStyle = 'rgba(244,166,74,0.65)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#c2402c';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff5e4';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff5de';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f4c785';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(14,10,12,${(0.54 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.3, 0.025, 520);
          await ctx.caption('初见', '夕阳下的射圃里，靶心亮得像一颗白玉珠。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sAim',
        label: '瞄准',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('aim', 850, tk));
          ctx.mode('interact');
          ctx.hint('拉弓放箭');
          let shot = false;
          const fire = () => { shot = true; };
          ctx.action('拉弓放箭', fire);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.state.drawPull = 0.85;
              c.sound.pluck(c.sound.NOTE.D4, 0.08, 0.7);
            } else if (ev.type === 'up') {
              fire();
            }
          };
          const t0 = ctx.clock;
          while (!shot) {
            ctx.state.drawPull = lerp(ctx.state.drawPull, 0.5 + 0.28 * Math.sin(ctx.clock * 0.004), 0.08);
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6500) shot = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.pluck(ctx.sound.NOTE.G4, 0.14, 1.1);
          await ctx.caption('瞄准', '瞄准那一点雪白，稳稳放出羽箭。', tk, 120);
          await ctx.tween(540 * ctx.flags.motionScale, t => {
            ctx.state.drawPull = 1 - t;
            ctx.state.arrowT = t;
          }, tk, ease.out);
        },
      },
      {
        id: 'sHit',
        label: '命中',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('hit', 750, tk));
          ctx.state.shake = 10;
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.12);
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.5);
          const tgt = ctx.layout.target;
          for (let i = 0; i < 24; i++) {
            const ang = (i / 24) * TAU;
            const sp = 0.16 + ctx.rand() * 0.24;
            ctx.state.sparks.push({
              x: tgt.x, y: tgt.y,
              vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 0.08,
              r: 3 + ctx.rand() * 4, life: 1, maxLife: 650 + ctx.rand() * 450,
            });
          }
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.hitGlow = ease.out(t);
            ctx.state.ripple = t;
            ctx.state.dusk = lerp(0.25, 0.85, t);
          }, tk);
          await ctx.caption('命中', '箭尖正中靶心，心里要找的东西一下明了。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 850, tk));
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.morphStage = t;
            ctx.state.veil = t * 0.72;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '左边一点明白，右边一笔勾勒，合成一个“的”字。', tk);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) {
              ctx.state.kaiProg[i] = clamp(t * n - i * 0.75);
            }
          }, tk);
          await ctx.captionDone(tk);
          await ctx.tween(320 * ctx.flags.motionScale, t => {
            ctx.state.kaiAlpha = 1 - t;
          }, tk);
        },
      },
      {
        id: 'sWrite',
        label: '写字',
      },
      {
        id: 'sWords',
        label: '词意',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('words', 700, tk));
          await ctx.tween(480 * ctx.flags.motionScale, t => {
            ctx.writeStage.boardAlpha = 1 - t;
            ctx.writeStage.glyphAlpha = 1 - t;
            ctx.writeStage.stampProgress = 1 - t;
            ctx.state.veil = lerp(0.72, 0.35, t);
          }, tk);
          const rows = [
            '目的：心里亮着的目标，像远远看得见的靶心。',
            '有的放矢：先瞄准靶心再发箭，做事有方向。',
            '我的书：挂上“的”字小牌，就知道这是属于我的宝贝。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 2) % RT.PENTA.length], 0.09, 1.2);
            await ctx.tween(360 * ctx.flags.motionScale, t => { ctx.state.wordFade = t; }, tk);
            await ctx.caption('词意', rows[i], tk, 220);
            await ctx.captionDone(tk);
            await ctx.tween(260 * ctx.flags.motionScale, t => { ctx.state.wordFade = 1 - t; }, tk);
          }
          ctx.state.wordIdx = -1;
        },
      },
      {
        id: 'sFinale',
        label: '余韵',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('finale', 900, tk));
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.35, 0, t);
            ctx.state.morphStage = 1 - t;
            ctx.state.night = t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点夜空，放飞带着星标的羽箭');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            const bow = c.layout.bow;
            c.state.starArrows.push({ x0: bow.x, y0: bow.y, x1: ev.world.x, y1: ev.world.y, t: 0 });
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.09, 1.1);
          };
          await ctx.caption('余韵', '找准心里的靶心，每一份喜欢都写着你的名字。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
