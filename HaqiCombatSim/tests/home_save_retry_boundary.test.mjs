import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../js/home/home_session_controller.js',import.meta.url),'utf8');
function deferred(){let resolve,reject;const promise=new Promise((ok,fail)=>{resolve=ok;reject=fail;});return {promise,resolve,reject};}
function fixture(){
 const save=deferred(),events=[];let active=true,calls=0;
 const job=()=>{calls++;return save.promise;};
 const state=vm.createContext({pending:job,retrying:null,mutation:Promise.resolve(),status:'未保存',
  check(){if(!active)throw Error('inactive');},valid:()=>active,emit(){events.push(state.status);},error(e){events.push(e.message);}});
 const callback=source.match(/retry:(async\(\)=>\{[^\n]+\}),\r?\n\s+close:/)?.[1];
 if(callback)vm.runInContext(`this.retry=${callback};`,state);
 else{const start=source.indexOf(' function retrySave()'),end=source.indexOf(' async function refresh()',start);assert.ok(start>=0&&end>start);vm.runInContext(source.slice(start,end)+'\nthis.retry=retrySave;',state);}
 return {state,save,events,job,get calls(){return calls;},invalidate(){active=false;}};
}
const flush=()=>new Promise(setImmediate);

test('repeated save retry waits for one write and never announces early success',async()=>{
 const f=fixture(),first=f.state.retry(),second=f.state.retry();await flush();
 assert.equal(f.calls,1);assert.deepEqual(f.events,[]);
 f.save.resolve();await Promise.all([first,second]);assert.deepEqual(f.events,['已保存到本机']);assert.equal(f.state.pending,null);
});

test('navigation waiting on home mutations also waits for a save retry',async()=>{
 const f=fixture(),retry=f.state.retry();let left=false;const leaving=f.state.mutation.then(()=>{left=true;});await flush();assert.equal(left,false);
 f.save.resolve();await Promise.all([retry,leaving]);assert.equal(left,true);
});

test('a failed current retry retains the same operation for another attempt',async()=>{
 const f=fixture(),retry=f.state.retry();f.save.reject(Error('storage unavailable'));await retry;
 assert.equal(f.state.pending,f.job);assert.deepEqual(f.events,['storage unavailable']);
});

test('a retry ending after account change cannot restore a stale pending operation',async()=>{
 const f=fixture(),retry=f.state.retry();await flush();f.invalidate();f.save.reject(Error('storage unavailable'));await retry;
 assert.equal(f.state.pending,null);assert.deepEqual(f.events,[]);
});

test('a retry ending after account change cannot announce success',async()=>{
 const f=fixture(),retry=f.state.retry();await flush();f.invalidate();f.save.resolve();await retry;assert.deepEqual(f.events,[]);
});

test('clicking retry without pending work leaves the current status alone',async()=>{
 const f=fixture();f.state.pending=null;await f.state.retry();assert.equal(f.calls,0);assert.deepEqual(f.events,[]);assert.equal(f.state.status,'未保存');
});
