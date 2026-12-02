import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const browserChecks = ['freshCharacter', 'firstBattleVictory', 'rewardReceived', 'reloadPersisted'];
export const regressionFiles = [
    'tests/formulas.test.mjs',
    'tests/engine.test.mjs',
    'tests/battle_numeric_pve_dot_replay.test.mjs',
    'tests/battle_numeric_pet_rewards.test.mjs',
    'tests/battle_local_reward_isolation.test.mjs',
    'tests/adventure_reward_persistence.test.mjs',
    'tests/encounter_settlement.test.mjs',
    'tests/role_title_save_boundary.test.mjs',
    'tests/battle_role_auth_save_boundary.test.mjs',
];

export function collectReleaseFiles(directory, prefix = '') {
    return fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en')).flatMap(entry => {
        const relative = `${prefix}${entry.name}`;
        const absolute = path.join(directory, entry.name);
        if (entry.isSymbolicLink() || entry.name.startsWith('.')) throw new Error(`不允许发布隐藏文件或链接：${relative}`);
        if (entry.isDirectory()) return collectReleaseFiles(absolute, `${relative}/`);
        if (/\.(webp|ogg|wav)$/i.test(entry.name)) return [];
        const localeText = /^data\/adventure\/locale\/[A-Za-z0-9._-]+\.txt$/.test(relative);
        const wordLexicon = /^assets\/word_(?:zh|en|ja|ko)-[A-Za-z0-9_-]+\.txt$/.test(relative);
        if (!localeText && !wordLexicon && !/\.(html|js|css|json)$/.test(entry.name)) throw new Error(`不允许发布此类型：${relative}`);
        const bytes = fs.readFileSync(absolute);
        return [{ path: relative, bytes: bytes.length, sha256: sha256(bytes) }];
    });
}

export const releaseFingerprint = files => sha256(JSON.stringify(files)).slice(0, 16);

export function assertBrowserGate(report, hash, now = Date.now()) {
    if (report?.schemaVersion !== 1 || report.status !== 'pass' || report.artifactKind === 'source' || report.sourceRoot || report.buildFingerprint !== hash
        || !browserChecks.every(key => report.checks?.[key] === true)) {
        throw new Error('首战浏览器门禁缺失、失败或与当前构建不匹配。');
    }
    const started = Date.parse(report.startedAt), finished = Date.parse(report.finishedAt);
    if (!Number.isFinite(started) || !Number.isFinite(finished) || finished < started
        || finished > now + 60000 || now - finished > 6 * 60 * 60 * 1000) {
        throw new Error('首战浏览器门禁记录已过期或时间无效。');
    }
}

export function assertReleaseQualityGate(report, hash, now = Date.now()) {
    if (report?.schemaVersion !== 1 || report.status !== 'pass' || report.buildFingerprint !== hash) {
        throw new Error('发布验收记录缺失、失败或与当前构建不匹配。');
    }
    const finished = Date.parse(report.finishedAt);
    if (!Number.isFinite(finished) || finished > now + 60000 || now - finished > 6 * 60 * 60 * 1000) {
        throw new Error('发布验收记录已过期，请重新执行门禁。');
    }
    assertBrowserGate(report.browser, hash, now);
    const result = report.regression;
    if (result?.exitCode !== 0 || !(result.tests > 0) || result.passed !== result.tests || result.failures !== 0
        || result.cancelled !== 0 || !regressionFiles.every(file => result.files?.includes(file))) {
        throw new Error('战斗运算与奖励结算回归未通过。');
    }
}
