import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as A from '../js/adventure_core.js';
import * as W from '../js/adventure_world_core.js';
import {persistReward} from '../js/adventure_reward_persistence.js';
import {forestCommissionPhase,FOREST_NPCS,FOREST_SITES,FOREST_PATROL_DUNGEON} from '../js/forest_commission_core.js';
import {createOpeningController} from '../js/adventure/opening_controller.js';
import {forestExchangeLines} from '../js/forest_exchange_core.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file,import.meta.url)));
const content=read('adventure/chapter.json');
content.worldMaps={camp:read('adventure/maps/camp.json')};

function harness({voice,speech}={}){
 let callbacks,view,written,fail=false;
 const calls=[],errors=[];
 const ctx={
  save:A.createAdventure(content,{school:'fire',seed:23}),
  panel:'forest-commission',activeRole:'r1',owner:'alice',stage:'world',roleEpoch:1,roleStorage:{},
  world:null,
 };
 ctx.world=W.createWorld('camp',content,ctx.save);
 const storage={getItem(){return written||null;},setItem(key,value){if(fail)throw Error('quota');if(!key.endsWith('.updated'))written=value;}};
 const overlay={};
 const ctrl=createOpeningController({
  nodes:{overlay},
  createLearningVoiceFn:()=>voice,
  dialogueVoice:()=>({speak:speech||(async()=>{calls.push({speech:true});})}),safely:fn=>fn(),
  getContext:()=>({...ctx,assets:{content},roleStore:{owner:ctx.owner,catalog:{activeId:ctx.activeRole}},setPanel:next=>{ctx.panel=next;}}),
  model:()=>({save:ctx.save,assets:{content}}),
  close:()=>{ctx.panel=null;},
  openPanel:panel=>calls.push({panel}),
  onOpenTacticsTraining:options=>calls.push({training:options}),
  openJourney:id=>calls.push({journey:id}),
  walkTo:(target,interact)=>calls.push({walk:target,interact}),
  track:()=>calls.push({mainline:true}),
  toast:line=>calls.push({toast:line}),
  spellSound:{play(name){calls.push({sound:name});}},
  renderForestCommissionView:(_root,model,cb)=>{view=model;callbacks=cb;},
  performAction:(action,access)=>{
   try{const result=persistReward(ctx.save,content,action,access,storage);ctx.save=result.save;ctrl.paintForestCommission();return result.result;}
   catch(error){errors.push(error);return false;}
  },
 });
 const paint=()=>{ctrl.paintForestCommission();return callbacks;};
 const arrive=()=>{const target=ctrl.forestTarget();assert.ok(target);ctx.save.position={x:target.x,y:target.y};return paint();};
 return {ctx,calls,errors,ctrl,overlay,paint,arrive,cb:()=>callbacks,view:()=>view,stored:()=>written,fail:value=>{fail=value;}};
}

