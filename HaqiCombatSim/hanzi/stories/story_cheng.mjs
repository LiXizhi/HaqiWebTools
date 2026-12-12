// Top #59 Hanzi v2 Story: 成 (chéng) — 拱石合龙，大功告成
// Bespoke misty river canyon where the central keystone locks into a grand stone arch bridge on hanzi-runtime@2.0.0. Design card: hanzi/docs/top059_cheng.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'cheng',
  glyph: '成',
  pinyin: 'chéng',
  title: '拱石合龙，大功告成',
  subtitle: '稳稳镶上石拱桥正中的合龙青石，金波贯通两岸，大功告成！',
  tag: '汉字互动故事 · 常用第 59 字',
  meta: '六笔规范描红 · 青砖拓片 · 建议开启声音',
  note: '会意兼声字，古字从戊从丁，引申为筑城定功、完成与成功；合龙镶上拱桥中心青石建成通途为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_cheng.html',
  theme: {
    bg: '#162230',
    paper: '#f4f2ea',
    accent: '#f3be52',
    accentHi: '#ffecb3',
    cinnabar: '#d44937',
    ink: '#1a2028',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sKeystone', label: '合龙' },
    { id: 'sComplete', label: '告成' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'stone',
    strokeNames: ['横', '撇', '横折钩', '斜钩', '撇', '点'],
    introCaption: '成一共六笔：第一笔先写横，再写左边撇和横折钩，第四笔写舒展有力的斜钩，最后写撇和点。',
    doneCaption: '写好了！成，成功的成，成长的成。',
  },
  texts: [
    '拱石合龙，大功告成',
    '稳稳镶上石拱桥正中的合龙青石，金波贯通两岸，大功告成！',
    '汉字互动故事 · 常用第 59 字',
    '六笔规范描红 · 青砖拓片 · 建议开启声音',
    '会意兼声字，古字从戊从丁，引申为筑城定功、完成与成功；合龙镶上拱桥中心青石建成通途为教学情景，书写依规范楷书。',
    '初见', '合龙', '告成', '成字', '写字', '词意', '余韵',
    '镶上正中合龙青石',
    '云雾峡谷两岸筑起了宏伟的青石拱桥，只差拱顶正中最后一块合龙青石。',
    '轻轻一点，把刻着金纹的合龙青石稳稳落进拱顶，让大桥正式建成！',
    '合龙石严丝合缝，金色光波贯通整座石桥，两岸旌旗迎风飘扬，大功告成！',
    '古字画着筑城定功的威严器物，一笔斜钩刚劲有力，寓意圆满完成的“成”。',
    '成一共六笔：第一笔先写横，再写左边撇和横折钩，第四笔写舒展有力的斜钩，最后写撇和点。',
    '写好了！成，成功的成，成长的成。',
    '成功：坚持到底镶好最后一块石，大功告成。',
    '成长：像小树与桥梁一样一天天变得坚实高大。',
    '变成：经过努力，一步步化作崭新的模样。',
    '一块石头接一块石头踏实垒筑，坚持到最后就能迎来闪亮的成功。',
    '轻点建成石桥，升起庆贺成功的金红礼星',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'ridge');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261259,
    layout: {
      wide: { stage: { cx: 1200, cy: 560 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 615 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        keystone: { x: 1200, y: 485, z: 1.07 },
        complete: { x: 1200, y: 490, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        keystone: { x: 1200, y: 530, z: 1.05 },
        complete: { x: 1200, y: 535, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    morphSource({ layout: { stage } }) {
      // The bridge deck, arch, keystone and pennant are visual mnemonics.
      return { origin: [stage.cx, stage.cy], rows: [
        [[-270,-105, 270,-105], [22,36, 76,36], '#f3be52', '#ffecb3'],
        [[-28,-45, -86,-15, -118,26, -132,85], [26,36, 22,62, 14,84], '#f4f2ea', '#fff1c7'],
        [[-38,-105, 38,-105, 28,-43, -28,-43], [28,56, 46,56, 42,74, 37,71], '#ffd36c', '#ffcf73'],
        [[28,-45, 86,-15, 118,26, 132,85, 158,62], [52,14, 62,50, 74,74, 86,84, 84,70], '#f4f2ea', '#fff1c7'],
        [[38,-105, 28,-43], [76,48, 54,82], '#ffd36c', '#ffcf73'],
        [[310,-200, 362,-181], [68,18, 76,26], '#ff9272', '#ffc09e'],
      ] };
    },
    createState() {
      return {
        set: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        bursts: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        set: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        bursts: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.bursts.length - 1; i >= 0; i--) {
        const b = W.bursts[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt / 1900;
        if (b.life <= 0) W.bursts.splice(i, 1);
      }
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const stP = W.set;

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#101a26');
      sky.addColorStop(0.55, mixCol('#1e3147', '#2f4e6b', stP));
      sky.addColorStop(1, '#122633');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Canyon river & sheer rock piers
        g.fillStyle = '#1b5063';
        camera.fillGround(g, st.cy + 40);
        surroundings.water(ctx, clock, st.cy + 40, st.cx);

        if (stP > 0.75) {
          const k = (stP - 0.75) / 0.25;
          const glw = g.createRadialGradient(st.cx, st.cy - 95, 16, st.cx, st.cy - 95, 320);
          glw.addColorStop(0, `rgba(243,190,82,${(0.65 * k).toFixed(3)})`);
          glw.addColorStop(1, 'rgba(243,190,82,0)');
          g.fillStyle = glw;
          g.beginPath(); g.arc(st.cx, st.cy - 95, 320, 0, TAU); g.fill();
        }

        // Stone arch bridge left & right halves with central keystone slot at crown!
        g.fillStyle = mixCol('#5e6f7a', '#7c909c', stP);
        // Left arch wing
        g.beginPath();
        g.moveTo(st.cx - 380, st.cy + 85);
        g.lineTo(st.cx - 380, st.cy - 105);
        g.lineTo(st.cx - 36, st.cy - 105);
        g.lineTo(st.cx - 28, st.cy - 45);
        g.arc(st.cx, st.cy + 85, 132, -Math.PI * 0.56, Math.PI, true);
        g.closePath();
        g.fill();
        // Right arch wing
        g.beginPath();
        g.moveTo(st.cx + 380, st.cy + 85);
        g.lineTo(st.cx + 380, st.cy - 105);
        g.lineTo(st.cx + 36, st.cy - 105);
        g.lineTo(st.cx + 28, st.cy - 45);
        g.arc(st.cx, st.cy + 85, 132, -Math.PI * 0.44, 0, false);
        g.closePath();
        g.fill();

        // Trapezoidal carved keystone lowering cleanly into the crown slot!
        const ky = lerp(st.cy - 235, st.cy - 105, stP);
        g.fillStyle = mixCol('#d9b05b', '#f3be52', stP);
        g.beginPath();
        g.moveTo(st.cx - 38, ky);
        g.lineTo(st.cx + 38, ky);
        g.lineTo(st.cx + 28, ky + 62);
        g.lineTo(st.cx - 28, ky + 62);
        g.closePath();
        g.fill();

        // Celebratory vermilion banners rising on both bridge ends once complete
        if (stP > 0.6) {
          const bk = (stP - 0.6) / 0.4;
          for (const sgn of [-1, 1]) {
            const fx = st.cx + sgn * 310;
            g.strokeStyle = '#f3be52';
            g.lineWidth = 5;
            g.beginPath(); g.moveTo(fx, st.cy - 105); g.lineTo(fx, st.cy - 105 - 95 * bk); g.stroke();
            g.fillStyle = '#d44937';
            g.beginPath();
            g.moveTo(fx, st.cy - 105 - 95 * bk);
            g.lineTo(fx + sgn * 52, st.cy - 105 - 76 * bk);
            g.lineTo(fx, st.cy - 105 - 58 * bk);
            g.closePath(); g.fill();
          }
        }

        for (const b of W.bursts) {
          g.fillStyle = b.red ? `rgba(212,73,55,${clamp(b.life).toFixed(3)})` : `rgba(255,236,179,${clamp(b.life).toFixed(3)})`;
          g.beginPath(); g.arc(b.x, b.y, 5.5, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Bronze halberd 戊 + nail 丁 -> Kaishu "成"
      if (W.kaiAlpha > 0.01) {
        const gl = layout.gl;
        g.save();
        g.translate(gl.cx, gl.cy);
        g.scale(gl.s, gl.s);
        g.translate(-50, -50);
        g.globalAlpha = W.kaiAlpha;
        drawMmahGlyph(g, strokePaths, prepared.denseMmah, W.kaiProg, {
          ghostAlpha: 0.16,
          inkColor: '#f4f2ea',
          ghostColor: 'rgba(243,190,82,0.26)',
        });
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '成功', sub: '坚持到底镶好最后一块石大功告成', badge: '圆满' },
          { word: '成长', sub: '像小树与桥梁一样一天天坚实高大', badge: '茁壮' },
          { word: '变成', sub: '经过努力一步步化作崭新的模样', badge: '蜕变' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(22,34,48,0.92)';
          g.strokeStyle = 'rgba(243,190,82,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#d44937';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f4f2ea';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f3be52';
          g.font = '400 26px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,20,30,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '云雾峡谷两岸筑起了宏伟的青石拱桥，只差拱顶正中最后一块合龙青石。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sKeystone',
        label: '合龙',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('keystone', 800, tk));
          await RT.createStoryDrag(ctx, tk, this, {
            label: '镶上正中合龙青石',
            caption: ['合龙', '轻轻一点，把刻着金纹的合龙青石稳稳落进拱顶，让大桥正式建成！'],
            key: 'set', duration: 920,
            guide({ layout: { stage: { cx, cy } } }) { return [cx, cy - 207, cx, cy - 77]; },
            cue() { ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.2); },
          });
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.1);
        },
      },
      {
        id: 'sComplete',
        label: '告成',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('complete', 800, tk));
          await ctx.caption('告成', '合龙石严丝合缝，金色光波贯通整座石桥，两岸旌旗迎风飘扬，大功告成！', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 800, tk));
          await ctx.tween(1250 * ctx.flags.motionScale, t => {
            ctx.state.morphFade = t;
            ctx.state.veil = t * 0.68;
            ctx.state.sealAlpha = t;
          }, tk);
          await ctx.caption('成字', '古字画着筑城定功的威严器物，一笔斜钩刚劲有力，寓意圆满完成的“成”。', tk);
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
            '成功：坚持到底镶好最后一块石，大功告成。',
            '成长：像小树与桥梁一样一天天变得坚实高大。',
            '变成：经过努力，一步步化作崭新的模样。',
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
          ctx.hint('轻点建成石桥，升起庆贺成功的金红礼星');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 6; k++) {
              c.state.bursts.push({
                x: ev.world.x,
                y: ev.world.y,
                vx: (c.rand() - 0.5) * 0.12,
                vy: -0.05 - c.rand() * 0.07,
                red: k % 2 === 1,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '一块石头接一块石头踏实垒筑，坚持到最后就能迎来闪亮的成功。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
