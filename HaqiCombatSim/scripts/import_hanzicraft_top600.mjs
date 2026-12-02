// B1: Import Top 600 high-frequency characters from a locally saved HanziCraft frequency HTML
// and enrich them with pinned Make Me a Hanzi dictionary + graphics data.
// Usage:
//   node scripts/import_hanzicraft_top600.mjs --html <path/to/HanziCraft.html> --dict tmp/mmah/dictionary.txt --graphics tmp/mmah/graphics.txt
//   node scripts/import_hanzicraft_top600.mjs --sync-status
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MMAH_COMMIT = 'bddc96d41bef78427ed0e034e9f7e31d71fd1b92';
const HANZICRAFT_SOURCE = 'https://hanzicraft.com/lists/frequency';
const TOP_COUNT = 600;

export function parseHanziCraftFrequencyHtml(html, limit = TOP_COUNT) {
  const re = /<li class="list">\s*<a[^>]*href="[^"]*\/character\/([^"]+)"[^>]*>([^<]+)<\/a>\s*<span>(\d+)<\/span>\s*<\/li>/g;
  const rows = [];
  const seen = new Set();
  for (const m of html.matchAll(re)) {
    const ch = m[2].trim();
    const decoded = decodeURIComponent(m[1]).trim();
    const rank = Number(m[3]);
    if (!ch || ch !== decoded || !Number.isInteger(rank) || seen.has(ch)) continue;
    seen.add(ch);
    rows.push({ rank, character: ch });
    if (rows.length >= limit) break;
  }
  rows.sort((a, b) => a.rank - b.rank);
  if (rows.length !== limit) {
    throw new Error(`Expected ${limit} characters from HanziCraft HTML, got ${rows.length}`);
  }
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].rank !== i + 1) {
      throw new Error(`Non-contiguous rank at index ${i}: expected ${i + 1}, got ${rows[i].rank}`);
    }
  }
  return rows;
}

export function scanImplementedPages(baseDir = root) {
  const hanziDir = path.join(baseDir, 'hanzi');
  const map = new Map();
  const files = fs.readdirSync(hanziDir)
    .filter(f => /^hanzi_.*\.html$/.test(f) && f !== 'hanzi_index.html')
    .sort();
  for (const f of files) {
    const html = fs.readFileSync(path.join(hanziDir, f), 'utf8');
    const glyph = html.match(/<title>([\u3400-\u9fff])/)?.[1];
    if (!glyph) continue;
    const isV2 = html.includes('Built by scripts/hanzi_runtime_build.mjs') && html.includes('window.HanziRuntime.mountHanziStory');
    map.set(glyph, {
      file: `hanzi/${f}`,
      status: isV2 ? 'completed-v2' : 'completed-legacy',
    });
  }
  return map;
}

export function computeSummary(entries) {
  let completedLegacy = 0;
  let completedV2 = 0;
  let pending = 0;
  for (const e of entries) {
    if (e.status === 'completed-v2') completedV2++;
    else if (e.status === 'completed-legacy') completedLegacy++;
    else pending++;
  }
  return {
    total: entries.length,
    completedTotal: completedLegacy + completedV2,
    completedLegacy,
    completedV2,
    pending,
  };
}

export function renderRoadmapMarkdown(catalog) {
  const s = catalog.summary;
  const lines = [
    '# 高频 600 汉字动画路线图（HanziCraft Top 600）',
    '',
    `> 数据来源：${catalog.source}（本地归档：[top600_frequency.json](../data/top600_frequency.json)）`,
    `> 笔画来源：Make Me a Hanzi (\`${MMAH_COMMIT}\`)，离线缓存：[mmah_top600.jsonl](../data/mmah_top600.jsonl)`,
    `> 总体进度：**${s.completedTotal} / ${s.total}**（V2 底座新作 **${s.completedV2}** 字，既有独立页 **${s.completedLegacy}** 字，待制作 **${s.pending}** 字）`,
    '',
    '## 一、当前优先顺延队列（前 30 个待做高频字）',
    '',
  ];
  const nextPending = catalog.entries.filter(e => e.status === 'pending').slice(0, 30);
  if (nextPending.length) {
    lines.push(nextPending.map(e => `${e.rank}. **${e.character}** (\`${e.pinyin}\`, ${e.strokeCount}画)`).join(' · '));
  } else {
    lines.push('全部 600 字已完成！');
  }
  lines.push('', '## 二、已完成清单（Top 600 内）', '', '| 频次 | 汉字 | 拼音 | 笔数 | 实现方式 | 页面 |', '|---:|:---:|:---|---:|:---:|:---|');
  for (const e of catalog.entries.filter(x => x.status !== 'pending')) {
    const mode = e.status === 'completed-v2' ? 'Runtime v2' : '独立手写';
    const rel = e.file ? `[${path.basename(e.file)}](../${path.basename(e.file)})` : '-';
    lines.push(`| ${e.rank} | ${e.character} | \`${e.pinyin}\` | ${e.strokeCount} | ${mode} | ${rel} |`);
  }

  lines.push('', '## 三、分段总览（Top 1–600）', '');
  for (let start = 1; start <= catalog.entries.length; start += 100) {
    const band = catalog.entries.slice(start - 1, start + 99);
    const done = band.filter(e => e.status !== 'pending').length;
    lines.push(`### Top ${start}–${start + band.length - 1}（已完成 ${done} / ${band.length}）`, '');
    const tokens = band.map(e => {
      if (e.status === 'completed-v2') return `**${e.rank}:${e.character}[v2]**`;
      if (e.status === 'completed-legacy') return `**${e.rank}:${e.character}**`;
      return `${e.rank}:${e.character}`;
    });
    lines.push(tokens.join(' '), '');
  }
  return lines.join('\n') + '\n';
}

