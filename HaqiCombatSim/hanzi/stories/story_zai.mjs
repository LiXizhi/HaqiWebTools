// Top #6 Hanzi v2 Story: 在 (zài) — 嫩芽扎根，就在这里
// Bespoke spring hillside & terracotta soil cross-section world on hanzi-runtime@2.0.0. Design card: hanzi/docs/top006_zai.md.

export const meta = {
  id: 'zai',
  glyph: '在',
  pinyin: 'zài',
  title: '嫩芽扎根，就在这里',
  subtitle: '嫩芽把根稳稳扎进泥土，不管去哪儿，心总有落脚的地方。',
  tag: '汉字互动故事 · 常用第 6 字',
  meta: '六笔规范描红 · 竹简底板 · 建议开启声音',
  note: '古字从土才声，才本象草木初生；剖面看根为教学联想，书写依规范楷书。',
  output: 'hanzi/hanzi_zai.html',
  theme: {
    bg: '#16241f',
    paper: '#f7f1de',
    accent: '#a2e087',
    accentHi: '#e3facf',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sRoot', label: '扎根' },
    { id: 'sStand', label: '存立' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['横', '撇', '竖', '横', '竖', '横'],
    introCaption: '在一共六笔：先写外面的横撇竖，再写里面的土。',
    doneCaption: '写好了！在，在这里的在，在家的在。',
  },
  texts: [
    '嫩芽扎根，就在这里',
    '嫩芽把根稳稳扎进泥土，不管去哪儿，心总有落脚的地方。',
    '汉字互动故事 · 常用第 6 字',
    '六笔规范描红 · 竹简底板 · 建议开启声音',
    '古字从土才声，才本象草木初生；剖面看根为教学联想，书写依规范楷书。',
    '初见', '扎根', '存立', '成字', '写字', '词意', '余韵',
    '洒露扎根',
    '一棵小芽刚钻出泥土，根须还没稳稳抓紧大地。',
    '给泥土洒一点春露，看小根向下扎稳。',
    '扎进了厚厚的泥土，风再吹它也稳稳在这里。',
    '外边像初生的草芽，里面守着一方厚土，就是“在”。',
    '在一共六笔：先写外面的横撇竖，再写里面的土。',
    '写好了！在，在这里的在，在家的在。',
    '在这里：双脚踩稳暖暖的泥土，亮出自己的位置。',
    '在家：门窗透出暖黄灯光，是最安心的小屋。',
    '自在：把根扎稳以后，吹着春风心里轻松又自在。',
    '知道根扎在哪里，走到哪里都心里踏实。',
    '轻点春山泥土，种出更多小嫩芽',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makePebbles(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 34 }, () => ({
      x: 340 + r() * 1720,
      y: 20 + r() * 340,
      rx: 6 + r() * 14,
      ry: 4 + r() * 7,
      a: 0.14 + r() * 0.22,
    }));
  }

  return {
    ...meta,
    seed: 20261206,
    layout: {
      wide: {
        soilY: 540,
        plantX: 1200,
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        soilY: 585,
        plantX: 1200,
        gl: { cx: 1200, cy: 525, s: 4.05 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 500, z: 1.0 },
        root: { x: 1200, y: 525, z: 1.06 },
        stand: { x: 1200, y: 485, z: 1.0 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 540, z: 1.0 },
        root: { x: 1200, y: 575, z: 1.05 },
        stand: { x: 1200, y: 525, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        growth: 0.12,
        morning: 0.15,
        beacon: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pebbles: makePebbles(601),
        drops: [],
        extraSprouts: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        growth: 0.12,
        morning: 0.15,
        beacon: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        pebbles: makePebbles(601),
        drops: [],
        extraSprouts: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const sy = ctx.layout.soilY;
      for (let i = W.drops.length - 1; i >= 0; i--) {
        const d = W.drops[i];
        d.y += d.vy * dt;
        d.vy += 0.0007 * dt;
        if (d.y > sy + 16) W.drops.splice(i, 1);
      }
      for (const sp of W.extraSprouts) {
        if (sp.g < 1) sp.g = Math.min(1, sp.g + dt * 0.0018);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const sy = layout.soilY;
      const px = layout.plantX;

      // 1. Fresh spring morning sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#16241f', '#285249', W.morning));
      sky.addColorStop(0.55, mixCol('#274036', '#568c74', W.morning));
      sky.addColorStop(1, '#1c140e');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      g.save();
      camera.setCam(g, 0.8);
      // Warm morning sun behind spring hills
      const sunX = portrait ? 1200 : 1480;
      const sunY = sy - 235;
      const sg = g.createRadialGradient(sunX, sunY, 16, sunX, sunY, 280);
      sg.addColorStop(0, `rgba(255,242,194,${(0.32 + W.morning * 0.45).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(244,209,119,0)');
      g.fillStyle = sg;
      g.beginPath(); g.arc(sunX, sunY, 280, 0, TAU); g.fill();

      // Layered terraced spring hills
      g.fillStyle = mixCol('#20382e', '#325d49', W.morning);
      g.beginPath();
      g.moveTo(180, sy + 40);
      g.quadraticCurveTo(700, sy - 160, 1240, sy - 65);
      g.quadraticCurveTo(1750, sy - 180, 2220, sy - 30);
      g.lineTo(2220, sy + 40);
      g.closePath();
      g.fill();
      g.restore();

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Underground terracotta soil cross-section
        const soil = g.createLinearGradient(0, sy, 0, sy + 520);
        soil.addColorStop(0, mixCol('#5c3923', '#7c4c2c', W.morning));
        soil.addColorStop(0.38, '#462c1c');
        soil.addColorStop(1, '#1d130d');
        g.fillStyle = soil;
        g.fillRect(180, sy, 2040, 560);

        // Grass turf band along topsoil line
        g.fillStyle = mixCol('#3e683d', '#62a458', W.morning);
        g.fillRect(180, sy - 10, 2040, 20);

        // Soil strata lines & warm pebbles
        g.strokeStyle = 'rgba(244,209,119,0.14)';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(220, sy + 110); g.quadraticCurveTo(1200, sy + 85, 2180, sy + 120);
        g.moveTo(220, sy + 235); g.quadraticCurveTo(1200, sy + 265, 2180, sy + 225);
        g.stroke();

        for (const pb of W.pebbles) {
          g.fillStyle = `rgba(218,176,132,${pb.a.toFixed(3)})`;
          g.beginPath();
          g.ellipse(pb.x, sy + pb.y, pb.rx, pb.ry, 0.2, 0, TAU);
          g.fill();
        }

        // Deep root network spreading underground ("土" anchor!)
        const rg = ease.out(W.growth);
        g.strokeStyle = mixCol('#a8845a', '#f0cf88', W.beacon);
        g.lineCap = 'round';
        const rootBranches = [
          { dx: 0, dy: 215, cx: -12, cy: 110, w: 8 },
          { dx: -135, dy: 165, cx: -48, cy: 64, w: 5.5 },
          { dx: 140, dy: 160, cx: 52, cy: 62, w: 5.5 },
          { dx: -75, dy: 225, cx: -26, cy: 145, w: 4 },
          { dx: 82, dy: 220, cx: 34, cy: 140, w: 4 },
        ];
        for (const br of rootBranches) {
          g.lineWidth = br.w;
          g.beginPath();
          g.moveTo(px, sy + 4);
          g.quadraticCurveTo(px + br.cx * rg, sy + br.cy * rg, px + br.dx * rg, sy + br.dy * rg);
          g.stroke();
        }

        // Glowing location beacon ring on the ground ("在这里")
        if (W.beacon > 0.02) {
          const pulse = ctx.flags.reduceMotion ? 0.5 : 0.5 + 0.5 * Math.sin(clock * 0.004);
          g.strokeStyle = `rgba(244,209,119,${(W.beacon * (0.45 + pulse * 0.4)).toFixed(3)})`;
          g.lineWidth = 3;
          g.beginPath();
          g.ellipse(px, sy + 2, 74 + pulse * 26, 20 + pulse * 7, 0, 0, TAU);
          g.stroke();
        }

        // Main young sprout above ground ("才" initial shoot!)
        const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0024) * lerp(14, 4, rg);
        const stemH = lerp(65, 195, rg);
        g.strokeStyle = '#75c46b';
        g.lineWidth = 10;
        g.beginPath();
        g.moveTo(px, sy + 2);
        g.quadraticCurveTo(px + sway * 0.5, sy - stemH * 0.5, px + sway, sy - stemH);
        g.stroke();

        // Two tender leaves unfolding with growth
        const leafScale = lerp(0.42, 1.15, rg);
        for (const side of [-1, 1]) {
          g.save();
          g.translate(px + sway * 0.85, sy - stemH * 0.82);
          g.rotate(side * lerp(0.35, 0.82, rg));
          g.fillStyle = side < 0 ? '#89d478' : '#a8e68c';
          g.beginPath();
          g.ellipse(side * 42 * leafScale, -8, 46 * leafScale, 20 * leafScale, side * -0.2, 0, TAU);
          g.fill();
          g.restore();
        }

        // Extra user-planted sprouts in finale
        for (const sp of W.extraSprouts) {
          const h = 72 * ease.out(sp.g);
          g.strokeStyle = '#89d478';
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(sp.x, sy);
          g.lineTo(sp.x, sy - h);
          g.stroke();
          g.fillStyle = '#a8e68c';
          g.beginPath();
          g.ellipse(sp.x - 16 * sp.g, sy - h + 4, 18 * sp.g, 8 * sp.g, -0.4, 0, TAU);
          g.ellipse(sp.x + 16 * sp.g, sy - h + 4, 18 * sp.g, 8 * sp.g, 0.4, 0, TAU);
          g.fill();
          // Tiny root underneath
          g.strokeStyle = 'rgba(240,207,136,0.72)';
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(sp.x, sy + 2);
          g.lineTo(sp.x - 14 * sp.g, sy + 42 * sp.g);
          g.moveTo(sp.x, sy + 2);
          g.lineTo(sp.x + 14 * sp.g, sy + 38 * sp.g);
          g.stroke();
        }

        // Morning dew drops
        g.fillStyle = '#8ad8f0';
        for (const d of W.drops) {
          g.beginPath();
          g.arc(d.x, d.y, d.r, 0, TAU);
          g.fill();
        }
        g.restore();
      }

      // sGlyph: Small-seal "才 + 土" -> Kaishu "在"
      if (W.sealAlpha > 0.01 || W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        if (W.sealAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.sealAlpha;
          g.strokeStyle = '#dff5c6';
          g.lineWidth = 3.6;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          // Outer "才" (sprout bar + diagonal sweep + left stem)
          g.beginPath();
          g.moveTo(22, 26); g.lineTo(78, 26);
          g.moveTo(50, 12); g.quadraticCurveTo(38, 44, 14, 72);
          g.moveTo(30, 50); g.lineTo(30, 86);
          // Inner "土" (mound + ground)
          g.moveTo(46, 58); g.lineTo(76, 58);
          g.moveTo(61, 40); g.lineTo(61, 82);
          g.moveTo(40, 83); g.lineTo(86, 83);
          g.stroke();
          g.restore();
        }
        if (W.kaiAlpha > 0.01) {
          g.save();
          g.globalAlpha = W.kaiAlpha;
          drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
            ghostAlpha: 0.16,
            inkColor: '#f7f1de',
            ghostColor: 'rgba(162,224,135,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '在这里', sub: '双脚踩稳暖暖的泥土', badge: '定位' },
          { word: '在家', sub: '亮着暖灯的安心小屋', badge: '安居' },
          { word: '自在', sub: '扎稳根后心里轻松踏实', badge: '舒心' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          g.translate(wp.x, wp.y);
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          g.fillStyle = 'rgba(22,36,31,0.9)';
          g.strokeStyle = 'rgba(162,224,135,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#6e4429';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f7f1de';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#f7f1de';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#a2e087';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(16,26,22,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 580);
          await ctx.caption('初见', '一棵小芽刚钻出泥土，根须还没稳稳抓紧大地。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sRoot',
        label: '扎根',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('root', 800, tk));
          ctx.mode('interact');
          ctx.hint('洒露扎根');
          let watered = 0;
          const pour = () => {
            watered++;
            const px = ctx.layout.plantX;
            const sy = ctx.layout.soilY;
            for (let k = 0; k < 8; k++) {
              ctx.state.drops.push({
                x: px + (ctx.rand() - 0.5) * 160,
                y: sy - 240 - ctx.rand() * 90,
                vy: 0.2 + ctx.rand() * 0.14,
                r: 4 + ctx.rand() * 4,
              });
            }
            ctx.sound.water(0.4, 0.05);
            ctx.sound.pluck(RT.PENTA[(watered + 1) % RT.PENTA.length], 0.09, 1.1);
          };
          ctx.action('洒露扎根', pour);
          this.onPointer = (c, ev) => { if (ev.type === 'down') pour(); };
          await ctx.caption('扎根', '给泥土洒一点春露，看小根向下扎稳。', tk, 120);
          const t0 = ctx.clock;
          while (watered < 2) {
            ctx.state.growth = lerp(ctx.state.growth, clamp(0.12 + watered * 0.44), 0.1);
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6200) { pour(); pour(); }
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          const startG = ctx.state.growth;
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.growth = lerp(startG, 1, ease.out(t));
            ctx.state.morning = lerp(0.15, 0.92, t);
          }, tk);
        },
      },
      {
        id: 'sStand',
        label: '存立',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('stand', 800, tk));
          ctx.sound.bell(ctx.sound.NOTE.E5, 0.1);
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.beacon = ease.out(t);
          }, tk);
          await ctx.caption('存立', '扎进了厚厚的泥土，风再吹它也稳稳在这里。', tk);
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
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '外边像初生的草芽，里面守着一方厚土，就是“在”。', tk);
          await ctx.tween(880 * ctx.flags.motionScale, t => {
            ctx.state.sealAlpha = 1 - t;
            ctx.state.kaiAlpha = t;
            const n = ctx.state.kaiProg.length;
            for (let i = 0; i < n; i++) ctx.state.kaiProg[i] = clamp(t * n - i * 0.68);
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
            '在这里：双脚踩稳暖暖的泥土，亮出自己的位置。',
            '在家：门窗透出暖黄灯光，是最安心的小屋。',
            '自在：把根扎稳以后，吹着春风心里轻松又自在。',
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
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点春山泥土，种出更多小嫩芽');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.extraSprouts.push({ x: clamp(ev.world.x, 420, 1980), g: 0.05 });
            if (c.state.extraSprouts.length > 18) c.state.extraSprouts.shift();
            c.sound.water(0.32, 0.04);
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '知道根扎在哪里，走到哪里都心里踏实。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
