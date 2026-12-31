// Take a read-only snapshot of an existing candidate. Do not run a client build.
import {build} from 'vite';
import {createHash} from 'node:crypto';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareInviteAssets} from './invite_assets.mjs';
import {collectReleaseFiles,releaseFingerprint} from './release_quality_gate.mjs';
import {offlineMedia} from './run_invite_offline.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
if(process.argv.length!==3)throw Error('用法：node scripts/package_invite_offline.mjs <独立候选包目录>');
const candidate=resolve(process.argv[2]),source=join(candidate,'dist');
const files=collectReleaseFiles(source),hash=releaseFingerprint(files);
if(!readFileSync(join(candidate,'README.txt'),'utf8').split(/\r?\n/)[0].endsWith(hash)){
    throw Error('候选包内的网页与标记版本不一致。');
}
const staging=join(root,'.cache','invite-offline');
mkdirSync(staging,{recursive:true});
const output=mkdtempSync(join(staging,hash+'-')),dist=join(output,'dist');
for(const {path} of files){
    const target=join(dist,path);
    mkdirSync(dirname(target),{recursive:true});
    copyFileSync(join(source,path),target);
}
if(releaseFingerprint(collectReleaseFiles(dist))!==hash)throw Error('候选包在复制期间发生变化。');
const media=await prepareInviteAssets(root,dist);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const rows=[];
for(const [name,file] of media.files){
    const target=join(output,'media',name),bytes=readFileSync(file);
    mkdirSync(dirname(target),{recursive:true});
    writeFileSync(target,bytes,{flag:'wx'});
    rows.push([name,digest(bytes)]);
}
const manifest=JSON.stringify(rows)+'\n',mediaHash=digest(manifest);
writeFileSync(join(output,'media.json'),manifest);
offlineMedia(output,mediaHash);
await build({
    root,configFile:false,publicDir:false,envFile:false,
    define:{__INVITE_OFFLINE_BUILD__:JSON.stringify(hash),__INVITE_OFFLINE_MEDIA__:JSON.stringify(mediaHash)},
    build:{ssr:join(root,'scripts/run_invite_offline.mjs'),target:'node20',minify:false,
        outDir:output,emptyOutDir:false,copyPublicDir:false,
        rollupOptions:{output:{entryFileNames:'serve-offline.mjs',inlineDynamicImports:true}}}
});
writeFileSync(join(output,'README.txt'),[
    '魔法哈奇 · 仅供本机离线验证　'+hash,
    '请勿上传或发布。网页副本与候选包一致，素材单独存放，服务启动时核对版本与每份素材。',
    '本目录使用 Node 22.12+ 或 24 运行 node serve-offline.mjs 后打开 http://127.0.0.1:4176/Haqi.html?assets=local 。',
    '双端模拟请先配置同机 HTTPS .test 网关，再运行 node serve-offline.mjs --origin https://haqi.test:55470 --port 55478 。',
    '仅监听 127.0.0.1。网关保留 Host 和 Origin，覆盖 X-Forwarded-Proto 为 https，覆盖 X-Real-IP 为客户端地址。房间 POST 不缓存。',
    '仅供访客验证，不提供外部登录、云端服务或公网转发。不要添加 assets=cdn。请勿将此目录作为静态站点。',
    '临时房间重启即清空。约定默认保存在用户目录 .haqi-local/offline-calendar，可用 --state-dir 指定包外私有目录。',
].join('\n')+'\n');
console.log(JSON.stringify({build:hash,mediaHash,...media.summary}));
console.log(output);
