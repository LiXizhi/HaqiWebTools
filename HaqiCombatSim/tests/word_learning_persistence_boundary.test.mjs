import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';
const file=new URL('../js/adventure/word_learning_controller.js',import.meta.url),text=fs.readFileSync(file,'utf8');
const source=text.slice(text.indexOf('export function createWordLearningController')).replace('export function','function').replaceAll('import.meta.url',JSON.stringify(file.href));
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function harness(){
 const state={stage:'world',panel:'hanzi-memory',roleEpoch:1,roleStorage:{},roleStore:{owner:'guest',catalog:{activeId:'first'}},save:{zone:'camp',revision:0,languageLearning:{target:'zh'},progress:0},assets:{content:{},dataset:{cards:{}}}};
 state.setSave=value=>{state.save=value;};
 const effects=[],read=deferred(),cards=deferred();let practice,memory,failed=false,opened;
 const sandbox=vm.createContext({URL,structuredClone,createSaveCommitter,configureLearningReport(){},configureLanguageTreeCapture(){},
  createDictionaryStore:()=>({read:()=>read.promise}),createWordCardPractice:options=>{practice=options;return {open:async(...args)=>{opened=args;effects.push('practice');},close(){}};},createHanziMemory:options=>{memory=options;return {close(){}};},
  fetch:()=>cards.promise,wordLanguage:value=>value,loadCourseCards:async()=>[],mergeCurriculumWordCards:rows=>rows,validateWordCards:rows=>rows,
  syncDictionaryQuestProgress:(save,_content,learning)=>{if(save.progress===learning.progress)return false;save.progress=learning.progress;return true;},
  ensureStylesheet(){},hanziMemoryContext:()=>({restored:'memory',glyph:'字'})});
 vm.runInContext(source+'\nthis.create=createWordLearningController;',sandbox);
 const controller=sandbox.create({nodes:{overlay:{},hud:{}},getContext:()=>state,saveLocal:()=>{effects.push('save');if(failed)throw Error('disk full');},persist:()=>{effects.push('persist');if(failed)throw Error('disk full');},queueCloudSave:()=>effects.push('cloud'),paintHud:()=>effects.push('hud'),paintDialogue:()=>effects.push('dialogue'),close:()=>{effects.push('close');state.panel=null;},toast:()=>effects.push('toast')});
 return {state,effects,read,cards,controller,get practice(){return practice;},get memory(){return memory;},get opened(){return opened;},fail:value=>{failed=value;},load:()=>cards.resolve({ok:true,json:async()=>({cards:[{baseCardKey:1,language:'zh',entryId:'one'}]})})};
}
const changes={save:h=>{h.state.save=structuredClone(h.state.save);},storage:h=>{h.state.roleStorage={};},epoch:h=>{h.state.roleEpoch++;},owner:h=>{h.state.roleStore.owner='other';},role:h=>{h.state.roleStore.catalog.activeId='second';},stage:h=>{h.state.stage='title';},zone:h=>{h.state.save.zone='forest';},language:h=>{h.state.save.languageLearning.target='en';}};
test('practice progress and buff are one durable transaction and can retry',()=>{
 const h=harness(),save=h.state.save,before=JSON.stringify(save),learning={progress:1,buff:{day:'2026-12-07',counts:{power:1}}};h.fail(true);
 assert.throws(()=>h.practice.onSaved(learning),/disk full/);assert.equal(JSON.stringify(save),before);assert.ok(!h.effects.includes('cloud'));assert.ok(!h.effects.includes('hud'));
 h.fail(false);h.effects.length=0;h.practice.onSaved(learning);assert.equal(h.state.save,save);assert.equal(save.progress,1);assert.deepEqual(save.dailyLanguageBuff,learning.buff);assert.equal(h.effects.filter(e=>e==='save').length,1);assert.equal(h.effects.filter(e=>e==='cloud').length,1);assert.equal(save.revision,1);
});
test('background goal save failure leaves progress available for retry',async()=>{
 const h=harness(),before=JSON.stringify(h.state.save);h.fail(true);h.controller.refreshWordGoals();h.read.resolve({progress:1});await new Promise(setImmediate);assert.equal(JSON.stringify(h.state.save),before);assert.ok(!h.effects.includes('cloud'));assert.ok(!h.effects.includes('hud'));
 h.fail(false);h.controller.refreshWordGoals();await new Promise(setImmediate);assert.equal(h.state.save.progress,1);assert.equal(h.state.save.revision,1);
});
for(const [name,change]of Object.entries(changes))test(`${name}: old goal refresh cannot mutate the active character`,async()=>{
 const h=harness();h.controller.refreshWordGoals();change(h);h.effects.length=0;const before=JSON.stringify(h.state.save);h.read.resolve({progress:1});await new Promise(setImmediate);assert.equal(JSON.stringify(h.state.save),before);assert.deepEqual(h.effects,[]);
});
for(const [name,change]of Object.entries({...changes,panel:h=>{h.state.panel='dictionary';},close:h=>h.controller.closeAll()}))for(const outcome of ['resolve','reject'])test(`${name}: old island card load ${outcome} is ignored`,async()=>{
 const h=harness();h.memory.practice('one',()=>h.effects.push('done'));change(h);h.effects.length=0;if(outcome==='resolve')h.load();else h.cards.reject(Error('offline'));await new Promise(setImmediate);assert.deepEqual(h.effects,[]);
});
for(const [name,change]of Object.entries({...changes,panel:h=>{h.state.panel='dictionary';},close:h=>h.controller.closeAll()}))test(`${name}: old island completion cannot close or reward a new scene`,async()=>{
 const h=harness();h.memory.practice('one',()=>h.effects.push('done'));h.load();await new Promise(setImmediate);assert.ok(h.opened);change(h);h.effects.length=0;h.opened[1]();h.opened[2]();assert.deepEqual(h.effects,[]);
});
test('new island request supersedes an older completion',async()=>{
 const h=harness();h.memory.practice('one',()=>h.effects.push('old'));h.load();await new Promise(setImmediate);const old=h.opened;h.memory.practice('one',()=>h.effects.push('new'));await new Promise(setImmediate);h.effects.length=0;old[1]();old[2]();assert.deepEqual(h.effects,[]);h.opened[1]();assert.ok(h.effects.includes('new'));
});
