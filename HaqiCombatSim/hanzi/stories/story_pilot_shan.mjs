// Pilot v2 story module demonstrating hanzi-runtime@2.0.0 declarative story contract (Section 3 & Phase 3/4 proof).
// Builds to hanzi/stories/built/hanzi_pilot_shan.html (isolated from existing hand-authored hanzi/hanzi_shan.html).

export const meta = {
  id: 'pilot_shan',
  glyph: '山',
  pinyin: 'shān',
  title: '云后的三座山',
  subtitle: '拨开晨雾，三座山峰慢慢露出来。',
  tag: '汉字故事 · Runtime v2 样板',
  meta: '三笔规范描红 · 横竖屏双机位 · 宣纸米字格',
  note: '画面是现代艺术联想；书写使用规范字形。',
  output: 'hanzi/stories/built/hanzi_pilot_shan.html',
  theme: {
    bg: '#10202b',
    paper: '#f6efdd',
    accent: '#9dd5c4',
    accentHi: '#d9f4ec',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
  },
  scenes: [
    { id: 'sMist', label: '初见' },
    { id: 'sPart', label: '寻找' },
    { id: 'sGlyph', label: '成字' },
    { id: 'sWrite', label: '写字' },
    { id: 'sFinale', label: '余韵' },
  ],
  writing: {
    scene: 'sWrite',
    board: 'xuan',
    strokeNames: ['竖', '竖折', '竖'],
    introCaption: '山一共三笔：先写中间高高的山峰，再写左边和右边。',
    doneCaption: '写好了！山，高山的山。',
  },
  texts: [
    '云后的三座山',
    '初见', '寻找', '变化', '成字', '写字', '余韵',
    '开始', '暂停', '继续', '静音', '开启声音', '重播', '看示范',
    '画面是现代艺术联想；书写使用规范字形。',
    '雾挡住了山路，远处是谁在招手？',
    '拨开山雾',
    '一座高峰，两边山峰，慢慢露出来。',
    '把高低的山峰，收进“山”字。',
    '看见山的样子，我们就认得回去的路。',
    '第 1 笔，共 3 笔。',
    '第 2 笔，共 3 笔。',
    '第 3 笔，共 3 笔。',
  ],
};

