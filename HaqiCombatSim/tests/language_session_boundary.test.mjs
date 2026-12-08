import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createLanguageAdventure} from '../js/learning/language_adventure.js';
import {createStoryChat} from '../js/learning/language_story.js';
import {createAdventure} from '../js/adventure_core.js';
import {parseLocaleFile} from '../js/locale_core.js';

const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const content=JSON.parse(read('data/adventure/chapter.json'));
const catalog=JSON.parse(read('data/adventure/language-courses.json'));
catalog.dictionaries=Object.fromEntries(['en','zh-CN'].map(l=>[l,parseLocaleFile(read(`data/adventure/locale/learning.${l}.txt`))]));
const profiles=JSON.parse(read('data/adventure/camp-conversations.json')).profiles;
const profile=profiles.find(p=>p.npcId===36205),story=profile.stories[0];
const flush=()=>new Promise(r=>setImmediate(r));
const changes={
 role:s=>{s.role={};},owner:s=>{s.identity='other';},epoch:s=>{s.roleEpoch++;},
 roleId:s=>{s.roleId='other';},world:s=>{s.world={};},stage:s=>{s.stage='title';},
 native:s=>{s.save.languageLearning.native='ja';},target:s=>{s.save.languageLearning.target='ja';},
 disabled:s=>{s.save.languageLearning.enabled=false;},zone:s=>{s.save.zone='earth';},
};
function harness({load=async()=>catalog,stories=false,commit=null,onSpeech=()=>{}}={}){
 const save=createAdventure(content);save.languageLearning={enabled:true,target:'en',native:'zh-CN'};
 const state={save,content,stage:'world',role:{},identity:'owner',roleEpoch:1,roleId:'one',world:{}};
 const calls={speak:0,start:0,finish:0,commit:0,free:0,render:0,notice:0,settings:0};let cb,ui;
 const voice={start:async()=>{calls.start++;},finish:async()=>{calls.finish++;return story.turns.at(-1).answer.en;},cancel:async()=>{},speak:async()=>{calls.speak++;},judge:async()=>({reply:'Hello',completed:[]})};
 const options={getState:()=>state,voice,load,onSpeech,openSettings:()=>{calls.settings++;},notify:()=>{calls.notice++;},onFreeTalk:()=>{calls.free++;},commit:()=>{calls.commit++;return commit?commit():{amount:0};},viewFactory:callbacks=>{cb=callbacks;return{render:value=>{ui=value;calls.render++;},close(){}};}};
 const controller=stories?createStoryChat(options):createLanguageAdventure(options);
 return{state,calls,voice,controller,get cb(){return cb;},get ui(){return ui;},open:()=>stories?controller.open(profile,story,null,{greeted:true}):controller.open()};
}

for(const [reason,change] of Object.entries(changes)){
 test(`catalog completion cannot reopen a lesson after ${reason} changes`,async()=>{
  let done;const h=harness({load:()=>new Promise(r=>{done=r;})});
  const task=h.open();change(h.state);done(catalog);await task;
  assert.equal(h.controller.active,false);assert.equal(h.calls.render,0);h.controller.close();
 });
 for(const action of ['listen','record','free','choose'])test(`old course ${action} ignores ${reason} change before tick`,async()=>{
  const h=harness();await h.open();h.cb.course('greeting');
  if(action==='choose'){h.cb.listening();await h.cb.listen();await flush();}
  const before={...h.calls};change(h.state);
  await h.cb[action](action==='choose'?'greeting.1':undefined);await flush();
  assert.deepEqual(h.calls,before);h.controller.close();
 });
 for(const action of ['help','start','speak','next','hint','settings'])test(`old story ${action} ignores ${reason} change before tick`,async()=>{
  const h=harness({stories:true});await h.open();
  if(action==='help')for(const turn of story.turns.slice(0,-1))await h.cb.help(turn.answer.en);
  const before={...h.calls};change(h.state);
  await h.cb[action](action==='help'?story.turns.at(-1).answer.en:'Hello');await flush();
  assert.deepEqual(h.calls,before);h.controller.close();
 });
}

