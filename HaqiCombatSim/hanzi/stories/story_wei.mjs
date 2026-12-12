// Top #18 Hanzi v2 Story: 为 (wèi / wéi) — 牵象同行，用心去做
// Bespoke terracotta dusk trail with gentle baby elephant building a log bridge on hanzi-runtime@2.0.0. Design card: hanzi/docs/top018_wei.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'wei',
  glyph: '为',
  pinyin: 'wèi',
  title: '牵象同行，用心去做',
  subtitle: '伸手牵起温柔的小象，一起用心把难事做成功。',
  tag: '汉字互动故事 · 常用第 18 字',
  meta: '四笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '甲骨文象手牵大象劳作，简体由草书楷化；牵象搭桥为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_wei.html',
  theme: {
    bg: '#241714',
    paper: '#f8eedc',
    accent: '#f2a84b',
    accentHi: '#ffe2ad',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sLead', label: '协力' },
    { id: 'sBridge', label: '成桥' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['点', '撇', '横折钩', '点'],
    introCaption: '为一共四笔：先写左上一点和长撇，再写横折钩和里面一点。',
    doneCaption: '写好了！为，为了的为，作为的为。',
  },
  texts: [
    '牵象同行，用心去做',
    '伸手牵起温柔的小象，一起用心把难事做成功。',
    '汉字互动故事 · 常用第 18 字',
    '四笔规范描红 · 青砖拓片 · 建议开启声音',
    '甲骨文象手牵大象劳作，简体由草书楷化；牵象搭桥为教学情景，书写依规范楷书。',
    '初见', '协力', '成桥', '成字', '写字', '词意', '余韵',
    '牵小象一起搭桥',
    '夕阳古道前横着一条小溪，重重的原木独自搬不动。',
    '伸手牵起小象一起用力，把原木稳稳架成过河的小桥。',
    '小桥搭好，小象开心地甩起长鼻，齐心协力真了不起。',
    '古文字里一只手牵着大象做事，简笔流畅一挥，成了四笔“为”。',
    '为一共四笔：先写左上一点和长撇，再写横折钩和里面一点。',
    '写好了！为，为了的为，作为的为。',
    '为了：心里装着想要守护的人与事。',
    '作为：挽起袖子认真做出的行动。',
    '因为：顺着源头找到事情的原因。',
    '只要肯伸出手认真去做，再大的心愿都能一步步实现。',
    '轻点小象，看它甩起长鼻洒出金色水花',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'harvest');
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261218,
    layout: {
      wide: {
        groundY: 645,
        streamX: 1410,
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        groundY: 710,
        streamX: 1320,
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        lead: { x: 1200, y: 505, z: 1.05 },
        bridge: { x: 1245, y: 490, z: 1.04 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        lead: { x: 1200, y: 550, z: 1.04 },
        bridge: { x: 1200, y: 530, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        bridgeProg: 0,
        trunkWave: 0,
        sunset: 0.25,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        sprays: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        bridgeProg: 0,
        trunkWave: 0,
        sunset: 0.25,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        sprays: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      if (W.trunkWave > 0) W.trunkWave = Math.max(0, W.trunkWave - dt * 0.0018);
      for (let i = W.sprays.length - 1; i >= 0; i--) {
        const s = W.sprays[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 0.00045 * dt;
        s.life -= dt / s.maxLife;
        if (s.life <= 0) W.sprays.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.oracleAlpha * opacity;
      g.strokeStyle = '#ffe0a3';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      // Oracle 為 schematic: upper hand reaching down to elephant trunk & arched back
      g.beginPath();
      g.moveTo(28, 16); g.lineTo(38, 28);
      g.moveTo(42, 12); g.lineTo(44, 28);
      g.moveTo(56, 16); g.lineTo(48, 28);
      // Elephant curved trunk + back + legs
      g.moveTo(42, 34); g.quadraticCurveTo(22, 42, 24, 62);
      g.moveTo(42, 34); g.quadraticCurveTo(78, 36, 76, 62); g.lineTo(76, 84);
      g.moveTo(42, 56); g.lineTo(42, 84);
      g.moveTo(60, 58); g.lineTo(60, 84);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const gy = layout.groundY;
      const sx = layout.streamX;

      // 1. Terracotta sunset ancient road sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#231614', '#331d19', W.sunset));
      sky.addColorStop(0.55, mixCol('#663425', '#8c492d', W.sunset));
      sky.addColorStop(1, mixCol('#9c5a32', '#df9444', W.sunset));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 0.8);
      // Warm glowing sunset orb
      const sunX = portrait ? 1200 : 1550;
      const sunY = gy - 260;
      const sg = g.createRadialGradient(sunX, sunY, 18, sunX, sunY, 310);
      sg.addColorStop(0, 'rgba(255,235,180,0.82)');
      sg.addColorStop(0.45, 'rgba(242,168,75,0.34)');
      sg.addColorStop(1, 'rgba(242,168,75,0)');
      g.fillStyle = sg;
      g.beginPath(); g.arc(sunX, sunY, 310, 0, TAU); g.fill();
      g.fillStyle = '#ffebc0';
      g.beginPath(); g.arc(sunX, sunY, 64, 0, TAU); g.fill();
      g.restore();

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Left & right terracotta riverbanks with sparkling stream gap
        g.fillStyle = '#4e291c';
        g.fillRect(180, gy, sx - 280, 520);
        g.fillRect(sx + 135, gy, 1100, 520);
        // Sparkling blue-gold stream between banks
        const st = g.createLinearGradient(0, gy + 16, 0, gy + 280);
        st.addColorStop(0, '#4d7985');
        st.addColorStop(1, '#1d323b');
        g.fillStyle = st;
        g.fillRect(sx - 105, gy + 18, 246, 520);

        // Wooden log lifted into place as bridge!
        const bp = ease.inOut(W.bridgeProg);
        const logX = lerp(sx - 230, sx + 18, bp);
        const logY = lerp(gy - 18, gy + 6, bp) - Math.sin(bp * Math.PI) * 52;
        g.save();
        g.translate(logX, logY);
        g.rotate(lerp(-0.14, 0, bp));
        g.fillStyle = '#7d4b29';
        g.fillRect(-135, -16, 270, 32);
        g.strokeStyle = '#d49a60';
        g.lineWidth = 3;
        g.strokeRect(-135, -16, 270, 32);
        g.restore();

        // Friendly baby elephant silhouette standing on left bank
        const ex = lerp(sx - 310, sx - 160, bp);
        const ey = gy - 78;
        const bob = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.003) * 4;
        g.save();
        g.translate(ex, ey + bob);
        // Legs
        g.fillStyle = '#5e5a63';
        g.fillRect(-62, 22, 26, 62);
        g.fillRect(-20, 24, 24, 60);
        g.fillRect(24, 22, 26, 62);
        // Rounded body
        g.fillStyle = '#74707a';
        g.beginPath(); g.ellipse(-8, 4, 86, 58, 0, 0, TAU); g.fill();
        // Head & big gentle ear
        g.beginPath(); g.arc(68, -22, 46, 0, TAU); g.fill();
        g.fillStyle = '#8b8591';
        g.beginPath(); g.ellipse(42, -16, 28, 40, -0.25, 0, TAU); g.fill();
        // Curved expressive trunk (waves happily!)
        const lift = Math.sin(W.trunkWave * Math.PI) * 56 + bp * 18;
        g.strokeStyle = '#74707a';
        g.lineWidth = 18;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(106, -12);
        g.quadraticCurveTo(148, 8 - lift * 0.6, 134, 48 - lift);
        g.stroke();
        // Warm ivory little tusk & bright eye
        g.strokeStyle = '#f5ead6';
        g.lineWidth = 6;
        g.beginPath(); g.moveTo(96, 2); g.quadraticCurveTo(116, 12, 124, 2); g.stroke();
        g.fillStyle = '#1b1a20';
        g.beginPath(); g.arc(82, -32, 5, 0, TAU); g.fill();
        g.fillStyle = '#fff5e0';
        g.beginPath(); g.arc(84, -34, 2, 0, TAU); g.fill();
        g.restore();

        // Golden water spray droplets in finale
        for (const sp of W.sprays) {
          g.fillStyle = `rgba(255,234,175,${clamp(sp.life).toFixed(3)})`;
          g.beginPath(); g.arc(sp.x, sp.y, sp.r, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle hand-leading-elephant ("為") -> Kaishu "为"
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
            inkColor: '#f8eedc',
            ghostColor: 'rgba(242,168,75,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '为了', sub: '心里装着想守护的人与事', badge: '心愿' },
          { word: '作为', sub: '挽起袖子认真做出的行动', badge: '读 wéi' },
          { word: '因为', sub: '顺着源头找到事情的原因', badge: '缘由' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(34,21,18,0.9)';
          g.strokeStyle = 'rgba(242,168,75,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#6e3927';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 88, 34);
          g.fillStyle = '#ffe2ad';
          g.font = '600 18px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 70, -ch / 2 + 42);

          g.fillStyle = '#f8eedc';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f2a84b';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(26,16,14,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.water(0.5, 0.04);
          await ctx.caption('初见', '夕阳古道前横着一条小溪，重重的原木独自搬不动。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sLead',
        label: '协力',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('lead', 800, tk));
          ctx.mode('interact');
          ctx.hint('牵小象一起搭桥');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('牵小象一起搭桥', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.D4, 0.1, 1.1);
              finish();
            }
          };
          await ctx.caption('协力', '伸手牵起小象一起用力，把原木稳稳架成过河的小桥。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.stamp();
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.bridgeProg = ease.inOut(t);
            ctx.state.sunset = lerp(0.25, 0.95, t);
          }, tk);
        },
      },
      {
        id: 'sBridge',
        label: '成桥',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('bridge', 800, tk));
          ctx.state.trunkWave = 1;
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.1);
          await ctx.caption('成桥', '小桥搭好，小象开心地甩起长鼻，齐心协力真了不起。', tk);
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
          await ctx.caption('成字', '古文字里一只手牵着大象做事，简笔流畅一挥，成了四笔“为”。', tk);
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
            '为了：心里装着想要守护的人与事。',
            '作为：挽起袖子认真做出的行动。',
            '因为：顺着源头找到事情的原因。',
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
          ctx.hint('轻点小象，看它甩起长鼻洒出金色水花');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.trunkWave = 1;
            const ox = c.layout.streamX - 24;
            const oy = c.layout.groundY - 95;
            for (let k = 0; k < 12; k++) {
              c.state.sprays.push({
                x: ox, y: oy,
                vx: 0.06 + c.rand() * 0.16,
                vy: -0.18 - c.rand() * 0.15,
                r: 3.5 + c.rand() * 3.5,
                life: 1,
                maxLife: 1100 + c.rand() * 600,
              });
            }
            c.sound.water(0.38, 0.05);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '只要肯伸出手认真去做，再大的心愿都能一步步实现。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
