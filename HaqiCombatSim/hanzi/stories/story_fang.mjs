// Top #60 Hanzi v2 Story: 方 (fāng) — 双舟并连，星盘四方
// Bespoke teal-blue misty twilight river with twin skiffs lashed side-by-side & glowing brass star-compass on hanzi-runtime@2.0.0. Design card: hanzi/docs/top060_fang.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'fang',
  glyph: '方',
  pinyin: 'fāng',
  title: '双舟并连，星盘四方',
  subtitle: '把两只木舟稳稳并连成方舟，抬头看黄铜星盘点亮四方星光！',
  tag: '汉字互动故事 · 常用第 60 字',
  meta: '四笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '古字或象农具耒耜，或指两舟并连成方舟渡水，引申为四方与方向；双舟并连配星盘认清四方为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_fang.html',
  theme: {
    bg: '#0d242e',
    paper: '#f3f6f7',
    accent: '#ecc060',
    accentHi: '#ffefb8',
    cinnabar: '#cf533e',
    ink: '#162228',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sLash', label: '并舟' },
    { id: 'sCompass', label: '四方' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['点', '横', '横折钩', '撇'],
    introCaption: '方一共四笔：先写点与长横，第三笔先写横折钩，第四笔再写撇。',
    doneCaption: '写好了！方，方向的方，远方的方。',
  },
  texts: [
    '双舟并连，星盘四方',
    '把两只木舟稳稳并连成方舟，抬头看黄铜星盘点亮四方星光！',
    '汉字互动故事 · 常用第 60 字',
    '四笔规范描红 · 缣帛底板 · 建议开启声音',
    '古字或象农具耒耜，或指两舟并连成方舟渡水，引申为四方与方向；双舟并连配星盘认清四方为教学意境，书写依规范楷书。',
    '初见', '并舟', '四方', '成字', '写字', '词意', '余韵',
    '并连双舟点亮星盘',
    '暮青江面上漂着两叶小木舟，夜空高处悬着一枚指引航向的黄铜星盘。',
    '轻轻一点，用横木把两叶小舟稳稳并连在一起，点亮东南西北四方星芒。',
    '双舟并连不摇不晃，星盘四道金芒指明航向，稳稳驶向辽阔远方！',
    '古书说“并船为方”，书写时记住先写横折钩、最后一笔再写舒展长撇。',
    '方一共四笔：先写点与长横，第三笔先写横折钩，第四笔再写撇。',
    '写好了！方，方向的方，远方的方。',
    '方向：星光与罗盘指出的前进道路。',
    '远方：顺着河水与天边望去的广阔天地。',
    '方正：有棱有角、端端正正的好模样。',
    '做人端端正正，做事认准方向，风浪再大也能稳稳远航。',
    '轻点暮江星夜，绽开指引四方的金色星芒',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'bay');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261260,
    layout: {
      wide: { stage: { cx: 1200, cy: 580 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 635 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        lash: { x: 1200, y: 500, z: 1.06 },
        compass: { x: 1200, y: 480, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        lash: { x: 1200, y: 545, z: 1.05 },
        compass: { x: 1200, y: 525, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        bind: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        rays: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        bind: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        rays: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.rays.length - 1; i >= 0; i--) {
        W.rays[i].r += dt * 0.08;
        W.rays[i].life -= dt / 1700;
        if (W.rays[i].life <= 0) W.rays.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffefb8';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(50, 14); g.lineTo(50, 30);
      g.moveTo(18, 32); g.lineTo(82, 32);
      g.moveTo(50, 46); g.lineTo(68, 48); g.quadraticCurveTo(66, 78, 46, 84);
      g.moveTo(48, 34); g.quadraticCurveTo(38, 64, 18, 84);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const bd = ease.out(W.bind);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0a1c24');
      sky.addColorStop(0.5, mixCol('#143542', '#1f4f61', bd));
      sky.addColorStop(1, '#0d2b36');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Overhead brass star-compass lighting up N-S-E-W cardinal rays!
        const cx = st.cx, cy = st.cy - 245;
        if (bd > 0.05) {
          const glw = g.createRadialGradient(cx, cy, 10, cx, cy, 195);
          glw.addColorStop(0, `rgba(236,192,96,${(0.7 * bd).toFixed(3)})`);
          glw.addColorStop(1, 'rgba(236,192,96,0)');
          g.fillStyle = glw;
          g.beginPath(); g.arc(cx, cy, 195, 0, TAU); g.fill();
        }
        g.strokeStyle = '#ecc060';
        g.lineWidth = 4;
        g.beginPath(); g.arc(cx, cy, 52, 0, TAU); g.stroke();
        const rayLen = lerp(24, 96, bd);
        g.beginPath();
        g.moveTo(cx - rayLen, cy); g.lineTo(cx + rayLen, cy);
        g.moveTo(cx, cy - rayLen); g.lineTo(cx, cy + rayLen);
        g.stroke();
        g.fillStyle = '#cf533e';
        g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.fill();

        // Misty teal river surface
        g.fillStyle = '#144454';
        camera.fillGround(g, st.cy - 10);
        surroundings.water(ctx, clock, st.cy - 10, st.cx);

        // Twin wooden skiffs drawing together & lashed by horizontal crossbeam ("并船为方")!
        const sep = lerp(125, 48, bd);
        for (const sgn of [-1, 1]) {
          const bx = st.cx + sgn * sep;
          const bob = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0028 + (sgn * (1 - bd))) * 4;
          g.fillStyle = '#7e4e30';
          g.beginPath();
          g.moveTo(bx - 34, st.cy - 55 + bob);
          g.quadraticCurveTo(bx, st.cy - 95 + bob, bx + 34, st.cy - 55 + bob);
          g.lineTo(bx + 28, st.cy + 85 + bob);
          g.quadraticCurveTo(bx, st.cy + 115 + bob, bx - 28, st.cy + 85 + bob);
          g.closePath();
          g.fill();
        }
        if (bd > 0.25) {
          g.fillStyle = '#ecc060';
          g.fillRect(st.cx - 105, st.cy - 18, 210, 18);
        }

        for (const ry of W.rays) {
          g.strokeStyle = `rgba(255,239,184,${clamp(ry.life).toFixed(3)})`;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(ry.x - ry.r, ry.y); g.lineTo(ry.x + ry.r, ry.y);
          g.moveTo(ry.x, ry.y - ry.r); g.lineTo(ry.x, ry.y + ry.r);
          g.stroke();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Seal-script 方 curves -> Kaishu "方"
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
            inkColor: '#f3f6f7',
            ghostColor: 'rgba(236,192,96,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '方向', sub: '星光与罗盘指出的前进道路', badge: '引航' },
          { word: '远方', sub: '顺着河水与天边望去的广阔天地', badge: '辽阔' },
          { word: '方正', sub: '有棱有角端端正正的好模样', badge: '端庄' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(13,36,46,0.92)';
          g.strokeStyle = 'rgba(236,192,96,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#cf533e';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f3f6f7';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ecc060';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(8,22,28,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '暮青江面上漂着两叶小木舟，夜空高处悬着一枚指引航向的黄铜星盘。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sLash',
        label: '并舟',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('lash', 800, tk));
          ctx.mode('interact');
          ctx.hint('并连双舟点亮星盘');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('并连双舟点亮星盘', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('并舟', '轻轻一点，用横木把两叶小舟稳稳并连在一起，点亮东南西北四方星芒。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(920 * ctx.flags.motionScale, t => {
            ctx.state.bind = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
        },
      },
      {
        id: 'sCompass',
        label: '四方',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('compass', 800, tk));
          await ctx.caption('四方', '双舟并连不摇不晃，星盘四道金芒指明航向，稳稳驶向辽阔远方！', tk);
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
          await ctx.caption('成字', '古书说“并船为方”，书写时记住先写横折钩、最后一笔再写舒展长撇。', tk);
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
            '方向：星光与罗盘指出的前进道路。',
            '远方：顺着河水与天边望去的广阔天地。',
            '方正：有棱有角、端端正正的好模样。',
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
          ctx.hint('轻点暮江星夜，绽开指引四方的金色星芒');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.rays.push({ x: ev.world.x, y: ev.world.y, r: 12, life: 1 });
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '做人端端正正，做事认准方向，风浪再大也能稳稳远航。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
