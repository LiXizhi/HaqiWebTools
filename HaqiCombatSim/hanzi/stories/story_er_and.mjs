// Top #36 Hanzi v2 Story: 而 (ér) — 垂藤索桥，两山相连
// Bespoke misty twin mountain cliffs: gnarled emerald pine on left cliff, crimson autumn maple on right cliff,
// 4 hanging vine cords + wooden plank suspension bridge & lantern traveler. Design card: hanzi/docs/top036_er_and.md.

export const meta = {
  id: 'er_and',
  glyph: '而',
  pinyin: 'ér',
  title: '垂藤索桥，两山相连',
  subtitle: '云海双崖间垂下根根青藤吊索，搭起一座相连的桥，既通此山“而”又达彼山！',
  tag: '汉字互动故事 · 常用第 36 字',
  meta: '六笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '象形字，甲骨文象颔下胡须垂顺之形，后假借作连词表承接与转折；云崖垂藤索桥相连为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_er_and.html',
  theme: {
    bg: '#121c2b',
    paper: '#f5f3ea',
    accent: '#eac26b',
    accentHi: '#fbedbe',
    cinnabar: '#c94d38',
    ink: '#1a1e24',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sSpan', label: '垂索' },
    { id: 'sLink', label: '相连' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['横', '撇', '竖', '横折钩', '竖', '竖'],
    introCaption: '而一共六笔：先写上横与短撇，再写外框竖和横折钩，最后在框里写两道竖。',
    doneCaption: '写好了！而，而且的而，时而的而。',
  },
  texts: [
    '垂藤索桥，两山相连',
    '云海双崖间垂下根根青藤吊索，搭起一座相连的桥，既通此山“而”又达彼山！',
    '汉字互动故事 · 常用第 36 字',
    '六笔规范描红 · 缣帛底板 · 建议开启声音',
    '象形字，甲骨文象颔下胡须垂顺之形，后假借作连词表承接与转折；云崖垂藤索桥相连为教学联想，书写依规范楷书。',
    '初见', '垂索', '相连', '成字', '写字', '词意', '余韵',
    '垂下青藤连起索桥',
    '轻点索桥送旅人连通双崖',
    '踏桥连通两山',
    '翻涌的银白云海两侧立着两座苍翠山崖，崖顶横索正等着放落垂藤。',
    '轻轻一点，让根根柔韧的青藤顺顺垂落，把左右两座云崖连成通途。',
    '四道垂索稳稳托起木栈桥，既能赏这边奇松，而且能看那边红枫！',
    '古字画着根根顺垂相连的胡须线条，后来借作把两句话顺畅连起来的“而”。',
    '而一共六笔：先写上横与短撇，再写外框竖和横折钩，最后在框里写两道竖。',
    '写好了！而，而且的而，时而的而。',
    '而且：不仅如此，再往前添上一层好意。',
    '反而：事情朝相反方向露出了新模样。',
    '时而：一会儿这样，一会儿又那样。',
    '用一个小小的“而”字搭起桥梁，话语与心意都连得顺顺畅畅。',
    '轻点云海索桥，飘起暖金秋叶与流云',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeClouds(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 14 }, (_, i) => ({
      x: 320 + i * 135 + r() * 36,
      y: 655 + (i % 3) * 44,
      rx: 125 + r() * 85,
      ry: 32 + r() * 14,
      ph: r() * TAU,
    }));
  }

  // Gnarled welcoming pine on the left cliff ("奇松")
  function drawCliffPine(g, x, y) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = '#4e3524';
    g.lineWidth = 13;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 8);
    g.quadraticCurveTo(-18, -42, 16, -86);
    g.quadraticCurveTo(48, -112, 86, -104);
    g.stroke();
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(-4, -52);
    g.quadraticCurveTo(-48, -74, -72, -68);
    g.stroke();

    const pads = [
      [-68, -76, 42, 17, '#285948'],
      [8, -102, 48, 19, '#316e58'],
      [76, -110, 52, 18, '#3d8568'],
      [38, -126, 40, 16, '#489977'],
    ];
    for (const [px, py, rx, ry, col] of pads) {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(px, py, rx, ry, 0, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  // Crimson autumn maple tree on the right cliff ("红枫")
  function drawCliffMaple(g, x, y, glow) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = '#4a2e22';
    g.lineWidth = 12;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 8);
    g.quadraticCurveTo(16, -46, -14, -92);
    g.quadraticCurveTo(-44, -116, -78, -108);
    g.stroke();
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(6, -54);
    g.quadraticCurveTo(46, -82, 68, -78);
    g.stroke();

    const crowns = [
      [64, -86, 40, 22, mixCol('#a8382b', '#d94e3b', glow)],
      [-8, -108, 48, 25, mixCol('#c44634', '#eb6349', glow)],
      [-68, -114, 46, 22, mixCol('#d4583c', '#f57c51', glow)],
      [-28, -132, 38, 20, mixCol('#e07844', '#ffa45c', glow)],
    ];
    for (const [cx, cy, rx, ry, col] of crowns) {
      g.fillStyle = col;
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  return {
    ...meta,
    seed: 20261236,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 525, halfGap: 255 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 210 },
      },
      tall: {
        stage: { cx: 1200, cy: 575, halfGap: 185 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        span: { x: 1200, y: 495, z: 1.06 },
        link: { x: 1200, y: 485, z: 1.04 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 500, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        span: { x: 1200, y: 540, z: 1.05 },
        link: { x: 1200, y: 530, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        cords: [0, 0, 0, 0], // 4 vertical hanging vine cords
        travel: 0, // 0..1 traveler crossing from pine cliff to maple cliff
        linkedGlow: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        clouds: makeClouds(3601),
        leaves: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        cords: [0, 0, 0, 0],
        travel: 0,
        linkedGlow: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        clouds: makeClouds(3601),
        leaves: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.leaves.length - 1; i >= 0; i--) {
        const lf = W.leaves[i];
        lf.x += lf.vx * dt;
        lf.y += lf.vy * dt;
        lf.ph += dt * 0.008;
        lf.life -= dt / 2300;
        if (lf.life <= 0) W.leaves.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const avgCord = (W.cords[0] + W.cords[1] + W.cords[2] + W.cords[3]) / 4;
      const glk = ease.out(W.linkedGlow);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0e1726');
      sky.addColorStop(0.58, mixCol('#1c2f47', '#2d4b6b', clamp(avgCord * 0.5 + glk * 0.5)));
      sky.addColorStop(1, '#2a384a');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Distant layered peaks across the horizon
        g.fillStyle = '#18283b';
        g.beginPath();
        g.moveTo(220, 720);
        g.quadraticCurveTo(680, 350, 1200, 510);
        g.quadraticCurveTo(1720, 340, 2180, 720);
        g.closePath();
        g.fill();

        // Back layer of drifting cloud sea
        for (let i = 0; i < W.clouds.length; i += 2) {
          const cl = W.clouds[i];
          const dir = W.wordIdx === 1 ? -1 : 1; // "反而" reverses breeze direction!
          const dx = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.001 + cl.ph) * 26 * dir;
          g.fillStyle = 'rgba(236,242,248,0.18)';
          g.beginPath();
          g.ellipse(cl.x + dx, cl.y - 36, cl.rx, cl.ry, 0, 0, TAU);
          g.fill();
        }

        const leftEdge = st.cx - st.halfGap;
        const rightEdge = st.cx + st.halfGap;
        const cliffTopY = st.cy - 68;

        // Left sheer granite cliff + emerald welcoming pine ("这边奇松")
        const lCliff = g.createLinearGradient(leftEdge - 280, cliffTopY, leftEdge, 980);
        lCliff.addColorStop(0, '#2c424d');
        lCliff.addColorStop(1, '#16242c');
        g.fillStyle = lCliff;
        g.beginPath();
        g.moveTo(220, 1080);
        g.lineTo(220, cliffTopY - 12);
        g.lineTo(leftEdge, cliffTopY);
        g.lineTo(leftEdge + 28, st.cy + 140);
        g.lineTo(leftEdge + 46, 1080);
        g.closePath();
        g.fill();
        drawCliffPine(g, leftEdge - 92, cliffTopY - 2);

        // Right sheer granite cliff + crimson autumn maple ("那边红枫")
        const rCliff = g.createLinearGradient(rightEdge, cliffTopY, rightEdge + 280, 980);
        rCliff.addColorStop(0, '#33404d');
        rCliff.addColorStop(1, '#18222c');
        g.fillStyle = rCliff;
        g.beginPath();
        g.moveTo(2180, 1080);
        g.lineTo(2180, cliffTopY - 12);
        g.lineTo(rightEdge, cliffTopY);
        g.lineTo(rightEdge - 28, st.cy + 140);
        g.lineTo(rightEdge - 46, 1080);
        g.closePath();
        g.fill();
        drawCliffMaple(g, rightEdge + 92, cliffTopY - 2, glk);

        // Anchor timber posts on both cliffs + overhead main cable (top horizontal stroke of 而!)
        g.fillStyle = '#6e4b30';
        g.fillRect(leftEdge - 16, cliffTopY - 68, 16, 72);
        g.fillRect(rightEdge, cliffTopY - 68, 16, 72);

        const cableSag = st.cy - 98;
        g.strokeStyle = '#eac26b';
        g.lineWidth = 5.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(leftEdge - 12, cliffTopY - 62);
        g.quadraticCurveTo(st.cx, cableSag, rightEdge + 12, cliffTopY - 62);
        g.stroke();

        // Short central diagonal tie-rope from overhead cable (the short pie stroke of 而!)
        if (avgCord > 0.05) {
          g.strokeStyle = `rgba(234,194,107,${clamp(avgCord * 1.2).toFixed(3)})`;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(st.cx + 10, cliffTopY - 46);
          g.lineTo(st.cx - 12, st.cy - 68);
          g.stroke();
        }

        // Secondary frame beam & 4 vertical green-vine suspension cords echoing "而"!
        const deckY = st.cy + 42;
        const beamY = st.cy - 68;
        g.strokeStyle = 'rgba(234,194,107,0.65)';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(leftEdge + 6, beamY);
        g.lineTo(rightEdge - 6, beamY);
        g.stroke();

        const cordUs = [-0.74, -0.25, 0.25, 0.74];
        for (let i = 0; i < 4; i++) {
          const cp = ease.out(W.cords[i]);
          const cx = st.cx + cordUs[i] * st.halfGap;
          if (cp > 0.02) {
            const len = (deckY - beamY) * cp;
            g.strokeStyle = '#92d684';
            g.lineWidth = 5;
            g.beginPath();
            g.moveTo(cx, beamY);
            g.lineTo(cx, beamY + len);
            g.stroke();
            // Small vine leaves along each hanging cord
            g.fillStyle = '#b7eda6';
            g.beginPath();
            g.ellipse(cx + 6, beamY + len * 0.45, 7 * cp, 3.5 * cp, 0.4, 0, TAU);
            g.ellipse(cx - 6, beamY + len * 0.75, 7 * cp, 3.5 * cp, -0.4, 0, TAU);
            g.fill();
          } else {
            // Waiting golden ring on the top cable
            g.strokeStyle = 'rgba(234,194,107,0.55)';
            g.lineWidth = 2.5;
            g.beginPath();
            g.arc(cx, beamY, 7, 0, TAU);
            g.stroke();
          }
        }

        // Wooden plank suspension deck forming progressively as the 4 cords drop!
        if (avgCord > 0.2) {
          const dk = clamp((avgCord - 0.2) / 0.8);
          const spanEnd = lerp(leftEdge, rightEdge, dk);
          g.strokeStyle = '#c89652';
          g.lineWidth = 6;
          g.beginPath();
          g.moveTo(leftEdge, deckY);
          g.quadraticCurveTo((leftEdge + spanEnd) * 0.5, deckY + 12 * dk, spanEnd, deckY);
          g.stroke();

          // Individual timber planks
          const plankCount = Math.floor(16 * dk);
          g.fillStyle = '#8c5e38';
          for (let p = 0; p <= plankCount; p++) {
            const u = p / 16;
            const px = lerp(leftEdge + 10, rightEdge - 10, u);
            const sag = Math.sin(u * Math.PI) * 6;
            g.fillRect(px - 9, deckY + sag - 4, 18, 8);
          }
        }

        // Little lantern-carrying traveler walking from Pine Cliff to Maple Cliff in sLink!
        if (avgCord >= 0.98) {
          const u = ease.inOut(W.travel);
          const tx = lerp(leftEdge - 28, rightEdge + 18, u);
          const onBridge = u > 0.06 && u < 0.94;
          const ty = onBridge
            ? deckY + Math.sin(((u - 0.06) / 0.88) * Math.PI) * 6 - 4
            : cliffTopY;
          const bob = ctx.flags.reduceMotion ? 0 : Math.abs(Math.sin(u * Math.PI * 10)) * 5;

          // Warm lantern aura around traveler
          const lg = g.createRadialGradient(tx + 14, ty - 34 - bob, 2, tx + 14, ty - 34 - bob, 75 + glk * 45);
          lg.addColorStop(0, 'rgba(255,232,162,0.85)');
          lg.addColorStop(1, 'rgba(234,194,107,0)');
          g.fillStyle = lg;
          g.beginPath();
          g.arc(tx + 14, ty - 34 - bob, 75 + glk * 45, 0, TAU);
          g.fill();

          // Traveler figure in bamboo hat & cape
          g.fillStyle = '#e06448';
          g.beginPath();
          g.moveTo(tx - 12, ty - bob);
          g.lineTo(tx + 12, ty - bob);
          g.lineTo(tx + 7, ty - 36 - bob);
          g.lineTo(tx - 7, ty - 36 - bob);
          g.closePath();
          g.fill();
          g.fillStyle = '#ffe5cc';
          g.beginPath();
          g.arc(tx, ty - 45 - bob, 9.5, 0, TAU);
          g.fill();
          g.fillStyle = '#d9b26a';
          g.beginPath();
          g.moveTo(tx - 18, ty - 49 - bob);
          g.lineTo(tx, ty - 60 - bob);
          g.lineTo(tx + 18, ty - 49 - bob);
          g.closePath();
          g.fill();
          // Tiny glowing lantern
          g.fillStyle = '#ffdf85';
          g.beginPath();
          g.arc(tx + 16, ty - 32 - bob, 6, 0, TAU);
          g.fill();
        }

        // Foreground drifting cloud ribbons below bridge
        for (let i = 1; i < W.clouds.length; i += 2) {
          const cl = W.clouds[i];
          const dx = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0012 + cl.ph) * 28;
          g.fillStyle = 'rgba(245,243,234,0.28)';
          g.beginPath();
          g.ellipse(cl.x + dx, cl.y + 18, cl.rx, cl.ry, 0, 0, TAU);
          g.fill();
        }

        // Floating crimson maple leaves & golden pine needles
        for (const lf of W.leaves) {
          g.fillStyle = lf.crimson
            ? `rgba(228,88,66,${clamp(lf.life).toFixed(3)})`
            : `rgba(234,194,107,${clamp(lf.life).toFixed(3)})`;
          g.beginPath();
          g.ellipse(lf.x, lf.y, 10, 5.5, lf.ph, 0, TAU);
          g.fill();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,18,30,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Silk board + Oracle/Seal hanging-whiskers form -> Kaishu "而"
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
          g.strokeStyle = '#fbedbe';
          g.lineWidth = 3.8;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          // Top bar & short connector
          g.moveTo(20, 22);
          g.lineTo(80, 22);
          g.moveTo(50, 22);
          g.lineTo(lerp(48, 43, stg), 41);
          // Frame bar & 4 hanging vertical strands
          g.moveTo(20, 42);
          g.lineTo(80, 42);
          g.moveTo(22, 42);
          g.lineTo(20, 82);
          g.moveTo(40, 42);
          g.lineTo(40, 78);
          g.moveTo(60, 42);
          g.lineTo(60, 78);
          g.moveTo(78, 42);
          g.lineTo(80, 82);
          if (stg > 0.4) {
            g.lineTo(72, 76);
          }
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
          { word: '而且', sub: '不仅如此，再往前添上一层好意。', badge: '递进' },
          { word: '反而', sub: '事情朝相反方向露出了新模样。', badge: '转折' },
          { word: '时而', sub: '一会儿这样，一会儿又那样。', badge: '交替' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(20,30,45,0.93)';
          g.strokeStyle = 'rgba(234,194,107,0.82)';
          g.lineWidth = 2.6;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#c94d38';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f5f3ea';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#f5f3ea';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#eac26b';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#fbedbe' : 'rgba(245,243,234,0.42)';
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
          ctx.sound.wind(1.4, 0.026, 520);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '翻涌的银白云海两侧立着两座苍翠山崖，崖顶横索正等着放落垂藤。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sSpan',
        label: '垂索',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('span', 800, tk));
          ctx.mode('interact');
          ctx.hint('垂下青藤连起索桥');

          let nextCord = 0;
          let busy = false;
          let idleSince = ctx.clock;

          const dropPair = async count => {
            if (busy || nextCord >= 4) return;
            busy = true;
            const endIdx = Math.min(4, nextCord + count);
            for (let idx = nextCord; idx < endIdx; idx++) {
              ctx.sound.pluck(RT.PENTA[4 + idx], 0.11, 1.3);
              await ctx.tween(290 * ctx.flags.motionScale, t => {
                ctx.state.cords[idx] = ease.out(t);
              }, tk);
            }
            nextCord = endIdx;
            if (nextCord >= 4) ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('垂下青藤连起索桥', () => ctx.bg(dropPair(2)));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              c.bg(dropPair(2));
            } else if (ev.type === 'move') {
              const st = c.layout.stage;
              const cordUs = [-0.74, -0.25, 0.25, 0.74];
              cordUs.forEach((u, idx) => {
                if (c.state.cords[idx] < 0.05 && Math.abs(ev.world.x - (st.cx + u * st.halfGap)) < 65) {
                  c.sound.pluck(RT.PENTA[4 + idx], 0.09, 1.2);
                  c.state.cords[idx] = 1;
                  nextCord = Math.max(nextCord, idx + 1);
                }
              });
            }
          };

          await ctx.caption('垂索', '轻轻一点，让根根柔韧的青藤顺顺垂落，把左右两座云崖连成通途。', tk, 120);
          while (ctx.state.cords.some(v => v < 0.98)) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) {
              await dropPair(2);
            }
          }
          ctx.state.cords = [1, 1, 1, 1];
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sLink',
        label: '相连',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('link', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点索桥送旅人连通双崖');
          let linked = false;
          const crossBridge = async () => {
            if (linked) return;
            linked = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.3);
            await ctx.tween(920 * ctx.flags.motionScale, t => {
              ctx.state.travel = ease.inOut(t);
              ctx.state.linkedGlow = ease.out(t);
            }, tk);
            const st = ctx.layout.stage;
            for (let k = 0; k < 6; k++) {
              ctx.state.leaves.push({
                x: st.cx + st.halfGap + 40,
                y: st.cy - 140 + (ctx.rand() - 0.5) * 40,
                vx: -0.05 - ctx.rand() * 0.05,
                vy: 0.02 + ctx.rand() * 0.03,
                ph: ctx.rand() * TAU,
                crimson: true,
                life: 1,
              });
            }
            ctx.sound.bell(ctx.sound.NOTE.A5, 0.09);
          };

          ctx.action('踏桥连通两山', () => ctx.bg(crossBridge()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(crossBridge());
          };

          await ctx.caption('相连', '四道垂索稳稳托起木栈桥，既能赏这边奇松，而且能看那边红枫！', tk, 120);
          const t0 = ctx.clock;
          while (!linked) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await crossBridge();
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
          await ctx.caption('成字', '古字画着根根顺垂相连的胡须线条，后来借作把两句话顺畅连起来的“而”。', tk);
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
            '而且：不仅如此，再往前添上一层好意。',
            '反而：事情朝相反方向露出了新模样。',
            '时而：一会儿这样，一会儿又那样。',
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
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点云海索桥，飘起暖金秋叶与流云');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.leaves.push({
                x: ev.world.x + (c.rand() - 0.5) * 36,
                y: ev.world.y + (c.rand() - 0.5) * 20,
                vx: 0.04 + c.rand() * 0.05,
                vy: -0.02 + (c.rand() - 0.5) * 0.04,
                ph: c.rand() * TAU,
                crimson: k % 2 === 0,
                life: 1,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.09, 1.3);
          };
          await ctx.caption('余韵', '用一个小小的“而”字搭起桥梁，话语与心意都连得顺顺畅畅。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
