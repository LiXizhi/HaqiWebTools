// A2 & C3: Build/inline hanzi-runtime v2, sync legacy pages, enforce anti-drift (--check), and extract/check locales (--locale-check).
// Usage:
//   node scripts/hanzi_runtime_build.mjs --sync-legacy
//   node scripts/hanzi_runtime_build.mjs --build-stories
//   node scripts/hanzi_runtime_build.mjs --check
//   node scripts/hanzi_runtime_build.mjs --locale-check [--scan-all] [--report <file>]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { RUNTIME_VERSION, formatRuntimeTag, sha256Short } from '../hanzi/runtime/version.mjs';
import { PERF_BUDGET } from '../hanzi/runtime/perf.js';
import { parseLocaleFile } from '../js/locale_core.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hanziDir = path.join(root, 'hanzi');
const runtimeDir = path.join(hanziDir, 'runtime');
const storiesDir = path.join(hanziDir, 'stories');

const CORE_MODULE_ORDER = [
  'lifecycle.js',
  'layout.js',
  'writing.js',
  'audio.js',
  'perf.js',
  'runner.js',
];

export const RUNTIME_SHARED_UI_TEXTS = [
  '开始',
  '暂停',
  '继续',
  '静音',
  '开启声音',
  '重播',
  '看示范',
  '写字',
];

export function getCanonicalProtocolTag(baseDir = root) {
  const body = fs.readFileSync(path.join(baseDir, 'hanzi/runtime/protocol.js'), 'utf8');
  return formatRuntimeTag('runtime', body);
}

export function bundleCoreRuntime(baseDir = root) {
  const parts = [];
  for (const file of CORE_MODULE_ORDER) {
    let src = fs.readFileSync(path.join(baseDir, 'hanzi/runtime', file), 'utf8').replace(/\r\n/g, '\n');
    // Strip relative ESM imports/exports cleanly into single IIFE scope.
    src = src.replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '');
    src = src.replace(/^export\s+(?=(?:const|let|var|function|async\s+function|class)\b)/gm, '');
    parts.push(`/* --- runtime/${file} --- */\n${src.trim()}`);
  }
  const body = `// hanzi-runtime core@${RUNTIME_VERSION} (bundled inline, zero external deps)\nwindow.HanziRuntime = (() => {\n'use strict';\n${parts.join('\n\n')}\nreturn {\n  version: '${RUNTIME_VERSION}',\n  TAU, clamp, lerp, smooth, bump, ease, mulberry32, parseCol, mixCol, Cancelled,\n  readRuntimeFlags, createLifecycle, readSafeArea, createCamera,\n  DIFFICULTY_PRESETS, resolveDifficulty, densify, resamplePoly, mmahToLocal, prepareMedians,\n  BOARD_STYLES, drawWritingBoard, drawMmahGlyph, drawTraceGuide, drawCinnabarSeal, createStrokeTracer,\n  NOTE, PENTA, createSound, PERF_BUDGET, createPerfSampler, evaluateBudget, mountHanziStory,\n};\n})();`;
  return formatRuntimeTag('core', body);
}

const PROTOCOL_SCRIPT_RE = /<script(?:\s+data-haqi-runtime="[^"]*"(?:\s+data-haqi-sha256="[^"]*")?)?\s*>\s*\/\/ Haqi H5 protocol v1[\s\S]*?<\/script>/;

export function listFormalHanziPages(baseDir = root) {
  const dir = path.join(baseDir, 'hanzi');
  return fs.readdirSync(dir)
    .filter(f => /^hanzi_.*\.html$/.test(f) && f !== 'hanzi_index.html')
    .sort()
    .map(f => path.join(dir, f));
}

export function syncLegacyProtocol({ baseDir = root, dryRun = false } = {}) {
  const canonical = getCanonicalProtocolTag(baseDir);
  const pages = listFormalHanziPages(baseDir);
  const updated = [];
  const unchanged = [];
  const errors = [];

  for (const file of pages) {
    const raw = fs.readFileSync(file, 'utf8');
    const eol = raw.includes('\r\n') ? '\r\n' : '\n';
    const match = raw.match(PROTOCOL_SCRIPT_RE);
    if (!match) {
      errors.push(`${path.basename(file)}: missing Haqi H5 protocol script block`);
      continue;
    }
    const replacement = canonical.replace(/\n/g, eol);
    if (match[0] === replacement) {
      unchanged.push(path.basename(file));
      continue;
    }
    const next = raw.slice(0, match.index) + replacement + raw.slice(match.index + match[0].length);
    if (!dryRun) fs.writeFileSync(file, next, 'utf8');
    updated.push(path.basename(file));
  }
  return { total: pages.length, updated, unchanged, errors };
}