test('camp commission follows real scene targets through pickup, delivery and a retained route note',()=>{
 const h=harness();
 // An already-created camp must receive the new sites once, without rebuilding its NPCs.
 h.ctx.world.landmarks=h.ctx.world.landmarks.filter(row=>!row.forestSite);
 const npcs=h.ctx.world.npcs;h.paint();h.paint();
 assert.equal(h.ctx.world.npcs,npcs);
 for(const id of Object.values(FOREST_SITES))assert.equal(h.ctx.world.landmarks.filter(row=>row.id===id).length,1);
 h.cb().go();assert.equal(h.calls.at(-1).walk.id,FOREST_NPCS.giver);assert.equal(h.calls.at(-1).walk.forestCommission,true);
 h.arrive().action({step:'accept'});assert.equal(forestCommissionPhase(h.ctx.save),'boots');
 h.cb().go();assert.equal(h.calls.at(-1).walk.id,FOREST_SITES.boots);
 const before=JSON.stringify(h.ctx.save);assert.equal(h.cb().action({step:'take-boots',object:'boots'}),false);
 assert.equal(JSON.stringify(h.ctx.save),before,'a callback cannot pick up supplies from the previous NPC position');
 h.arrive().action({step:'take-boots',object:'boots'});assert.equal(forestCommissionPhase(h.ctx.save),'delivery');
 assert.equal(h.ctx.save.inventory[1260]||0,0,'carried boots are still a quest object');
 h.arrive().action({step:'deliver'});assert.equal(h.ctx.save.inventory[1260],1);assert.equal(forestCommissionPhase(h.ctx.save),'note');
 h.arrive().action({step:'take-note',revealed:true});assert.equal(forestCommissionPhase(h.ctx.save),'briefing');
 h.arrive().action({step:'brief',tactic:'focus',recalled:'boots',learning:{at:1234,attempts:2,assisted:false}});assert.equal(forestCommissionPhase(h.ctx.save),'patrol');
 const restored=A.parseSave(h.stored(),content);assert.equal(forestCommissionPhase(restored),'patrol');
 h.ctx.save=restored;h.ctx.world=W.createWorld('camp',content,restored);h.paint();
 h.cb().training('focus');assert.equal(h.calls.at(-1).training.lesson,'focus');assert.equal(h.calls.at(-1).training.returnTo,'forest-commission');
 h.cb().mainline();assert.equal(h.calls.at(-1).mainline,true);
 h.cb().patrol();assert.equal(h.calls.at(-1).journey,FOREST_PATROL_DUNGEON);
 h.cb().nextChallenge();assert.equal(h.calls.at(-1).journey,'journey:lost-spark');
 assert.equal(h.errors.length,1,'only the deliberately distant pickup was rejected');
});

test('a failed delivery write preserves the carried object and retry grants the reward once',()=>{
 const h=harness();h.arrive().action({step:'accept'});h.arrive().action({step:'take-boots',object:'boots'});h.arrive();
 const before=JSON.stringify(h.ctx.save);h.fail(true);
 assert.equal(h.cb().action({step:'deliver'}),false);assert.equal(JSON.stringify(h.ctx.save),before);
 h.fail(false);h.cb().action({step:'deliver'});assert.equal(h.ctx.save.inventory[1260],1);
 const delivered=JSON.stringify(h.ctx.save);assert.equal(h.cb().action({step:'deliver'}),false);
 assert.equal(JSON.stringify(h.ctx.save),delivered);
 assert.equal(forestCommissionPhase(A.parseSave(h.stored(),content)),'note');
});

test('route-note exchange survives the real controller persistence boundary before briefing',()=>{
 const h=harness();h.ctx.save.languageLearning={target:'en'};
 h.arrive().action({step:'accept'});h.arrive().action({step:'take-boots',object:'boots'});
 h.arrive().action({step:'deliver'});h.arrive().action({step:'take-note',revealed:true});h.arrive();
 const exchange={step:'exchange',word:'note',language:'en',input:'text',text:'Here is the note.',learning:{at:2345,attempts:2,assisted:true}};
 const before=JSON.stringify(h.ctx.save);h.fail(true);
 assert.equal(h.cb().action(exchange),false);assert.equal(JSON.stringify(h.ctx.save),before);
 h.fail(false);h.cb().action(exchange);
 let restored=A.parseSave(h.stored(),content);assert.equal(forestCommissionPhase(restored),'briefing');
 assert.deepEqual(restored.forestCommission.exchangeCompleted,['note']);
 assert.equal(restored.forestCommission.exchangePractice[0].word,'note');
 h.ctx.save=restored;h.ctx.world=W.createWorld('camp',content,restored);h.arrive();
 const handedOver=JSON.stringify(h.ctx.save);assert.equal(h.cb().action(exchange),false);
 assert.equal(JSON.stringify(h.ctx.save),handedOver);
 h.cb().action({step:'brief',tactic:'focus',recalled:'boots',learning:{at:3456,attempts:1,assisted:false}});
 restored=A.parseSave(h.stored(),content);assert.equal(forestCommissionPhase(restored),'patrol');
 assert.deepEqual(restored.forestCommission.exchangeCompleted,['note']);assert.equal(restored.inventory[1260],1);
});

