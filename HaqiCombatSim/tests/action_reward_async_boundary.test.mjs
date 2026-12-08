import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/adventure/action_reward_controller.js',import.meta.url),'utf8');
const actions=source.slice(source.indexOf('    function pendingActionContext()'),source.indexOf('    // Cosmetic preference'));
function harness(kind='vip'){
 let resolve,reject;
 const pending=new Promise((yes,no)=>{resolve=yes;reject=no;});
 const state={save:{zone:'town',pets:{}},roleEpoch:1,roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'hero'}},stage:'world',panel:'shop',world:{},assets:{content:{shop:[{id:'vip',vipOnly:true}],quests:[{id:1}]}}};
 const effects={actions:[],toasts:[],loads:0};
 const context=vm.createContext({buyingVip:false,getContext:()=>state,
  ownedPetRecords:()=>({pet:{id:'pet',speciesId:'legacy_gululu'}}),
  missingRewardPets:()=>state.save.pets.pet?[]:['pet'],
  loadPet:()=>{effects.loads++;return pending.then(()=>{if(kind!=='missing')state.save.pets.pet={id:'pet'};});},
  membership:()=>({refresh:()=>pending}),npcOffers:()=>[],setSelectedQuestId(){},
  performAction:(...args)=>{effects.actions.push(args);return true;},toast:message=>effects.toasts.push(message),
 });
 vm.runInContext(actions+'\nthis.action=action;this.buy=buyVipProduct;',context);
 return {state,effects,context,resolve:()=>resolve({status:'ready',isVip:true,expiresAt:1}),reject:()=>reject(Error('offline')),
  start:()=>context.action(kind==='vip'?{type:'buy',productId:'vip'}:kind==='claim'?{type:'claim',questId:1}:{type:'feed'})};
}
function change(h,reason){
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='battle';
 if(reason==='panel')h.state.panel=null;
 if(reason==='zone')h.state.save.zone='ice';
 if(reason==='world')h.state.world={};
}
for(const kind of ['vip','feed','claim']){
 test(kind+' completes the current request once',async()=>{
  const h=harness(kind),pending=h.start();h.resolve();assert.equal(await pending,true);assert.equal(h.effects.actions.length,1);
 });
 for(const reason of ['save','epoch','owner','role','storage','stage','panel','zone','world']){
  test(kind+' ignores stale completion after '+reason,async()=>{
   const h=harness(kind),pending=h.start();change(h,reason);h.resolve();await pending;
   assert.equal(h.effects.actions.length,0);assert.equal(h.effects.toasts.length,0);
  });
  test(kind+' suppresses stale errors after '+reason,async()=>{
   const h=harness(kind),pending=h.start();change(h,reason);h.reject();await pending;
   assert.equal(h.effects.actions.length,0);assert.equal(h.effects.toasts.length,0);
  });
 }
 test(kind+' reports a current failure and allows retry',async()=>{
  const h=harness(kind),pending=h.start();h.reject();await pending;
  assert.deepEqual(h.effects.toasts,['offline']);assert.equal(h.effects.actions.length,0);
 });
}
test('VIP duplicate requests share the busy boundary and can retry after failure',async()=>{
 const h=harness(),pending=h.start();assert.equal(await h.start(),false);h.reject();await pending;
 assert.equal(h.context.buyingVip,false);assert.equal(h.effects.actions.length,0);
});
for(const kind of ['feed','claim']){
 test(kind+' stops when the requested pet was not loaded',async()=>{
  const h=harness(kind==='feed'?'missing':'claim');
  if(kind==='claim')h.context.loadPet=()=>Promise.resolve(null);
  const pending=h.start();h.resolve();assert.equal(await pending,false);
  assert.equal(h.effects.loads,kind==='feed'?1:0);assert.equal(h.effects.actions.length,0);
  assert.match(h.effects.toasts[0],/宠物资料/);
 });
}
test('VIP retry after a failed refresh can complete',async()=>{
 const h=harness(),first=h.start();h.reject();assert.equal(await first,false);
 h.context.membership=()=>({refresh:async()=>({status:'ready',isVip:true,expiresAt:7})});
 assert.equal(await h.start(),true);assert.equal(h.effects.actions.length,1);
 assert.equal(h.effects.actions[0][1].keepworkVip,true);assert.equal(h.effects.actions[0][1].expiresAt,7);
});
test('guest membership requires login and does not buy',async()=>{
 const h=harness();h.context.membership=()=>({refresh:async()=>({status:'guest'})});
 assert.equal(await h.start(),false);assert.equal(h.effects.actions.length,0);assert.match(h.effects.toasts[0],/登录/);
});
