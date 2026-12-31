import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import {inviteModulePreload} from '../scripts/invite_modulepreload.mjs';

test('invite HTML preloads the compiled adventure and static imports without evaluating it', async () => {
    // A tiny in-memory site exercises Vite's treatment of the real source hint.
    // No SDK lookup, release hooks, or files in dist.
    const root = fileURLToPath(new URL('../', import.meta.url));
    const input = fileURLToPath(new URL('../Haqi.html', import.meta.url));
    const hint = readFileSync(input, 'utf8').match(/<link[^>]+href="js\/adventure_app\.js"[^>]*>/)?.[0];
    assert.ok(hint);
    const files = {
        'Haqi.html': '<html><head>' + hint + '</head><body><script type="module" src="./js/adventure_boot.js"></script></body></html>',
        'adventure_boot.js': "import './locale_core.js'; window.start = () => import('./adventure_app.js');",
        'adventure_app.js': "import './locale_core.js'; import './adventure_assets.js'; window.later = () => import('./runtime_data.js');",
        'adventure_assets.js': 'window.loadedAssets = true;',
        'locale_core.js': 'window.loadedLocale = true;',
        'runtime_data.js': 'window.lazy = true;',
    };
    const {output} = await build({
        root, base: './', publicDir: false, configFile: false, envFile: false, logLevel: 'silent',
        plugins: [inviteModulePreload(), {
            name: 'small-site', enforce: 'pre',
            load(id) { return files[id.split('/').at(-1)]; },
        }],
        build: {write: false, modulePreload: {polyfill: false}, rollupOptions: {
            input, output: {manualChunks(id) {
                if (id.endsWith('/adventure_assets.js')) return 'art';
                if (id.endsWith('/locale_core.js')) return 'locale';
            }},
        }},
    });
    const html = output.find(f => f.fileName === 'Haqi.html').source;
    const links = [...html.matchAll(/<link rel="modulepreload" crossorigin href="\.\/([^"]+)"/g)].map(m => m[1]);
    const file = name => output.find(f => f.type === 'chunk' && f.moduleIds.some(id => id.endsWith('/' + name)));
    const app = file('adventure_app.js');
    assert.ok(app.isDynamicEntry);
    assert.equal(output.some(f => f.type === 'asset' && f.fileName.endsWith('.js')), false);
    assert.equal(links.length, new Set(links).size);
    for (const name of ['adventure_app.js', 'adventure_assets.js', 'locale_core.js']) {
        assert.ok(links.includes(file(name).fileName), name);
    }
    assert.ok(!html.includes(file('runtime_data.js').fileName));
    assert.ok(!html.includes('src="./' + app.fileName + '"'));
    assert.equal((html.match(/<script\b/g) || []).length, 1);
});

test('only the Haqi page gets hints, with no duplicate entry, cycles, lazy or external imports', () => {
    const [remove, inject] = inviteModulePreload().map(plugin => plugin.transformIndexHtml.handler);
    const page = '<link rel="modulepreload" href="js/adventure_app.js"><link rel="stylesheet" href="base.css">';
    const other = {path: '/HaqiPromo.html'};
    assert.equal(remove(page, other), undefined);
    assert.equal(inject(page, other), undefined);
    const path = '/Haqi.html';
    assert.equal(remove(page, {path}), '<link rel="stylesheet" href="base.css">');
    const chunk = (fileName, imports, ...moduleIds) => ({type: 'chunk', fileName, imports, moduleIds});
    const bundle = {
        'app.js': chunk('app.js', ['shared.js', 'x.js', 'external'], 'C:\\test\\js\\adventure_app.js'),
        'shared.js': chunk('shared.js', ['x.js', 'app.js']),
        'x.js': chunk('x.js', []),
    };
    const tags = inject("<link rel='modulepreload' crossorigin href='shared.js'>", {path, bundle});
    assert.deepEqual(tags.map(tag => tag.attrs.href), ['./app.js', './x.js']);
});
