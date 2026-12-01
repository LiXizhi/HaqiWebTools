import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { collectReleaseFiles, releaseFingerprint, regressionFiles, assertBrowserGate, assertReleaseQualityGate } from './release_quality_gate.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const options = {};
for (let i = 2; i < process.argv.length; i += 2) {
    const flag = process.argv[i];
    if (!['--browser-report', '--output'].includes(flag) || !process.argv[i + 1]) throw new Error(`未知或不完整参数：${flag}`);
    options[flag] = path.resolve(process.argv[i + 1]);
}
if (!options['--browser-report']) throw new Error('需要 --browser-report 指定新手浏览器门禁结果。');
const output = options['--output'] || path.join(root, 'tmp/release-quality-gate.json');
const tmp = path.join(root, 'tmp') + path.sep;
if (!output.startsWith(tmp)) throw new Error('验收记录仅可写入项目 tmp 目录。');
fs.mkdirSync(path.dirname(output), { recursive: true });
const report = { schemaVersion: 1, status: 'fail', startedAt: new Date().toISOString() };
try {
    const fingerprint = () => releaseFingerprint(collectReleaseFiles(path.join(root, 'dist')));
    report.buildFingerprint = fingerprint();
    report.browser = JSON.parse(fs.readFileSync(options['--browser-report'], 'utf8'));
    assertBrowserGate(report.browser, report.buildFingerprint);
    const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...regressionFiles], {
        cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 5 * 60 * 1000,
    });
    const log = output.replace(/\.json$/i, '') + '.regression.log';
    fs.writeFileSync(log, `${result.stdout || ''}\n${result.stderr || ''}`);
    const count = name => Number(result.stdout?.match(new RegExp(`^# ${name} (\\d+)$`, 'm'))?.[1] ?? NaN);
    report.regression = { files: regressionFiles, exitCode: result.status, tests: count('tests'), passed: count('pass'), failures: count('fail'), cancelled: count('cancelled'), logPath: log };
    if (result.error) throw result.error;
    if (fingerprint() !== report.buildFingerprint) throw new Error('验收期间构建发生变化，请重新执行。');
    report.status = 'pass';
    report.finishedAt = new Date().toISOString();
    assertReleaseQualityGate(report, report.buildFingerprint);
} catch (error) {
    report.status = 'fail';
    report.error = error.message;
    process.exitCode = 1;
} finally {
    report.finishedAt = new Date().toISOString();
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ status: report.status, buildFingerprint: report.buildFingerprint, tests: report.regression?.tests, error: report.error, output }));
}
