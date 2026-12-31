import assert from 'node:assert/strict';
import test from 'node:test';
import {createInviteCampPrimer} from '../js/island_scene_loading.js';
import {createScheduledTerrainCache} from '../js/terrain_tile_scheduler.js';
import {createIslandTerrainRasterizer} from '../js/island_terrain_rasterizer.js';

const world={w:2048,h:2048,layout:{}};
const rect={x:350,y:380,w:230,h:660}; // 2 columns, 3 rows
const canvas=()=>({getContext:()=>({translate(){},scale(){}})});
function replace(t,name,value){
    const prev=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>{if(prev)Object.defineProperty(globalThis,name,prev);else delete globalThis[name];});
}
function clock(t,deadline){
    const timers=new Map(),frames=new Map();let id=0;
    replace(t,'setTimeout',(cb,ms)=>{
        if(ms)return deadline(cb,ms);
        timers.set(++id,cb);return id;
    });
    replace(t,'clearTimeout',key=>timers.delete(key));
    replace(t,'requestAnimationFrame',cb=>{frames.set(++id,cb);return id;});
    replace(t,'cancelAnimationFrame',key=>frames.delete(key));
    return {timers,frames,tick(){
        const [key,fn]=timers.entries().next().value;
        timers.delete(key);fn();
    }};
}

test('visible WebKit tiles yield between tasks without waiting for a display frame per slice',t=>{
    const io=clock(t);let time=0,completed=0;
    const cache=createScheduledTerrainCache({createCanvas:canvas,entryBudget:12,now:()=>time,
        paint:function*(){for(let i=0;i<15;i++){time++;yield;}completed++;}});
    const entry=()=>cache.prepare(world,rect,1,[],{visibleOnly:true});
    const first=entry();assert.equal(first.total,6);assert.equal(first.ready,0);
    assert.equal(io.frames.size,0);assert.equal(completed,0);
    io.tick();assert.equal(time,12);assert.equal(completed,0);
    let budget=40;
    while(io.timers.size){assert.ok(--budget);assert.equal(io.timers.size,1);io.tick();}
    assert.equal(completed,6);assert.equal(entry().ready,6);
    assert.equal(io.frames.size,0);assert.equal(io.timers.size,0);
    cache.prepare(world,rect);
    assert.equal(io.frames.size,1);assert.equal(io.timers.size,0);
    const start=time;
    const frame=io.frames.values().next().value;
    io.frames.clear();frame();io.tick();
    assert.equal(time-start,4);
    cache.clear();assert.equal(io.frames.size,0);
});

test('entry cancellation clears posted timers and a hidden page waits for a frame',t=>{
    const io=clock(t),doc={hidden:false};replace(t,'document',doc);
    let painted=0;
    const cache=createScheduledTerrainCache({createCanvas:canvas,paint:function*(){painted++;yield;}});
    const enter=()=>cache.prepare(world,rect,1,[],{visibleOnly:true});
    enter();cache.clear();assert.equal(io.timers.size,0);
    enter();assert.equal(io.timers.size,1);assert.equal(painted,0);
    doc.hidden=true;io.tick();assert.equal(painted,0);assert.equal(io.timers.size,0);
    assert.equal(io.frames.size,1);cache.clear();assert.equal(io.frames.size,0);
    enter();assert.equal(io.timers.size,0);assert.equal(io.frames.size,1);cache.clear();
});

test('stalled worker switches to the same full painter without waiting for the walking timeout',async t=>{
    let limit,expire,terminated=0,tiles=0;
    const io=clock(t,(fn,ms)=>{limit=ms;expire=fn;return 100;});
    replace(t,'Worker',class {postMessage(){} terminate(){terminated++;}});
    replace(t,'OffscreenCanvas',class {});
    replace(t,'createImageBitmap',async()=>({close(){}}));
    const rasterize=createIslandTerrainRasterizer({images:{}});
    const cache=createScheduledTerrainCache({createCanvas:canvas,rasterize,paint:function*(){tiles++;yield;}});
    const prepare=()=>cache.prepare(world,rect,1,[],{visibleOnly:true});
    prepare();io.tick();await new Promise(setImmediate);
    assert.equal(limit,2500);assert.equal(prepare().ready,0);
    expire();await new Promise(setImmediate);
    assert.equal(terminated,1);assert.equal(cache.stats().mode,'fallback');
    while(io.timers.size)io.tick();
    assert.equal(prepare().ready,6);assert.equal(tiles,6);cache.clear();
});

function preview(){
    const paints=[],requests=[];
    let allow=true;
    const ctx={stage:'title',world:{zone:'camp',layout:{}},save:{position:{x:0,y:0}},
        assets:{warmScenery:w=>new Promise((resolve,reject)=>requests.push({w,resolve,reject}))},
        renderer:{prepareScene:(...args)=>paints.push(args)},roleStore:{owner:null,catalog:{roles:[]}}};
    const run=createInviteCampPrimer(()=>ctx,()=>allow);
    return {ctx,paints,requests,run,leave(){allow=false;}};
}

test('invite preview reuses the title world once and never opens gameplay',async()=>{
    const {ctx,paints,requests,run}=preview();
    const first=run();await run();assert.equal(requests.length,1);assert.equal(paints.length,0);
    assert.equal(requests[0].w,ctx.world);requests[0].resolve();await first;await run();
    assert.deepEqual(paints,[[ctx.world,ctx.save,{visibleOnly:true}]]);
    assert.equal(ctx.stage,'title');assert.equal(requests.length,1);
    assert.deepEqual(ctx.roleStore.catalog.roles,[]);
});

test('late preview work is discarded on role, account, engine, map or screen change',async()=>{
    for(const change of [
        h=>h.leave(),h=>h.ctx.world={...h.ctx.world},h=>h.ctx.assets={...h.ctx.assets},
        h=>h.ctx.renderer={...h.ctx.renderer},h=>h.ctx.save={...h.ctx.save},
        h=>h.ctx.stage='world',h=>h.ctx.roleStore.owner='other',h=>h.ctx.roleStore.catalog.roles.push({}),
    ]){
        const h=preview(),waiting=h.run();change(h);h.requests[0].resolve();await waiting;
        assert.equal(h.paints.length,0);
    }
});

test('preview is optional on other islands or an interrupted warm-up',async()=>{
    const h=preview();h.ctx.world.zone='town';await h.run();assert.equal(h.requests.length,0);
    h.ctx.world.zone='camp';const first=h.run();h.requests[0].reject(Error('interrupted'));await first;
    assert.equal(h.paints.length,0);
    const second=h.run();assert.equal(h.requests.length,2);h.requests[1].resolve();await second;
    assert.equal(h.paints.length,1);
});
