// Private invitation hosts can prepare a complete snapshot of the exact CDN
// responses ahead of the session. No URL ever comes from a browser request.
import {createHash,randomUUID} from 'node:crypto';
import {lstatSync,mkdirSync,readFileSync,realpathSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {isAbsolute,join,relative,resolve,sep} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const maxSize=200000;
const digest=buf=>createHash('sha256').update(buf).digest('hex');

function approved(rows){
    const index=new Map(),sizes=new Map();
    for(const {cdn,sha256,size} of rows){
        if(!/^https:\/\/cdn\.keepwork\.com\/[\w./-]+\.webp$/.test(cdn)||cdn.includes('..')||
            new URL(cdn).href!==cdn||!/^[0-9a-f]{64}$/.test(sha256)||
            (size!==null&&!(Number.isInteger(size)&&size>0&&size<=maxSize))){
            throw Error('邀请图片清单无效');
        }
        const path='/__invite/images'+new URL(cdn).pathname;
        const prev=index.get(path);
        if(prev&&(prev.sha256!==sha256||prev.size!==size))throw Error('同一图片存在冲突的指纹');
        if(size!==null){
            if(sizes.has(sha256)&&sizes.get(sha256)!==size)throw Error('同一图片存在冲突的长度');
            sizes.set(sha256,size);
        }
        index.set(path,{cdn,sha256,size});
    }
    if(!index.size)throw Error('邀请图片清单为空');
    return index;
}

function directory(dir,dist,create){
    const outside=base=>{
        const rel=relative(realpathSync(dist),base);
        if(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep))throw Error('图片缓存必须放在网站目录之外');
    };
    outside(resolve(dir));
    if(create)mkdirSync(dir,{recursive:true,mode:0o700});
    const base=realpathSync(dir);
    outside(base);
    return base;
}

function verify(row,data){
    if(data.length>maxSize||(row.size!==null&&row.size!==data.length)||
        data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP'||digest(data)!==row.sha256){
        throw Error('CDN 图片校验失败 '+row.sha256.slice(0,12));
    }
    return data;
}

function cached(row,file){
    const stat=lstatSync(file,{throwIfNoEntry:false});
    if(!stat)return null;
    if(!stat.isFile())throw Error('图片缓存只能使用普通文件');
    if(stat.size>maxSize)return null;
    const bytes=readFileSync(file);
    try{return verify(row,bytes);}catch{return null;}
}

async function download(row,request,timeoutMs){
    const signal=AbortSignal.timeout(timeoutMs);
    const res=await request(row.cdn,{redirect:'error',credentials:'omit',signal});
    const chunks=[];
    let total=0;
    if(res.status!==200||Number(res.headers.get('content-length'))>maxSize||!res.body){
        await res.body?.cancel();
        throw Error('CDN 响应无效 '+res.status);
    }
    for await(const part of res.body){
        total+=part.byteLength;
        if(total>maxSize)throw Error('图片超过大小上限');
        chunks.push(part);
    }
    return verify(row,Buffer.concat(chunks,total));
}

// A private, resumable preparation step. Partial writes and interrupted
// downloads never replace verified bytes. A bad network must not turn one
// invocation into thousands of sequential timeouts.
export async function prepareCdnImages(rows,dir,dist,{
    request=fetch,timeoutMs=12000,retryMs=650,onProgress=()=>{}
}={}){
    const images=approved(rows),root=directory(dir,dist,true);
    const sources=new Map();
    for(const row of images.values()){
        if(!sources.has(row.sha256))sources.set(row.sha256,[]);
        sources.get(row.sha256).push(row);
    }
    const queue=[...sources.values()];
    const report={images:images.size,total:queue.length,ready:0,reused:0,bytes:0,requests:0};
    let cursor=0,consecutive=0,halt=false;
    const errors=[];
    const work=async()=>{
        while(!halt&&cursor<queue.length){
            const choices=queue[cursor++],row=choices[0],dest=join(root,row.sha256+'.webp');
            let bytes=cached(row,dest);
            if(bytes)report.reused++;
            else{
                let problem;
                for(let i=0;i<2&&!halt;i++){
                    if(i)await delay(retryMs);
                    report.requests++;
                    try{bytes=await download(choices[i]||row,request,timeoutMs);break;}
                    catch(err){problem=err;}
                }
                if(!bytes){
                    if(++consecutive>=6)halt=true;
                    errors.push(row.sha256.slice(0,12)+' '+(problem?.cause?.code||problem?.message||'暂停'));
                    continue;
                }
                consecutive=0;
                const temp=dest+'.'+randomUUID()+'.part';
                try{
                    writeFileSync(temp,bytes,{mode:0o600,flag:'wx'});
                    renameSync(temp,dest);
                }finally{rmSync(temp,{force:true});}
            }
            report.ready++;
            report.bytes+=bytes.length;
            if(report.ready%100===0)onProgress({...report});
        }
    };
    await Promise.all(Array.from({length:4},work));
    if(errors.length)throw Error('邀请图片未就绪 '+report.ready+'/'+report.total+'，恢复后重跑准备命令可续传。'+errors.slice(0,3).join(' | '));
    return report;
}

// Verify once before listening and hold the checked bytes. A file replacement
// while two friends are playing must not change their artwork or leak files.
export function openCdnImages(rows,dir,dist){
    const root=directory(dir,dist,false),index=approved(rows),buffers=new Map();
    for(const row of index.values()){
        const file=join(root,row.sha256+'.webp');
        row.data=buffers.get(row.sha256)||cached(row,file);
        if(!row.data)throw Error('邀请图片缓存缺失或损坏，重跑 --prepare-cdn。'+row.sha256.slice(0,12));
        buffers.set(row.sha256,row.data);
    }
    return index;
}
