// Top #27 Hanzi v2 Story: 就 (jiù) — 登高楼台，点亮成就
// Bespoke misty dawn vermilion high pavilion & golden lantern stairs on hanzi-runtime@2.0.0. Design card: hanzi/docs/top027_jiu.md.

export const meta = {
  id: 'jiu',
  glyph: '就',
  pinyin: 'jiù',
  title: '登高楼台，点亮成就',
  subtitle: '一步步登上晨雾里的高台楼阁，点亮屋檐金灯，俯瞰成就的风景。',
  tag: '汉字互动故事 · 常用第 27 字',
  meta: '十二笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '古字从京表高台，本义登高成就；登楼点灯为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_jiu.html',
  theme: {
    bg: '#132030',
    paper: '#eef3f8',
    accent: '#f0bd52',
    accentHi: '#ffe59b',
    cinnabar: '#8c3b2b',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sClimb', label: '登楼' },
    { id: 'sSummit', label: '登顶' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['点', '横', '竖', '横折', '横', '竖钩', '撇', '点', '横', '撇', '竖弯钩', '点'],
    introCaption: '就一共十二笔：先写左边的京字高台，再写右边的尤字。',
    doneCaption: '写好了！就，成就的就，就是的就。',
  },
  texts: [
    '登高楼台，点亮成就',
    '一步步登上晨雾里的高台楼阁，点亮屋檐金灯，俯瞰成就的风景。',
    '汉字互动故事 · 常用第 27 字',
    '十二笔规范描红 · 青砖拓片 · 建议开启声音',
    '古字从京表高台，本义登高成就；登楼点灯为教学情景，书写依规范楷书。',
    '初见', '登楼', '登顶', '成字', '写字', '词意', '余韵',
    '拾级登楼点灯',
    '烟青晨雾绕着云海中的朱漆高楼，石阶一路向上通往琉璃金顶。',
    '轻轻一点，拾级登上高台，逐层点亮飞檐金灯。',
    '三层灯火齐亮，晨光穿透云海，一步步努力终会收获高处的成就。',
    '左边是高台楼阁“京”，右边是趋步向前的“尤”，合起来就是登高成就的“就”。',
    '就一共十二笔：先写左边的京字高台，再写右边的尤字。',
    '写好了！就，成就的就，就是的就。',
    '成就：一步步爬上高台收获的硕果。',
    '就是：干脆笃定地认准答案。',
    '早就：提前一步准备妥当。',
    '只要肯踏出脚下的每一步，心中的高台就会在眼前点亮。',
    '轻点云海，放飞迎着晨光的金雀',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeClouds(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 12 }, (_, i) => ({
      x: 340 + i * 160 + (r() - 0.5) * 60,
      y: 660 + (r() - 0.5) * 110,
      rx: 110 + r() * 85,
      ry: 32 + r() * 22,
      sp: 0.008 + r() * 0.012,
    }));
  }

  return {
    ...meta,
    seed: 20261227,
    layout: {
      wide: { tower: { cx: 1200, baseY: 710 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { tower: { cx: 1200, baseY: 790 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        climb: { x: 1200, y: 475, z: 1.07 },
        summit: { x: 1200, y: 435, z: 1.03 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 480, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        climb: { x: 1200, y: 525, z: 1.06 },
        summit: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        climbT: 0,
        dawnGlow: 0.12,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        clouds: makeClouds(2701),
        birds: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        climbT: 0,
        dawnGlow: 0.12,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        clouds: makeClouds(2701),
        birds: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.birds.length - 1; i >= 0; i--) {
        const b = W.birds[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.wing += dt * 0.014;
        b.life -= dt / 2400;
        if (b.life <= 0) W.birds.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const tw = layout.tower;

      // 1. Misty dawn slate-indigo to warm gold sunrise sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#0d1826', '#1b2e44', W.dawnGlow));
      sky.addColorStop(0.58, mixCol('#1b2e42', '#4c5460', W.dawnGlow));
      sky.addColorStop(1, mixCol('#26384a', '#9c7246', W.dawnGlow));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Rising golden sunrise halo behind pavilion pinnacle
        const sunY = lerp(tw.baseY - 120, tw.baseY - 410, W.dawnGlow);
        const halo = g.createRadialGradient(tw.cx, sunY, 16, tw.cx, sunY, 360);
        halo.addColorStop(0, `rgba(255,229,155,${(0.18 + W.dawnGlow * 0.62).toFixed(3)})`);
        halo.addColorStop(0.5, `rgba(240,189,82,${(0.06 + W.dawnGlow * 0.24).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(240,189,82,0)');
        g.fillStyle = halo;
        g.beginPath(); g.arc(tw.cx, sunY, 360, 0, TAU); g.fill();

        // Distant misty mountain ridges
        g.fillStyle = '#182838';
        g.beginPath();
        g.moveTo(160, tw.baseY + 460);
        g.lineTo(160, tw.baseY + 20);
        g.quadraticCurveTo(640, tw.baseY - 140, 980, tw.baseY + 20);
        g.quadraticCurveTo(1380, tw.baseY - 170, 1780, tw.baseY - 10);
        g.lineTo(2240, tw.baseY + 80);
        g.lineTo(2240, tw.baseY + 460);
        g.closePath();
        g.fill();

        // Stone terrace foundation & climbing stairs
        g.fillStyle = '#475666';
        g.beginPath();
        g.moveTo(tw.cx - 330, tw.baseY + 280);
        g.lineTo(tw.cx - 210, tw.baseY - 30);
        g.lineTo(tw.cx + 210, tw.baseY - 30);
        g.lineTo(tw.cx + 330, tw.baseY + 280);
        g.closePath();
        g.fill();

        // Illuminated stone stair steps climbing toward the main door
        for (let s = 0; s < 6; s++) {
          const sy = tw.baseY + 95 - s * 22;
          const sw = 128 - s * 10;
          const lit = clamp(W.climbT * 6 - s);
          g.fillStyle = mixCol('#66778a', '#f0bd52', lit * 0.65);
          g.fillRect(tw.cx - sw / 2, sy, sw, 14);
        }

        // Three-tiered vermilion lacquer pavilion (京 high tower)
        const tiers = [
          { y: tw.baseY - 30, w: 300, h: 108, roofW: 390, litAt: 0.28 },
          { y: tw.baseY - 165, w: 230, h: 94, roofW: 315, litAt: 0.62 },
          { y: tw.baseY - 285, w: 162, h: 80, roofW: 245, litAt: 0.92 },
        ];
        for (const tr of tiers) {
          const lit = clamp((W.climbT - (tr.litAt - 0.28)) / 0.28);
          // Vermilion walls & pillars
          g.fillStyle = '#8c3b2b';
          g.fillRect(tw.cx - tr.w / 2, tr.y - tr.h, tr.w, tr.h);
          // Glowing central window
          g.fillStyle = mixCol('#2a1d24', '#ffe59b', lit);
          g.fillRect(tw.cx - tr.w * 0.24, tr.y - tr.h * 0.72, tr.w * 0.48, tr.h * 0.56);
          // Upward-curving glazed gold eaves
          g.fillStyle = mixCol('#5d4830', '#d9a441', 0.35 + lit * 0.65);
          g.beginPath();
          g.moveTo(tw.cx - tr.roofW / 2, tr.y - tr.h + 10);
          g.quadraticCurveTo(tw.cx - tr.w * 0.35, tr.y - tr.h - 20, tw.cx, tr.y - tr.h - 36);
          g.quadraticCurveTo(tw.cx + tr.w * 0.35, tr.y - tr.h - 20, tw.cx + tr.roofW / 2, tr.y - tr.h + 10);
          g.lineTo(tw.cx + tr.w / 2 + 12, tr.y - tr.h + 12);
          g.lineTo(tw.cx - tr.w / 2 - 12, tr.y - tr.h + 12);
          g.closePath();
          g.fill();

          // Hanging eaves lanterns on left and right tips
          for (const side of [-1, 1]) {
            const lx = tw.cx + side * (tr.roofW / 2 - 18);
            const ly = tr.y - tr.h + 26;
            if (lit > 0.05) {
              g.fillStyle = `rgba(255,224,132,${(0.45 * lit).toFixed(3)})`;
              g.beginPath(); g.arc(lx, ly, 24, 0, TAU); g.fill();
            }
            g.fillStyle = mixCol('#5c2b22', '#ffcf6e', lit);
            g.beginPath(); g.ellipse(lx, ly, 9, 13, 0, 0, TAU); g.fill();
          }
        }

        // Glazed golden spire pinnacle atop tier 3
        const spireLit = clamp((W.climbT - 0.78) / 0.22);
        const topY = tw.baseY - 402;
        g.fillStyle = '#f0bd52';
        g.beginPath();
        g.moveTo(tw.cx - 18, topY + 26);
        g.lineTo(tw.cx, topY - 26);
        g.lineTo(tw.cx + 18, topY + 26);
        g.closePath();
        g.fill();
        if (spireLit > 0.05) {
          g.fillStyle = `rgba(255,235,168,${(0.7 * spireLit).toFixed(3)})`;
          g.beginPath(); g.arc(tw.cx, topY - 12, 34 * spireLit, 0, TAU); g.fill();
        }

        // Drifting silver cloud sea across the base
        for (const cl of W.clouds) {
          const drift = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0005 * cl.sp * 60 + cl.x * 0.01) * 28;
          g.fillStyle = 'rgba(238,243,248,0.18)';
          g.beginPath(); g.ellipse(cl.x + drift, cl.y, cl.rx, cl.ry, 0, 0, TAU); g.fill();
        }

        // Golden dawn sparrows in finale
        for (const b of W.birds) {
          const flap = Math.sin(b.wing) * 9;
          g.strokeStyle = `rgba(255,229,155,${clamp(b.life).toFixed(3)})`;
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(b.x - 14, b.y + flap);
          g.quadraticCurveTo(b.x - 4, b.y - 6, b.x, b.y);
          g.quadraticCurveTo(b.x + 4, b.y - 6, b.x + 14, b.y + flap);
          g.stroke();
        }
        g.restore();
      }

      // sGlyph: Schematic "京 (high tower) + 尤" -> Kaishu "就"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#ffe59b';
          g.lineWidth = 3.4;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          // Left: 京 (pointed roof, tower window, central pillar & steps)
          g.moveTo(30, 14); g.lineTo(14, 28); g.lineTo(46, 28); g.closePath();
          g.rect(19, 34, 22, 18);
          g.moveTo(30, 52); g.lineTo(30, 84);
          g.moveTo(20, 62); g.lineTo(14, 74);
          g.moveTo(40, 62); g.lineTo(46, 74);
          // Right: 尤 (figure stepping up toward summit)
          g.moveTo(54, 34); g.lineTo(86, 34);
          g.moveTo(70, 18); g.quadraticCurveTo(68, 56, 52, 82);
          g.moveTo(71, 46); g.lineTo(71, 78); g.quadraticCurveTo(72, 84, 86, 84);
          g.moveTo(81, 20); g.lineTo(86, 26);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#eef3f8',
            ghostColor: 'rgba(240,189,82,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '成就', sub: '一步步爬上高台收获的硕果', badge: '硕果' },
          { word: '就是', sub: '干脆笃定地认准答案', badge: '笃定' },
          { word: '早就', sub: '提前一步准备妥当', badge: '提前' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(19,32,48,0.92)';
          g.strokeStyle = 'rgba(240,189,82,0.72)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#8c3b2b';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#ffe59b';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#eef3f8';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f0bd52';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(15,26,40,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '烟青晨雾绕着云海中的朱漆高楼，石阶一路向上通往琉璃金顶。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sClimb',
        label: '登楼',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('climb', 800, tk));
          ctx.mode('interact');
          ctx.hint('拾级登楼点灯');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('拾级登楼点灯', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.G4, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('登楼', '轻轻一点，拾级登上高台，逐层点亮飞檐金灯。', tk, 120);
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.climbT = ease.out(t);
            ctx.state.dawnGlow = lerp(0.12, 1, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
        },
      },
      {
        id: 'sSummit',
        label: '登顶',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('summit', 800, tk));
          await ctx.caption('登顶', '三层灯火齐亮，晨光穿透云海，一步步努力终会收获高处的成就。', tk);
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
          await ctx.caption('成字', '左边是高台楼阁“京”，右边是趋步向前的“尤”，合起来就是登高成就的“就”。', tk);
          await ctx.tween(1020 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.72);
          }, tk);
          await ctx.captionDone(tk);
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
            '成就：一步步爬上高台收获的硕果。',
            '就是：干脆笃定地认准答案。',
            '早就：提前一步准备妥当。',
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
          ctx.hint('轻点云海，放飞迎着晨光的金雀');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.birds.push({
                x: ev.world.x + (c.rand() - 0.5) * 34,
                y: ev.world.y + (c.rand() - 0.5) * 24,
                vx: (c.rand() > 0.5 ? 1 : -1) * (0.09 + c.rand() * 0.08),
                vy: -0.06 - c.rand() * 0.06,
                wing: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 3], 0.07);
          };
          await ctx.caption('余韵', '只要肯踏出脚下的每一步，心中的高台就会在眼前点亮。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