function escapeHtml(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function buildLicenseComment(baseDir, glyph) {
  const lic = JSON.parse(fs.readFileSync(path.join(baseDir, 'data/adventure/hanzi/licenses.json'), 'utf8'));
  const text = `Stroke data: Make Me a Hanzi / Arphic Technology (${glyph}).\nSource: ${lic.source}\n${lic.files.map(f => f.text).join('\n')}`;
  return `<!-- ${text.replaceAll('-->', '-- >')} -->`;
}

export function renderV2StoryHtml(storyModuleSource, storyMeta, { baseDir = root } = {}) {
  const chars = JSON.parse(fs.readFileSync(path.join(baseDir, 'hanzi/data/characters.json'), 'utf8'));
  const charEntry = chars.characters[storyMeta.glyph];
  if (!charEntry) throw new Error(`Character '${storyMeta.glyph}' not found in hanzi/data/characters.json`);

  const protocolTag = getCanonicalProtocolTag(baseDir);
  const coreTag = bundleCoreRuntime(baseDir);
  const licenseComment = buildLicenseComment(baseDir, storyMeta.glyph);

  const theme = {
    bg: '#0c1626',
    paper: '#f6efdd',
    accent: '#e9c684',
    accentHi: '#f8e7bd',
    cinnabar: '#c2402c',
    ink: '#1b1a20',
    ...(storyMeta.theme || {}),
  };

  const progressItems = (storyMeta.scenes || []).map(s => `<li>${escapeHtml(s.label || s.title || s.id)}</li>`).join('');
  const safeStrokeData = JSON.stringify({
    strokes: charEntry.strokes,
    medians: charEntry.medians,
    strokeNames: storyMeta.writing?.strokeNames || charEntry.strokeNames,
    pinyin: storyMeta.pinyin || charEntry.pinyin,
    polyphones: charEntry.polyphones || [],
    audio: storyMeta.audio?.pronunciationUrl || charEntry.audio || '',
  }).replaceAll('<', '\\u003c');

  // Inline story module source: strip ESM imports/exports cleanly into classic IIFE scope
  const inlineStory = storyModuleSource
    .replace(/\r\n/g, '\n')
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\s*$/gm, '')
    .replace(/^export\s+default\s+/m, 'const STORY_DEF = ')
    .replace(/^export\s+(?=(?:const|let|var|function|async\s+function|class)\b)/gm, '');

  const sourceHash = sha256Short(storyModuleSource.replace(/\r\n/g, '\n'));

  return `<!doctype html>
<!-- Built by scripts/hanzi_runtime_build.mjs (runtime@${RUNTIME_VERSION}, story@${sourceHash}). Edit hanzi/stories/story_${storyMeta.id}.mjs. -->
${licenseComment}
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="${escapeHtml(theme.bg)}">
<title>${escapeHtml(storyMeta.glyph)} ${escapeHtml(storyMeta.pinyin || charEntry.pinyin)} · ${escapeHtml(storyMeta.title)}</title>
<link rel="icon" href="data:,">
<style>
:root{--bg:${theme.bg};--paper:${theme.paper};--accent:${theme.accent};--accent-hi:${theme.accentHi};--cinnabar:${theme.cinnabar};--ink:${theme.ink};--kai:"Kaiti SC","STKaiti","KaiTi","BiauKai","Songti SC","SimSun",serif;--serif:"Songti SC","STSong","Noto Serif CJK SC","SimSun",serif}
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;background:var(--bg);color:var(--paper);font-family:var(--serif);-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;touch-action:manipulation}
button:focus-visible,canvas:focus-visible{outline:2px solid var(--accent-hi);outline-offset:3px}
[hidden]{display:none!important}
#stage{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}
body.interact #stage,body.play #stage{cursor:pointer}
body.trace #stage{cursor:crosshair}
#brand{position:fixed;left:max(16px,env(safe-area-inset-left));top:max(14px,env(safe-area-inset-top));display:flex;align-items:center;gap:9px;z-index:8;pointer-events:none;font-family:var(--kai);font-size:15px;letter-spacing:.22em;color:var(--paper);text-shadow:0 1px 10px rgba(0,0,0,.7)}
#brand .seal{background:var(--cinnabar);color:#fff6e8;border-radius:3px;padding:4px 6px 3px;font-size:15px;line-height:1;letter-spacing:0}
#progress{position:fixed;top:max(16px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;list-style:none;margin:0;padding:0;gap:clamp(8px,1.8vw,20px);z-index:10;opacity:0;transition:opacity .6s;pointer-events:none}
#progress::before{content:"";position:absolute;top:3px;left:12px;right:12px;height:1px;background:rgba(233,198,132,.28)}
body.started #progress{opacity:1}
#progress li{position:relative;font-family:var(--kai);font-size:13px;letter-spacing:.08em;padding-top:12px;color:rgba(244,236,217,.58);white-space:nowrap}
#progress li::before{content:"";position:absolute;top:0;left:50%;width:7px;height:7px;margin-left:-3.5px;border-radius:50%;background:rgba(233,198,132,.34)}
#progress li.done{color:var(--paper)}#progress li.done::before{background:var(--accent)}
#progress li.on{color:var(--accent-hi);font-weight:600}#progress li.on::before{background:var(--accent-hi);transform:scale(1.45)}
#controls{position:fixed;right:max(14px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));display:flex;gap:8px;z-index:12;opacity:0;pointer-events:none;transition:opacity .5s}
body.started #controls{opacity:1;pointer-events:auto}
#controls button{font-family:var(--kai);font-size:14px;letter-spacing:.14em;color:var(--paper);background:rgba(14,24,38,.78);border:1px solid rgba(233,198,132,.46);border-radius:4px;padding:6px 11px}
#hint{position:fixed;left:16px;right:16px;margin:0 auto;width:fit-content;max-width:calc(100vw - 32px);top:max(58px,calc(env(safe-area-inset-top) + 46px));text-align:center;color:#fff4dd;opacity:0;transition:opacity .35s;pointer-events:none;z-index:9;padding:7px 18px 8px;border:1px solid rgba(233,198,132,.55);border-radius:22px;background:rgba(12,22,38,.88)}
#hint span{font-family:var(--kai);font-size:clamp(14px,2vh,18px);letter-spacing:.08em}
#hint.on{opacity:1}
#caption{position:fixed;left:50%;bottom:max(12px,env(safe-area-inset-bottom));transform:translate(-50%,10px);width:min(860px,calc(100vw - 24px));text-align:center;opacity:0;transition:opacity .45s,transform .55s;pointer-events:none;z-index:7;padding:16px 22px 12px;border-radius:16px;background:radial-gradient(ellipse at center,rgba(9,17,29,.9) 46%,rgba(9,17,29,0) 78%)}
#caption.on{opacity:1;transform:translate(-50%,0)}
#capTitle{margin:0 0 6px;font-weight:400;font-family:var(--kai);font-size:clamp(14px,2vh,18px);letter-spacing:.35em;color:var(--accent)}
#capText{margin:0;font-family:var(--kai);font-size:clamp(18px,calc(.95vw + 1.5vh),26px);line-height:1.62;color:var(--paper);text-shadow:0 1px 10px rgba(0,0,0,.85)}
.haqi-sub-trans{display:block;margin-top:4px;font-family:Georgia,"Times New Roman",system-ui,sans-serif;font-size:clamp(13px,1.7vh,16px);line-height:1.45;color:#cdd9e4}
.actions{display:flex;justify-content:center;gap:12px;margin-top:10px}
.actions button{pointer-events:auto;font-family:var(--kai);letter-spacing:.18em;border-radius:4px}
#action{font-size:16px;padding:8px 20px;color:#fff6e6;border:1px solid var(--accent);background:linear-gradient(180deg,#a4632a,#5e3312)}
#demo{font-size:15px;padding:7px 16px;color:var(--ink);background:rgba(250,245,233,.94);border:1px solid rgba(138,74,28,.45)}
#note{position:fixed;left:max(16px,env(safe-area-inset-left));bottom:max(10px,env(safe-area-inset-bottom));font-size:11px;color:rgba(214,206,186,.68);z-index:4;pointer-events:none;max-width:48vw}
#intro{position:fixed;inset:0;z-index:20;pointer-events:none;transition:opacity .8s,transform .8s}
#intro.off{opacity:0;transform:scale(1.03)}#intro.off *{pointer-events:none!important}
.introTop,.introBottom{position:absolute;left:0;right:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 20px}
.introTop{top:max(20px,env(safe-area-inset-top))}.introBottom{bottom:max(18px,env(safe-area-inset-bottom));gap:7px}
.tag{display:flex;align-items:center;gap:12px;font-family:var(--kai);font-size:clamp(14px,2vh,18px);letter-spacing:.28em;color:var(--accent)}
.tag i{display:block;width:clamp(24px,5vw,56px);height:1px;background:currentColor;opacity:.6}
.pinyin{font-family:Georgia,"Times New Roman",serif;font-style:italic;font-size:clamp(28px,4.8vh,44px);line-height:1.05;color:var(--accent-hi)}
.mean{font-family:var(--kai);font-size:clamp(17px,2.4vh,22px);letter-spacing:.2em;color:var(--paper)}
.sub{font-family:var(--kai);font-size:clamp(14px,1.9vh,17px);color:#d5dae2;margin:2px 0 0;line-height:1.6}
.btn-main{pointer-events:auto;margin-top:8px;font-family:var(--kai);font-size:clamp(18px,2.4vh,21px);letter-spacing:.35em;padding:10px 26px 10px 32px;color:#fff7ea;background:linear-gradient(180deg,#b06c2c,#5b3111);border:1px solid var(--accent);border-radius:4px}
.meta{font-size:12px;color:#a9b4c2;margin:2px 0 0}
body.portrait #brand,body.portrait #note{display:none}
body.portrait #controls{top:max(56px,calc(env(safe-area-inset-top) + 46px))}
body.portrait #hint{top:max(102px,calc(env(safe-area-inset-top) + 92px))}
body.portrait #progress li{font-size:11px}
@media (max-height:560px){.sub,.meta,#note{display:none}#caption{padding:8px 14px 6px}}
@media (prefers-reduced-motion:reduce){#intro,#caption,#hint{transition-duration:.25s}}
${storyMeta.css || ''}
</style>
${protocolTag}
</head>
<body>
<canvas id="stage" tabindex="0" role="img" aria-label="${escapeHtml(storyMeta.ariaLabel || `${storyMeta.glyph}：${storyMeta.title}`)}"></canvas>
<div id="brand"><span class="seal">${escapeHtml(storyMeta.glyph)}</span>一字一画卷</div>
<ol id="progress" aria-label="故事进度">${progressItems}</ol>
<div id="controls">
  <button id="pause" type="button" aria-pressed="false">暂停</button>
  <button id="mute" type="button" aria-pressed="false">静音</button>
  <button id="replay" type="button">重播</button>
</div>
<div id="hint" role="status"></div>
<section id="caption" aria-live="polite" aria-atomic="true">
  <h2 id="capTitle"></h2>
  <p id="capText"></p>
  <div class="actions">
    <button id="action" type="button" hidden></button>
    <button id="demo" type="button" hidden>看示范</button>
  </div>
</section>
<div id="note">${escapeHtml(storyMeta.note || '古字形为艺术示意，描红笔顺依规范楷书。')}</div>
<div id="intro">
  <div class="introTop"><div class="tag"><i></i>${escapeHtml(storyMeta.tag || '汉字互动故事')}<i></i></div></div>
  <div class="introBottom">
    <div class="pinyin">${escapeHtml(storyMeta.pinyin || charEntry.pinyin)}</div>
    <div class="mean">${escapeHtml(storyMeta.glyph)} · ${escapeHtml(storyMeta.title)}</div>
    <p class="sub">${escapeHtml(storyMeta.subtitle || '')}</p>
    <button id="start" class="btn-main" type="button">开始</button>
    <p class="meta">${escapeHtml(storyMeta.meta || '规范笔顺描红 · 建议开启声音')}</p>
  </div>
</div>
${coreTag}
<script>
(() => {
'use strict';
const CHAR_DATA = ${safeStrokeData};
${inlineStory}
const story = typeof STORY_DEF === 'function' ? STORY_DEF(window.HanziRuntime, CHAR_DATA) : STORY_DEF;
story.writing = {
  board: 'xuan',
  ...story.writing,
  strokes: story.writing?.strokes || CHAR_DATA.strokes,
  medians: story.writing?.medians || CHAR_DATA.medians,
  strokeNames: story.writing?.strokeNames || CHAR_DATA.strokeNames,
};
story.audio = {
  ...story.audio,
  pronunciationUrl: story.audio?.pronunciationUrl || CHAR_DATA.audio || '',
};
window.HanziRuntime.mountHanziStory(story);
})();
</script>
</body>
</html>
`;
}

