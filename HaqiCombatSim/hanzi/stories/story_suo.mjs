// Top #54 Hanzi v2 Story: 所 (suǒ) — 松林筑屋，温暖处所
// Bespoke emerald pine glade beneath snowy peaks with a timber cabin & warm hearth door on hanzi-runtime@2.0.0. Design card: hanzi/docs/top054_suo.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'suo',
  glyph: '所',
  pinyin: 'suǒ',
  title: '松林筑屋，温暖处所',
  subtitle: '雪峰下的翠绿松林间，立起结实木门，点亮遮风挡雨的温暖处“所”。',
  tag: '汉字互动故事 · 常用第 54 字',
  meta: '八笔规范描红 · 竹简底板 · 建议开启声音',
  note: '形声兼会意字，从户（屋门居室）、斤声（斧斤伐木筑屋），引申为安身处所；松林山麓筑起暖灯木屋为教学意境，书写依规范楷书。',
  output: 'hanzi/hanzi_suo.html',
  theme: {
    bg: '#10241e',
    paper: '#f5f4ec',
    accent: '#f2b857',
    accentHi: '#ffebb3',
    cinnabar: '#bf4a34',
    ink: '#1a221e',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sBuild', label: '安门' },
    { id: 'sShelter', label: '安居' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'bamboo',
    strokeNames: ['撇', '撇', '横折', '横', '撇', '撇', '横', '竖'],
    introCaption: '所一共八笔：先写左边户字四笔（首笔是短撇），再写右边斤字的平撇、竖撇、横与悬针竖。',
    doneCaption: '写好了！所，场所的所，所有的所。',
  },
  texts: [
    '松林筑屋，温暖处所',
    '雪峰下的翠绿松林间，立起结实木门，点亮遮风挡雨的温暖处“所”。',
    '汉字互动故事 · 常用第 54 字',
    '八笔规范描红 · 竹简底板 · 建议开启声音',
    '形声兼会意字，从户（屋门居室）、斤声（斧斤伐木筑屋），引申为安身处所；松林山麓筑起暖灯木屋为教学意境，书写依规范楷书。',
    '初见', '安门', '安居', '成字', '写字', '词意', '余韵',
    '安好木门点亮壁炉',
    '远方雪岭映着翠绿冷杉林，林间空地上刚搭好一座原木小屋。',
    '轻轻一点，安上结实的单扇松木门，点亮木屋里暖融融的炉火。',
    '木门稳稳立好，壁炉暖金光芒透出窗棂，成了遮风挡雨的安心处所！',
    '左边是代表房屋门扇的“户”，右边是治木筑屋的“斤”，合为安身栖息的“所”。',
    '所一共八笔：先写左边户字四笔（首笔是短撇），再写右边斤字的平撇、竖撇、横与悬针竖。',
    '写好了！所，场所的所，所有的所。',
    '场所：大家活动或安顿下来的地方。',
    '所以：顺着原因说出的明白结果。',
    '所有：把大大小小全部聚拢在一起。',
    '双手搭起遮风挡雨的居所，让每一颗心都有安稳停靠的地方。',
    '轻点松林木屋，飘起清香松针与暖屋金星',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'ridge');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeFirs(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 10 }, (_, i) => ({
      x: (i < 5 ? 420 + i * 95 : 1480 + (i - 5) * 95) + (r() - 0.5) * 20,
      h: 160 + r() * 70,
    }));
  }

  return {
    ...meta,
    seed: 20261254,
    layout: {
      wide: { stage: { cx: 1200, cy: 585 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 635 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        build: { x: 1200, y: 495, z: 1.07 },
        shelter: { x: 1200, y: 490, z: 1.02 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        build: { x: 1200, y: 540, z: 1.05 },
        shelter: { x: 1200, y: 535, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        home: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        firs: makeFirs(5401),
        motes: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        home: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        firs: makeFirs(5401),
        motes: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.motes.length - 1; i >= 0; i--) {
        const m = W.motes[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life -= dt / 2000;
        if (m.life <= 0) W.motes.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffebb3';
      g.lineWidth = 3.8;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(38, 18); g.lineTo(20, 26);
      g.moveTo(20, 26); g.quadraticCurveTo(20, 62, 12, 84);
      g.moveTo(22, 40); g.lineTo(44, 40); g.lineTo(44, 58); g.lineTo(22, 58);
      g.moveTo(82, 18); g.lineTo(56, 28);
      g.moveTo(56, 28); g.quadraticCurveTo(54, 62, 42, 84);
      g.moveTo(56, 48); g.lineTo(88, 48);
      g.moveTo(72, 48); g.lineTo(72, 88);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const hm = ease.out(W.home);

      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#0d1e19');
      sky.addColorStop(0.55, mixCol('#193b31', '#275748', hm));
      sky.addColorStop(1, '#142b23');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Distant snowy mountain ridge
        g.fillStyle = '#365852';
        g.beginPath();
        g.moveTo(260, 620); g.lineTo(820, 310); g.lineTo(1240, 470); g.lineTo(1640, 290); g.lineTo(2140, 620);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(245,244,236,0.45)';
        g.beginPath(); g.moveTo(820, 310); g.lineTo(745, 395); g.lineTo(895, 395); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(1640, 290); g.lineTo(1560, 385); g.lineTo(1720, 385); g.closePath(); g.fill();

        // Emerald fir forest glade
        g.fillStyle = '#19382d';
        camera.fillGround(g, st.cy + 20);
        for (const f of W.firs) {
          g.fillStyle = '#1f4739';
          g.beginPath();
          g.moveTo(f.x, st.cy + 25 - f.h);
          g.lineTo(f.x - 44, st.cy + 30);
          g.lineTo(f.x + 44, st.cy + 30);
          g.closePath(); g.fill();
        }

        // Cozy timber log cabin in the glade
        if (hm > 0.1) {
          const hg = g.createRadialGradient(st.cx, st.cy - 65, 16, st.cx, st.cy - 65, 250);
          hg.addColorStop(0, `rgba(242,184,87,${(0.62 * hm).toFixed(3)})`);
          hg.addColorStop(1, 'rgba(242,184,87,0)');
          g.fillStyle = hg;
          g.beginPath(); g.arc(st.cx, st.cy - 65, 250, 0, TAU); g.fill();
        }
        g.fillStyle = '#6e472d';
        g.fillRect(st.cx - 150, st.cy - 145, 300, 180);
        g.fillStyle = '#bf4a34';
        g.beginPath();
        g.moveTo(st.cx - 185, st.cy - 135); g.lineTo(st.cx, st.cy - 245); g.lineTo(st.cx + 185, st.cy - 135);
        g.closePath(); g.fill();

        // Glowing right window & hinged wooden door ("户") swinging smoothly into place!
        g.fillStyle = mixCol('#4a3c2f', '#ffebb3', hm);
        g.fillRect(st.cx + 35, st.cy - 105, 76, 68);
        const doorX = lerp(st.cx - 135, st.cx - 88, hm);
        g.fillStyle = '#9c663d';
        g.fillRect(doorX, st.cy - 108, 66, 143);
        g.strokeStyle = '#f2b857';
        g.lineWidth = 3;
        g.strokeRect(doorX, st.cy - 108, 66, 143);

        for (const m of W.motes) {
          g.fillStyle = `rgba(255,235,179,${clamp(m.life).toFixed(3)})`;
          g.beginPath(); g.arc(m.x, m.y, 5, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Door 户 + axe 斤 -> Kaishu "所"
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
            inkColor: '#f5f4ec',
            ghostColor: 'rgba(242,184,87,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '场所', sub: '大家活动或安顿下来的地方', badge: '地方' },
          { word: '所以', sub: '顺着原因说出的明白结果', badge: '因果' },
          { word: '所有', sub: '把大大小小全部聚拢在一起', badge: '全部' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(16,36,30,0.92)';
          g.strokeStyle = 'rgba(242,184,87,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#bf4a34';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#f5f4ec';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f2b857';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(10,22,18,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '远方雪岭映着翠绿冷杉林，林间空地上刚搭好一座原木小屋。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sBuild',
        label: '安门',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('build', 800, tk));
          ctx.mode('interact');
          ctx.hint('安好木门点亮壁炉');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('安好木门点亮壁炉', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.E5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('安门', '轻轻一点，安上结实的单扇松木门，点亮木屋里暖融融的炉火。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.home = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.09);
        },
      },
      {
        id: 'sShelter',
        label: '安居',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('shelter', 800, tk));
          await ctx.caption('安居', '木门稳稳立好，壁炉暖金光芒透出窗棂，成了遮风挡雨的安心处所！', tk);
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
          await ctx.caption('成字', '左边是代表房屋门扇的“户”，右边是治木筑屋的“斤”，合为安身栖息的“所”。', tk);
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
            '场所：大家活动或安顿下来的地方。',
            '所以：顺着原因说出的明白结果。',
            '所有：把大大小小全部聚拢在一起。',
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
          ctx.hint('轻点松林木屋，飘起清香松针与暖屋金星');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.motes.push({
                x: ev.world.x + (c.rand() - 0.5) * 32,
                y: ev.world.y + (c.rand() - 0.5) * 18,
                vx: (c.rand() - 0.5) * 0.05,
                vy: -0.05 - c.rand() * 0.04,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '双手搭起遮风挡雨的居所，让每一颗心都有安稳停靠的地方。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
