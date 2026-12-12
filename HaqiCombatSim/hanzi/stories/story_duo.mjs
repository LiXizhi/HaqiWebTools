// Top #61 Hanzi v2 Story: 多 (duō) — 湖月成双，金桂繁多
// Bespoke sapphire autumn lake with sky-and-water twin crescent moons & showering golden osmanthus blossoms on hanzi-runtime@2.0.0. Design card: hanzi/docs/top061_duo.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'duo',
  glyph: '多',
  pinyin: 'duō',
  title: '湖月成双，金桂繁多',
  subtitle: '天上一弯银月、湖里一弯银月，轻摇金桂飘落繁花，一重接一重越聚越多！',
  tag: '汉字互动故事 · 常用第 61 字',
  meta: '六笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '会意字，古字重叠两个“夕”，朝夕相叠、一弯又一弯表示数量丰盛众多；湖月成双与满树金桂飘落为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_duo.html',
  theme: {
    bg: '#12182b',
    paper: '#faf6ea',
    accent: '#f6c445',
    accentHi: '#ffefa8',
    cinnabar: '#d45a3f',
    ink: '#1a1d28',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sShower', label: '摇桂' },
    { id: 'sPlenty', label: '繁多' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '横撇', '点', '撇', '横撇', '点'],
    introCaption: '多一共六笔：先写上面的夕字三笔，再在下面叠写一个稍大的夕字三笔。',
    doneCaption: '写好了！多，许多的多，多彩的多。',
  },
  texts: [
    '湖月成双，金桂繁多',
    '天上一弯银月、湖里一弯银月，轻摇金桂飘落繁花，一重接一重越聚越多！',
    '汉字互动故事 · 常用第 61 字',
    '六笔规范描红 · 宣纸米字格 · 建议开启声音',
    '会意字，古字重叠两个“夕”，朝夕相叠、一弯又一弯表示数量丰盛众多；湖月成双与满树金桂飘落为教学意境，书写依规范楷书。',
    '初见', '摇桂', '繁多', '成字', '写字', '词意', '余韵',
    '轻摇金桂落繁花',
    '秋夜宝蓝天空挂着一弯新月，平静湖面映出第二弯新月，岸边金桂缀满枝头。',
    '轻轻一点，摇动岸边的金桂花枝，让一簇簇小金花纷纷扬扬飘落。',
    '上下双月交相辉映，数不清的金桂花落满湖面，一重叠一重越来越多！',
    '古字上下叠起两个新月形状的“夕”，朝夕相累就聚成了丰盛的“多”。',
    '多一共六笔：先写上面的夕字三笔，再在下面叠写一个稍大的夕字三笔。',
    '写好了！多，许多的多，多彩的多。',
    '许多：一朵接一朵、数也数不清的丰盛。',
    '多少：数一数有几个，比一比谁更多。',
    '多彩：红黄蓝绿交织出缤纷亮丽的色彩。',
    '每天多读一页书、多记一个字，点点滴滴攒起来就是大大的收获。',
    '轻点双月秋湖，撒落满天清香金桂花雨',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'garden');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeBlossoms(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 42 }, () => ({
      x: 680 + r() * 980,
      y: 220 + r() * 480,
      rad: 3.2 + r() * 3.8,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261261,
    layout: {
      wide: { stage: { cx: 1200, cy: 560 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 615 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        shower: { x: 1200, y: 495, z: 1.06 },
        plenty: { x: 1200, y: 490, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        shower: { x: 1200, y: 540, z: 1.05 },
        plenty: { x: 1200, y: 535, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        bloom: 0.15,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        blossoms: makeBlossoms(6101),
        petals: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        bloom: 0.15,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        blossoms: makeBlossoms(6101),
        petals: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.petals.length - 1; i >= 0; i--) {
        const pt = W.petals[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt / 2100;
        if (pt.life <= 0) W.petals.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffefa8';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(52, 12); g.lineTo(30, 30); g.moveTo(48, 20); g.lineTo(68, 20); g.quadraticCurveTo(56, 42, 28, 48);
      g.moveTo(44, 28); g.lineTo(52, 34);
      g.moveTo(58, 48); g.lineTo(32, 68); g.moveTo(54, 58); g.lineTo(76, 58); g.quadraticCurveTo(60, 84, 24, 90);
      g.moveTo(48, 68); g.lineTo(56, 76);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const bm = ease.out(W.bloom);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0d1224');
      sky.addColorStop(0.52, mixCol('#192445', '#273869', bm));
      sky.addColorStop(1, '#101d38');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Mirror lake horizon
        g.fillStyle = '#122240';
        camera.fillGround(g, st.cy - 20);
        surroundings.water(ctx, clock, st.cy - 20, st.cx);
        g.strokeStyle = 'rgba(250,246,234,0.22)';
        g.lineWidth = 2;
        g.beginPath(); g.moveTo(260, st.cy - 20); g.lineTo(2140, st.cy - 20); g.stroke();

        // Helper for drawing a luminous silver-gold crescent moon ("夕")
        const drawCrescent = (mx, my, r, alpha) => {
          g.save();
          g.globalAlpha = alpha * sceneVis;
          const glw = g.createRadialGradient(mx, my, r * 0.2, mx, my, r * 2.4);
          glw.addColorStop(0, 'rgba(255,239,168,0.55)');
          glw.addColorStop(1, 'rgba(246,196,69,0)');
          g.fillStyle = glw;
          g.beginPath(); g.arc(mx, my, r * 2.4, 0, TAU); g.fill();
          g.fillStyle = '#faf6ea';
          g.beginPath();
          g.arc(mx, my, r, -Math.PI * 0.3, Math.PI * 0.85, false);
          g.quadraticCurveTo(mx + r * 0.15, my + r * 0.1, mx + r * 0.58, my - r * 0.8);
          g.closePath();
          g.fill();
          g.restore();
        };

        // Upper crescent moon in sky + lower crescent moon reflected in lake ("双夕为多")!
        drawCrescent(st.cx + 20, st.cy - 210, 56, 0.95);
        drawCrescent(st.cx - 10, st.cy + 125, 62, 0.55 + bm * 0.35);

        // Overarching golden osmanthus bough & abundant showering blossoms
        g.strokeStyle = '#4f3526';
        g.lineWidth = 14;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(460, 260);
        g.quadraticCurveTo(780, 230, 1010, 310);
        g.stroke();

        const visCount = Math.floor(lerp(8, W.blossoms.length, bm));
        for (let i = 0; i < visCount; i++) {
          const bl = W.blossoms[i];
          const tw = ctx.flags.reduceMotion ? 0.8 : 0.45 + 0.55 * Math.sin(clock * 0.003 + bl.ph);
          g.fillStyle = `rgba(246,196,69,${tw.toFixed(3)})`;
          g.beginPath(); g.arc(bl.x, bl.y, bl.rad, 0, TAU); g.fill();
        }

        for (const pt of W.petals) {
          g.fillStyle = `rgba(255,239,168,${clamp(pt.life).toFixed(3)})`;
          g.beginPath(); g.arc(pt.x, pt.y, 4.8, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Twin stacked crescents 夕 + 夕 -> Kaishu "多"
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
            inkColor: '#faf6ea',
            ghostColor: 'rgba(246,196,69,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '许多', sub: '一朵接一朵数也数不清的丰盛', badge: '丰盛' },
          { word: '多少', sub: '数一数有几个比一比谁更多', badge: '数量' },
          { word: '多彩', sub: '红黄蓝绿交织出缤纷亮丽的色彩', badge: '缤纷' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(18,24,43,0.92)';
          g.strokeStyle = 'rgba(246,196,69,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#d45a3f';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#faf6ea';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f6c445';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,14,28,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '秋夜宝蓝天空挂着一弯新月，平静湖面映出第二弯新月，岸边金桂缀满枝头。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sShower',
        label: '摇桂',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('shower', 800, tk));
          ctx.mode('interact');
          ctx.hint('轻摇金桂落繁花');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('轻摇金桂落繁花', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('摇桂', '轻轻一点，摇动岸边的金桂花枝，让一簇簇小金花纷纷扬扬飘落。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.bloom = lerp(0.15, 1, ease.out(t));
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.09);
        },
      },
      {
        id: 'sPlenty',
        label: '繁多',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('plenty', 800, tk));
          await ctx.caption('繁多', '上下双月交相辉映，数不清的金桂花落满湖面，一重叠一重越来越多！', tk);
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
          await ctx.caption('成字', '古字上下叠起两个新月形状的“夕”，朝夕相累就聚成了丰盛的“多”。', tk);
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
            '许多：一朵接一朵、数也数不清的丰盛。',
            '多少：数一数有几个，比一比谁更多。',
            '多彩：红黄蓝绿交织出缤纷亮丽的色彩。',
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
          ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
          ctx.mode('play');
          ctx.hint('轻点双月秋湖，撒落满天清香金桂花雨');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 7; k++) {
              c.state.petals.push({
                x: ev.world.x + (c.rand() - 0.5) * 52,
                y: ev.world.y + (c.rand() - 0.5) * 24,
                vx: (c.rand() - 0.5) * 0.06,
                vy: 0.04 + c.rand() * 0.05,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '每天多读一页书、多记一个字，点点滴滴攒起来就是大大的收获。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
