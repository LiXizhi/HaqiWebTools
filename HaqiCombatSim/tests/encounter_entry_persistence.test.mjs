import test from 'node:test';
import assert from 'node:assert/strict';
import {createSceneNavigationController} from '../js/adventure/scene_navigation_controller.js';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';
import {createAdventureSessionState} from '../js/adventure/session_state.js';

function harness({failSave=false,failRestore=false,local=false,commitResult,openRing}={}){
 const state={save:{zone:'camp',position:{x:10,y:10},encounterSerial:0,languageLearning:{target:'en'},dailyLanguageBuff:{charges:1}},world:{zone:'camp'},stage:'world',panel:null,dialog:null,roleStorage:{},roleEpoch:1,roleStore:{owner:'guest',catalog:{activeId:'a'}},keys:new Set(),joystick:{x:0,y:0},heldPointer:null,path:[],destination:null,encounterStarting:false,characterChat:{active:false},secondCharacterChat:null};
 const calls=[],writes=[],tasks=[];let resolveBattle;
 state.assets={content:{},dataset:{}};state.renderer={prepareScene:()=>calls.push('scene')};
 for(const [name,key]of [['setBattle','battle'],['setStage','stage'],['setSelected','selected'],['setDiscarded','discarded'],['setAnimation','animation'],['setPetCardsOpen','petCardsOpen'],['setRuneCardsOpen','runeCardsOpen'],['setEncounterStarting','encounterStarting']])state[name]=v=>{state[key]=v;};
 state.clearMovementPath=()=>{state.path=[];state.destination=null;};
 const persistence=createSaveCommitter({getContext:()=>state,saveLocal:save=>{if(failSave)throw Error('quota');writes.push(structuredClone(save));},queueCloudSave:()=>calls.push('cloud')});
 const lp={active:local,paused:false,interceptNpc:()=>false,beginBattle:()=>new Promise(resolve=>{resolveBattle=resolve;})};
 const controller=createSceneNavigationController({nodes:{hud:{},battle:{replaceChildren:()=>calls.push('clear')}},getContext:()=>state,heroNavigation:{cancel(){}},localPlay:()=>lp,tryLanguageScene:()=>false,languageAdventure:{active:false},membership:()=>({state:{}}),languageTasks:{battleTicket:()=>({id:'language'})},
  wordLearning:{prepareBattleWordCards:async()=>null,attachBattleWordCards:pending=>{pending.words=['friend'];}},
  openRing,
  beginEncounter:(save,content,id,{openRingAnchor})=>{
   save.encounterSerial++;save.dailyLanguageBuff.charges--;save.pendingEncounter={id:'battle-1'};
   if(openRingAnchor)save.pendingEncounter.openRingAnchor=openRingAnchor;
  },
  restorePveBattle:(_dataset,_content,pending)=>{if(failRestore)throw Error('invalid battle');return {id:'battle-1',openWorldRing:pending.openRingAnchor};},
  commitSave:commitResult?()=>commitResult.value:persistence.commitSave,persist:()=>{calls.push('legacy-persist');if(failSave&&calls.filter(c=>c==='legacy-persist').length>1)throw Error('quota');},
  close:()=>calls.push('close'),paintBattle:()=>calls.push('paint'),battleIntro:{open:()=>calls.push('intro')},perf:{start(){}},toast:()=>calls.push('toast'),
  safely:fn=>{const task=Promise.resolve().then(fn);tasks.push(task);return task;}});
 return {state,calls,writes,lp,controller,enter:(target={kind:'encounter',id:'scout'})=>{controller.interact(target);return Promise.all(tasks);},resolveBattle:()=>resolveBattle?.({id:'battle-1'})};
}
test('walking to a plaza ring retains its location and commits the ring before joining',async()=>{
 const anchor={x:500,y:400,ringId:'ambient:camp:scout'};
 const ring={...anchor,id:anchor.ringId,joinable:true};
 const target={kind:'encounter',id:'scout',explicitChallenge:true,x:ring.x,y:ring.y,ambientRing:ring};
 const h=harness({openRing:()=>({
  pickRingAt:()=>({ring}),
  prepareEncounterOptions:(_encounter,{ambientRing})=>{
   assert.equal(ambientRing,ring);
   return {openRingAnchor:anchor};
  },
  onBattleEntered:(battle,options)=>{
   assert.equal(options.joinedFromAmbient,true);
   assert.deepEqual(h.writes[0].pendingEncounter.openRingAnchor,battle.openWorldRing);
   h.calls.push('joined');
  },
 })});
 h.state.world.encounters=[{id:'scout',x:10,y:10}];
 assert.equal(h.controller.liveEncounterTarget(h.state.world,target),target);
 assert.equal(h.controller.trackedDestinationInteraction(target,82),null);
 h.state.save.position={x:ring.x,y:ring.y};
 ring.joinable=false;
 assert.equal(h.controller.liveEncounterTarget(h.state.world,target),null);
 ring.joinable=true;
 h.state.joystick.x=1;
 h.state.resetMovementInput=()=>{h.state.joystick.x=0;};
 await h.enter(h.controller.trackedDestinationInteraction(target,82));
 assert.equal(h.writes.length,1);
 assert.deepEqual(h.writes[0].pendingEncounter,{id:'battle-1',openRingAnchor:anchor,languageTask:{id:'language'}});
 assert.deepEqual(h.calls,['cloud','close','clear','scene','joined','paint']);
});
test('failed encounter persistence keeps serial, buff and pending battle untouched',async()=>{
 const h=harness({failSave:true}),before=structuredClone(h.state.save);await assert.rejects(h.enter(),/quota/);assert.deepEqual(h.state.save,before);assert.equal(h.state.stage,'world');assert.equal(h.state.encounterStarting,false);assert.equal(h.writes.length,0);assert.ok(!h.calls.includes('intro'));
});
test('battle reconstruction failure leaves the live save and storage untouched',async()=>{
 const h=harness({failRestore:true}),before=structuredClone(h.state.save);await assert.rejects(h.enter(),/invalid battle/);assert.deepEqual(h.state.save,before);assert.equal(h.writes.length,0);assert.equal(h.state.stage,'world');
});
test('successful encounter stores the complete checkpoint before entering battle',async()=>{
 const h=harness(),identity=h.state.save;await h.enter();assert.equal(h.state.save,identity);assert.equal(h.writes.length,1);assert.equal(h.writes[0].encounterSerial,1);assert.equal(h.writes[0].dailyLanguageBuff.charges,0);assert.deepEqual(h.writes[0].pendingEncounter,{id:'battle-1',languageTask:{id:'language'},words:['friend']});assert.equal(h.state.stage,'battle');assert.ok(h.calls.indexOf('cloud')<h.calls.indexOf('intro'));assert.ok(!h.calls.includes('legacy-persist'));
});
for(const value of [null,{skipped:true},{rejected:true}])test(`uncommitted encounter (${JSON.stringify(value)}) never opens`,async()=>{
 const h=harness({commitResult:{value}}),before=structuredClone(h.state.save);await h.enter();assert.deepEqual(h.state.save,before);assert.equal(h.state.stage,'world');assert.ok(!h.calls.includes('intro'));
});
const changes={storage:h=>{h.state.roleStorage={};},epoch:h=>{h.state.roleEpoch++;},owner:h=>{h.state.roleStore.owner='other';},role:h=>{h.state.roleStore.catalog.activeId='b';},world:h=>{h.state.world={zone:'camp'};},stage:h=>{h.state.stage='title';},panel:h=>{h.state.panel='pet';},dialog:h=>{h.state.dialog={};},language:h=>{h.state.save.languageLearning.target='ja';},checkpoint:h=>{h.state.save.pendingEncounter={id:'other'};},local:h=>{h.lp.active=false;}};
for(const [name,change]of Object.entries(changes))test(`${name}: delayed local battle cannot enter an obsolete scene`,async()=>{
 const h=harness({local:true});const pending=h.enter();await Promise.resolve();await Promise.resolve();change(h);const stage=h.state.stage;h.calls.length=0;h.resolveBattle();await pending;assert.equal(h.state.stage,stage);assert.deepEqual(h.calls,[]);
});
test('a delayed old local entry cannot clear the next role entry lock',async()=>{
 const h=harness({local:true});const pending=h.enter();await Promise.resolve();await Promise.resolve();h.state.roleEpoch++;h.state.encounterStarting=true;h.resolveBattle();await pending;assert.equal(h.state.encounterStarting,true);
});
test('current local battle opens after its pending write completes',async()=>{
 const h=harness({local:true});const pending=h.enter();await Promise.resolve();await Promise.resolve();assert.equal(h.state.stage,'world');h.resolveBattle();await pending;assert.equal(h.state.stage,'battle');assert.ok(h.calls.includes('paint'));
});

test('a click queued before a role change cannot start the new role battle',async()=>{
 const h=harness();const pending=h.enter();h.state.roleEpoch++;await pending;assert.equal(h.state.encounterStarting,false);assert.equal(h.writes.length,0);assert.equal(h.state.stage,'world');
});

for(const [name,change]of Object.entries({title:s=>s.setStage('title'),storage:s=>s.setRoleStorage({}),epoch:s=>s.bumpRoleEpoch()}))test(`${name}: leaving the entry lifecycle releases its lock`,()=>{
 const s=createAdventureSessionState();s.setStage('world');s.setEncounterStarting(true);change(s);assert.equal(s.encounterStarting,false);
});

test('ordinary world updates preserve the active entry lock',()=>{
 const s=createAdventureSessionState();const storage={};s.setRoleStorage(storage);s.setStage('world');s.setEncounterStarting(true);s.setRoleStorage(storage);s.setStage('world');assert.equal(s.encounterStarting,true);
});
