// Top #52 Hanzi v2 Story: 道 (dào) — 石灯引路，大道朝阳
// Bespoke misty mountain ridge at sunrise, curving bluestone highway & sequential stone guide-lanterns on hanzi-runtime@2.0.0. Design card: hanzi/docs/top052_dao_way.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'dao_way',
  glyph: '道',
  pinyin: 'dào',
  title: '石灯引路，大道朝阳',
  subtitle: '昂首望向晨雾群山间的青石大道，一盏盏石灯亮起，照见前行的方向。',
  tag: '汉字互动故事 · 常用第 52 字',
  meta: '十二笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '会意字，金文从辵（行路）从首（昂首看路），本义人所行大路，引申为道理；群山石灯大道向朝阳延伸为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_dao_way.html',
  theme: {
    bg: '#141e2e',
    paper: '#f4f5f7',
    accent: '#f5b947',
    accentHi: '#ffeaad',
    cinnabar: '#ba4330',
    ink: '#191d24',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sLight', label: '引路' },
    { id: 'sHorizon', label: '远途' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['点', '撇', '横', '撇', '竖', '横折', '横', '横', '横', '点', '横折折撇', '捺'],
    introCaption: '道一共十二笔：先写里面的首字九笔，再写外面的走之底，平捺舒展托住全字。',
    doneCaption: '写好了！道，道路的道，道理的道。',
  },
  texts: [
    '石灯引路，大道朝阳',
    '昂首望向晨雾群山间的青石大道，一盏盏石灯亮起，照见前行的方向。',
    '汉字互动故事 · 常用第 52 字',
    '十二笔规范描红 · 青砖拓片 · 建议开启声音',
    '会意字，金文从辵（行路）从首（昂首看路），本义人所行大路，引申为道理；群山石灯大道向朝阳延伸为教学意境，书写依规范楷书。',
    '初见', '引路', '远途', '成字', '写字', '词意', '余韵',
    '点亮山间石灯',
    '破晓晨雾缠绕着苍翠山岭，宽阔的青石大道蜿蜒通向远方的山口。',
    '轻轻一点，由近及远点亮路旁的引路石灯，看清通往朝阳的大道。',
    '石灯逐盏亮起，红日跃出群山云海，脚下前行的道路一片光明！',
    '里面是昂首看方向的“首”，外面是迈步远行的走之底，合起来就是“道”。',
    '道一共十二笔：先写里面的首字九笔，再写外面的走之底，平捺舒展托住全字。',
    '写好了！道，道路的道，道理的道。',
    '道路：脚下一步步通向远方的大路。',
    '知道：心里明明白白地懂得了。',
    '道理：藏在万物背后的规律和准则。',
    '抬起头认准心中的方向，脚下的大道就会越走越宽广。',
    '轻点朝阳山道，飘起乘风远行的金霞光羽',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'ridge');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeStoneLanterns() {
    return [
      { x: 840, y: 785, sc: 1.08, at: 0.06 },
      { x: 1015, y: 705, sc: 0.90, at: 0.20 },
      { x: 1175, y: 632, sc: 0.76, at: 0.34 },
      { x: 1315, y: 566, sc: 0.63, at: 0.48 },
      { x: 1432, y: 508, sc: 0.51, at: 0.62 },
      { x: 1528, y: 460, sc: 0.41, at: 0.76 },
    ];
  }

  function makeMistBands(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 7 }, (_, i) => ({
      x: 520 + i * 220 + r() * 80,
      y: 380 + (i % 3) * 55,
      w: 220 + r() * 140,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261252,
    layout: {
      wide: { stage: { cx: 1200, cy: 590 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 645 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        light: { x: 1230, y: 495, z: 1.06 },
        horizon: { x: 1260, y: 475, z: 1.01 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        light: { x: 1215, y: 535, z: 1.05 },
        horizon: { x: 1230, y: 520, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        roadLit: 0,
        sunRise: 0.08,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        lanterns: makeStoneLanterns(),
        mist: makeMistBands(5201),
        ribbons: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        roadLit: 0,
        sunRise: 0.08,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        lanterns: makeStoneLanterns(),
        mist: makeMistBands(5201),
        ribbons: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.ribbons.length - 1; i >= 0; i--) {
        const rb = W.ribbons[i];
        rb.x += rb.vx * dt;
        rb.y += rb.vy * dt;
        rb.ph += dt * 0.006;
        rb.life -= dt / 2200;
        if (rb.life <= 0) W.ribbons.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffeaad';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      // Right-inner 首: hair tufts + brow + observant eye
      g.moveTo(50, 14); g.lineTo(55, 24);
      g.moveTo(71, 13); g.lineTo(65, 24);
      g.moveTo(42, 27); g.lineTo(79, 27);
      g.moveTo(47, 38); g.lineTo(74, 38); g.lineTo(74, 67); g.lineTo(47, 67); g.closePath();
      g.moveTo(47, 48); g.lineTo(74, 48);
      g.moveTo(47, 58); g.lineTo(74, 58);
      // Left & bottom 辵: road footsteps sweeping forward
      g.moveTo(22, 20); g.lineTo(31, 28);
      g.moveTo(18, 43); g.lineTo(30, 43); g.lineTo(25, 56); g.lineTo(31, 68);
      g.moveTo(15, 74); g.quadraticCurveTo(44, 78, 86, 84);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;

      // 1. Dawn slate-cobalt sky brightening to warm sunrise amber at the horizon pass
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0d1626');
      sky.addColorStop(0.48, mixCol('#182842', '#2b4263', W.sunRise));
      sky.addColorStop(1, mixCol('#2b384e', '#8f5b3c', W.sunRise));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Golden sunrise orb ascending above the distant mountain pass
        const sunX = 1585;
        const sunY = lerp(470, 355, W.sunRise);
        const sunHalo = g.createRadialGradient(sunX, sunY, 20, sunX, sunY, 420);
        sunHalo.addColorStop(0, `rgba(255,234,173,${(0.32 + W.sunRise * 0.58).toFixed(3)})`);
        sunHalo.addColorStop(0.45, `rgba(245,185,71,${(0.12 + W.sunRise * 0.28).toFixed(3)})`);
        sunHalo.addColorStop(1, 'rgba(245,185,71,0)');
        g.fillStyle = sunHalo;
        g.beginPath(); g.arc(sunX, sunY, 420, 0, TAU); g.fill();

        g.fillStyle = mixCol('#d98a4e', '#ffeaad', W.sunRise);
        g.beginPath(); g.arc(sunX, sunY, 48 + W.sunRise * 10, 0, TAU); g.fill();

        // Layered mountain ridges cradling the pass
        g.fillStyle = '#1b2b44';
        g.beginPath();
        g.moveTo(240, 620);
        g.lineTo(680, 355);
        g.lineTo(1160, 485);
        g.lineTo(1460, 435);
        g.lineTo(1710, 435);
        g.lineTo(2020, 330);
        g.lineTo(2160, 440);
        g.lineTo(2160, camera.bottomEdge(1080)); g.lineTo(240, camera.bottomEdge(1080)); g.closePath(); g.fill();

        // Drifting dawn mist ribbons between mountain layers
        for (const m of W.mist) {
          const drift = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.001 + m.ph) * 28;
          g.fillStyle = mixCol('#7f94b0', '#ffdca1', W.sunRise);
          g.save();
          g.globalAlpha = sceneVis * (0.14 + W.sunRise * 0.12);
          g.beginPath();
          g.ellipse(m.x + drift, m.y, m.w, 22, 0, 0, TAU);
          g.fill();
          g.restore();
        }

        // Foreground mountain ridge slope
        g.fillStyle = '#162336';
        g.beginPath();
        g.moveTo(240, 720);
        g.quadraticCurveTo(920, 510, 1585, 438);
        g.quadraticCurveTo(1890, 520, 2160, 660);
        g.lineTo(2160, camera.bottomEdge(1080)); g.lineTo(240, camera.bottomEdge(1080)); g.closePath(); g.fill();

        // Broad sweeping bluestone highway curving toward the sunrise pass (echoing 辶!)
        g.fillStyle = mixCol('#4a586b', '#8d8b7d', W.roadLit * 0.65);
        g.beginPath();
        g.moveTo(560, 1040);
        g.quadraticCurveTo(980, 755, 1558, 442);
        g.lineTo(1612, 442);
        g.quadraticCurveTo(1230, 790, 1060, 1040);
        g.closePath();
        g.fill();

        // Golden highway center reflection ribbon & paving lines
        g.strokeStyle = mixCol('#697a91', '#ffeaad', 0.2 + W.roadLit * 0.72);
        g.lineWidth = 4.5;
        g.beginPath();
        g.moveTo(565, 1040);
        g.quadraticCurveTo(980, 755, 1558, 442);
        g.moveTo(1055, 1040);
        g.quadraticCurveTo(1230, 790, 1612, 442);
        g.stroke();

        // Transverse bluestone slab seams along the highway
        g.strokeStyle = 'rgba(24,35,54,0.48)';
        g.lineWidth = 2.5;
        for (let s = 1; s <= 7; s++) {
          const u = s / 8;
          const lx = lerp(630, 1550, u);
          const rx = lerp(1030, 1605, u);
          const py = lerp(990, 458, Math.pow(u, 0.88));
          g.beginPath(); g.moveTo(lx, py); g.lineTo(rx, py + 8 * (1 - u)); g.stroke();
        }

        // Row of carved stone guide-lanterns lighting sequentially into the distance
        for (const lt of W.lanterns) {
          const lit = clamp((W.roadLit - lt.at) / 0.20);
          const x = lt.x;
          const y = lt.y;
          const sc = lt.sc;
          if (lit > 0.03) {
            const lg = g.createRadialGradient(x, y - 48 * sc, 4, x, y - 48 * sc, 92 * sc);
            lg.addColorStop(0, `rgba(255,234,173,${(0.75 * lit).toFixed(3)})`);
            lg.addColorStop(1, 'rgba(245,185,71,0)');
            g.fillStyle = lg;
            g.beginPath(); g.arc(x, y - 48 * sc, 92 * sc, 0, TAU); g.fill();
          }
          // Stone pedestal & pillar
          g.fillStyle = '#5c6a7d';
          g.fillRect(x - 16 * sc, y - 8 * sc, 32 * sc, 10 * sc);
          g.fillRect(x - 7 * sc, y - 40 * sc, 14 * sc, 34 * sc);
          // Lantern chamber
          g.fillStyle = mixCol('#333e4f', '#ffdd80', lit);
          g.fillRect(x - 12 * sc, y - 58 * sc, 24 * sc, 18 * sc);
          // Carved stone eave cap
          g.fillStyle = '#475466';
          g.beginPath();
          g.moveTo(x - 22 * sc, y - 58 * sc);
          g.lineTo(x, y - 74 * sc);
          g.lineTo(x + 22 * sc, y - 58 * sc);
          g.closePath();
          g.fill();
        }

        // Traveler silhouette in foreground looking steadily up the sunlit highway ("首 + 辵")
        const tx = st.cx - 285;
        const ty = st.cy + 235;
        g.fillStyle = '#223147';
        g.beginPath(); g.arc(tx, ty - 72, 18, 0, TAU); g.fill();
        g.fillStyle = '#ba4330';
        g.beginPath();
        g.moveTo(tx - 20, ty - 50);
        g.lineTo(tx + 22, ty - 50);
        g.lineTo(tx + 28, ty + 18);
        g.lineTo(tx - 26, ty + 18);
        g.closePath();
        g.fill();
        // Walking staff
        g.strokeStyle = '#d8b475';
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(tx + 28, ty - 62); g.lineTo(tx + 34, ty + 22); g.stroke();

        // Interactive sunrise light-feathers gliding along the ridge
        for (const rb of W.ribbons) {
          g.save();
          g.globalAlpha = clamp(rb.life) * sceneVis;
          const rx = rb.x;
          const ry = rb.y + Math.sin(rb.ph) * 8;
          g.strokeStyle = '#ffeaad';
          g.lineWidth = 3.2;
          g.beginPath();
          g.moveTo(rx - 18, ry + 4);
          g.quadraticCurveTo(rx, ry - 10, rx + 20, ry - 2);
          g.stroke();
          g.fillStyle = '#f5b947';
          g.beginPath(); g.arc(rx + 18, ry - 2, 3.5, 0, TAU); g.fill();
          g.restore();
        }

        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Bronze-inscription "辵 (road/footstep) + 首 (head & eye)" -> Kaishu "道"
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
            inkColor: '#f4f5f7',
            ghostColor: 'rgba(245,185,71,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '道路', sub: '脚下一步步通向远方的大路', badge: '远方' },
          { word: '知道', sub: '心里明明白白地懂得了', badge: '明白' },
          { word: '道理', sub: '藏在万物背后的规律和准则', badge: '规律' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(20,30,46,0.93)';
          g.strokeStyle = 'rgba(245,185,71,0.76)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#ba4330';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f4f5f7';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#f4f5f7';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f5b947';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(14,22,36,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '破晓晨雾缠绕着苍翠山岭，宽阔的青石大道蜿蜒通向远方的山口。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sLight',
        label: '引路',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('light', 800, tk));
          ctx.mode('interact');
          ctx.hint('点亮山间石灯');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('点亮山间石灯', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.D5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('引路', '轻轻一点，由近及远点亮路旁的引路石灯，看清通往朝阳的大道。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.08);
          await ctx.tween(1050 * ctx.flags.motionScale, t => {
            ctx.state.roadLit = ease.out(t);
            ctx.state.sunRise = lerp(0.08, 1, t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.09);
        },
      },
      {
        id: 'sHorizon',
        label: '远途',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('horizon', 800, tk));
          await ctx.caption('远途', '石灯逐盏亮起，红日跃出群山云海，脚下前行的道路一片光明！', tk);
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
          await ctx.caption('成字', '里面是昂首看方向的“首”，外面是迈步远行的走之底，合起来就是“道”。', tk);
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
            '道路：脚下一步步通向远方的大路。',
            '知道：心里明明白白地懂得了。',
            '道理：藏在万物背后的规律和准则。',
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
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.08);
          ctx.mode('play');
          ctx.hint('轻点朝阳山道，飘起乘风远行的金霞光羽');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.ribbons.push({
                x: ev.world.x + (c.rand() - 0.5) * 44,
                y: ev.world.y + (c.rand() - 0.5) * 26,
                vx: 0.04 + c.rand() * 0.06,
                vy: -0.04 - c.rand() * 0.04,
                ph: c.rand() * TAU,
                life: 1,
              });
            }
            c.sound.wind(0.8, 0.025, 680);
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 3], 0.07);
          };
          await ctx.caption('余韵', '抬起头认准心中的方向，脚下的大道就会越走越宽广。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
