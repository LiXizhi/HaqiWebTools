import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../Haqi.html', import.meta.url), 'utf8');
const guard = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
function entry(protocol, locale) {
    const listeners = {};
    const card = {
        setAttribute(key, value) { this[key] = value; },
        append(button) { this.retry = button; },
        querySelector() { return this.retry; }
    };
    const nodes = { 'boot-loading': card, 'load-caption': {}, 'load-status': {}, 'load-progress': { hidden: false }, 'adventure-module': { addEventListener(type, fn) { listeners[type] = fn; } } };
    const reloads = [];
    const location = { protocol, href: protocol + '//invite.test/Haqi.html?lang=en#walk=example', reload() { reloads.push(this.href); } };
    const localStorage = { getItem(key) { if (locale === 'blocked') throw Error('blocked'); return key === 'haqi.locale.v1' ? locale : null; } };
    vm.runInNewContext(guard, { location, localStorage, document: { getElementById: id => nodes[id], createElement: tag => ({tag}) } });
    return { nodes, listeners, reloads };
}

test('the first frame is visible before module loading', () => {
    const section = html.match(/<section id="boot-loading"[^>]*>/)[0];
    assert.doesNotMatch(section, /\bhidden\b/);
    assert.match(html, /id="load-title">魔法哈奇</);
    assert.match(html, /id="load-status"[^>]*>准备出发…</);
});

test('opening a local file explains how to enter instead of spinning forever', () => {
    const { nodes } = entry('file:');
    assert.equal(nodes['load-status'].textContent, '请通过游戏预览入口打开。');
    assert.equal(nodes['boot-loading']['aria-busy'], 'false');
    assert.equal(nodes['load-progress'].hidden, true);
});

test('HTTP startup keeps loading and reports module failure without changing saved data', () => {
    const { nodes, listeners } = entry('http:');
    assert.equal(nodes['load-progress'].hidden, false);
    assert.equal(nodes['load-status'].textContent, undefined);
    listeners.error();
    assert.equal(nodes['load-status'].textContent, '加载失败，请刷新重试。');
    assert.equal(nodes['load-progress'].hidden, true);
    delete nodes['boot-loading'];
    assert.doesNotThrow(() => listeners.error());
});

test('a failed entry module offers one manual reload preserving the invitation even with unavailable storage', () => {
    const {nodes, listeners, reloads} = entry('https:', 'blocked');
    listeners.error();
    const retry = nodes['boot-loading'].retry;
    assert.equal(retry?.tag, 'button');
    assert.equal(retry.textContent, '重新加载');
    listeners.error();
    assert.equal(nodes['boot-loading'].retry, retry);
    assert.deepEqual(reloads, []);
    retry.onclick();
    assert.deepEqual(reloads, ['https://invite.test/Haqi.html?lang=en#walk=example']);
    assert.equal(entry('file:').nodes['boot-loading'].retry, undefined);
});

test('a failed entry can use the saved display language before the translation module loads', () => {
    for (const locale of ['en', 'ja', 'ko']) {
        const {nodes, listeners} = entry('https:', locale);
        listeners.error();
        const table = readFileSync(new URL('../data/adventure/locale/' + locale + '.txt', import.meta.url), 'utf8').split(/\r?\n/);
        const translated = key => table.find(row => row.startsWith(key + '||')).split('||')[1];
        assert.equal(nodes['load-caption'].textContent, translated('冒险暂时无法开始'));
        assert.equal(nodes['load-status'].textContent, translated('请检查网络连接后重试，你的角色存档不会被删除。'));
        assert.equal(nodes['boot-loading'].retry.textContent, translated('重新加载'));
    }
});
