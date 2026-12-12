import { photography, solid, ramp } from './photography.mjs';

// Playback for two linked gestures. Each author supplies the painting, gesture
// tracks, and the pair of object / structure polylines for every brush stroke.
export function makeMeta(spec) {
  const { id, colors: [bg, accent, accentHi, cinnabar], board, title, subtitle,
    note, open, acts, history, structure, write, words, end, again } = spec;
  const scenes = ['sOpen', 'sExplore', 'sChange', 'sGlyph', 'sWrite', 'sWords', 'sFinale']
    .map((id, i) => ({ id, label: ['初见', acts[0][0], acts[1][0], '成字', '写字', '词意', '余韵'][i] }));
  const tag = '汉字互动故事', meta = '规范笔顺描红 · 建议开启声音', doneCaption = '写好了，读一读这个字。';
  return {
    ...spec, scenes, tag, meta, output: 'hanzi/hanzi_' + id + '.html',
    theme: { bg, accent, accentHi, cinnabar, paper: '#fff6df', ink: '#251d1a' },
    writing: { scene: 'sWrite', board, introCaption: write, doneCaption },
    texts: [tag, meta, title, spec.glyph + ' · ' + title, subtitle, note, open, '字形对照', '构形示意',
      ...acts.flatMap(row => row.slice(0, 3)),
      history, structure, write, doneCaption, ...words, end, again, ...scenes.map(s => s.label)],
  };
}

// Paths used by the author are in world units, with the origin on the subject.
export function brushes(g, paths) {
  function finish(fill, stroke, width, p) {
    if (fill) { g.fillStyle = fill; if (p) g.fill(p); else g.fill(); }
    if (stroke) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      if (p) g.stroke(p); else g.stroke();
    }
  }
  return {
    wash: (...args) => ramp(g, ...args),
    line(xy, stroke, width = 3) {
      g.beginPath();
      g.moveTo(xy[0], xy[1]);
      for (let i = 2; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
      finish(null, stroke, width);
    },
    oval(x, y, rx, ry, fill, angle = 0, stroke = null, width = 2) {
      g.beginPath();
      g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
      finish(solid(g, fill, x, y, rx * 2, ry * 2, true), stroke, width);
    },
    box(x, y, w, h, fill, r = 0, stroke = null, width = 2) {
      g.beginPath();
      if (r && g.roundRect) g.roundRect(x, y, w, h, r);
      else g.rect(x, y, w, h);
      finish(solid(g, fill, x, y, w, h, false), stroke, width);
    },
    path(d, fill, stroke = null, width = 3) {
      // Reuse static silhouettes. Several stories also pass animated path
      // strings, so never retain an unbounded history of frames.
      let shape = paths.get(d);
      if (!shape) {
        shape = new Path2D(d);
        if (paths.size < 128) paths.set(d, shape);
      }
      finish(fill, stroke, width, shape);
    },
    glow(x, y, r, color, alpha = 1) {
      const halo = g.createRadialGradient(x, y, 0, x, y, r);
      halo.addColorStop(0, color);
      halo.addColorStop(1, color + '00');
      g.save();
      g.globalAlpha *= alpha;
      g.fillStyle = halo;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
      g.restore();
    },
  };
}

