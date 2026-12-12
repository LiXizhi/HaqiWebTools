// Top #19 Hanzi v2 Story: 和 (hé) — 稻香笛韵，声声相和
// Bespoke late-autumn golden rice terrace & jade bamboo flute soundscape on hanzi-runtime@2.0.0. Design card: hanzi/docs/top019_he.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'he',
  glyph: '和',
  pinyin: 'hé',
  title: '稻香笛韵，声声相和',
  subtitle: '秋风吹过稻田，竹笛声与稻浪沙沙一唱一和，温柔又动听。',
  tag: '汉字互动故事 · 常用第 19 字',
  meta: '八笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '形声字，从口表发声应和、禾字表音；稻田竹笛为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_he.html',
  theme: {
    bg: '#13232b',
    paper: '#fff6e0',
    accent: '#e0b14d',
    accentHi: '#ffebad',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sFlute', label: '吹笛' },
    { id: 'sEcho', label: '相和' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '横', '竖', '撇', '点', '竖', '横折', '横'],
    introCaption: '和一共八笔：先写左边的禾木旁，再写右边的口字。',
    doneCaption: '写好了！和，和平的和，你和我的和。',
  },
  texts: [
    '稻香笛韵，声声相和',
    '秋风吹过稻田，竹笛声与稻浪沙沙一唱一和，温柔又动听。',
    '汉字互动故事 · 常用第 19 字',
    '八笔规范描红 · 宣纸米字格 · 建议开启声音',
    '形声字，从口表发声应和、禾字表音；稻田竹笛为教学意境，书写依规范楷书。',
    '初见', '吹笛', '相和', '成字', '写字', '词意', '余韵',
    '吹响翠玉竹笛',
    '青黛远山下，一片沉甸甸的晚秋稻田静静听着风声。',
    '轻轻吹响翠玉竹笛，看看稻浪会怎样跟着节奏回应。',
    '笛声清越，稻穗沙沙相和，两道金波交融成温柔的和弦。',
    '左边是饱满的禾，右边是歌唱的口，声音相应就成了“和”。',
    '和一共八笔：先写左边的禾木旁，再写右边的口字。',
    '写好了！和，和平的和，你和我的和。',
    '和平：大家彼此相待温柔、安宁无争。',
    '温和：像秋日暖阳一样让人舒服。',
    '你和我：把两个好朋友轻轻连在一起。',
    '你唱一句、我应一声，世界因为相和而格外动听。',
    '轻点秋空，奏出五声竹笛和弦',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'harvest');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeRice(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 28 }, (_, i) => ({
      x: 340 + i * 62 + (r() - 0.5) * 18,
      h: 120 + r() * 75,
      ph: i * 0.42,
    }));
  }

  return {
    ...meta,
    seed: 20261219,
    layout: {
      wide: {
        flute: { cx: 1200, cy: 360, len: 420 },
        riceY: 725,
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        flute: { cx: 1200, cy: 425, len: 350 },
        riceY: 810,
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        flute: { x: 1200, y: 470, z: 1.06 },
        echo: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        flute: { x: 1200, y: 515, z: 1.04 },
        echo: { x: 1200, y: 525, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    interactionProgress({ state }) { return Math.min(1, state.notesPlayed / 2); },
    createState() {
      return {
        harmony: 0.15,
        notesPlayed: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        rice: makeRice(1901),
        waves: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        harmony: 0.15,
        notesPlayed: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        rice: makeRice(1901),
        waves: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.waves.length - 1; i >= 0; i--) {
        W.waves[i].t += dt * 0.0012;
        if (W.waves[i].t >= 1) W.waves.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffebad';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      // Left "禾" (nodding grain stalk)
      g.beginPath();
      g.moveTo(42, 16); g.quadraticCurveTo(28, 22, 18, 28);
      g.moveTo(14, 44); g.lineTo(48, 44);
      g.moveTo(32, 22); g.lineTo(32, 86);
      g.moveTo(32, 44); g.quadraticCurveTo(22, 64, 12, 76);
      g.moveTo(32, 48); g.lineTo(46, 66);
      // Right "口" (singing mouth)
      if (g.roundRect) g.roundRect(56, 38, 28, 32, 6);
      else g.rect(56, 38, 28, 32);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const fl = layout.flute;
      const ry = layout.riceY;

      // 1. Late-autumn misty teal mountain sky warming with harmony
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#102028', '#1d3e49', W.harmony));
      sky.addColorStop(0.58, mixCol('#223f48', '#3c6b6d', W.harmony));
      sky.addColorStop(1, '#1d2b24');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 0.75);
      // Layered misty teal ridges
      g.fillStyle = mixCol('#1b333c', '#2a535a', W.harmony);
      g.beginPath();
      g.moveTo(180, ry + 80);
      g.quadraticCurveTo(640, ry - 270, 1140, ry - 140);
      g.quadraticCurveTo(1640, ry - 300, 2220, ry - 110);
      g.lineTo(2220, ry + 80);
      g.closePath();
      g.fill();
      g.restore();

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Golden autumn rice terrace bank
        g.fillStyle = '#4c3e20';
        camera.fillGround(g, ry - 8);

        // Nodding golden rice stalks responding in wave rhythm
        for (const r of W.rice) {
          const sway = ctx.flags.reduceMotion
            ? 8
            : Math.sin(clock * 0.0024 + r.ph) * (8 + W.harmony * 22);
          g.strokeStyle = mixCol('#b88e36', '#f2c85b', W.harmony);
          g.lineWidth = 4.5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(r.x, ry + 6);
          g.quadraticCurveTo(r.x + sway * 0.4, ry - r.h * 0.55, r.x + sway, ry - r.h);
          // Drooping plump rice panicle arc
          g.quadraticCurveTo(r.x + sway + 24, ry - r.h - 14, r.x + sway + 42, ry - r.h + 24);
          g.stroke();
        }

        // Floating jade-green bamboo flute ("笛") with crimson tassel
        const bob = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.002) * 8;
        const fx0 = fl.cx - fl.len / 2;
        const fy = fl.cy + bob;
        // Soft harmonic glow around flute
        const fg = g.createRadialGradient(fl.cx, fy, 18, fl.cx, fy, 240);
        fg.addColorStop(0, `rgba(255,235,173,${(0.2 + W.harmony * 0.45).toFixed(3)})`);
        fg.addColorStop(1, 'rgba(255,235,173,0)');
        g.fillStyle = fg;
        g.beginPath(); g.arc(fl.cx, fy, 240, 0, TAU); g.fill();

        // Flute tube
        const tube = g.createLinearGradient(0, fy - 14, 0, fy + 14);
        tube.addColorStop(0, '#8ee0af');
        tube.addColorStop(0.5, '#4da377');
        tube.addColorStop(1, '#265c42');
        g.fillStyle = tube;
        g.beginPath();
        if (g.roundRect) g.roundRect(fx0, fy - 14, fl.len, 28, 12);
        else g.rect(fx0, fy - 14, fl.len, 28);
        g.fill();
        // Finger holes glowing gold as notes play
        for (let k = 0; k < 6; k++) {
          const hx = fx0 + fl.len * (0.28 + k * 0.1);
          g.fillStyle = k < W.notesPlayed * 2 ? '#fff0b3' : '#18362a';
          g.beginPath(); g.arc(hx, fy, 6, 0, TAU); g.fill();
        }
        // Crimson tassel hanging from right end
        g.strokeStyle = '#c2402c';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(fx0 + fl.len - 22, fy + 14);
        g.quadraticCurveTo(fx0 + fl.len - 12, fy + 62, fx0 + fl.len - 28, fy + 92);
        g.stroke();

        // Expanding golden pentatonic sound rings
        for (const wv of W.waves) {
          g.strokeStyle = `rgba(255,235,173,${((1 - wv.t) * 0.85).toFixed(3)})`;
          g.lineWidth = 3.2 * (1 - wv.t) + 1;
          g.beginPath();
          g.arc(wv.x, wv.y, 18 + wv.t * 230, 0, TAU);
          g.stroke();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Seal "禾 + 口" -> Kaishu "和"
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
            inkColor: '#fff6e0',
            ghostColor: 'rgba(224,177,77,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '和平', sub: '彼此相待温柔安宁无争', badge: '安宁' },
          { word: '温和', sub: '像秋日暖阳一样舒服', badge: '温柔' },
          { word: '你和我', sub: '把两个好朋友轻轻相连', badge: '相伴' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(18,35,43,0.9)';
          g.strokeStyle = 'rgba(224,177,77,0.72)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#4da377';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff6e0';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff6e0';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ffebad';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(14,28,35,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 540);
          await ctx.caption('初见', '青黛远山下，一片沉甸甸的晚秋稻田静静听着风声。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sFlute',
        label: '吹笛',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('flute', 800, tk));
          ctx.mode('interact');
          ctx.hint('吹响翠玉竹笛');
          const blow = () => {
            ctx.state.notesPlayed++;
            const fl = ctx.layout.flute;
            ctx.state.waves.push({ x: fl.cx, y: fl.cy, t: 0 });
            ctx.sound.bell(RT.PENTA[(ctx.state.notesPlayed + 2) % RT.PENTA.length], 0.09);
            ctx.sound.pluck(RT.PENTA[(ctx.state.notesPlayed + 4) % RT.PENTA.length], 0.08, 1.3);
          };
          ctx.action('吹响翠玉竹笛', blow);
          this.onPointer = (c, ev) => { if (ev.type === 'down') blow(); };
          await ctx.caption('吹笛', '轻轻吹响翠玉竹笛，看看稻浪会怎样跟着节奏回应。', tk, 120);
          while (ctx.state.notesPlayed < 2) {
            ctx.state.harmony = lerp(ctx.state.harmony, clamp(0.15 + ctx.state.notesPlayed * 0.42), 0.12);
            await ctx.frame(tk);
            if (ctx.flags.AUTO) { blow(); blow(); }
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.harmony = lerp(ctx.state.harmony, 1, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sEcho',
        label: '相和',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('echo', 800, tk));
          ctx.state.waves.push({ x: ctx.layout.flute.cx, y: ctx.layout.flute.cy, t: 0 });
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.1);
          await ctx.caption('相和', '笛声清越，稻穗沙沙相和，两道金波交融成温柔的和弦。', tk);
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
          await ctx.caption('成字', '左边是饱满的禾，右边是歌唱的口，声音相应就成了“和”。', tk);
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
            '和平：大家彼此相待温柔、安宁无争。',
            '温和：像秋日暖阳一样让人舒服。',
            '你和我：把两个好朋友轻轻连在一起。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 4) % RT.PENTA.length], 0.09, 1.2);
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
          ctx.hint('轻点秋空，奏出五声竹笛和弦');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.waves.push({ x: ev.world.x, y: ev.world.y, t: 0 });
            const idx = Math.floor(clamp((ev.world.x - 400) / 1600) * 7) + 2;
            c.sound.bell(RT.PENTA[idx % RT.PENTA.length], 0.08);
            c.sound.pluck(RT.PENTA[(idx + 2) % RT.PENTA.length], 0.07, 1.2);
          };
          await ctx.caption('余韵', '你唱一句、我应一声，世界因为相和而格外动听。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
