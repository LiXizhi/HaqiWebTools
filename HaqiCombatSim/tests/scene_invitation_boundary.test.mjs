import test from 'node:test';
import assert from 'node:assert/strict';
import {createSceneNavigationController} from '../js/adventure/scene_navigation_controller.js';
import {createIslandHeroNavigation} from '../js/island_hero_navigation.js';

const flush=()=>new Promise(r=>setImmediate(r));
function harness(t){
 const old=globalThis.document;globalThis.document={hidden:false};t.after(()=>{globalThis.document=old;});
 const npc={id:36205,x:20,y:0};let resolve,reject;
 const pending=new Promise((ok,no)=>{resolve=ok;reject=no;});
 const state={stage:'world',world:{zone:'camp',npcs:[npc]},save:{zone:'camp',position:{x:0,y:0},languageLearning:{enabled:true,target:'en',native:'zh-CN'}},roleStorage:{},roleEpoch:1,roleStore:{owner:'one',catalog:{activeId:'a'}},keys:new Set(),joystick:{x:0,y:0},characterChat:{active:false},assets:{content:{}},path:[],
  clearMovementPath(){this.path=[];},setPath(path){this.path=path;},setTalkApproach(value){this.talkApproach=value;}};
 const calls={greet:0,toast:[]},local={paused:false};
 const nav=createIslandHeroNavigation({workerFactory:null,clear:()=>true});t.after(()=>nav.dispose());
 const learning={active:false,invitation:{npcId:npc.id},prepare:()=>pending,preparedValid:()=>true,greet(){calls.greet++;}};
 const controller=createSceneNavigationController({getContext:()=>state,close(){},heroNavigation:nav,languageAdventure:learning,localPlay:()=>local,toast:text=>calls.toast.push(text)});
 return{state,calls,local,nav,controller,learning,resolve,reject};
}
const changes={
 storage:h=>{h.state.roleStorage={};},owner:h=>{h.state.roleStore.owner='two';},role:h=>{h.state.roleStore.catalog.activeId='b';},epoch:h=>{h.state.roleEpoch++;},
 world:h=>{h.state.world={...h.state.world};},stage:h=>{h.state.stage='title';},zone:h=>{h.state.save.zone='earth';},target:h=>{h.state.save.languageLearning.target='ja';},native:h=>{h.state.save.languageLearning.native='ja';},disabled:h=>{h.state.save.languageLearning.enabled=false;},
 panel:h=>{h.state.panel={};},dialog:h=>{h.state.dialog={};},battle:h=>{h.state.encounterStarting=true;},chat:h=>{h.state.characterChat.active=true;},paused:h=>{h.local.paused=true;},hidden:()=>{document.hidden=true;},moved:h=>{h.state.save.position.x=5;},keys:h=>{h.state.keys.add('right');},joystick:h=>{h.state.joystick.x=1;},pointer:h=>{h.state.heldPointer={active:true};},
 'manual input without movement':h=>{h.nav.cancel();},
};
for(const [reason,change] of Object.entries(changes))for(const outcome of ['success','failure'])test(`old invitation ${outcome} is ignored after ${reason}`,async t=>{
 const h=harness(t);assert.equal(h.controller.approachInvite(),true);change(h);
 if(outcome==='success')h.resolve({});else h.reject(Error('old invitation load'));
 await flush();assert.equal(h.calls.greet,0);assert.deepEqual(h.calls.toast,[]);assert.deepEqual(h.state.path,[]);
});
test('current invitation failure is reported and can be retried',async t=>{
 const h=harness(t);h.controller.approachInvite();h.reject(Error('当前加载失败'));await flush();assert.deepEqual(h.calls.toast,['当前加载失败']);
 h.learning.prepare=async()=>({});h.controller.approachInvite();await flush();assert.equal(h.calls.greet,1);
});

test('current invitation greeting failure is reported without an unhandled rejection',async t=>{
 const h=harness(t);h.learning.greet=()=>{throw Error('交谈暂时失败');};
 h.controller.approachInvite();h.resolve({});await flush();assert.deepEqual(h.calls.toast,['交谈暂时失败']);
});
test('same-role background save replacement preserves the invitation',async t=>{
 const h=harness(t);h.controller.approachInvite();h.state.save=structuredClone(h.state.save);h.resolve({});await flush();assert.equal(h.calls.greet,1);
});
test('only the latest invitation can greet after two pending preparations',async t=>{
 const h=harness(t);h.controller.approachInvite();let resolve;
 h.learning.prepare=()=>new Promise(r=>{resolve=r;});h.controller.approachInvite();
 h.resolve({});await flush();assert.equal(h.calls.greet,0);
 resolve({});await flush();assert.equal(h.calls.greet,1);
});
