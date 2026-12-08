import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../js/adventure/earth_controller.js',import.meta.url),'utf8');
const map=source.match(/    async function openEarthMap\(focus = null\) \{[\s\S]*?(?=\n    async function travelEarth)/)?.[0];
assert.ok(map);
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function harness(){
 const state={save:{zone:'town'},roleStorage:{},roleEpoch:1,roleStore:{owner:'one',catalog:{activeId:'hero'}},stage:'world',panel:'earthmap',world:{},assets:{}};
 const atlas=deferred(),places=deferred(),atlasStarted=deferred(),placesStarted=deferred();
 const effects={loads:[],renders:[],toasts:[],actions:[]};
 const record=name=>(...args)=>{effects.actions.push({name,args});return {};};
 const context=vm.createContext({getContext:()=>state,earthViewTicket:0,nodes:{overlay:{}},earthView:null,
  renderEarthLoading:(_node,data)=>effects.loads.push(data),renderEarthAtlas:(_node,data,actions)=>{effects.renders.push({data,actions});return {};},
  getEarth:async()=>({atlas:()=>{atlasStarted.resolve();return atlas.promise;},viewport:record('viewport')}),
  earthPlaces:{read:()=>{placesStarted.resolve();return places.promise;},add:record('add'),remove:record('remove')},
  toast:text=>effects.toasts.push(text),close:record('close'),openPanel:record('panel'),switchWorldMap:record('switch'),browseWorldPortal:record('portal'),travelEarth:record('travel'),attachMapServers:record('attach')});
 vm.runInContext(map+'\nthis.open=openEarthMap;',context);
 return {state,effects,context,atlas,places,atlasReady:atlasStarted.promise,placesReady:placesStarted.promise,open:()=>context.open()};
}
const reasons=['save','epoch','owner','role','storage','stage','panel','ticket'];
function change(h,reason){
 if(reason==='save')h.state.save={...h.state.save};
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='title';
 if(reason==='panel')h.state.panel='settings';
 if(reason==='ticket')h.context.earthViewTicket++;
}
for(const phase of ['atlas','places'])for(const reason of reasons)for(const failure of [false,true])test('earth map '+phase+' ignores '+reason+(failure?' error':' result'),async()=>{
 const h=harness(),pending=h.open();await h.atlasReady;
 if(phase==='places'){h.atlas.resolve({});await h.placesReady;}
 change(h,reason);
 if(phase==='atlas'){
  if(failure)h.atlas.reject(Error('old atlas'));else h.atlas.resolve({});
  h.places.resolve({});
 }else if(failure)h.places.reject(Error('old places'));else h.places.resolve({});
 await pending;assert.equal(h.effects.renders.length,0);assert.equal(h.effects.loads.length,1);assert.deepEqual(h.effects.toasts,[]);
});
for(const reason of reasons)test('old earth map callbacks ignore '+reason,async()=>{
 const h=harness(),pending=h.open();h.atlas.resolve({});h.places.resolve({});await pending;
 const actions=h.effects.renders[0].actions;h.effects.actions=[];change(h,reason);
 actions.close();actions.localMap();actions.switchWorld();actions.portal({});await actions.viewport({});await actions.addFavorite({});await actions.removeFavorite('one');await actions.travel({});
 assert.deepEqual(h.effects.actions,[]);
});
test('current map callbacks remain usable and place read failure is recoverable',async()=>{
 const h=harness(),pending=h.open();h.atlas.resolve({});await h.placesReady;h.places.reject(Error('local storage'));await pending;
 assert.equal(h.effects.renders.length,1);assert.equal(h.effects.toasts.length,1);
 const actions=h.effects.renders[0].actions;h.effects.actions=[];
 actions.close();actions.localMap();actions.switchWorld();actions.portal({});await actions.viewport({});await actions.addFavorite({});await actions.removeFavorite('one');await actions.travel({});
 assert.deepEqual(h.effects.actions.map(row=>row.name),['close','panel','switch','portal','viewport','add','remove','travel']);
});
test('current atlas failure exposes a working retry',async()=>{
 const h=harness(),pending=h.open();h.atlas.reject(Error('offline'));await pending;
 assert.equal(h.effects.loads.at(-1).message,'offline');assert.equal(typeof h.effects.loads.at(-1).retry,'function');
});