function readNdjsonMap(filePath) {
  const map = new Map();
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    if (row.character) map.set(row.character, row);
  }
  return map;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const opt = flag => (args.includes(flag) ? args[args.indexOf(flag) + 1] : '');
  const catalogPath = path.join(root, 'hanzi/data/top600_frequency.json');
  const roadmapPath = path.join(root, 'hanzi/docs/top600-roadmap.md');
  const mmahSlicePath = path.join(root, 'hanzi/data/mmah_top600.jsonl');
  const pronPath = path.join(root, 'hanzi/data/pronunciation.json');

  const implemented = scanImplementedPages(root);

  if (args.includes('--sync-status')) {
    const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    for (const e of catalog.entries) {
      const hit = implemented.get(e.character);
      e.status = hit ? hit.status : 'pending';
      e.file = hit ? hit.file : null;
    }
    catalog.summary = computeSummary(catalog.entries);
    fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
    fs.writeFileSync(roadmapPath, renderRoadmapMarkdown(catalog), 'utf8');
    console.log('Synced Top 600 status:', catalog.summary);
    process.exit(0);
  }

  const htmlPath = opt('--html');
  const dictPath = opt('--dict') || path.join(root, 'tmp/mmah/dictionary.txt');
  const graphicsPath = opt('--graphics') || path.join(root, 'tmp/mmah/graphics.txt');
  if (!htmlPath) {
    console.error('Usage: node scripts/import_hanzicraft_top600.mjs --html <HanziCraft.html> [--dict <dictionary.txt>] [--graphics <graphics.txt>]');
    console.error('   or: node scripts/import_hanzicraft_top600.mjs --sync-status');
    process.exit(1);
  }

  const rawHtml = fs.readFileSync(htmlPath, 'utf8');
  const ranked = parseHanziCraftFrequencyHtml(rawHtml, TOP_COUNT);
  const dictMap = readNdjsonMap(dictPath);
  const gfxMap = readNdjsonMap(graphicsPath);
  const pronJson = JSON.parse(fs.readFileSync(pronPath, 'utf8'));

  const entries = [];
  const mmahLines = [];

  for (const row of ranked) {
    const ch = row.character;
    const d = dictMap.get(ch);
    const g = gfxMap.get(ch);
    if (!d || !g) {
      throw new Error(`Missing Make Me a Hanzi data for rank ${row.rank} (${ch})`);
    }
    const existingPron = pronJson.characters[ch];
    const allPinyin = Array.isArray(d.pinyin) ? d.pinyin.filter(Boolean) : [];
    const primaryPinyin = existingPron?.pinyin || allPinyin[0] || '';
    if (!existingPron) {
      pronJson.characters[ch] = {
        pinyin: primaryPinyin,
        polyphones: allPinyin.slice(1).map(p => ({ pinyin: p, note: '' })),
        audio: null,
      };
    }

    const hit = implemented.get(ch);
    entries.push({
      rank: row.rank,
      character: ch,
      pinyin: primaryPinyin,
      allPinyin: allPinyin.length ? allPinyin : [primaryPinyin],
      strokeCount: g.medians.length,
      radical: d.radical || '',
      decomposition: d.decomposition || '',
      status: hit ? hit.status : 'pending',
      file: hit ? hit.file : null,
    });
    mmahLines.push(JSON.stringify({
      character: ch,
      strokes: g.strokes,
      medians: g.medians,
    }));
  }

  const catalog = {
    version: 1,
    source: HANZICRAFT_SOURCE,
    sourceSnapshot: path.basename(htmlPath),
    mmahCommit: MMAH_COMMIT,
    count: entries.length,
    summary: computeSummary(entries),
    entries,
  };

  fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2) + '\n', 'utf8');
  fs.writeFileSync(mmahSlicePath, mmahLines.join('\n') + '\n', 'utf8');
  fs.writeFileSync(pronPath, JSON.stringify(pronJson, null, 2) + '\n', 'utf8');
  fs.writeFileSync(roadmapPath, renderRoadmapMarkdown(catalog), 'utf8');

  console.log(`Imported Top ${entries.length} characters into hanzi/data/top600_frequency.json and hanzi/data/mmah_top600.jsonl.`);
  console.log('Summary:', catalog.summary);
}