export async function listV2StoryModules(baseDir = root) {
  const dir = path.join(baseDir, 'hanzi/stories');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => /^story_[a-z0-9_]+\.mjs$/i.test(f))
    .sort()
    .map(f => path.join(dir, f));
}

export async function buildV2Stories({ baseDir = root, checkOnly = false } = {}) {
  const modules = await listV2StoryModules(baseDir);
  const results = [];
  const errors = [];
  for (const modPath of modules) {
    const source = fs.readFileSync(modPath, 'utf8');
    const mod = await import(pathToFileURL(modPath).href);
    const meta = typeof mod.default === 'function' ? mod.meta || mod.default({}, { strokes: [], medians: [], strokeNames: [], pinyin: '' }) : mod.default;
    const html = renderV2StoryHtml(source, meta, { baseDir });
    const relOut = meta.output || `hanzi/stories/built/hanzi_${meta.id}.html`;
    const outPath = path.resolve(baseDir, relOut);
    if (checkOnly) {
      if (!fs.existsSync(outPath) || fs.readFileSync(outPath, 'utf8').replace(/\r\n/g, '\n') !== html.replace(/\r\n/g, '\n')) {
        errors.push(`Stale v2 story build: ${relOut}`);
      }
      const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
      for (let i = 0; i < scripts.length; i++) {
        try {
          new vm.Script(scripts[i][1], { filename: `${relOut}#script${i}` });
        } catch (err) {
          errors.push(`${relOut}#script${i}: JS syntax error: ${err.message}`);
        }
      }
    } else {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, html, 'utf8');
    }
    results.push({ id: meta.id, glyph: meta.glyph, output: relOut, bytes: Buffer.byteLength(html, 'utf8') });
  }
  return { results, errors };
}

