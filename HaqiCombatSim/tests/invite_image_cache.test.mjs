import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {prepareCdnImages,openCdnImages} from '../scripts/invite_image_cache.mjs';
import {createInviteServer} from '../scripts/invite_host.mjs';

const image=Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==','base64');
const sha256=createHash('sha256').update(image).digest('hex');
const entry={cdn:'https://cdn.keepwork.com/haqi/v1/a.webp',sha256,size:image.length};
const row2={...entry,cdn:'https://cdn.keepwork.com/haqi/v1/b.webp'};
const snapshot='/__invite/images/haqi/v1/a.webp';
const broken=Buffer.from(image);
broken[20]^=1;
function tree(t){
    const root=mkdtempSync(join(tmpdir(),'haqi-cdn-')),dist=join(root,'dist'),dir=join(root,'verified');
    t.after(()=>rmSync(root,{recursive:true,force:true}));
    mkdirSync(join(dist,'data'),{recursive:true});
    writeFileSync(join(dist,'Haqi.html'),'<html><head></head><body>camp</body></html>');
    for(const name of ['adventure','kids'])writeFileSync(join(dist,'data',name+'.json'),'{}');
    const load=()=>openCdnImages([entry,row2],dir,dist);
    const prepare=(request,rows=[entry,row2],opts={})=>prepareCdnImages(rows,dir,dist,{request,retryMs:1,...opts});
    return {load,prepare,dist,dir,file:join(dir,sha256+'.webp')};
}

test('one fetch for equal digests, interrupted downloads never replace a good file, resume offline',async t=>{
    const {prepare,load,dir,file}=tree(t);
    let calls=0;
    const first=await prepare(async(url,o)=>{
        assert.equal(url,calls?row2.cdn:entry.cdn);
        assert.equal(o.redirect,'error');
        assert.equal(o.credentials,'omit');
        if(!calls++)throw Error('reset');
        return new Response(image);
    });
    assert.deepEqual(first,{images:2,total:1,ready:1,reused:0,bytes:image.length,requests:2});
    const reuse=await prepare(()=>assert.fail('must not reconnect'));
    assert.equal(reuse.reused,1);
    const ready=load();
    writeFileSync(file,broken);
    assert.deepEqual(ready.get(snapshot).data,image);
    assert.throws(load,/缺失或损坏/);
    await assert.rejects(prepare(()=>new Response(broken)),/校验失败/);
    assert.deepEqual(readFileSync(file),broken);
    assert.deepEqual(readdirSync(dir),[sha256+'.webp']);
    await prepare(()=>new Response(image));
    assert.deepEqual(load().get(snapshot).data,image);
});
test('cold CDN timeout, oversized bodies, redirect and non-WebP responses fail closed',async t=>{
    const {prepare,dir}=tree(t);
    let aborted=0;
    await assert.rejects(prepare((url,{signal})=>new Promise((resolve,reject)=>{
        signal.addEventListener('abort',()=>{aborted++;reject(Error('timeout'));});
    }),[entry],{timeoutMs:18}),/timeout/);
    assert.equal(aborted,2);
    for(const output of [()=>new Response(Buffer.alloc(200001)),()=>Response.redirect('https://example.test/'),
        ()=>new Response(image,{status:206}),()=>new Response('<html>error</html>')]){
        await assert.rejects(prepare(output),/未就绪/);
    }
    assert.deepEqual(readdirSync(dir),[]);
});
test('an outage stops the batch early and retry reuses earlier verified images',async t=>{
    const {prepare}=tree(t);
    const rows=Array.from({length:55},(_,i)=>({...entry,cdn:'https://cdn.keepwork.com/haqi/'+i+'.webp',sha256:createHash('sha256').update('bad'+i).digest('hex')}));
    let calls=0;
    await assert.rejects(prepare(()=>{calls++;throw Error('down');},rows),/未就绪/);
    assert.ok(calls>=6&&calls<=18);
});
test('only catalogued official WebP images and an external private cache are eligible',async t=>{
    const {dist,dir,prepare}=tree(t);
    const request=()=>assert.fail('must be rejected before network');
    for(const cdn of ['http://cdn.keepwork.com/haqi/a.webp','https://cdn.keepwork.com:443/haqi/a.webp',
        'https://example.test/a.webp',entry.cdn+'?token=1',entry.cdn+'#a','https://cdn.keepwork.com/haqi/../a.webp',
        'https://cdn.keepwork.com/haqi/sound.ogg','https://cdn.keepwork.com/haqi/a.js']){
        await assert.rejects(prepare(request,[{...entry,cdn}]),/清单无效/);
    }
    await assert.rejects(prepare(request,[{...entry,sha256:'../x'}]),/清单无效/);
    await assert.rejects(prepare(request,[entry,{...entry,size:80}]),/冲突/);
    await assert.rejects(prepareCdnImages([entry],join(dist,'cache'),dist,{request}),/网站目录/);
    await prepare(()=>new Response(image),[{...entry,size:null}]);
    assert.equal(openCdnImages([{...entry,size:null}],dir,dist).size,1);
});

test('verified mode advertises a snapshot only on its own HTML and serves no arbitrary files',async t=>{
    const {prepare,load,dist}=tree(t);
    await prepare(()=>new Response(image));
    const start=async images=>{
        const {server}=createInviteServer({dist,images});
        server.listen(0,'127.0.0.1');
        await once(server,'listening');
        t.after(()=>server.close());
        return (p,opts)=>fetch('http://127.0.0.1:'+server.address().port+p,opts);
    };
    const plain=await start(),cached=await start(load());
    const home=await plain('/Haqi.html'),secure=await cached('/Haqi.html');
    assert.doesNotMatch(await home.text(),/haqi-invite-images/);
    assert.match(await secure.text(),/name="haqi-invite-images" content="verified-v1"/);
    assert.notEqual(home.headers.get('etag'),secure.headers.get('etag'));
    const legacy=await cached('/Haqi.html?lang=zh-CN&assets=local',{redirect:'manual'});
    assert.equal(legacy.status,302);
    assert.equal(legacy.headers.get('location'),'/Haqi.html?lang=zh-CN');
    assert.equal((await plain('/Haqi.html?assets=local',{redirect:'manual'})).status,200);
    assert.equal((await plain(snapshot)).status,404);
    assert.equal((await (await cached('/__invite/health')).json()).verifiedImages,2);
    const found=await cached(snapshot);
    assert.equal(found.headers.get('content-type'),'image/webp');
    assert.equal(found.headers.get('cross-origin-resource-policy'),'same-origin');
    assert.deepEqual(Buffer.from(await found.arrayBuffer()),image);
    assert.equal((await cached(snapshot,{headers:{'If-None-Match':found.headers.get('etag')}})).status,304);
    assert.equal((await cached(snapshot,{method:'HEAD'})).headers.get('content-length'),String(image.length));
    assert.equal((await cached(snapshot,{method:'POST'})).status,405);
    for(const address of [snapshot+'?source=evil',snapshot+'.map','/__invite/images/other.webp','/'+sha256+'.webp']){
        assert.equal((await cached(address)).status,404);
    }
});
