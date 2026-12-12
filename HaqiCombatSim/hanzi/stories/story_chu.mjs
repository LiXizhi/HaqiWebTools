// Top #28 Hanzi v2 Story: 出 (chū) — 迈出石洞，迎向晴光
// Bespoke mossy stone cave mouth opening into sunlit azure meadow & butterflies on hanzi-runtime@2.0.0. Design card: hanzi/docs/top028_chu.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'chu',
  glyph: '出',
  pinyin: 'chū',
  title: '迈出石洞，迎向晴光',
  subtitle: '勇敢跨出幽暗石洞，迈进晴朗蓝天和阳光花野。',
  tag: '汉字互动故事 · 常用第 28 字',
  meta: '五笔规范描红 · 竹简底板 · 建议开启声音',
  note: '甲骨文象脚迈出洞口，非两座山；穿洞迎晨光为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_chu.html',
  theme: {
    bg: '#1a1615',
    paper: '#fbf3e0',
    accent: '#ffe498',
    accentHi: '#fff3c9',
    cinnabar: '#c24632',
    ink: '#1f1d18',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sStep', label: '迈出' },
    { id: 'sMeadow', label: '晴野' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['竖折', '竖', '竖', '竖折', '竖'],
    introCaption: '出一共五笔：先写上面的竖折和短竖，第三笔一竖贯通中间，再写下面的竖折和短竖。',
    doneCaption: '写好了！出，出门的出，日出的出。',
  },
  texts: [
    '迈出石洞，迎向晴光',
    '勇敢跨出幽暗石洞，迈进晴朗蓝天和阳光花野。',
    '汉字互动故事 · 常用第 28 字',
    '五笔规范描红 · 竹简底板 · 建议开启声音',
    '甲骨文象脚迈出洞口，非两座山；穿洞迎晨光为教学意境，书写依规范楷书。',
    '初见', '迈出', '晴野', '成字', '写字', '词意', '余韵',
    '勇敢迈出石洞',
    '苔绿石洞里微风轻拂，前方拱形洞口透进一片明亮温暖的晴空。',
    '轻轻一点，迈开脚步跨出洞口，去拥抱洞外的阳光花野。',
    '走出洞穴的一瞬间，蓝天草地豁然开朗，彩蝶在暖金日光里起舞。',
    '甲骨文下面是洞口，上面是朝外迈出的脚丫，后来演变成今天挺拔的“出”。',
    '出一共五笔：先写上面的竖折和短竖，第三笔一竖贯通中间，再写下面的竖折和短竖。',
    '写好了！出，出门的出，日出的出。',
    '出门：背上小包迈向广阔世界。',
    '出现：从云后或洞口亮晶晶地现身。',
    '日出：太阳跃出山海的第一缕晨光。',
    '每勇敢走出小小的一步，眼前就会亮起一片更大的天地。',
    '轻点晴空，放飞起舞的花野彩蝶',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'ridge');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeFlowers(seed) {
    const r = mulberry32(seed);
    const cols = ['#ffe498', '#ff9b82', '#fff7e8', '#f6c858'];
    return Array.from({ length: 28 }, () => ({
      x: 420 + r() * 1560,
      y: 675 + r() * 170,
      r: 5 + r() * 6,
      col: cols[Math.floor(r() * cols.length)],
    }));
  }

  return {
    ...meta,
    seed: 20261228,
    layout: {
      wide: { cave: { cx: 1200, cy: 495 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { cave: { cx: 1200, cy: 545 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 500, z: 1.0 },
        step: { x: 1200, y: 490, z: 1.07 },
        meadow: { x: 1200, y: 480, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 545, z: 1.0 },
        step: { x: 1200, y: 535, z: 1.06 },
        meadow: { x: 1200, y: 530, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        stepOut: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        flowers: makeFlowers(2801),
        butterflies: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        stepOut: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        flowers: makeFlowers(2801),
        butterflies: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.butterflies.length - 1; i >= 0; i--) {
        const bf = W.butterflies[i];
        bf.x += bf.vx * dt;
        bf.y += bf.vy * dt + Math.sin(bf.ph) * 0.04 * dt;
        bf.ph += dt * 0.012;
        bf.life -= dt / 2400;
        if (bf.life <= 0) W.butterflies.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#fff3c9';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      // Cave mouth pit 凵
      g.moveTo(22, 56); g.quadraticCurveTo(22, 84, 50, 84); g.quadraticCurveTo(78, 84, 78, 56);
      // Foot 止 stepping upward out of pit (3 toes + sole)
      g.moveTo(50, 74); g.lineTo(50, 20);
      g.moveTo(50, 48); g.lineTo(28, 36); g.lineTo(28, 22);
      g.moveTo(50, 48); g.lineTo(72, 36); g.lineTo(72, 24);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const cv = layout.cave;
      const open = ease.out(W.stepOut);

      // 1. Bright sunlit azure meadow sky visible outside cave
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#2a5c80', '#4898c8', open));
      sky.addColorStop(0.55, mixCol('#7ab6d8', '#8fd0ea', open));
      sky.addColorStop(1, '#ffe498');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Warm morning sun & golden rays
        const sunX = cv.cx + 120;
        const sunY = cv.cy - 210;
        const sunGlow = g.createRadialGradient(sunX, sunY, 20, sunX, sunY, 340);
        sunGlow.addColorStop(0, 'rgba(255,246,204,0.95)');
        sunGlow.addColorStop(0.35, 'rgba(255,228,152,0.45)');
        sunGlow.addColorStop(1, 'rgba(255,228,152,0)');
        g.fillStyle = sunGlow;
        g.beginPath(); g.arc(sunX, sunY, 340, 0, TAU); g.fill();
        g.fillStyle = '#fff5cc';
        g.beginPath(); g.arc(sunX, sunY, 44, 0, TAU); g.fill();

        // Distant rolling sunlit hills & meadow
        g.fillStyle = '#6da862';
        g.beginPath();
        g.moveTo(240, 960);
        g.quadraticCurveTo(760, 560, 1260, 650);
        g.quadraticCurveTo(1720, 570, 2160, 670);
        g.lineTo(2160, camera.bottomEdge(1080)); g.lineTo(240, camera.bottomEdge(1080)); g.closePath(); g.fill();

        g.fillStyle = '#538e4c';
        g.beginPath();
        g.moveTo(240, 710);
        g.quadraticCurveTo(1180, 630, 2160, 730);
        g.lineTo(2160, camera.bottomEdge(1120)); g.lineTo(240, camera.bottomEdge(1120)); g.closePath(); g.fill();

        // Sunlit wildflowers on the meadow
        for (const fl of W.flowers) {
          g.fillStyle = fl.col;
          g.beginPath(); g.arc(fl.x, fl.y, fl.r, 0, TAU); g.fill();
        }

        // Ambient butterflies once outside
        if (open > 0.25) {
          g.save();
          g.globalAlpha = clamp((open - 0.25) / 0.5) * sceneVis;
          for (let i = 0; i < 4; i++) {
            const t = clock * 0.0014 + i * 1.7;
            const bx = cv.cx + Math.cos(t * 0.9) * (220 + i * 55);
            const by = cv.cy - 60 + Math.sin(t * 1.4) * 90;
            const flp = ctx.flags.reduceMotion ? 0.6 : Math.abs(Math.sin(clock * 0.013 + i * 2));
            g.fillStyle = i % 2 === 0 ? '#ffe498' : '#ff9f84';
            g.beginPath(); g.ellipse(bx - 7, by, 10 * flp + 3, 7, -0.3, 0, TAU); g.fill();
            g.beginPath(); g.ellipse(bx + 7, by, 10 * flp + 3, 7, 0.3, 0, TAU); g.fill();
          }
          g.restore();
        }

        // Cave arch foreground frame that expands outward cleanly as we step out!
        const archR = lerp(245, 1180, open);
        if (open < 0.98) {
          g.save();
          g.beginPath();
          g.rect(120, -100, 2160, 1320);
          g.moveTo(cv.cx - archR, cv.cy + archR * 0.88);
          g.lineTo(cv.cx - archR, cv.cy - archR * 0.08);
          g.arc(cv.cx, cv.cy - archR * 0.08, archR, Math.PI, 0, false);
          g.lineTo(cv.cx + archR, cv.cy + archR * 0.88);
          g.closePath();
          g.fillStyle = '#1a1615';
          g.fill('evenodd');

          // Mossy inner cave rim accents
          g.strokeStyle = '#3e5e46';
          g.lineWidth = lerp(22, 6, open);
          g.beginPath();
          g.arc(cv.cx, cv.cy - archR * 0.08, archR + 4, Math.PI, 0, false);
          g.stroke();

          // Glowing golden stepping footprints leading out of the cave threshold
          const footAlpha = clamp(1 - open * 1.25);
          if (footAlpha > 0.02) {
            g.fillStyle = `rgba(255,228,152,${(0.72 * footAlpha).toFixed(3)})`;
            for (let f = 0; f < 3; f++) {
              const fx = cv.cx + (f % 2 === 0 ? -24 : 24);
              const fy = cv.cy + 205 - f * 44;
              g.beginPath(); g.ellipse(fx, fy, 11, 17, 0, 0, TAU); g.fill();
            }
          }
          g.restore();
        }

        // Interactive butterflies released on tap
        for (const bf of W.butterflies) {
          const flp = Math.abs(Math.sin(bf.ph * 2.2));
          g.save();
          g.globalAlpha = clamp(bf.life) * sceneVis;
          g.fillStyle = bf.col;
          g.beginPath(); g.ellipse(bf.x - 7, bf.y, 11 * flp + 3, 8, -0.35, 0, TAU); g.fill();
          g.beginPath(); g.ellipse(bf.x + 7, bf.y, 11 * flp + 3, 8, 0.35, 0, TAU); g.fill();
          g.restore();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle-bone foot "止" stepping out of cave "凵" -> Kaishu "出"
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
            inkColor: '#fff7e4',
            ghostColor: 'rgba(255,228,152,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '出门', sub: '背上小包迈向广阔世界', badge: '启程' },
          { word: '出现', sub: '从云后或洞口亮晶晶地现身', badge: '现身' },
          { word: '日出', sub: '太阳跃出山海的第一缕晨光', badge: '晨光' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(28,24,22,0.92)';
          g.strokeStyle = 'rgba(255,228,152,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#3e5e46';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff3c9';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fbf3e0';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ffe498';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(24,21,19,${(0.62 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '苔绿石洞里微风轻拂，前方拱形洞口透进一片明亮温暖的晴空。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sStep',
        label: '迈出',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('step', 800, tk));
          ctx.mode('interact');
          ctx.hint('勇敢迈出石洞');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('勇敢迈出石洞', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.A4, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('迈出', '轻轻一点，迈开脚步跨出洞口，去拥抱洞外的阳光花野。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.stepOut = ease.inOut(t);
          }, tk);
        },
      },
      {
        id: 'sMeadow',
        label: '晴野',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('meadow', 800, tk));
          await ctx.caption('晴野', '走出洞穴的一瞬间，蓝天草地豁然开朗，彩蝶在暖金日光里起舞。', tk);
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
            ctx.state.veil = t * 0.72;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '甲骨文下面是洞口，上面是朝外迈出的脚丫，后来演变成今天挺拔的“出”。', tk);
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
            ctx.state.veil = lerp(0.72, 0.34, t);
          }, tk);
          const rows = [
            '出门：背上小包迈向广阔世界。',
            '出现：从云后或洞口亮晶晶地现身。',
            '日出：太阳跃出山海的第一缕晨光。',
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
            ctx.state.veil = lerp(0.34, 0, t);
            ctx.state.morphFade = 1 - t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点晴空，放飞起舞的花野彩蝶');
          const cols = ['#ffe498', '#ff9b82', '#a8e6ff', '#fff7e8'];
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 4; k++) {
              c.state.butterflies.push({
                x: ev.world.x + (c.rand() - 0.5) * 32,
                y: ev.world.y + (c.rand() - 0.5) * 24,
                vx: (c.rand() - 0.5) * 0.16,
                vy: -0.05 - c.rand() * 0.06,
                ph: c.rand() * TAU,
                col: cols[Math.floor(c.rand() * cols.length)],
                life: 1,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.2);
          };
          await ctx.caption('余韵', '每勇敢走出小小的一步，眼前就会亮起一片更大的天地。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