export default function createStory(RT) {
  const { lerp, clamp, ease, mixCol } = RT;
  return {
    ...meta,
    seed: 20261201,
    layout: {
      wide: { peaks: [[930, 620, 170], [1200, 620, 310], [1470, 620, 210]], gl: { cx: 1200, cy: 470, s: 3.3 } },
      tall: { peaks: [[990, 760, 170], [1200, 760, 320], [1410, 760, 210]], gl: { cx: 1200, cy: 560, s: 4.4 } },
      viewsWide: {
        intro: { x: 1200, y: 500, z: 1.0 },
        part: { x: 1200, y: 490, z: 1.08 },
        glyph: { x: 1200, y: 470, z: 1.06 },
        finale: { x: 1200, y: 480, z: 0.96 },
      },
      viewsTall: {
        intro: { x: 1200, y: 560, z: 1.0 },
        part: { x: 1200, y: 540, z: 1.06 },
        glyph: { x: 1200, y: 560, z: 1.05 },
        finale: { x: 1200, y: 540, z: 0.94 },
      },
    },
    createState() {
      return { mist: 1, dawn: 0.15, ridgeReveal: 0.15, veil: 0, birds: [] };
    },
    reset(ctx) {
      Object.assign(ctx.state, { mist: 1, dawn: 0.15, ridgeReveal: 0.15, veil: 0, birds: [] });
    },
    update(ctx, dt) {
      for (const b of ctx.state.birds) b.x += dt * 0.08;
    },
    draw(ctx, clock) {
      const { ctx: g, camera, state: W, layout } = ctx;
      // Sky gradient
      const sky = g.createLinearGradient(0, 0, 0, camera.sh);
      sky.addColorStop(0, mixCol('#0f1f2b', '#24516b', W.dawn));
      sky.addColorStop(1, mixCol('#182e3c', '#9dd5c4', W.dawn * 0.65));
      g.fillStyle = sky;
      g.fillRect(0, 0, camera.sw, camera.sh);

      // Mountain silhouettes in world space
      g.save();
      camera.setCam(g, 0.9);
      const peaks = layout.peaks || [[930, 620, 170], [1200, 620, 310], [1470, 620, 210]];
      g.fillStyle = mixCol('#142733', '#234c54', W.dawn);
      for (const [px, py, ph] of peaks) {
        const h = ph * clamp(W.ridgeReveal, 0.15, 1);
        g.beginPath();
        g.moveTo(px - 220, py + 240);
        g.lineTo(px, py - h);
        g.lineTo(px + 220, py + 240);
        g.closePath();
        g.fill();
      }
      // Mist ribbons
      if (W.mist > 0.02) {
        g.fillStyle = `rgba(232,244,240,${(0.32 * W.mist).toFixed(3)})`;
        for (let i = 0; i < 4; i++) {
          const drift = ctx.flags.reduceMotion ? 0 : Math.sin(clock * 0.0005 + i) * 35;
          g.beginPath();
          g.ellipse(1200 + drift + (i - 1.5) * 210, 440 + i * 52, 340, 48, 0, 0, Math.PI * 2);
          g.fill();
        }
      }
      g.restore();

      if (W.veil > 0.01) {
        camera.resetTransform(g);
        g.fillStyle = `rgba(12,24,32,${(0.55 * W.veil).toFixed(3)})`;
        g.fillRect(0, 0, camera.sw, camera.sh);
      }
    },
    scenes: [
      {
        id: 'sMist',
        label: '初见',
        async enter(ctx, tk) {
          ctx.sound.wind(1.2, 0.03, 620);
          await ctx.caption('初见', '雾挡住了山路，远处是谁在招手？', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sPart',
        label: '寻找',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('part', 900, tk));
          ctx.mode('interact');
          ctx.hint('拨开山雾');
          let cleared = false;
          const clear = () => { cleared = true; };
          ctx.action('拨开山雾', clear);
          this.onPointer = (c, ev) => { if (ev.type === 'down') clear(); };
          const t0 = ctx.clock;
          while (!cleared) {
            await ctx.frame(tk);
            if (ctx.flags.AUTO || ctx.clock - t0 > 6000) cleared = true;
          }
          ctx.action(null);
          ctx.hint(null);
          ctx.mode(null);
          ctx.sound.bell(ctx.sound.NOTE.G4, 0.09);
          await ctx.tween(1000 * ctx.flags.motionScale, t => {
            ctx.state.mist = 1 - t;
            ctx.state.dawn = lerp(0.15, 0.9, t);
            ctx.state.ridgeReveal = lerp(0.15, 1, ease.out(t));
          }, tk);
          await ctx.caption('变化', '一座高峰，两边山峰，慢慢露出来。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sGlyph',
        label: '成字',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('glyph', 900, tk));
          await ctx.tween(700 * ctx.flags.motionScale, t => {
            ctx.state.veil = t;
            ctx.writeStage.boardAlpha = t;
            ctx.writeStage.glyphAlpha = t;
            ctx.writeStage.ghostAlpha = t;
          }, tk);
          await ctx.caption('成字', '把高低的山峰，收进“山”字。', tk);
          await ctx.captionDone(tk);
        },
      },
      {
        id: 'sWrite',
        label: '写字',
      },
      {
        id: 'sFinale',
        label: '余韵',
        async enter(ctx, tk) {
          ctx.bg(ctx.camTo('finale', 1000, tk));
          await ctx.tween(800 * ctx.flags.motionScale, t => {
            ctx.state.veil = 1 - t;
            ctx.writeStage.boardAlpha = 1 - t;
            ctx.writeStage.glyphAlpha = 1 - t;
          }, tk);
          ctx.sound.bell(ctx.sound.NOTE.C5, 0.1);
          await ctx.caption('余韵', '看见山的样子，我们就认得回去的路。', tk);
          await ctx.captionDone(tk);
        },
      },
    ],
  };
}
