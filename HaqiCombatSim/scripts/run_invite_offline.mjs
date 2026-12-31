// The offline package is a separate, explicit localhost-only QA entry point.
import {createHash} from 'node:crypto';
import {readFileSync,realpathSync} from 'node:fs';
import {homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {createInviteServer} from './invite_host.mjs';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');

export function offlineOrigin(origin){
    if(origin===undefined)return;
    const url=new URL(origin);
    if(url.protocol!=='https:'||url.origin!==origin||!/^([a-z0-9-]+\.)+test$/.test(url.hostname)){
        throw Error('离线包仅接受本机 HTTPS .test 网关，不含路径或尾部斜线。');
    }
    return origin;
}

export function offlineMedia(root,expected){
    const manifest=readFileSync(join(root,'media.json'));
    if(digest(manifest)!==expected)throw Error('离线素材清单与服务版本不一致。');
    const files=new Map(),base=join(realpathSync.native(root),'media');
    for(const [name,sha256] of JSON.parse(manifest)){
        const path=join(base,name);
        if(!/^(?:[\w-]+\/)+[\w.-]+\.(?:webp|ogg|wav)$/.test(name)||name.includes('..')||
            realpathSync.native(path)!==path||digest(readFileSync(path))!==sha256){
            throw Error('离线素材校验失败：'+name);
        }
        files.set(name,path);
    }
    return files;
}

if(typeof __INVITE_OFFLINE_BUILD__!=='undefined'){
    const {values}=parseArgs({options:{
        port:{type:'string',default:'4176'},origin:{type:'string'},'state-dir':{type:'string'},
    }});
    const port=Number(values.port);
    if(!Number.isInteger(port)||port<1||port>65535)throw Error('请使用有效的端口。');
    const origin=offlineOrigin(values.origin);
    const root=resolve(process.argv[1],'..');
    const dir=values['state-dir']?resolve(values['state-dir']):join(homedir(),'.haqi-local','offline-calendar');
    const media=offlineMedia(root,__INVITE_OFFLINE_MEDIA__);
    const {server,build}=createInviteServer({dist:join(root,'dist'),dir,origin,media,expectedBuild:__INVITE_OFFLINE_BUILD__});
    server.listen(port,'127.0.0.1',()=>{
        console.log('哈奇离线验证',build,media.size,'份素材，仅监听 127.0.0.1:'+port);
        console.log((origin||'http://127.0.0.1:'+port)+'/Haqi.html?assets=local');
    });
}
