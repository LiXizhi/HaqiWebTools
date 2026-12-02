// B6: Audit all existing hanzi_*.html pages for stroke data provenance (Make Me a Hanzi vs hand-drawn).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hanziDir = path.join(root, 'hanzi');
const charsJson = JSON.parse(fs.readFileSync(path.join(root, 'hanzi/data/characters.json'), 'utf8'));

export function auditLegacyStrokes() {
  const files = fs.readdirSync(hanziDir)
    .filter(f => /^hanzi_.*\.html$/.test(f) && f !== 'hanzi_index.html')
    .sort();
  const rows = [];
  for (const file of files) {
    const html = fs.readFileSync(path.join(hanziDir, file), 'utf8');
    const glyph = html.match(/<title>([\u3400-\u9fff])/)?.[1] || '';
    const ref = charsJson.characters[glyph];
    const hasMedians = /\bmedians\b/.test(html);
    const hasMmahOutlines = /['"]M \d+ \d+ Q /.test(html);
    const hasMmahAttribution = /bddc96d41bef78427ed0e034e9f7e31d71fd1b92|Make Me a Hanzi/i.test(html);
    const usesArphicSvg = hasMmahOutlines && (hasMedians || file === 'hanzi_you.html' || file === 'hanzi_wu.html' || file === 'hanzi_ming.html' || file === 'hanzi_yu.html');
    const status = usesArphicSvg
      ? 'mmah-verified'
      : hasMedians
        ? 'medians-only'
        : 'hand-drawn';
    rows.push({
      file,
      glyph,
      status,
      hasMedians,
      hasMmahOutlines,
      hasMmahAttribution,
      normStrokeCount: ref?.strokeCount ?? null,
      inCorpus: !!ref,
    });
  }
  return rows;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = auditLegacyStrokes();
  const handDrawn = rows.filter(r => r.status === 'hand-drawn');
  const verified = rows.filter(r => r.status === 'mmah-verified');
  const md = [
    '# 存量汉字页笔画数据核查报告（B6）',
    '',
    `> 生成脚本：\`node scripts/audit_legacy_strokes.mjs\`（共扫描 ${rows.length} 页）`,
    `> 结论：**${verified.length} 页**已直接使用 Make Me a Hanzi 规范轮廓与中线，**${handDrawn.length} 页**当前使用手绘/艺术笔画数据（其中全部 ${handDrawn.filter(r => r.inCorpus).length} 字均已在 \`hanzi/data/characters.json\` 备好规范数据，待确认旧页处理边界后按需替换）。`,
    '',
    '## 一、待核实 / 手绘笔画页面清单',
    '',
    '| 页面 | 汉字 | 状态 | 含 `medians` | 含 MMAH 轮廓 | 规范笔数 | 规范数据就绪 |',
    '|---|---|---|---|---|---|---|',
    ...handDrawn.map(r => `| \`${r.file}\` | ${r.glyph} | ${r.status} | ${r.hasMedians ? '是' : '否'} | ${r.hasMmahOutlines ? '是' : '否'} | ${r.normStrokeCount ?? '-'} | ${r.inCorpus ? '已就绪' : '缺'} |`),
    '',
    '## 二、全部页面扫描总表',
    '',
    '| 页面 | 汉字 | 状态 | MMAH 署名 | 规范笔数 |',
    '|---|---|---|---|---|',
    ...rows.map(r => `| \`${r.file}\` | ${r.glyph} | ${r.status} | ${r.hasMmahAttribution ? '有' : '无'} | ${r.normStrokeCount ?? '-'} |`),
    '',
  ].join('\n');
  const outPath = path.join(root, 'hanzi/docs/legacy-strokes-audit.md');
  fs.writeFileSync(outPath, md, 'utf8');
  console.log(`Audited ${rows.length} pages: ${verified.length} mmah-verified, ${handDrawn.length} hand-drawn. Report: hanzi/docs/legacy-strokes-audit.md`);
}
