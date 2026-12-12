// Top #13 Hanzi v2 Story: 们 (men) — 推门相聚，变成我们
// Bespoke snowy winter-night courtyard gate & warm hearth gathering on hanzi-runtime@2.0.0. Design card: hanzi/docs/top013_men_pl.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'men_pl',
  glyph: '们',
  pinyin: 'men',
  title: '推门相聚，变成我们',
  subtitle: '冬夜里推开暖暖的木门，一个人迎来一群笑声朗朗的伙伴。',
  tag: '汉字互动故事 · 常用第 13 字',
  meta: '五笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '形声字，单人旁表人、门字表音；推门迎伴为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_men_pl.html',
  theme: {
    bg: '#1a1314',
    paper: '#fff6e8',
    accent: '#ffbe5c',
    accentHi: '#ffebbc',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sKnock', label: '迎客' },
    { id: 'sGather', label: '欢聚' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['撇', '竖', '点', '竖', '横折钩'],
    introCaption: '们一共五笔：先写左边的单人旁，再写右边的门字。',
    doneCaption: '写好了！们，我们的们，伙伴们的们。',
  },
  texts: [
    '推门相聚，变成我们',
    '冬夜里推开暖暖的木门，一个人迎来一群笑声朗朗的伙伴。',
    '汉字互动故事 · 常用第 13 字',
    '五笔规范描红 · 缣帛底板 · 建议开启声音',
    '形声字，单人旁表人、门字表音；推门迎伴为教学情景，书写依规范楷书。',
    '初见', '迎客', '欢聚', '成字', '写字', '词意', '余韵',
    '推开暖门迎伙伴',
    '雪夜的小院静悄悄的，朱红木门后透出一格温暖灯火。',
    '轻轻叩响并推开木门，把门外的小朋友们请进暖屋。',
    '门扉敞开，一个身影变成肩并肩的一群伙伴，笑声填满小院。',
    '单人旁表人，门字表音，加在后面就成了许许多多的“们”。',
    '们一共五笔：先写左边的单人旁，再写右边的门字。',
    '写好了！们，我们的们，伙伴们的们。',
    '我们：聚在暖灯下的每一个人。',
    '你们：向对面伙伴发出的热情招呼。',
    '伙伴们：一起玩耍成长的好朋友。',
    '推开门彼此靠近，孤单的一个人就变成了温暖的我们。',
    '轻点雪夜，洒下暖雪并点亮灯星',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'ridge');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeSnow(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 42 }, () => ({
      x: 280 + r() * 1840,
      y: r() * 980,
      vx: -0.02 + r() * 0.04,
      vy: 0.04 + r() * 0.055,
      r: 2 + r() * 3.4,
      ph: r() * TAU,
    }));
  }

  return {
    ...meta,
    seed: 20261213,
    layout: {
      wide: {
        gate: { cx: 1200, cy: 485, w: 250, h: 310 },
        gl: { cx: 1200, cy: 465, s: 3.35 },
        wordPos: { x: 1200, y: 455 },
      },
      tall: {
        gate: { cx: 1200, cy: 525, w: 230, h: 295 },
        gl: { cx: 1200, cy: 525, s: 4.1 },
        wordPos: { x: 1200, y: 495 },
      },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        knock: { x: 1200, y: 495, z: 1.06 },
        gather: { x: 1200, y: 505, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        knock: { x: 1200, y: 535, z: 1.05 },
        gather: { x: 1200, y: 545, z: 1.02 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        doorOpen: 0,
        friends: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        snow: makeSnow(1301),
        sparkles: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        doorOpen: 0,
        friends: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        snow: makeSnow(1301),
        sparkles: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      const spd = ctx.flags.reduceMotion ? 0.3 : 1;
      for (const fl of W.snow) {
        fl.x += fl.vx * dt * spd;
        fl.y += fl.vy * dt * spd;
        if (fl.y > 980) { fl.y = -20; fl.x = 280 + ctx.rand() * 1840; }
      }
      for (let i = W.sparkles.length - 1; i >= 0; i--) {
        W.sparkles[i].life -= dt / 1200;
        W.sparkles[i].y -= dt * 0.025;
        if (W.sparkles[i].life <= 0) W.sparkles.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffe5ac';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      // Left "亻" + Right "门"
      g.beginPath();
      g.moveTo(31, 18); g.quadraticCurveTo(22, 38, 12, 52);
      g.moveTo(23, 38); g.lineTo(23, 84);
      g.moveTo(46, 20); g.lineTo(52, 27);
      g.moveTo(41, 32); g.lineTo(41, 84);
      g.moveTo(58, 28); g.lineTo(82, 28); g.lineTo(82, 84); g.lineTo(72, 78);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const gt = layout.gate;

      // 1. Chestnut snow-night background
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#161013');
      sky.addColorStop(0.6, mixCol('#261a1c', '#3d2522', W.doorOpen));
      sky.addColorStop(1, '#181214');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Snowy courtyard ground
        const baseY = gt.cy + gt.h / 2;
        const gnd = g.createLinearGradient(0, baseY - 12, 0, 1180);
        gnd.addColorStop(0, mixCol('#3b3742', '#70594d', W.doorOpen));
        gnd.addColorStop(1, '#1a151a');
        g.fillStyle = gnd;
        camera.fillGround(g, baseY - 12);

        // Warm golden light spilling onto snow when doors open
        if (W.doorOpen > 0.05) {
          const spill = g.createLinearGradient(gt.cx, baseY, gt.cx, baseY + 240);
          spill.addColorStop(0, `rgba(255,198,104,${(0.62 * W.doorOpen).toFixed(3)})`);
          spill.addColorStop(1, 'rgba(255,198,104,0)');
          g.fillStyle = spill;
          g.beginPath();
          g.moveTo(gt.cx - gt.w * 0.45, baseY);
          g.lineTo(gt.cx + gt.w * 0.45, baseY);
          g.lineTo(gt.cx + gt.w * 1.4, baseY + 240);
          g.lineTo(gt.cx - gt.w * 1.4, baseY + 240);
          g.closePath();
          g.fill();
        }

        // Courtyard plaster wall & tiled eaves
        g.fillStyle = '#2d2428';
        g.fillRect(300, gt.cy - gt.h / 2 - 26, 1800, gt.h + 26);
        g.fillStyle = '#47363a';
        g.beginPath();
        g.moveTo(260, gt.cy - gt.h / 2 - 22);
        g.lineTo(1200, gt.cy - gt.h / 2 - 92);
        g.lineTo(2140, gt.cy - gt.h / 2 - 22);
        g.closePath();
        g.fill();
        // Snow cap along eaves
        g.strokeStyle = 'rgba(245,244,250,0.72)';
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(270, gt.cy - gt.h / 2 - 24);
        g.lineTo(1200, gt.cy - gt.h / 2 - 92);
        g.lineTo(2130, gt.cy - gt.h / 2 - 24);
        g.stroke();

        // Warm glowing interior doorway
        const gx0 = gt.cx - gt.w / 2;
        const gy0 = gt.cy - gt.h / 2;
        const room = g.createRadialGradient(gt.cx, gt.cy, 20, gt.cx, gt.cy, gt.h * 0.85);
        room.addColorStop(0, '#fff3cf');
        room.addColorStop(0.55, '#ffbe5c');
        room.addColorStop(1, '#c96f32');
        g.fillStyle = room;
        g.fillRect(gx0, gy0, gt.w, gt.h);

        // Two wooden doors swinging open
        const leafW = (gt.w / 2) * lerp(1, 0.24, ease.inOut(W.doorOpen));
        g.fillStyle = '#8c412a';
        g.fillRect(gx0, gy0, leafW, gt.h);
        g.fillRect(gx0 + gt.w - leafW, gy0, leafW, gt.h);
        g.strokeStyle = '#d49a5a';
        g.lineWidth = 3;
        g.strokeRect(gx0 + 6, gy0 + 8, Math.max(4, leafW - 12), gt.h - 16);
        g.strokeRect(gx0 + gt.w - leafW + 6, gy0 + 8, Math.max(4, leafW - 12), gt.h - 16);
        // Brass door knockers
        if (leafW > 32) {
          g.fillStyle = '#f6cc78';
          g.beginPath();
          g.arc(gx0 + leafW - 18, gt.cy, 7, 0, TAU);
          g.arc(gx0 + gt.w - leafW + 18, gt.cy, 7, 0, TAU);
          g.fill();
        }

        // Companion silhouettes gathering from 1 -> 4 friends!
        const drawKid = (x, y, scale, alpha, col) => {
          if (alpha <= 0.02) return;
          g.save();
          g.globalAlpha = sceneVis * alpha;
          g.translate(x, y);
          g.scale(scale, scale);
          g.fillStyle = col;
          g.beginPath(); g.arc(0, -68, 16, 0, TAU); g.fill();
          g.beginPath();
          g.moveTo(-20, 0); g.lineTo(-14, -50); g.lineTo(14, -50); g.lineTo(20, 0); g.closePath();
          g.fill();
          g.restore();
        };
        // Host kid already waiting outside door
        drawKid(gt.cx - 185, baseY + 62, 1.05, 1, '#362328');
        // Friends stepping out / walking in when gate opens
        const f = ease.out(W.friends);
        drawKid(lerp(gt.cx, gt.cx - 72, f), baseY + 70, 0.98, f, '#4a2926');
        drawKid(lerp(gt.cx, gt.cx + 42, f), baseY + 68, 1.02, f, '#3b2429');
        drawKid(lerp(gt.cx, gt.cx + 158, f), baseY + 62, 0.94, f, '#522f28');

        // Festive lantern sparkles
        for (const sp of W.sparkles) {
          g.fillStyle = `rgba(255,232,168,${clamp(sp.life).toFixed(3)})`;
          g.beginPath(); g.arc(sp.x, sp.y, sp.r, 0, TAU); g.fill();
        }
        g.restore();
      }

      // Gently drifting snowflakes
      for (const fl of W.snow) {
        const sway = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.002 + fl.ph) * 6;
        g.fillStyle = 'rgba(245,244,252,0.72)';
        g.beginPath();
        g.arc(fl.x + sway, fl.y, fl.r, 0, TAU);
        g.fill();
      }

      surroundings.finish(ctx);

      // sGlyph: Schematic "亻 + 门" -> Kaishu "们"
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
            inkColor: '#fff6e8',
            ghostColor: 'rgba(255,190,92,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '我们', sub: '聚在暖灯下的每一个人', badge: '相聚' },
          { word: '你们', sub: '向对面伙伴发出的招呼', badge: '问候' },
          { word: '伙伴们', sub: '一起玩耍成长的好朋友', badge: '同伴' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(28,19,20,0.9)';
          g.strokeStyle = 'rgba(255,190,92,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#8c412a';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff6e8';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff6e8';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ffbe5c';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(22,15,16,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.3, 0.025, 460);
          await ctx.caption('初见', '雪夜的小院静悄悄的，朱红木门后透出一格温暖灯火。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sKnock',
        label: '迎客',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('knock', 800, tk));
          ctx.mode('interact');
          ctx.hint('推开暖门迎伙伴');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('推开暖门迎伙伴', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.stamp();
              finish();
            }
          };
          await ctx.caption('迎客', '轻轻叩响并推开木门，把门外的小朋友们请进暖屋。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.1);
          await ctx.tween(850 * ctx.flags.motionScale, t => {
            ctx.state.doorOpen = ease.inOut(t);
          }, tk);
        },
      },
      {
        id: 'sGather',
        label: '欢聚',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('gather', 800, tk));
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.3);
          await ctx.tween(900 * ctx.flags.motionScale, t => {
            ctx.state.friends = ease.out(t);
          }, tk);
          await ctx.caption('欢聚', '门扉敞开，一个身影变成肩并肩的一群伙伴，笑声填满小院。', tk);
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
          await ctx.caption('成字', '单人旁表人，门字表音，加在后面就成了许许多多的“们”。', tk);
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
            '我们：聚在暖灯下的每一个人。',
            '你们：向对面伙伴发出的热情招呼。',
            '伙伴们：一起玩耍成长的好朋友。',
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
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
          ctx.mode('play');
          ctx.hint('轻点雪夜，洒下暖雪并点亮灯星');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 6; k++) {
              c.state.sparkles.push({
                x: ev.world.x + (c.rand() - 0.5) * 90,
                y: ev.world.y + (c.rand() - 0.5) * 60,
                r: 3.5 + c.rand() * 4,
                life: 1,
              });
            }
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '推开门彼此靠近，孤单的一个人就变成了温暖的我们。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