export async function checkAllPages({ baseDir = root } = {}) {
  const canonical = getCanonicalProtocolTag(baseDir).replace(/\r\n/g, '\n');
  const pages = listFormalHanziPages(baseDir);
  const failures = [];
  const warnings = [];

  for (const file of pages) {
    const name = path.basename(file);
    const raw = fs.readFileSync(file, 'utf8');
    const bytes = Buffer.byteLength(raw, 'utf8');
    const match = raw.match(PROTOCOL_SCRIPT_RE);
    if (!match) {
      failures.push(`${name}: missing runtime protocol script block`);
    } else if (match[0].replace(/\r\n/g, '\n') !== canonical) {
      failures.push(`${name}: runtime protocol block drifted from hanzi/runtime/protocol.js (runtime@${RUNTIME_VERSION})`);
    }
    if (/<script[^>]+src=/i.test(raw)) {
      failures.push(`${name}: external <script src=...> is forbidden in standalone single-file HTML`);
    }
    if (bytes > PERF_BUDGET.maxHtmlBytes) {
      failures.push(`${name}: ${(bytes / 1024).toFixed(1)}KB exceeds 150KB budget`);
    }
    const scripts = [...raw.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)];
    if (scripts.length < 2) {
      failures.push(`${name}: expected at least 2 inline <script> blocks`);
    } else {
      for (let i = 0; i < scripts.length; i++) {
        try {
          new vm.Script(scripts[i][1].replace(/^\s*import\s+[^\n]+/gm, ''), { filename: `${name}#script${i}` });
        } catch (err) {
          failures.push(`${name}#script${i}: JS syntax error: ${err.message}`);
        }
      }
    }
  }

  const v2Check = await buildV2Stories({ baseDir, checkOnly: true });
  failures.push(...v2Check.errors);

  return {
    ok: failures.length === 0,
    version: RUNTIME_VERSION,
    pagesChecked: pages.length,
    v2StoriesChecked: v2Check.results.length,
    failures,
    warnings,
  };
}

