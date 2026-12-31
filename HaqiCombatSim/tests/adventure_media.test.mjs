import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {assetMode,assetUrl,lazyImageUrl,validateMediaManifest} from '../js/adventure_media_core.js';
import {validateMedia} from '../scripts/lib/asset_decode.mjs';
const load=n=>JSON.parse(fs.readFileSync(new URL(`../data/adventure/${n}.json`,import.meta.url)));
test('all hosts default to permanent Keepwork CDN; local source mode is explicit',()=>{
    assert.equal(assetMode('game.keepwork.com'),'cdn');assert.equal(assetMode('192.168.1.8'),'cdn');
    for(const host of ['localhost','127.0.0.1','[::1]'])assert.equal(assetMode(host),'cdn');
    assert.equal(assetMode('localhost','?assets=cdn'),'cdn');assert.equal(assetMode('192.168.1.8','?assets=local'),'local');assert.throws(()=>assetMode('localhost','?assets=wrong'));
    assert.equal(assetMode('game.keepwork.com','','local'),'local');assert.equal(assetMode('game.keepwork.com','?assets=cdn','local'),'cdn');assert.equal(assetMode('localhost','','cdn'),'cdn');
});
test('asset policy rejects temporary/offsite URLs, traversal and missing required references',()=>{
    const media=load('media'),source=load('assets');assert.equal(validateMediaManifest(media,source,'cdn'),96);
    assert.equal(assetUrl(media.entries.sprites),media.entries.sprites.cdn);
    for(const cdn of ['https://unpkg.com/image.webp','https://cdn.keepwork.com/image.webp?token=x','http://cdn.keepwork.com/x.webp',null])assert.throws(()=>assetUrl({cdn},'cdn'));
    assert.throws(()=>assetUrl({local:'assets/adventure/../private.webp'},'local'));
    const broken=structuredClone(media);delete broken.entries.sprites;assert.throws(()=>validateMediaManifest(broken,source));
});
test('本地坐骑与骑手图集按坐骑目录读取，其余素材及 CDN 规则不变',()=>{
    const {mounts,sheets}=load('mount-catalog');
    const images=mounts.filter(m=>m.art?.cdn).map(m=>['mount:'+m.id,m.art]);
    images.push(...Object.entries(sheets).map(([id,art])=>['mount-sheet:'+id,art]));
    assert.ok(images.length>0);
    for(const [id,art] of images){
        const local=lazyImageUrl(id,art,'local');
        assert.equal(local,'demos/mount-lab/'+art.local);
        assert.ok(fs.existsSync(new URL('../'+local,import.meta.url)),local);
        assert.equal(lazyImageUrl(id,art),art.cdn);
        assert.throws(()=>lazyImageUrl('npc:1',art,'local'));
    }
    assert.throws(()=>lazyImageUrl('mount:1',{local:'assets/../foo-000000000000.webp'},'local'));
    assert.throws(()=>lazyImageUrl('mount:1',{local:images[0][1].local,cdn:'https://example.org/a.webp'},'cdn'));
});
test('all prepared WebP/audio files match published hashes, sizes, dimensions and source entries',()=>{
    const media=load('media');
    for(const [id,row]of Object.entries(media.entries)){
        const bytes=fs.readFileSync(new URL(`../${row.local}`,import.meta.url));
        assert.equal(bytes.length,row.size,id);assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256,id);
        const dimensions=validateMedia(row.local,bytes);if(dimensions){assert.deepEqual(dimensions,{width:row.width,height:row.height},id);assert.ok(bytes.length<=200000,`${id} exceeds 200KB`);}
    }
});
