// Top #45 Hanzi v2 Story: 年 (nián) — 金禾满场，灯火丰年
// Bespoke golden autumn harvest courtyard stacked with ripe sheaves & festive red lanterns on hanzi-runtime@2.0.0. Design card: hanzi/docs/top045_nian.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'nian',
  glyph: '年',
  pinyin: 'nián',
  title: '金禾满场，灯火丰年',
  subtitle: '把沉甸甸的金色稻穗堆满晒谷场，点亮喜庆红灯笼，欢欢喜喜迎丰年！',
  tag: '汉字互动故事 · 常用第 45 字',
  meta: '六笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '会意兼声字，甲骨文上为成熟禾穗、下为人负禾归来，庄稼一熟为一年；秋场晒谷挂红灯迎丰年为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_nian.html',
  theme: {
    bg: '#261510',
    paper: '#fff7e6',
    accent: '#f5be49',
    accentHi: '#ffedb5',
    cinnabar: '#d94230',
    ink: '#241812',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sHarvest', label: '庆收' },
    { id: 'sFestive', label: '丰年' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['撇', '横', '横', '竖', '横', '竖'],
    introCaption: '年一共六笔：先写撇和两横，第四笔写左边短竖，再写长横，最后写中竖贯下。',
    doneCaption: '写好了！年，今年的年，过年的年。',
  },
  texts: [
    '金禾满场，灯火丰年',
    '把沉甸甸的金色稻穗堆满晒谷场，点亮喜庆红灯笼，欢欢喜喜迎丰年！',
    '汉字互动故事 · 常用第 45 字',
    '六笔规范描红 · 缣帛底板 · 建议开启声音',
    '会意兼声字，甲骨文上为成熟禾穗、下为人负禾归来，庄稼一熟为一年；秋场晒谷挂红灯迎丰年为教学情景，书写依规范楷书。',
    '初见', '庆收', '丰年', '成字', '写字', '词意', '余韵',
    '抱起金禾点红灯',
    '秋暮晒谷场上铺满金黄谷粒，沉甸甸的稻穗堆旁挂着两盏红灯笼。',
    '轻轻一点，收拢饱满金黄的稻穗，点亮喜庆红灯迎接丰收年。',
    '红灯高悬，金灿灿的稻谷堆成小山，春种秋收一轮回就是一整年！',
    '甲骨文上面是低垂的饱满禾穗，下面是背禾归来的人，合起来就是丰收的“年”。',
    '年一共六笔：先写撇和两横，第四笔写左边短竖，再写长横，最后写中竖贯下。',
    '写好了！年，今年的年，过年的年。',
    '今年：我们正在经历的这一整年。',
    '过年：贴红联挂灯笼团圆迎新春。',
    '童年：无忧无虑慢慢长大的小时光。',
    '春播一粒种，秋收满场金，一年又一年健康快乐地长大。',
    '轻点丰收夜空，绽放金红相间的庆丰星火',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'harvest');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeGrains(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 30 }, () => ({
      x: 780 + r() * 840,
      y: 665 + r() * 85,
      rad: 3 + r() * 3,
    }));
  }

  return {
    ...meta,
    seed: 20261245,
    layout: {
      wide: { stage: { cx: 1200, cy: 590 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 640 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        harvest: { x: 1200, y: 495, z: 1.07 },
        festive: { x: 1200, y: 485, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        harvest: { x: 1200, y: 540, z: 1.05 },
        festive: { x: 1200, y: 530, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        joy: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        grains: makeGrains(4501),
        sparks: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        joy: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        grains: makeGrains(4501),
        sparks: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.sparks.length - 1; i >= 0; i--) {
        const sp = W.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt / 1900;
        if (sp.life <= 0) W.sparks.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffedb5';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(64, 14); g.quadraticCurveTo(44, 22, 26, 30);
      g.moveTo(26, 38); g.lineTo(74, 38);
      g.moveTo(50, 22); g.lineTo(50, 56);
      g.moveTo(50, 54); g.lineTo(30, 82);
      g.moveTo(50, 58); g.lineTo(68, 86);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const jy = ease.out(W.joy);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#1f100c');
      sky.addColorStop(0.55, mixCol('#3d2016', '#5e2c1c', jy));
      sky.addColorStop(1, '#2a1811');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Golden threshing floor mat
        g.fillStyle = '#462a1b';
        camera.fillGround(g, st.cy + 40);
        g.fillStyle = mixCol('#b88934', '#f5be49', jy);
        g.beginPath(); g.ellipse(st.cx, st.cy + 75, 430, 82, 0, 0, TAU); g.fill();

        for (const gr of W.grains) {
          g.fillStyle = '#ffedb5';
          g.beginPath(); g.arc(gr.x, gr.y, gr.rad, 0, TAU); g.fill();
        }

        // Tall golden grain sheaf stack in center with drooping ripe ears ("禾")
        const h = lerp(150, 235, jy);
        const halo = g.createRadialGradient(st.cx, st.cy - 80, 18, st.cx, st.cy - 80, 260);
        halo.addColorStop(0, `rgba(245,190,73,${(0.26 + jy * 0.48).toFixed(3)})`);
        halo.addColorStop(1, 'rgba(245,190,73,0)');
        g.fillStyle = halo;
        g.beginPath(); g.arc(st.cx, st.cy - 80, 260, 0, TAU); g.fill();

        g.fillStyle = '#e0a238';
        g.beginPath();
        g.moveTo(st.cx - 135, st.cy + 58);
        g.quadraticCurveTo(st.cx, st.cy - h, st.cx + 135, st.cy + 58);
        g.closePath();
        g.fill();
        // Red harvest ribbon tying the central sheaf
        g.fillStyle = '#d94230';
        g.fillRect(st.cx - 78, st.cy - 34, 156, 20);

        // Twin festive red lanterns flanking the harvest courtyard
        for (const sgn of [-1, 1]) {
          const lx = st.cx + sgn * 285;
          const ly = st.cy - 175;
          g.strokeStyle = '#82553a';
          g.lineWidth = 6;
          g.beginPath(); g.moveTo(lx, st.cy + 55); g.lineTo(lx, ly - 55); g.stroke();
          if (jy > 0.1) {
            const lg = g.createRadialGradient(lx, ly, 8, lx, ly, 95);
            lg.addColorStop(0, `rgba(255,215,120,${(0.75 * jy).toFixed(3)})`);
            lg.addColorStop(1, 'rgba(217,66,48,0)');
            g.fillStyle = lg;
            g.beginPath(); g.arc(lx, ly, 95, 0, TAU); g.fill();
          }
          g.fillStyle = mixCol('#752c24', '#e84935', 0.35 + jy * 0.65);
          g.beginPath(); g.ellipse(lx, ly, 30, 38, 0, 0, TAU); g.fill();
          g.fillStyle = '#f5be49';
          g.fillRect(lx - 15, ly - 42, 30, 7);
          g.fillRect(lx - 15, ly + 35, 30, 7);
        }

        for (const sp of W.sparks) {
          g.fillStyle = sp.red ? `rgba(217,66,48,${clamp(sp.life).toFixed(3)})` : `rgba(255,237,181,${clamp(sp.life).toFixed(3)})`;
          g.beginPath(); g.arc(sp.x, sp.y, 5.5, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Oracle-bone ripe grain 禾 above person 人 carrying harvest -> Kaishu "年"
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
            inkColor: '#fff7e6',
            ghostColor: 'rgba(245,190,73,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '今年', sub: '我们正在经历的这一整年', badge: '当下' },
          { word: '过年', sub: '贴红联挂灯笼团圆迎新春', badge: '团圆' },
          { word: '童年', sub: '无忧无虑慢慢长大的小时光', badge: '成长' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(38,21,16,0.92)';
          g.strokeStyle = 'rgba(245,190,73,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#d94230';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff7e6';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f5be49';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(24,12,8,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '秋暮晒谷场上铺满金黄谷粒，沉甸甸的稻穗堆旁挂着两盏红灯笼。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sHarvest',
        label: '庆收',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('harvest', 800, tk));
          ctx.mode('interact');
          ctx.hint('抱起金禾点红灯');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('抱起金禾点红灯', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('庆收', '轻轻一点，收拢饱满金黄的稻穗，点亮喜庆红灯迎接丰收年。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.joy = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.A5, 0.1);
        },
      },
      {
        id: 'sFestive',
        label: '丰年',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('festive', 800, tk));
          await ctx.caption('丰年', '红灯高悬，金灿灿的稻谷堆成小山，春种秋收一轮回就是一整年！', tk);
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
          await ctx.caption('成字', '甲骨文上面是低垂的饱满禾穗，下面是背禾归来的人，合起来就是丰收的“年”。', tk);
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
            '今年：我们正在经历的这一整年。',
            '过年：贴红联挂灯笼团圆迎新春。',
            '童年：无忧无虑慢慢长大的小时光。',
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
          ctx.hint('轻点丰收夜空，绽放金红相间的庆丰星火');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 6; k++) {
              c.state.sparks.push({
                x: ev.world.x,
                y: ev.world.y,
                vx: (c.rand() - 0.5) * 0.12,
                vy: -0.04 - c.rand() * 0.08,
                red: k % 2 === 0,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '春播一粒种，秋收满场金，一年又一年健康快乐地长大。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
