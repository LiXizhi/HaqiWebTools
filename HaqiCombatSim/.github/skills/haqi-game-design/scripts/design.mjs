// Development only. Keep reference images and sounds out of the RSI evidence tree.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cache = resolve(here, '../../../../.cache/haqi-game-design');
const pixel = join(here, 'node_modules/pixelfx/tools');
const plink = join(here, 'node_modules/plinkfx/dist/cli.js');

function run(tool, ...args) {
    // The pinned source includes more sounds than the npm release. Build its CLI
    // once with HaqiCombatSim's existing dev compiler, outside the game bundle.
    const source = join(here, 'node_modules/plinkfx/src/cli.ts');
    if (tool === plink && !existsSync(plink) && existsSync(source)) {
        createRequire(import.meta.url)('esbuild').buildSync({
            entryPoints: [source], outfile: plink, bundle: true,
            platform: 'node', format: 'esm', target: 'node18',
        });
    }
    if (!existsSync(tool)) throw Error('缺少开发工具。请在 HaqiCombatSim 下执行 npm ci --prefix .github/skills/haqi-game-design/scripts --include=dev --ignore-scripts --no-audit --no-fund');
    execFileSync(process.execPath, [tool, ...args], {stdio: 'inherit'});
}

function preview(effect, sound) {
    if (!effect || !sound || (effect === '-' && sound === '-')
        || (effect !== '-' && !/^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/.test(effect))
        || (sound !== '-' && !/^[a-z0-9][a-z0-9-]*$/.test(sound))) {
        throw Error('需要特效和音效目录名，例如 preview impacts/shield-block block。用 - 跳过一项。');
    }
    if (sound !== '-') run(plink, 'check', sound);
    mkdirSync(cache, {recursive: true});
    const out = mkdtempSync(join(cache, 'preview-'));
    if (effect !== '-') {
        run(join(pixel, 'render.mjs'), effect, '--seed', '42', '--max', '8', '--out', out);
        if (!existsSync(join(out, effect, 'contact.png'))) throw Error('未生成预览，请用 vfx 查询特效名称。');
    }
    if (sound !== '-') {
        const wav = join(out, sound + '.wav');
        run(plink, 'render', sound, '-o', wav, '--png', join(out, sound + '.png'));
        if (!existsSync(wav)) throw Error('未生成音效，请用 sfx 查询音效名称。');
    }
    console.log(out);
}

// Anonymous, read-only fallback for a runner without a registered MCP client.
async function search(field, value) {
    if (!['query', 'pattern', 'screen_type', 'component'].includes(field) || !value || value.length > 80) {
        throw Error('ui 只接受一组公开检索词，例如 ui pattern card-hand。');
    }
    const headers = {'Content-Type': 'application/json', Accept: 'application/json, text/event-stream'};
    const signal = AbortSignal.timeout(10000);
    async function rpc(id, method, params) {
        const response = await fetch('https://mcp.playcraft.space/mcp', {
            method: 'POST', headers, signal, redirect: 'error',
            body: JSON.stringify({jsonrpc: '2.0', id, method, params}),
        });
        if (!response.ok) throw Error('PlayCraft HTTP ' + response.status);
        if (id === undefined) return;
        const session = response.headers.get('mcp-session-id');
        if (session) headers['Mcp-Session-Id'] = session;
        const {error, result} = await response.json();
        if (error || result?.isError) throw Error('PlayCraft 无法完成查询，请参考本地实测记录。');
        return result;
    }
    const init = await rpc(1, 'initialize', {
        protocolVersion: '2025-06-18', capabilities: {}, clientInfo: {name: 'game-design', version: '1'},
    });
    headers['MCP-Protocol-Version'] = init.protocolVersion;
    await rpc(undefined, 'notifications/initialized', {});
    const result = await rpc(2, 'tools/call', {
        name: 'search_screens', arguments: {[field]: value, limit: 5},
    });
    const {total_matches, screens} = result.structuredContent;
    console.log(JSON.stringify({total_matches, screens: screens.map(row => ({
        game: row.game, screen: row.screen_name, patterns: row.patterns,
        note: row.study_note_excerpt, url: row.gallery_url,
    }))}, null, 2));
}

const [command, ...args] = process.argv.slice(2);
try {
    switch (command) {
        case 'ui': await search(...args); break;
        case 'vfx': run(join(pixel, 'list.mjs'), ...args); break;
        case 'sfx': run(plink, 'list', ...args); break;
        case 'preview': preview(...args); break;
        default: throw Error('用法：design.mjs ui pattern card-hand | vfx shield | sfx hit | preview impacts/shield-block block');
    }
} catch (error) {
    console.error(error.message);
    process.exitCode = 1;
}