test('outside the camp the same saved quest offers return travel, and onboarding closes the panel',()=>{
 const h=harness();h.ctx.save.zone='earth';h.paint();assert.equal(h.view().nearby,false);
 h.cb().go();assert.equal(h.calls.at(-2).panel,'worldmap');assert.match(h.calls.at(-1).toast,/回营地/);
 h.ctx.save.zone='camp';h.ctx.save.openingJourney={version:1,phase:'offer'};h.paint();assert.equal(h.ctx.panel,null);
});

for(const change of ['save','role','language','panel','owner','storage','epoch','stage','zone','repaint','close'])test('forest recording ignores recognition after '+change+' changes',async()=>{
 let resolve,stops=0;const finish=new Promise(r=>{resolve=r;});
 const h=harness({voice:{start:async()=>{},finish:()=>finish,cancel:()=>{stops++;}}});
 h.ctx.save.languageLearning={target:'en'};
 const texts=[],cb=h.paint(),recorder=cb.recorder({onState(){},onText:t=>texts.push(t),onError:e=>{throw e;}});
 await recorder.start();const pending=recorder.finish();
 if(change==='save')h.ctx.save=structuredClone(h.ctx.save);
 if(change==='role')h.ctx.activeRole='r2';
 if(change==='language')h.ctx.save.languageLearning.target='ja';
 if(change==='panel')h.ctx.panel='equipment';
 if(change==='owner')h.ctx.owner='bob';
 if(change==='storage')h.ctx.roleStorage={};
 if(change==='epoch')h.ctx.roleEpoch++;
 if(change==='stage')h.ctx.stage='battle';
 if(change==='zone')h.ctx.save.zone='earth';
 if(change==='repaint')h.paint();
 if(change==='close')h.ctrl.closeAll();
 resolve('Here are the boots.');await pending;
 assert.deepEqual(texts,[]);assert.ok(stops>0);recorder.dispose();
});

const forestChanges={
 owner:h=>{h.ctx.owner='bob';},role:h=>{h.ctx.activeRole='r2';},storage:h=>{h.ctx.roleStorage={};},
 epoch:h=>{h.ctx.roleEpoch++;},save:h=>{h.ctx.save=structuredClone(h.ctx.save);},
 panel:h=>{h.ctx.panel='equipment';},stage:h=>{h.ctx.stage='battle';},zone:h=>{h.ctx.save.zone='earth';},
 language:h=>{h.ctx.save.languageLearning={target:'ja'};},repaint:h=>h.paint(),close:h=>h.ctrl.closeAll(),
};
for(const [change,invalidate]of Object.entries(forestChanges))test('old forest buttons ignore '+change+' boundary',async()=>{
 const actions={close:cb=>cb.close(),sound:cb=>cb.sound('tap'),listen:cb=>cb.listen('hello','en'),go:cb=>cb.go(),
  action:cb=>cb.action({step:'accept'}),equipment:cb=>cb.equipment(),training:cb=>cb.training('focus'),
  patrol:cb=>cb.patrol(),nextChallenge:cb=>cb.nextChallenge(),mainline:cb=>cb.mainline()};
 for(const [name,invoke]of Object.entries(actions)){
  const h=harness(),cb=h.arrive();invalidate(h);
  const before=JSON.stringify(h.ctx.save),panel=h.ctx.panel,count=h.calls.length;
  await invoke(cb);
  assert.equal(JSON.stringify(h.ctx.save),before,name+' changed the save');
  assert.equal(h.ctx.panel,panel,name+' changed the current panel');
  assert.equal(h.calls.length,count,name+' performed a stale effect');
 }
});

