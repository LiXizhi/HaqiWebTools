// Top #30 Hanzi v2 Story: 可 (kě) — 谷夜欢歌，灯火赞可
// Bespoke pine-green mountain valley night lantern singing stage & musical notes on hanzi-runtime@2.0.0. Design card: hanzi/docs/top030_ke.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'ke',
  glyph: '可',
  pinyin: 'kě',
  title: '谷夜欢歌，灯火赞可',
  subtitle: '在山谷红灯歌台放声一唱，满谷灯火亮起，齐声点头说“可以”！',
  tag: '汉字互动故事 · 常用第 30 字',
  meta: '五笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古字从口与舒气之形，本义放歌称许；山谷灯台欢歌为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_ke.html',
  theme: {
    bg: '#0f2124',
    paper: '#f7f5eb',
    accent: '#ffd975',
    accentHi: '#fff0bd',
    cinnabar: '#e36852',
    ink: '#1a2220',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sSing', label: '放歌' },
    { id: 'sEcho', label: '赞许' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横', '竖', '横折', '横', '竖钩'],
    introCaption: '可一共五笔：先写长横，再写中间的小口，最后一笔写挺拔的竖钩。',
    doneCaption: '写好了！可，可以的可，可爱的可。',
  },
  texts: [
    '谷夜欢歌，灯火赞可',
    '在山谷红灯歌台放声一唱，满谷灯火亮起，齐声点头说“可以”！',
    '汉字互动故事 · 常用第 30 字',
    '五笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古字从口与舒气之形，本义放歌称许；山谷灯台欢歌为教学情景，书写依规范楷书。',
    '初见', '放歌', '赞许', '成字', '写字', '词意', '余韵',
    '放声唱响五音',
    '松青山谷挂着圆圆银月，木歌台旁一串串珊瑚红灯正安静候着歌声。',
    '轻轻一点，在歌台放声唱出清脆五音，唤醒整座山谷的灯火。',
    '金色音符随夜风飘荡，山谷灯笼一盏盏亮起点头，仿佛齐声称赞“可以”！',
    '古字画着张口舒气歌唱的样子，后来引申为赞许与同意的“可”。',
    '可一共五笔：先写长横，再写中间的小口，最后一笔写挺拔的竖钩。',
    '写好了！可，可以的可，可爱的可。',
    '可以：点头答应，放心大胆去试试。',
    '可爱：让人一眼就心生欢喜的模样。',
    '可是：轻轻转个弯，说出新想法。',
    '勇敢唱出心里的歌，你会听见世界温柔回应你一句“可以”！',
    '轻点星夜，奏出欢快的金色音符',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'night');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeLanterns() {
    return [
      { x: 640, y: 465, at: 0.15 },
      { x: 785, y: 420, at: 0.28 },
      { x: 935, y: 395, at: 0.40 },
      { x: 1465, y: 395, at: 0.52 },
      { x: 1615, y: 420, at: 0.65 },
      { x: 1760, y: 465, at: 0.78 },
    ];
  }

  function makeStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 36 }, () => ({
      x: 340 + r() * 1720,
      y: 60 + r() * 440,
      rad: 1.1 + r() * 1.9,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261230,
    layout: {
      wide: { stage: { cx: 1200, cy: 590 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 645 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        sing: { x: 1200, y: 495, z: 1.07 },
        echo: { x: 1200, y: 480, z: 1.01 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        sing: { x: 1200, y: 540, z: 1.06 },
        echo: { x: 1200, y: 530, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        songWave: 0,
        valleyLit: 0.1,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        lanterns: makeLanterns(),
        stars: makeStars(3001),
        notes: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        songWave: 0,
        valleyLit: 0.1,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        lanterns: makeLanterns(),
        stars: makeStars(3001),
        notes: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.notes.length - 1; i >= 0; i--) {
        const nt = W.notes[i];
        nt.x += nt.vx * dt;
        nt.y += nt.vy * dt;
        nt.ph += dt * 0.008;
        nt.life -= dt / 2100;
        if (nt.life <= 0) W.notes.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#fff0bd';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      // Arching breath/melody frame 丂
      g.moveTo(16, 22); g.lineTo(84, 22);
      g.moveTo(72, 22); g.lineTo(72, 82); g.quadraticCurveTo(72, 88, 58, 82);
      // Singing mouth 口 tucked inside
      g.moveTo(26, 42); g.lineTo(52, 42); g.lineTo(50, 62); g.quadraticCurveTo(39, 68, 28, 62); g.closePath();
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;

      // 1. Pine-green starlit mountain valley night sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#091518');
      sky.addColorStop(0.55, mixCol('#102528', '#1a3a3d', W.valleyLit));
      sky.addColorStop(1, '#122a2a');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      for (const s of W.stars) {
        const tw = ctx.flags.reduceMotion ? 0.65 : 0.35 + 0.65 * Math.sin(clock * 0.0024 + s.ph);
        g.fillStyle = `rgba(247,245,235,${(0.7 * tw).toFixed(3)})`;
        g.beginPath(); g.arc(s.x, s.y, s.rad, 0, TAU); g.fill();
      }

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Luminous silver full moon
        const moonX = st.cx - 320;
        const moonY = st.cy - 375;
        const mGlow = g.createRadialGradient(moonX, moonY, 18, moonX, moonY, 175);
        mGlow.addColorStop(0, 'rgba(247,245,235,0.6)');
        mGlow.addColorStop(1, 'rgba(247,245,235,0)');
        g.fillStyle = mGlow;
        g.beginPath(); g.arc(moonX, moonY, 175, 0, TAU); g.fill();
        g.fillStyle = '#f7f5eb';
        g.beginPath(); g.arc(moonX, moonY, 44, 0, TAU); g.fill();

        // Layered pine-green valley silhouettes
        g.fillStyle = '#143132';
        g.beginPath();
        g.moveTo(260, camera.bottomEdge(1080));
        g.quadraticCurveTo(680, 480, 1200, 620);
        g.quadraticCurveTo(1720, 480, 2140, 620);
        g.lineTo(2140, camera.bottomEdge(1080)); g.closePath(); g.fill();

        g.fillStyle = '#1b3e3b';
        g.beginPath();
        g.moveTo(260, 740);
        g.quadraticCurveTo(1200, 625, 2140, 740);
        g.lineTo(2140, camera.bottomEdge(1080)); g.lineTo(260, camera.bottomEdge(1080)); g.closePath(); g.fill();

        // Acoustic golden sound wave ripples radiating from the singing stage
        if (W.songWave > 0.02) {
          for (let rIdx = 0; rIdx < 3; rIdx++) {
            const p = clamp(W.songWave * 1.3 - rIdx * 0.24);
            if (p <= 0) continue;
            const rad = 60 + p * 540;
            g.strokeStyle = `rgba(255,217,117,${((1 - p * 0.72) * 0.62).toFixed(3)})`;
            g.lineWidth = 4 - p * 2;
            g.beginPath(); g.arc(st.cx, st.cy - 40, rad, 0, TAU); g.stroke();
          }
        }

        // Lantern cords & coral-red nodding valley lanterns
        g.strokeStyle = 'rgba(247,245,235,0.28)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(560, 495);
        g.quadraticCurveTo(960, 360, st.cx - 120, st.cy - 175);
        g.moveTo(st.cx + 120, st.cy - 175);
        g.quadraticCurveTo(1440, 360, 1840, 495);
        g.stroke();

        for (const lt of W.lanterns) {
          const lit = clamp((W.songWave - lt.at) / 0.22);
          const nod = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.005 + lt.x * 0.01) * (2 + lit * 8);
          const lx = lt.x;
          const ly = lt.y + nod;
          if (lit > 0.05) {
            const lg = g.createRadialGradient(lx, ly, 6, lx, ly, 68);
            lg.addColorStop(0, `rgba(255,217,117,${(0.58 * lit).toFixed(3)})`);
            lg.addColorStop(1, 'rgba(227,104,82,0)');
            g.fillStyle = lg;
            g.beginPath(); g.arc(lx, ly, 68, 0, TAU); g.fill();
          }
          g.fillStyle = mixCol('#5c342f', '#e36852', 0.35 + lit * 0.65);
          g.beginPath(); g.ellipse(lx, ly, 22, 28, 0, 0, TAU); g.fill();
          g.fillStyle = mixCol('#8d694f', '#ffd975', lit);
          g.fillRect(lx - 11, ly - 31, 22, 6);
          g.fillRect(lx - 11, ly + 25, 22, 6);
        }

        // Wooden valley singing pavilion stage at center
        g.fillStyle = '#473026';
        g.fillRect(st.cx - 165, st.cy + 36, 330, 34);
        g.fillStyle = '#5e3d2d';
        g.fillRect(st.cx - 124, st.cy - 155, 16, 195);
        g.fillRect(st.cx + 108, st.cy - 155, 16, 195);
        // Sweeping stage canopy roof
        g.fillStyle = '#244743';
        g.beginPath();
        g.moveTo(st.cx - 195, st.cy - 148);
        g.quadraticCurveTo(st.cx, st.cy - 228, st.cx + 195, st.cy - 148);
        g.closePath();
        g.fill();
        g.strokeStyle = '#ffd975';
        g.lineWidth = 3;
        g.stroke();

        // Warm stage centerpiece lantern & singing silhouette
        const stageGlow = g.createRadialGradient(st.cx, st.cy - 30, 10, st.cx, st.cy - 30, 180);
        stageGlow.addColorStop(0, `rgba(255,217,117,${(0.24 + W.valleyLit * 0.42).toFixed(3)})`);
        stageGlow.addColorStop(1, 'rgba(255,217,117,0)');
        g.fillStyle = stageGlow;
        g.beginPath(); g.arc(st.cx, st.cy - 30, 180, 0, TAU); g.fill();

        // Singer figure raising arms joyfully on stage
        const bounce = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.005) * (W.valleyLit * 6);
        g.fillStyle = '#f7f5eb';
        g.beginPath(); g.arc(st.cx, st.cy - 78 + bounce, 22, 0, TAU); g.fill();
        g.fillStyle = '#e36852';
        g.beginPath();
        g.moveTo(st.cx - 26, st.cy - 52 + bounce);
        g.lineTo(st.cx + 26, st.cy - 52 + bounce);
        g.lineTo(st.cx + 38, st.cy + 36);
        g.lineTo(st.cx - 38, st.cy + 36);
        g.closePath();
        g.fill();

        // Floating golden musical notes (ambient after singing + interactive)
        if (W.songWave > 0.2) {
          for (let n = 0; n < 4; n++) {
            const cyc = ctx.flags.reduceMotion ? 0.5 : ((clock * 0.00055 + n * 0.25) % 1);
            const nx = st.cx + Math.sin(cyc * TAU + n) * 140;
            const ny = st.cy - 90 - cyc * 170;
            g.save();
            g.globalAlpha = Math.sin(cyc * Math.PI) * sceneVis;
            g.fillStyle = '#ffd975';
            g.strokeStyle = '#ffd975';
            g.lineWidth = 3;
            g.beginPath(); g.ellipse(nx, ny, 9, 7, -0.35, 0, TAU); g.fill();
            g.beginPath(); g.moveTo(nx + 7, ny); g.lineTo(nx + 7, ny - 26); g.lineTo(nx + 20, ny - 20); g.stroke();
            g.restore();
          }
        }

        for (const nt of W.notes) {
          g.save();
          g.globalAlpha = clamp(nt.life) * sceneVis;
          const x = nt.x + Math.sin(nt.ph) * 10;
          const y = nt.y;
          g.fillStyle = '#ffd975';
          g.strokeStyle = '#ffd975';
          g.lineWidth = 3.2;
          g.beginPath(); g.ellipse(x, y, 10, 7, -0.35, 0, TAU); g.fill();
          g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 8, y - 28); g.lineTo(x + 22, y - 22); g.stroke();
          g.restore();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Ancient "口 + 丂 (curving breath/melody)" -> Kaishu "可"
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
            inkColor: '#f7f5eb',
            ghostColor: 'rgba(255,217,117,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '可以', sub: '点头答应放心大胆去试试', badge: '赞许' },
          { word: '可爱', sub: '让人一眼就心生欢喜的模样', badge: '欢喜' },
          { word: '可是', sub: '轻轻转个弯说出新想法', badge: '转折' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(15,33,36,0.92)';
          g.strokeStyle = 'rgba(255,217,117,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#e36852';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f7f5eb';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#f7f5eb';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ffd975';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,28,30,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '松青山谷挂着圆圆银月，木歌台旁一串串珊瑚红灯正安静候着歌声。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sSing',
        label: '放歌',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('sing', 800, tk));
          ctx.mode('interact');
          ctx.hint('放声唱响五音');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('放声唱响五音', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.C5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('放歌', '轻轻一点，在歌台放声唱出清脆五音，唤醒整座山谷的灯火。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.songWave = ease.out(t);
            ctx.state.valleyLit = lerp(0.1, 1, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
        },
      },
      {
        id: 'sEcho',
        label: '赞许',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('echo', 800, tk));
          await ctx.caption('赞许', '金色音符随夜风飘荡，山谷灯笼一盏盏亮起点头，仿佛齐声称赞“可以”！', tk);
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
          await ctx.caption('成字', '古字画着张口舒气歌唱的样子，后来引申为赞许与同意的“可”。', tk);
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
            '可以：点头答应，放心大胆去试试。',
            '可爱：让人一眼就心生欢喜的模样。',
            '可是：轻轻转个弯，说出新想法。',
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
          ctx.hint('轻点星夜，奏出欢快的金色音符');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.notes.push({
                x: ev.world.x + (c.rand() - 0.5) * 40,
                y: ev.world.y + (c.rand() - 0.5) * 20,
                vx: (c.rand() - 0.5) * 0.05,
                vy: -0.06 - c.rand() * 0.06,
                ph: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '勇敢唱出心里的歌，你会听见世界温柔回应你一句“可以”！', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
