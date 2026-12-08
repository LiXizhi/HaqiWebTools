import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as nextTurn} from 'node:timers/promises';
import {createHomeCloud} from '../js/home/home_cloud.js';

function deferred(){let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};}
function fixture(){
 const path='homes/role/index.json',files=new Map([[path,{version:1,entries:{alpha:{id:'alpha',revision:'old',parts:{}},beta:{id:'beta',revision:'old',parts:{}}}}]]);
 let revision=0,active=true;
 const writes=[],store={snapshot:async id=>({home:{id,name:id,seed:1,baseRevision:'old',parts:{},revision:0},parts:{}}),acknowledge:async()=>{}};
 const io={read:async key=>structuredClone(files.get(key)||null),write:async(key,value)=>{writes.push(key);files.set(key,structuredClone(value));}};
 const cloud=createHomeCloud({store,io,roleId:'role',catalog:{},uuid:()=>`revision${++revision}`,valid:()=>active});
 function pauseFirstWrite(){const started=deferred(),release=deferred(),write=io.write;let first=true;io.write=async(key,value)=>{if(first){first=false;started.resolve();await release.promise;}return write(key,value);};return {started:started.promise,release:release.resolve};}
 return {cloud,io,files,path,writes,pauseFirstWrite,invalidate:()=>{active=false;}};
}

test('deleting a home during upload does not restore it when the upload finishes',async()=>{
 const f=fixture();await f.cloud.list();const gate=f.pauseFirstWrite(),upload=f.cloud.sync('alpha');await gate.started;
 const deletion=f.cloud.remove('alpha');await nextTurn();gate.release();await Promise.all([upload,deletion]);
 assert.deepEqual(Object.keys(f.files.get(f.path).entries),['beta']);
});

test('concurrent home deletions both remain deleted',async()=>{
 const f=fixture();await f.cloud.list();const gate=f.pauseFirstWrite(),first=f.cloud.remove('alpha');await gate.started;
 const second=f.cloud.remove('beta');await nextTurn();gate.release();await Promise.all([first,second]);
 assert.deepEqual(f.files.get(f.path).entries,{});
});

test('failed deletion does not prevent a later home upload',async()=>{
 const f=fixture(),write=f.io.write;let first=true;f.io.write=async(...args)=>{if(first){first=false;throw Error('offline');}return write(...args);};
 const failed=assert.rejects(f.cloud.remove('beta'),/offline/),upload=f.cloud.sync('alpha');await Promise.all([failed,upload]);
 assert.equal(f.files.get(f.path).entries.alpha.revision,'revision1');assert.ok(f.files.get(f.path).entries.beta);
});

test('a directory refresh cannot overwrite later deletion state in the cache',async()=>{
 const f=fixture();await f.cloud.list();const started=deferred(),release=deferred(),read=f.io.read;let first=true;
 f.io.read=async key=>{const snapshot=await read(key);if(first){first=false;started.resolve();await release.promise;}return snapshot;};
 const refresh=f.cloud.list(true);await started.promise;const deletion=f.cloud.remove('alpha');await nextTurn();release.resolve();await Promise.all([refresh,deletion]);
 await f.cloud.remove('beta');assert.deepEqual(f.files.get(f.path).entries,{});
});

test('queued deletion stops when the account changes during the preceding upload',async()=>{
 const f=fixture();await f.cloud.list();const gate=f.pauseFirstWrite(),upload=assert.rejects(f.cloud.sync('alpha'),/角色或账号已变化/);await gate.started;
 const deletion=assert.rejects(f.cloud.remove('beta'),/角色或账号已变化/);f.invalidate();gate.release();await Promise.all([upload,deletion]);
 assert.equal(f.writes.length,1);assert.ok(f.files.get(f.path).entries.beta);
});
