// A loopback origin for a private trial, independent of Vite and its dev APIs.
import {createServer} from 'node:http';
import {isIP} from 'node:net';
import {createHash,randomUUID} from 'node:crypto';
import {createReadStream,mkdirSync,readFileSync,realpathSync,statSync,unlinkSync,writeFileSync} from 'node:fs';
import {join,extname,relative,sep,isAbsolute} from 'node:path';
import {pipeline} from 'node:stream';
import {brotliCompressSync,constants,gzipSync} from 'node:zlib';
import {collectReleaseFiles,releaseFingerprint} from './release_quality_gate.mjs';
import {createRoamRooms,roamMiddleware} from './roam_rooms.mjs';
import {createTideRooms,tideMiddleware} from './tide_rooms.mjs';
import * as walks from '../js/roam_core.js';
import * as tides from '../js/tide_core.js';

const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.txt':'text/plain'};
const mediaTypes={'.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png',
    '.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.m4a':'audio/mp4','.woff2':'font/woff2'};
const loopback=new Set(['127.0.0.1','::1','::ffff:127.0.0.1']);
const directHost=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i;

function gateway(origin){
    if(!origin)return null;
    const url=new URL(origin);
    if(url.protocol!=='https:'||url.origin!==origin)throw Error('请提供完整 HTTPS 来源，不含路径、查询或尾部斜线。');
    return url;
}

// Prepare variants once, before accepting either friend. Never compress a large
// pack in a request handler while the room is waiting for a heartbeat.
function textSnapshot(raw,mime,sha256){
    const gzip=raw.length>=1024?gzipSync(raw,{level:5}):null;
    const br=raw.length>=32*1024?brotliCompressSync(raw,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}):null;
    return {identity:raw,gzip,br,mime,sha256};
}

