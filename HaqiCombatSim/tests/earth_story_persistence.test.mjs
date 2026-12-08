import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createAdventure} from '../js/adventure_core.js';
import {createSaveCommitter} from '../js/adventure_reward_persistence.js';
import {earthChapterEvent} from '../js/adventure_earth_core.js';
import {earthCityChapterProgress,earthCityQuestOffers,applyEarthCityQuest,earthCityQuestTarget,earthCityStory,earthCityQuestState} from '../js/adventure_earth_city_config_core.js';

const read=name=>JSON.parse(fs.readFileSync(new URL('../data/adventure/'+name+'.json',import.meta.url),'utf8'));
const city=read('earth/cities/shenzhen'),content=read('chapter');
const source=fs.readFileSync(new URL('../js/adventure/earth_controller.js',import.meta.url),'utf8');
const npcSource=source.match(/    async function openEarthNpc\(npc\) \{[\s\S]*?(?=\n    async function restoreEarthWorld)/)?.[0];
assert.ok(npcSource);
function harness(){
 const state={save:createAdventure(content),roleStorage:{},roleEpoch:1,stage:'world',panel:null,
  roleStore:{owner:'one',catalog:{activeId:'hero'}},world:{isEarth:true},assets:{content}};
 state.setPanel=value=>{state.panel=value;};state.setSave=value=>{state.save=value;};
 const effects={writes:0,cloud:0,hud:0,closed:0,toasts:[],renders:[]};let fail=false,resolveStory;
 const saveCommitter=createSaveCommitter({getContext:()=>state,
  saveLocal:()=>{if(fail)throw Error('storage full');effects.writes++;},
  queueCloudSave:()=>effects.cloud++,paintHud:()=>effects.hud++});
 const context=vm.createContext({earthViewTicket:0,getContext:()=>state,nodes:{overlay:{}},
  close:()=>{state.panel=null;effects.closed++;},renderEarthLoading(){},openPanel(){},
  earthService:{story:()=>new Promise(resolve=>{resolveStory=resolve;})},
  earthCityChapterProgress,earthCityQuestOffers,applyEarthCityQuest,earthCityQuestTarget,earthCityStory,earthChapterEvent,
  saveCommitter,persist:()=>{if(fail)throw Error('storage full');effects.writes++;},
  queueCloudSave:()=>effects.cloud++,paintHud:()=>effects.hud++,toast:text=>effects.toasts.push(text),
  renderEarthStory:(node,data,actions)=>effects.renders.push({data,actions}),openFreeTalk(){},practiceEarth(){},openEarthMap(){},
 });
 vm.runInContext(npcSource+'\nthis.open=openEarthNpc;',context);
 const npc=city.npcs.find(row=>row.id===city.sideQuests[0].startNpc);
 return {state,effects,fail:value=>{fail=value;},npc,
  begin(){return context.open(this.npc);},
  async open(){const pending=this.begin();this.resolve();await pending;return effects.renders.at(-1).actions;},
  resolve:()=>resolveStory({city,quests:city.quests,learning:city.learning})};
}
for(const kind of ['accept','talk','complete'])test('city '+kind+' failure preserves the live quest and allows retry',async()=>{
 const h=harness(),q=city.sideQuests[0];
 if(kind!=='accept')applyEarthCityQuest(h.state.save,city,q.startNpc,q.id,'accept');
 if(kind==='complete')for(const objective of q.objectives)applyEarthCityQuest(h.state.save,city,objective.npcId,q.id,'talk');
 h.npc=city.npcs.find(row=>row.id===(kind==='talk'?q.objectives[0].npcId:kind==='complete'?q.endNpc:q.startNpc));
 const actions=await h.open(),offer=earthCityQuestOffers(h.state.save,city,h.npc.id).find(row=>row.kind===kind&&row.quest.id===q.id);
 assert.ok(offer,'fixture exposes '+kind);
 const before=structuredClone(h.state.save);h.fail(true);actions.quest(offer);
 assert.deepEqual(h.state.save,before);assert.equal(h.state.panel,'earthstory');assert.equal(h.effects.cloud,0);
 assert.equal(h.effects.toasts.at(-1),'storage full');
 h.fail(false);actions.quest(offer);
 const progress=earthCityQuestState(h.state.save,city,q.id);
 assert.equal(progress.accepted,true);assert.equal(progress.stage,kind==='accept'?0:q.objectives.length);
 assert.equal(progress.complete,kind==='complete');assert.equal(h.effects.writes,1);assert.equal(h.effects.cloud,1);
});
test('city chapter failure keeps the story open and does not advance until saved',async()=>{
 const h=harness(),actions=await h.open(),before=structuredClone(h.state.save),closed=h.effects.closed;
 assert.ok(earthCityStory(h.state.save,city,h.npc).event);
 h.fail(true);assert.doesNotThrow(()=>actions.advance());assert.deepEqual(h.state.save,before);
 assert.equal(h.state.panel,'earthstory');assert.equal(h.effects.closed,closed);
 h.fail(false);actions.advance();assert.equal(earthCityChapterProgress(h.state.save,city.quests).step,1);
 assert.equal(h.state.panel,null);assert.equal(h.effects.writes,1);assert.equal(h.effects.cloud,1);
});
for(const reason of ['save','epoch','owner','role','storage','stage','closed'])test('stale city story cannot mutate after '+reason,async()=>{
 const h=harness(),actions=await h.open(),offer=earthCityQuestOffers(h.state.save,city,h.npc.id)[0];
 if(reason==='save')h.state.save=structuredClone(h.state.save);
 if(reason==='epoch')h.state.roleEpoch++;
 if(reason==='owner')h.state.roleStore.owner='two';
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='storage')h.state.roleStorage={};
 if(reason==='stage')h.state.stage='title';
 if(reason==='closed')h.state.panel=null;
 const before=structuredClone(h.state.save);actions.quest(offer);actions.advance();
 assert.deepEqual(h.state.save,before);assert.equal(h.effects.writes,0);assert.equal(h.effects.cloud,0);
});
test('a repeated city quest click cannot write while the refreshed story is loading',async()=>{
 const h=harness(),actions=await h.open(),offer=earthCityQuestOffers(h.state.save,city,h.npc.id)[0];
 actions.quest(offer);actions.quest(offer);actions.advance();
 assert.equal(h.effects.writes,1);assert.equal(h.effects.cloud,1);
 assert.equal(earthCityChapterProgress(h.state.save,city.quests).step,0);
});
test('a failed correct choice keeps the story and suppresses its success reply',async()=>{
 const h=harness(),actions=await h.open(),before=structuredClone(h.state.save);
 h.fail(true);actions.choose({correct:true,reply:'success'});
 assert.deepEqual(h.state.save,before);assert.deepEqual(h.effects.toasts,['storage full']);
 assert.equal(h.state.panel,'earthstory');
});
test('an unrelated story event closes normally without writing or queuing cloud saves',async()=>{
 const h=harness();earthChapterEvent(h.state.save,city.quests,earthCityStory(h.state.save,city,h.npc).event);
 const actions=await h.open();actions.advance();
 assert.equal(h.state.panel,null);assert.equal(h.effects.writes,0);assert.equal(h.effects.cloud,0);
});
for(const reason of ['closed','role','stage','storage'])test('late city story data is ignored after '+reason,async()=>{
 const h=harness(),pending=h.begin();
 if(reason==='closed')h.state.panel=null;
 if(reason==='role')h.state.roleStore.catalog.activeId='other';
 if(reason==='stage')h.state.stage='title';
 if(reason==='storage')h.state.roleStorage={};
 h.resolve();await pending;assert.equal(h.effects.renders.length,0);assert.equal(h.effects.writes,0);
});
