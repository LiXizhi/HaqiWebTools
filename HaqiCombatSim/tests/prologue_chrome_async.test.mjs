import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const app=fs.readFileSync(new URL('../js/prologue/prologue_app.js',import.meta.url),'utf8');
const handlers=app.slice(app.indexOf('    langBtn.onclick='),app.indexOf('    skipBtn.onclick='))
 .replace("import('../promo/promo_narration.js')",'loadNarration()');
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};}
function harness(){
 const module=deferred(),locale=[],spoken=[],created=[],stops=[];let loads=0;
 const context=vm.createContext({
  disposed:false,epoch:0,localeChange:0,narrationLoading:null,narration:null,readAloud:false,
  pair:{native:'zh-CN',target:'ja'},languagePair:(native,target)=>({native,target}),
  langBtn:{},readBtn:{attributes:{},setAttribute(k,v){this.attributes[k]=v;}},status:{textContent:''},
  CHROME:{readFail:{'zh-CN':'unavailable',en:'unavailable'}},paintChrome(){},
  onLocaleChange:()=>{const request=deferred();locale.push(request);return request.promise;},
  current:{beat:{type:'line',text:'light'}},say:async beat=>{spoken.push(beat);},
  loadNarration:()=>{loads++;return module.promise;},
 });
 vm.runInContext(handlers,context);
 const factory=()=>{const speaker={stop:()=>stops.push(speaker)};created.push(speaker);return speaker;};
 return {context,module,locale,spoken,created,stops,get loads(){return loads;},
  load:()=>module.resolve({createPromoNarration:factory})};
}

for(const change of ['exit','scene'])test('a delayed language switch does not restart a line after '+change,async()=>{
 const h=harness(),pending=h.context.langBtn.onclick();
 if(change==='exit')h.context.disposed=true;else h.context.epoch++;
 h.locale[0].resolve();await pending;assert.equal(h.spoken.length,0);
});
test('only the newest language change refreshes the current subtitle',async()=>{
 const h=harness(),first=h.context.langBtn.onclick(),last=h.context.langBtn.onclick();
 h.locale[1].resolve();await last;h.locale[0].resolve();await first;assert.equal(h.spoken.length,1);
});
for(const change of ['exit','off'])test('a delayed read-aloud import creates no narrator after '+change,async()=>{
 const h=harness(),pending=h.context.readBtn.onclick();
 if(change==='exit')h.context.disposed=true;else await h.context.readBtn.onclick();
 h.load();await pending;assert.equal(h.created.length,0);
});
test('rapid read-aloud off/on shares its pending import and creates one narrator',async()=>{
 const h=harness(),first=h.context.readBtn.onclick();await h.context.readBtn.onclick();
 const last=h.context.readBtn.onclick();assert.equal(h.loads,1);
 h.load();await Promise.all([first,last]);assert.equal(h.created.length,1);assert.equal(h.context.readAloud,true);
 await h.context.readBtn.onclick();assert.equal(h.stops.length,1);
});
test('an import failure after leaving does not update a detached read-aloud control',async()=>{
 const h=harness(),pending=h.context.readBtn.onclick();h.context.disposed=true;
 h.module.reject(Error('offline'));await pending;assert.equal(h.context.status.textContent,'');
});
test('an active read-aloud import failure reports fallback and permits another click',async()=>{
 const h=harness(),pending=h.context.readBtn.onclick();h.module.reject(Error('offline'));await pending;
 assert.equal(h.context.readAloud,false);assert.equal(h.context.readBtn.attributes['aria-pressed'],'false');
 assert.equal(h.context.status.textContent,'unavailable');assert.equal(h.context.narrationLoading,null);
});
