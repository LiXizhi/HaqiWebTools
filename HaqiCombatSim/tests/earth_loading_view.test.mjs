import test from 'node:test';
import assert from 'node:assert/strict';
import {createEarthController} from '../js/adventure/earth_controller.js';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';

function fixture(service){
    const states=[];let entered=0;
    const nodes={overlay:{},entry:{hidden:false}};
    const state={save:{zone:'earth'},stage:'world',roleStorage:{},roleStore:{catalog:{activeId:'one'}},assets:{content:{}},world:{}};
    const {commitSave}=createSaveCommitter({getContext:()=>state,saveLocal(){},paintHud(){},queueCloudSave(){}});
    const controller=createEarthController({
        nodes,
        getContext:()=>state,
        commitSave,
        toast(){},
        enterWorld:async()=>entered++,
        showTitle(){},
        showTeleportEffect(){},
        islandSocial:()=>({refreshEarth(){}}),
        showEarthSceneLoadingFn:(loadingState,actions)=>states.push({state:loadingState,actions}),
        getEarthFn:()=>service,
        earthPlacesClient:{visit:async()=>{}},
    });
    return {controller,states,state,nodes,get entered(){return entered;},run:()=>controller.travelEarth({lon:114,lat:22})};
}
test('earth travel forwards preparation progress to the shared loading view before entry',async()=>{
    const f=fixture({prepare:async(_geo,{onProgress})=>{onProgress({done:5,total:6,message:'正在准备地图显示…'});return {position:{x:1,y:2},world:{}};}});
    await f.run();assert.equal(f.states[0].state.phase,'assets');assert.equal(f.states[1].state.phase,'map');assert.equal(f.states[1].state.done,5);assert.equal(f.entered,1);
});
test('earth preparation failure keeps the shared window retryable',async()=>{
    const f=fixture({prepare:async()=>{throw Error('网络失败');}});await f.run();
    assert.equal(f.states.at(-1).state.phase,'error');assert.equal(f.states.at(-1).state.message,'网络失败');assert.equal(typeof f.states[0].actions.retry,'function');assert.equal(f.entered,0);
});
test('cancelling while the earth service loads prevents a late preparation request',async()=>{
    let resolve;const service=new Promise(r=>resolve=r),f=fixture(service);const pending=f.run();f.controller.closeAll();
    resolve({prepare:()=>assert.fail('cancelled travel prepared a scene')});await pending;assert.equal(f.entered,0);
});

test('earth travel accepts one destination at a time and allows another after arrival',async()=>{
    const prepared=[],arrivals=[];let finish;
    const f=fixture({prepare:geo=>{prepared.push(geo);return new Promise(resolve=>{finish=()=>{arrivals.push(geo);resolve({position:{x:geo.lon,y:geo.lat},world:{}});};});}});
    const first=f.controller.travelEarth({id:'one',name:'第一站',lon:114,lat:22});await Promise.resolve();
    await f.controller.travelEarth({id:'two',name:'第二站',lon:121,lat:31});
    assert.equal(prepared.length,1);finish();await first;
    assert.deepEqual(f.state.save.position,{x:114,y:22});
    const next=f.controller.travelEarth({id:'two',name:'第二站',lon:121,lat:31});await Promise.resolve();finish();await next;
    assert.deepEqual(arrivals.map(geo=>geo.id),['one','two']);assert.deepEqual(f.state.save.position,{x:121,y:31});assert.equal(f.entered,2);
});

for(const reset of ['closeAll','resetSession'])test(`${reset} lets the next destination arrive without a late previous destination overwriting it`,async()=>{
    const pending=new Map();
    const f=fixture({prepare:geo=>new Promise(resolve=>pending.set(geo.id,()=>resolve({position:{x:geo.lon,y:geo.lat},world:{id:geo.id}})))});
    const old=f.controller.travelEarth({id:'old',lon:114,lat:22});await Promise.resolve();f.controller[reset]();
    const current=f.controller.travelEarth({id:'current',lon:121,lat:31});await Promise.resolve();
    pending.get('current')();await current;pending.get('old')();await old;
    assert.equal(f.entered,1);assert.deepEqual(f.state.save.position,{x:121,y:31});assert.equal(f.state.assets.content.earthWorld.id,'current');
});

for(const invalidation of ['closeAll','resetSession','role-change'])test(`earth restore ignores a service loaded after ${invalidation}`,async()=>{
    let resolve,prepared=0;const service=new Promise(r=>resolve=r),f=fixture(service);
    f.state.setPanel=panel=>{f.state.panel=panel;};
    const original=f.state.save;
    original.position={x:180,y:90};
    const pending=f.controller.restoreEarthWorld(original,null);
    if(invalidation==='role-change')f.state.save={zone:'camp'};
    else f.controller[invalidation]();
    resolve({rules:{unitsPerDegree:1},prepare:()=>{prepared++;return {world:{},position:{x:1,y:2}};}});
    assert.equal(await pending,false);
    assert.equal(prepared,0);
    assert.equal(f.states.length,0);
    assert.equal(f.state.panel,undefined);
    assert.equal(f.nodes.entry.hidden,false);
    assert.equal(f.state.assets.content.earthWorld,undefined);
});

test('earth restore retries a failed preparation, reuses its world, and rejects cancelled cached service continuations',async()=>{
    let prepared=0;
    const world={id:'restored'},service={rules:{unitsPerDegree:1},prepare:async()=>{
        if(++prepared===1)throw Error('map unavailable');
        service.world=world;return {world,position:{x:181,y:89}};
    }};
    const f=fixture(service),save=f.state.save;
    save.position={x:180,y:90};save.pendingEncounter={id:'unfinished'};
    f.state.setPanel=panel=>{f.state.panel=panel;};
    assert.equal(await f.controller.restoreEarthWorld(save,null),false);
    assert.equal(f.states.at(-1).state.phase,'error');
    assert.match(f.states.at(-1).state.message,/原存档和未结束的战斗已保留/);
    assert.equal(typeof f.states[0].actions.retry,'function');
    assert.deepEqual(save.position,{x:180,y:90});
    assert.deepEqual(save.pendingEncounter,{id:'unfinished'});
    assert.equal(await f.controller.restoreEarthWorld(save,null),true);
    assert.equal(f.state.assets.content.earthWorld,world);
    assert.deepEqual(save.position,{x:181,y:89});
    const shown=f.states.length;
    assert.equal(await f.controller.restoreEarthWorld(save,null),true);
    assert.equal(prepared,2);assert.equal(f.states.length,shown);
    const late=f.controller.restoreEarthWorld(save,null);
    f.controller.closeAll();f.nodes.entry.hidden=false;
    assert.equal(await late,false);
    assert.equal(f.nodes.entry.hidden,false);assert.equal(prepared,2);
    assert.equal(f.states.length,shown);
});
