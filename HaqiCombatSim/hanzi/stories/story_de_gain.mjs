// Top #39 Hanzi v2 Story: 得 (dé) — 踏浪拾贝，行有所得
// Bespoke sunrise ocean beach ("旦"): rolling white-foam surf, distant sailboat, paired footsteps ("彳"),
// finely ribbed coral scallop shell ("贝") & warm hands ("寸") cradling a luminous pearl! Design card: hanzi/docs/top039_de_gain.md.

export const meta = {
  id: 'de_gain',
  glyph: '得',
  pinyin: 'dé',
  title: '踏浪拾贝，行有所得',
  subtitle: '沿着朝霞海滩弯腰拾起一枚发光彩贝，踏实走过的路总会有所“得”！',
  tag: '汉字互动故事 · 常用第 39 字',
  meta: '十一笔规范描红 · 竹简底板 · 建议开启声音',
  note: '会意字，甲骨文从彳（行路）、从贝（海贝）、从寸（手），本义行路拾贝有所收获；海滩拾起发光海螺为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_de_gain.html',
  theme: {
    bg: '#123047',
    paper: '#f9f6ee',
    accent: '#ffd073',
    accentHi: '#ffefc2',
    cinnabar: '#dc5842',
    ink: '#1a2228',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sPick', label: '拾贝' },
    { id: 'sTreasure', label: '收获' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['撇', '撇', '竖', '竖', '横折', '横', '横', '横', '横', '竖钩', '点'],
    introCaption: '得一共十一笔：先写左边双人旁三笔，再写右上旦字五笔，最后写右下寸字三笔。',
    doneCaption: '写好了！得，得到的得，记得的得。',
  },
  texts: [
    '踏浪拾贝，行有所得',
    '沿着朝霞海滩弯腰拾起一枚发光彩贝，踏实走过的路总会有所“得”！',
    '汉字互动故事 · 常用第 39 字',
    '十一笔规范描红 · 竹简底板 · 建议开启声音',
    '会意字，甲骨文从彳（行路）、从贝（海贝）、从寸（手），本义行路拾贝有所收获；海滩拾起发光海螺为教学意境，书写依规范楷书。',
    '初见', '拾贝', '收获', '成字', '写字', '词意', '余韵',
    '拾起沙滩珍珠贝',
    '轻点彩贝开启温润明珠',
    '开启珍珠彩贝',
    '朝霞染红了碧蓝海浪，退潮后的金沙滩小径旁露出了一枚泛光的彩贝。',
    '轻轻一点，顺着海边脚印走上前，把发光的珍珠彩贝捧进手心。',
    '彩贝轻轻开启，温润珠光照亮笑脸，勤快迈步就会有满满的收获！',
    '古字左边是走路的双人旁，右边画着手拾起海贝，合起来就是收获的“得”。',
    '得一共十一笔：先写左边双人旁三笔，再写右上旦字五笔，最后写右下寸字三笔。',
    '写好了！得，得到的得，记得的得。',
    '得到：付出努力后迎来的收获。',
    '记得：把珍贵的事稳稳装在心里。',
    '值得：花下的工夫很有意义。',
    '一步一个脚印认真往前走，沿途总能拾到闪闪发光的收获。',
    '轻点朝霞海滩，浮起晶莹闪烁的彩贝珠光',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawWritingBoard, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeFootprints() {
    return [
      { x: 740, y: 775, rot: -0.32, pair: 0 },
      { x: 815, y: 748, rot: -0.22, pair: 0 },
      { x: 900, y: 718, rot: -0.30, pair: 1 },
      { x: 978, y: 692, rot: -0.20, pair: 1 },
      { x: 1062, y: 668, rot: -0.26, pair: 2 },
      { x: 1132, y: 646, rot: -0.18, pair: 2 },
    ];
  }

  function drawScallopValve(g, r, isTop, colOuter, colInner) {
    // Fan-shaped scallop valve with scalloped rim & radiating ribs!
    g.fillStyle = colOuter;
    g.beginPath();
    if (isTop) {
      g.moveTo(-22, 16);
      g.arc(0, 0, r, Math.PI * 0.92, Math.PI * 2.08, false);
      g.lineTo(22, 16);
    } else {
      g.moveTo(-24, -6);
      g.arc(0, 0, r, Math.PI * 0.06, Math.PI * 0.94, false);
      g.lineTo(24, -6);
    }
    g.closePath();
    g.fill();

    // Rib lines fanning from hinge
    g.strokeStyle = colInner;
    g.lineWidth = 2.4;
    for (let k = -3; k <= 3; k++) {
      const ang = (isTop ? -Math.PI * 0.5 : Math.PI * 0.5) + k * 0.24;
      g.beginPath();
      g.moveTo(k * 3, isTop ? 8 : -4);
      g.lineTo(Math.cos(ang) * (r - 5), Math.sin(ang) * (r - 5));
      g.stroke();
    }
  }

  return {
    ...meta,
    seed: 20261239,
    layout: {
      wide: {
        stage: { cx: 1200, cy: 590 },
        gl: { cx: 1200, cy: 470, s: 3.35 },
        wordPos: { x: 1200, y: 215 },
      },
      tall: {
        stage: { cx: 1200, cy: 640 },
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 255 },
      },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        pick: { x: 1180, y: 515, z: 1.06 },
        treasure: { x: 1210, y: 485, z: 1.08 },
        glyph: { x: 1200, y: 470, z: 1.08 },
        words: { x: 1200, y: 485, z: 1.0 },
        finale: { x: 1200, y: 495, z: 0.99 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        pick: { x: 1190, y: 560, z: 1.05 },
        treasure: { x: 1205, y: 530, z: 1.06 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 530, z: 0.98 },
        finale: { x: 1200, y: 545, z: 0.97 },
      },
    },
    createState() {
      return {
        walk: 0, // 0..1 stepping along footprints & cradling the scallop shell
        openPearl: 0, // 0..1 opening shell to reveal iridescent pearl
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steps: makeFootprints(),
        pearls: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        walk: 0,
        openPearl: 0,
        morphFade: 0,
        veil: 0,
        plateAlpha: 0,
        ancientStage: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        steps: makeFootprints(),
        pearls: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.pearls.length - 1; i >= 0; i--) {
        const p = W.pearls[i];
        p.y += p.vy * dt;
        p.x += Math.sin(p.ph) * 0.025 * dt;
        p.ph += dt * 0.007;
        p.life -= dt / 2100;
        if (p.life <= 0) W.pearls.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const wk = ease.out(W.walk);
      const op = ease.out(W.openPearl);

      // Dawn sky warming from deep indigo-teal to coral-gold sunrise ("旦"!)
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#102c44');
      sky.addColorStop(0.42, mixCol('#265e78', '#ea9568', 0.45 + op * 0.4));
      sky.addColorStop(1, '#3b2616');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Rising golden sun over ocean horizon ("旦" = sun above horizon!)
        const horizonY = 432;
        const sunX = st.cx + 165;
        const sunY = lerp(horizonY + 12, horizonY - 26, clamp(wk * 0.5 + op * 0.5));
        const sg = g.createRadialGradient(sunX, sunY, 12, sunX, sunY, 195);
        sg.addColorStop(0, '#fff7d6');
        sg.addColorStop(0.45, 'rgba(255,196,108,0.55)');
        sg.addColorStop(1, 'rgba(255,160,96,0)');
        g.fillStyle = sg;
        g.beginPath();
        g.arc(sunX, sunY, 195, 0, TAU);
        g.fill();
        g.fillStyle = '#fff3c4';
        g.beginPath();
        g.arc(sunX, sunY, 50, 0, TAU);
        g.fill();

        // Turquoise ocean & shimmering sun path on water
        const seaGrad = g.createLinearGradient(0, horizonY, 0, 610);
        seaGrad.addColorStop(0, '#18637a');
        seaGrad.addColorStop(1, '#268899');
        g.fillStyle = seaGrad;
        g.fillRect(220, horizonY, 1960, 185);

        // Shimmering sun reflection bars on ocean
        for (let r = 0; r < 5; r++) {
          const ry = horizonY + 16 + r * 24;
          const rw = 64 - r * 8;
          const wob = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.004 + r) * 10;
          g.strokeStyle = `rgba(255,238,186,${(0.65 - r * 0.1).toFixed(3)})`;
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(sunX - rw + wob, ry);
          g.lineTo(sunX + rw + wob, ry);
          g.stroke();
        }

        // Tiny sailboat silhouette on distant horizon
        const boatX = st.cx - 280 + (ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0006) * 24);
        g.fillStyle = 'rgba(248,242,230,0.78)';
        g.beginPath();
        g.moveTo(boatX, horizonY - 2);
        g.lineTo(boatX, horizonY - 34);
        g.lineTo(boatX + 20, horizonY - 6);
        g.closePath();
        g.fill();

        // Rolling surf waves & wet golden sand beach
        const tide = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0022) * 14;
        const sandGrad = g.createLinearGradient(0, 545, 0, 1040);
        sandGrad.addColorStop(0, '#d69e5c');
        sandGrad.addColorStop(0.32, '#865a34');
        sandGrad.addColorStop(0.7, '#4d321d');
        sandGrad.addColorStop(1, '#301e11');
        g.fillStyle = sandGrad;
        g.beginPath();
        g.moveTo(220, 588 + tide);
        g.quadraticCurveTo(1200, 538 - tide, 2180, 602 + tide);
        g.lineTo(2180, 1080);
        g.lineTo(220, 1080);
        g.closePath();
        g.fill();

        // Secondary & primary lacy white seafoam lines
        g.strokeStyle = 'rgba(220,248,250,0.45)';
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(220, 560 + tide * 0.6);
        g.quadraticCurveTo(1200, 516 - tide * 0.6, 2180, 572 + tide * 0.6);
        g.stroke();

        g.strokeStyle = 'rgba(252,250,244,0.86)';
        g.lineWidth = 6.5;
        g.beginPath();
        g.moveTo(220, 588 + tide);
        g.quadraticCurveTo(1200, 538 - tide, 2180, 602 + tide);
        g.stroke();

        // Paired footsteps ("彳" walking path) lighting up warmly as child walks forward!
        for (const fp of W.steps) {
          const stepLit = clamp(wk * 3 - fp.pair);
          g.save();
          g.translate(fp.x, fp.y);
          g.rotate(fp.rot);
          g.fillStyle = mixCol('rgba(56,33,15,0.42)', 'rgba(255,216,125,0.78)', stepLit);
          g.beginPath();
          g.ellipse(0, 0, 15, 8.5, 0, 0, TAU);
          g.fill();
          g.beginPath();
          g.arc(16, -2, 3.5, 0, TAU);
          g.fill();
          g.restore();
        }

        // Ribbed scallop shell lifted gently by warm hands ("寸" + "贝") & opening to reveal pearl!
        const liftK = clamp((wk - 0.55) / 0.45);
        const shX = st.cx + 35;
        const shY = lerp(st.cy + 48, st.cy - 62, ease.out(liftK));

        const halo = g.createRadialGradient(shX, shY, 10, shX, shY, 130 + op * 135);
        halo.addColorStop(0, `rgba(255,245,208,${(0.45 + op * 0.5).toFixed(3)})`);
        halo.addColorStop(0.55, `rgba(255,208,115,${(0.18 + op * 0.22).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(255,208,115,0)');
        g.fillStyle = halo;
        g.beginPath();
        g.arc(shX, shY, 130 + op * 135, 0, TAU);
        g.fill();

        // Cupped warm hands ("寸") cradling the scallop shell when lifted!
        if (liftK > 0.05) {
          g.save();
          g.globalAlpha = sceneVis * liftK;
          g.strokeStyle = '#f5cbb0';
          g.lineWidth = 18;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(shX - 96, shY + 62);
          g.quadraticCurveTo(shX - 58, shY + 38, shX - 18, shY + 34);
          g.moveTo(shX + 96, shY + 62);
          g.quadraticCurveTo(shX + 58, shY + 38, shX + 18, shY + 34);
          g.stroke();
          g.restore();
        }

        // Lower ribbed scallop valve
        g.save();
        g.translate(shX, shY + 8);
        drawScallopValve(g, 68, false, '#ed7f6d', 'rgba(255,222,208,0.52)');
        // Nacre inner mother-of-pearl bed
        if (op > 0.05) {
          g.fillStyle = `rgba(255,244,238,${(0.85 * op).toFixed(3)})`;
          g.beginPath();
          g.ellipse(0, 6, 48, 16, 0, 0, TAU);
          g.fill();
        }
        g.restore();

        // Upper ribbed scallop valve swinging open from left hinge!
        g.save();
        g.translate(shX - 56, shY + 6);
        g.rotate(-op * 0.62);
        g.translate(56, 0);
        drawScallopValve(g, 68, true, '#f79f8e', 'rgba(255,235,224,0.58)');
        g.restore();

        // Luminous iridescent pearl inside the open shell!
        if (op > 0.12) {
          const pr = 22 * op;
          const pg = g.createRadialGradient(shX - 5, shY - 6, 2, shX, shY - 2, pr);
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(0.65, '#fff1d6');
          pg.addColorStop(1, '#f5c794');
          g.fillStyle = pg;
          g.beginPath();
          g.arc(shX, shY - 2, pr, 0, TAU);
          g.fill();
        }

        // Floating iridescent pearl bubbles in finale
        for (const p of W.pearls) {
          g.fillStyle = `rgba(255,244,210,${clamp(p.life).toFixed(3)})`;
          g.beginPath();
          g.arc(p.x, p.y, p.r, 0, TAU);
          g.fill();
        }
        g.restore();
      }

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,26,38,${(0.52 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
        camera.setCam(g, 1);
      }

      // sGlyph: Bamboo slip board + Oracle 彳 + 贝 + 寸 -> Seal 彳 + 旦 + 寸 -> Kaishu "得"
      if (W.plateAlpha > 0.01 || W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);

        if (W.plateAlpha > 0.01) {
          drawWritingBoard(g, 'bamboo', W.plateAlpha);
        }

        if (W.sealAlpha > 0.01) {
          const stg = clamp(W.ancientStage);
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.lineWidth = 3.6;
          g.lineCap = 'round';
          g.lineJoin = 'round';

          // Left 彳 (walking footsteps) in cinnabar-brown
          g.strokeStyle = '#9c3628';
          g.beginPath();
          g.moveTo(31, 18); g.lineTo(14, 34);
          g.moveTo(32, 38); g.lineTo(12, 56);
          g.moveTo(24, 48); g.lineTo(24, 86);
          g.stroke();

          // Upper-right 贝 (shell) -> 旦 (sunrise), lower-right 寸 (hand) in deep ink-brown
          g.strokeStyle = '#332012';
          g.beginPath();
          g.rect(48, 17, 28, 27);
          g.moveTo(48, 30); g.lineTo(76, 30);
          if (stg < 0.5) {
            // Shell tentacles at base of 贝
            g.moveTo(54, 44); g.lineTo(48, 52);
            g.moveTo(70, 44); g.lineTo(76, 52);
          } else {
            // Horizon line of 旦
            g.moveTo(42, 52); g.lineTo(86, 52);
          }
          g.moveTo(40, 65); g.lineTo(88, 65);
          g.moveTo(70, 55); g.lineTo(70, 88); g.lineTo(60, 82);
          g.moveTo(50, 74); g.lineTo(57, 81);
          g.stroke();
          g.restore();
        }

        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.2,
            inkColor: '#1a2228',
            ghostColor: 'rgba(90,60,30,0.22)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords upper scroll banner
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '得到', sub: '付出努力后迎来的收获。', badge: '收获' },
          { word: '记得', sub: '把珍贵的事稳稳装在心里。', badge: '铭记' },
          { word: '值得', sub: '花下的工夫很有意义。', badge: '珍贵' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 540 : 680;
          const ch = 178;
          g.fillStyle = 'rgba(16,40,56,0.93)';
          g.strokeStyle = 'rgba(255,208,115,0.82)';
          g.lineWidth = 2.6;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 14);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill();
          g.stroke();

          g.fillStyle = '#dc5842';
          g.fillRect(-cw / 2 + 22, -ch / 2 + 20, 68, 32);
          g.fillStyle = '#f9f6ee';
          g.font = '600 19px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 56, -ch / 2 + 37);

          g.fillStyle = '#f9f6ee';
          g.font = '600 66px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -14);
          g.fillStyle = '#ffd073';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 44);

          words.forEach((it, idx) => {
            const on = idx === W.wordIdx;
            g.fillStyle = on ? '#ffefc2' : 'rgba(249,246,238,0.42)';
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
          ctx.sound.water(0.55, 0.04);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '朝霞染红了碧蓝海浪，退潮后的金沙滩小径旁露出了一枚泛光的彩贝。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sPick',
        label: '拾贝',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('pick', 800, tk));
          ctx.mode('interact');
          ctx.hint('拾起沙滩珍珠贝');

          let step = 0;
          let busy = false;
          let idleSince = ctx.clock;

          const stepForward = async () => {
            if (busy || step >= 3) return;
            busy = true;
            const from = ctx.state.walk;
            step++;
            const to = step / 3;
            ctx.sound.water(0.32, 0.032);
            ctx.sound.pluck(RT.PENTA[3 + step], 0.11, 1.3);
            await ctx.tween(420 * ctx.flags.motionScale, t => {
              ctx.state.walk = lerp(from, to, ease.out(t));
            }, tk);
            idleSince = ctx.clock;
            busy = false;
          };

          ctx.action('拾起沙滩珍珠贝', () => ctx.bg(stepForward()));
          this.onPointer = (c, ev) => {
            idleSince = c.clock;
            if (ev.type === 'down') {
              c.bg(stepForward());
            } else if (ev.type === 'move') {
              const u = clamp((ev.world.x - 740) / 480, 0, 1);
              c.state.walk = Math.max(c.state.walk, u);
            }
          };

          await ctx.caption('拾贝', '轻轻一点，顺着海边脚印走上前，把发光的珍珠彩贝捧进手心。', tk, 120);
          while (step < 3 && ctx.state.walk < 0.98) {
            await ctx.frame(tk);
            if (!busy && (ctx.flags.AUTO || ctx.clock - idleSince > 3400)) {
              await stepForward();
            }
          }
          ctx.state.walk = 1;
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          this.onPointer = null;
        },
      },
      {
        id: 'sTreasure',
        label: '收获',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('treasure', 780, tk));
          ctx.mode('interact');
          ctx.hint('轻点彩贝开启温润明珠');
          let opened = false;
          const revealPearl = async () => {
            if (opened) return;
            opened = true;
            ctx.action(null);
            ctx.hint(null);
            ctx.mode(null);
            ctx.sound.bell(ctx.sound.NOTE.A5, 0.1);
            ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
            await ctx.tween(780 * ctx.flags.motionScale, t => {
              ctx.state.openPearl = ease.out(t);
            }, tk);
          };

          ctx.action('开启珍珠彩贝', () => ctx.bg(revealPearl()));
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') c.bg(revealPearl());
          };

          await ctx.caption('收获', '彩贝轻轻开启，温润珠光照亮笑脸，勤快迈步就会有满满的收获！', tk, 120);
          const t0 = ctx.clock;
          while (!opened) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 3200) await revealPearl();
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
          ctx.sound.pluck(ctx.sound.NOTE.D5, 0.09, 1.3);
          await ctx.caption('成字', '古字左边是走路的双人旁，右边画着手拾起海贝，合起来就是收获的“得”。', tk);
          await ctx.tween(560 * ctx.flags.motionScale, t => {
            ctx.state.ancientStage = ease.inOut(t);
          }, tk);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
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
            ctx.state.morphFade = lerp(0.82, 0.12, t);
            ctx.state.veil = lerp(0.45, 0.14, t);
          }, tk);
          const rows = [
            '得到：付出努力后迎来的收获。',
            '记得：把珍贵的事稳稳装在心里。',
            '值得：花下的工夫很有意义。',
          ];
          const st = ctx.layout.stage;
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.state.pearls.push({ x: st.cx + (i - 1) * 80, y: st.cy - 40, vy: -0.05, r: 7, ph: i, life: 0.9 });
            ctx.sound.pluck(RT.PENTA[(i * 2 + 4) % RT.PENTA.length], 0.09, 1.3);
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
          ctx.sound.bell(ctx.sound.NOTE.C6, 0.08);
          ctx.mode('play');
          ctx.hint('轻点朝霞海滩，浮起晶莹闪烁的彩贝珠光');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.pearls.push({
                x: ev.world.x + (c.rand() - 0.5) * 42,
                y: ev.world.y + (c.rand() - 0.5) * 20,
                vy: -0.05 - c.rand() * 0.045,
                r: 5 + c.rand() * 4,
                ph: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '一步一个脚印认真往前走，沿途总能拾到闪闪发光的收获。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
