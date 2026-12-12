// Top #15 Hanzi v2 Story: 来 (lái) — 麦浪翻金，远客归来
// Bespoke sunlit midsummer golden wheat field on hanzi-runtime@2.0.0. Design card: hanzi/docs/top015_lai.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'lai',
  glyph: '来',
  pinyin: 'lái',
  title: '麦浪翻金，远客归来',
  subtitle: '夏风吹起金色麦浪，远方的好消息正迎面走“来”。',
  tag: '汉字互动故事 · 常用第 15 字',
  meta: '七笔规范描红 · 竹简底板 · 建议开启声音',
  note: '古字象整株小麦，后假借为到来；麦风迎客为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_lai.html',
  theme: {
    bg: '#17324d',
    paper: '#fff7e0',
    accent: '#f0b94b',
    accentHi: '#fff0b3',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sBreeze', label: '麦风' },
    { id: 'sGold', label: '丰穗' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['横', '点', '撇', '横', '竖', '撇', '捺'],
    introCaption: '来一共七笔：先写上横和左右点撇，再写大横、中竖和撇捺。',
    doneCaption: '写好了！来，来到的来，未来的来。',
  },
  texts: [
    '麦浪翻金，远客归来',
    '夏风吹起金色麦浪，远方的好消息正迎面走“来”。',
    '汉字互动故事 · 常用第 15 字',
    '七笔规范描红 · 竹简底板 · 建议开启声音',
    '古字象整株小麦，后假借为到来；麦风迎客为教学情景，书写依规范楷书。',
    '初见', '麦风', '丰穗', '成字', '写字', '词意', '余韵',
    '唤风拂过麦田',
    '盛夏的田野里，沉甸甸的麦穗站在晴空下等待一阵清风。',
    '轻轻拂过麦田，让夏风吹起层层叠叠的金色麦浪。',
    '麦芒在阳光里闪着碎金，风把丰收和远客的脚步一齐吹来。',
    '古时的“来”画着饱满的麦穗、麦叶与麦根，后来成了迎面走来的“来”。',
    '来一共七笔：先写上横和左右点撇，再写大横、中竖和撇捺。',
    '写好了！来，来到的来，未来的来。',
    '来到：欢欢喜喜走到眼前。',
    '未来：正朝我们走来的崭新明天。',
    '本来：一粒麦子最原本的模样。',
    '迎着风张开双臂，美好的明天正悄悄向你走来。',
    '轻点麦浪，放飞闪亮的金色麦芒光点',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'harvest');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeStalks(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 34 }, (_, i) => ({
      x: 340 + i * 52 + (r() - 0.5) * 20,
      h: 175 + r() * 95,
      ph: i * 0.35 + r() * 0.5,
      gold: 0.75 + r() * 0.25,
    }));
  }

  return {
    ...meta,
    seed: 20261215,
    layout: {
      wide: {
        fieldY: 715,
        heroX: 1200,
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        fieldY: 790,
        heroX: 1200,
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        breeze: { x: 1200, y: 505, z: 1.05 },
        gold: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        breeze: { x: 1200, y: 550, z: 1.04 },
        gold: { x: 1200, y: 525, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        breeze: 0.15,
        golden: 0.35,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stalks: makeStalks(1501),
        motes: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        breeze: 0.15,
        golden: 0.35,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stalks: makeStalks(1501),
        motes: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.motes.length - 1; i >= 0; i--) {
        const m = W.motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life -= dt / m.maxLife;
        if (m.life <= 0) W.motes.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.oracleAlpha * opacity;
      g.strokeStyle = '#ffebb0';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      // Oracle wheat stalk: central vertical stem, two upper hanging ears, two lower spreading roots
      g.beginPath();
      g.moveTo(50, 12); g.lineTo(50, 88);
      g.moveTo(22, 34); g.quadraticCurveTo(50, 44, 78, 34);
      g.moveTo(24, 34); g.lineTo(18, 48);
      g.moveTo(76, 34); g.lineTo(82, 48);
      g.moveTo(50, 56); g.quadraticCurveTo(32, 70, 16, 84);
      g.moveTo(50, 56); g.quadraticCurveTo(68, 70, 84, 84);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const fy = layout.fieldY;

      // 1. Bright summer cerulean sky warming to harvest gold near horizon
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#16314c', '#1e4b73', W.golden));
      sky.addColorStop(0.55, mixCol('#2f5f82', '#4c88ab', W.golden));
      sky.addColorStop(1, mixCol('#4a4332', '#9c7840', W.golden));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 0.78);
      // Drifting white summer clouds
      g.fillStyle = 'rgba(255,250,238,0.22)';
      const drift = ctx.flags.reduceMotion ? 0 : ((clock * 0.015) % 400) - 200;
      for (const [cx, cy, rx] of [[720, 235, 190], [1340, 195, 220], [1820, 265, 175]]) {
        g.beginPath(); g.ellipse(cx + drift, cy, rx, 44, 0, 0, TAU); g.fill();
      }
      // Warm distant harvest hills
      g.fillStyle = mixCol('#5a4626', '#8c692c', W.golden);
      g.beginPath();
      g.moveTo(180, fy + 80);
      g.quadraticCurveTo(750, fy - 150, 1250, fy - 75);
      g.quadraticCurveTo(1750, fy - 165, 2220, fy - 40);
      g.lineTo(2220, fy + 80);
      g.closePath();
      g.fill();
      g.restore();

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Warm brown field soil band
        g.fillStyle = '#4f331c';
        camera.fillGround(g, fy - 8);

        // Rolling golden wheat stalks
        for (const s of W.stalks) {
          const wave = ctx.flags.reduceMotion
            ? 8 * W.breeze
            : Math.sin(clock * (0.0022 + W.breeze * 0.002) + s.ph) * (10 + W.breeze * 44);
          const topX = s.x + wave;
          const topY = fy - s.h;
          g.strokeStyle = mixCol('#9c7d36', '#e6b244', W.golden * s.gold);
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(s.x, fy + 6);
          g.quadraticCurveTo(s.x + wave * 0.35, fy - s.h * 0.5, topX, topY);
          g.stroke();
          // Golden wheat head
          g.fillStyle = mixCol('#d4a644', '#ffe594', W.golden * s.gold);
          g.save();
          g.translate(topX, topY);
          g.rotate(wave * 0.008);
          g.beginPath();
          g.ellipse(0, -14, 9, 26, 0, 0, TAU);
          g.fill();
          g.restore();
        }

        // Center hero wheat stalk highlighting symmetrical leaves + roots ("来")
        const hx = layout.heroX;
        const hw = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0026) * (6 + W.breeze * 16);
        const hTop = fy - 335;
        g.strokeStyle = '#ffebb0';
        g.lineWidth = 9;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(hx, fy + 40);
        g.quadraticCurveTo(hx + hw * 0.35, fy - 150, hx + hw, hTop);
        g.stroke();
        // Symmetrical left/right wheat leaves & lower spreading fronds
        g.strokeStyle = '#f2c155';
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(hx + hw * 0.65, fy - 220); g.quadraticCurveTo(hx - 65, fy - 245, hx - 115, fy - 190);
        g.moveTo(hx + hw * 0.65, fy - 220); g.quadraticCurveTo(hx + 65, fy - 245, hx + 115, fy - 190);
        g.moveTo(hx + hw * 0.3, fy - 120); g.quadraticCurveTo(hx - 75, fy - 80, hx - 140, fy - 10);
        g.moveTo(hx + hw * 0.3, fy - 120); g.quadraticCurveTo(hx + 75, fy - 80, hx + 140, fy - 10);
        g.stroke();
        // Plump golden head at top
        g.fillStyle = '#fff0b3';
        g.beginPath();
        g.ellipse(hx + hw, hTop - 22, 16, 40, hw * 0.006, 0, TAU);
        g.fill();

        // Floating golden chaff motes
        for (const m of W.motes) {
          g.fillStyle = `rgba(255,240,179,${clamp(m.life).toFixed(3)})`;
          g.beginPath(); g.arc(m.x, m.y, m.r, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle whole wheat plant ("來") -> Kaishu "来"
      if (W.oracleAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.oracleAlpha > 0.01) {
          const opacity = ctx.flags.reduceMotion ? 1 : clamp(1 - W.kaiAlpha * 5);
          if (opacity > 0) this.drawSketch(g, W, opacity);
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fff7e0',
            ghostColor: 'rgba(240,185,75,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '来到', sub: '欢欢喜喜走到眼前', badge: '到达' },
          { word: '未来', sub: '正朝我们走来的明天', badge: '希望' },
          { word: '本来', sub: '一粒麦子最原本的模样', badge: '本源' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(20,44,68,0.9)';
          g.strokeStyle = 'rgba(240,185,75,0.72)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#a87624';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff7e0';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff7e0';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ffdf88';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(18,36,56,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.3, 0.024, 580);
          await ctx.caption('初见', '盛夏的田野里，沉甸甸的麦穗站在晴空下等待一阵清风。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sBreeze',
        label: '麦风',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('breeze', 800, tk));
          ctx.mode('interact');
          ctx.hint('唤风拂过麦田');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('唤风拂过麦田', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.wind(0.8, 0.035, 720);
              c.sound.pluck(c.sound.NOTE.G4, 0.09, 1.1);
              finish();
            }
          };
          await ctx.caption('麦风', '轻轻拂过麦田，让夏风吹起层层叠叠的金色麦浪。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.breeze = lerp(0.15, 0.95, ease.out(t));
            ctx.state.golden = lerp(0.35, 1, t);
          }, tk);
        },
      },
      {
        id: 'sGold',
        label: '丰穗',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('gold', 800, tk));
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.1);
          await ctx.caption('丰穗', '麦芒在阳光里闪着碎金，风把丰收和远客的脚步一齐吹来。', tk);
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
            ctx.state.oracleAlpha = t;
          }, tk);
          await ctx.caption('成字', '古时的“来”画着饱满的麦穗、麦叶与麦根，后来成了迎面走来的“来”。', tk);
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
            '来到：欢欢喜喜走到眼前。',
            '未来：正朝我们走来的崭新明天。',
            '本来：一粒麦子最原本的模样。',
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
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点麦浪，放飞闪亮的金色麦芒光点');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 10; k++) {
              c.state.motes.push({
                x: ev.world.x + (c.rand() - 0.5) * 60,
                y: ev.world.y + (c.rand() - 0.5) * 40,
                vx: 0.04 + c.rand() * 0.08,
                vy: -0.05 - c.rand() * 0.06,
                r: 2.5 + c.rand() * 3.5,
                life: 1,
                maxLife: 1400 + c.rand() * 800,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '迎着风张开双臂，美好的明天正悄悄向你走来。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
