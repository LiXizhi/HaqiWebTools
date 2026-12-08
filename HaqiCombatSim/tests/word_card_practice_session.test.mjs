import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const text=fs.readFileSync(new URL('../js/learning/word_card_practice.js',import.meta.url),'utf8');
const source=text.slice(text.indexOf('const el=')).replace('export function','function');
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.classList={add(){}};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(){} addEventListener(){} showModal(){} focus(){} remove(){}
}
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function harness({delayed=false}={}){
 const state={save:{zone:'camp',languageLearning:{target:'en'}},storage:{},epoch:1,owner:'guest',role:'first',stage:'world',panel:'hanzi-memory',content:{}};
 const effects=[],loading=deferred(),writing=deferred();let dialogue,guard,delayWrite=false;
 const sandbox=vm.createContext({structuredClone,AbortController,crypto:{randomUUID:()=> 'receipt'},setInterval:fn=>{guard=fn;return 1;},clearInterval(){},clearTimeout(){},setTimeout:()=>1,
  document:{activeElement:null,body:new Element('body'),createElement:tag=>new Element(tag),addEventListener(){}},
  resolveParams:()=>({wordCards:{speechAttempts:3}}),createCloseButton:()=>new Element('button'),
  createWordCardDialogue:options=>{dialogue=options;effects.push('render');return {node:new Element('div'),mic:new Element('button'),update(){},dispose(){}};},
  loadWordLexicon:async()=>({}),canonicalWord:()=>null,recordWordPractice:async()=>{},wordReadingMatches:(a,b)=>a===b,
  completeDictionary:()=>({}),recordDictionaryAttempt(){}});
 vm.runInContext(source+'\nthis.create=createWordCardPractice;',sandbox);
 const controller=sandbox.create({getState:()=>state,onSaved:()=>effects.push('save'),onPause(){},load:()=>delayed?loading.promise:Promise.resolve({entries:[{id:'hello',text:'hello',meaning:'你好'}]}),
  storage:{update:async(_key,change)=>{change({});effects.push('write');if(delayWrite)await writing.promise;return {persisted:true,state:{},result:{}};}},voice:{cancel:async()=>{},speak:async()=>{effects.push('speak');}}});
 const open=()=>controller.open({language:'en',entryId:'hello',readText:'hello'},()=>effects.push('accepted'),()=>effects.push('closed'));
 return {state,effects,controller,loading,writing,open,guard:()=>guard(),delayWrite:()=>{delayWrite=true;},get dialogue(){return dialogue;}};
}
const changes={save:h=>{h.state.save=structuredClone(h.state.save);},storage:h=>{h.state.storage={};},epoch:h=>{h.state.epoch++;},owner:h=>{h.state.owner='account';},role:h=>{h.state.role='second';},stage:h=>{h.state.stage='title';},panel:h=>{h.state.panel='dictionary';},zone:h=>{h.state.save.zone='forest';},language:h=>{h.state.save.languageLearning.target='ja';}};
for(const [name,change]of Object.entries(changes)){
 test(`${name}: a delayed practice load cannot render in another session`,async()=>{const h=harness({delayed:true}),pending=h.open();change(h);h.effects.length=0;h.loading.resolve({entries:[{id:'hello',text:'hello'}]});await pending;assert.deepEqual(h.effects,[]);h.guard();assert.equal(h.controller.active,false);});
 test(`${name}: a stale practice input cannot write progress`,async()=>{const h=harness();await h.open();change(h);h.effects.length=0;await h.dialogue.onInput('hello');assert.deepEqual(h.effects,[]);});
 test(`${name}: a late practice write cannot save or accept a new session`,async()=>{const h=harness();await h.open();h.delayWrite();const pending=h.dialogue.onInput('hello');await new Promise(setImmediate);assert.ok(h.effects.includes('write'));change(h);h.effects.length=0;h.writing.resolve();await pending;assert.deepEqual(h.effects,[]);});
}
test('the current practice still saves and accepts',async()=>{const h=harness();await h.open();h.effects.length=0;await h.dialogue.onInput('hello');assert.deepEqual(h.effects,['write','save','accepted','closed']);assert.equal(h.controller.active,false);});
