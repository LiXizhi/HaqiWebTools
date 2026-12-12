// Top #47 Hanzi v2 Story: 发 (fā) — 晨港扬帆，乘风出发
// Bespoke sapphire morning harbor where a sailboat hoists its white sail into golden sunbeams on hanzi-runtime@2.0.0. Design card: hanzi/docs/top047_fa.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'fa',
  glyph: '发',
  pinyin: 'fā',
  title: '晨港扬帆，乘风出发',
  subtitle: '迎着海平面的金色晨光拉满白帆，木船破开银浪，勇敢向远方出“发”！',
  tag: '汉字互动故事 · 常用第 47 字',
  meta: '五笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '简化合并字，“發”本从弓表开弓发箭与启程出发，“髮”指头发；晨港扬起白帆乘风出发为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_fa.html',
  theme: {
    bg: '#0c1f36',
    paper: '#f2f7fc',
    accent: '#f7c95c',
    accentHi: '#ffefb8',
    cinnabar: '#d64c38',
    ink: '#16212e',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sSail', label: '扬帆' },
    { id: 'sVoyage', label: '启程' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['撇折', '撇', '横撇', '捺', '点'],
    introCaption: '发一共五笔：先写撇折和长撇，再写又字的横撇与捺，最后一笔在右上写点。',
    doneCaption: '写好了！发，出发的发，发现的发。',
  },
  texts: [
    '晨港扬帆，乘风出发',
    '迎着海平面的金色晨光拉满白帆，木船破开银浪，勇敢向远方出“发”！',
    '汉字互动故事 · 常用第 47 字',
    '五笔规范描红 · 青砖拓片 · 建议开启声音',
    '简化合并字，“發”本从弓表开弓发箭与启程出发，“髮”指头发；晨港扬起白帆乘风出发为教学意境，书写依规范楷书。',
    '初见', '扬帆', '启程', '成字', '写字', '词意', '余韵',
    '拉满白帆向晨海出发',
    '破晓海港泛着宝蓝波光，一艘小木帆船停在石岸边正等候晨风。',
    '轻轻一点，拉起雪白风帆乘上晨风，让小船向着朝阳正式出发！',
    '白帆鼓起饱满弧线，船头破开银白浪花，向着辽阔大海欢快前行！',
    '繁体“發”本义像拉满弓弦射出羽箭，引申为充满干劲地启程“出发”。',
    '发一共五笔：先写撇折和长撇，再写又字的横撇与捺，最后一笔在右上写点。',
    '写好了！发，出发的发，发现的发。',
    '出发：背好行囊向着远方启程。',
    '发现：睁大眼睛找到新奇的秘密。',
    '发光：像晨海朝阳一样亮晶晶照耀。',
    '带上勇气扬起风帆，每一次勇敢出发都会遇见新奇的发现。',
    '轻点晨光海面，跃起闪闪发亮的海鸥与浪星',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'bay');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeGlints(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 26 }, () => ({
      x: 420 + r() * 1560,
      y: 560 + r() * 220,
      w: 22 + r() * 36,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261247,
    layout: {
      wide: { stage: { cx: 1200, cy: 565 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 620 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        sail: { x: 1200, y: 495, z: 1.06 },
        voyage: { x: 1230, y: 490, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        sail: { x: 1200, y: 540, z: 1.05 },
        voyage: { x: 1215, y: 535, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        sail: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        glints: makeGlints(4701),
        gulls: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        sail: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        glints: makeGlints(4701),
        gulls: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.gulls.length - 1; i >= 0; i--) {
        const g0 = W.gulls[i];
        g0.x += g0.vx * dt;
        g0.y += g0.vy * dt;
        g0.life -= dt / 2000;
        if (g0.life <= 0) W.gulls.splice(i, 1);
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
      g.moveTo(28, 28); g.lineTo(22, 46); g.lineTo(76, 46);
      g.moveTo(48, 16); g.quadraticCurveTo(40, 56, 14, 86);
      g.moveTo(40, 58); g.lineTo(66, 58); g.lineTo(30, 86);
      g.moveTo(38, 64); g.lineTo(86, 86);
      g.moveTo(68, 22); g.lineTo(78, 30);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const sl = ease.out(W.sail);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0a1c33');
      sky.addColorStop(0.48, mixCol('#1b4069', '#346fa1', sl));
      sky.addColorStop(1, '#0d3554');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Golden sunrise on sea horizon
        const sunX = st.cx + 260, sunY = st.cy - 55;
        const sg = g.createRadialGradient(sunX, sunY, 18, sunX, sunY, 260);
        sg.addColorStop(0, 'rgba(255,239,184,0.92)');
        sg.addColorStop(1, 'rgba(247,201,92,0)');
        g.fillStyle = sg;
        g.beginPath(); g.arc(sunX, sunY, 260, 0, TAU); g.fill();

        // Deep sapphire sea & shimmering sun glints
        g.fillStyle = '#10466e';
        camera.fillGround(g, st.cy - 20);
        surroundings.water(ctx, clock, st.cy - 20, sunX);
        for (const glt of W.glints) {
          const tw = ctx.flags.reduceMotion ? 0.65 : 0.35 + 0.65 * Math.sin(clock * 0.003 + glt.ph);
          g.fillStyle = `rgba(247,201,92,${(0.5 * tw).toFixed(3)})`;
          g.fillRect(glt.x, glt.y, glt.w, 4);
        }

        // Wooden sailboat gliding forward as billowed white sail unfurls!
        const bx = lerp(st.cx - 120, st.cx + 55, sl);
        const by = st.cy + 30 + (ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.003) * 5);
        // Mast & red pennant ("点" in upper right!)
        g.strokeStyle = '#c9975b';
        g.lineWidth = 8;
        g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - 225); g.stroke();
        g.fillStyle = '#d64c38';
        g.beginPath();
        g.moveTo(bx, by - 225); g.lineTo(bx + 48, by - 210); g.lineTo(bx, by - 196);
        g.closePath(); g.fill();
        // Billowing white sail
        const puff = lerp(24, 138, sl);
        g.fillStyle = '#f2f7fc';
        g.beginPath();
        g.moveTo(bx, by - 210);
        g.quadraticCurveTo(bx + puff, by - 115, bx + puff * 0.65, by - 22);
        g.lineTo(bx - 12, by - 22);
        g.closePath();
        g.fill();
        // Boat hull & silver bow spray
        g.fillStyle = '#7a4a2b';
        g.beginPath();
        g.moveTo(bx - 115, by - 12); g.lineTo(bx + 125, by - 16);
        g.lineTo(bx + 85, by + 28); g.lineTo(bx - 88, by + 28);
        g.closePath(); g.fill();
        if (sl > 0.25) {
          g.strokeStyle = `rgba(242,247,252,${(0.8 * sl).toFixed(3)})`;
          g.lineWidth = 5;
          g.beginPath(); g.moveTo(bx + 95, by + 24); g.quadraticCurveTo(bx + 150, by + 16, bx + 175, by + 32); g.stroke();
        }

        for (const g0 of W.gulls) {
          g.strokeStyle = `rgba(255,239,184,${clamp(g0.life).toFixed(3)})`;
          g.lineWidth = 3.2;
          g.beginPath();
          g.moveTo(g0.x - 14, g0.y + 4); g.quadraticCurveTo(g0.x - 6, g0.y - 6, g0.x, g0.y);
          g.quadraticCurveTo(g0.x + 6, g0.y - 6, g0.x + 14, g0.y + 4);
          g.stroke();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Bow & arrow launch curves -> Kaishu "发"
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
            inkColor: '#f2f7fc',
            ghostColor: 'rgba(247,201,92,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '出发', sub: '背好行囊向着远方启程', badge: '启程' },
          { word: '发现', sub: '睁大眼睛找到新奇的秘密', badge: '探索' },
          { word: '发光', sub: '像晨海朝阳一样亮晶晶照耀', badge: '闪耀' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(12,31,54,0.92)';
          g.strokeStyle = 'rgba(247,201,92,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#d64c38';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f2f7fc';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f7c95c';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(8,20,36,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '破晓海港泛着宝蓝波光，一艘小木帆船停在石岸边正等候晨风。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sSail',
        label: '扬帆',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('sail', 800, tk));
          ctx.mode('interact');
          ctx.hint('拉满白帆向晨海出发');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('拉满白帆向晨海出发', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('扬帆', '轻轻一点，拉起雪白风帆乘上晨风，让小船向着朝阳正式出发！', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.sail = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.1);
        },
      },
      {
        id: 'sVoyage',
        label: '启程',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('voyage', 800, tk));
          await ctx.caption('启程', '白帆鼓起饱满弧线，船头破开银白浪花，向着辽阔大海欢快前行！', tk);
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
          await ctx.caption('成字', '繁体“發”本义像拉满弓弦射出羽箭，引申为充满干劲地启程“出发”。', tk);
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
            '出发：背好行囊向着远方启程。',
            '发现：睁大眼睛找到新奇的秘密。',
            '发光：像晨海朝阳一样亮晶晶照耀。',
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
          ctx.hint('轻点晨光海面，跃起闪闪发亮的海鸥与浪星');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 3; k++) {
              c.state.gulls.push({
                x: ev.world.x + (c.rand() - 0.5) * 40,
                y: ev.world.y + (c.rand() - 0.5) * 20,
                vx: 0.06 + c.rand() * 0.05,
                vy: -0.04 - c.rand() * 0.03,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '带上勇气扬起风帆，每一次勇敢出发都会遇见新奇的发现。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
