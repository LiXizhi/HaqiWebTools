import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../js/adventure/conversation_learning_controller.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'').replaceAll('export function ','function ');
function harness({cached=false,localeApi=null,fetchText}={}){
 const pending=[],effects=[];let pref=null,second=null;
 const state={save:{locale:'zh-CN',languageLearning:{native:'zh-CN',target:'en'}},stage:'world',panel:'learning-mode',roleStorage:'role-a',roleStore:{owner:'owner',catalog:{activeId:'a'}},disposeCourseView:()=>effects.push(['course-close'])};
 const context={console,Promise,Set,document:{title:'initial'},localStorage:{setItem:(key,value)=>{pref=value;}},LOCALE_PREF_KEY:'locale',storedLocalePref:()=>pref,storedSecondLocale:()=>second,rememberSecondLocale:value=>{second=value;},displayLocale:()=>state.save.locale,isLocaleId:()=>true,localeIdsToLoad:save=>[save.locale],hasLocale:()=>cached,loadLocaleFiles:()=>new Promise(resolve=>pending.push(resolve)),configureLocale:config=>effects.push(['configure',config.locale]),enforceLearningMode(save,forced){if(forced)save.languageLearning.enabled=true;},setGlossAligner(){},createTutor:()=>({}),createCharacterConversation:()=>({}),createLanguageAdventure:()=>({close:()=>effects.push(['language-close'])}),invalidateLanguageTreeCapture(){},tr:value=>value};
 if(localeApi){context.hasLocale=localeApi.hasLocale;context.loadLocaleFiles=(ids,unused,options)=>localeApi.loadLocaleFiles(ids,fetchText,options);}
 vm.createContext(context);vm.runInContext(source,context);
 const controller=context.createConversationLearningController({getContext:()=>state,commitSave(){},commitReward(){},membership:()=>({}),persist:()=>effects.push(['persist',state.roleStorage]),queueCloudSave:()=>effects.push(['cloud',state.roleStorage]),close:()=>effects.push(['close',state.panel]),paintHud:()=>effects.push(['hud']),paintPanel:()=>effects.push(['panel']),paintTitle:()=>effects.push(['title']),toast:message=>effects.push(['toast',message]),wordLearning:()=>({wordPractice:{close:()=>effects.push(['practice-close'])}}),secondLocaleFor:()=> 'en'});
 return {state,controller,pending,effects,preferences:()=>({pref,second}),async finish(index=0){pending[index]();await Promise.resolve();await Promise.resolve();await Promise.resolve();}};
}
const operations={locale:h=>h.controller.setLocale('ja'),second:h=>h.controller.setSecondLocale('ko'),learning:h=>h.controller.setLearning({native:'ja'}),mode:h=>h.controller.applyLearningMode({locale:'ja',native:'ja',target:'en'})};
for(const [name,run]of Object.entries(operations))test(name+' completion cannot repaint or save another role',async()=>{
 const h=harness();run(h);h.effects.length=0;
 h.state.save={locale:'ko',languageLearning:{native:'ko',target:'en'}};h.state.roleStorage='role-b';h.state.roleStore.catalog.activeId='b';
 await h.finish();assert.deepEqual(h.effects,[]);assert.equal(h.state.panel,'learning-mode');
});
test('late locale request cannot announce success after the player leaves its stage',async()=>{
 const h=harness();h.controller.setLocale('ja');h.effects.length=0;h.state.stage='title';await h.finish();assert.deepEqual(h.effects,[]);
});
test('only the newest locale request configures and announces its result',async()=>{
 const h=harness();h.controller.setLocale('ja');h.controller.setLocale('ko');h.effects.length=0;await h.finish(1);const completed=structuredClone(h.effects);await h.finish(0);assert.deepEqual(h.effects,completed);assert.equal(h.effects.filter(row=>row[0]==='toast').length,1);assert.equal(h.effects.find(row=>row[0]==='configure')[1],'ko');
});
test('active learning-mode completion retains save, cloud and close behavior',async()=>{
 const h=harness();const applying=h.controller.applyLearningMode({locale:'ja',native:'ja',target:'en'});await h.finish();await applying;assert.deepEqual(h.effects.filter(row=>['persist','cloud','close','hud'].includes(row[0])),[['persist','role-a'],['cloud','role-a'],['close','learning-mode'],['hud']]);
});

test('cached dictionaries still suppress superseded completion callbacks',async()=>{
 const h=harness({cached:true});h.controller.setLocale('ja');h.controller.setLocale('ko');assert.equal(h.effects.filter(row=>row[0]==='persist').length,2);h.effects.length=0;await Promise.resolve();await Promise.resolve();assert.equal(h.effects.filter(row=>row[0]==='toast').length,1);assert.equal(h.effects.filter(row=>row[0]==='persist').length,0);
});
for(const field of ['owner','role','storage'])test('locale completion rejects changed '+field+' even with the same save object',async()=>{
 const h=harness();h.controller.setLocale('ja');h.effects.length=0;if(field==='owner')h.state.roleStore.owner='other';else if(field==='role')h.state.roleStore.catalog.activeId='b';else h.state.roleStorage='role-b';await h.finish();assert.deepEqual(h.effects,[]);
});

