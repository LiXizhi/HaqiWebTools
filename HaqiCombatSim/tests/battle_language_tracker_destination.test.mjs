import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {fill,setTranslator} from '../js/locale_runtime.js';
import {lookup,parseLocaleFile} from '../js/locale_core.js';

const source=readFileSync(new URL('../js/views/adventure/view_hud.js',import.meta.url),'utf8');
const start=source.indexOf('export function appendTrackerQuest(');
const end=source.indexOf('\n    const { chapter, quest,',start);
assert.ok(start>=0&&end>start,'exercise the production language tracker');
const languageTracker=source.slice(start,end).replace('export function','function')+'\n}';

function fixture(status,region='sail',overrides={}){
 const nodes=[],calls=[];
 const el=(tag,cls='',...children)=>{
  const node={tag,cls,children,append(...rows){this.children.push(...rows);}};
  nodes.push(node);return node;
 };
 const button=(label,click,cls)=>Object.assign(el('button',cls,label),{click});
 const ctx=vm.createContext({el,button,fill,QUEST_REGIONS:{ice:'寒冰岛'}});
 vm.runInContext(languageTracker+'\nthis.render=appendTrackerQuest;',ctx);
 ctx.render(el('aside'),{languageQuest:{id:'en-sail-01',courseId:'en-sail-01',title:'谁来邀请客人',status,region,objective:'去找莉风',interaction:{name:'莉风'},...overrides}},{zone:'sail'},{},{panel:(...args)=>calls.push(['panel',...args]),track:(...args)=>calls.push(['track',...args])});
 return {nodes,calls};
}

for(const region of ['sail','ice'])test(`completed language tracker opens home directly from ${region}`,()=>{
 const f=fixture('已完成',region);
 f.nodes.find(n=>n.cls==='tracker-follow').click();
 const action=f.nodes.find(n=>n.cls==='track-button');
 assert.equal(action.children[0],'家园');action.click();
 assert.deepEqual(f.calls,[['panel','home'],['panel','home']]);
 f.nodes.find(n=>n.cls==='quest-track-title').click();
 assert.equal(f.calls[2][1],'quests');assert.equal(f.calls[2][2].questId,'en-sail-01');
});

for(const [status,region,label] of [['可接取','sail','前往'],['进行中','sail','继续练习'],['进行中','ice','前往']])test(`${status} course in ${region} keeps story navigation`,()=>{
 const f=fixture(status,region),action=f.nodes.find(n=>n.cls==='track-button');
 assert.equal(action.children[0],label);
 f.nodes.find(n=>n.cls==='tracker-follow').click();action.click();
 assert.equal(f.calls.length,2);
 for(const call of f.calls){assert.equal(call[0],'track');assert.equal(call[1],'en-sail-01');assert.equal(call[2].pin,false);}
});


for(const lang of ['zh','en','ja','ko'])test('language tracker and journal translate complete destination sentences: '+lang,()=>{
 const dict=lang==='zh'?null:parseLocaleFile(readFileSync(new URL('../data/adventure/locale/'+lang+'.txt',import.meta.url),'utf8'));
 setTranslator(key=>dict?lookup(key,lang,{[lang]:dict}):key);
 try{
  const f=fixture('进行中','sail',{title:'咕噜噜',battleWon:true,course:{steps:[{interaction:{name:'咕噜噜'}}]}});
  assert.equal(f.nodes.find(n=>n.cls==='quest-title').children[0],fill('语言 · {title}',{title:'咕噜噜'}).text);
  assert.equal(f.nodes.find(n=>n.cls==='tracker-follow-text').children[0],fill('回到{name}身边交谈',{name:'咕噜噜'}).text);
  const journal=readFileSync(new URL('../js/views/adventure/view_adventure_quests.js',import.meta.url),'utf8'),nodes=[];
  const el=(tag,cls='',...children)=>{const n={tag,cls,children,dataset:{},append(...rows){this.children.push(...rows);},replaceChildren(...rows){this.children=rows;}};nodes.push(n);return n;};
  const detail=el('section'),q={id:'test',title:'Title',description:'Description',region:'sail',status:'进行中',battleWon:true,course:{steps:[{interaction:{name:'咕噜噜'}}]},next:2,total:4};
  const context=vm.createContext({el,button:(text,fn,cls)=>el('button',cls,text),fill,detail,highlight(){},pinFooter(){},save:{zone:'sail'},QUEST_REGIONS:{sail:'哈奇岛'},cb:{}});
  vm.runInContext(journal.slice(journal.indexOf('    function selectLanguage('),journal.indexOf('    function selectCatalog(')),context);
  context.selectLanguage(q);
  assert.equal(nodes.find(n=>n.cls==='journal-status').children[0],fill('{region} · 语言任务 · {status}',{region:'哈奇岛',status:q.status}).text);
  const paragraphs=nodes.filter(n=>n.tag==='p').map(n=>n.children[0]);
  assert.ok(paragraphs.includes(fill('回到{name}身边，继续交谈',{name:'咕噜噜'}).text));
  assert.ok(paragraphs.includes(fill('故事进度 {done} / {total}',{done:2,total:4}).text));
  if(lang!=='zh')assert.ok(!paragraphs.some(text=>String(text).includes('回到')||String(text).includes('故事进度')));
 }finally{setTranslator(null);}
});