function release(dist){
    const files=collectReleaseFiles(dist),index=new Map();
    for(const {path,sha256} of files){
        if(path!=='Haqi.html'&&!/^(assets|data)\//.test(path))continue;
        const mime=types[extname(path)];
        if(!mime)continue;
        const raw=readFileSync(join(dist,path));
        index.set(path,textSnapshot(raw,mime,sha256));
    }
    for(const name of ['Haqi.html','data/adventure.json','data/kids.json']){
        if(!index.has(name))throw Error('缺少构建文件 '+name+'，请先执行 npm run build。');
    }
    return {index,build:releaseFingerprint(files)};
}

function selectEncoding(header='',item){
    const weights=new Map();
    for(const part of header.toLowerCase().split(',')){
        const [name,...params]=part.split(';').map(s=>s.trim());
        if(!name)continue;
        const q=params.length===1&&/^q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.exec(params[0]);
        weights.set(name,params.length?(q?Number(q[1]):0):1);
    }
    const wildcard=weights.get('*');
    const quality=name=>item[name]?(weights.get(name)??wildcard??0):0;
    const br=quality('br'),gzip=quality('gzip');
    // Unspecified identity is the fallback, except if *;q=0 excludes it.
    const identity=weights.get('identity')??(wildcard===0?0:null);
    if(identity>Math.max(br,gzip))return 'identity';
    if(br>0&&br>=gzip)return 'br';
    if(gzip>0)return 'gzip';
    return identity===0?null:'identity';
}

function sendText(req,res,item){
    res.setHeader('Vary','Accept-Encoding');
    const coding=selectEncoding(req.headers['accept-encoding'],item);
    if(!coding)return res.writeHead(406).end();
    const data=item[coding];
    const suffix={identity:'',gzip:'-gz',br:'-br'}[coding];
    const tag='"'+item.sha256+suffix+'"';
    if(coding!=='identity')res.setHeader('Content-Encoding',coding);
    res.setHeader('ETag',tag);
    // Revalidate names across version changes. Even an old open tab can finish
    // using the byte snapshot with which this process started.
    res.setHeader('Cache-Control','no-cache');
    if(req.headers['if-none-match']===tag)return res.writeHead(304).end();
    res.setHeader('Content-Type',item.mime+'; charset=utf-8');
    res.setHeader('Content-Length',data.byteLength);
    res.end(req.method==='HEAD'?null:data);
}

function sendMedia(req,res,file,mime){
    const {size}=statSync(file);
    const range=req.headers.range;
    let start=0,end=size-1;
    if(range){
        const match=/^bytes=(\d*)-(\d*)$/.exec(range);
        if(match){
            start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
            if(match[1]&&match[2])end=Math.min(end,Number(match[2]));
        }
        if(!match||!Number.isSafeInteger(start)||start>end){
            return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();
        }
        res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
        res.statusCode=206;
    }
    res.setHeader('Content-Type',mime);
    res.setHeader('Cache-Control','private, max-age=300');
    res.setHeader('Accept-Ranges','bytes');
    res.setHeader('Content-Length',end-start+1);
    if(req.method==='HEAD')return res.end();
    pipeline(createReadStream(file,{start,end}),res,()=>{});
}

// A misconfigured state path must fail before accepting either friend.
function checkCalendar(dist,dir){
    if(!dir)return;
    mkdirSync(dir,{recursive:true,mode:0o700});
    const offset=relative(realpathSync(dist),realpathSync(dir));
    if(!isAbsolute(offset)&&offset!=='..'&&!offset.startsWith('..'+sep)){
        throw Error('约定目录必须位于网页目录之外。');
    }
    const probe=join(dir,'.write-'+randomUUID());
    writeFileSync(probe,'',{flag:'wx',mode:0o600});
    unlinkSync(probe);
}

function activateImages(index){
    const page=index.get('Haqi.html');
    const html=page.identity.toString();
    if(!html.includes('<head>'))throw Error('入口缺少 head');
    const raw=Buffer.from(html.replace('<head>','<head><meta name="haqi-invite-images" content="verified-v1">'));
    index.set('Haqi.html',textSnapshot(raw,page.mime,createHash('sha256').update(raw).digest('hex')));
}

function sendImage(req,res,{sha256,data}){
    const tag='"'+sha256+'"';
    res.setHeader('ETag',tag);
    res.setHeader('Cache-Control','private, no-cache');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    if(req.headers['if-none-match']===tag)return res.writeHead(304).end();
    res.setHeader('Content-Type','image/webp');
    res.setHeader('Content-Length',data.length);
    res.end(req.method==='HEAD'?null:data);
}

export function createInviteServer({dist,dir,origin,media,images,expectedBuild}){
    const edge=gateway(origin);
    checkCalendar(dist,dir);
    const {index,build}=release(dist);
    if(expectedBuild&&build!==expectedBuild)throw Error('邀请服务和网页版本不一致，请重新打包。');
    if(images){
        if(media||!images.size)throw Error('邀请图片模式不能与离线素材混用');
        activateImages(index);
    }
    const roam=createRoamRooms({rules:walks,dir}),tide=createTideRooms({rules:tides});
    roam.sweep();
    // Only the configured, same-host TLS terminator supplies a client address.
    // Never derive the allowed web origin from untrusted forwarded headers.
    const route=edge?{externalOrigin:edge.origin,clientAddress:req=>req.headers['x-real-ip']}:{};
    const rooms=new Map([['/__roam',roamMiddleware(()=>roam,route)],['/__tide',tideMiddleware(()=>tide,route)]]);
    const server=createServer({requestTimeout:15000,headersTimeout:10000},(req,res)=>{
        const {host,origin:pageOrigin}=req.headers;
        res.setHeader('X-Content-Type-Options','nosniff');
        res.setHeader('Referrer-Policy','same-origin');
        res.setHeader('Cache-Control','no-store');
        if(!loopback.has(req.socket.remoteAddress))return res.writeHead(403).end();
        if(edge){
            if(host!==edge.host||req.headers['x-forwarded-proto']!=='https'||!isIP(req.headers['x-real-ip']??'')){
                return res.writeHead(403).end();
            }
        }else if(!directHost.test(host))return res.writeHead(403).end();
        const handler=rooms.get(req.url);
        if(handler){
            if(!pageOrigin)return res.writeHead(403).end();
            return handler(req,res);
        }
        if(req.method!=='GET'&&req.method!=='HEAD')return res.writeHead(405,{Allow:'GET, HEAD'}).end();
        if(req.url==='/__invite/health'){
            return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({
                build,rooms:['roam','tide'],assets:media?'local':'cdn',
                ...(images?{verifiedImages:images.size}:{})
            }));
        }
        if(req.url.startsWith('/__invite/images/')){
            const image=images?.get(req.url);
            return image?sendImage(req,res,image):res.writeHead(404).end();
        }
        if(req.url==='/favicon.ico')return res.writeHead(204).end();
        let url,key;
        try{
            url=new URL(req.url,'http://localhost');
            key=decodeURIComponent(url.pathname.slice(1));
        }catch{return res.writeHead(400).end();}
        if(!key||key==='Haqi.html'){
            if(media&&!url.searchParams.has('assets'))url.searchParams.set('assets','local');
            // On this host there is no offline archive. Old bookmarks from
            // the isolated preview should keep their language and invitation.
            if(images&&url.searchParams.get('assets')==='local')url.searchParams.delete('assets');
            const target='/Haqi.html'+url.search;
            // No fragment in Location. Browsers retain the friend's #roam code
            // without transmitting it to the web server.
            if(req.url!==target)return res.writeHead(302,{Location:target}).end();
        }
        const item=index.get(key);
        if(item)return sendText(req,res,item);
        const file=media?.get(key),mime=mediaTypes[extname(key)];
        if(file&&mime){
            try{return sendMedia(req,res,file,mime);}catch{return res.writeHead(404).end();}
        }
        res.writeHead(404).end();
    });
    const timer=setInterval(()=>{
        try{roam.sweep();}
        catch{console.warn('约定清理失败，请检查目录权限。稍后将重试。');}
        tide.sweep();
    },30000);
    timer.unref();
    server.once('close',()=>clearInterval(timer));
    return {server,build};
}
