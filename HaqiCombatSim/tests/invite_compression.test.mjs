import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {request} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {brotliDecompressSync,gunzipSync} from 'node:zlib';
import {createInviteServer} from '../scripts/invite_host.mjs';

const page='<head></head><body>'+'哈奇'.repeat(8000)+'</body>';
const pack=JSON.stringify({islands:'营地 地形 主角'.repeat(4000)});
const decode={br:brotliDecompressSync,gzip:gunzipSync,identity:bytes=>bytes};
async function fixture(t,cached=false){
    const dist=mkdtempSync(join(tmpdir(),'haqi-text-'));
    t.after(()=>rmSync(dist,{recursive:true,force:true}));
    mkdirSync(join(dist,'data'));
    writeFileSync(join(dist,'Haqi.html'),page);
    writeFileSync(join(dist,'data/adventure.json'),pack);
    writeFileSync(join(dist,'data/kids.json'),'{}');
    const images=cached?new Map([['/__invite/images/sample.webp',{}]]):undefined;
    const {server}=createInviteServer({dist,images});
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    t.after(()=>server.close());
    // Raw HTTP keeps compressed bytes and Content-Length observable.
    return (encoding,{path='/data/adventure.json',method='GET',tag}={})=>new Promise((resolve,reject)=>{
        const headers={};
        if(encoding!==undefined)headers['Accept-Encoding']=encoding;
        if(tag)headers['If-None-Match']=tag;
        const req=request({host:'127.0.0.1',port:server.address().port,method,path,headers},res=>{
            const chunks=[];
            res.on('data',chunk=>chunks.push(chunk));
            res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}));
            res.on('error',reject);
        });
        req.on('error',reject);
        req.end();
    });
}

test('private text snapshots respect encoding preferences and explicit exclusions',async t=>{
    const send=await fixture(t);
    for(const [accept,expected] of [
        ['gzip, deflate, br','br'],['gzip;q=0.4, BR; Q=0.400','br'],
        ['br;q=0.2,gzip;q=0.8','gzip'],['gzip, br;q=0','gzip'],
        ['gzip;q=0,*;q=0.6','br'],['br;q=0, *;q=1','gzip'],
        ['gzip;q=0,br;q=0','identity'],['br;q=0.3,identity;q=0.5','identity'],
        ['br;q=invalid','identity'],['','identity'],[undefined,'identity'],
        ['br, *;q=0','br'],['gzip;q=0.5, identity;q=0','gzip'],
    ]){
        const r=await send(accept);
        assert.equal(r.status,200,accept);
        assert.equal(r.headers['content-encoding']??'identity',expected,accept);
        assert.equal(decode[expected](r.body).toString(),pack,accept);
    }
    for(const accept of ['*;q=0','identity;q=0,br;q=0,gzip;q=0']){
        const r=await send(accept);
        assert.equal(r.status,406);
        assert.equal(r.headers.vary,'Accept-Encoding');
        assert.equal(r.body.length,0);
    }
    const small=await send('br,gzip',{path:'/data/kids.json'});
    assert.equal(small.headers['content-encoding'],undefined);
    assert.equal(small.body.toString(),'{}');
});

test('variant lengths, conditional responses and validators follow the actual cached entry HTML',async t=>{
    const plain=await fixture(t),cached=await fixture(t,true);
    const marked=page.replace('<head>','<head><meta name="haqi-invite-images" content="verified-v1">');
    const path='/Haqi.html',tags=new Set();
    for(const [send,html] of [[plain,page],[cached,marked]]){
        for(const coding of ['identity','gzip','br']){
            const r=await send(coding,{path,tag:[...tags].at(-1)});
            assert.equal(r.status,200);
            assert.equal(decode[coding](r.body).toString(),html);
            assert.equal(Number(r.headers['content-length']),r.body.length);
            const tag=r.headers.etag;
            assert.ok(tag&&!tags.has(tag));tags.add(tag);
            const head=await send(coding,{path,method:'HEAD'});
            const unchanged=await send(coding,{path,tag});
            assert.equal(head.status,200);
            assert.equal(unchanged.status,304);
            assert.equal(head.headers['content-length'],r.headers['content-length']);
            for(const response of [head,unchanged]){
                assert.equal(response.body.length,0);
                assert.equal(response.headers.etag,tag);
                assert.equal(response.headers['content-encoding'],r.headers['content-encoding']);
                assert.equal(response.headers.vary,'Accept-Encoding');
                assert.equal(response.headers['cache-control'],'no-cache');
            }
        }
    }
});
