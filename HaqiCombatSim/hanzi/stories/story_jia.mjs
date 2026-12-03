// Top #56 Hanzi v2 Story: 家 (jiā) — 檐灯映雪，温暖回家
// Bespoke plum-dusk snowy courtyard with sweeping tiled eaves, red lanterns & cheerful pink piglet on hanzi-runtime@2.0.0. Design card: hanzi/docs/top056_jia.md.

export const meta = {
  id: 'jia',
  glyph: '家',
  pinyin: 'jiā',
  title: '檐灯映雪，温暖回家',
  subtitle: '暮雪小院点亮檐下红灯笼，宽宽屋顶护着欢快小猪，就是温暖的家！',
  tag: '汉字互动故事 · 常用第 56 字',
  meta: '十笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '会意字，甲骨文上为宝盖屋顶“宀”、下为“豕”，古人屋下蓄豕代表定居富足的家园；雪暮归院点亮红灯笼为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_jia.html',
  theme: {
    bg: '#241928',
    paper: '#fcf4ec',
    accent: '#f6b667',
    accentHi: '#ffebc2',
    cinnabar: '#d94e43',
    ink: '#221820',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sLight', label: '点灯' },
    { id: 'sWarmth', label: '团圆' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['点', '点', '横撇', '横', '撇', '弯钩', '撇', '撇', '撇', '捺'],
    introCaption: '家一共十笔：先写上面的宝盖头三笔，再写下面的豕字，弯钩稳中带弧，左三撇右一短撇一长捺。',
    doneCaption: '写好了！家，回家的家，家人的家。',
  },
  texts: [
    '檐灯映雪，温暖回家',
    '暮雪小院点亮檐下红灯笼，宽宽屋顶护着欢快小猪，就是温暖的家！',
    '汉字互动故事 · 常用第 56 字',
    '十笔规范描红 · 宣纸米字格 · 建议开启声音',
    '会意字，甲骨文上为宝盖屋顶“宀”、下为“豕”，古人屋下蓄豕代表定居富足的家园；雪暮归院点亮红灯笼为教学意境，书写依规范楷书。',
    '初见', '点灯', '团圆', '成字', '写字', '词意', '余韵',
    '点亮屋檐红灯笼',
    '暮雪轻落在大屋飞檐上，院中一只圆润可爱的小粉猪正好奇地望着屋檐。',
    '轻轻一点，点亮飞檐下的两盏红灯笼，让整座小院暖洋洋亮起来。',
    '红灯映亮屋院，袅袅炊烟升上暮空，小猪欢快转圈，这就是安稳温暖的家！',
    '甲骨文上面是遮风挡雨的屋顶，下面是屋下蓄养的“豕”，代表定居安乐的“家”。',
    '家一共十笔：先写上面的宝盖头三笔，再写下面的豕字，弯钩稳中带弧，左三撇右一短撇一长捺。',
    '写好了！家，回家的家，家人的家。',
    '回家：推开暖暖的门，回到最安心的地方。',
    '大家：你我他围坐一起，热热闹闹真欢喜。',
    '家人：彼此牵挂照顾、永远相亲相爱的人。',
    '无论外面的风雪多大，亮着暖灯的家永远张开屋檐拥抱你。',
    '轻点暮雪小院，升起暖洋洋的炊烟星光',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261256,
    layout: {
      wide: { stage: { cx: 1200, cy: 590 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 640 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        light: { x: 1200, y: 495, z: 1.07 },
        warmth: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        light: { x: 1200, y: 540, z: 1.05 },
        warmth: { x: 1200, y: 530, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        lit: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        puffs: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        lit: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        puffs: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.puffs.length - 1; i >= 0; i--) {
        const pf = W.puffs[i];
        pf.y += pf.vy * dt;
        pf.r += dt * 0.012;
        pf.life -= dt / 2200;
        if (pf.life <= 0) W.puffs.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const lt = ease.out(W.lit);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#1c1220');
      sky.addColorStop(0.6, mixCol('#2f1f36', '#4a2c44', lt));
      sky.addColorStop(1, '#261c24');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Warm snow-dusted twilight courtyard ground
        const yardGrad = g.createLinearGradient(0, st.cy + 40, 0, st.cy + 460);
        yardGrad.addColorStop(0, '#d8ced3');
        yardGrad.addColorStop(0.22, '#664f5d');
        yardGrad.addColorStop(0.56, '#362735');
        yardGrad.addColorStop(1, '#201622');
        g.fillStyle = yardGrad;
        g.fillRect(240, st.cy + 40, 1920, 420);
        g.strokeStyle = 'rgba(242,235,238,0.85)';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(240, st.cy + 40);
        g.lineTo(2160, st.cy + 40);
        g.stroke();

        // Sweeping overarching roof ("宀"!) sheltering the courtyard
        const glow = g.createRadialGradient(st.cx, st.cy - 60, 20, st.cx, st.cy - 60, 320);
        glow.addColorStop(0, `rgba(246,182,103,${(0.24 + lt * 0.5).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(246,182,103,0)');
        g.fillStyle = glow;
        g.beginPath(); g.arc(st.cx, st.cy - 60, 320, 0, TAU); g.fill();

        // Chimney smoke curling up once lit
        if (lt > 0.2) {
          g.strokeStyle = `rgba(252,244,236,${(0.45 * lt).toFixed(3)})`;
          g.lineWidth = 10;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(st.cx + 125, st.cy - 245);
          g.quadraticCurveTo(st.cx + 150, st.cy - 315, st.cx + 115, st.cy - 375);
          g.stroke();
        }

        // Pillars & sweeping roof ("宀")
        g.fillStyle = '#6e3d32';
        g.fillRect(st.cx - 210, st.cy - 175, 22, 220);
        g.fillRect(st.cx + 188, st.cy - 175, 22, 220);
        g.fillStyle = '#362733';
        g.beginPath();
        g.moveTo(st.cx - 280, st.cy - 165);
        g.quadraticCurveTo(st.cx, st.cy - 310, st.cx + 280, st.cy - 165);
        g.closePath();
        g.fill();

        // Twin eaves red lanterns
        for (const sgn of [-1, 1]) {
          const lx = st.cx + sgn * 165;
          const ly = st.cy - 135;
          g.fillStyle = mixCol('#6e3330', '#d94e43', 0.35 + lt * 0.65);
          g.beginPath(); g.ellipse(lx, ly, 24, 30, 0, 0, TAU); g.fill();
          g.fillStyle = mixCol('#8a6b52', '#ffebc2', lt);
          g.beginPath(); g.arc(lx, ly, 10 * lt + 2, 0, TAU); g.fill();
        }

        // Cheerful round pink piglet ("豕") trotting happily beneath the roof!
        const hop = ctx.flags.reduceMotion ? 0 : Math.abs(Math.sin(clock * 0.006)) * (4 + lt * 12);
        const px = st.cx, py = st.cy + 4 - hop;
        g.fillStyle = '#f5a5b0';
        g.beginPath(); g.ellipse(px, py, 56, 38, 0, 0, TAU); g.fill();
        g.beginPath(); g.arc(px + 42, py - 12, 26, 0, TAU); g.fill();
        g.fillStyle = '#e37e8c';
        g.beginPath(); g.ellipse(px + 64, py - 8, 11, 8, 0, 0, TAU); g.fill();
        g.fillRect(px - 34, py + 26, 12, 22);
        g.fillRect(px + 22, py + 26, 12, 22);
        g.fillStyle = '#221820';
        g.beginPath(); g.arc(px + 48, py - 18, 3.5, 0, TAU); g.fill();

        for (const pf of W.puffs) {
          g.fillStyle = `rgba(255,235,194,${(clamp(pf.life) * 0.65).toFixed(3)})`;
          g.beginPath(); g.arc(pf.x, pf.y, pf.r, 0, TAU); g.fill();
        }
        g.restore();
      }

      // sGlyph: Oracle-bone roof 宀 + pig 豕 -> Kaishu "家"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#ffebc2';
          g.lineWidth = 3.8;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          g.beginPath();
          g.moveTo(50, 12); g.lineTo(50, 22);
          g.moveTo(18, 38); g.lineTo(22, 24); g.lineTo(78, 24); g.lineTo(82, 38);
          g.moveTo(32, 42); g.lineTo(68, 42);
          g.moveTo(50, 42); g.quadraticCurveTo(64, 62, 48, 86);
          g.moveTo(48, 52); g.lineTo(26, 66);
          g.moveTo(52, 64); g.lineTo(24, 82);
          g.moveTo(56, 56); g.lineTo(80, 78);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#fcf4ec',
            ghostColor: 'rgba(246,182,103,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '回家', sub: '推开暖暖的门回到最安心的地方', badge: '归宿' },
          { word: '大家', sub: '你我他围坐一起热热闹闹真欢喜', badge: '集体' },
          { word: '家人', sub: '彼此牵挂照顾永远相亲相爱的人', badge: '亲情' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(36,25,40,0.92)';
          g.strokeStyle = 'rgba(246,182,103,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#d94e43';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fcf4ec';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f6b667';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(22,14,26,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '暮雪轻落在大屋飞檐上，院中一只圆润可爱的小粉猪正好奇地望着屋檐。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sLight',
        label: '点灯',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('light', 800, tk));
          ctx.mode('interact');
          ctx.hint('点亮屋檐红灯笼');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('点亮屋檐红灯笼', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('点灯', '轻轻一点，点亮飞檐下的两盏红灯笼，让整座小院暖洋洋亮起来。', tk, 120);
          const t0 = ctx.clock;
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.lit = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.1);
        },
      },
      {
        id: 'sWarmth',
        label: '团圆',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('warmth', 800, tk));
          await ctx.caption('团圆', '红灯映亮屋院，袅袅炊烟升上暮空，小猪欢快转圈，这就是安稳温暖的家！', tk);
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
          await ctx.caption('成字', '甲骨文上面是遮风挡雨的屋顶，下面是屋下蓄养的“豕”，代表定居安乐的“家”。', tk);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.7);
          }, tk);
          await ctx.captionDone(tk);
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
            '回家：推开暖暖的门，回到最安心的地方。',
            '大家：你我他围坐一起，热热闹闹真欢喜。',
            '家人：彼此牵挂照顾、永远相亲相爱的人。',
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
          ctx.hint('轻点暮雪小院，升起暖洋洋的炊烟星光');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.puffs.push({ x: ev.world.x, y: ev.world.y, vy: -0.05, r: 8, life: 1 });
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '无论外面的风雪多大，亮着暖灯的家永远张开屋檐拥抱你。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