export function makeStory(RT, data, meta, art) {
  const { bg, accent, accentHi, cinnabar, ink, paper } = meta.theme;
  const paths = data.strokes.map(d => typeof Path2D === 'function' ? new Path2D(d) : { d });
  const { denseMmah } = RT.prepareMedians(data.medians);
  const silhouettes = new Map();
  const optics = photography(RT, meta, layer => brushes(layer, silhouettes));
  const rows = art.lines.map(([from, to, color = accentHi, target = color]) => [from, to, color, target]);
  if (rows.length !== paths.length) throw new Error(meta.glyph + ' 的场景线条必须逐笔对应楷书');
  // Each digit marks a visual group in stroke order. A frame's closing
  // stroke can belong with its opening strokes, as in 因.
  if (meta.groups.length !== paths.length) throw new Error(meta.glyph + ' 的分组须包含每一笔');
  const groups = [...new Set(meta.groups)].map(key => paths.map((_, i) => Number(meta.groups[i] === key)));
  const createState = () => ({
    a: 0, b: 0, sealAlpha: 0, kaiAlpha: 0, kaiProg: paths.map(() => 0),
    veil: 0, comparison: 0, focus: -1, word: -1, opacity: 0, point: [0, 0], touched: -Infinity, finale: null,
  });
  const center = { cx: 1200, cy: 480 };
  const view = (y, z, x = 0) => ({ x: center.cx + x, y: center.cy + y, z });
  // Reframe each action around its own trajectory. Keep the camera,
  // pointer inverse transform, teaching guide and morph in the same space.
  const frame = (index, tall) => {
    const [x, y, u, v] = meta.acts[index][3];
    const shot = art.shots?.[index];
    if (shot && !tall) return view(shot[1],shot[2],shot[0]);
    const aimX = (x+u)*(tall ? .055 : .18), aimY = (y+v)*.09;
    const reachX = Math.max(Math.abs(x-aimX), Math.abs(u-aimX));
    const reachY = Math.max(Math.abs(y-aimY), Math.abs(v-aimY));
    // Leave room for both the object and the entire gesture. The camera
    // must never chase a finger that is already on the screen.
    const zoom = tall ? Math.min(1.16+index*.06, 328/(reachX+57)) :
      Math.min(1.30+index*.10, 440/(reachX+78), 289/(reachY+45));
    return view((tall ? 20 : 43) + aimY, Math.max(.96,zoom), aimX);
  };
  const scene = (index, enter) => ({ ...meta.scenes[index], enter });
  const gesture = index => scene(index + 1, async function (ctx, tk) {
    const [label, button, caption, [x, y, u, v], taps = 1] = meta.acts[index];
    const { cx, cy } = center;
    let beat = 0;
    if (!ctx.flags.reduceMotion) ctx.bg(ctx.camTo(index ? 'detail' : 'close', index ? 1560 : 1080, tk));
    await RT.createStoryDrag(ctx, tk, this, {
      key: index ? 'b' : 'a', label: button, caption: [label, caption],
      guide: () => [cx + x, cy + y, cx + u, cy + v],
      duration: art.durations?.[index] ?? 1150 / Math.sqrt(taps), step: 1 / taps,
      change(p) {
        // A full drag crosses the same beats as a sequence of taps.
        while (beat < taps && p > beat / taps) {
          const pitch = RT.PENTA[(meta.rank + beat) % 5 + 2];
          if (index) ctx.sound.bell(pitch, 0.09);
          else ctx.sound.pluck(pitch, 0.1, 1.2);
          beat++;
        }
      },
    });
    await ctx.captionDone(tk);
    await ctx.wait(ctx.flags.AUTO ? 680 : 540, tk);
  });

  // Open from the centre. Clip the ink to the sheet so it cannot appear
  // outside the moving rollers, including when there are several forms.
  function unroll(g, brush, width, height, p, reduced) {
    const half = width * (reduced ? 1 : 0.12 + 0.88 * RT.smooth(p / 0.74)) / 2;
    const y = height / 2;
    const sheet = g.createLinearGradient(0, -y, 0, y);
    for (const [pos, color] of [[0,'#dfbd86'],[.11,paper],[.7,'#fcedcd'],[1,'#e8c895']]) sheet.addColorStop(pos, color);
    brush.box(-half - 4, -y + 8, half * 2 + 8, height, '#09051455', 5);
    brush.box(-half, -y, half * 2, height, sheet, 2, accent, 2);
    for (const s of [-1, 1]) {
      brush.line([-half, s * (y-8), half, s * (y-8)], '#aa673975', 2);
      const x = s * half;
      brush.box(x - 6, -y - 14, 12, height + 28, '#643323', 4, accent, 2);
      brush.box(x - 9, -y, 18, height, '#b26934', 4, '#7a432b', 2);
      brush.line([x - 4, -y+3, x - 4, y-3], '#ffe2a6', 3);
      for (const end of [-1, 1]) brush.box(x - 10, end * (y - 3) - 3, 20, 6, accent, 2);
    }
    g.beginPath();
    g.rect(-half + 9, -y + 8, half * 2 - 18, height - 16);
    g.clip();
  }

  function draw(ctx, clock) {
    const { ctx: g, state: w, camera, layout: { gl }, flags } = ctx;
    const t = flags.reduceMotion ? 0 : clock / 1000;
    g.save();
    camera.resetTransform(g);
    g.fillStyle = bg;
    g.fillRect(0, 0, camera.sw, camera.sh);
    camera.setCam(g);
    g.translate(center.cx, center.cy);
    g.lineJoin = g.lineCap = 'round';
    const brush = brushes(g, silhouettes);
    g.save();
    const still = (key, paint, options) => optics.still(g, camera, key, paint, options);
    art.paint({ g, still, a: w.a, b: w.b, word: w.word, t, reduced: flags.reduceMotion, tall: ctx.portrait, point: w.point,
      opacity: w.opacity, finale: w.finale,
      pulse: RT.clamp(1 - (clock - w.touched) / 2000), ...brush });
    g.restore();

    const veil = Math.max(w.veil, w.opacity * 0.25);
    if (veil < .89) optics.expose(g, camera);
    if (veil > 0) {
      g.save();
      camera.resetTransform(g);
      g.globalAlpha = veil;
      const shade = g.createRadialGradient(camera.sw/2,camera.sh*.45,0,camera.sw/2,camera.sh*.45,Math.max(camera.sh*.65,camera.sw*.66));
      shade.addColorStop(0,bg);
      shade.addColorStop(.36,bg+'ee');
      shade.addColorStop(1,bg+'88');
      g.fillStyle = shade;
      g.fillRect(0, 0, camera.sw, camera.sh);
      g.restore();
    }
    // Label the hand-drawn diagram separately from the typeset characters.
    // Neither is presented as a facsimile of an inscription.
    if (w.comparison) {
      g.save();
      const forms = [...meta.compare];
      if (art.diagram) forms.unshift(null);
      const width = forms.length * 182 + 54;
      const fit = Math.min(1, (camera.sw - 34) / ((width + 20) * camera.cv.k));
      g.scale(fit, fit);
      g.globalAlpha = flags.reduceMotion ? w.comparison : RT.smooth(w.comparison * 4);
      unroll(g, brush, width, 234, w.comparison, flags.reduceMotion);
      g.font = '152px "Kaiti SC", KaiTi, SimSun, serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      forms.forEach((ch, i) => {
        const x = (i - (forms.length - 1) / 2) * 182;
        g.globalAlpha = flags.reduceMotion ? w.comparison : RT.smooth((w.comparison - 0.48) * 2 * forms.length - i);
        if (i) brush.line([x - 91, -86, x - 91, 86], '#ccb692', 2);
        if (!ch) {
          g.save();
          g.translate(x - 76, -76);
          g.scale(1.52, 1.52);
          brush.path(art.diagram, null, '#87451f', 5);
          g.restore();
          return;
        }
        g.fillStyle = ch === meta.glyph ? cinnabar : ink;
        g.fillText(ch, x, 5);
      });
      g.restore();
    }
    if (w.kaiAlpha) {
      g.save();
      g.globalAlpha = w.kaiAlpha * (1 - (ctx.writeStage?.boardAlpha || 0));
      g.scale(gl.s, gl.s);
      g.translate(-50, -50);
      const gold = g.createLinearGradient(0,890,140,0);
      gold.addColorStop(0, paper);
      gold.addColorStop(.6, accentHi);
      gold.addColorStop(1, accent);
      RT.drawMmahGlyph(g, paths, denseMmah, w.kaiProg, { inkColor: gold });
      if (w.focus >= 0 && w.focus < groups.length) {
        const i = Math.floor(w.focus);
        g.globalAlpha *= flags.reduceMotion ? 1 : Math.min(1, (w.focus - i) * 6, (i + 1 - w.focus) * 6);
        g.shadowColor = rows[groups[i].indexOf(1)][3];
        g.shadowBlur = 10;
        RT.drawMmahGlyph(g, paths, denseMmah, groups[i], { inkColor: accent });
      }
      g.restore();
    }
    if (w.word >= 0 && w.opacity) {
      const word = meta.words[w.word].split('：')[0];
      const width = Math.max(260, [...word].length * 72 + 92);
      g.save();
      ctx.placeWordCard(g, { x: center.cx, y: center.cy - (ctx.portrait ? 332 : 170) }, width, 120);
      g.globalAlpha = w.opacity;
      unroll(g, brush, width, 120, w.opacity, flags.reduceMotion);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = '600 64px "Kaiti SC", KaiTi, SimSun, serif';
      [...word].forEach((ch, i, chars) => {
        g.fillStyle = ch === meta.glyph ? cinnabar : ink;
        g.fillText(ch, (i - (chars.length - 1) / 2) * 72, 0);
      });
      g.restore();
    }
    g.restore();
  }
  return {
    ...meta, seed: 20261212 + meta.rank, createState, draw,
    reset(ctx) { Object.assign(ctx.state, createState()); },
    layout: {
      wide: { stage: center, gl: { ...center, s: 4.3 } },
      tall: { stage: center, gl: { ...center, s: 5.0 } },
      viewsWide: { intro: view(55, .99), approach: view(46,1.16), close: frame(0, false), detail: frame(1, false), glyph: view(42, 1.14), return: view(47, 1.14), finale: view(43,1.01) },
      viewsTall: { intro: view(40, .96), approach: view(35,1.05), close: frame(0, true), detail: frame(1, true), glyph: view(28, 1.10), return: view(31, 1.03), finale: view(30,.99) },
    },
    morphSource() { return { origin: [center.cx, center.cy], rows }; },
    scenes: [
      scene(0, async (ctx, tk) => {
        void ctx.speak();
        if (!ctx.flags.reduceMotion) ctx.bg(ctx.camTo('approach', 3100, tk));
        await ctx.caption('初见', meta.open, tk, 1440);
        await ctx.captionDone(tk);
      }),
      gesture(0), gesture(1),
      scene(3, async (ctx, tk) => {
        const w = ctx.state;
        if (!ctx.flags.reduceMotion) ctx.bg(ctx.camTo('glyph', 1750, tk));
        const label = art.diagram ? '构形示意' : meta.compare.length > 1 ? '字形对照' : '成字';
        await ctx.caption(label, meta.history, tk, 1200);
        if (meta.compare) {
          await ctx.tween(1320 * ctx.flags.motionScale, p => { w.comparison = p; w.veil = p * 0.45; }, tk, RT.ease.lin);
          await ctx.captionDone(tk);
          await ctx.tween(400, p => { w.comparison = 1 - p; w.veil = (1 - p) * 0.45; }, tk);
        }
        await ctx.captionDone(tk);
        await ctx.caption('成字', meta.structure, tk, 600);
        await ctx.tween(2350 * ctx.flags.motionScale, p => {
          w.veil = RT.smooth(p/.88) * 0.87;
          w.sealAlpha = p;
        }, tk, RT.ease.lin);
        await RT.formGlyph(ctx, tk);
        if (ctx.flags.reduceMotion) {
          w.focus = 0;
          await ctx.wait(2600, tk);
        } else {
          await ctx.tween(640 + groups.length * 610, t => { w.focus = t * groups.length; }, tk, t => t);
        }
        w.focus = -1;
      }),
      meta.scenes[4],
      scene(5, async (ctx, tk) => {
        const w = ctx.state, sheet = ctx.writeStage;
        if (!ctx.flags.reduceMotion) ctx.bg(ctx.camTo('return', 3250, tk));
        w.kaiAlpha = 0;
        const alpha = sheet.boardAlpha || 0;
        await ctx.tween(540, p => {
          sheet.boardAlpha = sheet.glyphAlpha = sheet.stampProgress = alpha * (1 - p);
          w.veil = 0.87 * (1 - p);
        }, tk);
        for (const [i, text] of meta.words.entries()) {
          w.word = i;
          ctx.sound.pluck(RT.PENTA[3 + i * 2], 0.08, 1.2);
          await ctx.tween(300, p => { w.opacity = p; }, tk);
          await ctx.caption('词意', text, tk, 1750);
          await ctx.captionDone(tk);
          await ctx.tween(260, p => { w.opacity = 1 - p; }, tk);
        }
        w.word = -1;
      }),
      scene(6, async function (ctx, tk) {
        ctx.state.finale = ctx.clock / 1000;
        if (!ctx.flags.reduceMotion) ctx.bg(ctx.camTo('finale', 3240, tk));
        const touch = (x, y) => {
          ctx.state.touched = ctx.clock;
          ctx.state.point = [x, y];
          ctx.sound.bell(RT.PENTA[Math.round(RT.clamp(0.5 + x / 720) * 8) + 1], 0.1);
        };
        ctx.mode('play');
        ctx.action(meta.again, () => touch(0, 0));
        this.onPointer = (c, ev) => {
          if (ev.type === 'down') touch(ev.world.x - center.cx, ev.world.y - center.cy);
        };
        await ctx.caption('余韵', meta.end, tk, 2900);
        await ctx.captionDone(tk);
      }),
    ],
  };
}
