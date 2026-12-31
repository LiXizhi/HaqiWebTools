import {parseArgs} from 'node:util';
import {homedir} from 'node:os';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {openCdnImages,prepareCdnImages} from './invite_image_cache.mjs';
import {createInviteServer} from './invite_host.mjs';

// The private server bundle stands next to its matching dist, outside the web root.
const bundled=typeof __INVITE_BUILD__!=='undefined';
const root=bundled?resolve(process.argv[1],'..'):fileURLToPath(new URL('../',import.meta.url));
const {values}=parseArgs({options:{
    port:{type:'string',default:'4176'},origin:{type:'string'},
    'prepare-cdn':{type:'string'},'cdn-cache':{type:'string'},
    'local-assets':{type:'boolean'},'state-dir':{type:'string'}
}});
const port=Number(values.port);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('请使用有效的端口。');
const origin=values.origin;
const dir=values['state-dir']?resolve(values['state-dir']):join(homedir(),'.haqi-local','invite-calendar');
const prepare=values['prepare-cdn'],cache=values['cdn-cache'];
if([prepare,cache,values['local-assets']].filter(v=>v!==undefined).length>1)throw Error('一次只能选择一种图片模式。');
const dist=join(root,'dist');
let media,images;
if(prepare!==undefined||cache!==undefined){
    if(!(prepare||cache)?.trim())throw Error('请指定图片缓存目录。');
    let rows;
    if(bundled)rows=__INVITE_CDN_ROWS__;
    else{
        const url=pathToFileURL(join(root,'scripts/invite_image_index.mjs')).href;
        rows=(await import(/* @vite-ignore */url)).collectInviteImages(root);
    }
    if(prepare){
        const summary=await prepareCdnImages(rows,prepare,dist,{
            onProgress:({ready,total})=>console.log('已核验',ready+'/'+total)
        });
        console.log('CDN 图片就绪',JSON.stringify(summary));
    }else{
        images=openCdnImages(rows,cache,dist);
        console.log('已核对正式 CDN 图片',images.size);
    }
}
if(values['local-assets']){
    if(bundled)throw Error('本地素材模式仅用于包含归档的源码工作区。');
    if(origin&&!/^(localhost|127\.0\.0\.1|[\w.-]+\.test)$/.test(new URL(origin).hostname)){
        throw Error('本地素材仅用于隔离的离线验证。');
    }
    const url=pathToFileURL(join(root,'scripts/invite_assets.mjs')).href;
    const {prepareInviteAssets}=await import(/* @vite-ignore */url);
    const prepared=await prepareInviteAssets(root);
    media=prepared.files;
    console.log('已核对本机归档',media.size);
}
if(!prepare){
    const {server,build}=createInviteServer({dist,dir,origin,media,images,expectedBuild:bundled?__INVITE_BUILD__:null});
    server.listen(port,'127.0.0.1',()=>{
        console.log('哈奇邀请服务',build,'仅监听 127.0.0.1:'+port);
        console.log(origin?'已配置同机 HTTPS 网关来源 '+origin:'本地入口 http://127.0.0.1:'+port+'/Haqi.html');
    });
}
