import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../js/home/home_session_controller.js',import.meta.url),'utf8');
const enterSource=source.slice(source.indexOf(' async function enter(row)'),source.indexOf(' async function back()'));
const flush=()=>new Promise(setImmediate);
function deferred(){let reject;const promise=new Promise((_,fail)=>{reject=fail;});return {promise,reject};}
function fixture(){
 const practice=deferred(),errors=[],drains=[];
 const state={active:true};
 const sandbox=vm.createContext({
  check(){if(!state.active)throw Error('inactive');},valid:()=>state.active,
  spellEpoch:0,mutation:Promise.resolve(),pending:null,editHistory:{clear(){}},entryTicket:0,entering:false,retryEntry:null,
  showLoading(){},loadTicket:0,voice:{async cancel(){}},recording:null,selection:null,preview:null,wish:null,
  petCtrl:{resetPetFurnitureVisit(){}},pets:[],parts:{},remote:null,
  STARTER_ROOM_ID:'starter',STARTER_ROOM_SPAWN:{x:0,y:0},initialPosition:{x:0,y:0},
  store:{async get(id){return {id};},async read(){return {$selection:{version:1}};}},
  home:null,camera:{},hero:{},showRoofs:false,secondHero:{},secondDestination:null,secondPath:[],
  clearInput(){},destination:null,walkPath:[],build:false,walkChunk:null,
  visitElapsed:0,visitClock:0,performance:{now:()=>0},visitCheckpoint:0,nextPetThink:0,
  onScene(){},status:'',roster(){},emit(){},async loadChunks(){},async warmHero(){},
  view:{async prepare(){}},loading:{hide(){}},
  drainPractice(id){drains.push(id);return drains.length===1?practice.promise:Promise.resolve();},
  error:e=>errors.push(e.message),
 });
 vm.runInContext(enterSource+'\nthis.enter=enter;',sandbox);
 return {sandbox,state,errors,drains,practice};
}

for(const change of ['list','other-home','same-home-reentry','inactive'])test(`old practice receipt failure cannot block ${change}`,async()=>{
 const f=fixture();await f.sandbox.enter({id:'first'});
 if(change==='list')f.sandbox.home=null;
 if(change==='other-home')await f.sandbox.enter({id:'second'});
 if(change==='same-home-reentry')await f.sandbox.enter({id:'first'});
 if(change==='inactive')f.state.active=false;
 f.practice.reject(Error('storage unavailable'));await flush();
 assert.equal(f.sandbox.pending,null,'an old entry must not install a retry on the current screen');
 assert.deepEqual(f.errors,[]);
});

test('current entry retains a failed practice receipt retry for its original home',async()=>{
 const f=fixture();await f.sandbox.enter({id:'first'});
 f.practice.reject(Error('storage unavailable'));await flush();
 assert.deepEqual(f.errors,['storage unavailable']);
 assert.equal(typeof f.sandbox.pending,'function');
 await f.sandbox.pending();assert.deepEqual(f.drains,['first','first']);
});
