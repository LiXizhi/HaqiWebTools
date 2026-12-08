import test from 'node:test';
import assert from 'node:assert/strict';

let instance=0;
const fresh=()=>import('../js/locale.js?recovery='+(++instance));

test('a failed dictionary remains retryable on an explicit language selection',async()=>{
 const locale=await fresh();let attempts=0;
 const fetchText=async()=>{if(++attempts===1)throw new Error('offline');return '设置||Settings';};
 await locale.loadLocaleFiles(['en'],fetchText);
 assert.equal(locale.hasLocale('en'),false);assert.equal(locale.textFor('设置','en'),'设置');
 await locale.loadLocaleFiles(['en'],fetchText);assert.equal(attempts,1);
 await locale.loadLocaleFiles(['en'],fetchText,{retryFailed:true});
 assert.equal(attempts,2);assert.equal(locale.hasLocale('en'),true);assert.equal(locale.textFor('设置','en'),'Settings');
 await locale.loadLocaleFiles(['en'],fetchText,{retryFailed:true});assert.equal(attempts,2);
});

test('concurrent explicit retries share one request and keep other cached dictionaries',async()=>{
 const locale=await fresh(),calls=[];
 await locale.loadLocaleFiles(['en','ja'],async file=>{calls.push(file);if(file.endsWith('/ja.txt'))throw Error('offline');return '设置||Settings';});
 let finish;const fetchText=file=>{calls.push(file);return new Promise(resolve=>{finish=resolve;});};
 const a=locale.loadLocaleFiles(['en','ja','ja'],fetchText,{retryFailed:true});
 const b=locale.loadLocaleFiles(['ja'],fetchText,{retryFailed:true});
 await Promise.resolve();assert.equal(calls.length,3);finish('设置||設定');await Promise.all([a,b]);
 assert.equal(locale.textFor('设置','en'),'Settings');assert.equal(locale.textFor('设置','ja'),'設定');
});

test('a synchronously failing transport falls back safely and can recover later',async()=>{
 const locale=await fresh();let attempts=0;
 await locale.loadLocaleFiles(['ko'],()=>{attempts++;throw Error('transport unavailable');});
 assert.equal(attempts,1);assert.equal(locale.hasLocale('ko'),false);
 await locale.loadLocaleFiles(['ko'],async()=> '设置||설정',{retryFailed:true});
 assert.equal(locale.hasLocale('ko'),true);assert.equal(locale.textFor('设置','ko'),'설정');
});
