// Top #11 Hanzi v2 Story: 这 (zhè) — 踏步向前，就是这里
// Bespoke misty pine-blue stone footpath with apricot blossom lantern on hanzi-runtime@2.0.0. Design card: hanzi/docs/top011_zhe.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'zhe',
  glyph: '这',
  pinyin: 'zhè',
  title: '踏步向前，就是这里',
  subtitle: '顺着青石小径走近花灯，抬手指一指身边：就在“这”里。',
  tag: '汉字互动故事 · 常用第 11 字',
  meta: '七笔规范描红 · 竹简底板 · 建议开启声音',
  note: '繁体作這，从辶表行走；简化以文代声，路灯指近为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_zhe.html',
  theme: {
    bg: '#111f26',
    paper: '#fff4de',
    accent: '#f4b172',
    accentHi: '#ffe5bd',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sStep', label: '迈步' },
    { id: 'sHere', label: '到达' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['点', '横', '撇', '点', '点', '横折折撇', '捺'],
    introCaption: '这一共七笔：先写里面的文，再写外面的走之底。',
    doneCaption: '写好了！这，这里的这，这个的这。',
  },
  texts: [
    '踏步向前，就是这里',
    '顺着青石小径走近花灯，抬手指一指身边：就在“这”里。',
    '汉字互动故事 · 常用第 11 字',
    '七笔规范描红 · 竹简底板 · 建议开启声音',
    '繁体作這，从辶表行走；简化以文代声，路灯指近为教学联想，书写依规范楷书。',
    '初见', '迈步', '到达', '成字', '写字', '词意', '余韵',
    '沿石径走近',
    '晨雾漫过青石小径，前面那盏暖杏色花灯正静静等着你。',
    '踩着青石板向前迈步，顺着弯弯小路走近灯前。',
    '花灯亮起，迎春小花在脚边绽开——不用找远方，就在这里。',
    '里面端坐着文，外面托着弯弯的走之底，合起来就是“这”。',
    '这一共七笔：先写里面的文，再写外面的走之底。',
    '写好了！这，这里的这，这个的这。',
    '这里：脚下踩着、伸手可触的近处。',
    '这个：指着眼前最喜欢的那一样。',
    '这样：照着眼前清楚的样子来做。',
    '走出一步看清眼前，最好的风景就在这里。',
    '轻点青石花丛，绽开更多迎春小黄花',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'ridge');
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261211,
    layout: {
      wide: {
        stones: [[820, 680], [965, 610], [1120, 565], [1310, 590]],
        lamp: { x: 1350, y: 415 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        stones: [[980, 790], [1085, 695], [1205, 615], [1310, 550]],
        lamp: { x: 1220, y: 390 },
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        step: { x: 1180, y: 515, z: 1.05 },
        here: { x: 1255, y: 480, z: 1.08 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        step: { x: 1200, y: 575, z: 1.04 },
        here: { x: 1200, y: 505, z: 1.05 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    interactionProgress({ state }) { return state.stepProg; },
    createState() {
      return {
        stepProg: 0,
        lampGlow: 0.25,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        flowers: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        stepProg: 0,
        lampGlow: 0.25,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        flowers: [],
      });
    },
    update(ctx, dt) {
      for (const fl of ctx.state.flowers) {
        if (fl.s < 1) fl.s = Math.min(1, fl.s + dt * 0.003);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffe5b4';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      // Inner "文"
      g.beginPath();
      g.moveTo(58, 16); g.lineTo(62, 24);
      g.moveTo(42, 32); g.lineTo(82, 32);
      g.moveTo(68, 32); g.quadraticCurveTo(58, 56, 42, 70);
      g.moveTo(48, 44); g.lineTo(78, 68);
      // Outer "辶"
      g.moveTo(22, 20); g.lineTo(30, 28);
      g.moveTo(14, 46); g.lineTo(28, 46); g.lineTo(22, 62); g.lineTo(28, 74);
      g.moveTo(12, 82); g.quadraticCurveTo(28, 76, 46, 82); g.lineTo(88, 84);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const stones = layout.stones;
      const lamp = layout.lamp;

      // 1. Pine-blue dawn mist background
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#0d1920', '#183340', W.lampGlow));
      sky.addColorStop(0.58, mixCol('#1b333d', '#2e5863', W.lampGlow));
      sky.addColorStop(1, '#101d22');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Soft mossy garden hillside
        g.fillStyle = '#182c31';
        g.beginPath();
        g.moveTo(180, camera.bottomEdge(1140));
        g.lineTo(180, 560);
        g.quadraticCurveTo(840, 495, 1340, 520);
        g.quadraticCurveTo(1760, 540, 2220, 490);
        g.lineTo(2220, camera.bottomEdge(1140));
        g.closePath();
        g.fill();

        // Winding "辶" ribbon path connecting stepping stones
        g.strokeStyle = `rgba(244,177,114,${(0.28 + W.stepProg * 0.55).toFixed(3)})`;
        g.lineWidth = 10;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(stones[0][0] - 80, stones[0][1] + 24);
        for (const [sx, sy] of stones) g.lineTo(sx, sy);
        g.lineTo(stones[stones.length - 1][0] + 190, stones[stones.length - 1][1] + 25);
        g.stroke();

        // Stepping stones lighting up sequentially
        for (let i = 0; i < stones.length; i++) {
          const [sx, sy] = stones[i];
          const lit = clamp(W.stepProg * stones.length - i);
          g.fillStyle = mixCol('#2f4852', '#f4c082', lit);
          g.beginPath();
          g.ellipse(sx, sy, 48, 22, -0.08, 0, TAU);
          g.fill();
          g.strokeStyle = `rgba(255,235,190,${(0.25 + lit * 0.65).toFixed(3)})`;
          g.lineWidth = 2.5;
          g.stroke();
        }

        // Stone garden lamp post with warm apricot lantern ("文" gable roof!)
        g.fillStyle = '#2f454d';
        g.fillRect(lamp.x - 12, lamp.y + 38, 24, 185);
        g.fillRect(lamp.x - 42, lamp.y + 210, 84, 22);

        // Warm lantern halo
        const glowR = 135 + W.lampGlow * 220;
        const lg = g.createRadialGradient(lamp.x, lamp.y, 12, lamp.x, lamp.y, glowR);
        lg.addColorStop(0, `rgba(255,238,188,${(0.45 + W.lampGlow * 0.48).toFixed(3)})`);
        lg.addColorStop(0.5, `rgba(244,177,114,${(0.18 + W.lampGlow * 0.3).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(244,177,114,0)');
        g.fillStyle = lg;
        g.beginPath(); g.arc(lamp.x, lamp.y, glowR, 0, TAU); g.fill();

        // Lantern box & pitched wooden roof
        g.fillStyle = mixCol('#8c6642', '#ffebb4', W.lampGlow);
        g.fillRect(lamp.x - 32, lamp.y - 26, 64, 64);
        g.strokeStyle = '#3d2c20';
        g.lineWidth = 4;
        g.strokeRect(lamp.x - 32, lamp.y - 26, 64, 64);
        // Gable roof + finial dot
        g.fillStyle = '#314952';
        g.beginPath();
        g.moveTo(lamp.x - 56, lamp.y - 24);
        g.lineTo(lamp.x, lamp.y - 68);
        g.lineTo(lamp.x + 56, lamp.y - 24);
        g.closePath();
        g.fill();
        g.fillStyle = '#f8df7c';
        g.beginPath(); g.arc(lamp.x, lamp.y - 76, 7, 0, TAU); g.fill();

        // Winter-jasmine yellow flowers around lamp & user taps
        const defaultFlowers = W.lampGlow > 0.65
          ? [[lamp.x - 95, lamp.y + 205, 1], [lamp.x + 92, lamp.y + 195, 1], [lamp.x + 48, lamp.y + 225, 1]]
          : [];
        for (const [fx, fy, fs] of [...defaultFlowers, ...W.flowers.map(f => [f.x, f.y, f.s])]) {
          const r = 10 * ease.out(fs);
          g.fillStyle = '#f8df7c';
          for (let p = 0; p < 5; p++) {
            const ang = (p / 5) * TAU + clock * 0.0002;
            g.beginPath();
            g.arc(fx + Math.cos(ang) * r, fy + Math.sin(ang) * r, r * 0.55, 0, TAU);
            g.fill();
          }
          g.fillStyle = '#f49b4e';
          g.beginPath(); g.arc(fx, fy, r * 0.42, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Schematic "文 + 辶" -> Kaishu "这"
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
            inkColor: '#fff4de',
            ghostColor: 'rgba(244,177,114,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '这里', sub: '脚下踩着、伸手可触的近处', badge: '近处' },
          { word: '这个', sub: '指着眼前最喜欢的那一样', badge: '指物' },
          { word: '这样', sub: '照着眼前清楚的样子来做', badge: '示范' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(17,31,38,0.9)';
          g.strokeStyle = 'rgba(244,177,114,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#38535c';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#ffe5bd';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff4de';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f8df7c';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(14,24,30,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.02, 560);
          await ctx.caption('初见', '晨雾漫过青石小径，前面那盏暖杏色花灯正静静等着你。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sStep',
        label: '迈步',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('step', 800, tk));
          ctx.mode('interact');
          ctx.hint('沿石径走近');
          let steps = 0;
          const stepForward = () => {
            steps++;
            ctx.sound.pluck(RT.PENTA[(steps + 1) % RT.PENTA.length], 0.1, 1.0);
          };
          ctx.action('沿石径走近', stepForward);
          this.onPointer = (c, ev) => { if (ev.type === 'down') stepForward(); };
          await ctx.caption('迈步', '踩着青石板向前迈步，顺着弯弯小路走近灯前。', tk, 120);
          while (steps < 2) {
            ctx.state.stepProg = lerp(ctx.state.stepProg, clamp(steps * 0.5), 0.12);
            await ctx.frame(tk);
            if (ctx.flags.AUTO) { stepForward(); stepForward(); }
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          const fromS = ctx.state.stepProg;
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.stepProg = lerp(fromS, 1, ease.out(t));
            ctx.state.lampGlow = lerp(0.25, 1, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sHere',
        label: '到达',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('here', 800, tk));
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.1);
          await ctx.caption('到达', '花灯亮起，迎春小花在脚边绽开——不用找远方，就在这里。', tk);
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
          await ctx.caption('成字', '里面端坐着文，外面托着弯弯的走之底，合起来就是“这”。', tk);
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
            '这里：脚下踩着、伸手可触的近处。',
            '这个：指着眼前最喜欢的那一样。',
            '这样：照着眼前清楚的样子来做。',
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
          await ctx.tween(800 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
            ctx.state.morphFade = 1 - t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点青石花丛，绽开更多迎春小黄花');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.flowers.push({ x: ev.world.x, y: ev.world.y, s: 0.05 });
            if (c.state.flowers.length > 26) c.state.flowers.shift();
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '走出一步看清眼前，最好的风景就在这里。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
