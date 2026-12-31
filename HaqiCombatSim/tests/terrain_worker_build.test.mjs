import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {runInNewContext} from 'node:vm';
import {build} from 'vite';
import {createIslandTerrainRasterizer} from '../js/island_terrain_rasterizer.js';

test('Vite bundles the island and home terrain workers with their drawing modules',async()=>{
    // Exercise Vite's worker transform without a site build, SDK lookup or disk output.
    const root=fileURLToPath(new URL('../',import.meta.url));
    const {output}=await build({
        configFile:false,root,base:'./',publicDir:false,logLevel:'silent',
        build:{write:false,target:'es2022',rollupOptions:{
            input:fileURLToPath(new URL('../js/home/home_terrain_cache.js',import.meta.url)),
            preserveEntrySignatures:'strict',
        }},
    });
    const entry=output.filter(file=>file.type==='chunk').map(file=>file.code).join('\n');
    for(const name of ['island_terrain_worker','home_terrain_worker']){
        const asset=output.find(file=>file.type==='asset'&&file.fileName.startsWith('assets/'+name+'-')&&file.fileName.endsWith('.js'));
        assert.ok(asset,'missing compiled worker '+name);
        assert.ok(entry.includes(asset.fileName.split('/').pop()),'unreferenced '+asset.fileName);
        const self={};
        runInNewContext(Buffer.from(asset.source).toString(),{self},{filename:asset.fileName});
        assert.equal(typeof self.onmessage,'function');
    }
});

test('source terrain workers stay lazy and accept a custom worker URL',async t=>{
    const seen=[];
    const originals=['Worker','OffscreenCanvas','createImageBitmap'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
    t.after(()=>{for(const [key,value] of originals){if(value)Object.defineProperty(globalThis,key,value);else delete globalThis[key];}});
    globalThis.OffscreenCanvas=class {};
    globalThis.createImageBitmap=async()=>{};
    globalThis.Worker=class {
        constructor(url,options){seen.push([url.href,options.type]);}
        postMessage({id}){if(id)this.onmessage({data:{id,atlases:[],bitmap:{close(){}}}});}
        terminate(){}
    };
    const alt=new URL('./custom.js',import.meta.url);
    const a=createIslandTerrainRasterizer({images:{}});
    const b=createIslandTerrainRasterizer({images:{}},{workerUrl:alt});
    assert.equal(seen.length,0);
    for(const render of [a,b]){await render({}, {},516,1);render.dispose();}
    assert.deepEqual(seen,[[new URL('../js/island_terrain_worker.js',import.meta.url).href,'module'],[alt.href,'module']]);
});
