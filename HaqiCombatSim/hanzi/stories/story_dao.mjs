// Top #22 Hanzi v2 Story: 到 (dào) — 飞鸟归巢，准时抵达
// Bespoke violet-coral sunset sea-cliff lighthouse & homing swallows on hanzi-runtime@2.0.0. Design card: hanzi/docs/top022_dao.md.

import { createSetting } from './setting.mjs';

export const meta = {
  id: 'dao',
  glyph: '到',
  pinyin: 'dào',
  title: '飞鸟归巢，准时抵达',
  subtitle: '点亮海崖灯塔，远行的小燕子穿过晚霞，稳稳飞“到”家。',
  tag: '汉字互动故事 · 常用第 22 字',
  meta: '八笔规范描红 · 缣帛底板 · 建议开启声音',
  note: '左旁至原象飞鸟落地，右旁立刀表音；海崖灯塔引鸟为教学情景，书写依规范楷书。',
  output: 'hanzi/hanzi_dao.html',
  theme: {
    bg: '#26182f',
    paper: '#fff5e0',
    accent: '#ffe49e',
    accentHi: '#fff4cf',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sOpen', label: '初见' },
    { id: 'sBeacon', label: '点灯' },
    { id: 'sArrive', label: '归巢' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sWords', label: '词意' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'silk',
    strokeNames: ['横', '撇折', '点', '横', '竖', '提', '竖', '竖钩'],
    introCaption: '到一共八笔：先写左边的至，再写右边的立刀旁。',
    doneCaption: '写好了！到，到达的到，看到的到。',
  },
  texts: [
    '飞鸟归巢，准时抵达',
    '点亮海崖灯塔，远行的小燕子穿过晚霞，稳稳飞“到”家。',
    '汉字互动故事 · 常用第 22 字',
    '八笔规范描红 · 缣帛底板 · 建议开启声音',
    '左旁至原象飞鸟落地，右旁立刀表音；海崖灯塔引鸟为教学情景，书写依规范楷书。',
    '初见', '点灯', '归巢', '成字', '写字', '词意', '余韵',
    '点亮海崖灯塔',
    '珊瑚晚霞落向海湾，一只远行的小燕子正在寻找回家的方向。',
    '点亮崖顶温暖的灯塔，为小燕子照出归巢的路。',
    '光束划过海面，小燕子俯冲掠过晚霞，稳稳落到暖灯旁。',
    '左边至字原象飞鸟落地，右边立刀表音，合成稳稳抵达的“到”。',
    '到一共八笔：先写左边的至，再写右边的立刀旁。',
    '写好了！到，到达的到，看到的到。',
    '到达：长途跋涉后稳稳抵达目的地。',
    '到处：走过山川海湾的每一个角落。',
    '看到：目光穿过晚霞清晰望见。',
    '心里有一盏灯指引方向，再远的路也能平安到达。',
    '轻点晚霞，唤来更多归巢小燕子',
  ],
};

export default function createStory(RT, CHAR_DATA) {
  const surroundings = createSetting(RT, meta, 'bay');
  const { TAU, lerp, clamp, ease, mixCol, prepareMedians, drawMmahGlyph } = RT;
  const strokePaths = (CHAR_DATA?.strokes || []).map(d => (typeof Path2D === 'function' ? new Path2D(d) : { d }));
  const prepared = prepareMedians(CHAR_DATA?.medians || []);

  return {
    ...meta,
    seed: 20261222,
    layout: {
      wide: { tower: { x: 1500, y: 420 }, seaY: 660, gl: { cx: 1200, cy: 465, s: 3.35 }, wordPos: { x: 1200, y: 455 } },
      tall: { tower: { x: 1320, y: 460 }, seaY: 740, gl: { cx: 1200, cy: 525, s: 4.1 }, wordPos: { x: 1200, y: 495 } },
      viewsWide: {
        intro: { x: 1200, y: 495, z: 1.0 },
        beacon: { x: 1255, y: 475, z: 1.05 },
        arrive: { x: 1360, y: 465, z: 1.08 },
        glyph: { x: 1200, y: 465, z: 1.08 },
        words: { x: 1200, y: 475, z: 1.02 },
        finale: { x: 1200, y: 490, z: 0.98 },
      },
      viewsTall: {
        intro: { x: 1200, y: 530, z: 1.0 },
        beacon: { x: 1225, y: 515, z: 1.04 },
        arrive: { x: 1265, y: 505, z: 1.06 },
        glyph: { x: 1200, y: 525, z: 1.06 },
        words: { x: 1200, y: 520, z: 1.0 },
        finale: { x: 1200, y: 535, z: 0.96 },
      },
    },
    createState() {
      return {
        beacon: 0.08,
        birdT: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        extraBirds: [],
      };
    },
    reset(ctx) {
      Object.assign(ctx.state, {
        beacon: 0.08,
        birdT: 0,
        morphFade: 0,
        veil: 0,
        sealAlpha: 0,
        kaiAlpha: 0,
        kaiProg: new Array(Math.max(1, strokePaths.length)).fill(0),
        wordIdx: -1,
        wordFade: 0,
        extraBirds: [],
      });
    },
    update(ctx, dt) {
      const W = ctx.state;
      for (let i = W.extraBirds.length - 1; i >= 0; i--) {
        W.extraBirds[i].t += dt * 0.0009;
        if (W.extraBirds[i].t >= 1.2) W.extraBirds.splice(i, 1);
      }
    },
    drawSketch(g, W, opacity = 1) {
      g.save();
      g.globalAlpha = W.sealAlpha * opacity;
      g.strokeStyle = '#ffe9b0';
      g.lineWidth = 3.5;
      g.lineCap = 'round';
      // Left "至" + Right "刂"
      g.beginPath();
      g.moveTo(16, 22); g.lineTo(54, 22);
      g.moveTo(35, 22); g.lineTo(22, 44); g.lineTo(48, 44);
      g.moveTo(46, 36); g.lineTo(52, 46);
      g.moveTo(20, 62); g.lineTo(50, 62);
      g.moveTo(35, 46); g.lineTo(35, 80);
      g.moveTo(14, 82); g.lineTo(54, 74);
      g.moveTo(66, 30); g.lineTo(66, 66);
      g.moveTo(82, 16); g.lineTo(82, 84); g.lineTo(72, 78);
      g.stroke();
      g.restore();
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout, portrait } = ctx;
      const tw = layout.tower;
      const sy = layout.seaY;

      // 1. Violet-coral sunset bay sky
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, '#1c1229');
      sky.addColorStop(0.5, '#6e3447');
      sky.addColorStop(0.76, '#d97855');
      sky.addColorStop(1, '#162233');
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);
      surroundings(ctx, clock);

      g.save();
      camera.setCam(g, 1);

      const sceneVis = clamp(1 - W.morphFade);
      if (sceneVis > 0.02) {
        g.save();
        g.globalAlpha = sceneVis;

        // Sea bay plane & warm sunset reflection
        const sea = g.createLinearGradient(0, sy, 0, 1180);
        sea.addColorStop(0, '#2a334d');
        sea.addColorStop(1, '#111826');
        g.fillStyle = sea;
        camera.fillGround(g, sy);
        surroundings.water(ctx, clock, sy, layout.tower.x);
        for (let i = 0; i < 8; i++) {
          const w = 180 - i * 16;
          g.strokeStyle = `rgba(255,204,138,${(0.35 - i * 0.035).toFixed(3)})`;
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(920 - w, sy + 20 + i * 24);
          g.lineTo(920 + w, sy + 20 + i * 24);
          g.stroke();
        }

        // Rocky sea-cliff on right supporting lighthouse
        g.fillStyle = '#241c2c';
        g.beginPath();
        g.moveTo(tw.x - 190, sy + 40);
        g.quadraticCurveTo(tw.x - 120, tw.y + 95, tw.x - 45, tw.y + 88);
        g.lineTo(2220, tw.y + 95);
        g.lineTo(2220, sy + 40);
        g.closePath();
        g.fill();

        // Sweeping golden lighthouse beam
        if (W.beacon > 0.1) {
          const beam = g.createLinearGradient(tw.x, tw.y - 54, tw.x - 860, tw.y - 140);
          beam.addColorStop(0, `rgba(255,236,168,${(0.62 * W.beacon).toFixed(3)})`);
          beam.addColorStop(1, 'rgba(255,236,168,0)');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(tw.x, tw.y - 54);
          g.lineTo(tw.x - 900, tw.y - 255);
          g.lineTo(tw.x - 880, tw.y + 45);
          g.closePath();
          g.fill();
        }

        // Lighthouse body (ivory tower with crimson stripes & lantern crown)
        g.fillStyle = '#f2e6d0';
        g.beginPath();
        g.moveTo(tw.x - 28, tw.y + 90);
        g.lineTo(tw.x - 18, tw.y - 42);
        g.lineTo(tw.x + 18, tw.y - 42);
        g.lineTo(tw.x + 28, tw.y + 90);
        g.closePath();
        g.fill();
        g.fillStyle = '#b84030';
        g.fillRect(tw.x - 22, tw.y + 18, 44, 24);
        g.fillStyle = '#2e2230';
        g.fillRect(tw.x - 24, tw.y - 48, 48, 10);
        g.beginPath();
        g.moveTo(tw.x - 24, tw.y - 68); g.lineTo(tw.x, tw.y - 92); g.lineTo(tw.x + 24, tw.y - 68); g.closePath();
        g.fill();

        // Glowing lantern lamp room
        const lg = g.createRadialGradient(tw.x, tw.y - 56, 6, tw.x, tw.y - 56, 95 + W.beacon * 90);
        lg.addColorStop(0, `rgba(255,248,214,${(0.45 + W.beacon * 0.55).toFixed(3)})`);
        lg.addColorStop(1, 'rgba(255,224,148,0)');
        g.fillStyle = lg;
        g.beginPath(); g.arc(tw.x, tw.y - 56, 95 + W.beacon * 90, 0, TAU); g.fill();
        g.fillStyle = mixCol('#9c7b50', '#fff8d4', W.beacon);
        g.fillRect(tw.x - 16, tw.y - 68, 32, 22);

        // Homing swallow swooping along arc from left sky -> landing perched on tower ledge!
        const bt = ease.inOut(W.birdT);
        const bx = lerp(740, tw.x - 52, bt);
        const by = lerp(240, tw.y + 76, bt) - Math.sin(bt * Math.PI) * 75;
        const flap = bt > 0.96 ? 0 : (ctx.flags.reduceMotion ? 5 : Math.sin(clock * 0.015) * 14);
        g.strokeStyle = '#181424';
        g.lineWidth = 4.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bx - 24, by - flap);
        g.quadraticCurveTo(bx - 6, by - 10, bx, by);
        g.quadraticCurveTo(bx + 8, by - 10, bx + 24, by - flap);
        g.stroke();

        // Extra homing swallows in finale
        for (const b of W.extraBirds) {
          const u = clamp(b.t);
          const x = lerp(b.x0, tw.x - 40, u);
          const y = lerp(b.y0, tw.y + 68, u) - Math.sin(u * Math.PI) * 55;
          const fl = Math.sin(clock * 0.016 + b.ph) * 9;
          g.strokeStyle = `rgba(255,240,200,${(b.t > 1 ? 1 - (b.t - 1) / 0.2 : 0.85).toFixed(3)})`;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(x - 16, y - fl); g.quadraticCurveTo(x, y - 6, x + 16, y - fl);
          g.stroke();
        }
        g.restore();
      }

      surroundings.finish(ctx);

      // sGlyph: Seal "至 (bird diving to ground) + 刂" -> Kaishu "到"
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
            inkColor: '#fff5e0',
            ghostColor: 'rgba(255,228,158,0.24)',
          });
          g.restore();
        }
        g.restore();
      }

      // sWords card
      if (W.wordIdx >= 0 && W.wordFade > 0.01) {
        const wp = layout.wordPos;
        const words = [
          { word: '到达', sub: '长途跋涉后稳稳抵达目的地', badge: '抵达' },
          { word: '到处', sub: '走过山川海湾的每一个角落', badge: '遍及' },
          { word: '看到', sub: '目光穿过晚霞清晰望见', badge: '成果' },
        ];
        const item = words[W.wordIdx];
        if (item) {
          g.save();
          g.globalAlpha = W.wordFade;
          const cw = portrait ? 520 : 620;
          const ch = portrait ? 250 : 230;
          ctx.placeWordCard(g, wp, cw, ch);
          g.fillStyle = 'rgba(34,22,42,0.9)';
          g.strokeStyle = 'rgba(255,228,158,0.68)';
          g.lineWidth = 2.5;
          g.beginPath();
          if (g.roundRect) g.roundRect(-cw / 2, -ch / 2, cw, ch, 18);
          else g.rect(-cw / 2, -ch / 2, cw, ch);
          g.fill(); g.stroke();

          g.fillStyle = '#b84030';
          g.fillRect(-cw / 2 + 26, -ch / 2 + 24, 72, 34);
          g.fillStyle = '#fff5e0';
          g.font = '600 20px "Kaiti SC","STKaiti","KaiTi",serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(item.badge, -cw / 2 + 62, -ch / 2 + 42);

          g.fillStyle = '#fff5e0';
          g.font = '600 84px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.word, 0, -4);
          g.fillStyle = '#ffe49e';
          g.font = '400 28px "Kaiti SC","STKaiti","KaiTi",serif';
          g.fillText(item.sub, 0, 68);
          g.restore();
        }
      }

      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(24,16,32,${(0.56 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sOpen',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.022, 480);
          await ctx.caption('初见', '珊瑚晚霞落向海湾，一只远行的小燕子正在寻找回家的方向。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sBeacon',
        label: '点灯',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('beacon', 800, tk));
          ctx.mode('interact');
          ctx.hint('点亮海崖灯塔');
          let done = false;
          const finish = () => { done = true; };
          ctx.action('点亮海崖灯塔', finish);
          this.onPointer = (c, ev) => {
            if (ev.type === 'down') {
              c.sound.bell(c.sound.NOTE.G4, 0.1);
              finish();
            }
          };
          await ctx.caption('点灯', '点亮崖顶温暖的灯塔，为小燕子照出归巢的路。', tk, 120);
          while (!done) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO) done = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          await ctx.tween(750 * ctx.flags.motionScale, t => {
            ctx.state.beacon = lerp(0.08, 1, ease.out(t));
          }, tk);
        },
      },
      {
        id: 'sArrive',
        label: '归巢',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('arrive', 850, tk));
          ctx.sound.pluck(ctx.sound.NOTE.E5, 0.1, 1.4);
          await ctx.tween(950 * ctx.flags.motionScale, t => {
            ctx.state.birdT = t;
          }, tk);
          await ctx.caption('归巢', '光束划过海面，小燕子俯冲掠过晚霞，稳稳落到暖灯旁。', tk);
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
          await ctx.caption('成字', '左边至字原象飞鸟落地，右边立刀表音，合成稳稳抵达的“到”。', tk);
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
            '到达：长途跋涉后稳稳抵达目的地。',
            '到处：走过山川海湾的每一个角落。',
            '看到：目光穿过晚霞清晰望见。',
          ];
          for (let i = 0; i < rows.length; i++) {
            ctx.state.wordIdx = i;
            ctx.sound.pluck(RT.PENTA[(i + 3) % RT.PENTA.length], 0.09, 1.2);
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
          ctx.hint('轻点晚霞，唤来更多归巢小燕子');
          this.onPointer = (c, ev) => {
            if (ev.type !== 'down') return;
            c.state.extraBirds.push({ x0: ev.world.x, y0: ev.world.y, t: 0, ph: c.rand() * TAU });
            c.sound.pluck(RT.PENTA[Math.floor(c.rand() * 6) + 2], 0.08, 1.1);
          };
          await ctx.caption('余韵', '心里有一盏灯指引方向，再远的路也能平安到达。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
