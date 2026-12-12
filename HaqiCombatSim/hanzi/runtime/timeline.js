// Chapter selection is separate from the story clock. Previews never imply a completed lesson.
export const PLAY_MODES = ['story', 'review', 'glyph', 'write', 'auto'];

export function planScenes(scenes, writingId, mode, index = 0) {
  const list = scenes.slice(index);
  if (mode === 'write') return list.filter(sc => sc.id === writingId);
  if (mode === 'glyph') return list.filter(sc => sc.id === 'sGlyph');
  if (mode === 'review') return list.filter(sc => ['sGlyph', 'sWords', 'sFinale'].includes(sc.id));
  return list;
}

// Reconstruct the previous chapters' final artwork when jumping. Their actions, clocks,
// audio, subtitles and completion events must never run on the visible player.
export async function prepareChapter(scenes, target, writingId, ctx, tk) {
  const silent = () => {};
  const sound = { NOTE: ctx.sound.NOTE, PENTA: ctx.sound.PENTA,
    bell: silent, fire: silent, pluck: silent, stamp: silent, wind: silent, water: silent };
  let ticks = 0;
  const preview = {
    state: ctx.state, layout: ctx.layout, portrait: ctx.portrait,
    camera: ctx.camera, flags: { ...ctx.flags, AUTO: true }, sound, writeStage: {}, penTiming: ctx.penTiming,
    rand: ctx.rand, hint: silent, action: silent, mode: silent, caption: silent,
    captionDone: silent, speak: silent, progress: silent, showCaption: silent,
    bg: promise => promise, wait: silent, holdGlyph: silent,
    get clock() { return ticks * 50; },
    frame() {
      if (tk.dead) throw new Error('Cancelled chapter');
      if (++ticks > 500) throw new Error('Unresolved chapter before ' + target.id);
    },
    tween(ms, fn) { fn(1); },
    camTo(name) { return ctx.camera.camTo(name, 0, tk, preview.tween); },
  };
  for (const scene of scenes) {
    if (scene === target || tk.dead) return;
    if (scene.id === writingId) continue;
    // Do not install the skipped chapter's pointer handlers on the real scene.
    const copy = { ...scene };
    await copy.enter?.(preview, tk);
    if (!tk.dead) await copy.done?.(preview, tk);
  }
}