export async function extractAndCheckLocales({ baseDir = root, scanAll = false } = {}) {
  const localeDir = path.join(baseDir, 'data/adventure/locale');
  const languages = ['en', 'ja', 'ko'];
  const tables = Object.fromEntries(
    languages.map(lang => [lang, parseLocaleFile(fs.readFileSync(path.join(localeDir, `${lang}.txt`), 'utf8'))])
  );

  const collected = new Map(); // text -> Set<source>
  const addText = (text, src) => {
    const s = typeof text === 'string' ? text.trim() : '';
    if (!s || !/[\u4e00-\u9fff]/.test(s)) return;
    if (!collected.has(s)) collected.set(s, new Set());
    collected.get(s).add(src);
  };

  for (const t of RUNTIME_SHARED_UI_TEXTS) addText(t, 'hanzi/runtime');

  const modules = await listV2StoryModules(baseDir);
  for (const modPath of modules) {
    const rel = path.relative(baseDir, modPath).replace(/\\/g, '/');
    const mod = await import(pathToFileURL(modPath).href);
    const meta = typeof mod.default === 'function' ? mod.meta || mod.default({}, { strokes: [], medians: [], strokeNames: [], pinyin: '' }) : mod.default;
    const rawTexts = Array.isArray(meta.texts)
      ? meta.texts
      : (meta.texts && typeof meta.texts === 'object' ? Object.values(meta.texts).flat() : []);
    for (const t of rawTexts) addText(t, rel);
    for (const sc of meta.scenes || []) {
      addText(sc.label || sc.title, rel);
    }
    const n = (meta.writing?.strokeNames || []).length;
    for (let i = 1; i <= n; i++) addText(`第 ${i} 笔，共 ${n} 笔。`, rel);
  }

  if (scanAll) {
    for (const file of listFormalHanziPages(baseDir)) {
      const rel = path.relative(baseDir, file).replace(/\\/g, '/');
      const html = fs.readFileSync(file, 'utf8');
      for (const m of html.matchAll(/caption\s*\(\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]/g)) {
        addText(m[1], rel);
        addText(m[2], rel);
      }
    }
  }

  const missing = { en: [], ja: [], ko: [] };
  for (const [text, sources] of collected) {
    for (const lang of languages) {
      if (!Object.hasOwn(tables[lang], text)) {
        missing[lang].push({ text, sources: [...sources] });
      }
    }
  }
  const ok = languages.every(l => missing[l].length === 0);
  return {
    ok,
    totalTexts: collected.size,
    missingCounts: Object.fromEntries(languages.map(l => [l, missing[l].length])),
    missing,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = flag => (args.includes(flag) ? args[args.indexOf(flag) + 1] : '');
  const doSync = args.includes('--sync-legacy');
  const doBuild = args.includes('--build-stories');
  const doCheck = args.includes('--check');
  const doLocale = args.includes('--locale-check');
  const scanAll = args.includes('--scan-all');

  if (!doSync && !doBuild && !doCheck && !doLocale) {
    console.log('Usage: node scripts/hanzi_runtime_build.mjs [--sync-legacy] [--build-stories] [--check] [--locale-check]');
    process.exit(0);
  }

  if (doSync) {
    const res = syncLegacyProtocol({ dryRun: args.includes('--dry-run') });
    console.log(`Synced legacy pages (runtime@${RUNTIME_VERSION}): ${res.updated.length} updated, ${res.unchanged.length} unchanged, ${res.errors.length} errors.`);
    if (res.errors.length) {
      console.error(res.errors.join('\n'));
      process.exitCode = 1;
    }
  }
  if (doBuild) {
    const res = await buildV2Stories();
    console.log(`Built ${res.results.length} v2 stories:`, res.results);
  }
  if (doCheck) {
    const res = await checkAllPages();
    console.log(JSON.stringify(res, null, 2));
    if (!res.ok) process.exitCode = 1;
  }
  if (doLocale) {
    const res = await extractAndCheckLocales({ scanAll });
    const reportPath = opt('--report');
    if (reportPath) {
      const full = path.resolve(reportPath);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, JSON.stringify(res, null, 2) + '\n', 'utf8');
    }
    console.log(JSON.stringify({ ok: res.ok, totalTexts: res.totalTexts, missingCounts: res.missingCounts }, null, 2));
    if (!res.ok) {
      for (const [lang, rows] of Object.entries(res.missing)) {
        if (rows.length) console.error(`[${lang}] missing (${rows.length}):`, rows.slice(0, 10).map(r => r.text));
      }
      process.exitCode = 1;
    }
  }
}
