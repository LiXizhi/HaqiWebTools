import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../js/views/adventure/view_hud.js',import.meta.url),'utf8');
const start=source.indexOf('export function appendTrackerQuest(');
const end=source.indexOf('\n    const { chapter, quest,',start);
assert.ok(start>=0&&end>start,'exercise the production language tracker');
const languageTracker=source.slice(start,end).replace('export function','function')+'\n}';

function fixture(status,region='sail'){
 const nodes=[],calls=[];
 const el=(tag,cls='',...children)=>{
  const node={tag,cls,children,append(...rows){this.children.push(...rows);}};
  nodes.push(node);return node;
 };
 const button=(label,click,cls)=>Object.assign(el('button',cls,label),{click});
 const ctx=vm.createContext({el,button,fill:(text,params)=>({text:text.replace(/\{(\w+)\}/g,(_,key)=>params[key])}),QUEST_REGIONS:{ice:'寒冰岛'}});
 vm.runInContext(languageTracker+'\nthis.render=appendTrackerQuest;',ctx);
 ctx.render(el('aside'),{languageQuest:{id:'en-sail-01',courseId:'en-sail-01',title:'谁来邀请客人',status,region,objective:'去找莉风',interaction:{name:'莉风'}}},{zone:'sail'},{},{panel:(...args)=>calls.push(['panel',...args]),track:(...args)=>calls.push(['track',...args])});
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
