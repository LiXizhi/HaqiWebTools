import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {collectInviteImages} from '../scripts/invite_image_index.mjs';
import {projectRuntimeData} from '../scripts/package_runtime_data.mjs';

const sprite={local:'assets/adventure/sprites.webp',cdn:'https://cdn.keepwork.com/haqi/sprites.webp',sha256:'a'.repeat(64),size:123};
const intro={local:'assets/prologue/tree.webp',cdn:'https://cdn.keepwork.com/keepwork/haqi/prologue/tree.webp',sha256:'b'.repeat(64),size:456};
const pet={local:'assets/adventure/pets/cat.webp',cdn:'https://cdn.keepwork.com/maisi/magichaqi/pet/cat.webp'};

function fixture(t){
    const root=mkdtempSync(join(tmpdir(),'haqi-image-index-'));
    t.after(()=>rmSync(root,{recursive:true,force:true}));
    const write=(name,value)=>{
        const path=join(root,name);
        mkdirSync(dirname(path),{recursive:true});
        writeFileSync(path,JSON.stringify(value));
    };
    const pack=(other={})=>write('dist/data/adventure.json',{
        schemaVersion:1,files:{'data/adventure/media.json':{entries:{sprites:sprite}},...other},
    });
    write('dist/data/prologue/art.json',{entries:{tree:intro}});
    pack();
    return {root,pack,write};
}

test('仅以同版运行时 JSON 和摘要生成排序清单，无需媒体文件、声音、第三方库或网站素材',t=>{
    const {root,pack,write}=fixture(t);
    const shard={local:'assets/adventure/hanzi/shard.webp',cdn:'https://cdn.keepwork.com/keepwork/cdn/shard.webp'};
    const hash='c'.repeat(64);
    pack({other:[pet,sprite,{local:'assets/adventure/jump.ogg',cdn:'https://cdn.keepwork.com/haqi/jump.ogg'},
        {local:'assets/adventure/music.wav',cdn:'https://cdn.keepwork.com/haqi/music.wav'},
        {local:'vendor/sdk.js',cdn:'https://cdn.keepwork.com/sdk/vendor.js'}]});
    write('dist/data/adventure/hanzi/item.json',{...shard,webpSha256:hash,sha256:'d'.repeat(64)});
    write('dist/data/official-website.json',{...sprite,size:1});
    write('data/adventure/pets.json',{entries:[{...pet,sha256:hash,bytes:987},
        {...pet,local:'assets/adventure/not-in-runtime.webp'}]});
    assert.deepEqual(collectInviteImages(root),[
        {...shard,sha256:hash,size:null},{...pet,sha256:hash,size:987},sprite,intro,
    ]);
    assert.equal(existsSync(join(root,'assets')),false);
});

test('项目实际投影由对应源码 JSON 补全，坐骑短地址和同源地址映射到唯一文件',t=>{
    const {root,write,pack}=fixture(t),files={};
    const source=name=>JSON.parse(readFileSync(new URL('../'+name,import.meta.url)));
    for(const name of ['card-frames','npc-art','shop-icons','skill-art','pets','mount-catalog']){
        const path='adventure/'+name+'.json',data=source('data/'+path);
        files['data/'+path]=projectRuntimeData(path,data);
        write('data/'+path,data);
    }
    const mounts=source('demos/mount-lab/assets.json');
    write('demos/mount-lab/assets.json',mounts);
    const standing=mounts.standing;
    const local='demos/mount-lab/'+standing.local;
    pack({...files,alias:{local,cdn:standing.cdn}});
    const index=collectInviteImages(root);
    assert.ok(index.length>900);
    assert.deepEqual(index.filter(r=>r.cdn===standing.cdn),[
        {local,cdn:standing.cdn,sha256:standing.sha256,size:standing.bytes},
    ]);
    assert.ok(index.every(r=>/^[a-f0-9]{64}$/.test(r.sha256)&&r.size>0&&r.size<=200000));
    assert.equal(new Set(index.map(r=>r.local)).size,index.length);
});

test('无法匹配完整摘要、版本冲突和超限图片全部中止打包',t=>{
    const {root,write,pack}=fixture(t);
    pack({pet});
    assert.throws(()=>collectInviteImages(root),/缺少完整 SHA-256/);
    write('data/adventure/pets.json',{...pet,cdn:pet.cdn.replace('cat','dog'),sha256:'c'.repeat(64)});
    assert.throws(()=>collectInviteImages(root),/不同 CDN/);
    for(const bad of [{sha256:'a'.repeat(12)},{sha256:'b'.repeat(64)},{size:0},{size:124},{size:200001}]){
        pack({bad:{...sprite,...bad}});
        assert.throws(()=>collectInviteImages(root),/SHA-256|大小/);
    }
    pack({bad:{...sprite,local:'assets/bird-000000000000.webp'}});
    assert.throws(()=>collectInviteImages(root),/SHA-256/);
});

test('拒绝任意来源、临时地址、越界路径及丢失的入口图集',t=>{
    const {root,pack}=fixture(t);
    for(const cdn of ['http://cdn.keepwork.com/haqi/a.webp','https://cdn.keepwork.com.evil.test/haqi/a.webp',
        'https://name@cdn.keepwork.com/haqi/a.webp',sprite.cdn+'?key=1',sprite.cdn+'#a',
        'https://cdn.keepwork.com/haqi/../a.webp','https://cdn.keepwork.com/haqi/%2e%2e/a.webp']){
        pack({bad:{...sprite,cdn}});
        assert.throws(()=>collectInviteImages(root),/永久 Keepwork CDN/);
    }
    for(const local of ['assets/adventure/../x.webp','/assets/adventure/a.webp','assets/foreign/a.webp','demos/other/assets/a.webp']){
        pack({bad:{...sprite,local}});
        assert.throws(()=>collectInviteImages(root),/路径无效/);
    }
    pack({'data/adventure/media.json':{}});
    assert.throws(()=>collectInviteImages(root),/启动图集/);
});