test('learning-mode completion preserves a different panel opened while dictionaries load',async()=>{
 const h=harness();const applying=h.controller.applyLearningMode({locale:'ja',native:'ja',target:'en'});h.effects.length=0;h.state.panel='shop';await h.finish();await applying;assert.equal(h.effects.some(row=>row[0]==='close'),false);assert.equal(h.effects.filter(row=>row[0]==='cloud').length,1);
});
test('failed initial learning-mode save rolls back preferences without loading or closing',async()=>{
 const h=harness(),before=structuredClone(h.state.save);h.state.storageWarning='disk';await h.controller.applyLearningMode({locale:'ja',native:'ja',target:'en'});assert.deepEqual(h.state.save,before);assert.equal(h.pending.length,0);assert.equal(h.effects.some(row=>['cloud','close','hud'].includes(row[0])),false);
});

for(const [name,run] of Object.entries({...operations,entry:h=>h.controller.setEntryNative('ja')}))test(name+' save failure keeps original settings and open activity, then allows retry',async()=>{
 const h=harness(),before=structuredClone(h.state.save);h.state.learningForced=true;h.state.storageWarning=true;
 await run(h);
 assert.deepEqual(h.state.save,before);
 assert.deepEqual(h.preferences(),{pref:null,second:null});
 assert.equal(h.pending.length,0);
 assert.deepEqual(h.effects.map(row=>row[0]),['persist']);
 h.state.storageWarning=false;run(h);assert.equal(h.pending.length,1);await h.finish();
 assert.equal(h.effects.filter(row=>row[0]==='persist').length,2);
 assert.equal(h.state.save.languageLearning.enabled,true);
});
test('title locale selection still works without role persistence despite an old storage warning',async()=>{
 const h=harness();h.state.stage='title';h.state.storageWarning=true;h.controller.setLocale('ja');await h.finish();
 assert.equal(h.state.save.locale,'ja');assert.equal(h.preferences().pref,'ja');
 assert.equal(h.effects.some(row=>row[0]==='persist'),false);assert.equal(h.effects.some(row=>row[0]==='title'),true);
});
for(const mode of [false,true])test('changed learning target closes practice only after a successful '+(mode?'mode':'quick setting')+' save',async()=>{
 const h=harness(),run=()=>mode?h.controller.applyLearningMode({locale:'ja',native:'ja',target:'ko'}):h.controller.setLearning({target:'ko'});
 h.state.storageWarning=true;await run();assert.deepEqual(h.effects.map(row=>row[0]),['persist']);assert.equal(h.state.save.languageLearning.target,'en');
 h.state.storageWarning=false;run();assert.deepEqual(h.effects.slice(1).map(row=>row[0]),['persist','practice-close','course-close','language-close']);await h.finish();assert.equal(h.state.save.languageLearning.target,'ko');
});
test('unrelated learning options preserve an unconfirmed language selection',async()=>{
 const h=harness();h.state.save.languageLearning.selectionConfirmed=false;h.controller.setLearning({showChinese:false});await h.finish();
 assert.equal(h.state.save.languageLearning.selectionConfirmed,false);assert.equal(h.state.save.languageLearning.showChinese,false);
});
test('entry native selection resolves a saved second-language collision only after persistence',async()=>{
 const h=harness();h.controller.setSecondLocale('ja');await h.finish();h.effects.length=0;
 h.state.storageWarning=true;h.controller.setEntryNative('ja');assert.equal(h.preferences().second,'ja');assert.equal(h.state.save.locale,'zh-CN');
 h.state.storageWarning=false;h.controller.setEntryNative('ja');await h.finish(1);assert.equal(h.state.save.locale,'ja');assert.equal(h.state.save.languageLearning.target,'en');assert.equal(h.preferences().second,'en');
});
test('reselecting a language recovers its real dictionary after an offline selection',async()=>{
 const localeApi=await import('../js/locale.js?controller-recovery');let attempts=0;
 const h=harness({localeApi,fetchText:async()=>{if(++attempts===1)throw Error('offline');return '设置||設定';}});
 h.controller.setLocale('ja');await new Promise(resolve=>setImmediate(resolve));assert.equal(localeApi.hasLocale('ja'),false);
 await h.controller.applyLocale();assert.equal(attempts,1);
 h.controller.setLocale('ja');await new Promise(resolve=>setImmediate(resolve));assert.equal(attempts,2);assert.equal(localeApi.textFor('设置','ja'),'設定');
 h.controller.setLocale('ja');await new Promise(resolve=>setImmediate(resolve));assert.equal(attempts,2);
});