test('forest hint ignores a late failure after ownership changes but reports a current failure',async()=>{
 let reject;const pending=new Promise((_,no)=>{reject=no;});
 const h=harness({speech:()=>pending}),cb=h.paint(),task=cb.listen('hello','en');
 h.ctx.owner='bob';reject(Error('old speech failed'));await task;
 const current=harness({speech:async()=>{throw Error('current speech failed');}});
 await assert.rejects(current.paint().listen('hello','en'),/current speech failed/);
});

test('forest controller cancels recording before a spoken hint and releases it on close',async()=>{
 let starts=0,stops=0,disposed=0;const h=harness({voice:{start:async()=>{starts++;},finish:async()=>'',cancel:()=>{stops++;}}});
 h.ctx.save.languageLearning={target:'en'};const cb=h.paint();
 const recorder=cb.recorder({onState(){},onText(){},onError:e=>{throw e;}});
 assert.equal(starts,0);await recorder.start();assert.equal(starts,1);
 h.overlay.cancelForestRecording=()=>recorder.cancel();
 h.overlay.disposeForestCommission=()=>{disposed++;recorder.dispose();};
 await cb.listen('Here are the boots.','en');assert.ok(stops>0);
 h.ctrl.closeAll();assert.equal(disposed,1);
});

for(const language of ['en','ja','ko','zh-CN'])test(`${language}: note controller retries a failed save and retains the original receipt across target switches`,()=>{
 const h=harness();h.ctx.save.languageLearning={target:language};
 h.arrive().action({step:'accept'});h.arrive().action({step:'take-boots',object:'boots'});
 h.arrive().action({step:'deliver'});h.arrive().action({step:'take-note',revealed:true});h.arrive();
 const value={step:'exchange',word:'note',language,input:'speech',text:forestExchangeLines(h.ctx.save,'note')[0],learning:{at:2345,attempts:2,assisted:true}};
 const before=JSON.stringify(h.ctx.save);h.fail(true);
 assert.equal(h.cb().action(value),false);assert.equal(JSON.stringify(h.ctx.save),before);
 h.fail(false);h.cb().action(value);
 assert.deepEqual(h.ctx.save.forestCommission.exchangeCompleted,['note']);
 const receipt=structuredClone(h.ctx.save.forestCommission.exchangePractice);
 assert.equal(receipt.length,1);assert.equal(receipt[0].language,language);assert.equal(receipt[0].input,'speech');
 for(const next of ['en','ja','ko','zh-CN'].filter(next=>next!==language)){
  h.ctx.save.languageLearning.target=next;h.arrive();
  const switched=JSON.stringify(h.ctx.save);
  assert.equal(h.cb().action({...value,language:next,text:forestExchangeLines(h.ctx.save,'note')[0]}),false);
  assert.equal(JSON.stringify(h.ctx.save),switched);assert.deepEqual(h.ctx.save.forestCommission.exchangePractice,receipt);
 }
});

for(const language of ['en','ja','ko','zh-CN'])test(`${language}: a pre-switch note submission cannot commit against the new learning language`,()=>{
 const h=harness();h.ctx.save.languageLearning={target:language};
 h.arrive().action({step:'accept'});h.arrive().action({step:'take-boots',object:'boots'});
 h.arrive().action({step:'deliver'});h.arrive().action({step:'take-note',revealed:true});
 const stale=h.arrive(),text=forestExchangeLines(h.ctx.save,'note')[0];
 h.ctx.save.languageLearning.target=language==='en'?'ja':'en';
 const before=JSON.stringify(h.ctx.save);
 assert.equal(stale.action({step:'exchange',word:'note',language,input:'text',text,learning:{at:2345,attempts:1,assisted:false}}),false);
 assert.equal(JSON.stringify(h.ctx.save),before);
});
