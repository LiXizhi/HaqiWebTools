import test from 'node:test';
import assert from 'node:assert/strict';
import {createSceneNavigationController} from '../js/adventure/scene_navigation_controller.js';

function harness(){
 const state={save:{position:{x:10,y:10}},world:{zone:'camp'},stage:'world',panel:null,dialog:null,roleEpoch:1,roleStorage:{},roleStore:{owner:'guest',catalog:{activeId:'a'}},fishingLoadEpoch:0,keys:new Set(),path:[],destination:null,joystick:{x:0,y:0},heldPointer:null};
 const requests=[],events=[];const doc=globalThis.document;globalThis.document={hidden:false};
 state.assets={content:{fishing:{}},loadFishing:()=>new Promise((resolve,reject)=>requests.push({resolve,reject}))};
 state.bumpFishingLoadEpoch=()=>++state.fishingLoadEpoch;
 const controller=createSceneNavigationController({getContext:()=>state,model:()=>({save:state.save}),sceneFishing:{start:()=>events.push('start')},toast:message=>events.push(message)});
 return {state,requests,events,controller,restore:()=>{globalThis.document=doc;},start:()=>controller.startFishing({x:100000,y:100000})};
}
const changes={save:h=>{h.state.save=structuredClone(h.state.save);},storage:h=>{h.state.roleStorage={};},epoch:h=>{h.state.roleEpoch++;},owner:h=>{h.state.roleStore.owner='other';},role:h=>{h.state.roleStore.catalog.activeId='b';},world:h=>{h.state.world={zone:'camp'};},stage:h=>{h.state.stage='title';},panel:h=>{h.state.panel='pet';},dialog:h=>{h.state.dialog={};},hidden:()=>{document.hidden=true;},keys:h=>{h.state.keys.add('right');},path:h=>{h.state.path.push({x:20,y:20});},position:h=>{h.state.save.position.x+=10;},destination:h=>{h.state.destination={x:20,y:20};},joystick:h=>{h.state.joystick.x=1;},pointer:h=>{h.state.heldPointer={active:true};}};
for(const [name,change]of Object.entries(changes))for(const failed of [false,true])test(`${name}: obsolete fishing ${failed?'failure stays quiet':'load cannot open'}`,async()=>{
 const h=harness();try{const pending=h.start();assert.equal(h.requests.length,1);change(h);if(failed)h.requests[0].reject(Error('offline'));else h.requests[0].resolve();await pending;assert.deepEqual(h.events,[]);}finally{h.restore();}
});
test('current fishing load starts and a current failure remains retryable',async()=>{
 const h=harness();try{let pending=h.start();h.requests[0].reject(Error('offline'));await pending;assert.equal(h.events.length,1);assert.match(h.events[0],/加载失败/);pending=h.start();h.requests[1].resolve();await pending;assert.equal(h.events.at(-1),'start');}finally{h.restore();}
});
test('a newer fishing request supersedes both success and failure',async()=>{
 for(const failed of [false,true]){const h=harness();try{const first=h.start(),second=h.start();if(failed)h.requests[0].reject(Error('offline'));else h.requests[0].resolve();await first;assert.deepEqual(h.events,[]);h.requests[1].resolve();await second;assert.deepEqual(h.events,['start']);}finally{h.restore();}}
});

test('结伴到岸加载中离队时不补开钓鱼，之后可独自点海面',async()=>{
 const h=harness();
 try{
  let together=true;
  const pending=h.controller.startFishing({x:100000,y:100000},()=>together);
  together=false;
  h.requests[0].resolve();await pending;
  assert.deepEqual(h.events,[]);
  const solo=h.start();h.requests[1].resolve();await solo;
  assert.deepEqual(h.events,['start']);
 }finally{h.restore();}
});
