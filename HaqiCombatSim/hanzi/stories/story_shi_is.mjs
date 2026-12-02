// Top #3 Hanzi v2 Story: 是 (shì) — 日正中天，校准光影
// Bespoke Han-dynasty bronze sundial terrace world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top003_shi_is.md.

export const meta = {
  id: 'shi_is',
  glyph: '是',
  pinyin: 'shì',
  title: '日正中天，校准光影',
  subtitle: '正午阳光笔直落下，把斜影拨正，心里就清清楚楚。',
  tag: '汉字互动故事 · 常用第 3 字',
  meta: '九笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '小篆从日从正，本义为直、正；日晷校准为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_shi_is.html',
  theme: {
    bg: '#0c1b24',
    paper: '#eef6f4',
    accent: '#f7c957',
    accentHi: '#fff2c2',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sAlign', label: '校准' },
    { id: 'sNoon', label: '朗照' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['竖', '横折', '横', '横', '横', '竖', '横', '撇', '捺'],
    introCaption: '是一共九笔：先写上面的日，再写一长横和底下的步子。',
    doneCaption: '写好了！是，是非的是，是的的是。',
  },
  texts: [
    '日正中天，校准光影',
    '正午阳光笔直落下，把斜影拨正，心里就清清楚楚。',
    '汉字互动故事 · 常用第 3 字',
    '九笔规范描红 · 青砖拓片 · 建议开启声音',
    '小篆从日从正，本义为直、正；日晷校准为教学联想，书写依规范楷书。',
    '初见', '校准', '朗照', '成字', '写字', '词意', '余韵',
    '拨正日晷',
    '日晷歪了一点，阳光落下的影子也偏了方向。',
    '轻轻把指针拨回正中，让阳光笔直照下来。',
    '日在正中，影子笔直，对与错一眼就看得清。',
    '上面是明亮的日，下面走得端正，合起来就是“是”。',
    '是一共九笔：先写上面的日，再写一长横和底下的步子。',
    '写好了！是，是非的是，是的的是。',
    '是非：像阳光照出直影，分清什么是对、什么是错。',
    '是的：看清了、想明白了，就大方点头说“是的”。',
    '实事求是：不凭空猜想，照着真实的样子找答案。',
    '像正午的阳光一样坦荡，心里永远亮堂堂。',
    '轻点石盘，转动阳光看影子归正',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261203,
    layout: {
      wide: {
        sun: { x: 1200, y: 215, r: 54 },
        dial: { cx: 1200, cy: 590, rx: 280, ry: 112 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        sun: { x: 1200, y: 245, r: 50 },
        dial: { cx: 1200, cy: 675, rx: 230, ry: 100 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        align: { x: 1200, y: 520, z: 1.06 },
        noon: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        align: { x: 1200, y: 560, z: 1.04 },
        noon: { x: 1200, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        tilt: 0.62, // radians off meridian; 0 = perfectly upright noon
        noonGlow: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        chimes: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        tilt: 0.62,
        noonGlow: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        chimes: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.chimes.length - 1; i >= 0; i--) {
        W.chimes[i].t += dt * 0.0014;
        if (W.chimes[i].t >= 1) W.chimes.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const sun = layout.sun;
      const dial = layout.dial;
      const aligned = clamp(1 - Math.abs(W.tilt) / 0.62);

      // 1. Celadon-indigo observatory sky warming to noon radiance
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#0a1822', '#173e54', W.noonGlow));
      sky.addColorStop(0.6, mixCol('#162f3e', '#2a5f6d', W.noonGlow));
      sky.addColorStop(1, mixCol('#10232e', '#1c404b', W.noonGlow));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Observatory stone pillars & terrace steps
        g.fillStyle = '#142934';
        g.fillRect(260, dial.cy + 68, 1880, 440);
        g.fillStyle = '#1c3745';
        g.fillRect(480, dial.cy + 36, 1440, 44);
        g.strokeStyle = 'rgba(156,224,210,0.22)';
        g.lineWidth = 2;
        g.strokeRect(480, dial.cy + 36, 1440, 44);

        // Noon sun position shifts slightly with tilt
        const sx = sun.x - Math.sin(W.tilt) * 260;
        const sy = sun.y + (1 - Math.cos(W.tilt)) * 120;

        // Sunbeam cone down to dial center
        const beam = g.createLinearGradient(sx, sy, dial.cx, dial.cy);
        beam.addColorStop(0, `rgba(255,236,168,${(0.32 + W.noonGlow * 0.34).toFixed(3)})`);
        beam.addColorStop(1, `rgba(247,201,87,${(0.05 + W.noonGlow * 0.16).toFixed(3)})`);
        g.fillStyle = beam;
        g.beginPath();
        g.moveTo(sx - sun.r * 0.7, sy);
        g.lineTo(sx + sun.r * 0.7, sy);
        g.lineTo(dial.cx + dial.rx * 0.75, dial.cy);
        g.lineTo(dial.cx - dial.rx * 0.75, dial.cy);
        g.closePath();
        g.fill();

        // Vertical golden meridian beam when aligned
        if (aligned > 0.5) {
          const mA = clamp((aligned - 0.5) * 2);
          g.strokeStyle = `rgba(255,244,200,${(mA * 0.85).toFixed(3)})`;
          g.lineWidth = 4 + mA * 4;
          g.beginPath();
          g.moveTo(sun.x, sun.y + sun.r);
          g.lineTo(dial.cx, dial.cy);
          g.stroke();
        }

        // Golden sun disc ("日")
        const sg = g.createRadialGradient(sx, sy, 10, sx, sy, sun.r * 3.1);
        sg.addColorStop(0, '#fff9df');
        sg.addColorStop(0.35, 'rgba(247,201,87,0.75)');
        sg.addColorStop(1, 'rgba(247,201,87,0)');
        g.fillStyle = sg;
        g.beginPath(); g.arc(sx, sy, sun.r * 3.1, 0, TAU); g.fill();
        g.fillStyle = '#fff5cf';
        g.beginPath(); g.arc(sx, sy, sun.r, 0, TAU); g.fill();

        // Bronze & blue-stone sundial disc
        g.fillStyle = '#244550';
        g.beginPath();
        g.ellipse(dial.cx, dial.cy + 14, dial.rx, dial.ry, 0, 0, TAU);
        g.fill();

        const disc = g.createRadialGradient(dial.cx, dial.cy - 20, 12, dial.cx, dial.cy, dial.rx);
        disc.addColorStop(0, mixCol('#355e67', '#4e888a', W.noonGlow));
        disc.addColorStop(0.82, '#24454e');
        disc.addColorStop(1, '#193138');
        g.fillStyle = disc;
        g.beginPath();
        g.ellipse(dial.cx, dial.cy, dial.rx, dial.ry, 0, 0, TAU);
        g.fill();
        g.strokeStyle = mixCol('rgba(156,224,210,0.48)', '#f7c957', W.noonGlow);
        g.lineWidth = 3.5;
        g.stroke();

        // Twelve hour ticks around dial
        for (let k = 0; k < 12; k++) {
          const ang = (k / 12) * TAU - Math.PI / 2;
          const isMeridian = k === 0 || k === 6;
          const rIn = isMeridian ? 0.68 : 0.78;
          g.strokeStyle = isMeridian
            ? mixCol('rgba(247,201,87,0.75)', '#fff3c4', W.noonGlow)
            : `rgba(156,224,210,${(0.38 + W.noonGlow * 0.45).toFixed(3)})`;
          g.lineWidth = isMeridian ? 4 : 2;
          g.beginPath();
          g.moveTo(dial.cx + Math.cos(ang) * dial.rx * rIn, dial.cy + Math.sin(ang) * dial.ry * rIn);
          g.lineTo(dial.cx + Math.cos(ang) * dial.rx * 0.94, dial.cy + Math.sin(ang) * dial.ry * 0.94);
          g.stroke();
        }

        // Meridian target groove (straight north-south line)
        g.strokeStyle = `rgba(255,232,162,${(0.45 + aligned * 0.55).toFixed(3)})`;
        g.lineWidth = 3.2;
        g.setLineDash([7, 6]);
        g.beginPath();
        g.moveTo(dial.cx, dial.cy - dial.ry * 0.9);
        g.lineTo(dial.cx, dial.cy + dial.ry * 0.9);
        g.stroke();
        g.setLineDash([]);

        // Cast shadow & bronze gnomon needle
        const shAng = Math.PI / 2 + W.tilt * 1.45;
        const shX = dial.cx + Math.cos(shAng) * dial.rx * 0.72;
        const shY = dial.cy + Math.sin(shAng) * dial.ry * 0.72;
        g.strokeStyle = aligned > 0.85 ? 'rgba(255,235,168,0.92)' : 'rgba(9,19,26,0.68)';
        g.lineWidth = 9;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(dial.cx, dial.cy);
        g.lineTo(shX, shY);
        g.stroke();

        // Bronze gnomon pin tilting toward upright
        const tipX = dial.cx + Math.sin(W.tilt) * 110;
        const tipY = dial.cy - Math.cos(W.tilt) * 128;
        g.strokeStyle = '#f2c76e';
        g.lineWidth = 8;
        g.beginPath();
        g.moveTo(dial.cx, dial.cy);
        g.lineTo(tipX, tipY);
        g.stroke();
        g.fillStyle = '#fff3cf';
        g.beginPath();
        g.arc(tipX, tipY, 9, 0, TAU);
        g.fill();

        // Chime light rings
        for (const ch of W.chimes) {
          g.strokeStyle = `rgba(255,238,180,${((1 - ch.t) * 0.8).toFixed(3)})`;
          g.lineWidth = 3 * (1 - ch.t) + 1;
          g.beginPath();
          g.ellipse(dial.cx, dial.cy, dial.rx * (0.2 + ch.t * 1.1), dial.ry * (0.2 + ch.t * 1.1), 0, 0, TAU);
          g.stroke();
        }
        g.restore();
      }

      // sGlyph: Small-seal "日 + 正" -> Kaishu "是"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#ffe59c';
          g.lineWidth = 3.2;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Top "日"
          g.beginPath();
          if (g.roundRect) g.roundRect(34, 12, 32, 26, 7);
          else g.rect(34, 12, 32, 26);
          g.moveTo(42, 25); g.lineTo(58, 25);
          // Bottom "正" (top bar + upright stem + foot)
          g.moveTo(22, 49); g.lineTo(78, 49);
          g.moveTo(50, 49); g.lineTo(50, 82);
          g.moveTo(50, 65); g.lineTo(68, 65);
          g.moveTo(33, 60); g.lineTo(33, 82);
          g.moveTo(18, 84); g.lineTo(84, 84);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#eef6f4',
            ghostColor: 'rgba(156,224,210,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords plaque
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '是非', sub: '分清什么是对与错', badge: '明辨' },
          { word: '是的', sub: '想明白了就大方点头', badge: '肯定' },
          { word: '实事求是', sub: '照着真实样子找答案', badge: '求真' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(14,30,39,0.9)';
          g.strokeStyle = 'rgba(247,201,87,0.65)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#3a6870';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff5d4';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff5d4';
          g.font = '600 80px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#9ce0d2';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,22,30,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 660);
          await ctx.caption('初见', '日晷歪了一点，阳光落下的影子也偏了方向。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sAlign',
        label: '校准',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('align', 800, tk));
          ctx.mode('interact');
          ctx.hint('拨正日晷');
          let done = false;
          const alignNow = () => { done = true; };
          ctx.action('拨正日晷', alignNow);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down' || ev.type === 'move') {
              const dx = (ev.world.x - c.layout.dial.cx) / 280;
              c.state.tilt = clamp(dx, -0.65, 0.65);
              if (ev.type === 'down') c.sound.pluck(c.sound.NOTE.E4, 0.08, 0.9);
              if (Math.abs(c.state.tilt) < 0.14) alignNow();
            } else if (ev.type === 'up') {
              alignNow();
            }
          };
          await ctx.caption('校准', '轻轻把指针拨回正中，让阳光笔直照下来。', tk, 120);
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          const fromTilt = ctx.state.tilt;
          await ctx.tween(680 * ctx.flags.motionScale, t => {
            ctx.state.tilt = lerp(fromTilt, 0, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sNoon',
        label: '朗照',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('noon', 800, tk));
          ctx.state.chimes.push({ t: 0 });
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.11);
          ctx.sound.pluck(ctx.sound.NOTE.G5, 0.09, 1.5);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.noonGlow = ease.out(t);
          }, tk);
          await ctx.caption('朗照', '日在正中，影子笔直，对与错一眼就看得清。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t;
            ctx.state.veil = t * 0.65;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '上面是明亮的日，下面走得端正，合起来就是“是”。', tk);
          await ctx.tween(920 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.72);
          }, tk);
          await ctx.captionDone(tk);
          await ctx.tween(320 * ctx.flags.motionScale, t => { ctx.state.kaiAlpha = 1 - t; }, tk);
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
            ctx.state.veil = lerp(0.65, 0.3, t);
          }, tk);
          const rows = [
            '是非：像阳光照出直影，分清什么是对、什么是错。',
            '是的：看清了、想明白了，就大方点头说“是的”。',
            '实事求是：不凭空猜想，照着真实的样子找答案。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 3) % RT.PENTA.length], 0.09, 1.2);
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
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
            ctx.state.morphFade = 1 - t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点石盘，转动阳光看影子归正');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down' && ev.type !== 'move') return;
            const dx = (ev.world.x - c.layout.dial.cx) / 300;
            c.state.tilt = clamp(dx, -0.6, 0.6);
            if (ev.type === 'down') {
              c.state.chimes.push({ t: 0 });
              c.sound.bell(Math.abs(c.state.tilt) < 0.14 ? c.sound.NOTE.C5 : c.sound.NOTE.G4, 0.08);
            }
          };
          await ctx.caption('余韵', '像正午的阳光一样坦荡，心里永远亮堂堂。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