test('same-role background save replacement keeps a lesson usable',async()=>{
 const h=harness();await h.open();h.cb.course('greeting');h.state.save=structuredClone(h.state.save);
 h.cb.listening();await h.cb.listen();await flush();h.cb.choose('greeting.1');
 assert.equal(h.calls.commit,1);h.controller.close();
});
test('same-role background save replacement keeps the current story usable',async()=>{
 const h=harness({stories:true});await h.open();h.state.save=structuredClone(h.state.save);
 for(const turn of story.turns)await h.cb.help(turn.answer.en);
 assert.equal(h.calls.commit,1);assert.equal(h.ui.done,true);h.controller.close();
});
for(const reason of ['native','world','epoch','roleId'])test(`prepared greeting rejects ${reason} changes during catalog loading`,async()=>{
 let done;const h=harness({load:()=>new Promise(r=>{done=r;})});
 const task=h.controller.prepare({id:profile.npcId,instanceId:profile.id});changes[reason](h.state);done({...catalog,profiles});
 assert.equal(await task,null);h.controller.close();
});
for(const reason of ['role','world','epoch','native'])test(`old failed catalog request stays quiet after ${reason} changes`,async()=>{
 let fail;const h=harness({load:()=>new Promise((_,r)=>{fail=r;})});
 const task=h.open();changes[reason](h.state);fail(Error('old load failure'));await task;
 assert.equal(h.calls.notice,0);h.controller.close();
});

for(const stories of [false,true])for(const reason of ['world','epoch','roleId','native'])test(`${stories?'story':'course'} drops late recognition after ${reason} change`,async()=>{
 const h=harness({stories});await h.open();let done;
 if(stories){for(const turn of story.turns.slice(0,-1))await h.cb.help(turn.answer.en);await h.cb.start();}
 else{h.cb.course('greeting');h.cb.record();await flush();}
 h.voice.finish=()=>new Promise(r=>{done=r;});
 const finishing=stories?h.cb.finish():h.cb.record();await flush();const before={...h.calls};changes[reason](h.state);
 done(story.turns.at(-1).answer.en);await finishing;await flush();
 assert.deepEqual(h.calls,before);h.controller.close();
});
for(const result of [null,false,undefined])test(`story refused save ${String(result)} stays unfinished and permits retry`,async()=>{
 let refuse=true;const h=harness({stories:true,commit:()=>refuse?result:{amount:0}});await h.open();
 for(const turn of story.turns)await h.cb.help(turn.answer.en);
 assert.equal(h.ui.done,false);assert.match(h.ui.status,/保存/);refuse=false;
 await h.cb.help(story.turns.at(-1).answer.en);assert.equal(h.ui.done,true);h.controller.close();
});
test('course selection cannot replace a lesson while recognition is pending',async()=>{
 const h=harness();await h.open();h.cb.course('greeting');h.cb.record();await flush();
 let done;h.voice.finish=()=>new Promise(r=>{done=r;});h.cb.record();await flush();
 const before=h.calls.render;h.cb.course('directions');assert.equal(h.calls.render,before);
 done('Hello, nice to meet you.');await flush();h.controller.close();
});
test('story speech reward changing the active scene stops subsequent story reward',async()=>{
 let h;h=harness({stories:true,onSpeech:()=>{h.state.world={};}});await h.open();
 for(const turn of story.turns.slice(0,-1))await h.cb.help(turn.answer.en);
 await h.cb.start();await h.cb.finish();assert.equal(h.calls.commit,0);h.controller.close();
});
for(const result of [null,false,undefined])test(`course refused save ${String(result)} permits retry`,async()=>{
 let refuse=true;const h=harness({commit:()=>refuse?result:{amount:0}});await h.open();h.cb.course('greeting');h.cb.listening();await h.cb.listen();
 h.cb.choose('greeting.1');assert.equal(h.ui.done,false);assert.match(h.ui.status,/保存/);
 refuse=false;h.cb.choose('greeting.1');assert.equal(h.ui.done,true);h.controller.close();
});
test('story storage exception permits answering the final line again',async()=>{
 let refuse=true;const h=harness({stories:true,commit:()=>{if(refuse)throw Error('保存失败');return {amount:0};}});await h.open();
 for(const turn of story.turns)await h.cb.help(turn.answer.en);
 assert.equal(h.ui.done,false);assert.match(h.ui.status,/保存失败/);refuse=false;
 await h.cb.help(story.turns.at(-1).answer.en);assert.equal(h.ui.done,true);h.controller.close();
});
for(const after of [1,2])test(`course speech side effect changing the scene after turn ${after} stops progress`,async()=>{
 let h,count=0;h=harness({onSpeech:()=>{if(++count===after)h.state.world={};}});await h.open();h.cb.course('greeting');
 for(const text of ['Hello, nice to meet you.','I am fine, thank you.'].slice(0,after)){
  h.voice.finish=async()=>text;h.cb.record();await flush();h.cb.record();await flush();
 }
 assert.equal(h.calls.commit,0);h.controller.close();
});
