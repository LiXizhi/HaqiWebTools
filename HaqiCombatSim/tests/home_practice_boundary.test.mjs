import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {homeItemLanguage} from '../js/home_language_core.js';
import {emptyLanguageTree} from '../js/language_tree_core.js';
import {buildWordIndex,parseWordLexicon,canonicalWord,wordTreeKey,migrateWordLexicon,seedWordLexicon,matchWordText} from '../js/word_lexicon_core.js';
import {recordEffectivePractice,recordComprehensionPractice} from '../js/language_practice_core.js';

const index=buildWordIndex(parseWordLexicon(fs.readFileSync(new URL('../data/adventure/locale/word_en.txt',import.meta.url),'utf8'),'en'));
const event={id:'summon-chair',input:'text',language:'en',at:100,item:{en:'chair',practiceWords:{en:['chair']}}};
function deferred(){let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};}
function fixture(stage){
 const waiting=deferred(),resume=deferred();let context={key:'player',epoch:1},active=true,persisted=true,loads=0,writes=0;
 const state=emptyLanguageTree(),initial=structuredClone(state);
 const sandbox=vm.createContext({homeItemLanguage,wordTreeKey,migrateWordLexicon,seedWordLexicon,matchWordText,recordEffectivePractice,recordComprehensionPractice,
  languageTreeContext:()=>context,
  async loadWordLexicon(){loads++;if(stage==='lexicon'&&loads===1){waiting.resolve();await resume.promise;}return index;},
  languageTreeStore:{async update(key,reduce){if(stage==='transaction'){waiting.resolve();await resume.promise;}const next=structuredClone(state),result=reduce(next);if(persisted){Object.assign(state,next);writes++;}return {persisted,result,state:next};}},
 });
 for(const file of ['learning/language_course','home/home_practice']){
  const source=fs.readFileSync(new URL(`../js/${file}.js`,import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'').replaceAll('export ','').replaceAll('import.meta.url',"'file:///practice.js'");
  vm.runInContext(source,sandbox);
 }
 return {state,initial,waiting:waiting.promise,resume:resume.resolve,record:()=>sandbox.recordHomePractice(event,()=>active),
  switchRole:()=>{context={key:'other',epoch:2};},switchEpoch:()=>{context={key:'player',epoch:2};},leave:()=>{active=false;},
  setPersisted:value=>{persisted=value;},writes:()=>writes};
}

for(const stage of ['lexicon','transaction'])for(const change of ['switchRole','switchEpoch','leave'])test(`home practice keeps its receipt when ${change} occurs during ${stage}`,async()=>{
 const f=fixture(stage),pending=f.record();await f.waiting;f[change]();f.resume();
 assert.equal(await pending,false);assert.equal(f.writes(),0);assert.deepEqual(f.state,f.initial);
});

test('home practice persists only the target word and deduplicates a retried receipt',async()=>{
 const f=fixture();assert.equal(await f.record(),true);assert.equal(await f.record(),true);
 const chair=f.state.words[canonicalWord(index,'chair')];
 assert.equal(chair.practiceCount,1);assert.equal(chair.lastPractice.source,'home');assert.equal(chair.lastPractice.input,'text');
 assert.equal(Object.values(f.state.words).filter(word=>word.practiceCount).length,1);
});

test('a failed home practice save can retry the same receipt without claiming success',async()=>{
 const f=fixture();f.setPersisted(false);await assert.rejects(f.record(),/尚未保存/);assert.deepEqual(f.state,f.initial);
 f.setPersisted(true);assert.equal(await f.record(),true);assert.equal(f.state.words[canonicalWord(index,'chair')].practiceCount,1);
});
