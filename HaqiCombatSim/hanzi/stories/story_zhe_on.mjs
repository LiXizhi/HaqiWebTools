// Top #41 Hanzi v2 Story: 着 (zhe) — 红巾戴着，暖灯亮着
// Bespoke snowy winter courtyard: snow-capped spruces, log cottage with chimney smoke & 4-pane oil-lamp
// window ("亮着"), smiling snowman with carrot nose, twig arms, cap & tasseled red wool scarf ("戴着")!
// Design card: hanzi/docs/top041_zhe_on.md.

export const meta = {
  id: 'zhe_on',
  glyph: '着',
  pinyin: 'zhe',
  title: '红巾戴着，暖灯亮着',
  subtitle: '雪夜小院给雪人稳稳披着红围巾，木屋窗里的暖灯一直静静亮“着”！',
  tag: '汉字互动故事 · 常用第 41 字',
  meta: '十一笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '本由“著”省变楷化而来，表附着、穿戴与动作持续进行；雪夜披红围巾与暖灯亮着为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_zhe_on.html',
  theme: {
    bg: '#10192b',
    paper: '#f7f7f2',
    accent: '#ffbf61',
    accentHi: '#ffedc0',
    cinnabar: '#de4d3f',
    ink: '#1a2029',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sWrap', label: '披巾' },
    { id: 'sSteady', label: '亮着' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['点', '撇', '横', '横', '横', '撇', '竖', '横折', '横', '横', '横'],
    introCaption: '着一共十一笔：先写上面点、撇与三横，第六笔写长撇，最后在下面写端正的目字。',
    doneCaption: '写好了！着，看着的着，穿着的着。',
  },
  texts: [
    '红巾戴着，暖灯亮着',
    '雪夜小院给雪人稳稳披着红围巾，木屋窗里的暖灯一直静静亮“着”！',
    '汉字互动故事 · 常用第 41 字',
    '十一笔规范描红 · 缣帛底板 · 建议开启声音',
    '本由“著”省变楷化而来，表附着、穿戴与动作持续进行；雪夜披红围巾与暖灯亮着为教学情景，书写依规范楷书。',
    '初见', '披巾', '亮着', '成字', '写字', '词意', '余韵',
    '给小雪人戴好红围巾',
    '轻点木屋花窗拨亮守候暖灯',
    '拨亮小屋暖灯',
    '冬夜飘着柔柔白雪，木屋窗前堆着圆滚滚的小雪人，正微笑着望向屋内。',
    '轻轻一点，给小雪人系上暖绒红围巾，点亮窗里一直守候的暖灯。',
    '红围巾暖暖戴着，小屋的橘色灯光静静亮着，整个雪夜都温温柔柔！',
    '上面羊头加长撇像披戴衣物，下面是注视的“目”，合起来表示穿戴与持续的“着”。',
    '着一共十一笔：先写上面点、撇与三横，第六笔写长撇，最后在下面写端正的目字。',
    '写好了！着，看着的着，穿着的着。',
    '看着：目光温和地一直注视。',
    '穿着：身上整整齐齐披戴衣裳。',
    '睡着：闭上眼睛安稳进入甜甜梦乡。',
    '心里怀着温暖，眼角带着笑意，美好一直陪伴在身边。',
    '轻点冬夜雪院，飘落晶莹雪花与暖灯星晕',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeSnow(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 42 }, () => ({
      x: 280 + r() * 1840,
      y: 40 + r() * 700,
      rad: 1.8 + r() * 2.8,
      sp: 0.7 + r() * 0.7,
      ph: r() * TAU,
    }));
  }

  function drawSnowCrystal(g, x, y, r, rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      g.moveTo(Math.cos(a) * -r, Math.sin(a) * -r);
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
    g.restore();
  }

  function drawSnowSpruce(g, x, y, scale) {
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    for (let t = 0; t < 3; t++) {
      const ty = -170 + t * 44;
      const w = 36 + t * 18;
      g.fillStyle = '#1e354d';
      g.beginPath();
      g.moveTo(0, ty);
      g.lineTo(-w, ty + 68);
      g.lineTo(w, ty + 68);
      g.closePath();
      g.fill();
      // Snow cap on branches
      g.fillStyle = 'rgba(235,244,252,0.72)';
      g.beginPath();
      g.moveTo(0, ty);
      g.lineTo(-w * 0.65, ty + 44);
      g.quadraticCurveTo(0, ty + 52, w * 0.65, ty + 44);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  return {
    ...meta,
    seed: 20261241,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 600, snowX: 1015, houseX: 1390 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 215 },
      },
      tall: {
        stage: { cx: 1200, cy: 650, snowX: 1060, houseX: 1335 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        wrap: { x: 1140, y: 505, z: 1.08 },
        steady: { x: 1220, y: 495, z: 1.04 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 500, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        wrap: { x: 1170, y: 550, z: 1.06 },
        steady: { x: 1215, y: 540, z: 1.03 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        scarf: 0, // 0..1 wrapping crimson wool scarf on snowman
        lampLit: 0, // 0..1 cottage oil-lamp & chimney smoke glowing steadily
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        snow: makeSnow(4101),
        flakes: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        scarf: 0,
        lampLit: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        snow: makeSnow(4101),
        flakes: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.flakes.length - 1; i >= 0; i--) {
        const fl = W.flakes[i];
        fl.y += fl.vy * dt;
        fl.x += Math.sin(fl.ph) * 0.03 * dt;
        fl.ph += dt * 0.006;
        fl.life -= dt / 2300;
        if (fl.life <= 0) W.flakes.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const sc = ease.out(W.scarf);
      const lm = ease.out(W.lampLit);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0c1424');
      sky.addColorStop(0.6, mixCol('#182742', '#263c61', clamp(sc * 0.4 + lm * 0.6)));
      sky.addColorStop(1, '#16243b');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Snow-dusted evergreen spruces framing the winter courtyard
        drawSnowSpruce(g, st.snowX - 245, st.cy + 28, 1.05);
        drawSnowSpruce(g, st.snowX - 155, st.cy + 24, 0.82);
        drawSnowSpruce(g, st.houseX + 225, st.cy + 32, 0.95);

        // Wooden courtyard fence behind snowman
        g.fillStyle = '#3f2d26';
        for (let fx = st.snowX - 190; fx <= st.houseX - 130; fx += 44) {
          g.fillRect(fx, st.cy - 28, 12, 54);
        }
        g.fillRect(st.snowX - 195, st.cy - 14, st.houseX - st.snowX + 70, 8);

        // Soft moonlit snowdrifts on courtyard ground (twilight shadow at bottom for crisp caption readability)
        const snowGrad = g.createLinearGradient(0, st.cy - 16, 0, 1040);
        snowGrad.addColorStop(0, '#dce9f7');
        snowGrad.addColorStop(0.24, '#5a7394');
        snowGrad.addColorStop(0.58, '#23354f');
        snowGrad.addColorStop(1, '#141f32');
        g.fillStyle = snowGrad;
        g.beginPath();
        g.moveTo(220, st.cy + 38);
        g.quadraticCurveTo(960, st.cy - 14, 2180, st.cy + 42);
        g.lineTo(2180, 1080);
        g.lineTo(220, 1080);
        g.closePath();
        g.fill();

        // Cozy log cottage on right with chimney smoke & 4-pane glowing oil-lamp window ("暖灯亮着")!
        const hx = st.houseX;
        const hy = st.cy + 28;

        // Curling warm chimney smoke
        for (let k = 0; k < 4; k++) {
          const cyc = ctx.flags.reduceMotion ? k * 0.25 : ((clock * 0.00042 + k * 0.25) % 1);
          const smX = hx + 86 + Math.sin(cyc * TAU) * 14 + cyc * 22;
          const smY = hy - 275 - cyc * 95;
          g.fillStyle = `rgba(240,244,250,${((1 - cyc) * (0.18 + lm * 0.22)).toFixed(3)})`;
          g.beginPath();
          g.arc(smX, smY, 12 + cyc * 16, 0, TAU);
          g.fill();
        }
        // Brick chimney
        g.fillStyle = '#6e3a32';
        g.fillRect(hx + 72, hy - 278, 28, 65);
        g.fillStyle = '#f2f6fa';
        g.fillRect(hx + 68, hy - 282, 36, 9);

        // Log cabin timber walls & horizontal log grooves
        g.fillStyle = '#573a2b';
        g.fillRect(hx - 145, hy - 196, 290, 204);
        g.strokeStyle = 'rgba(38,22,15,0.48)';
        g.lineWidth = 3;
        for (let ly = hy - 166; ly < hy; ly += 28) {
          g.beginPath();
          g.moveTo(hx - 145, ly);
          g.lineTo(hx + 145, ly);
          g.stroke();
        }

        // Thick snow-blanketed gable roof
        g.fillStyle = '#3a261d';
        g.beginPath();
        g.moveTo(hx - 182, hy - 178);
        g.lineTo(hx, hy - 292);
        g.lineTo(hx + 182, hy - 178);
        g.closePath();
        g.fill();
        g.fillStyle = '#f2f7fc';
        g.beginPath();
        g.moveTo(hx - 185, hy - 184);
        g.quadraticCurveTo(hx - 90, hy - 245, hx, hy - 296);
        g.quadraticCurveTo(hx + 90, hy - 245, hx + 185, hy - 184);
        g.quadraticCurveTo(hx, hy - 196, hx - 185, hy - 184);
        g.fill();

        // Warm amber light spilling across the snow from the cottage window!
        const winCx = hx - 16;
        const winCy = hy - 104;
        const lampPow = 0.25 + lm * 0.75;
        const wGlow = g.createRadialGradient(winCx, winCy, 10, winCx, winCy, 245);
        wGlow.addColorStop(0, `rgba(255,204,112,${(0.75 * lampPow).toFixed(3)})`);
        wGlow.addColorStop(1, 'rgba(255,191,97,0)');
        g.fillStyle = wGlow;
        g.beginPath();
        g.arc(winCx, winCy, 245, 0, TAU);
        g.fill();

        if (lm > 0.1) {
          g.fillStyle = `rgba(255,200,105,${(0.22 * lm).toFixed(3)})`;
          g.beginPath();
          g.moveTo(winCx - 52, hy + 8);
          g.lineTo(winCx + 52, hy + 8);
          g.lineTo(winCx - 85, hy + 98);
          g.lineTo(winCx - 220, hy + 72);
          g.closePath();
          g.fill();
        }

        // Four-pane mullioned window ("目" watchful warm window!) & oil lamp silhouette inside
        g.fillStyle = mixCol('#7a5b3c', '#ffe294', lampPow);
        g.fillRect(winCx - 52, winCy - 44, 104, 88);
        // Little oil lamp flame inside window
        g.fillStyle = '#e0603c';
        g.beginPath();
        g.ellipse(winCx, winCy + 24, 14, 7, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#fff9de';
        g.beginPath();
        g.arc(winCx, winCy + 8, 9 + lm * 4, 0, TAU);
        g.fill();
        // Wooden cross mullions & snow sill
        g.strokeStyle = '#472d20';
        g.lineWidth = 6;
        g.strokeRect(winCx - 52, winCy - 44, 104, 88);
        g.beginPath();
        g.moveTo(winCx, winCy - 44); g.lineTo(winCx, winCy + 44);
        g.moveTo(winCx - 52, winCy); g.lineTo(winCx + 52, winCy);
        g.stroke();
        g.fillStyle = '#f2f7fc';
        g.fillRect(winCx - 58, winCy + 42, 116, 10);

        // Cheerful plump snowman on left ("红巾戴着")!
        const sx = st.snowX;
        const sy = st.cy + 34;

        // Twig arms waving happily
        g.strokeStyle = '#5c3c28';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(sx - 52, sy - 64); g.lineTo(sx - 96, sy - 98);
        g.moveTo(sx - 82, sy - 87); g.lineTo(sx - 96, sy - 78);
        g.moveTo(sx + 52, sy - 64); g.lineTo(sx + 94, sy - 102 - sc * 10);
        g.moveTo(sx + 80, sy - 90); g.lineTo(sx + 96, sy - 84);
        g.stroke();

        // Lower & upper snowballs with soft blue shading
        const bGrad = g.createRadialGradient(sx - 18, sy - 58, 8, sx, sy - 44, 66);
        bGrad.addColorStop(0, '#ffffff');
        bGrad.addColorStop(1, '#cde0f2');
        g.fillStyle = bGrad;
        g.beginPath();
        g.arc(sx, sy - 44, 64, 0, TAU);
        g.fill();

        const hGrad = g.createRadialGradient(sx - 12, sy - 144, 6, sx, sy - 134, 46);
        hGrad.addColorStop(0, '#ffffff');
        hGrad.addColorStop(1, '#d2e4f5');
        g.fillStyle = hGrad;
        g.beginPath();
        g.arc(sx, sy - 134, 45, 0, TAU);
        g.fill();

        // Cute tilted winter felt beanie hat
        g.save();
        g.translate(sx - 4, sy - 172);
        g.rotate(-0.14);
        g.fillStyle = '#385880';
        g.beginPath();
        g.arc(0, 0, 32, Math.PI, 0, false);
        g.closePath();
        g.fill();
        g.fillStyle = '#f7f7f2';
        g.fillRect(-35, -4, 70, 11);
        g.beginPath();
        g.arc(0, -34, 9, 0, TAU);
        g.fill();
        g.restore();

        // Eyes (sleeping peaceful arcs on wordIdx === 2 "睡着", smiling coal eyes otherwise!), carrot nose & smile
        g.fillStyle = '#1f242c';
        g.strokeStyle = '#1f242c';
        g.lineWidth = 2.5;
        if (W.wordIdx === 2) {
          g.beginPath();
          g.arc(sx - 13, sy - 142, 5, 0.15 * Math.PI, 0.85 * Math.PI);
          g.stroke();
          g.beginPath();
          g.arc(sx + 15, sy - 142, 5, 0.15 * Math.PI, 0.85 * Math.PI);
          g.stroke();
        } else {
          g.beginPath();
          g.arc(sx - 13, sy - 143, 4.2, 0, TAU);
          g.arc(sx + 15, sy - 143, 4.2, 0, TAU);
          g.fill();
        }
        // Orange carrot nose pointing toward the cozy cottage
        g.fillStyle = '#f07838';
        g.beginPath();
        g.moveTo(sx + 2, sy - 136);
        g.lineTo(sx + 28, sy - 131);
        g.lineTo(sx + 2, sy - 126);
        g.closePath();
        g.fill();
        // Smiling mouth & coal buttons
        g.beginPath();
        g.arc(sx + 2, sy - 122, 11, 0.18 * Math.PI, 0.82 * Math.PI);
        g.stroke();
        g.fillStyle = '#2a323d';
        g.beginPath();
        g.arc(sx + 2, sy - 64, 4.2, 0, TAU);
        g.arc(sx + 2, sy - 42, 4.2, 0, TAU);
        g.fill();

        // Crimson knitted wool scarf wrapping progressively around snowman's neck ("红巾戴着"!)
        if (sc > 0.02) {
          const scarfSway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0035) * 6 * sc;
          g.save();
          g.strokeStyle = '#de4d3f';
          g.lineWidth = 20;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(sx - 42, sy - 96);
          g.quadraticCurveTo(sx, sy - 82, lerp(sx - 42, sx + 44, sc), sy - 96);
          g.stroke();

          if (sc > 0.45) {
            const tailK = (sc - 0.45) / 0.55;
            const tailX = sx - 24 - tailK * 18 + scarfSway;
            const tailY = sy - 90 + tailK * 62;
            g.lineWidth = 17;
            g.beginPath();
            g.moveTo(sx - 18, sy - 90);
            g.quadraticCurveTo(sx - 28, sy - 58, tailX, tailY);
            g.stroke();
            // Gold knit stripes & fringe tassels at end of scarf (echoing the long pie stroke of 着!)
            g.strokeStyle = '#ffd075';
            g.lineWidth = 3;
            g.beginPath();
            g.moveTo(tailX - 7, tailY - 8);
            g.lineTo(tailX + 8, tailY - 4);
            g.stroke();
          }
          g.restore();
        }

        // Falling ambient snow
        for (const s of W.snow) {
          const dy = ctx.flags.reduceMotion ? 0 : ((clock * 0.032 * s.sp + s.y) % 660) - s.y;
          const dx = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0018 + s.ph) * 12;
          g.fillStyle = 'rgba(255,255,255,0.76)';
          g.beginPath();
          g.arc(s.x + dx, s.y + dy, s.rad, 0, TAU);
          g.fill();
        }

        // Interactive 6-pointed crystalline snowflakes!
        for (const fl of W.flakes) {
          g.strokeStyle = `rgba(255,238,194,${clamp(fl.life).toFixed(3)})`;
          g.lineWidth = 2.2;
          drawSnowCrystal(g, fl.x, fl.y, 10, fl.ph * 0.4);
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,16,28,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Silk board + Wool drape (𦍌+丿) + Watchful eye (目) -> Kaishu "着"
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
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.lineWidth = 3.6;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Upper wool-drape & long slanting scarf stroke in warm coral-gold
          g.strokeStyle = '#ff9d82';
          g.beginPath();
          g.moveTo(36, 14); g.lineTo(44, 24);
          g.moveTo(64, 14); g.lineTo(56, 24);
          g.moveTo(26, 28); g.lineTo(74, 28);
          g.moveTo(30, 39); g.lineTo(70, 39);
          g.moveTo(16, 50); g.lineTo(84, 50);
          g.moveTo(46, 30); g.quadraticCurveTo(36, 62, 14, 84);
          g.stroke();

          // Lower watchful window/eye 目 in warm ivory-gold
          g.strokeStyle = '#ffedc0';
          g.beginPath();
          g.rect(42, 58, 28, 30);
          g.moveTo(42, 68); g.lineTo(70, 68);
          g.moveTo(42, 78); g.lineTo(70, 78);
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
          { word: '看着', sub: '目光温和地一直注视。', badge: '注视' },
          { word: '穿着', sub: '身上整整齐齐披戴衣裳。', badge: '穿戴' },
          { word: '睡着', sub: '闭上眼睛安稳进入甜甜梦乡。', badge: '安眠' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(18,28,45,0.94)';
          g.strokeStyle = 'rgba(255,191,97,0.82)';
          g.lineWidth = 2.6;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#de4d3f';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f7f7f2';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#f7f7f2';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#ffbf61';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#ffedc0' : 'rgba(247,247,242,0.42)';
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
          ctx.sound.wind(1.3, 0.02, 480);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '冬夜飘着柔柔白雪，木屋窗前堆着圆滚滚的小雪人，正微笑着望向屋内。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sWrap',
        label: '披巾',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('wrap', 800, tk));
          ctx.mode('interact');
          ctx.hint('给小雪人戴好红围巾');

          let busy = false;
          let idleSince = ctx.clock;

          const wrapStep = async delta => {
            if (busy || ctx.state.scarf >= 0.99) return;
            busy = true;
            const from = ctx.state.scarf;
            const to = clamp(from + delta, 0, 1);
            ctx.sound.pluck(to >= 0.98 ? ctx.sound.NOTE.G5 : ctx.sound.NOTE.E5, 0.11, 1.3);
            await ctx.tween(450 * ctx.flags.motionScale, t => {
              ctx.state.scarf = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('给小雪人戴好红围巾', () => ctx.bg(wrapStep(0.5)));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              c.bg(wrapStep(0.5));
            } else if (ev.type === 'move') {
              const u = clamp((ev.world.x - (c.layout.stage.snowX - 80)) / 160, 0, 1);
              c.state.scarf = Math.max(c.state.scarf, u);
            }
          };

          await ctx.caption('披巾', '轻轻一点，给小雪人系上暖绒红围巾，点亮窗里一直守候的暖灯。', tk, 120);
          while (ctx.state.scarf < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) {
              await wrapStep(0.52);
            }
          }
          ctx.state.scarf = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sSteady',
        label: '亮着',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('steady', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点木屋花窗拨亮守候暖灯');
          let lit = false;
          const brightenLamp = async () => {
            if (lit) return;
            lit = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.fire(0.28, 0.035);
            ctx.sound.bell(ctx.sound.NOTE.A5, 0.09);
            await ctx.tween(760 * ctx.flags.motionScale, t => {
              ctx.state.lampLit = ease.out(t);
            }, tk);
          };

          ctx.action('拨亮小屋暖灯', () => ctx.bg(brightenLamp()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(brightenLamp());
          };

          await ctx.caption('亮着', '红围巾暖暖戴着，小屋的橘色灯光静静亮着，整个雪夜都温温柔柔！', tk, 120);
          const t0 = ctx.clock;
          while (!lit) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await brightenLamp();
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
          await ctx.caption('成字', '上面羊头加长撇像披戴衣物，下面是注视的“目”，合起来表示穿戴与持续的“着”。', tk);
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
            '看着：目光温和地一直注视。',
            '穿着：身上整整齐齐披戴衣裳。',
            '睡着：闭上眼睛安稳进入甜甜梦乡。',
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
          ctx.hint('轻点冬夜雪院，飘落晶莹雪花与暖灯星晕');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.flakes.push({
                x: ev.world.x + (c.rand() - 0.5) * 44,
                y: ev.world.y + (c.rand() - 0.5) * 20,
                vy: 0.04 + c.rand() * 0.04,
                ph: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '心里怀着温暖，眼角带着笑意，美好一直陪伴在身边。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
