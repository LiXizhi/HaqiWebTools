// Cultural/TCM Hanzi v2 Story: 脉 (mài) — 山河水脉，寸口听音
// Bespoke moonlit indigo-jade branching river valley & steady warm lotus-coral pulse ripples:
// left "月" (肉月旁, body) + right "永" (endlessly branching stream), 9-stroke GB tracing.

export const meta = {
  id: 'mai',
  glyph: '脉',
  pinyin: 'mài',
  title: '山河水脉，寸口听音',
  subtitle: '清流分支穿行山谷，如同血脉在身中生生不息、节律平稳。',
  tag: '汉字互动故事 · 医道文化',
  meta: '九笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '左从月（肉月旁）表身体，右从永象水流长远分支之形；江河与律动波纹为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_mai.html',
  theme: {
    bg: '#101824',
    paper: '#faf4e6',
    accent: '#7ecad4',
    accentHi: '#d8f8fc',
    cinnabar: '#d66853',
    ink: '#19202a',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sFlow', label: '通脉' },
    { id: 'sPulse', label: '听脉' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '横折钩', '横', '横', '点', '横折钩', '横撇', '撇', '捺'],
    introCaption: '脉一共九笔：先写左边的月字旁，再写右边的永字，一笔一画流转连贯。',
    doneCaption: '写好了！脉，山脉的脉，脉搏的脉。',
  },
  texts: [
    '山河水脉，寸口听音',
    '清流分支穿行山谷，如同血脉在身中生生不息、节律平稳。',
    '汉字互动故事 · 医道文化',
    '九笔规范描红 · 宣纸米字格 · 建议开启声音',
    '左从月（肉月旁）表身体，右从永象水流长远分支之形；江河与律动波纹为教学意境，书写依规范楷书。',
    '初见', '通脉', '听脉', '成字', '写字', '词意', '余韵',
    '疏通清泉流过支流',
    '跟着温暖节律轻轻听脉',
    '感受平稳脉搏',
    '明月照耀青黛山谷，一道源泉从石巅汇下，静静流向四通八达的河道。',
    '轻轻一点，引开河道清泉，看银蓝水脉顺着支流源源不断奔向前方。',
    '水面泛起一圈圈温暖均匀的涟漪，像指尖轻触时沉稳有力的心跳节拍！',
    '左边肉月旁代表身体，右边永字像长流分支的水脉，合起来就是“脉”。',
    '脉一共九笔：先写左边的月字旁，再写右边的永字，一笔一画流转连贯。',
    '写好了！脉，山脉的脉，脉搏的脉。',
    '山脉：连绵不断、彼此相连的群山脊线。',
    '水脉：滋养大地的源泉与支流河网。',
    '脉搏：身体里从容跳动的生命节律。',
    '山河有脉则长青，身心通畅则安稳。',
    '轻点月夜河湾，送出一圈圈通透水脉光波',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeStars(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 34 }, () => ({
      x: 240 + r() * 1920,
      y: 60 + r() * 260,
      rad: 1.2 + r() * 2.2,
      ph: r() * TAU,
    }));
  }

  function drawStreamSegment(g, pts, progress, width, col) {
    if (progress <= 0.01) return;
    g.save();
    g.strokeStyle = col;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const total = pts.length - 1;
    const f = clamp(progress) * total;
    const k = Math.floor(f);
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= k && i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
    if (k < total) {
      const u = f - k;
      g.lineTo(lerp(pts[k][0], pts[k + 1][0], u), lerp(pts[k][1], pts[k + 1][1], u));
    }
    g.stroke();
    g.restore();
  }

  return {
    ...meta,
    seed: 20261288,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 615 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 218 },
      },
      tall: {
        stage: { cx: 1200, cy: 665 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        flow: { x: 1200, y: 510, z: 1.06 },
        pulse: { x: 1200, y: 495, z: 1.04 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        flow: { x: 1200, y: 555, z: 1.04 },
        pulse: { x: 1200, y: 540, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 540, z: 0.97 },
      },
    },
    createState() {
      return {
        flow: 0.1,
        pulseOn: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeStars(8801),
        ripples: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        flow: 0.1,
        pulseOn: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        stars: makeStars(8801),
        ripples: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.ripples.length - 1; i >= 0; i--) {
        W.ripples[i].t += dt * 0.00095;
        if (W.ripples[i].t >= 1) W.ripples.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const fl = clamp(W.flow);
      const po = clamp(W.pulseOn);

      // 1. Deep indigo night sky with subtle jade-silver sheen
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0c1320');
      sky.addColorStop(0.52, mixCol('#162638', '#1d3b4c', fl * 0.7 + po * 0.3));
      sky.addColorStop(1, '#101d28');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Stars & warm crescent moon on left (echoing the left "月" component!)
        for (const s of W.stars) {
          const tw = ctx.flags.reduceMotion ? 0.6 : 0.35 + 0.65 * Math.sin(clock * 0.003 + s.ph);
          g.fillStyle = `rgba(225,244,252,${(0.55 * tw).toFixed(3)})`;
          g.beginPath();
          g.arc(s.x, s.y, s.rad, 0, TAU);
          g.fill();
        }
        const moonX = st.cx - (portrait ? 220 : 340);
        const moonY = st.cy - 355;
        const mGlow = g.createRadialGradient(moonX, moonY, 10, moonX, moonY, 130);
        mGlow.addColorStop(0, 'rgba(255,244,210,0.45)');
        mGlow.addColorStop(1, 'rgba(255,244,210,0)');
        g.fillStyle = mGlow;
        g.beginPath();
        g.arc(moonX, moonY, 130, 0, TAU);
        g.fill();
        g.fillStyle = '#fff3cf';
        g.beginPath();
        g.arc(moonX, moonY, 34, 0, TAU);
        g.fill();

        // Dark blue-green mountain range contours
        g.fillStyle = '#182b3b';
        g.beginPath();
        g.moveTo(180, st.cy - 10);
        g.quadraticCurveTo(640, st.cy - 280, 1140, st.cy - 185);
        g.quadraticCurveTo(1640, st.cy - 295, 2220, st.cy - 80);
        g.lineTo(2220, 1080);
        g.lineTo(180, 1080);
        g.closePath();
        g.fill();

        // Valley plain holding branching waterways ("永" river network!)
        const plain = g.createLinearGradient(0, st.cy - 120, 0, 1060);
        plain.addColorStop(0, '#132433');
        plain.addColorStop(1, '#0c1824');
        g.fillStyle = plain;
        g.fillRect(180, st.cy - 120, 2040, 620);

        // Dry riverbed guide channels + flowing luminous jade-silver waterways
        const trunk = [
          [st.cx, st.cy - 210],
          [st.cx + 8, st.cy - 120],
          [st.cx - 4, st.cy - 10],
          [st.cx + 4, st.cy + 125],
          [st.cx - 26, st.cy + 195],
        ];
        const leftBranch = [
          [st.cx - 2, st.cy - 72],
          [st.cx - 110, st.cy - 48],
          [st.cx - 210, st.cy + 34],
          [st.cx - 310, st.cy + 128],
        ];
        const rightUpper = [
          [st.cx + 10, st.cy - 115],
          [st.cx + 120, st.cy - 135],
          [st.cx + 220, st.cy - 90],
        ];
        const rightLower = [
          [st.cx + 2, st.cy - 32],
          [st.cx + 120, st.cy + 24],
          [st.cx + 230, st.cy + 102],
          [st.cx + 340, st.cy + 158],
        ];

        // Faint riverbed channels
        for (const seg of [trunk, leftBranch, rightUpper, rightLower]) {
          drawStreamSegment(g, seg, 1, 20, 'rgba(32,62,84,0.65)');
        }
        // Luminous flowing water
        const glowCol = mixCol('#6cc2d0', '#b5f5ff', fl * 0.6 + po * 0.4);
        drawStreamSegment(g, trunk, clamp(fl * 1.2), 14, glowCol);
        drawStreamSegment(g, leftBranch, clamp((fl - 0.22) * 1.3), 10, glowCol);
        drawStreamSegment(g, rightUpper, clamp((fl - 0.25) * 1.35), 9, glowCol);
        drawStreamSegment(g, rightLower, clamp((fl - 0.35) * 1.5), 11, glowCol);

        // Warm lotus-coral heartbeat / wrist pulse wave flowing cleanly across the river hub!
        if (po > 0.05) {
          const beat = ctx.flags.reduceMotion ? 0.5 : Math.pow(0.5 + 0.5 * Math.sin(clock * 0.0052), 2);
          const hubY = st.cy - 22;
          const pHalo = g.createRadialGradient(st.cx, hubY, 8, st.cx, hubY, 150 + beat * 55);
          pHalo.addColorStop(0, `rgba(242,138,114,${(0.45 * po).toFixed(3)})`);
          pHalo.addColorStop(0.6, `rgba(126,202,212,${(0.2 * po).toFixed(3)})`);
          pHalo.addColorStop(1, 'rgba(126,202,212,0)');
          g.fillStyle = pHalo;
          g.beginPath();
          g.arc(st.cx, hubY, 150 + beat * 55, 0, TAU);
          g.fill();

          // Gentle sinusoidal pulse wave line
          g.save();
          g.globalAlpha = sceneVis * po * 0.88;
          g.strokeStyle = '#f5a58d';
          g.lineWidth = 3.2;
          g.beginPath();
          for (let dx = -240; dx <= 240; dx += 8) {
            const x = st.cx + dx;
            const env = Math.exp(-(dx * dx) / 22000);
            const y = hubY - Math.sin(dx * 0.045 - clock * 0.006) * 26 * env;
            if (dx === -240) g.moveTo(x, y);
            else g.lineTo(x, y);
          }
          g.stroke();
          g.restore();
        }

        // Expanding ripples
        for (const rp of W.ripples) {
          g.strokeStyle = rp.warm
            ? `rgba(245,165,141,${((1 - rp.t) * 0.85).toFixed(3)})`
            : `rgba(165,240,250,${((1 - rp.t) * 0.8).toFixed(3)})`;
          g.lineWidth = 3 * (1 - rp.t) + 1;
          g.beginPath();
          g.ellipse(rp.x, rp.y, 18 + rp.t * 175, (18 + rp.t * 175) * 0.56, 0, 0, TAU);
          g.stroke();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,20,30,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Xuan paper + Seal (left 肉月 + right branching 永) -> Kaishu "脉"
      if (W.plateAlpha > 0.01 || W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);

        if (W.plateAlpha > 0.01) drawWritingBoard(g, 'xuan', W.plateAlpha);

        if (W.sealAlpha > 0.01) {
          const stg = clamp(W.ancientStage);
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Left 肉月旁 (warm cinnabar-brown)
          g.strokeStyle = '#9c4334';
          g.lineWidth = 3.8;
          g.beginPath();
          g.moveTo(20, 20);
          g.quadraticCurveTo(18, 56, 12, 84);
          g.moveTo(20, 20);
          g.lineTo(36, 20);
          g.lineTo(36, 82);
          g.lineTo(30, 77);
          g.moveTo(20, 42); g.lineTo(34, 42);
          g.moveTo(18, 58); g.lineTo(34, 58);
          g.stroke();

          // Right 永 (branching waterway in indigo-jade)
          g.strokeStyle = '#245d72';
          g.lineWidth = 3.8;
          g.beginPath();
          g.moveTo(60, 14); g.lineTo(66, 21);
          g.moveTo(52, 34); g.lineTo(66, 34); g.lineTo(66, 84); g.lineTo(56, 78);
          g.moveTo(44, 52); g.lineTo(56, 52); g.quadraticCurveTo(50, 68, 42, 80);
          g.moveTo(82, lerp(36, 40, stg)); g.lineTo(70, 52);
          g.moveTo(68, 50); g.quadraticCurveTo(78, 68, 90, 80);
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.18,
            inkColor: '#19202a',
            ghostColor: 'rgba(138,74,28,0.2)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords banner
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '山脉', sub: '连绵不断、彼此相连的群山脊线。', badge: '绵延' },
          { word: '水脉', sub: '滋养大地的源泉与支流河网。', badge: '通达' },
          { word: '脉搏', sub: '身体里从容跳动的生命节律。', badge: '律动' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(250,244,230,0.96)';
          g.strokeStyle = '#62a9b5';
          g.lineWidth = 3;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#d66853';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#faf4e6';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#19202a';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#245d72';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#d8f8fc' : 'rgba(250,244,230,0.5)';
            g.font = `${on ? 600 : 400} 22px "Kaiti SC","STKaiti","KaiTi",serif`;
            g.fillText(it.word, (idx - 1) * 125, ch / 2 + 28);
          });
          g.restore();
        }
      }

      g.restore();
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.water(0.5, 0.04);
          await ctx.caption('初见', '明月照耀青黛山谷，一道源泉从石巅汇下，静静流向四通八达的河道。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sFlow',
        label: '通脉',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('flow', 800, tk));
          ctx.mode('interact');
          ctx.hint('疏通清泉流过支流');
          let busy = false;
          let idleSince = ctx.clock;

          const guide = async () => {
            if (busy || ctx.state.flow >= 0.99) return;
            busy = true;
            const from = ctx.state.flow;
            const to = clamp(from + 0.46, 0, 1);
            ctx.state.ripples.push({ x: ctx.layout.stage.cx, y: ctx.layout.stage.cy - 30, t: 0, warm: false });
            ctx.sound.water(0.45, 0.055);
            ctx.sound.pluck(RT.PENTA[Math.min(9, 2 + Math.round(to * 5))], 0.09, 1.4);
            await ctx.tween(520 * ctx.flags.motionScale, t => {
              ctx.state.flow = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('疏通清泉流过支流', () => ctx.bg(guide()));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') c.bg(guide());
          };

          await ctx.caption('通脉', '轻轻一点，引开河道清泉，看银蓝水脉顺着支流源源不断奔向前方。', tk, 120);
          while (ctx.state.flow < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) await guide();
          }
          ctx.state.flow = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sPulse',
        label: '听脉',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('pulse', 780, tk));
          ctx.mode('interact');
          ctx.hint('跟着温暖节律轻轻听脉');
          let felt = false;
          const listen = async () => {
            if (felt) return;
            felt = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.state.ripples.push({ x: ctx.layout.stage.cx, y: ctx.layout.stage.cy - 22, t: 0, warm: true });
            ctx.sound.bell(ctx.sound.NOTE.D5, 0.09);
            ctx.sound.bell(ctx.sound.NOTE.A5, 0.07);
            await ctx.tween(760 * ctx.flags.motionScale, t => {
              ctx.state.pulseOn = ease.out(t);
            }, tk);
          };

          ctx.action('感受平稳脉搏', () => ctx.bg(listen()));
          this.onPointer = (c, ev) => { if (ev.type === 'down') c.bg(listen()); };

          await ctx.caption('听脉', '水面泛起一圈圈温暖均匀的涟漪，像指尖轻触时沉稳有力的心跳节拍！', tk, 120);
          const t0 = ctx.clock;
          while (!felt) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await listen();
          }
          this.onPointer = null;
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(680 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t * 0.84;
            ctx.state.veil = t * 0.48;
            ctx.state.plateAlpha = ease.out(t);
            ctx.state.sealAlpha = ease.out(t);
            ctx.state.ancientStage = 0;
          }, tk);
          ctx.sound.pluck(ctx.sound.NOTE.G5, 0.09, 1.4);
          await ctx.caption('成字', '左边肉月旁代表身体，右边永字像长流分支的水脉，合起来就是“脉”。', tk);
          await ctx.tween(540 * ctx.flags.motionScale, t => {
            ctx.state.ancientStage = ease.inOut(t);
          }, tk);
          await ctx.tween(940 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.72);
          }, tk);
          await ctx.captionDone(tk);
          await ctx.tween(260 * ctx.flags.motionScale, t => { ctx.state.kaiAlpha = 1 - t; }, tk);
        },
      },
      { id: 'sWrite', label: '写字' },
      {
        id: 'sWords',
        label: '词意',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('words', 720, tk));
          await ctx.tween(480 * ctx.flags.motionScale, t => {
            ctx.writeStage.boardAlpha = 1 - t;
            ctx.writeStage.glyphAlpha = 1 - t;
            ctx.writeStage.stampProgress = 1 - t;
            ctx.state.plateAlpha = 1 - t;
            ctx.state.morphFade = lerp(0.84, 0.14, t);
            ctx.state.veil = lerp(0.48, 0.14, t);
          }, tk);
          const rows = [
            '山脉：连绵不断、彼此相连的群山脊线。',
            '水脉：滋养大地的源泉与支流河网。',
            '脉搏：身体里从容跳动的生命节律。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i * 2 + 2) % RT.PENTA.length], 0.09, 1.3);
            await ctx.tween(320 * ctx.flags.motionScale, t => { ctx.state.wordFade = t; }, tk);
            await ctx.caption('词意', rows[i], tk, 200);
            await ctx.captionDone(tk);
            await ctx.tween(220 * ctx.flags.motionScale, t => { ctx.state.wordFade = 1 - t; }, tk);
          }
          ctx.state.wordIdx = -1;
        },
      },
      {
        id: 'sFinale',
        label: '余韵',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('finale', 820, tk));
          await ctx.tween(680 * ctx.flags.motionScale, t => {
            ctx.state.veil = lerp(0.14, 0, t);
            ctx.state.morphFade = lerp(0.14, 0, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点月夜河湾，送出一圈圈通透水脉光波');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.ripples.push({ x: ev.world.x, y: ev.world.y, t: 0, warm: c.rand() > 0.45 });
            c.sound.water(0.35, 0.035);
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '山河有脉则长青，身心通畅则安稳。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
