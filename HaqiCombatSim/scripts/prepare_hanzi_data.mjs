// B2/B3/B4/B5: Compile verified character stroke, GB stroke-order overrides, stroke names, and pronunciation dataset.
// Usage:
//   node scripts/prepare_hanzi_data.mjs [--check] [--graphics <path/to/graphics.txt>] [--charlist <path/to/chars.txt>]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MMAH_COMMIT = 'bddc96d41bef78427ed0e034e9f7e31d71fd1b92';
const MMAH_SOURCE = `https://raw.githubusercontent.com/skishore/makemeahanzi/${MMAH_COMMIT}/graphics.txt`;

export function classifyMmahStroke(median) {
  if (!Array.isArray(median) || median.length < 2) return '点';
  const p0 = median[0];
  const p1 = median[median.length - 1];
  const dx = p1[0] - p0[0];
  const dy = p0[1] - p1[1]; // positive = downward in MMAH y-up coords
  const len = Math.hypot(dx, dy);
  let turns = 0, lastAngle = null;
  for (let i = 1; i < median.length; i++) {
    const a = Math.atan2(median[i - 1][1] - median[i][1], median[i][0] - median[i - 1][0]);
    if (lastAngle !== null) {
      let diff = Math.abs(a - lastAngle);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      if (diff > 0.95) turns++;
    }
    lastAngle = a;
  }
  if (len < 160 && dy > 0 && Math.abs(dx) < 180) return '点';
  if (turns >= 1) {
    const firstDx = median[1][0] - median[0][0];
    const firstDy = median[0][1] - median[1][1];
    if (Math.abs(firstDx) > Math.abs(firstDy) * 1.3) return dy > 100 ? '横折' : '横钩';
    if (firstDy > Math.abs(firstDx) * 1.3) return dx < -40 ? '竖钩' : '竖折';
    return '撇折';
  }
  if (dy < -40 && dx > 40) return '提';
  const ratio = Math.abs(dy) / (Math.abs(dx) + 1e-5);
  if (ratio < 0.35) return '横';
  if (ratio > 2.4) return '竖';
  return dx < 0 ? '撇' : '捺';
}

export function applyStrokeOrderOverride(entry, override) {
  if (!override || !Array.isArray(override.order)) return entry;
  const n = entry.strokes.length;
  if (override.order.length !== n) {
    throw new Error(`Stroke override length mismatch for ${entry.character}: expected ${n}, got ${override.order.length}`);
  }
  const seen = new Set(override.order);
  if (seen.size !== n || override.order.some(i => !Number.isInteger(i) || i < 0 || i >= n)) {
    throw new Error(`Invalid stroke override permutation for ${entry.character}`);
  }
  const identity = override.order.every((v, i) => v === i);
  if (identity) return entry;
  return {
    ...entry,
    strokes: override.order.map(i => entry.strokes[i]),
    medians: override.order.map(i => entry.medians[i]),
    orderOverridden: true,
  };
}

