// Top #21 Hanzi v2 Story: 地 (dì / de) — 辽阔大地，万物安居
// Bespoke sunlit spring prairie horizon with blooming wildflowers & soaring kite on hanzi-runtime@2.0.0. Design card: hanzi/docs/top021_di.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'di',
  glyph: '地',
  pinyin: 'dì',
  title: '辽阔大地，万物安居',
  subtitle: '春风吹过辽阔大地，泥土苏醒，花草与风筝都在这里安家。',
  tag: '汉字互动故事 · 常用第 21 字',
  meta: '六笔规范描红 · 竹简底板 · 建议开启声音',
  note: '形声字，提土旁表大地、也字表音；春原铺绿为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_di.html',
  theme: {
    bg: '#193c5c',
    paper: '#f8f5e6',
    accent: '#8cd478',
    accentHi: '#e4fad9',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sGreen', label: '铺绿' },
    { id: 'sBloom', label: '生机' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['横', '竖', '提', '横折钩', '竖', '竖弯钩'],
    introCaption: '地一共六笔：先写左边的提土旁，再写右边的也字。',
    doneCaption: '写好了！地，大地的地，地方的地。',
  },
  texts: [
    '辽阔大地，万物安居',
    '春风吹过辽阔大地，泥土苏醒，花草与风筝都在这里安家。',
    '汉字互动故事 · 常用第 21 字',
    '六笔规范描红 · 竹简底板 · 建议开启声音',
    '形声字，提土旁表大地、也字表音；春原铺绿为教学意境，书写依规范楷书。',
    '初见', '铺绿', '生机', '成字', '写字', '词意', '余韵',
    '春风铺绿大地',
    '冬雪刚刚融化，宽广的褐色原野正等着一阵暖风唤醒。',
    '轻轻拂过原野，看嫩绿草毯一路铺向远方天边。',
    '野花绽开，纸鸢升空，辽阔的大地稳稳托住世间万物。',
    '左边提土旁代表厚实泥土，右边也字表音，合成宽广的“地”。',
    '地一共六笔：先写左边的提土旁，再写右边的也字。',
    '写好了！地，大地的地，地方的地。',
    '大地：承载江河与万物的宽广怀抱。',
    '地方：心里最喜欢去的那个去处。',
    '开心地：高高兴兴向前奔跑的样子。',
    '脚下踏着温暖大地，抬头便有整片自由蓝天。',
    '轻点春空，放飞随风起舞的蒲公英绒球',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'harvest');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeMeadow(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 28 }, () => ({
      x: 340 + r() * 1720,
      y: 25 + r() * 210,
      col: ['#fff4b8', '#f5a9b8', '#ffffff', '#ffd37a'][Math.floor(r() * 4)],
      r: 4 + r() * 4.5,
      th: r() * 0.75,
    }));
  }

  return {
    ...meta,
    seed: 20261221,
    layout: {
      wide: { horizonY: 560, kite: { x: 1460, y: 270 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { horizonY: 615, kite: { x: 1290, y: 295 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        green: { x: 1200, y: 515, z: 1.05 },
        bloom: { x: 1230, y: 485, z: 1.0 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        green: { x: 1200, y: 555, z: 1.04 },
        bloom: { x: 1200, y: 525, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        spring: 0,
        kiteRise: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        flowers: makeMeadow(2101),
        seeds: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        spring: 0,
        kiteRise: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        flowers: makeMeadow(2101),
        seeds: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.seeds.length - 1; i >= 0; i--) {
        const s = W.seeds[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt / 2400;
        if (s.life <= 0) W.seeds.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#e4fad9';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      g.beginPath();
      // Left "土"
      g.moveTo(14, 46); g.lineTo(36, 46);
      g.moveTo(25, 22); g.lineTo(25, 76);
      g.moveTo(12, 78); g.lineTo(38, 68);
      // Right "也"
      g.moveTo(38, 48); g.lineTo(80, 36); g.lineTo(74, 62);
      g.moveTo(58, 18); g.lineTo(58, 68);
      g.moveTo(45, 36); g.lineTo(45, 72); g.quadraticCurveTo(45, 84, 66, 84); g.lineTo(86, 84); g.lineTo(86, 72);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const hy = layout.horizonY;
      const kt = layout.kite;

      // 1. Wide prairie blue sky warming into bright spring
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#16314c', '#1e5b8c', W.spring));
      sky.addColorStop(0.55, mixCol('#2c5270', '#58a3cc', W.spring));
      sky.addColorStop(1, '#3b2b1d');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 0.8);
      // Rolling distant mountain silhouettes
      g.fillStyle = mixCol('#364d59', '#3f7a68', W.spring);
      g.beginPath();
      g.moveTo(160, hy + 20);
      g.quadraticCurveTo(680, hy - 140, 1180, hy - 55);
      g.quadraticCurveTo(1700, hy - 155, 2240, hy - 20);
      g.lineTo(2240, hy + 20);
      g.closePath();
      g.fill();
      g.restore();

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Broad earth horizon transitioning from rich brown soil to lush spring prairie
        const ground = g.createLinearGradient(0, hy, 0, 1160);
        ground.addColorStop(0, mixCol('#754e2e', '#589c52', W.spring));
        ground.addColorStop(0.45, mixCol('#593b22', '#3c733d', W.spring));
        ground.addColorStop(1, '#261a11');
        g.fillStyle = ground;
        g.beginPath();
        g.moveTo(160, camera.bottomEdge(1160));
        g.lineTo(160, hy + 24);
        g.quadraticCurveTo(1200, hy - 44, 2240, hy + 24);
        g.lineTo(2240, camera.bottomEdge(1160));
        g.closePath();
        g.fill();

        // Winding earth path across the prairie
        g.fillStyle = mixCol('#8c623d', '#c49866', W.spring * 0.7);
        g.beginPath();
        g.moveTo(1165, hy - 8);
        g.quadraticCurveTo(1100, hy + 120, 960, camera.bottomEdge(1120));
        g.lineTo(1250, camera.bottomEdge(1120));
        g.quadraticCurveTo(1235, hy + 120, 1215, hy - 8);
        g.closePath();
        g.fill();

        // Wildflowers popping open across the green prairie
        for (const fl of W.flowers) {
          const bloom = clamp((W.spring - fl.th) * 3.5);
          if (bloom <= 0.02) continue;
          g.fillStyle = fl.col;
          g.beginPath();
          g.arc(fl.x, hy + fl.y, fl.r * ease.out(bloom), 0, TAU);
          g.fill();
        }

        // Soaring spring diamond kite tethered to the meadow
        if (W.kiteRise > 0.02) {
          const kr = ease.out(W.kiteRise);
          const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0028) * 18;
          const kx = kt.x + sway;
          const ky = lerp(hy + 15, kt.y, kr);
          g.strokeStyle = 'rgba(255,248,226,0.58)';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(1140, hy + 135);
          g.quadraticCurveTo(lerp(1140, kx, 0.5) - 35, lerp(hy + 135, ky, 0.5) + 45, kx, ky);
          g.stroke();
          // Diamond kite body
          g.save();
          g.translate(kx, ky);
          g.rotate(0.18 + sway * 0.004);
          g.fillStyle = '#e05a42';
          g.beginPath();
          g.moveTo(0, -34); g.lineTo(26, 0); g.lineTo(0, 38); g.lineTo(-26, 0); g.closePath();
          g.fill();
          g.strokeStyle = '#ffebad';
          g.lineWidth = 2.4;
          g.stroke();
          g.restore();
        }

        // Floating dandelion puffs in finale
        for (const s of W.seeds) {
          g.fillStyle = `rgba(255,252,238,${clamp(s.life).toFixed(3)})`;
          g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill();
          g.strokeStyle = `rgba(255,252,238,${(clamp(s.life) * 0.7).toFixed(3)})`;
          g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x, s.y + 12); g.stroke();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Seal "土 + 也" -> Kaishu "地"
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
            inkColor: '#f8f5e6',
            ghostColor: 'rgba(140,212,120,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '大地', sub: '承载江河与万物的宽广怀抱', badge: '厚土' },
          { word: '地方', sub: '心里最喜欢去的那个去处', badge: '处所' },
          { word: '开心地', sub: '高高兴兴向前奔跑的样子', badge: '读 de' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(20,48,66,0.9)';
          g.strokeStyle = 'rgba(140,212,120,0.72)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#4c8248';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 84, 34);
          g.fillStyle = '#f8f5e6';
          g.font = '600 18px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 68, -ch / 2 + 42);

          g.fillStyle = '#f8f5e6';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#bfe8a8';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(18,38,54,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 540);
          await ctx.caption('初见', '冬雪刚刚融化，宽广的褐色原野正等着一阵暖风唤醒。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGreen',
        label: '铺绿',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('green', 800, tk));
          ctx.mode('interact');
          ctx.hint('春风铺绿大地');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('春风铺绿大地', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E4, 0.1, 1.1);
              finish();
            }
          };
          await ctx.caption('铺绿', '轻轻拂过原野，看嫩绿草毯一路铺向远方天边。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.1);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.spring = ease.out(t);
            ctx.state.kiteRise = ease.out(t);
          }, tk);
        },
      },
      {
        id: 'sBloom',
        label: '生机',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('bloom', 800, tk));
          await ctx.caption('生机', '野花绽开，纸鸢升空，辽阔的大地稳稳托住世间万物。', tk);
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
          await ctx.caption('成字', '左边提土旁代表厚实泥土，右边也字表音，合成宽广的“地”。', tk);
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
            '大地：承载江河与万物的宽广怀抱。',
            '地方：心里最喜欢去的那个去处。',
            '开心地：高高兴兴向前奔跑的样子。',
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
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点春空，放飞随风起舞的蒲公英绒球');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 6; k++) {
              c.state.seeds.push({
                x: ev.world.x + (c.rand() - 0.5) * 45,
                y: ev.world.y + (c.rand() - 0.5) * 35,
                vx: 0.04 + c.rand() * 0.05,
                vy: -0.025 - c.rand() * 0.035,
                r: 4 + c.rand() * 3,
                life: 1,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '脚下踏着温暖大地，抬头便有整片自由蓝天。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
