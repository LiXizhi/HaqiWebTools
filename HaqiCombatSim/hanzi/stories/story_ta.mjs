// Top #10 Hanzi v2 Story: 他 (tā) — 街灯彼岸，遇见同伴
// Bespoke rainy Jiangnan arched stone bridge with glowing warm lanterns on hanzi-runtime@2.0.0. Design card: hanzi/docs/top010_ta.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'ta',
  glyph: '他',
  pinyin: 'tā',
  title: '街灯彼岸，遇见同伴',
  subtitle: '雨夜石桥那一端，一盏回晃的暖灯，让我们遇见了“他”。',
  tag: '汉字互动故事 · 常用第 10 字',
  meta: '五笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '形声字，左旁表人、右旁表音；雨桥挥灯为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_ta.html',
  theme: {
    bg: '#121c29',
    paper: '#fff3dd',
    accent: '#f59c4d',
    accentHi: '#ffe4b3',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sWave', label: '挥灯' },
    { id: 'sMeet', label: '相迎' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '竖', '横折钩', '竖', '竖弯钩'],
    introCaption: '他一共五笔：先写左边的单人旁，再写右边的也字。',
    doneCaption: '写好了！他，他们的他，他人的他。',
  },
  texts: [
    '街灯彼岸，遇见同伴',
    '雨夜石桥那一端，一盏回晃的暖灯，让我们遇见了“他”。',
    '汉字互动故事 · 常用第 10 字',
    '五笔规范描红 · 宣纸米字格 · 建议开启声音',
    '形声字，左旁表人、右旁表音；雨桥挥灯为教学情景，书写依规范楷书。',
    '初见', '挥灯', '相迎', '成字', '写字', '词意', '余韵',
    '举灯打招呼',
    '细雨落在青石桥上，对岸有一盏温暖的小灯在轻轻晃动。',
    '举起手里的暖灯挥一挥，向对岸的同伴打声招呼吧。',
    '他笑着晃了晃灯笼，撑着油纸伞踏上石桥向你走来。',
    '左边单人旁表人，右边也字表音，合成亲切的“他”字。',
    '他一共五笔：先写左边的单人旁，再写右边的也字。',
    '写好了！他，他们的他，他人的他。',
    '他们：远方一同走来的朋友们。',
    '他人：除了自己之外遇到的每一位伙伴。',
    '其他：留给更多可能的小小惊喜。',
    '在桥上遇见的每一位同行人，都让夜路多了一盏灯。',
    '轻点河面，放出一盏随波漂流的河灯',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'night');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeRain(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 46 }, () => ({
      x: 240 + r() * 1920,
      y: r() * 960,
      len: 16 + r() * 24,
      spd: 0.45 + r() * 0.35,
    }));
  }

  return {
    ...meta,
    seed: 20261210,
    layout: {
      wide: {
        bridgeY: 575,
        span: 430,
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        bridgeY: 615,
        span: 330,
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        wave: { x: 1200, y: 500, z: 1.05 },
        meet: { x: 1200, y: 485, z: 1.08 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 505, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        wave: { x: 1200, y: 540, z: 1.04 },
        meet: { x: 1200, y: 525, z: 1.06 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 545, z: 0.96 },
      },
    },
    createState() {
      return {
        wave: 0,
        walk: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        rain: makeRain(1001),
        riverLanterns: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        wave: 0,
        walk: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        rain: makeRain(1001),
        riverLanterns: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const spd = ctx.flags.reduceMotion ? 0.25 : 1;
      for (const r of W.rain) {
        r.x -= r.spd * 0.22 * dt * spd;
        r.y += r.spd * dt * spd;
        if (r.y > 980) { r.y = -30; r.x = 240 + ctx.rand() * 1920; }
      }
      for (const l of W.riverLanterns) {
        l.x += l.vx * dt * spd;
        if (l.x > 2100) l.x = 320;
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffe0a8';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      // Left "亻" standing figure + right "也" sweeping curve
      g.beginPath();
      g.moveTo(31, 18); g.quadraticCurveTo(22, 38, 13, 52);
      g.moveTo(24, 38); g.lineTo(24, 84);
      g.moveTo(36, 48); g.lineTo(78, 36); g.lineTo(74, 62);
      g.moveTo(58, 18); g.lineTo(58, 66);
      g.moveTo(44, 36); g.lineTo(44, 72); g.quadraticCurveTo(44, 84, 64, 84); g.lineTo(84, 84); g.lineTo(84, 72);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const by = layout.bridgeY;
      const sp = layout.span;

      // 1. Rainy Jiangnan indigo night sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0d1521');
      sky.addColorStop(0.55, '#1d2f42');
      sky.addColorStop(1, '#101a26');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Canal water plane below bridge
        const water = g.createLinearGradient(0, by + 56, 0, 1180);
        water.addColorStop(0, '#162738');
        water.addColorStop(1, '#0b141f');
        g.fillStyle = water;
        camera.fillGround(g, by + 56);
        surroundings.water(ctx, clock, by + 56, 1200);

        // Distant canal houses silhouette
        g.fillStyle = '#14202e';
        g.fillRect(240, by - 125, 340, 185);
        g.fillRect(1820, by - 140, 340, 200);
        // Warm distant window lights
        g.fillStyle = 'rgba(245,176,94,0.45)';
        g.fillRect(310, by - 78, 34, 42);
        g.fillRect(1910, by - 88, 34, 44);

        // Arched Jiangnan stone bridge
        g.fillStyle = '#2c4254';
        g.beginPath();
        g.moveTo(1200 - sp - 180, by + 70);
        g.lineTo(1200 - sp, by + 40);
        g.quadraticCurveTo(1200, by - 115, 1200 + sp, by + 40);
        g.lineTo(1200 + sp + 180, by + 70);
        g.lineTo(1200 + sp + 180, by + 88);
        g.lineTo(1200 + sp * 0.65, by + 88);
        g.arc(1200, by + 88, sp * 0.65, 0, Math.PI, true);
        g.lineTo(1200 - sp - 180, by + 88);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(180,210,232,0.28)';
        g.lineWidth = 3;
        g.stroke();

        // Helper for figure standing on the bridge parabola
        const bridgeYAt = x => {
          const u = clamp((x - (1200 - sp)) / (sp * 2));
          return (1 - u) * (1 - u) * (by + 40) + 2 * (1 - u) * u * (by - 115) + u * u * (by + 40);
        };

        const drawTraveler = (x, dir, waveAmt) => {
          const y = bridgeYAt(x);
          const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.006 * (1 + waveAmt)) * (4 + waveAmt * 14);
          // Lantern glow
          const lx = x + dir * 42 + sway * 0.4;
          const ly = y - 62 - waveAmt * 14;
          const lg = g.createRadialGradient(lx, ly, 6, lx, ly, 130 + waveAmt * 40);
          lg.addColorStop(0, 'rgba(255,232,175,0.85)');
          lg.addColorStop(0.45, 'rgba(245,156,77,0.32)');
          lg.addColorStop(1, 'rgba(245,156,77,0)');
          g.fillStyle = lg;
          g.beginPath(); g.arc(lx, ly, 130 + waveAmt * 40, 0, TAU); g.fill();

          // Cloak & head silhouette
          g.fillStyle = '#182433';
          g.beginPath();
          g.arc(x, y - 92, 14, 0, TAU);
          g.fill();
          g.beginPath();
          g.moveTo(x - 18, y); g.lineTo(x - 12, y - 76); g.lineTo(x + 12, y - 76); g.lineTo(x + 18, y); g.closePath();
          g.fill();

          // Oiled-paper umbrella
          g.fillStyle = '#b95a3c';
          g.beginPath();
          g.arc(x - dir * 4, y - 104, 42, Math.PI, TAU);
          g.closePath();
          g.fill();
          g.strokeStyle = '#f5cfa0';
          g.lineWidth = 2;
          g.stroke();

          // Held warm lantern
          g.fillStyle = '#ffe5aa';
          g.beginPath(); g.ellipse(lx, ly, 12, 16, 0, 0, TAU); g.fill();

          // Shimmering water reflection underneath
          g.fillStyle = 'rgba(245,176,94,0.22)';
          g.beginPath(); g.ellipse(lx, by + 150 + (by - y) * 0.4, 34, 10, 0, 0, TAU); g.fill();
        };

        const leftX = lerp(1200 - sp * 0.72, 1200 - 54, ease.inOut(W.walk));
        const rightX = lerp(1200 + sp * 0.72, 1200 + 54, ease.inOut(W.walk));
        drawTraveler(leftX, 1, W.wave);
        drawTraveler(rightX, -1, Math.max(0.25, W.wave));

        // Floating river lanterns in finale
        for (const l of W.riverLanterns) {
          const lg = g.createRadialGradient(l.x, l.y, 3, l.x, l.y, 44);
          lg.addColorStop(0, 'rgba(255,232,175,0.82)');
          lg.addColorStop(1, 'rgba(245,156,77,0)');
          g.fillStyle = lg;
          g.beginPath(); g.arc(l.x, l.y, 44, 0, TAU); g.fill();
          g.fillStyle = '#ffdf9e';
          g.fillRect(l.x - 9, l.y - 10, 18, 12);
        }

        // Gentle diagonal rain
        g.strokeStyle = 'rgba(190,218,242,0.26)';
        g.lineWidth = 1.6;
        g.beginPath();
        for (const r of W.rain) {
          g.moveTo(r.x, r.y);
          g.lineTo(r.x - r.len * 0.22, r.y + r.len);
        }
        g.stroke();
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Seal "亻 + 也" -> Kaishu "他"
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
            inkColor: '#fff3dd',
            ghostColor: 'rgba(245,156,77,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '他们', sub: '远方一同走来的朋友们', badge: '同伴' },
          { word: '他人', sub: '除了自己遇到的每位伙伴', badge: '遇见' },
          { word: '其他', sub: '留给更多可能的小惊喜', badge: '延伸' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(18,28,41,0.9)';
          g.strokeStyle = 'rgba(245,156,77,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#b95a3c';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff3dd';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff3dd';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f5b878';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(14,22,34,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.water(0.5, 0.04);
          await ctx.caption('初见', '细雨落在青石桥上，对岸有一盏温暖的小灯在轻轻晃动。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sWave',
        label: '挥灯',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('wave', 800, tk));
          ctx.mode('interact');
          ctx.hint('举灯打招呼');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('举灯打招呼', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.A4, 0.1, 1.1);
              finish();
            }
          };
          await ctx.caption('挥灯', '举起手里的暖灯挥一挥，向对岸的同伴打声招呼吧。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(700 * ctx.flags.motionScale, t => {
            ctx.state.wave = Math.sin(t * Math.PI);
          }, tk);
        },
      },
      {
        id: 'sMeet',
        label: '相迎',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('meet', 850, tk));
          ctx.sound.bell(ctx.sound.NOTE.D5, 0.1);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.walk = ease.inOut(t);
          }, tk);
          await ctx.caption('相迎', '他笑着晃了晃灯笼，撑着油纸伞踏上石桥向你走来。', tk);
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
          await ctx.caption('成字', '左边单人旁表人，右边也字表音，合成亲切的“他”字。', tk);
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
            '他们：远方一同走来的朋友们。',
            '他人：除了自己之外遇到的每一位伙伴。',
            '其他：留给更多可能的小小惊喜。',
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
          ctx.hint('轻点河面，放出一盏随波漂流的河灯');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.riverLanterns.push({
              x: ev.world.x,
              y: Math.max(c.layout.bridgeY + 95, ev.world.y),
              vx: 0.04 + c.rand() * 0.03,
            });
            if (c.state.riverLanterns.length > 20) c.state.riverLanterns.shift();
            c.sound.water(0.35, 0.04);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 5) + 3], 0.08, 1.1);
          };
          await ctx.caption('余韵', '在桥上遇见的每一位同行人，都让夜路多了一盏灯。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
