import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../js/adventure/prologue_controller.js',import.meta.url),'utf8')
 .replace(/^import .*;\r?\n/gm,'').replace('export function','function')
 .replace("import('../prologue/prologue_app.js')",'loadModule()');
function harness(){
 const state={save:{languageLearning:{enabled:true}},stage:'title',roleStorage:'a',roleStore:{owner:'owner',catalog:{activeId:'a'}}};
 const pending=[],effects=[],preferences={};let exit,mounted;
 const ready=new Promise(resolve=>{mounted=resolve;});
 const context=vm.createContext({console,document:{body:{},documentElement:{lang:'zh-CN'}},
  isLocaleId:id=>['zh-CN','en','ja','ko'].includes(id),displayLocale:()=> 'zh-CN',
  localStorage:{setItem:(key,value)=>{preferences[key]=value;}},LOCALE_PREF_KEY:'native',rememberSecondLocale:value=>{preferences.second=value;},
  loadLocaleFiles:(ids,unused,options)=>new Promise(resolve=>pending.push({ids,options,resolve})),
  configureLocale:config=>effects.push(config.locale),createPrologueLoading:()=>({dispose(){}}),
  loadModule:async()=>({mountPrologue:async()=>{const exited=new Promise(resolve=>{exit=resolve;});mounted();return {exited};}}),
 });
 vm.runInContext(source+'\nthis.factory=createPrologueController;',context);
 const controller=context.factory({getContext:()=>state,secondLocaleFor:()=> 'en',toast(){}});
 return {state,pending,effects,preferences,controller,document:context.document,ready,exit:()=>exit({finished:false})};
}
test('the last selected prologue language wins when dictionaries finish out of order',async()=>{
 const h=harness(),first=h.controller.setPrologueLocale('en','zh-CN'),last=h.controller.setPrologueLocale('ja','ko');
 h.pending[1].resolve();await last;h.pending[0].resolve();await first;
 assert.deepEqual(h.effects,['ja']);assert.equal(h.document.documentElement.lang,'ja');assert.deepEqual(h.preferences,{native:'ja',second:'ko'});
});
for(const field of ['save','stage','owner','role','storage'])test('prologue language completion ignores a changed '+field,async()=>{
 const h=harness(),request=h.controller.setPrologueLocale('en','zh-CN');
 if(field==='save')h.state.save={languageLearning:{}};
 else if(field==='stage')h.state.stage='world';
 else if(field==='owner')h.state.roleStore.owner='other';
 else if(field==='role')h.state.roleStore.catalog.activeId='b';
 else h.state.roleStorage='b';
 h.pending[0].resolve();await request;assert.deepEqual(h.effects,[]);assert.equal(h.document.documentElement.lang,'zh-CN');
});
test('exiting the prologue invalidates its pending language switch',async()=>{
 const h=harness(),playing=h.controller.runPrologue();await h.ready;
 const request=h.controller.setPrologueLocale('ja','en');h.exit();await playing;
 h.pending[0].resolve();await request;assert.deepEqual(h.effects,[]);
});
test('prologue language choice explicitly permits retrying a failed dictionary',async()=>{
 const h=harness(),request=h.controller.setPrologueLocale('en','ja');
 assert.equal(h.pending[0].options?.retryFailed,true);h.pending[0].resolve();await request;assert.deepEqual(h.effects,['en']);
});
