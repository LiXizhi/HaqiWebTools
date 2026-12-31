import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {prepareInviteAssets} from '../scripts/invite_assets.mjs';
import {projectRuntimeData} from '../scripts/package_runtime_data.mjs';
import {loadWorldImage} from '../js/adventure_image.js';
import {HeroRenderer} from '../js/hero_renderer.js';
import {warmSceneActors} from '../js/adventure_actor_assets.js';

const manifest = projectRuntimeData('adventure/media.json', JSON.parse(fs.readFileSync(new URL('../data/adventure/media.json', import.meta.url))));
const sprites = manifest.entries.sprites;
const webp = fs.readFileSync(new URL('../'+sprites.local, import.meta.url));

function setup(t) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(),'haqi-invite-test-'));
    t.after(() => fs.rmSync(dir,{recursive:true,force:true}));
    const root = fs.realpathSync.native(dir);
    const write = (file, data) => {
        const absolute = path.join(root,file);
        fs.mkdirSync(path.dirname(absolute),{recursive:true});
        fs.writeFileSync(absolute,data);
    };
    const pack = (entries, extra={}) => write('dist/data/adventure.json',JSON.stringify({
        schemaVersion:1, files:{'data/adventure/media.json':{entries}, ...extra}
    }));
    write(sprites.local,webp);
    pack({sprites});
    return {root,write,pack};
}

test('邀请服务只提供游戏清单中的媒体，支持坐骑目录别名、延迟图集和原版音频',async t=>{
    const {root,write,pack} = setup(t);
    const mount='assets/standing-'+createHash('sha256').update(webp).digest('hex').slice(0,12)+'.webp';
    const mountPath='demos/mount-lab/'+mount;
    const wav=Object.values(manifest.entries).find(a=>a.local.endsWith('.wav'));
    const other='assets/adventure/places/inn.webp';
    write(mountPath,webp);
    write(other,webp);
    write(wav.local,fs.readFileSync(new URL('../'+wav.local,import.meta.url)));
    write('assets/adventure/unrelated.webp',webp);
    write('dist/data/adventure/home/catalog.json',JSON.stringify({
        art:{...sprites,local:other,width:64,height:32,atlasWidth:sprites.width,atlasHeight:sprites.height}
    }));
    pack({sprites,wav},{
        mounts:[{local:mount,cdn:sprites.cdn},{local:mountPath,cdn:sprites.cdn}],
        source:{local:'assets/adventure/source-only.webp'}
    });
    const {files,summary}=await prepareInviteAssets(root);
    assert.deepEqual([...files.keys()].sort(),[sprites.local,wav.local,mountPath,other].sort());
    for(const [key,file] of files)assert.equal(file,path.join(root,key));
    assert.deepEqual(summary,{files:4,bytes:webp.length*3+wav.size,fingerprinted:4});
    assert.equal(fs.existsSync(path.join(root,'dist/assets')),false);
});

test('启动清单、源文件、哈希、声明尺寸和同一路径的冲突都在开服前拦截',async t=>{
    const {root,pack}=setup(t);
    for (const [entries,why] of [
        [{},/缺少启动图集/],
        [{sprites:{...sprites,local:'assets/adventure/missing.webp'}},/缺少本地邀请资源/],
        [{sprites:{...sprites,sha256:'0'.repeat(64)}},/哈希不符/],
        [{sprites,duplicate:{...sprites,sha256:'a'.repeat(64)}},/哈希不符/],
        [{sprites:{...sprites,width:1}},/尺寸不符/],
        [{sprites:{...sprites,size:13}},/大小不符/],
        [{sprites,unknown:{...sprites,local:'assets/other/x.webp'}},/路径无效/],
        [{sprites,escape:{...sprites,local:'assets/adventure/../foo.webp'}},/路径无效/],
        [{sprites:{...sprites,cdn:'https://example.org/other.webp'}},/永久 Keepwork/]
    ]) {
        pack(entries);
        await assert.rejects(prepareInviteAssets(root),why);
    }
});

function images(...events) {
    const seen=[];
    const createImage=()=>({
        set src(url) {
            this.url=url;
            seen.push(this);
            const kind=events.shift();
            if(kind==='ok')queueMicrotask(()=>this.onload());
            if(kind==='error')queueMicrotask(()=>this.onerror());
        },
        removeAttribute(name){this.removed=name;},
        async decode(){this.decoded=true;}
    });
    return {createImage,retryMs:1,seen};
}

test('短时掉线只重试一次，保持同一地址及匿名跨域方式，成功后等待解码',async()=>{
    for(const url of [sprites.local,sprites.cdn]){
        const env=images('error','ok');
        const image=await loadWorldImage(url,env);
        assert.equal(image,env.seen[1]);
        assert.equal(image.decoded,true);
        assert.deepEqual(env.seen.map(i=>[i.url,i.crossOrigin]),[[url,'anonymous'],[url,'anonymous']]);
        assert.ok(env.seen.every(i=>i.onload===null&&i.onerror===null));
    }
});

test('超时后放弃旧请求，永久故障退出且绝不切换到其他地址',async()=>{
    const timed=images('hang','ok');
    await loadWorldImage(sprites.local,{...timed,timeoutMs:12});
    assert.equal(timed.seen[0].removed,'src');
    assert.equal(timed.seen[0].onload,null);
    const offline=images('error','error','ok');
    await assert.rejects(loadWorldImage(sprites.cdn,offline),/无法加载图片/);
    assert.equal(offline.seen.length,2);
    const blob=images('error','ok');
    await assert.rejects(loadWorldImage('blob:private',{...blob,retry:false,label:'头像'}),/头像/);
    assert.equal(blob.seen.length,1);
});

test('重进场景可重试失败的角色外观，同一帧多人准备和重复绘制不产生额外请求',async()=>{
    const hero=new HeroRenderer({heads:{}},{mounts:[]});
    let calls=0;
    hero.prepare=async()=>({fallback:++calls===1});
    const save={appearance:'boy'};
    const state={world:{},save,hero,content:{pets:{}},socialActors:[{profile:{...save}}]};
    await assert.rejects(warmSceneActors(state),/角色外观加载失败/);
    for(let i=0;i<10;i++)await hero.ensure(hero.appearance(save));
    assert.equal(calls,1);
    await warmSceneActors(state);
    await warmSceneActors(state);
    assert.equal(calls,2);
});
