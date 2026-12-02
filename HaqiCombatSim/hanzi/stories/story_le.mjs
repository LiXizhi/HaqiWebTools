// Top #5 Hanzi v2 Story: 了 (le / liǎo) — 合卷点灯，心里明了
// Bespoke summer-night bamboo study with scroll, warm lantern, and fireflies on hanzi-runtime@2.0.0. Design card: hanzi/docs/top005_le.md.

export const meta = {
  id: 'le',
  glyph: '了',
  pinyin: 'le',
  title: '合卷点灯，心里明了',
  subtitle: '读完最后一页合上卷轴，心里亮起一盏“明白了”的小灯。',
  tag: '汉字互动故事 · 常用第 5 字',
  meta: '两笔规范描红 · 竹简底板 · 建议开启声音',
  note: '古字象襁褓小儿，后引申为明了与完毕；合卷点灯为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_le.html',
  theme: {
    bg: '#0c1917',
    paper: '#fff2d2',
    accent: '#f4b756',
    accentHi: '#ffebb8',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sRoll', label: '收卷' },
    { id: 'sGlow', label: '明了' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['横撇', '竖钩'],
    introCaption: '了一共两笔：第一笔横撇，第二笔竖钩。',
    doneCaption: '写好了！了，明了的了，好了的了。',
  },
  texts: [
    '合卷点灯，心里明了',
    '读完最后一页合上卷轴，心里亮起一盏“明白了”的小灯。',
    '汉字互动故事 · 常用第 5 字',
    '两笔规范描红 · 竹简底板 · 建议开启声音',
    '古字象襁褓小儿，后引申为明了与完毕；合卷点灯为教学联想，书写依规范楷书。',
    '初见', '收卷', '明了', '成字', '写字', '词意', '余韵',
    '合卷点灯',
    '故事读到最后一页，还有一点小小的弯钩没收尾。',
    '轻轻把读完的书卷收好，点亮桌前的小灯。',
    '一件事稳稳做完，心里也跟着亮堂明了。',
    '先一笔横撇轻轻转弯，再一笔竖钩稳稳收尾，就是“了”。',
    '了一共两笔：第一笔横撇，第二笔竖钩。',
    '写好了！了，明了的了，好了的了。',
    '明了：心里像点起小灯，一下子看明白。',
    '好了：认真做完一件事，开心地说一声好了。',
    '来了：听见脚步和风声，好朋友正走过来。',
    '做完一件事说一声好了，新的故事又来了。',
    '轻点竹窗，召来更多流萤围灯飞舞',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeFireflies(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 24 }, () => ({
      x: 480 + r() * 1440,
      y: 120 + r() * 680,
      ang: r() * TAU,
      rad: 22 + r() * 95,
      spd: 0.0009 + r() * 0.0014,
      ph: r() * TAU,
      sz: 2.2 + r() * 2.8,
    }));
  }

  return {
    ...meta,
    seed: 20261205,
    layout: {
      wide: {
        lantern: { x: 1470, y: 290 },
        scroll: { x: 1120, y: 600, w: 460 },
        win: { x: 760, y: 380, r: 175 },
        gl: { cx: 1200, cy: 465, s: 3.4 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        lantern: { x: 1200, y: 310 },
        scroll: { x: 1200, y: 685, w: 380 },
        win: { x: 1200, y: 350, r: 190 },
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        roll: { x: 1200, y: 515, z: 1.05 },
        glow: { x: 1245, y: 470, z: 1.04 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        roll: { x: 1200, y: 560, z: 1.04 },
        glow: { x: 1200, y: 500, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        rolled: 0,
        lamp: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        fireflies: makeFireflies(501),
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        rolled: 0,
        lamp: 0.2,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        fireflies: makeFireflies(501),
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const spd = ctx.flags.reduceMotion ? 0.3 : 1;
      for (const ff of W.fireflies) {
        ff.ang += ff.spd * dt * spd;
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const lan = layout.lantern;
      const scr = layout.scroll;
      const win = layout.win;

      // 1. Pine-ink green summer-night study interior
      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, mixCol('#0a1614', '#132824', W.lamp));
      bg.addColorStop(0.65, mixCol('#132521', '#213a31', W.lamp));
      bg.addColorStop(1, '#0b1412');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Round moon-window revealing summer bamboo outside
        g.save();
        g.beginPath();
        g.arc(win.x, win.y, win.r, 0, TAU);
        g.fillStyle = '#0f2222';
        g.fill();
        g.clip();
        // Distant bamboo silhouettes inside window
        g.strokeStyle = '#1f443b';
        g.lineWidth = 8;
        for (const bx of [win.x - 85, win.x - 28, win.x + 48, win.x + 102]) {
          g.beginPath();
          g.moveTo(bx, win.y + win.r);
          g.lineTo(bx + 12, win.y - win.r);
          g.stroke();
        }
        // Lattice grid inside window
        g.strokeStyle = 'rgba(210,185,134,0.22)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(win.x, win.y - win.r); g.lineTo(win.x, win.y + win.r);
        g.moveTo(win.x - win.r, win.y); g.lineTo(win.x + win.r, win.y);
        g.stroke();
        g.restore();

        // Circular wood window frame
        g.strokeStyle = '#4c3827';
        g.lineWidth = 10;
        g.beginPath();
        g.arc(win.x, win.y, win.r, 0, TAU);
        g.stroke();

        // Wooden study desk
        const deskY = scr.y + 42;
        const desk = g.createLinearGradient(0, deskY, 0, 1140);
        desk.addColorStop(0, mixCol('#2c211a', '#4a3524', W.lamp));
        desk.addColorStop(1, '#120d0a');
        g.fillStyle = desk;
        g.fillRect(220, deskY, 1960, 480);

        // Bamboo scroll on desk (rolls up cleanly as W.rolled goes 0 -> 1)
        const curW = lerp(scr.w, 64, ease.inOut(W.rolled));
        const sx0 = scr.x - curW / 2;
        const sy0 = scr.y - 46;
        // Unrolled bamboo slips
        const slipCount = Math.max(2, Math.round(curW / 26));
        for (let i = 0; i < slipCount; i++) {
          const x = sx0 + (i * curW) / slipCount;
          const sw = curW / slipCount - 2;
          g.fillStyle = i % 2 === 0 ? '#dfc996' : '#cfb67e';
          g.fillRect(x, sy0, sw, 92);
          // Subtle ink stroke marks on open slips
          if (curW > 140) {
            g.fillStyle = 'rgba(42,32,22,0.45)';
            g.fillRect(x + sw * 0.35, sy0 + 18, sw * 0.28, 12);
            g.fillRect(x + sw * 0.35, sy0 + 40, sw * 0.28, 18);
            g.fillRect(x + sw * 0.35, sy0 + 66, sw * 0.28, 10);
          }
        }
        // Horizontal binding cords
        g.strokeStyle = '#6c4928';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(sx0, sy0 + 16); g.lineTo(sx0 + curW, sy0 + 16);
        g.moveTo(sx0, sy0 + 76); g.lineTo(sx0 + curW, sy0 + 76);
        g.stroke();
        // Vermilion lacquer scroll rollers on ends
        g.fillStyle = '#a83c2a';
        g.fillRect(sx0 - 14, sy0 - 10, 14, 112);
        g.fillRect(sx0 + curW, sy0 - 10, 14, 112);
        // Crimson tie ribbon bow once rolled up
        if (W.rolled > 0.6) {
          const bowA = clamp((W.rolled - 0.6) / 0.4);
          g.strokeStyle = `rgba(227,124,75,${bowA.toFixed(3)})`;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(scr.x - 16, scr.y);
          g.quadraticCurveTo(scr.x + 28, scr.y - 26, scr.x + 12, scr.y + 44);
          g.stroke();
        }

        // Hanging warm paper lantern
        const swing = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0018) * 10;
        const lx = lan.x + swing;
        const ly = lan.y;
        // Cord from ceiling
        g.strokeStyle = '#6a543c';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(lan.x, 20);
        g.lineTo(lx, ly - 64);
        g.stroke();

        // Warm lantern radiance
        const glowR = 130 + W.lamp * 260;
        const lg = g.createRadialGradient(lx, ly, 16, lx, ly, glowR);
        lg.addColorStop(0, `rgba(255,240,196,${(0.45 + W.lamp * 0.5).toFixed(3)})`);
        lg.addColorStop(0.45, `rgba(244,183,86,${(0.18 + W.lamp * 0.34).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(244,183,86,0)');
        g.fillStyle = lg;
        g.beginPath(); g.arc(lx, ly, glowR, 0, TAU); g.fill();

        // Lantern paper body
        const body = g.createRadialGradient(lx, ly, 8, lx, ly, 62);
        body.addColorStop(0, mixCol('#d8a85e', '#fff4d1', W.lamp));
        body.addColorStop(1, mixCol('#6e4823', '#e0913a', W.lamp));
        g.fillStyle = body;
        g.beginPath();
        g.ellipse(lx, ly, 50, 62, 0, 0, TAU);
        g.fill();
        g.strokeStyle = '#53351d';
        g.lineWidth = 3;
        g.stroke();
        // Top & bottom caps + crimson hanging tassel
        g.fillStyle = '#3b2516';
        g.fillRect(lx - 26, ly - 68, 52, 10);
        g.fillRect(lx - 22, ly + 58, 44, 10);
        g.strokeStyle = '#c2402c';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(lx, ly + 68);
        g.quadraticCurveTo(lx + swing * 0.7, ly + 115, lx - 6, ly + 132);
        g.stroke();

        // Fireflies orbiting lantern when lit
        for (const ff of W.fireflies) {
          const fx = lerp(ff.x, lx + Math.cos(ff.ang) * (72 + ff.rad), W.lamp * 0.8);
          const fy = lerp(ff.y, ly + Math.sin(ff.ang) * (54 + ff.rad * 0.65), W.lamp * 0.8);
          const tw = ctx.flags.reduceMotion ? 0.8 : 0.4 + 0.6 * Math.sin(clock * 0.005 + ff.ph);
          g.fillStyle = `rgba(178,242,158,${(tw * 0.92).toFixed(3)})`;
          g.beginPath();
          g.arc(fx, fy, ff.sz, 0, TAU);
          g.fill();
        }
        g.restore();
      }

      // sGlyph: Small-seal swaddled child schematic -> Kaishu "了"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#ffe6a8';
          g.lineWidth = 3.8;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Small-seal schematic of 了 (swaddled infant head & wrapped body)
          g.beginPath();
          g.arc(50, 26, 13, 0, TAU);
          g.moveTo(50, 39);
          g.quadraticCurveTo(54, 62, 50, 84);
          g.quadraticCurveTo(44, 88, 36, 80);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fff2d0',
            ghostColor: 'rgba(244,183,86,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '明了', sub: '心里像点起小灯一样明白', badge: '读 liǎo' },
          { word: '好了', sub: '一件事认真顺利完成', badge: '完成' },
          { word: '来了', sub: '好朋友正朝你走过来', badge: '变化' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(14,30,27,0.9)';
          g.strokeStyle = 'rgba(244,183,86,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#a83c2a';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 92, 34);
          g.fillStyle = '#fff5e4';
          g.font = '600 18px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 72, -ch / 2 + 42);

          g.fillStyle = '#fff3d0';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#a8e39a';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,22,20,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.02, 540);
          await ctx.caption('初见', '故事读到最后一页，还有一点小小的弯钩没收尾。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sRoll',
        label: '收卷',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('roll', 800, tk));
          ctx.mode('interact');
          ctx.hint('合卷点灯');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('合卷点灯', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E4, 0.09, 1.0);
              finish();
            }
          };
          await ctx.caption('收卷', '轻轻把读完的书卷收好，点亮桌前的小灯。', tk, 120);
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.pluck(ctx.sound.NOTE.A4, 0.11, 1.3);
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.rolled = ease.inOut(t);
            ctx.state.lamp = lerp(0.2, 1, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sGlow',
        label: '明了',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glow', 800, tk));
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.1);
          await ctx.caption('明了', '一件事稳稳做完，心里也跟着亮堂明了。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(700 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t;
            ctx.state.veil = t * 0.65;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '先一笔横撇轻轻转弯，再一笔竖钩稳稳收尾，就是“了”。', tk);
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.55);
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
            '明了：心里像点起小灯，一下子看明白。',
            '好了：认真做完一件事，开心地说一声好了。',
            '来了：听见脚步和风声，好朋友正走过来。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 5) % RT.PENTA.length], 0.09, 1.2);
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
          ctx.hint('轻点竹窗，召来更多流萤围灯飞舞');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 4; k++) {
              c.state.fireflies.push({
                x: ev.world.x,
                y: ev.world.y,
                ang: c.rand() * TAU,
                rad: 36 + c.rand() * 88,
                spd: 0.0012 + c.rand() * 0.0014,
                ph: c.rand() * TAU,
                sz: 2.5 + c.rand() * 2.5,
              });
            }
            if (c.state.fireflies.length > 60) c.state.fireflies.splice(0, 4);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 3], 0.08, 1.1);
          };
          await ctx.caption('余韵', '做完一件事说一声好了，新的故事又来了。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
