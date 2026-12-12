// Top #50 Hanzi v2 Story: 里 (lǐ) — 良田乡舍，屋里暖光
// Bespoke dusk countryside gridded paddy fields, warm earth path & cozy cottage window on hanzi-runtime@2.0.0. Design card: hanzi/docs/top050_li_inside.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'li_inside',
  glyph: '里',
  pinyin: 'lǐ',
  title: '良田乡舍，屋里暖光',
  subtitle: '暮色田埂护着白墙小院，推开木格窗，看见屋“里”暖融融的灯火。',
  tag: '汉字互动故事 · 常用第 50 字',
  meta: '七笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '会意字，从田从土表人所聚居的乡里，简化合并“裏”表“里面”；良田村舍推窗见暖灯为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_li_inside.html',
  theme: {
    bg: '#1c2233',
    paper: '#f7f3e8',
    accent: '#f6c358',
    accentHi: '#ffebb0',
    cinnabar: '#c84b36',
    ink: '#1d1c1a',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sWindow', label: '推窗' },
    { id: 'sWarm', label: '暖屋' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['竖', '横折', '横', '横', '竖', '横', '横'],
    introCaption: '里一共七笔：先写上面扁扁的日字四笔，第五笔一竖居中贯下，最后写两横稳稳托底。',
    doneCaption: '写好了！里，里面的里，家里的里。',
  },
  texts: [
    '良田乡舍，屋里暖光',
    '暮色田埂护着白墙小院，推开木格窗，看见屋“里”暖融融的灯火。',
    '汉字互动故事 · 常用第 50 字',
    '七笔规范描红 · 宣纸米字格 · 建议开启声音',
    '会意字，从田从土表人所聚居的乡里，简化合并“裏”表“里面”；良田村舍推窗见暖灯为教学意境，书写依规范楷书。',
    '初见', '推窗', '暖屋', '成字', '写字', '词意', '余韵',
    '推开木格小窗',
    '傍晚的村落安安静静，方格水田与厚实泥土轻轻拥着一座白墙小舍。',
    '轻轻一点，推开小院的木格花窗，看看屋子里面藏着怎样的温暖。',
    '木窗敞开，澄黄灯光从屋里流淌到田埂上，整间屋里暖融融！',
    '上面是耕种的“田”，下面是居住的“土”，安家乡里，也指温暖的“里面”。',
    '里一共七笔：先写上面扁扁的日字四笔，第五笔一竖居中贯下，最后写两横稳稳托底。',
    '写好了！里，里面的里，家里的里。',
    '里面：藏在屋子或盒子当中的地方。',
    '家里：有亲人守候的温暖港湾。',
    '邻里：住在同一片乡土的好街坊。',
    '无论走到多远的地方，记忆里的家乡和屋里的灯光永远暖洋洋。',
    '轻点暮色乡野，升起暖暖灯火流萤',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'harvest');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 32 }, () => ({
      x: 340 + r() * 1720,
      y: 55 + r() * 320,
      rad: 1.0 + r() * 1.8,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261250,
    layout: {
      wide: { stage: { cx: 1200, cy: 585 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 640 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        window: { x: 1200, y: 485, z: 1.08 },
        warm: { x: 1200, y: 495, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        window: { x: 1200, y: 530, z: 1.06 },
        warm: { x: 1200, y: 540, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        winOpen: 0,
        warmGlow: 0.08,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeStars(5001),
        fireflies: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        winOpen: 0,
        warmGlow: 0.08,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeStars(5001),
        fireflies: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.fireflies.length - 1; i >= 0; i--) {
        const f = W.fireflies[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.ph += dt * 0.007;
        f.life -= dt / 2300;
        if (f.life <= 0) W.fireflies.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffebb0';
      g.lineWidth = 3.6;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      // Upper 田 gridded field
      g.moveTo(28, 17); g.lineTo(72, 17); g.lineTo(70, 50); g.lineTo(30, 50); g.closePath();
      g.moveTo(30, 33.5); g.lineTo(70, 33.5);
      // Central vertical piercing down into 土 earth
      g.moveTo(50, 17); g.lineTo(50, 82);
      // Lower 土 crossbars
      g.moveTo(31, 66); g.lineTo(69, 66);
      g.moveTo(15, 82); g.lineTo(85, 82);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;

      // 1. Peaceful twilight indigo-plum sky warming at dusk horizon
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#121829');
      sky.addColorStop(0.52, mixCol('#242c46', '#333654', W.warmGlow));
      sky.addColorStop(1, mixCol('#3c3548', '#5c4640', W.warmGlow));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      for (const s of W.stars) {
        const tw = ctx.flags.reduceMotion ? 0.65 : 0.35 + 0.65 * Math.sin(clock * 0.0022 + s.ph);
        g.fillStyle = `rgba(255,244,214,${(0.68 * tw).toFixed(3)})`;
        g.beginPath(); g.arc(s.x, s.y, s.rad, 0, TAU); g.fill();
      }

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Soft dusk horizon glow behind countryside hills
        const duskGlow = g.createRadialGradient(st.cx + 260, st.cy - 120, 30, st.cx + 260, st.cy - 120, 560);
        duskGlow.addColorStop(0, `rgba(246,195,88,${(0.18 + W.warmGlow * 0.16).toFixed(3)})`);
        duskGlow.addColorStop(1, 'rgba(246,195,88,0)');
        g.fillStyle = duskGlow;
        g.beginPath(); g.arc(st.cx + 260, st.cy - 120, 560, 0, TAU); g.fill();

        // Distant gentle village hills
        g.fillStyle = '#252f42';
        g.beginPath();
        g.moveTo(240, 620);
        g.quadraticCurveTo(690, 440, 1180, 535);
        g.quadraticCurveTo(1660, 420, 2160, 575);
        g.lineTo(2160, camera.bottomEdge(1080)); g.lineTo(240, camera.bottomEdge(1080)); g.closePath(); g.fill();

        // Warm ochre earth terrace ("土" base cradling the village home)
        g.fillStyle = mixCol('#38322b', '#4d4131', W.warmGlow);
        camera.fillGround(g, st.cy - 20);

        // Neat gridded paddy fields ("田") flanking the front courtyard in perspective
        const paddyCols = 4;
        const paddyRows = 2;
        const pTop = st.cy + 85;
        const pBot = st.cy + 335;
        for (let r = 0; r < paddyRows; r++) {
          const t0 = r / paddyRows;
          const t1 = (r + 1) / paddyRows;
          const y0 = lerp(pTop, pBot, t0);
          const y1 = lerp(pTop, pBot, t1);
          const halfW0 = lerp(520, 820, t0);
          const halfW1 = lerp(520, 820, t1);
          for (let c = 0; c < paddyCols; c++) {
            const u0 = (c / paddyCols) * 2 - 1;
            const u1 = ((c + 1) / paddyCols) * 2 - 1;
            const pad = 12;
            const x00 = st.cx + u0 * halfW0 + pad;
            const x10 = st.cx + u1 * halfW0 - pad;
            const x11 = st.cx + u1 * halfW1 - pad;
            const x01 = st.cx + u0 * halfW1 + pad;
            const centerLit = (c === 1 || c === 2) ? W.winOpen : W.winOpen * 0.45;
            g.fillStyle = mixCol('#294548', '#8c7d46', 0.22 + centerLit * 0.62);
            g.beginPath();
            g.moveTo(x00, y0 + 5);
            g.lineTo(x10, y0 + 5);
            g.lineTo(x11, y1 - 5);
            g.lineTo(x01, y1 - 5);
            g.closePath();
            g.fill();
            g.strokeStyle = mixCol('#574b38', '#967c52', W.warmGlow);
            g.lineWidth = 4;
            g.stroke();

            // Young rice shoots inside each paddy square
            g.strokeStyle = mixCol('#497d56', '#7ec26b', 0.35 + W.warmGlow * 0.5);
            g.lineWidth = 2.4;
            for (let sp = 1; sp <= 2; sp++) {
              const sx = lerp(x00, x10, sp / 3);
              const sy = lerp(y0, y1, 0.55);
              g.beginPath();
              g.moveTo(sx, sy + 6); g.lineTo(sx - 4, sy - 9);
              g.moveTo(sx, sy + 6); g.lineTo(sx + 4, sy - 8);
              g.stroke();
            }
          }
        }

        // Raised warm earth path ("土" vertical + cross-ridge) leading to the cottage
        g.fillStyle = mixCol('#5e4c39', '#8a6d49', W.warmGlow);
        g.beginPath();
        g.moveTo(st.cx - 46, st.cy + 40);
        g.lineTo(st.cx + 46, st.cy + 40);
        g.lineTo(st.cx + 95, st.cy + 365);
        g.lineTo(st.cx - 95, st.cy + 365);
        g.closePath();
        g.fill();
        g.fillRect(st.cx - 340, st.cy + 32, 680, 22);

        // Gentle chimney smoke curling from cottage roof
        for (let k = 0; k < 4; k++) {
          const cyc = ctx.flags.reduceMotion ? (k * 0.25) : ((clock * 0.00038 + k * 0.25) % 1);
          const sx = st.cx + 150 + Math.sin(cyc * TAU) * 16 + cyc * 24;
          const sy = st.cy - 265 - cyc * 95;
          g.fillStyle = `rgba(247,243,232,${((1 - cyc) * 0.26).toFixed(3)})`;
          g.beginPath(); g.arc(sx, sy, 12 + cyc * 16, 0, TAU); g.fill();
        }

        // Whitewashed village cottage nestled behind the fields
        const houseW = 420;
        const houseH = 225;
        const hx = st.cx - houseW / 2;
        const hy = st.cy - 185;

        // Chimney
        g.fillStyle = '#4a4e5c';
        g.fillRect(st.cx + 136, hy - 72, 28, 52);

        // Whitewashed wall & stone foundation
        g.fillStyle = mixCol('#ded9cc', '#f7f3e8', 0.35 + W.warmGlow * 0.65);
        g.fillRect(hx, hy, houseW, houseH);
        g.fillStyle = '#525059';
        g.fillRect(hx - 8, hy + houseH - 28, houseW + 16, 28);

        // Pitched dark-tile cottage roof with gentle upturned eaves
        g.fillStyle = '#282d3b';
        g.beginPath();
        g.moveTo(st.cx - 255, hy + 8);
        g.quadraticCurveTo(st.cx - 120, hy - 86, st.cx, hy - 98);
        g.quadraticCurveTo(st.cx + 120, hy - 86, st.cx + 255, hy + 8);
        g.closePath();
        g.fill();
        g.strokeStyle = mixCol('#696f82', '#f6c358', W.warmGlow * 0.55);
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(st.cx - 255, hy + 8);
        g.lineTo(st.cx + 255, hy + 8);
        g.stroke();

        // Cozy wooden window frame at center of the cottage
        const wx = st.cx - 78;
        const wy = hy + 42;
        const ww = 156;
        const wh = 114;

        // Warm golden light spilling out when window opens
        if (W.winOpen > 0.02) {
          const spill = g.createRadialGradient(st.cx, wy + wh * 0.5, 14, st.cx, wy + wh * 0.6, 320);
          spill.addColorStop(0, `rgba(255,222,130,${(0.75 * W.winOpen).toFixed(3)})`);
          spill.addColorStop(0.5, `rgba(246,195,88,${(0.28 * W.winOpen).toFixed(3)})`);
          spill.addColorStop(1, 'rgba(246,195,88,0)');
          g.fillStyle = spill;
          g.beginPath(); g.arc(st.cx, wy + wh * 0.6, 320, 0, TAU); g.fill();

          // Golden light trapezoid cast onto courtyard path
          g.fillStyle = `rgba(246,195,88,${(0.22 * W.winOpen).toFixed(3)})`;
          g.beginPath();
          g.moveTo(wx, hy + houseH);
          g.lineTo(wx + ww, hy + houseH);
          g.lineTo(st.cx + 150, st.cy + 160);
          g.lineTo(st.cx - 150, st.cy + 160);
          g.closePath();
          g.fill();
        }

        // Interior room visible inside window ("屋里")
        g.fillStyle = mixCol('#3b2d26', '#ffdf85', 0.18 + W.winOpen * 0.82);
        g.fillRect(wx, wy, ww, wh);

        // Hanging warm oil-lamp & teapot silhouette inside the room
        if (W.winOpen > 0.08) {
          g.save();
          g.globalAlpha = sceneVis * clamp(W.winOpen * 1.2);
          g.strokeStyle = '#8c5327';
          g.lineWidth = 2.5;
          g.beginPath(); g.moveTo(st.cx, wy); g.lineTo(st.cx, wy + 34); g.stroke();
          g.fillStyle = '#fff6cf';
          g.beginPath(); g.arc(st.cx, wy + 42, 16, 0, TAU); g.fill();
          g.fillStyle = '#c84b36';
          g.fillRect(st.cx - 14, wy + 28, 28, 6);
          // Small wooden table inside
          g.fillStyle = '#8c5327';
          g.fillRect(wx + 24, wy + wh - 22, ww - 48, 10);
          g.restore();
        }

        // Outer timber window casing
        g.strokeStyle = '#6b442b';
        g.lineWidth = 7;
        g.strokeRect(wx, wy, ww, wh);

        // Left & right wooden lattice shutters swinging outward
        const leafW = (ww / 2) * lerp(1, 0.28, W.winOpen);
        const skewY = W.winOpen * 12;
        // Left shutter
        g.fillStyle = '#7d4f32';
        g.beginPath();
        g.moveTo(wx, wy);
        g.lineTo(wx + (W.winOpen > 0.5 ? -leafW : leafW), wy - skewY);
        g.lineTo(wx + (W.winOpen > 0.5 ? -leafW : leafW), wy + wh + skewY);
        g.lineTo(wx, wy + wh);
        g.closePath();
        g.fill();
        g.strokeStyle = '#4f301d';
        g.lineWidth = 3;
        g.stroke();

        // Right shutter
        const rx = wx + ww;
        g.fillStyle = '#7d4f32';
        g.beginPath();
        g.moveTo(rx, wy);
        g.lineTo(rx + (W.winOpen > 0.5 ? leafW : -leafW), wy - skewY);
        g.lineTo(rx + (W.winOpen > 0.5 ? leafW : -leafW), wy + wh + skewY);
        g.lineTo(rx, wy + wh);
        g.closePath();
        g.fill();
        g.stroke();

        // Closed-state lattice bars on shutters before fully opened
        if (W.winOpen < 0.45) {
          g.strokeStyle = `rgba(246,195,88,${((0.45 - W.winOpen) * 0.9).toFixed(3)})`;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(wx + 12, wy + wh * 0.5); g.lineTo(wx + ww - 12, wy + wh * 0.5);
          g.moveTo(st.cx, wy + 10); g.lineTo(st.cx, wy + wh - 10);
          g.stroke();
        }

        // Interactive & ambient warm fireflies over the village fields
        if (W.winOpen > 0.3) {
          for (let i = 0; i < 5; i++) {
            const cyc = ctx.flags.reduceMotion ? 0.5 : ((clock * 0.00045 + i * 0.2) % 1);
            const fx = st.cx + (i - 2) * 195 + Math.sin(cyc * TAU + i) * 28;
            const fy = st.cy + 140 - cyc * 120;
            g.fillStyle = `rgba(255,235,176,${(Math.sin(cyc * Math.PI) * 0.85).toFixed(3)})`;
            g.beginPath(); g.arc(fx, fy, 4.2, 0, TAU); g.fill();
          }
        }

        for (const f of W.fireflies) {
          g.save();
          g.globalAlpha = clamp(f.life) * sceneVis;
          const fx = f.x + Math.sin(f.ph) * 10;
          const fy = f.y;
          const fg = g.createRadialGradient(fx, fy, 2, fx, fy, 24);
          fg.addColorStop(0, 'rgba(255,235,176,0.95)');
          fg.addColorStop(1, 'rgba(246,195,88,0)');
          g.fillStyle = fg;
          g.beginPath(); g.arc(fx, fy, 24, 0, TAU); g.fill();
          g.fillStyle = '#ffebb0';
          g.beginPath(); g.arc(fx, fy, 4.5, 0, TAU); g.fill();
          g.restore();
        }

        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Ancient "田 (gridded field) + 土 (earth foundation)" -> Kaishu "里"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          const opacity = ctx.flags.reduceMotion ? 1 : clamp(1 - W.kaiAlpha * 5);
          if (opacity > 0) this.drawSketch(g, W, opacity);
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#f7f3e8',
            ghostColor: 'rgba(246,195,88,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '里面', sub: '藏在屋子或盒子当中的地方', badge: '方位' },
          { word: '家里', sub: '有亲人守候的温暖港湾', badge: '港湾' },
          { word: '邻里', sub: '住在同一片乡土的好街坊', badge: '乡情' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(24,29,45,0.93)';
          g.strokeStyle = 'rgba(246,195,88,0.76)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#c84b36';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f7f3e8';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#f7f3e8';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f6c358';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(18,22,36,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '傍晚的村落安安静静，方格水田与厚实泥土轻轻拥着一座白墙小舍。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sWindow',
        label: '推窗',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('window', 800, tk));
          ctx.mode('interact');
          ctx.hint('推开木格小窗');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('推开木格小窗', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('推窗', '轻轻一点，推开小院的木格花窗，看看屋子里面藏着怎样的温暖。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.winOpen = ease.out(t);
            ctx.state.warmGlow = lerp(0.08, 1, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
        },
      },
      {
        id: 'sWarm',
        label: '暖屋',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('warm', 800, tk));
          await ctx.caption('暖屋', '木窗敞开，澄黄灯光从屋里流淌到田埂上，整间屋里暖融融！', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(720 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t;
            ctx.state.veil = t * 0.68;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '上面是耕种的“田”，下面是居住的“土”，安家乡里，也指温暖的“里面”。', tk);
          await RT.formGlyph(ctx, tk);
          if (ctx.flags.GLYPH_ONLY) return;
          await ctx.tween(320 * ctx.flags.motionScale, t => { ctx.state.kaiAlpha = 1 - t; }, tk);
        },
      },
      { id: 'sWrite', label: '写字' },
      {
        id: 'sWords',
        label: '词意',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('words', 700, tk));
          await ctx.tween(480 * ctx.flags.motionScale, t => {
            ctx.writeStage.boardAlpha = 1 - t;
            ctx.writeStage.glyphAlpha = 1 - t;
            ctx.writeStage.stampProgress = 1 - t;
            ctx.state.veil = lerp(0.68, 0.3, t);
          }, tk);
          const rows = [
            '里面：藏在屋子或盒子当中的地方。',
            '家里：有亲人守候的温暖港湾。',
            '邻里：住在同一片乡土的好街坊。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 2) % RT.PENTA.length], 0.09, 1.2);
            await ctx.tween(340 * ctx.flags.motionScale, t => { ctx.state.wordFade = t; }, tk);
            await ctx.caption('词意', rows[i], tk, 220);
            await ctx.captionDone(tk);
            await ctx.tween(240 * ctx.flags.motionScale, t => { ctx.state.wordFade = 1 - t; }, tk);
          }
          ctx.state.wordIdx = -1;
        },
      },
      {
        id: 'sFinale',
        label: '余韵',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('finale', 850, tk));
          await ctx.tween(800 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
            ctx.state.morphFade = 1 - t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点暮色乡野，升起暖暖灯火流萤');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 6; k++) {
              c.state.fireflies.push({
                x: ev.world.x + (c.rand() - 0.5) * 48,
                y: ev.world.y + (c.rand() - 0.5) * 28,
                vx: (c.rand() - 0.5) * 0.04,
                vy: -0.05 - c.rand() * 0.05,
                ph: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.07);
          };
          await ctx.caption('余韵', '无论走到多远的地方，记忆里的家乡和屋里的灯光永远暖洋洋。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
