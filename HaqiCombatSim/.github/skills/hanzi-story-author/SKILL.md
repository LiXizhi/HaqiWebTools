---
name: hanzi-story-author
description: Author, build, verify, and review standalone Hanzi interactive story HTML pages on top of hanzi-runtime v2. Use when creating a new Hanzi story character, updating the shared hanzi-runtime, checking stroke-order/locale compliance, or running universal browser QA and visual contact sheets.
---

# Hanzi Story Authoring & Verification Skill (`hanzi-runtime` v2)

This skill encodes the production standard for creating 600+ standalone Hanzi interactive stories aligned with the craft bar of 《孙》《光》《传》 while sharing only the engineering runtime (`hanzi/runtime/`).

> Core principle: **Share engineering, never share template visuals.** Every character must have its own visual world, palette, lighting, material, and bespoke interaction. The built output is always a zero-external-dependency standalone single-file HTML (except Keepwork CDN Three.js when 3D genuinely serves the character's meaning).

---

## Step 1: Design Card First (Mandatory)

1. Read the [visual design and acceptance standard](../../../hanzi/docs/animation-design-standard.md). Pick a [scene](../../../hanzi/docs/animation-visuals.webp) and a [gesture](../../../hanzi/docs/animation-motion.webp) to study. Describe the lighting, material response or movement you are borrowing. Give the new character its own subject and setting.
2. Copy [design-card-template.md](../../../hanzi/docs/design-card-template.md) to the character's design file, e.g. `hanzi/docs/top064_qu.md`. Update the existing card for revisions. Work through design, implementation and review one character at a time.
3. Fill the design sections before implementation and the verification record after testing.
   - **Etymology vs. teaching boundary**: separate verified oracle/bronze/seal facts from modern visual associations. Never fabricate etymology.
   - **Phono-semantic characters (形声字)**: use **形旁造境 + 声旁点题** (build the world from the semantic radical, cue pronunciation cleanly from the phonetic component) rather than forcing contrived metaphors.
   - **8-color palette & material**: establish a distinct look from sibling characters.
   - **Dual camera framing**: plan both `LAYOUT_WIDE` (1440×900) and `LAYOUT_TALL` (390×844) explicitly.
   - **Interactive story arc** follows the calligraphic opening with `sOpen → sExplore → sChange → sGlyph → sWrite → sWords → sFinale`. Plan 1–3 minutes at normal speed, two connected gestures, a visible source for each stroke, three contextual words and a replayable ending. Preserve mouse, touch and keyboard paths through the story.
   - **Visible evidence** includes the state before each gesture, the decisive contact and the settled result. Check that the action reads with captions hidden. Keep essential distinctions between historical evidence and teaching imagery in the caption, since the note may be hidden in portrait.

---

## Step 2: Verify Character Data (Strokes, GB Stroke Order, Names, Pronunciation)

1. Check whether the character exists in `hanzi/data/characters.json`.
   Check stroke names, order and pronunciation against the underlying references even for existing entries. Generated names and an empty pronunciation can pass consistency checks.
2. If importing new characters from pinned Make Me a Hanzi (`bddc96d41bef78427ed0e034e9f7e31d71fd1b92`):
   - Add verified Chinese stroke names to `hanzi/data/stroke_names.json`.
   - Verify stroke order against **《通用规范汉字笔顺规范》(GF 0023-2020)**. If Make Me a Hanzi differs, add a 0-based `order` permutation to `hanzi/data/stroke_order_overrides.json` with a short audit note.
   - Add pinyin and polyphone notes to `hanzi/data/pronunciation.json`.
   - Rebuild and validate:
     ```powershell
     node scripts/prepare_hanzi_data.mjs [--graphics path/to/graphics.txt --charlist path/to/chars.txt]
     node scripts/prepare_hanzi_data.mjs --check
     ```

---

## Step 3: Author the Story Module (`hanzi/stories/story_<id>.mjs`)

For two connected gestures, see [the seven-scene authoring notes](../../../hanzi/docs/runtime-v2-playback.md), [去](../../../hanzi/stories/story_qu.mjs) and [问](../../../hanzi/stories/story_wen_ask.mjs). Use `makeMeta` and `makeStory` from `scroll.mjs` when they fit. Keep moving elements out of `still` caches, map `lines` and `groups` in stroke order and check each word against its visible action. Reset local timing on chapter jumps and replay.

The following abbreviated example shows the lower-level interface for custom stories. Implement the full arc described in Step 1.

Create `hanzi/stories/story_<id>.mjs` exporting a default story factory or object matching the `hanzi-runtime` v2 contract:

```js
export const meta = {
  id: 'example',
  glyph: '山',
  pinyin: 'shān',
  title: '一句话标题',
  subtitle: '简短自然的一句话副题',
  tag: '汉字互动故事',
  note: '古字形为艺术示意，描红笔顺依规范楷书。',
  output: 'hanzi/hanzi_example.html', // or hanzi/stories/dist/... for pilots
  theme: { bg: '#0c1626', paper: '#f6efdd', accent: '#e9c684', accentHi: '#f8e7bd', cinnabar: '#c2402c', ink: '#1b1a20' },
  scenes: [{ id: 'sOpen', label: '初见' }, { id: 'sWrite', label: '写字' }, { id: 'sFinale', label: '余韵' }],
  writing: { scene: 'sWrite', board: 'xuan' }, // boards: 'xuan' | 'bamboo' | 'silk' | 'stone'
  texts: [ /* All Chinese subtitles & dynamic UI strings for locale extraction */ ],
};

export default function createStory(RT, CHAR_DATA) {
  return {
    ...meta,
    seed: 20261201,
    layout: {
      wide: { gl: { cx: 1200, cy: 470, s: 3.4 } },
      tall: { gl: { cx: 1200, cy: 560, s: 4.3 } },
      viewsWide: { intro: { x: 1200, y: 500, z: 1 } },
      viewsTall: { intro: { x: 1200, y: 540, z: 1 } },
    },
    createState() { return { /* bespoke scene state */ }; },
    reset(ctx) { /* reset all custom scene state cleanly for replay */ },
    update(ctx, dt) { /* world animation */ },
    draw(ctx, clock) { /* bespoke Canvas 2D / 3D art */ },
    scenes: [
      { id: 'sOpen', label: '初见', async enter(ctx, tk) { /* ... */ } },
      { id: 'sWrite', label: '写字' }, // handled automatically by ctx.runWritingScene
      { id: 'sFinale', label: '余韵', async enter(ctx, tk) { /* ... */ } },
    ],
  };
}
```

### Runtime Rules
- **Never** call `window.parent.postMessage`, `haqiHanziWritten()`, or `haqiHanziComplete()` directly inside a v2 story module — `runner.js` dispatches them at the exact verified lifecycle points.
- **Never** use `Math.random()`, `fetch()`, or third-party CDNs. Use `ctx.rand()` (`mulberry32`) for deterministic visuals.
- **Respect** `ctx.flags.reduceMotion`, `ctx.flags.AUTO`, `ctx.flags.FAST`, and `ctx.portrait`.
- **Keep** every user-visible Chinese string inside `texts` so `--locale-check` can verify `en.txt` / `ja.txt` / `ko.txt`.

---

## Step 4: Build, Anti-Drift Check & Locale Check

```powershell
# Build v2 story modules into standalone single-file HTML
node scripts/hanzi_runtime_build.mjs --build-stories

# Verify zero runtime drift across ALL formal pages + syntax + <=150KB budget
node scripts/hanzi_runtime_build.mjs --check

# Verify all v2 story texts exist in data/adventure/locale/en|ja|ko.txt
node scripts/hanzi_runtime_build.mjs --locale-check
```

If updating `hanzi/runtime/protocol.js`, sync all legacy pages and re-check:
```powershell
node scripts/hanzi_runtime_build.mjs --sync-legacy
node scripts/hanzi_runtime_build.mjs --check
```

---

## Step 5: Universal Browser QA & 10-Second Visual Contact Sheet Review

Run headless browser acceptance across desktop (`1440×900`), mobile portrait (`390×844`), and mobile landscape (`844×390`):

```powershell
node scripts/verify_hanzi_all.mjs --page <id>
```

Check:
1. Open `tmp/hanzi-qa/report.json`. Check the entry for this page, console errors, unexpected requests, desktop pointer tracing, mobile autoplay, event order, replay and the 150 KiB page limit.
2. `tmp/hanzi-qa/sheets/hanzi_<id>_sheet.png` (or `tmp/hanzi-qa/index.html`): visually inspect all 6 panels (Intro, Story, Morph, Write, Finale, Portrait) in 10 seconds for composition, legibility, safe areas, and zero template feel.
3. At normal speed, compare the three frames for each gesture with the design card. Verify contact, occlusion, reaction, stroke origins, all three word scenes and continuity into the finale. Check tablet, rotation, touch, real translations, muted playback and reduced motion. Record evidence and untested cases in the card. Measure performance separately from accelerated QA.

---

## Step 6: Regression & Publishing

- Run `npm run test:battle` and `node --test tests/hanzi_runtime_v2.test.mjs tests/battle_hanzi_*.test.mjs`.
- Register the formal page in `hanzi/hanzi_index.html` and `js/hanzi/hanzi_story_animations.js` (and `data/adventure/dictionary/zh.json` if part of dictionary).
- Only upload to CDN when explicitly requested by the user, following `hanzi/AGENT.md` (upload character pages first, verify live CDN URL, upload `hanzi_index.html` last).
