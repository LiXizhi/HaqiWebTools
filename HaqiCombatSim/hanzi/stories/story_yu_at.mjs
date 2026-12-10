// Top #40 Hanzi v2 Story: 于 (yú) — 竹笙舒音，始于足下
// Bespoke misty mountain bluestone stairway & traditional multi-pipe bamboo sheng (笙斗 + 参差竹管)
// releasing twin golden melody ribbons echoing "于" & lighting the first step! Design card: hanzi/docs/top040_yu_at.md.

export const meta = {
  id: 'yu_at',
  glyph: '于',
  pinyin: 'yú',
  title: '竹笙舒音，始于足下',
  subtitle: '站在山谷第一级青石阶上吹响竹笙，两缕清音舒展，千里远行始“于”足下！',
  tag: '汉字互动故事 · 常用第 40 字',
  meta: '三笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '古字象竹管吹气悠长舒展之形，后用作介词表“在于、始于”；幽谷石阶吹响竹笙定音为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_yu_at.html',
  theme: {
    bg: '#101e28',
    paper: '#eef4fa',
    accent: '#f0ca72',
    accentHi: '#fff2c6',
    cinnabar: '#c44735',
    ink: '#1a2126',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sSound', label: '吹笙' },
    { id: 'sBegin', label: '始于' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['横', '横', '竖钩'],
    introCaption: '于一共三笔：第一笔短横，第二笔长横舒展，第三笔竖钩稳稳居中。',
    doneCaption: '写好了！于，于是的于，终于的于。',
  },
  texts: [
    '竹笙舒音，始于足下',
    '站在山谷第一级青石阶上吹响竹笙，两缕清音舒展，千里远行始“于”足下！',
    '汉字互动故事 · 常用第 40 字',
    '三笔规范描红 · 青砖拓片 · 建议开启声音',
    '古字象竹管吹气悠长舒展之形，后用作介词表“在于、始于”；幽谷石阶吹响竹笙定音为教学情景，书写依规范楷书。',
    '初见', '吹笙', '始于', '成字', '写字', '词意', '余韵',
    '吹响幽谷竹笙',
    '轻点第一级青石阶点亮登云山径',
    '点亮起点石阶',
    '晨雾山谷的青石阶起点处，一管清雅竹笙正静静立在石台中央。',
    '轻轻一点，吹响竹笙清音，点亮脚下出发的第一级青石阶。',
    '两缕悠长金音在山谷平稳铺展，千里远行正是始于脚下这一步！',
    '古字画着气息穿过竖管平稳舒展的样子，后来常用作表示起点与所在的“于”。',
    '于一共三笔：第一笔短横，第二笔长横舒展，第三笔竖钩稳稳居中。',
    '写好了！于，于是的于，终于的于。',
    '于是：顺着前一步自然接下去做。',
    '在于：事情最关键的地方就在这里。',
    '终于：坚持到底迎来了盼望的结果。',
    '再高的山峰也始于脚下第一级台阶，稳稳出发终能抵达。',
    '轻点幽谷晴空，飘起悠长舒展的金色笙音光丝',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeSteps() {
    return Array.from({ length: 8 }, (_, i) => ({
      y: 775 - i * 38,
      w: 520 - i * 46,
    }));
  }

  function makeMist(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 10 }, (_, i) => ({
      x: 340 + i * 175 + r() * 35,
      y: 430 + (i % 3) * 65,
      rx: 135 + r() * 70,
      ph: r() * TAU,
    }));
  }

  // Draws an authentic traditional Chinese multi-pipe bamboo sheng (笙)!
  function drawBambooSheng(g, cx, baseY, toneAmt) {
    g.save();
    g.translate(cx, baseY);

    // 9 staggered emerald bamboo pipes arranged in symmetrical crown + taller center spine!
    const pipeSpecs = [
      [-40, 88], [-30, 126], [-20, 162], [-10, 198],
      [0, 232],
      [10, 196], [20, 160], [30, 124], [40, 86],
    ];
    for (const [px, ph] of pipeSpecs) {
      const isCenter = px === 0;
      const pGrad = g.createLinearGradient(px - 4, -ph, px + 4, 0);
      pGrad.addColorStop(0, isCenter ? '#bceec0' : '#95d49c');
      pGrad.addColorStop(1, '#4c8f62');
      g.fillStyle = pGrad;
      g.beginPath();
      if (g.roundRect) g.roundRect(px - (isCenter ? 5.5 : 4.2), -ph - 26, isCenter ? 11 : 8.4, ph, 3);
      else g.rect(px - 4.2, -ph - 26, 8.4, ph);
      g.fill();

      // Bamboo node ring
      g.strokeStyle = 'rgba(255,242,198,0.55)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(px - 4.5, -26 - ph * 0.52);
      g.lineTo(px + 4.5, -26 - ph * 0.52);
      g.stroke();
    }

    // Gilded binding band holding the bamboo pipes together
    g.fillStyle = mixCol('#b88944', '#f5cf76', toneAmt);
    g.fillRect(-46, -86, 92, 9);
    g.fillStyle = '#c44735';
    g.fillRect(-46, -83, 92, 3);

    // Curved spout blowpipe (吹嘴 -> echoes the bottom hook of 于!)
    g.strokeStyle = '#9c623e';
    g.lineWidth = 11;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-28, -14);
    g.quadraticCurveTo(-72, -16, -84, -44);
    g.stroke();
    g.fillStyle = '#f0ca72';
    g.beginPath();
    g.arc(-85, -45, 6, 0, TAU);
    g.fill();

    // Lacquered rosewood windchest bowl (笙斗)
    const bowlGrad = g.createLinearGradient(-48, -32, 48, 8);
    bowlGrad.addColorStop(0, '#854632');
    bowlGrad.addColorStop(0.5, '#5e2c1f');
    bowlGrad.addColorStop(1, '#3d1b12');
    g.fillStyle = bowlGrad;
    g.beginPath();
    g.moveTo(-48, -30);
    g.lineTo(48, -30);
    g.quadraticCurveTo(42, 8, 0, 10);
    g.quadraticCurveTo(-42, 8, -48, -30);
    g.closePath();
    g.fill();
    g.strokeStyle = '#f0ca72';
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(-48, -30);
    g.lineTo(48, -30);
    g.stroke();

    g.restore();
  }

  return {
    ...meta,
    seed: 20261240,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 560 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 215 },
      },
      tall: {
        stage: { cx: 1200, cy: 610 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        sound: { x: 1200, y: 495, z: 1.07 },
        begin: { x: 1200, y: 505, z: 1.03 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        sound: { x: 1200, y: 540, z: 1.05 },
        begin: { x: 1200, y: 550, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        tone: 0, // 0..1 twin golden melody ribbons unfurling from the sheng
        stairLit: 0, // 0..1 ascending mountain steps lighting from base to summit
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steps: makeSteps(),
        mist: makeMist(4001),
        ribbons: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        tone: 0,
        stairLit: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steps: makeSteps(),
        mist: makeMist(4001),
        ribbons: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.ribbons.length - 1; i >= 0; i--) {
        const rb = W.ribbons[i];
        rb.w += dt * 0.14;
        rb.y -= dt * 0.018;
        rb.life -= dt / 1900;
        if (rb.life <= 0) W.ribbons.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const tn = ease.out(W.tone);
      const sl = ease.out(W.stairLit);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0d1821');
      sky.addColorStop(0.58, mixCol('#19303f', '#2c5369', clamp(tn * 0.5 + sl * 0.5)));
      sky.addColorStop(1, '#102029');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Distant layered peaks & golden summit beacon when stairs reach the top
        g.fillStyle = '#162b38';
        g.beginPath();
        g.moveTo(220, 820);
        g.quadraticCurveTo(680, 320, 1200, 465);
        g.quadraticCurveTo(1720, 320, 2180, 820);
        g.lineTo(2180, 1080);
        g.lineTo(220, 1080);
        g.closePath();
        g.fill();

        if (sl > 0.5) {
          const pk = (sl - 0.5) * 2;
          const sg = g.createRadialGradient(st.cx, 455, 8, st.cx, 455, 190);
          sg.addColorStop(0, `rgba(255,242,198,${(0.62 * pk).toFixed(3)})`);
          sg.addColorStop(1, 'rgba(240,202,114,0)');
          g.fillStyle = sg;
          g.beginPath();
          g.arc(st.cx, 455, 190, 0, TAU);
          g.fill();
        }

        // Drifting valley mist ribbons
        for (const m of W.mist) {
          const dx = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.001 + m.ph) * 24;
          g.fillStyle = 'rgba(225,240,245,0.16)';
          g.beginPath();
          g.ellipse(m.x + dx, m.y, m.rx, 24, 0, 0, TAU);
          g.fill();
        }

        // Ascending bluestone steps ("千里之行，始于足下"!)
        W.steps.forEach((sp, idx) => {
          const baseFirst = idx === 0 ? tn * 0.85 : 0;
          const cascade = clamp(sl * 1.35 - idx * 0.13);
          const lit = Math.max(baseFirst, cascade);
          g.fillStyle = '#1b2d36';
          g.fillRect(st.cx - sp.w / 2, sp.y + 12, sp.w, 16);
          g.fillStyle = mixCol('#314957', '#6c99a8', lit);
          g.fillRect(st.cx - sp.w / 2, sp.y, sp.w, 16);
          if (lit > 0.08) {
            g.strokeStyle = `rgba(240,202,114,${(0.85 * lit).toFixed(3)})`;
            g.lineWidth = idx === 0 ? 3.5 : 2.2;
            g.strokeRect(st.cx - sp.w / 2, sp.y, sp.w, 16);
          }
        });

        // Stone altar pedestal at the starting step & authentic multi-pipe bamboo sheng!
        const shengY = st.cy - 2;
        if (tn > 0.04) {
          const hg = g.createRadialGradient(st.cx, shengY - 120, 12, st.cx, shengY - 120, 240);
          hg.addColorStop(0, `rgba(240,202,114,${(0.42 * tn).toFixed(3)})`);
          hg.addColorStop(1, 'rgba(240,202,114,0)');
          g.fillStyle = hg;
          g.beginPath();
          g.arc(st.cx, shengY - 120, 240, 0, TAU);
          g.fill();
        }

        drawBambooSheng(g, st.cx, shengY, tn);

        // Twin horizontal golden melody ribbons unfurling smoothly from the sheng pipes (echoing "于"!)
        if (tn > 0.03) {
          const wave = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0042) * 7;
          const u1 = clamp(tn * 1.35);
          const u2 = clamp((tn - 0.18) / 0.82);

          // Upper shorter melody ribbon (first short horizontal stroke of 于)
          if (u1 > 0.01) {
            g.strokeStyle = `rgba(255,238,186,${(0.9 * u1).toFixed(3)})`;
            g.lineWidth = 7.5;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(st.cx - 142 * u1, shengY - 196 + wave * 0.6);
            g.quadraticCurveTo(st.cx, shengY - 208 - wave * 0.6, st.cx + 142 * u1, shengY - 196 + wave * 0.6);
            g.stroke();
          }

          // Lower wider melody ribbon (second wide horizontal stroke of 于)
          if (u2 > 0.01) {
            g.strokeStyle = `rgba(240,202,114,${(0.92 * u2).toFixed(3)})`;
            g.lineWidth = 8.5;
            g.lineCap = 'round';
            g.beginPath();
            g.moveTo(st.cx - 258 * u2, shengY - 118 - wave);
            g.quadraticCurveTo(st.cx, shengY - 104 + wave, st.cx + 258 * u2, shengY - 118 - wave);
            g.stroke();
          }
        }

        // Interactive floating melody ribbons in finale
        for (const rb of W.ribbons) {
          g.strokeStyle = `rgba(255,238,188,${(clamp(rb.life) * 0.82).toFixed(3)})`;
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(rb.x - rb.w, rb.y);
          g.quadraticCurveTo(rb.x, rb.y - 10, rb.x + rb.w, rb.y);
          g.stroke();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,20,26,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Stone rubbing plate + Ancient breath-pipe "于" -> Small Seal -> Kaishu "于"
      if (W.plateAlpha > 0.01 || W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);

        if (W.plateAlpha > 0.01) {
          drawWritingBoard(g, 'stone', W.plateAlpha);
        }

        if (W.sealAlpha > 0.01) {
          const stg = clamp(W.ancientStage);
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.lineWidth = 4.0;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Twin spreading breath bars in warm gold
          g.strokeStyle = '#ffecb8';
          g.beginPath();
          g.moveTo(28, 28);
          g.quadraticCurveTo(50, lerp(23, 28, stg), 72, 28);
          g.moveTo(14, 52);
          g.quadraticCurveTo(50, lerp(47, 52, stg), 86, 52);
          g.stroke();
          // Central bamboo pipe & lower hook
          g.strokeStyle = '#b9f0c4';
          g.beginPath();
          g.moveTo(50, 28);
          g.lineTo(50, 83);
          g.quadraticCurveTo(50, 90, 36, 83);
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.2,
            inkColor: '#eef4fa',
            ghostColor: 'rgba(210,224,238,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords upper scroll banner
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '于是', sub: '顺着前一步自然接下去做。', badge: '承接' },
          { word: '在于', sub: '事情最关键的地方就在这里。', badge: '关键' },
          { word: '终于', sub: '坚持到底迎来了盼望的结果。', badge: '抵达' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(18,32,42,0.94)';
          g.strokeStyle = 'rgba(240,202,114,0.82)';
          g.lineWidth = 2.6;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#c44735';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f4f5f0';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#f4f5f0';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#f0ca72';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#fff2c6' : 'rgba(244,245,240,0.42)';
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
          ctx.sound.wind(1.2, 0.022, 540);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '晨雾山谷的青石阶起点处，一管清雅竹笙正静静立在石台中央。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sSound',
        label: '吹笙',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('sound', 800, tk));
          ctx.mode('interact');
          ctx.hint('吹响幽谷竹笙');

          let busy = false;
          let idleSince = ctx.clock;

          const blowStep = async delta => {
            if (busy || ctx.state.tone >= 0.99) return;
            busy = true;
            const from = ctx.state.tone;
            const to = clamp(from + delta, 0, 1);
            // Fifth-interval harmony like a real bamboo sheng!
            ctx.sound.pluck(ctx.sound.NOTE.C5, 0.1, 1.6);
            ctx.sound.bell(ctx.sound.NOTE.G5, 0.08);
            await ctx.tween(460 * ctx.flags.motionScale, t => {
              ctx.state.tone = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('吹响幽谷竹笙', () => ctx.bg(blowStep(0.5)));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              c.bg(blowStep(0.5));
            } else if (ev.type === 'move') {
              const span = clamp(Math.abs(ev.world.x - c.layout.stage.cx) / 220, 0, 1);
              c.state.tone = Math.max(c.state.tone, span);
            }
          };

          await ctx.caption('吹笙', '轻轻一点，吹响竹笙清音，点亮脚下出发的第一级青石阶。', tk, 120);
          while (ctx.state.tone < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) {
              await blowStep(0.52);
            }
          }
          ctx.state.tone = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sBegin',
        label: '始于',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('begin', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点第一级青石阶点亮登云山径');
          let lit = false;
          const lightStairs = async () => {
            if (lit) return;
            lit = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.pluck(ctx.sound.NOTE.D5, 0.09, 1.3);
            ctx.sound.bell(ctx.sound.NOTE.A5, 0.09);
            await ctx.tween(840 * ctx.flags.motionScale, t => {
              ctx.state.stairLit = ease.out(t);
            }, tk);
          };

          ctx.action('点亮起点石阶', () => ctx.bg(lightStairs()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(lightStairs());
          };

          await ctx.caption('始于', '两缕悠长金音在山谷平稳铺展，千里远行正是始于脚下这一步！', tk, 120);
          const t0 = ctx.clock;
          while (!lit) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await lightStairs();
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
            ctx.state.morphFade = t * 0.82;
            ctx.state.veil = t * 0.45;
            ctx.state.plateAlpha = ease.out(t);
            ctx.state.sealAlpha = ease.out(t);
            ctx.state.ancientStage = 0;
          }, tk);
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.09, 1.3);
          await ctx.caption('成字', '古字画着气息穿过竖管平稳舒展的样子，后来常用作表示起点与所在的“于”。', tk);
          await ctx.tween(540 * ctx.flags.motionScale, t => {
            ctx.state.ancientStage = ease.inOut(t);
          }, tk);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.7);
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
            ctx.state.morphFade = lerp(0.82, 0.12, t);
            ctx.state.veil = lerp(0.45, 0.14, t);
          }, tk);
          const rows = [
            '于是：顺着前一步自然接下去做。',
            '在于：事情最关键的地方就在这里。',
            '终于：坚持到底迎来了盼望的结果。',
          ];
          const st = ctx.layout.stage;
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.ribbons.push({ x: st.cx, y: st.cy - 140 - i * 28, w: 36, life: 0.9 });
            ctx.sound.pluck(RT.PENTA[(i * 2 + 3) % RT.PENTA.length], 0.09, 1.3);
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
            ctx.state.morphFade = lerp(0.12, 0, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点幽谷晴空，飘起悠长舒展的金色笙音光丝');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.ribbons.push({ x: ev.world.x, y: ev.world.y, w: 28, life: 1 });
            const idx = Math.floor(c.rand() * 5) + 2;
            c.sound.pluck(RT.PENTA[idx], 0.08, 1.4);
            c.sound.bell(RT.PENTA[Math.min(10, idx + 3)], 0.06);
          };
          await ctx.caption('余韵', '再高的山峰也始于脚下第一级台阶，稳稳出发终能抵达。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
