// Top #48 Hanzi v2 Story: 后 (hòu) — 雁阵相随，紧跟身后
// Bespoke amber-violet autumn sky over reed marshes with wild geese flying in formation on hanzi-runtime@2.0.0. Design card: hanzi/docs/top048_hou.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'hou',
  glyph: '后',
  pinyin: 'hòu',
  title: '雁阵相随，紧跟身后',
  subtitle: '送一缕暖暖的秋风托起小雁，看它拍拍翅膀追上去，稳稳排在领头大雁身“后”！',
  tag: '汉字互动故事 · 常用第 48 字',
  meta: '六笔规范描红 · 竹简底板 · 建议开启声音',
  note: '简化合并字，“後”从彳表道路行走，本义脚步在后跟随；秋云大雁领飞与小雁紧随其后为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_hou.html',
  theme: {
    bg: '#23192d',
    paper: '#fbf4ea',
    accent: '#f5b864',
    accentHi: '#ffebba',
    cinnabar: '#cf4c3a',
    ink: '#221a24',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sFollow', label: '跟上' },
    { id: 'sLine', label: '成行' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['撇', '撇', '横', '竖', '横折', '横'],
    introCaption: '后一共六笔：先写顶上平撇与左边竖撇，第三笔写长横，最后在右下写端正的口字。',
    doneCaption: '写好了！后，后面的后，以后的后。',
  },
  texts: [
    '雁阵相随，紧跟身后',
    '送一缕暖暖的秋风托起小雁，看它拍拍翅膀追上去，稳稳排在领头大雁身“后”！',
    '汉字互动故事 · 常用第 48 字',
    '六笔规范描红 · 竹简底板 · 建议开启声音',
    '简化合并字，“後”从彳表道路行走，本义脚步在后跟随；秋云大雁领飞与小雁紧随其后为教学意境，书写依规范楷书。',
    '初见', '跟上', '成行', '成字', '写字', '词意', '余韵',
    '送起秋风助小雁跟队',
    '紫金晚霞映着芦苇湖面，领头大雁在前展翅，一只小雁在后面用力拍着翅膀。',
    '轻轻一点，送去一缕温柔秋风，帮小雁追上去稳稳跟在队伍后面。',
    '小雁乘风追上雁群，一前一后排成整齐的人字队形，谁也不掉队！',
    '繁体“後”本义是脚步在后面跟随，简化作六笔舒展端庄的“后”。',
    '后一共六笔：先写顶上平撇与左边竖撇，第三笔写长横，最后在右下写端正的口字。',
    '写好了！后，后面的后，以后的后。',
    '后面：排在队伍背影跟前的位置。',
    '以后：从现在往后展开的未来时光。',
    '先后：一前一后守秩序排好队。',
    '前面有人引路，后面有人相随，守好秩序结伴远行最安心。',
    '轻点秋霞长空，飘起轻盈暖金羽毛光点',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'bay');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeReeds(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 24 }, (_, i) => ({
      x: 380 + i * 70 + r() * 20,
      h: 90 + r() * 75,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261248,
    layout: {
      wide: { stage: { cx: 1200, cy: 520 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 575 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        follow: { x: 1200, y: 490, z: 1.06 },
        line: { x: 1220, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        follow: { x: 1200, y: 535, z: 1.05 },
        line: { x: 1200, y: 530, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        catchUp: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        reeds: makeReeds(4801),
        feathers: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        catchUp: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        reeds: makeReeds(4801),
        feathers: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.feathers.length - 1; i >= 0; i--) {
        const f = W.feathers[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.life -= dt / 2100;
        if (f.life <= 0) W.feathers.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffebba';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(74, 18); g.lineTo(28, 28);
      g.moveTo(28, 28); g.quadraticCurveTo(26, 62, 14, 84);
      g.moveTo(30, 44); g.lineTo(84, 44);
      g.rect(40, 58, 36, 26);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const cu = ease.out(W.catchUp);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#1c1426');
      sky.addColorStop(0.55, mixCol('#422a4d', '#6e4259', cu));
      sky.addColorStop(1, '#d98c54');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Golden marsh horizon & swaying autumn reeds
        g.fillStyle = '#261c2b';
        camera.fillGround(g, 740);
        for (const rd of W.reeds) {
          const sw = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.002 + rd.ph) * 10;
          g.strokeStyle = '#c48f52';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(rd.x, 755);
          g.quadraticCurveTo(rd.x + sw * 0.5, 755 - rd.h * 0.5, rd.x + sw, 755 - rd.h);
          g.stroke();
        }

        // Helper function for drawing a flying goose
        const drawGoose = (gx, gy, sc, phase, highlight) => {
          const flap = ctx.flags.reduceMotion ? 0.3 : Math.sin(clock * 0.008 + phase) * 14 * sc;
          g.save();
          g.translate(gx, gy);
          if (highlight > 0.05) {
            g.fillStyle = `rgba(245,184,100,${(0.35 * highlight).toFixed(3)})`;
            g.beginPath(); g.arc(0, 0, 48 * sc, 0, TAU); g.fill();
          }
          g.strokeStyle = '#fbf4ea';
          g.lineWidth = 6 * sc;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(-34 * sc, -flap); g.quadraticCurveTo(-10 * sc, -16 * sc, 0, 0);
          g.quadraticCurveTo(14 * sc, -16 * sc, 34 * sc, -flap);
          g.stroke();
          g.fillStyle = highlight > 0.2 ? '#ffebba' : '#fbf4ea';
          g.beginPath(); g.ellipse(6 * sc, 2 * sc, 18 * sc, 7 * sc, -0.15, 0, TAU); g.fill();
          g.restore();
        };

        // Lead goose & middle geese flying right-upward
        drawGoose(st.cx + 220, st.cy - 150, 1.2, 0, 0);
        drawGoose(st.cx + 95, st.cy - 105, 1.0, 1.1, 0);
        drawGoose(st.cx + 105, st.cy - 25, 1.0, 2.2, 0);

        // Trailing little gosling catching up right behind ("后")!
        const lx = lerp(st.cx - 265, st.cx - 30, cu);
        const ly = lerp(st.cy + 85, st.cy - 60, cu);
        if (cu > 0.03) {
          g.strokeStyle = `rgba(245,184,100,${(0.65 * cu).toFixed(3)})`;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(st.cx - 280, st.cy + 95);
          g.quadraticCurveTo(st.cx - 150, st.cy + 40, lx - 24, ly + 8);
          g.stroke();
        }
        drawGoose(lx, ly, 0.92, 0.6, 0.4 + cu * 0.6);

        for (const f of W.feathers) {
          g.fillStyle = `rgba(255,235,186,${clamp(f.life).toFixed(3)})`;
          g.beginPath(); g.ellipse(f.x, f.y, 11, 4, -0.3, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Shelter/cliff curve + mouth 口 -> Kaishu "后"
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
            inkColor: '#fbf4ea',
            ghostColor: 'rgba(245,184,100,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '后面', sub: '排在队伍背影跟前的位置', badge: '方位' },
          { word: '以后', sub: '从现在往后展开的未来时光', badge: '未来' },
          { word: '先后', sub: '一前一后守秩序排好队', badge: '次序' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(35,25,45,0.92)';
          g.strokeStyle = 'rgba(245,184,100,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#cf4c3a';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fbf4ea';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f5b864';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(20,14,28,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '紫金晚霞映着芦苇湖面，领头大雁在前展翅，一只小雁在后面用力拍着翅膀。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sFollow',
        label: '跟上',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('follow', 800, tk));
          ctx.mode('interact');
          ctx.hint('送起秋风助小雁跟队');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('送起秋风助小雁跟队', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('跟上', '轻轻一点，送去一缕温柔秋风，帮小雁追上去稳稳跟在队伍后面。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.catchUp = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
        },
      },
      {
        id: 'sLine',
        label: '成行',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('line', 800, tk));
          await ctx.caption('成行', '小雁乘风追上雁群，一前一后排成整齐的人字队形，谁也不掉队！', tk);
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
          await ctx.caption('成字', '繁体“後”本义是脚步在后面跟随，简化作六笔舒展端庄的“后”。', tk);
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
            '后面：排在队伍背影跟前的位置。',
            '以后：从现在往后展开的未来时光。',
            '先后：一前一后守秩序排好队。',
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
          ctx.hint('轻点秋霞长空，飘起轻盈暖金羽毛光点');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 4; k++) {
              c.state.feathers.push({
                x: ev.world.x + (c.rand() - 0.5) * 36,
                y: ev.world.y + (c.rand() - 0.5) * 20,
                vx: 0.04 + c.rand() * 0.04,
                vy: -0.03 + (c.rand() - 0.5) * 0.03,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '前面有人引路，后面有人相随，守好秩序结伴远行最安心。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
