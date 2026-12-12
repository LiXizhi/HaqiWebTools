// Top #49 Hanzi v2 Story: 作 (zuò) — 榫卯巧拼，亲手创作
// Bespoke cedar woodcraft studio lit by an amber lamp where mortise-and-tenon wooden kite wings lock together on hanzi-runtime@2.0.0. Design card: hanzi/docs/top049_zuo.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'zuo',
  glyph: '作',
  pinyin: 'zuò',
  title: '榫卯巧拼，亲手创作',
  subtitle: '在暖灯木工坊里把榫卯木翼咔哒拼合，亲手做一只展翅高飞的小木鸢！',
  tag: '汉字互动故事 · 常用第 49 字',
  meta: '七笔规范描红 · 宣纸米字格 · 建议开启声音',
  note: '形声兼会意字，单人旁表人动手劳作、乍字表音兼兴起之意；木工坊拼接榫卯做木鸢为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_zuo.html',
  theme: {
    bg: '#211812',
    paper: '#fbf5ea',
    accent: '#f0b254',
    accentHi: '#ffebb3',
    cinnabar: '#c84733',
    ink: '#211b16',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sCraft', label: '巧作' },
    { id: 'sSoar', label: '成形' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['撇', '竖', '撇', '横', '竖', '横', '横'],
    introCaption: '作一共七笔：先写左边单人旁，再写右边乍字的撇、横、竖，最后写右边两短横。',
    doneCaption: '写好了！作，作品的作，合作的作。',
  },
  texts: [
    '榫卯巧拼，亲手创作',
    '在暖灯木工坊里把榫卯木翼咔哒拼合，亲手做一只展翅高飞的小木鸢！',
    '汉字互动故事 · 常用第 49 字',
    '七笔规范描红 · 宣纸米字格 · 建议开启声音',
    '形声兼会意字，单人旁表人动手劳作、乍字表音兼兴起之意；木工坊拼接榫卯做木鸢为教学情景，书写依规范楷书。',
    '初见', '巧作', '成形', '成字', '写字', '词意', '余韵',
    '拼合榫卯做成木鸢',
    '暖黄台灯照亮松木工作台，桌上摆着打磨光滑的木鸢机身与两片榫卯木翼。',
    '轻轻一点，把左右两片木翼稳稳扣进机身榫槽，亲手完成这件小作品。',
    '榫卯严丝合缝，精致的小木鸢迎着暖光舒展双翼，亲手创作真有成就感！',
    '左边单人旁代表起身动手的人，右边“乍”表音又带兴起之意，合为劳作创作的“作”。',
    '作一共七笔：先写左边单人旁，再写右边乍字的撇、横、竖，最后写右边两短横。',
    '写好了！作，作品的作，合作的作。',
    '作品：用心动脑亲手做出来的成果。',
    '工作：认真投入双手去完成任务。',
    '合作：伙伴们齐心协力一起动手。',
    '勤快动脑又动手，每一件用心打磨的小作品都闪着智慧的光。',
    '轻点暖灯木坊，升起金色的木花星屑',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'studio');
  const { TAU, lerp, clamp, ease, mixCol, mulberry32, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  function makeCurlings(seed) {
    const r = mulberry32(seed);
    return Array.from({ length: 16 }, () => ({
      x: 680 + r() * 1040,
      y: 650 + r() * 90,
      rad: 8 + r() * 10,
    }));
  }

  return {
    ...meta,
    seed: 20261249,
    layout: {
      wide: { stage: { cx: 1200, cy: 540 }, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { stage: { cx: 1200, cy: 595 }, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 505, z: 1.0 },
        craft: { x: 1200, y: 505, z: 1.07 },
        soar: { x: 1200, y: 485, z: 1.03 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 495, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 550, z: 1.0 },
        craft: { x: 1200, y: 550, z: 1.05 },
        soar: { x: 1200, y: 530, z: 1.0 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 540, z: 0.96 },
      },
    },
    createState() {
      return {
        fit: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        curls: makeCurlings(4901),
        sparks: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        fit: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        curls: makeCurlings(4901),
        sparks: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.sparks.length - 1; i >= 0; i--) {
        const s = W.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt / 1900;
        if (s.life <= 0) W.sparks.splice(i, 1);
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
      g.moveTo(32, 18); g.lineTo(14, 48);
      g.moveTo(25, 36); g.lineTo(25, 86);
      g.moveTo(56, 16); g.lineTo(42, 44);
      g.moveTo(48, 32); g.lineTo(86, 32);
      g.moveTo(60, 32); g.lineTo(60, 88);
      g.moveTo(60, 50); g.lineTo(82, 50);
      g.moveTo(60, 68); g.lineTo(84, 68);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const st = layout.stage;
      const ft = ease.out(W.fit);

      const bg = g.createLinearGradient(0, 0, 0, camera.sh);
      bg.addColorStop(0, '#1a120d');
      bg.addColorStop(0.58, mixCol('#2e2017', '#422d1e', ft));
      bg.addColorStop(1, '#1c140f');
      g.fillStyle = bg;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Warm overhead workshop lamp cone
        const lampGlow = g.createRadialGradient(st.cx, st.cy - 260, 18, st.cx, st.cy - 60, 440);
        lampGlow.addColorStop(0, `rgba(255,235,179,${(0.45 + ft * 0.35).toFixed(3)})`);
        lampGlow.addColorStop(1, 'rgba(240,178,84,0)');
        g.fillStyle = lampGlow;
        g.beginPath(); g.arc(st.cx, st.cy - 60, 440, 0, TAU); g.fill();

        // Cedar workbench surface & wood shavings
        g.fillStyle = '#4e3523';
        camera.fillGround(g, st.cy + 85);
        for (const c0 of W.curls) {
          g.strokeStyle = 'rgba(240,178,84,0.45)';
          g.lineWidth = 3;
          g.beginPath(); g.arc(c0.x, c0.y, c0.rad, 0.3, Math.PI * 1.4, false); g.stroke();
        }

        // Handcrafted wooden kite-bird rising gently once assembled!
        const lift = ft * 55 + (ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.003) * 6 * ft);
        const ky = st.cy - lift;
        const gap = lerp(95, 0, ft);

        // Left & right carved wooden wings with mortise-tenon ribs (echoing "乍"!)
        for (const sgn of [-1, 1]) {
          g.save();
          g.translate(st.cx + sgn * gap, ky);
          g.fillStyle = '#c88d4b';
          g.beginPath();
          g.moveTo(sgn * 18, -18);
          g.lineTo(sgn * 225, -52 - ft * 18);
          g.lineTo(sgn * 185, 22);
          g.lineTo(sgn * 18, 20);
          g.closePath();
          g.fill();
          g.strokeStyle = '#ffebb3';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(sgn * 40, -6); g.lineTo(sgn * 175, -24);
          g.moveTo(sgn * 40, 8); g.lineTo(sgn * 145, 4);
          g.stroke();
          g.restore();
        }

        // Central carved wooden bird body & cinnabar nose
        g.fillStyle = '#9c6332';
        g.beginPath(); g.ellipse(st.cx, ky, 26, 78, 0, 0, TAU); g.fill();
        g.fillStyle = '#c84733';
        g.beginPath();
        g.moveTo(st.cx - 12, ky - 72); g.lineTo(st.cx, ky - 96); g.lineTo(st.cx + 12, ky - 72);
        g.closePath(); g.fill();

        for (const s of W.sparks) {
          g.fillStyle = `rgba(255,235,179,${clamp(s.life).toFixed(3)})`;
          g.beginPath(); g.arc(s.x, s.y, 5, 0, TAU); g.fill();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Person 亻 + craft slats 乍 -> Kaishu "作"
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
            inkColor: '#fbf5ea',
            ghostColor: 'rgba(240,178,84,0.26)',
          });
          g.restore();
        }
        g.restore();
      }

      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '作品', sub: '用心动脑亲手做出来的成果', badge: '巧思' },
          { word: '工作', sub: '认真投入双手去完成任务', badge: '勤劳' },
          { word: '合作', sub: '伙伴们齐心协力一起动手', badge: '同心' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(33,24,18,0.92)';
          g.strokeStyle = 'rgba(240,178,84,0.74)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();
          g.fillStyle = '#c84733';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fbf5ea';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#f0b254';
          g.font = '400 27px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(20,14,10,${(0.58 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.07);
          await ctx.caption('初见', '暖黄台灯照亮松木工作台，桌上摆着打磨光滑的木鸢机身与两片榫卯木翼。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sCraft',
        label: '巧作',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('craft', 800, tk));
          ctx.mode('interact');
          ctx.hint('拼合榫卯做成木鸢');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('拼合榫卯做成木鸢', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.pluck(c.sound.NOTE.D5, 0.1, 1.2);
              finish();
            }
          };
          await ctx.caption('巧作', '轻轻一点，把左右两片木翼稳稳扣进机身榫槽，亲手完成这件小作品。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(920 * ctx.flags.motionScale, t => {
            ctx.state.fit = ease.out(t);
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.G5, 0.1);
        },
      },
      {
        id: 'sSoar',
        label: '成形',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('soar', 800, tk));
          await ctx.caption('成形', '榫卯严丝合缝，精致的小木鸢迎着暖光舒展双翼，亲手创作真有成就感！', tk);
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
          await ctx.caption('成字', '左边单人旁代表起身动手的人，右边“乍”表音又带兴起之意，合为劳作创作的“作”。', tk);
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
            '作品：用心动脑亲手做出来的成果。',
            '工作：认真投入双手去完成任务。',
            '合作：伙伴们齐心协力一起动手。',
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
          ctx.hint('轻点暖灯木坊，升起金色的木花星屑');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            for (let k = 0; k < 5; k++) {
              c.state.sparks.push({
                x: ev.world.x + (c.rand() - 0.5) * 32,
                y: ev.world.y + (c.rand() - 0.5) * 18,
                vx: (c.rand() - 0.5) * 0.06,
                vy: -0.05 - c.rand() * 0.05,
                life: 1,
              });
            }
            c.sound.bell(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08);
          };
          await ctx.caption('余韵', '勤快动脑又动手，每一件用心打磨的小作品都闪着智慧的光。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
