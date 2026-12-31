// The opt-in invitation preview serves existing media, never the source tree.
// Build the allowlist from this exact runtime pack, not from a scan of assets/.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {assetUrl} from '../js/adventure_media_core.js';
import {validateMedia} from './lib/asset_decode.mjs';

const mediaPattern = /^assets\/(?:adventure|hero-preview|era-clothes|child-clothes)\/(?:[\w-]+\/)*[\w.-]+\.(?:webp|ogg|wav)$/;
const mountPattern = /^(?:demos\/mount-lab\/)?assets\/[a-z0-9-]+-[a-f0-9]{12}\.webp$/;

function inspect(root, relative) {
    const source = path.resolve(root, relative);
    // Do not follow links or junctions out of the archive.
    if (fs.realpathSync.native(source) !== source || !fs.statSync(source).isFile()) {
        throw Error('本地邀请资源路径无效：' + relative);
    }
    const bytes = fs.readFileSync(source);
    if (relative.endsWith('.webp') && bytes.length > 200000) throw Error('图集超出大小限制：' + relative);
    const dimensions = validateMedia(relative, bytes);
    const hash = createHash('sha256').update(bytes).digest('hex');
    return {source, bytes: bytes.length, hash, dimensions};
}

function checkRow(row, file, relative) {
    const hash = row.webpSha256 ?? row.sha256;
    // Some older NPC and mount atlases only have a fingerprint in the filename.
    const fingerprint = relative.match(/(?:\/|-)([a-f0-9]{12}|[a-f0-9]{64})\.webp$/)?.[1];
    if ((hash != null && hash !== file.hash) || (fingerprint && !file.hash.startsWith(fingerprint))) {
        throw Error('邀请资源哈希不符：' + relative);
    }
    const size = row.bytes ?? row.size;
    if (size != null && size !== file.bytes) throw Error('邀请资源大小不符：' + relative);
    // A furniture sprite's width/height describe its crop, not the containing atlas.
    if (file.dimensions && row.width != null && ((row.atlasWidth ?? row.width) !== file.dimensions.width ||
        (row.atlasHeight ?? row.height) !== file.dimensions.height)) {
        throw Error('邀请资源尺寸不符：' + relative);
    }
    return hash != null || Boolean(fingerprint);
}

export async function prepareInviteAssets(root, distDir = path.join(root, 'dist')) {
    root = fs.realpathSync.native(root);
    const data = path.join(distDir, 'data');
    const read = filename => JSON.parse(fs.readFileSync(path.join(data, filename), 'utf8'));
    const pack = read('adventure.json');
    const sprites = pack.files?.['data/adventure/media.json']?.entries?.sprites;
    if (!sprites?.sha256 || !sprites.cdn || !sprites.local?.endsWith('.webp')) {
        throw Error('邀请包缺少启动图集的校验信息');
    }
    const essentials = assetUrl(sprites, 'local');
    const inventory = new Map();
    function visit(value) {
        if (!value || typeof value !== 'object') return;
        // Rows without a CDN counterpart include prompts and source art, not playable sheets.
        if (value.cdn && typeof value.local === 'string' && /\.(webp|ogg|wav)$/.test(value.local)) {
            assetUrl(value, 'cdn');
            const local = value.local;
            if (local.includes('..') || !(mediaPattern.test(local) || mountPattern.test(local))) {
                throw Error('本地邀请资源路径无效：' + local);
            }
            const relative = mountPattern.test(local) && local.startsWith('assets/') ? 'demos/mount-lab/' + local : local;
            try {
                if (!inventory.has(relative)) inventory.set(relative, inspect(root, relative));
                const file = inventory.get(relative);
                if (checkRow(value, file, relative)) file.checked = true;
            } catch (err) {
                if (err.code === 'ENOENT') throw Error('缺少本地邀请资源：' + relative, {cause:err});
                throw err;
            }
        }
        for (const child of Object.values(value)) visit(child);
    }
    visit(pack.files);
    // Lazy world and home packs are separate from the initial download.
    const lazy = path.join(data,'adventure');
    if (fs.existsSync(lazy)) for (const name of fs.readdirSync(lazy, {recursive:true})) {
        if (name.endsWith('.json')) visit(read(path.join('adventure',name)));
    }
    if (!inventory.has(essentials)) throw Error('邀请包缺少启动图集');
    const files = new Map();
    const summary = {files: inventory.size, bytes: 0, fingerprinted: 0};
    for (const [relative,file] of inventory) {
        files.set(relative,file.source);
        summary.bytes += file.bytes;
        if (file.checked) summary.fingerprinted++;
    }
    return {files,summary};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const root = fileURLToPath(new URL('../',import.meta.url));
    console.log(JSON.stringify((await prepareInviteAssets(root)).summary));
}