function extractInlineMmah(hanziDir) {
  const out = new Map();
  const files = fs.readdirSync(hanziDir).filter(f => /^hanzi_.*\.html$/.test(f) && f !== 'hanzi_index.html').sort();
  for (const f of files) {
    const html = fs.readFileSync(path.join(hanziDir, f), 'utf8');
    // Skip v2 built pages; their CHAR_DATA is already compiled from hanzi/data/characters.json.
    if (html.includes('Built by scripts/hanzi_runtime_build.mjs')) continue;
    const glyph = html.match(/<title>([\u3400-\u9fff])/)?.[1];
    if (!glyph) continue;
    // Pattern 1: const XXX = { strokes: [...], medians: [...] }
    const objMatches = [...html.matchAll(/const\s+([A-Z0-9_]+)\s*=\s*\{\s*(?:"strokes"|strokes)\s*:/g)];
    for (const m of objMatches) {
      let i = html.indexOf('{', m.index), depth = 0;
      for (; i < html.length; i++) {
        if (html[i] === '{') depth++;
        else if (html[i] === '}' && --depth === 0) { i++; break; }
      }
      try {
        const obj = JSON.parse(JSON.stringify(vm.runInNewContext(`(${html.slice(html.indexOf('{', m.index), i)})`)));
        if (Array.isArray(obj.strokes) && Array.isArray(obj.medians) && obj.strokes.length === obj.medians.length && obj.medians.length) {
          const ch = m[1].includes('TRAD') ? (glyph === '孙' ? '孫' : glyph === '传' ? '傳' : `${glyph}_trad`) : glyph;
          if (!out.has(ch)) out.set(ch, { character: ch, strokes: obj.strokes, medians: obj.medians, source: `hanzi/${f}` });
        }
      } catch {}
    }
    // Pattern 2: hanzi_you.html const STROKES = [{ d: "...", m: [[...]] }, ...]
    if (!out.has(glyph) && f === 'hanzi_you.html') {
      const m = html.match(/const STROKES = (\[[\s\S]*?\n\]);/);
      if (m) {
        try {
          const arr = JSON.parse(JSON.stringify(vm.runInNewContext(`(${m[1]})`)));
          if (Array.isArray(arr) && arr.every(s => typeof s.d === 'string' && Array.isArray(s.m))) {
            out.set(glyph, {
              character: glyph,
              strokes: arr.map(s => s.d),
              medians: arr.map(s => s.m),
              source: `hanzi/${f}`,
            });
          }
        } catch {}
      }
    }
    // Pattern 3: hanzi_wu.html G.kai = { outline: true, strokes: [{ d: "...", m: [[...]] }] }
    if (!out.has(glyph) && f === 'hanzi_wu.html') {
      const start = html.indexOf('kai: {');
      if (start >= 0) {
        let i = html.indexOf('{', start), depth = 0;
        for (; i < html.length; i++) {
          if (html[i] === '{') depth++;
          else if (html[i] === '}' && --depth === 0) { i++; break; }
        }
        try {
          const obj = JSON.parse(JSON.stringify(vm.runInNewContext(`(${html.slice(html.indexOf('{', start), i)})`)));
          if (Array.isArray(obj.strokes) && obj.strokes.every(s => typeof (s.d || s.o) === 'string' && Array.isArray(s.m))) {
            out.set(glyph, {
              character: glyph,
              strokes: obj.strokes.map(s => s.d || s.o),
              medians: obj.strokes.map(s => s.m),
              source: `hanzi/${f}`,
            });
          }
        } catch {}
      }
    }
  }
  return out;
}

export function buildCharacterDataset({ graphicsPath = '', charlistPath = '', baseDir = root } = {}) {
  const strokesJson = JSON.parse(fs.readFileSync(path.join(baseDir, 'data/adventure/hanzi/strokes.json'), 'utf8'));
  const dictJson = JSON.parse(fs.readFileSync(path.join(baseDir, 'data/adventure/dictionary/zh.json'), 'utf8'));
  const overridesJson = JSON.parse(fs.readFileSync(path.join(baseDir, 'hanzi/data/stroke_order_overrides.json'), 'utf8'));
  const namesJson = JSON.parse(fs.readFileSync(path.join(baseDir, 'hanzi/data/stroke_names.json'), 'utf8'));
  const pronJson = JSON.parse(fs.readFileSync(path.join(baseDir, 'hanzi/data/pronunciation.json'), 'utf8'));

  const pool = new Map();
  for (const [ch, obj] of Object.entries(strokesJson.characters || {})) {
    pool.set(ch, { character: ch, strokes: obj.strokes, medians: obj.medians, source: 'data/adventure/hanzi/strokes.json' });
  }
  for (const e of dictJson.entries || []) {
    if (e.strokes?.strokes?.length && e.strokes?.medians?.length && !pool.has(e.text)) {
      pool.set(e.text, { character: e.text, strokes: e.strokes.strokes, medians: e.strokes.medians, source: 'data/adventure/dictionary/zh.json' });
    }
  }
  for (const [ch, obj] of extractInlineMmah(path.join(baseDir, 'hanzi'))) {
    if (!pool.has(ch)) pool.set(ch, obj);
  }

  // Optional 600-character Make Me a Hanzi graphics.txt ingestion (defaults to offline cached mmah_top600.jsonl + mmah_extra.jsonl)
  const defaultTop600Mmah = path.join(baseDir, 'hanzi/data/mmah_top600.jsonl');
  const defaultExtraMmah = path.join(baseDir, 'hanzi/data/mmah_extra.jsonl');
  const mmahFiles = graphicsPath
    ? [graphicsPath]
    : [defaultTop600Mmah, defaultExtraMmah].filter(p => fs.existsSync(p));
  let targetChars = null;
  if (charlistPath) {
    const raw = fs.readFileSync(charlistPath, 'utf8');
    const list = charlistPath.endsWith('.json')
      ? JSON.parse(raw)
      : [...raw].filter(c => /[\u3400-\u9fff]/.test(c));
    targetChars = new Set(Array.isArray(list) ? list : (list.characters || []));
  }
  for (const mmahPath of mmahFiles) {
    const lines = fs.readFileSync(mmahPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      if (!line.trim()) continue;
      const row = JSON.parse(line);
      if (targetChars && !targetChars.has(row.character)) continue;
      if (!graphicsPath && pool.has(row.character)) continue;
      pool.set(row.character, {
        character: row.character,
        strokes: row.strokes,
        medians: row.medians,
        source: `makemeahanzi@${MMAH_COMMIT}`,
      });
    }
  }

  const characters = {};
  const sortedKeys = [...pool.keys()].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
  for (const ch of sortedKeys) {
    let entry = pool.get(ch);
    if (entry.strokes.length !== entry.medians.length) {
      throw new Error(`Stroke/median count mismatch for ${ch}`);
    }
    const override = overridesJson.overrides?.[ch];
    entry = applyStrokeOrderOverride(entry, override);

    const curatedNames = namesJson.characters?.[ch];
    if (curatedNames && curatedNames.length !== entry.medians.length) {
      throw new Error(`stroke_names.json count mismatch for ${ch}: expected ${entry.medians.length}, got ${curatedNames.length}`);
    }
    const strokeNames = curatedNames || entry.medians.map(classifyMmahStroke);
    const pron = pronJson.characters?.[ch] || { pinyin: '', polyphones: [], audio: null };

    characters[ch] = {
      character: ch,
      strokeCount: entry.medians.length,
      pinyin: pron.pinyin || '',
      polyphones: pron.polyphones || [],
      audio: pron.audio ?? null,
      strokeNames,
      strokeNamesVerified: !!curatedNames,
      gbOrderStatus: override?.status || (entry.orderOverridden ? 'overridden' : 'source'),
      source: entry.source,
      strokes: entry.strokes,
      medians: entry.medians,
    };
  }

  if (targetChars) {
    const missing = [...targetChars].filter(c => !characters[c]);
    if (missing.length) {
      throw new Error(`Missing characters from graphics.txt: ${missing.join('')}`);
    }
  }

  return {
    version: 2,
    source: MMAH_SOURCE,
    commit: MMAH_COMMIT,
    license: 'Arphic Public License',
    count: Object.keys(characters).length,
    characters,
  };
}

export function serializeCharacterDataset(dataset) {
  const header = {
    version: dataset.version,
    source: dataset.source,
    commit: dataset.commit,
    license: dataset.license,
    count: dataset.count,
  };
  const headerLines = Object.entries(header).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
  const charLines = Object.entries(dataset.characters).map(([ch, entry], idx, arr) => {
    const comma = idx < arr.length - 1 ? ',' : '';
    return `    ${JSON.stringify(ch)}: ${JSON.stringify(entry)}${comma}`;
  });
  return `{\n${headerLines.join('\n')}\n  "characters": {\n${charLines.join('\n')}\n  }\n}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = flag => (args.includes(flag) ? args[args.indexOf(flag) + 1] : '');
  const dataset = buildCharacterDataset({
    graphicsPath: opt('--graphics'),
    charlistPath: opt('--charlist'),
  });
  const outPath = path.join(root, 'hanzi/data/characters.json');
  const serialized = serializeCharacterDataset(dataset);
  if (args.includes('--check')) {
    if (!fs.existsSync(outPath) || fs.readFileSync(outPath, 'utf8').replace(/\r\n/g, '\n') !== serialized) {
      console.error('Stale hanzi/data/characters.json. Run: node scripts/prepare_hanzi_data.mjs');
      process.exitCode = 1;
    } else {
      console.log(`hanzi/data/characters.json verified (${dataset.count} characters, all stroke names & counts consistent).`);
    }
  } else {
    fs.writeFileSync(outPath, serialized, 'utf8');
    console.log(`Wrote hanzi/data/characters.json (${dataset.count} characters).`);
  }
}
