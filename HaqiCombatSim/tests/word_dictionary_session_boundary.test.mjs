import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';
import {claimTreeMasteryRewards} from '../js/language_tree_rewards_core.js';
const file=new URL('../js/adventure/word_learning_controller.js',import.meta.url);
const text=fs.readFileSync(file,'utf8');
const source=text.slice(text.indexOf('export function createWordLearningController')).replace('export function','function').replaceAll('import.meta.url',JSON.stringify(file.href)).replace("import('../learning/adventure_dictionary.js')",'loadDictionaryModule()').replace("import('../learning/word_tree_dictionary.js')",'loadTreeModule()');
function deferred(){let resolve,reject;const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});return {promise,resolve,reject};}
function harness(){
 const state={stage:'world',panel:null,roleEpoch:1,roleStorage:{},roleStore:{owner:'guest',catalog:{activeId:'first'}},save:{zone:'camp',revision:0,inventory:{100:0},languageLearning:{target:'en'}},assets:{content:{},dataset:{cards:{}}}};
 state.setPanel=value=>{state.panel=value;};state.setSave=value=>{state.save=value;};
 const effects=[],module=deferred(),tree=deferred();let callbacks,treeOptions,actions=[],failed=false;
 const sandbox=vm.createContext({URL,structuredClone,createSaveCommitter,claimTreeMasteryRewards,document:{activeElement:null},
  configureLearningReport(){},configureLanguageTreeCapture(){},createDictionaryStore:()=>({}),createWordCardPractice:()=>({close(){}}),createHanziMemory:()=>({close(){}}),
  renderOverlayCard:(_root,message,buttons=[])=>{effects.push('render:'+message);actions=buttons;},ensureStylesheet(){},restoreVisibleFocus:()=>effects.push('focus'),
  syncDictionaryQuestProgress:()=>{effects.push('progress');return false;},DAILY_BUFF_NAMES:{power:'力量'},
  loadDictionaryModule:()=>module.promise,loadTreeModule:()=>tree.promise});
 vm.runInContext(source+'\nthis.create=createWordLearningController;',sandbox);
 const controller=sandbox.create({nodes:{overlay:{},hud:{hidden:false,querySelector:()=>null},world:{}},getContext:()=>state,
  close:()=>{effects.push('close');state.panel=null;},clearMovementPath(){},queueCloudSave:()=>effects.push('cloud'),paintHud:()=>effects.push('hud'),persist:()=>{effects.push('persist');if(failed)throw Error('disk full');},saveLocal:()=>{effects.push('save');if(failed)throw Error('disk full');},openPanel:()=>effects.push('panel'),toast:message=>effects.push('toast:'+message),globalReward:{show:()=>effects.push('reward')}});
 const load=()=>module.resolve({createDictionary:options=>{callbacks=options;return {open:async()=>effects.push('open'),close(){}};}});
 const loadTree=()=>tree.resolve({mountDictionaryWordTree:options=>{treeOptions=options;effects.push('tree');return {};}});
 return {state,effects,controller,module,tree,load,loadTree,setFailed:value=>{failed=value;},get callbacks(){return callbacks;},get treeOptions(){return treeOptions;},get actions(){return actions;}};
}
const changes={save:h=>{h.state.save=structuredClone(h.state.save);},storage:h=>{h.state.roleStorage={};},epoch:h=>{h.state.roleEpoch++;},owner:h=>{h.state.roleStore.owner='account';},role:h=>{h.state.roleStore.catalog.activeId='second';},panel:h=>{h.state.panel='pet';},stage:h=>{h.state.stage='title';},zone:h=>{h.state.save.zone='forest';},language:h=>{h.state.save.languageLearning.target='ja';},close:h=>h.controller.closeAll()};
for(const [name,change]of Object.entries(changes))for(const outcome of ['resolve','reject'])test(`${name}: stale dictionary module ${outcome} is ignored`,async()=>{
 const h=harness(),pending=h.controller.openDictionary();change(h);h.effects.length=0;
 if(outcome==='resolve')h.load();else h.module.reject(Error('offline'));await pending;assert.deepEqual(h.effects,[]);
});
for(const [name,change]of Object.entries(changes))test(`${name}: old dictionary callbacks cannot affect the scene or save`,async()=>{
 for(const key of ['onClose','onPractice','onRewards','onBuff']){
  const h=harness(),pending=h.controller.openDictionary();h.load();await pending;const cb=h.callbacks;change(h);h.effects.length=0;const before=JSON.stringify(h.state.save),panel=h.state.panel;
  cb[key]({day:'2026-12-07',counts:{}},{key:'power',total:1});assert.deepEqual(h.effects,[],key);assert.equal(h.state.panel,panel,key);assert.equal(JSON.stringify(h.state.save),before,key);assert.notEqual(cb.getState().stage,'world',key);
 }
});
for(const [name,change]of Object.entries(changes))test(`${name}: late word tree import cannot mount in an old dictionary`,async()=>{
 const h=harness(),pending=h.controller.openDictionary();h.load();await pending;const mounting=h.callbacks.onLanguageTree({},{});change(h);h.effects.length=0;h.loadTree();await mounting;assert.deepEqual(h.effects,[]);
});
test('dictionary buff save failure retains the old save and can retry',async()=>{
 const h=harness(),pending=h.controller.openDictionary();h.load();await pending;const before=JSON.stringify(h.state.save),buff={day:'2026-12-07',counts:{power:1}};
 h.setFailed(true);assert.throws(()=>h.callbacks.onBuff(buff,{key:'power',total:1}),/disk full/);assert.equal(JSON.stringify(h.state.save),before);assert.ok(!h.effects.includes('reward'));
 h.setFailed(false);h.effects.length=0;h.callbacks.onBuff(buff,{key:'power',total:1});assert.deepEqual(h.state.save.dailyLanguageBuff,buff);assert.equal(h.effects.filter(e=>e==='reward').length,1);assert.ok(h.effects.includes('save'));
});
test('current word tree confirms mastery through the real save committer',async()=>{
 const h=harness(),pending=h.controller.openDictionary();h.load();await pending;const mounting=h.callbacks.onLanguageTree({},{});h.loadTree();await mounting;h.treeOptions.onConfirmed('en',['hello']);assert.equal(h.state.save.inventory[100],50);h.treeOptions.onConfirmed('en',['hello']);assert.equal(h.state.save.inventory[100],50);
});
test('current dictionary load failure provides a usable retry and return',async()=>{
 const h=harness(),pending=h.controller.openDictionary();h.module.reject(Error('offline'));await pending;assert.equal(h.actions.length,2);h.actions[1].onClick();assert.equal(h.state.panel,null);
});
