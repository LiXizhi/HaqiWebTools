import test from 'node:test';
import assert from 'node:assert/strict';
import { browserChecks, regressionFiles, assertReleaseQualityGate } from '../scripts/release_quality_gate.mjs';

const now = Date.now(), hash = '1234567890abcdef';
function evidence() {
    const finishedAt = new Date(now).toISOString();
    return {
        schemaVersion: 1, status: 'pass', buildFingerprint: hash, finishedAt,
        browser: { schemaVersion: 1, status: 'pass', buildFingerprint: hash, startedAt: finishedAt, finishedAt,
            checks: Object.fromEntries(browserChecks.map(key => [key, true])) },
        regression: { files: [...regressionFiles], exitCode: 0, tests: 50, passed: 50, failures: 0, cancelled: 0 },
    };
}

test('only matching completed browser and arithmetic/reward runs permit release', () => {
    assert.doesNotThrow(() => assertReleaseQualityGate(evidence(), hash, now));
    assert.throws(() => assertReleaseQualityGate(undefined, hash, now), /发布验收记录/);
    assert.throws(() => assertReleaseQualityGate(evidence(), 'changed-build', now), /构建不匹配/);
    for (const key of browserChecks) {
        const report = evidence();
        report.browser.checks[key] = false;
        assert.throws(() => assertReleaseQualityGate(report, hash, now), /首战浏览器/);
    }
    const staleBrowser = evidence();
    staleBrowser.browser.buildFingerprint = 'previous-build';
    assert.throws(() => assertReleaseQualityGate(staleBrowser, hash, now), /首战浏览器/);
});

test('failed, cancelled, skipped or missing regression suites block publication', () => {
    for (const mutate of [
        report => { report.regression.exitCode = 1; },
        report => { report.regression.failures = 1; },
        report => { report.regression.cancelled = 1; },
        report => { report.regression.tests = report.regression.passed = 0; },
        report => { report.regression.passed--; },
        report => { report.regression.files.pop(); },
    ]) {
        const report = evidence();
        mutate(report);
        assert.throws(() => assertReleaseQualityGate(report, hash, now), /运算与奖励结算/);
    }
});

test('source UI evidence cannot stand in for a published build even if its hash is copied', () => {
    for (const source of [{artifactKind:'source'}, {sourceRoot:'/local/source'}]) {
        const report = evidence();
        Object.assign(report.browser, source);
        assert.throws(() => assertReleaseQualityGate(report, hash, now), /首战浏览器/);
    }
});

test('expired evidence cannot be reused by refreshing just the aggregate timestamp', () => {
    assert.throws(() => assertReleaseQualityGate(evidence(), hash, now + 7 * 3600000), /过期/);
    const report = evidence();
    report.finishedAt = new Date(now + 7 * 3600000).toISOString();
    assert.throws(() => assertReleaseQualityGate(report, hash, now + 7 * 3600000), /首战浏览器门禁记录已过期/);
    report.browser.finishedAt = 'invalid';
    assert.throws(() => assertReleaseQualityGate(report, hash, now), /时间无效|过期/);
});
