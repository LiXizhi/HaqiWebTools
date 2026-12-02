// Top #4 Hanzi v2 Story: 不 (bù) — 花萼托苞，轻轻摇头
// Bespoke moonlit magnolia courtyard world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top004_bu.md.

export const meta = {
  id: 'bu',
  glyph: '不',
  pinyin: 'bù',
  title: '花萼托苞，轻轻摇头',
  subtitle: '还没准备好时，可以像花萼托着花苞一样，稳稳摇摇头说“不”。',
  tag: '汉字互动故事 · 常用第 4 字',
  meta: '四笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '古字象花萼之形，后假借为否定词；护苞摇头是教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_bu.html',
  theme: {
    bg: '#111525',
    paper: '#f7eff5',
    accent: '#f0b8c9',
    accentHi: '#ffe5ee',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sHold', label: '守护' },
    { id: 'sCalm', label: '静待' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['横', '撇', '竖', '点'],
    introCaption: '不一共有四笔：一横、一撇、一竖、一点。',
    doneCaption: '写好了！不，不怕的不，不急的不。',
  },
  texts: [
    '花萼托苞，轻轻摇头',
    '还没准备好时，可以像花萼托着花苞一样，稳稳摇摇头说“不”。',
    '汉字互动故事 · 常用第 4 字',
    '四笔规范描红 · 宣纸米字格 · 建议开启声音',
    '古字象花萼之形，后假借为否定词；护苞摇头是教学联想，书写依规范楷书。',
    '初见', '守护', '静待', '成字', '写字', '词意', '余韵',
    '稳稳挡风',
    '晚风催着花苞快点开，可它还需要多蓄一点暖意。',
    '碧绿的花萼稳稳托住花苞，迎着风轻轻摇头说：不急。',
    '懂得在没准备好时说“不”，才能守住最美的花期。',
    '横枝托住花蒂，三笔向外舒展，收成一个“不”字。',
    '不一共有四笔：一横、一撇、一竖、一点。',
    '写好了！不，不怕的不，不急的不。',
    '不怕：风声再大也不退缩，稳稳站在原地。',
    '不急：一步一步慢慢来，好花总要等春暖。',
    '不错：认真用心做完，结果真不错。',
    '不急也不怕，等春风正好，花儿自然会开。',
    '轻点花枝，看月下玉兰瓣轻轻飘落',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeGusts(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 14 }, () => ({
      x: 400 + r() * 1600,
      y: 120 + r() * 680,
      len: 120 + r() * 190,
      spd: 0.24 + r() * 0.24,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261204,
    layout: {
      wide: {
        moon: { x: 810, y: 245, r: 86 },
        bud: { x: 1230, y: 470 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        moon: { x: 1020, y: 235, r: 74 },
        bud: { x: 1200, y: 545 },
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        hold: { x: 1215, y: 485, z: 1.08 },
        calm: { x: 1200, y: 475, z: 1.04 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 485, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        hold: { x: 1200, y: 540, z: 1.06 },
        calm: { x: 1200, y: 525, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 530, z: 0.96 },
      },
    },
    createState() {
      return {
        windStrength: 0.72,
        shield: 0,
        bloom: 0,
        nodPhase: 0,
        calyxGlow: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        gusts: makeGusts(401),
        petals: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        windStrength: 0.72,
        shield: 0,
        bloom: 0,
        nodPhase: 0,
        calyxGlow: 0,
        morphFade: 0,
        veil: 0,
        oracleAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        gusts: makeGusts(401),
        petals: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const spd = ctx.flags.reduceMotion ? 0.35 : 1;
      for (const gs of W.gusts) {
        gs.x += gs.spd * (0.35 + W.windStrength * 1.4) * dt * spd;
        if (gs.x > 2150) gs.x = 260;
      }
      if (W.nodPhase > 0) W.nodPhase = Math.max(0, W.nodPhase - dt * 0.0022);
      for (let i = W.petals.length - 1; i >= 0; i--) {
        const p = W.petals[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.life -= dt / p.maxLife;
        if (p.life <= 0) W.petals.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const moon = layout.moon;
      const bud = layout.bud;

      // 1. Moonlit spring courtyard twilight sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#101426', '#18243a', W.bloom));
      sky.addColorStop(0.62, mixCol('#1e2640', '#2b3954', W.bloom));
      sky.addColorStop(1, mixCol('#161b2d', '#242e44', W.bloom));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 0.85);
      // Courtyard garden wall & eaves silhouette
      g.fillStyle = '#151a2b';
      g.beginPath();
      g.moveTo(200, 1120);
      g.lineTo(200, 740);
      g.lineTo(680, 740);
      g.lineTo(750, 680);
      g.lineTo(1650, 680);
      g.lineTo(1720, 740);
      g.lineTo(2200, 740);
      g.lineTo(2200, 1120);
      g.closePath();
      g.fill();

      // Moon halo & pearl disc
      const mg = g.createRadialGradient(moon.x, moon.y, moon.r * 0.3, moon.x, moon.y, moon.r * 3.4);
      mg.addColorStop(0, 'rgba(255,244,248,0.58)');
      mg.addColorStop(0.45, 'rgba(220,210,242,0.16)');
      mg.addColorStop(1, 'rgba(220,210,242,0)');
      g.fillStyle = mg;
      g.beginPath(); g.arc(moon.x, moon.y, moon.r * 3.4, 0, TAU); g.fill();
      g.fillStyle = '#faf3f7';
      g.beginPath(); g.arc(moon.x, moon.y, moon.r, 0, TAU); g.fill();
      g.restore();

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Wind ribbons sweeping across courtyard
        if (W.windStrength > 0.04) {
          g.strokeStyle = `rgba(182,226,220,${(0.32 * W.windStrength).toFixed(3)})`;
          g.lineWidth = 2.4;
          for (const gs of W.gusts) {
            const wv = Math.sin(clock * 0.004 + gs.ph) * 14;
            g.beginPath();
            g.moveTo(gs.x - gs.len, gs.y);
            g.quadraticCurveTo(gs.x - gs.len * 0.5, gs.y + wv, gs.x, gs.y - wv * 0.4);
            g.stroke();
          }
        }

        // Magnolia branch entering from upper right -> horizontal stem holding the flower calyx
        const sway = (ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0032) * (5 + W.windStrength * 14))
          + Math.sin(W.nodPhase * Math.PI * 3) * 26 * W.nodPhase;

        g.strokeStyle = '#3b2e34';
        g.lineWidth = 14;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(2120, bud.y - 165);
        g.quadraticCurveTo(1640, bud.y - 115, bud.x - 160, bud.y - 76 + sway * 0.25);
        g.stroke();

        // Calyx & Bud center (the structural form of "不"!)
        const bx = bud.x;
        const by = bud.y - 76;
        g.save();
        g.translate(bx, by);
        g.rotate((sway * 0.0045));

        // Gentle jade protection aura when user shields bud
        if (W.shield > 0.05) {
          const ag = g.createRadialGradient(0, 70, 20, 0, 70, 170);
          ag.addColorStop(0, `rgba(123,209,181,${(0.35 * W.shield).toFixed(3)})`);
          ag.addColorStop(1, 'rgba(123,209,181,0)');
          g.fillStyle = ag;
          g.beginPath(); g.arc(0, 70, 170, 0, TAU); g.fill();
        }

        // Top horizontal branch bar (stroke 1: 横)
        g.strokeStyle = mixCol('#4a3a40', '#96e0c6', W.calyxGlow);
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(-135, -8);
        g.quadraticCurveTo(0, -16, 138, -6);
        g.stroke();

        // Three protective calyx sepals descending (strokes 2, 3, 4: 撇, 竖, 点)
        g.strokeStyle = mixCol('#49705f', '#a7f0d2', W.calyxGlow);
        g.lineWidth = 11;
        g.beginPath();
        // Left curved sepal (撇)
        g.moveTo(4, -6);
        g.quadraticCurveTo(-45, 58, -112, 118);
        // Center stem sepal (竖)
        g.moveTo(0, -4);
        g.lineTo(0, 154);
        // Right protective sepal (点)
        g.moveTo(14, 34);
        g.quadraticCurveTo(68, 72, 108, 112);
        g.stroke();

        // Magnolia bud / blooming petals cradled inside calyx
        const open = ease.out(W.bloom);
        const petalList = [
          { ang: -0.45 * open - 0.14, rx: 32, ry: 74, col: '#edd9e4' },
          { ang: 0.45 * open + 0.14, rx: 32, ry: 74, col: '#edd9e4' },
          { ang: 0, rx: 36 + open * 12, ry: 82, col: '#fff7fb' },
        ];
        for (const pt of petalList) {
          g.save();
          g.translate(0, 48);
          g.rotate(pt.ang);
          const pg = g.createLinearGradient(0, -pt.ry, 0, pt.ry);
          pg.addColorStop(0, '#f0b6ca');
          pg.addColorStop(0.55, pt.col);
          pg.addColorStop(1, '#ffffff');
          g.fillStyle = pg;
          g.beginPath();
          g.ellipse(0, 26, pt.rx, pt.ry * 0.72, 0, 0, TAU);
          g.fill();
          g.restore();
        }
        g.restore();
        g.restore();
      }

      // Floating magnolia petals in finale
      for (const p of W.petals) {
        g.save();
        g.globalAlpha = clamp(p.life);
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.fillStyle = '#fce7f0';
        g.beginPath();
        g.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, TAU);
        g.fill();
        g.restore();
      }

      // sGlyph: Oracle calyx glyph -> Kaishu "不"
      if (W.oracleAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.oracleAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.oracleAlpha;
          g.strokeStyle = '#ffdce8';
          g.lineWidth = 3.8;
          g.lineCap = 'round';
          // Oracle calyx schematic: top horizontal bar + 3 drooping calyx arcs
          g.beginPath();
          g.moveTo(18, 24); g.lineTo(82, 24);
          g.moveTo(50, 24); g.quadraticCurveTo(34, 52, 18, 74);
          g.moveTo(50, 24); g.lineTo(50, 86);
          g.moveTo(50, 24); g.quadraticCurveTo(66, 52, 82, 74);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fff4f8',
            ghostColor: 'rgba(240,184,201,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '不怕', sub: '风声再大也稳稳站住', badge: '勇敢' },
          { word: '不急', sub: '好花总要等春暖', badge: '从容' },
          { word: '不错', sub: '认真做完结果真好', badge: '夸赞' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(20,24,42,0.9)';
          g.strokeStyle = 'rgba(240,184,201,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#49705f';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff5f8';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff3f7';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f0b8c9';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(14,18,32,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.3, 0.03, 680);
          await ctx.caption('初见', '晚风催着花苞快点开，可它还需要多蓄一点暖意。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sHold',
        label: '守护',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('hold', 800, tk));
          ctx.mode('interact');
          ctx.hint('稳稳挡风');
          let taps = 0;
          const shieldTap = () => {
            taps++;
            ctx.state.nodPhase = 1;
            ctx.state.shield = clamp(taps / 2);
            ctx.state.windStrength = lerp(0.72, 0.08, clamp(taps / 2));
            ctx.sound.pluck(RT.PENTA[(taps + 2) % RT.PENTA.length], 0.1, 1.1);
          };
          ctx.action('稳稳挡风', shieldTap);
          this.onPointer = (c, ev) => { if (ev.type === 'down') shieldTap(); };
          await ctx.caption('守护', '碧绿的花萼稳稳托住花苞，迎着风轻轻摇头说：不急。', tk, 120);
          const t0 = ctx.clock;
          while (taps < 2) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) { shieldTap(); shieldTap(); }
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
        },
      },
      {
        id: 'sCalm',
        label: '静待',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('calm', 850, tk));
          ctx.sound.bell(ctx.sound.NOTE.A4, 0.1);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.windStrength = lerp(0.08, 0.02, t);
            ctx.state.calyxGlow = ease.out(t);
          }, tk);
          await ctx.caption('静待', '懂得在没准备好时说“不”，才能守住最美的花期。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(700 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t;
            ctx.state.veil = t * 0.65;
            ctx.state.oracleAlpha = t;
          }, tk);
          await ctx.caption('成字', '横枝托住花蒂，三笔向外舒展，收成一个“不”字。', tk);
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.oracleAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.65);
          }, tk);
          await ctx.captionDone(tk);
          await ctx.tween(320 * ctx.flags.motionScale, t => { ctx.state.kaiAlpha = 1 - t; }, tk);
        },
      },
      {
        id: 'sWrite',
        label: '写字',
      },
      {
        id: 'sWords',
        label: '词意',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('words', 700, tk));
          await ctx.tween(480 * ctx.flags.motionScale, t => {
            ctx.writeStage.boardAlpha = 1 - t;
            ctx.writeStage.glyphAlpha = 1 - t;
            ctx.writeStage.stampProgress = 1 - t;
            ctx.state.veil = lerp(0.65, 0.3, t);
          }, tk);
          const rows = [
            '不怕：风声再大也不退缩，稳稳站在原地。',
            '不急：一步一步慢慢来，好花总要等春暖。',
            '不错：认真用心做完，结果真不错。',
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
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.3, 0, t);
            ctx.state.morphFade = 1 - t;
            ctx.state.bloom = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点花枝，看月下玉兰瓣轻轻飘落');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.petals.push({
                x: ev.world.x + (c.rand() - 0.5) * 60,
                y: ev.world.y + (c.rand() - 0.5) * 40,
                vx: -0.05 - c.rand() * 0.07,
                vy: 0.04 + c.rand() * 0.06,
                rot: c.rand() * TAU,
                vr: (c.rand() - 0.5) * 0.004,
                r: 9 + c.rand() * 7,
                life: 1,
                maxLife: 1800 + c.rand() * 1200,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '不急也不怕，等春风正好，花儿自然会开。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
