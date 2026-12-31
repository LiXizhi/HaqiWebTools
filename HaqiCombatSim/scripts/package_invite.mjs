// Build a self-contained private origin. Never write server code, room state
// or development dependencies into the static CDN release.
import {build} from 'vite';
import {collectInviteImages} from './invite_image_index.mjs';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {mkdirSync,copyFileSync,mkdtempSync,writeFileSync} from 'node:fs';
import {collectReleaseFiles,releaseFingerprint} from './release_quality_gate.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const dist=join(root,process.argv.includes('--invite-web')?'.cache/invite-web':'dist');
const files=collectReleaseFiles(dist);
const hash=releaseFingerprint(files);
const images=collectInviteImages(root,dist).map(({cdn,sha256,size})=>({cdn,sha256,size}));
const staging=join(root,'.cache','invite-packages');
mkdirSync(staging,{recursive:true});
const output=mkdtempSync(join(staging,hash+'-'));
await build({
    root,configFile:false,publicDir:false,envFile:false,
    define:{__INVITE_BUILD__:JSON.stringify(hash),__INVITE_CDN_ROWS__:JSON.stringify(images)},
    build:{ssr:join(root,'scripts/run_invite.mjs'),target:'node20',minify:false,
        outDir:output,emptyOutDir:false,copyPublicDir:false,
        rollupOptions:{output:{entryFileNames:'serve.mjs',inlineDynamicImports:true}}}
});
for(const {path} of files){
    const destination=join(output,'dist',path);
    mkdirSync(dirname(destination),{recursive:true});
    copyFileSync(join(dist,path),destination);
}
if(releaseFingerprint(collectReleaseFiles(join(output,'dist')))!==hash)throw Error('构建期间文件发生变化，请重新打包。');
writeFileSync(join(output,'README.txt'),[
    '魔法哈奇 · 访客联机测试　'+hash,
    '在本目录使用 Node 22.12+ 或 24 运行 node serve.mjs，打开 http://127.0.0.1:4176/Haqi.html 。',
    '建议邀请前运行 node serve.mjs --prepare-cdn ./image-cache。仅下载清单指定的官方 WebP，失败后原命令可续传。需要约 115 MB。',
    '准备完成后运行 node serve.mjs --cdn-cache ./image-cache，启动前逐一校验。与 --origin 等参数一起使用。两部手机不必直连图片 CDN。',
    '仅绑定回环地址。若有获准使用的同机 HTTPS 网关，运行 node serve.mjs --origin https://指定域名 。',
    '仅授权邀请的测试者访问整个站点。所有路径交由同一进程，保留 Host 和 Origin，覆盖 X-Forwarded-Proto 为 https，覆盖 X-Real-IP 为真实来源地址。房间 POST 不缓存。',
    '房间在内存中，重启需要重新邀请。已同意的约定保存在用户目录 .haqi-local/invite-calendar，可通过 --state-dir 指定非公开目录。',
    '仅分发静态 dist 无法联机。未开启图片缓存时手机需直连正式 CDN。请勿把本目录或状态目录直接作为静态站点。'
].join('\n')+'\n');
console.log(output);
