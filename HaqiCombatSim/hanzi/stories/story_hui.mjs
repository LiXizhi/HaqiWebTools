// Top #29 Hanzi v2 Story: 会 (huì) — 揭笼聚气，围炉相会
// Bespoke cozy winter tea-house bamboo steamer lifting lid & rising steam clouds on hanzi-runtime@2.0.0. Design card: hanzi/docs/top029_hui.md.

export const meta = {
  id: 'hui',
  glyph: '会',
  pinyin: 'huì',
  title: '揭笼聚气，围炉相会',
  subtitle: '冬日清晨揭开竹蒸笼，香喷喷的热气云朵升起，朋友围坐相“会”。',
  tag: '汉字互动故事 · 常用第 29 字',
  meta: '六笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '繁体古字象蒸具相合表聚合，简体作人下云；揭笼聚气为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_hui.html',
  theme: {
    bg: '#1f2429',
    paper: '#f8f6f0',
    accent: '#eb7342',
    accentHi: '#ffc299',
    cinnabar: '#c4462c',
    ink: '#1e1c1a',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sLift', label: '揭笼' },
    { id: 'sGather', label: '相聚' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '捺', '横', '横', '撇折', '点'],
    introCaption: '会一共六笔：先写上面舒展的人字头，再写下面的云字。',
    doneCaption: '写好了！会，学会的会，开会的会。',
  },
  texts: [
    '揭笼聚气，围炉相会',
    '冬日清晨揭开竹蒸笼，香喷喷的热气云朵升起，朋友围坐相“会”。',
    '汉字互动故事 · 常用第 29 字',
    '六笔规范描红 · 宣纸米字格 · 建议开启声音',
    '繁体古字象蒸具相合表聚合，简体作人下云；揭笼聚气为教学联想，书写依规范楷书。',
    '初见', '揭笼', '相聚', '成字', '写字', '词意', '余韵',
    '揭开暖暖竹蒸笼',
    '冬日清晨的暖瓦茶肆里，竹蒸笼正冒着细细热气，茶杯排在木桌旁。',
    '轻轻一点，揭开编织的竹蒸笼盖，让香甜的白气云朵升起来。',
    '热腾腾的白云聚在一起，朋友循着暖香围坐相会，屋里顿时融融暖暖。',
    '上面像合拢的盖顶“人”，下面像升腾聚合的“云”，合起来就是相会与学会的“会”。',
    '会一共六笔：先写上面舒展的人字头，再写下面的云字。',
    '写好了！会，学会的会，开会的会。',
    '学会：把新本领装进脑袋瓜里。',
    '开会：大家聚在一起商量好主意。',
    '一会儿：转眼很快就能办好的短时光。',
    '聚起好奇心和好朋友，很多本领你很快就会学会！',
    '轻点竹蒸笼，冒出暖暖蒸气小云朵',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeAmbientSteam(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 14 }, (_, i) => ({
      ox: (r() - 0.5) * 160,
      ph: i * 0.48 + r(),
      rad: 24 + r() * 28,
      sp: 0.7 + r() * 0.5,
    }));
  }

  return {
    ...meta,
    seed: 20261229,
    layout: {
      wide: { pot: { cx: 1200, cy: 610 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { pot: { cx: 1200, cy: 660 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        lift: { x: 1200, y: 485, z: 1.07 },
        gather: { x: 1200, y: 465, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 555, z: 1.0 },
        lift: { x: 1200, y: 535, z: 1.06 },
        gather: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        lidLift: 0,
        warmth: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steam: makeAmbientSteam(2901),
        puffs: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        lidLift: 0,
        warmth: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steam: makeAmbientSteam(2901),
        puffs: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.puffs.length - 1; i >= 0; i--) {
        const pf = W.puffs[i];
        pf.x += pf.vx * dt;
        pf.y += pf.vy * dt;
        pf.r += dt * 0.015;
        pf.life -= dt / 1900;
        if (pf.life <= 0) W.puffs.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const pt = layout.pot;

      // 1. Cozy slate-tile morning tea house interior
      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, '#181d22');
      bg.addColorStop(0.6, mixCol('#242a31', '#3b2c26', W.warmth));
      bg.addColorStop(1, '#261e1a');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Warm lattice wooden window glowing softly behind counter
        const winX = pt.cx - 340;
        const winY = pt.cy - 410;
        g.fillStyle = mixCol('#2f373f', '#5e4332', W.warmth);
        g.fillRect(winX, winY, 680, 290);
        g.strokeStyle = '#6f513b';
        g.lineWidth = 8;
        g.strokeRect(winX, winY, 680, 290);
        g.lineWidth = 4;
        for (let wx = winX + 136; wx < winX + 680; wx += 136) {
          g.beginPath(); g.moveTo(wx, winY); g.lineTo(wx, winY + 290); g.stroke();
        }
        g.beginPath(); g.moveTo(winX, winY + 145); g.lineTo(winX + 680, winY + 145); g.stroke();

        // Warm orange hearth glow radiating around steamer
        const glow = g.createRadialGradient(pt.cx, pt.cy - 40, 20, pt.cx, pt.cy - 40, 380);
        glow.addColorStop(0, `rgba(235,115,66,${(0.18 + W.warmth * 0.34).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(235,115,66,0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(pt.cx, pt.cy - 40, 380, 0, TAU); g.fill();

        // Wooden tea counter tabletop
        g.fillStyle = '#4f3526';
        g.fillRect(360, pt.cy + 85, 1680, 290);
        g.fillStyle = '#6b4933';
        g.fillRect(360, pt.cy + 75, 1680, 18);

        // Two porcelain tea cups beside the bamboo steamer
        for (const cxOff of [-285, 285]) {
          const tx = pt.cx + cxOff;
          const ty = pt.cy + 65;
          g.fillStyle = '#f2ede2';
          g.beginPath();
          g.moveTo(tx - 32, ty - 28);
          g.lineTo(tx + 32, ty - 28);
          g.quadraticCurveTo(tx + 26, ty + 14, tx, ty + 14);
          g.quadraticCurveTo(tx - 26, ty + 14, tx - 32, ty - 28);
          g.closePath();
          g.fill();
          g.fillStyle = '#c88044';
          g.beginPath(); g.ellipse(tx, ty - 26, 26, 6, 0, 0, TAU); g.fill();
        }

        // Terracotta stove base
        g.fillStyle = '#b44f32';
        g.fillRect(pt.cx - 148, pt.cy + 14, 296, 68);
        g.fillStyle = '#f59e4d';
        g.beginPath(); g.ellipse(pt.cx, pt.cy + 56, 38, 16, 0, 0, TAU); g.fill();

        // Rising billowy ivory steam clouds (gathering underneath lifted lid!)
        const steamAmt = clamp(0.12 + W.lidLift * 0.88);
        for (const st of W.steam) {
          const cycle = ctx.flags.reduceMotion ? 0.45 : ((clock * 0.00045 * st.sp + st.ph) % 1);
          const sx = pt.cx + st.ox * (0.55 + cycle * 0.65);
          const sy = pt.cy - 40 - cycle * (110 + W.lidLift * 185);
          const sr = st.rad * (0.65 + cycle * 0.65) * (0.65 + W.lidLift * 0.55);
          const a = Math.sin(cycle * Math.PI) * 0.68 * steamAmt;
          g.fillStyle = `rgba(248,246,240,${a.toFixed(3)})`;
          g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
        }

        // Woven bamboo steamer basket
        g.fillStyle = '#d9ad62';
        g.fillRect(pt.cx - 160, pt.cy - 68, 320, 86);
        g.strokeStyle = '#9f7534';
        g.lineWidth = 4;
        g.strokeRect(pt.cx - 160, pt.cy - 68, 320, 86);
        // Horizontal woven bamboo bands
        for (const by of [pt.cy - 40, pt.cy - 12]) {
          g.beginPath(); g.moveTo(pt.cx - 160, by); g.lineTo(pt.cx + 160, by); g.stroke();
        }

        // Steamed fluffy buns peeking out when lid rises
        if (W.lidLift > 0.08) {
          g.fillStyle = '#fbf7ec';
          for (const bx of [-78, 0, 78]) {
            g.beginPath(); g.arc(pt.cx + bx, pt.cy - 68, 38, Math.PI, 0); g.fill();
          }
        }

        // Conical woven bamboo lid (lifts straight up & hovers like the top "人" roof!)
        const liftY = lerp(0, -172, ease.out(W.lidLift));
        g.save();
        g.translate(pt.cx, pt.cy - 68 + liftY);
        g.fillStyle = '#e2ba72';
        g.beginPath();
        g.moveTo(-174, 0);
        g.quadraticCurveTo(0, -118, 174, 0);
        g.closePath();
        g.fill();
        g.strokeStyle = '#9f7534';
        g.lineWidth = 4;
        g.stroke();
        // Lid top handle arch
        g.beginPath();
        g.arc(0, -64, 24, Math.PI, 0);
        g.stroke();
        g.restore();

        // Interactive finale steam cloud puffs
        for (const pf of W.puffs) {
          g.fillStyle = `rgba(248,246,240,${(0.74 * clamp(pf.life)).toFixed(3)})`;
          g.beginPath(); g.arc(pf.x, pf.y, pf.r, 0, TAU); g.fill();
        }
        g.restore();
      }

      // sGlyph: Conical lid "人" over gathered steam "云" -> Kaishu "会"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#ffc299';
          g.lineWidth = 3.6;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          // Conical lid roof 人
          g.moveTo(50, 14); g.quadraticCurveTo(36, 36, 16, 48);
          g.moveTo(50, 14); g.quadraticCurveTo(64, 36, 84, 48);
          // Rising gathered steam cloud 云
          g.moveTo(32, 48); g.lineTo(68, 48);
          g.moveTo(22, 60); g.lineTo(78, 60);
          g.moveTo(46, 60); g.lineTo(30, 80); g.lineTo(68, 76);
          g.moveTo(62, 68); g.lineTo(74, 82);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#f8f6f0',
            ghostColor: 'rgba(235,115,66,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '学会', sub: '把新本领装进脑袋瓜里', badge: '本领' },
          { word: '开会', sub: '大家聚在一起商量好主意', badge: '相聚' },
          { word: '一会儿', sub: '转眼很快就能办好的短时光', badge: '片刻' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(30,34,39,0.92)';
          g.strokeStyle = 'rgba(217,173,98,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#eb7342';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f8f6f0';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#f8f6f0';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#d9ad62';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(26,30,35,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.07);
          await ctx.caption('初见', '冬日清晨的暖瓦茶肆里，竹蒸笼正冒着细细热气，茶杯排在木桌旁。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sLift',
        label: '揭笼',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('lift', 800, tk));
          ctx.mode('interact');
          ctx.hint('揭开暖暖竹蒸笼');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('揭开暖暖竹蒸笼', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.G4, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('揭笼', '轻轻一点，揭开编织的竹蒸笼盖，让香甜的白气云朵升起来。', tk, 120);
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.lidLift = ease.out(t);
            ctx.state.warmth = lerp(0.2, 1, t);
          }, tk);
        },
      },
      {
        id: 'sGather',
        label: '相聚',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('gather', 800, tk));
          await ctx.caption('相聚', '热腾腾的白云聚在一起，朋友循着暖香围坐相会，屋里顿时融融暖暖。', tk);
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
          await ctx.caption('成字', '上面像合拢的盖顶“人”，下面像升腾聚合的“云”，合起来就是相会与学会的“会”。', tk);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.7);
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
            '学会：把新本领装进脑袋瓜里。',
            '开会：大家聚在一起商量好主意。',
            '一会儿：转眼很快就能办好的短时光。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 1) % RT.PENTA.length], 0.09, 1.2);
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
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点竹蒸笼，冒出暖暖蒸气小云朵');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 6; k++) {
              c.state.puffs.push({
                x: ev.world.x + (c.rand() - 0.5) * 44,
                y: ev.world.y + (c.rand() - 0.5) * 24,
                vx: (c.rand() - 0.5) * 0.04,
                vy: -0.05 - c.rand() * 0.06,
                r: 16 + c.rand() * 14,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.07);
          };
          await ctx.caption('余韵', '聚起好奇心和好朋友，很多本领你很快就会学会！', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
