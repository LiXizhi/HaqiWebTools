// Top #34 Hanzi v2 Story: 生 (shēng) — 破土抽芽，生机勃勃
// Bespoke sunlit spring hillside with underground seed & root cross-section, flying soil crumbs,
// two tiers of unfurling emerald leaves echoing "生", and fluttering spring butterflies. Design card: hanzi/docs/top034_sheng.md.

export const meta = {
  id: 'sheng',
  glyph: '生',
  pinyin: 'shēng',
  title: '破土抽芽，生机勃勃',
  subtitle: '春雨润暖大地，小绿芽顶开泥土节节长高，迎着阳光生机勃勃！',
  tag: '汉字互动故事 · 常用第 34 字',
  meta: '五笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '象形兼指事字，甲骨文象草木破土向上生长之形；春雨唤新苗舒叶为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_sheng.html',
  theme: {
    bg: '#18241e',
    paper: '#faf5e4',
    accent: '#7bd96c',
    accentHi: '#dcface',
    cinnabar: '#c84a34',
    ink: '#1e1d18',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sSprout', label: '破土' },
    { id: 'sThrive', label: '生机' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '横', '横', '竖', '横'],
    introCaption: '生一共五笔：先写短撇和上面两横，第四笔写中间一竖，最后写长横稳稳托底。',
    doneCaption: '写好了！生，生长的生，生命的生。',
  },
  texts: [
    '破土抽芽，生机勃勃',
    '春雨润暖大地，小绿芽顶开泥土节节长高，迎着阳光生机勃勃！',
    '汉字互动故事 · 常用第 34 字',
    '五笔规范描红 · 宣纸米字格 · 建议开启声音',
    '象形兼指事字，甲骨文象草木破土向上生长之形；春雨唤新苗舒叶为教学意境，书写依规范楷书。',
    '初见', '破土', '生机', '成字', '写字', '词意', '余韵',
    '唤醒新芽破土长高',
    '轻点新苗舒展双层嫩叶',
    '舒展翠绿嫩叶',
    '春雨刚停的暖褐田垄里，一颗饱满的小种子正睡在松软泥土下蓄力。',
    '轻轻一点，洒下暖暖春光唤醒小芽，看它顶开泥土向上生长。',
    '翠绿新茎节节拔高，两层嫩叶迎着晨曦舒展开来，满坡都是勃勃生机！',
    '甲骨文下面是大地厚土，上面是破土舒叶的新苗，正是一天天长高的“生”。',
    '生一共五笔：先写短撇和上面两横，第四笔写中间一竖，最后写长横稳稳托底。',
    '写好了！生，生长的生，生命的生。',
    '生长：吸收阳光雨露一天天长高。',
    '生命：世间万物鲜活跳动的力量。',
    '生日：来到这个世界值得庆祝的那一天。',
    '带着阳光般的好奇心天天向上，每一天都会长出崭新的本领。',
    '轻点春原泥土，绽开更多嫩绿小苗',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeSoilPebbles(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 34 }, () => ({
      dx: (r() - 0.5) * 920,
      dy: 28 + r() * 210,
      rx: 5 + r() * 9,
      ry: 3 + r() * 5,
      tone: r(),
    }));
  }

  function makeDew(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 28 }, () => ({
      x: 360 + r() * 1680,
      y: 90 + r() * 430,
      rad: 1.8 + r() * 2.5,
      ph: r() * TAU,
    }));
  }

  function drawPointedLeaf(g, x, y, ang, len, wid, colTop, colBot) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    const lg = g.createLinearGradient(0, -wid, len, wid);
    lg.addColorStop(0, colTop);
    lg.addColorStop(1, colBot);
    g.fillStyle = lg;
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.48, -wid, len, 0);
    g.quadraticCurveTo(len * 0.48, wid * 0.92, 0, 0);
    g.fill();
    // Central leaf vein
    g.strokeStyle = 'rgba(235,255,220,0.55)';
    g.lineWidth = 1.8;
    g.beginPath();
    g.moveTo(2, 0);
    g.lineTo(len * 0.86, 0);
    g.stroke();
    g.restore();
  }

  function drawButterfly(g, x, y, flap, scale, col) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    const wf = 0.38 + 0.62 * Math.abs(Math.sin(flap));
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(-10 * wf, -5, 11 * wf, 8, -0.35, 0, TAU);
    g.ellipse(10 * wf, -5, 11 * wf, 8, 0.35, 0, TAU);
    g.ellipse(-7 * wf, 5, 7 * wf, 6, 0.3, 0, TAU);
    g.ellipse(7 * wf, 5, 7 * wf, 6, -0.3, 0, TAU);
    g.fill();
    g.fillStyle = '#382a20';
    g.fillRect(-1.5, -8, 3, 15);
    g.restore();
  }

  return {
    ...meta,
    seed: 20261234,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 650 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 220 },
      },
      tall: {
        stage: { cx: 1200, cy: 695 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 260 },
      },
      viewsWide: {
        intro: { x: 1200, y: 515, z: 1.0 },
        sprout: { x: 1200, y: 530, z: 1.08 },
        thrive: { x: 1200, y: 495, z: 1.03 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 500, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 560, z: 1.0 },
        sprout: { x: 1200, y: 575, z: 1.06 },
        thrive: { x: 1200, y: 540, z: 1.01 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        grow: 0, // 0..1 stem breaking out of soil
        leavesOpen: 0, // 0..1 unfurling twin tiers of leaves + butterflies
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pebbles: makeSoilPebbles(3401),
        dew: makeDew(3405),
        crumbs: [],
        sprouts: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        grow: 0,
        leavesOpen: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pebbles: makeSoilPebbles(3401),
        dew: makeDew(3405),
        crumbs: [],
        sprouts: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.crumbs.length - 1; i >= 0; i--) {
        const c = W.crumbs[i];
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.vy += 0.00028 * dt;
        c.life -= dt / 900;
        if (c.life <= 0) W.crumbs.splice(i, 1);
      }
      for (let i = W.sprouts.length - 1; i >= 0; i--) {
        const sp = W.sprouts[i];
        sp.g = Math.min(1, sp.g + dt * 0.0026);
        sp.life -= dt / 3600;
        if (sp.life <= 0) W.sprouts.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const gr = ease.out(W.grow);
      const lf = ease.out(W.leavesOpen);
      const vitality = clamp(gr * 0.5 + lf * 0.5);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#16231d', '#244f3d', vitality));
      sky.addColorStop(0.58, mixCol('#2c3d30', '#5e9f6c', vitality));
      sky.addColorStop(1, '#261a10');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Warm morning sun & slanted sunbeams descending onto the sprout
        const sunY = st.cy - 430;
        const sunGlow = g.createRadialGradient(st.cx, sunY, 18, st.cx, sunY, 460);
        sunGlow.addColorStop(0, `rgba(255,247,204,${(0.36 + vitality * 0.52).toFixed(3)})`);
        sunGlow.addColorStop(0.55, `rgba(247,211,106,${(0.14 + vitality * 0.2).toFixed(3)})`);
        sunGlow.addColorStop(1, 'rgba(247,211,106,0)');
        g.fillStyle = sunGlow;
        g.beginPath();
        g.arc(st.cx, sunY, 460, 0, TAU);
        g.fill();

        // Distant rolling green spring hills
        g.fillStyle = mixCol('#22362a', '#356648', vitality);
        g.beginPath();
        g.moveTo(220, st.cy + 15);
        g.quadraticCurveTo(680, st.cy - 190, 1180, st.cy - 95);
        g.quadraticCurveTo(1680, st.cy - 210, 2180, st.cy + 15);
        g.closePath();
        g.fill();

        g.fillStyle = mixCol('#294231', '#468255', vitality);
        g.beginPath();
        g.moveTo(220, st.cy + 20);
        g.quadraticCurveTo(860, st.cy - 115, 1460, st.cy - 65);
        g.quadraticCurveTo(1850, st.cy - 125, 2180, st.cy + 20);
        g.closePath();
        g.fill();

        // Rich terracotta-brown earth mound ("土" base horizontal stroke of 生!)
        const earthGrad = g.createLinearGradient(0, st.cy - 30, 0, st.cy + 360);
        earthGrad.addColorStop(0, '#4f3520');
        earthGrad.addColorStop(0.35, '#382415');
        earthGrad.addColorStop(1, '#22150c');
        g.fillStyle = earthGrad;
        g.beginPath();
        g.moveTo(220, st.cy + 18);
        g.quadraticCurveTo(1200, st.cy - 48, 2180, st.cy + 18);
        g.lineTo(2180, 1080);
        g.lineTo(220, 1080);
        g.closePath();
        g.fill();

        // Soil texture pebbles
        for (const p of W.pebbles) {
          g.fillStyle = p.tone > 0.5 ? 'rgba(115,82,52,0.34)' : 'rgba(32,19,10,0.42)';
          g.beginPath();
          g.ellipse(st.cx + p.dx, st.cy + p.dy, p.rx, p.ry, 0, 0, TAU);
          g.fill();
        }

        // Golden horizon soil bar (echoing bottom stroke of 生)
        g.strokeStyle = mixCol('rgba(245,203,98,0.52)', '#f7d36a', vitality);
        g.lineWidth = 4.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(st.cx - 250, st.cy - 14);
        g.lineTo(st.cx + 250, st.cy - 14);
        g.stroke();

        // Underground cutaway seed pocket & spreading white roots!
        const seedY = st.cy + 44;
        const pocketGlow = g.createRadialGradient(st.cx, seedY, 6, st.cx, seedY, 72);
        pocketGlow.addColorStop(0, 'rgba(247,205,112,0.28)');
        pocketGlow.addColorStop(1, 'rgba(42,26,14,0)');
        g.fillStyle = pocketGlow;
        g.beginPath();
        g.arc(st.cx, seedY, 72, 0, TAU);
        g.fill();

        // Spreading delicate roots growing downward with `gr`
        const rootLen = 0.25 + 0.75 * gr;
        g.strokeStyle = 'rgba(236,222,188,0.68)';
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(st.cx, seedY + 6);
        g.quadraticCurveTo(st.cx - 18 * rootLen, seedY + 34 * rootLen, st.cx - 46 * rootLen, seedY + 56 * rootLen);
        g.moveTo(st.cx, seedY + 8);
        g.quadraticCurveTo(st.cx + 4, seedY + 42 * rootLen, st.cx + 8, seedY + 68 * rootLen);
        g.moveTo(st.cx, seedY + 6);
        g.quadraticCurveTo(st.cx + 22 * rootLen, seedY + 32 * rootLen, st.cx + 48 * rootLen, seedY + 54 * rootLen);
        g.stroke();

        // Plump golden seed shell underground
        const pulse = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.004) * (1 - gr) * 2;
        g.fillStyle = '#d99a48';
        g.beginPath();
        g.ellipse(st.cx - gr * 5, seedY, 16 + pulse, 12 + pulse, -0.25 - gr * 0.25, 0, TAU);
        g.ellipse(st.cx + gr * 5, seedY, 16 + pulse, 12 + pulse, 0.25 + gr * 0.25, 0, TAU);
        g.fill();

        // Central emerald stem rising from the seed up through the soil!
        const stemTopY = lerp(seedY - 14, st.cy - 285, gr);
        const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0026) * (4 + lf * 6) * gr;
        g.strokeStyle = '#6fd662';
        g.lineWidth = lerp(7, 13, gr);
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(st.cx, seedY - 4);
        g.quadraticCurveTo(st.cx + sway * 0.45, (seedY + stemTopY) * 0.5, st.cx + sway, stemTopY);
        g.stroke();

        // Tender curled bud tip at top of stem (echoing first pie stroke of 生!)
        if (gr > 0.08) {
          drawPointedLeaf(
            g,
            st.cx + sway,
            stemTopY + 4,
            -2.35,
            lerp(18, 48, clamp(gr * 0.6 + lf * 0.4)),
            lerp(7, 14, lf),
            '#d8fca8',
            '#7bd96c'
          );
        }

        // Two tiers of symmetrical emerald leaves unfurling in sThrive (echoing the two horizontal strokes of 生!)
        if (gr > 0.45) {
          const baseLeaf = clamp((gr - 0.45) * 0.45 + lf * 0.85);
          const yLow = lerp(st.cy - 20, st.cy - 118, gr);
          const yHigh = lerp(st.cy - 36, st.cy - 212, gr);
          const lowLen = 96 * baseLeaf;
          const highLen = 78 * clamp(lf * 1.15);

          // Lower pair of leaves (longer middle horizontal)
          drawPointedLeaf(g, st.cx + sway * 0.4, yLow, Math.PI + 0.2, lowLen, 22 * baseLeaf, '#a8f089', '#56b854');
          drawPointedLeaf(g, st.cx + sway * 0.4, yLow, -0.2, lowLen, 22 * baseLeaf, '#a8f089', '#56b854');

          // Upper pair of leaves (upper horizontal)
          if (highLen > 4) {
            drawPointedLeaf(g, st.cx + sway * 0.78, yHigh, Math.PI + 0.28, highLen, 18 * lf, '#cbf7a6', '#6fd662');
            drawPointedLeaf(g, st.cx + sway * 0.78, yHigh, -0.28, highLen, 18 * lf, '#cbf7a6', '#6fd662');
          }

          // Glistening morning dewdrop on leaf tip
          if (lf > 0.6) {
            g.fillStyle = 'rgba(240,255,248,0.9)';
            g.beginPath();
            g.arc(st.cx + sway * 0.4 + lowLen * 0.86, yLow - 12, 4.5 * lf, 0, TAU);
            g.fill();
          }
        }

        // Fluttering spring butterflies once leaves unfurl!
        if (lf > 0.15) {
          const bfA = clamp((lf - 0.15) / 0.85);
          g.save();
          g.globalAlpha = sceneVis * bfA;
          const tB = ctx.flags.reduceMotion ? 1.2 : clock * 0.0022;
          drawButterfly(
            g,
            st.cx - 135 + Math.cos(tB) * 32,
            st.cy - 235 + Math.sin(tB * 1.6) * 18,
            clock * 0.018,
            1.05,
            '#ffd86b'
          );
          drawButterfly(
            g,
            st.cx + 145 + Math.sin(tB * 0.9) * 28,
            st.cy - 185 + Math.cos(tB * 1.4) * 16,
            clock * 0.02 + 1.2,
            0.9,
            '#ffa6b8'
          );
          g.restore();
        }

        // Extra meadow blossoms during sWords
        if (W.wordIdx >= 0 && W.wordFade > 0.05) {
          g.save();
          g.globalAlpha = sceneVis * W.wordFade;
          for (const fx of [-360, -240, 250, 380]) {
            const fy = st.cy - 4;
            g.strokeStyle = '#7bd96c';
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(st.cx + fx, fy + 10);
            g.lineTo(st.cx + fx, fy - 28);
            g.stroke();
            g.fillStyle = W.wordIdx === 2 ? '#ff9db0' : '#ffe27a';
            for (let p = 0; p < 5; p++) {
              const pa = (p / 5) * TAU;
              g.beginPath();
              g.arc(st.cx + fx + Math.cos(pa) * 8, fy - 30 + Math.sin(pa) * 8, 5, 0, TAU);
              g.fill();
            }
          }
          g.restore();
        }

        // Flying soil crumbs during sprout breakthrough
        for (const c of W.crumbs) {
          g.fillStyle = `rgba(122,84,48,${clamp(c.life).toFixed(3)})`;
          g.beginPath();
          g.arc(c.x, c.y, c.r, 0, TAU);
          g.fill();
        }

        // Ambient golden pollen / dew motes
        for (const d of W.dew) {
          const tw = ctx.flags.reduceMotion ? 0.65 : 0.35 + 0.65 * Math.sin(clock * 0.003 + d.ph);
          g.fillStyle = `rgba(247,216,118,${(0.62 * tw).toFixed(3)})`;
          g.beginPath();
          g.arc(d.x, d.y, d.rad, 0, TAU);
          g.fill();
        }

        // Finale interactive little sprouts with tiny blossoms!
        for (const sp of W.sprouts) {
          const sh = 56 * sp.g;
          g.save();
          g.globalAlpha = clamp(sp.life) * sceneVis;
          g.strokeStyle = '#8be878';
          g.lineWidth = 5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(sp.x, sp.y);
          g.lineTo(sp.x, sp.y - sh);
          g.stroke();
          drawPointedLeaf(g, sp.x, sp.y - sh * 0.65, Math.PI + 0.3, 24 * sp.g, 7 * sp.g, '#c8faa2', '#68cf5c');
          drawPointedLeaf(g, sp.x, sp.y - sh * 0.65, -0.3, 24 * sp.g, 7 * sp.g, '#c8faa2', '#68cf5c');
          if (sp.g > 0.6) {
            g.fillStyle = '#ffe588';
            g.beginPath();
            g.arc(sp.x, sp.y - sh - 4, 5.5 * sp.g, 0, TAU);
            g.fill();
          }
          g.restore();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(18,24,18,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan paper board + Oracle-bone sprout-from-earth -> Small Seal -> Kaishu "生"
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
          // Sprout stem & leaves in deep moss-brown
          g.strokeStyle = '#355c32';
          g.lineWidth = 4.0;
          g.beginPath();
          g.moveTo(50, 15);
          g.lineTo(50, 82);
          g.moveTo(26, lerp(40, 48, stg));
          g.quadraticCurveTo(50, 56, 74, lerp(40, 48, stg));
          g.moveTo(31, lerp(23, 31, stg));
          g.quadraticCurveTo(50, 36, 69, lerp(23, 31, stg));
          g.stroke();
          // Ground earth line in warm ochre-cinnabar
          g.strokeStyle = '#9c432c';
          g.lineWidth = 4.4;
          g.beginPath();
          g.moveTo(15, 83);
          g.lineTo(85, 83);
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#1e1d18',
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
          { word: '生长', sub: '吸收阳光雨露一天天长高。', badge: '拔节' },
          { word: '生命', sub: '世间万物鲜活跳动的力量。', badge: '活力' },
          { word: '生日', sub: '来到这个世界值得庆祝的那一天。', badge: '欢庆' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(250,245,228,0.95)';
          g.strokeStyle = '#75b858';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#c84a34';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#faf5e4';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#1e1d18';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#3a6e2d';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#dcface' : 'rgba(250,245,228,0.48)';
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
          await ctx.caption('初见', '春雨刚停的暖褐田垄里，一颗饱满的小种子正睡在松软泥土下蓄力。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sSprout',
        label: '破土',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('sprout', 800, tk));
          ctx.mode('interact');
          ctx.hint('唤醒新芽破土长高');

          let busy = false;
          let idleSince = ctx.clock;
          let startY = null;

          const burstCrumbs = () => {
            const st = ctx.layout.stage;
            for (let k = 0; k < 8; k++) {
              ctx.state.crumbs.push({
                x: st.cx + (ctx.rand() - 0.5) * 42,
                y: st.cy - 8,
                vx: (ctx.rand() - 0.5) * 0.14,
                vy: -0.08 - ctx.rand() * 0.1,
                r: 3 + ctx.rand() * 3.5,
                life: 1,
              });
            }
          };

          const growStep = async delta => {
            if (busy || ctx.state.grow >= 0.99) return;
            busy = true;
            const from = ctx.state.grow;
            const to = clamp(from + delta, 0, 1);
            burstCrumbs();
            ctx.sound.pluck(RT.PENTA[Math.min(9, 3 + Math.round(to * 5))], 0.11, 1.3);
            await ctx.tween(460 * ctx.flags.motionScale, t => {
              ctx.state.grow = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('唤醒新芽破土长高', () => ctx.bg(growStep(0.5)));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              startY = ev.world.y;
              c.bg(growStep(0.5));
            } else if (ev.type === 'move' && startY !== null) {
              const lift = clamp((startY - ev.world.y) / 220, 0, 1);
              if (lift > 0.05) c.state.grow = Math.max(c.state.grow, lift);
            }
          };

          await ctx.caption('破土', '轻轻一点，洒下暖暖春光唤醒小芽，看它顶开泥土向上生长。', tk, 120);
          while (ctx.state.grow < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3500)) {
              await growStep(0.52);
            }
          }
          ctx.state.grow = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sThrive',
        label: '生机',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('thrive', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点新苗舒展双层嫩叶');
          let opened = false;
          const unfurl = async () => {
            if (opened) return;
            opened = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
            await ctx.tween(780 * ctx.flags.motionScale, t => {
              ctx.state.leavesOpen = ease.out(t);
            }, tk);
          };

          ctx.action('舒展翠绿嫩叶', () => ctx.bg(unfurl()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(unfurl());
          };

          await ctx.caption('生机', '翠绿新茎节节拔高，两层嫩叶迎着晨曦舒展开来，满坡都是勃勃生机！', tk, 120);
          const t0 = ctx.clock;
          while (!opened) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await unfurl();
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
          await ctx.caption('成字', '甲骨文下面是大地厚土，上面是破土舒叶的新苗，正是一天天长高的“生”。', tk);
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
            '生长：吸收阳光雨露一天天长高。',
            '生命：世间万物鲜活跳动的力量。',
            '生日：来到这个世界值得庆祝的那一天。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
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
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点春原泥土，绽开更多嫩绿小苗');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.sprouts.push({
              x: ev.world.x,
              y: Math.max(ev.world.y, c.layout.stage.cy - 10),
              g: 0.15,
              life: 1,
            });
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '带着阳光般的好奇心天天向上，每一天都会长出崭新的本领。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
