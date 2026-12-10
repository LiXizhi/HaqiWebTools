import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {tr,fill,setText,setTranslator} from '../js/locale_runtime.js';
import {lookup,parseLocaleFile} from '../js/locale_core.js';

const read=name=>fs.readFileSync(new URL('../'+name,import.meta.url),'utf8');
const dictionaries=Object.fromEntries(['en','ja','ko'].map(id=>[id,parseLocaleFile(read(`data/adventure/locale/${id}.txt`))]));
const hud=read('js/views/adventure/view_hud.js');
const journal=read('js/views/adventure/view_adventure_quests.js');
function fixture(){
 const nodes=[];
 const el=(tag,cls='',...children)=>{
  const node={tag,cls,children,dataset:{},attrs:{},textContent:'',append(...rows){this.children.push(...rows);},insertBefore(row){this.children.unshift(row);},setAttribute(k,v){this.attrs[k]=v;}};
  nodes.push(node);return node;
 };
 return {nodes,el,button:(label,click,cls)=>Object.assign(el('button',cls,tr(label)),{click})};
}

for(const locale of ['zh-CN','en','ja','ko']){
 test(`HUD and quest journal localize changing progress and preserve actions: ${locale}`,()=>{
  setTranslator(value=>lookup(value,locale,dictionaries),locale);
  try{
   for(const [challenge,done,marks,wins] of [[0,0,0,0],[2,3,17,9],[3,4,40,12]]){
    const {nodes,el,button}=fixture(),calls=[],tracker=el('div'),sidebar=el('aside');
    const goal={challengeDone:challenge,done,total:4,title:'强化术',body:'陷阱'};
    const save={level:10,inventory:{mark:marks},hunt:{wins},tacticsChallenges:{completed:Object.fromEntries(['normal','elite','boss'].slice(0,challenge).map(id=>[id,{wins:1}]))}};
    const context=vm.createContext({tr,fill,setText,el,button,tracker,sidebar,presentation:{advanced:true},quiet:false,list:el('nav'),vm:{tacticsGoal:goal},save,c:{},model:{},cb:{panel:id=>calls.push(id)},appendForestTracker(){},huntParams:()=>({level:10,exchangeCost:40}),HUNT_MARK:'mark',tacticsNextGoal:()=>goal});
    // Execute the production blocks, including their real formatting and callbacks.
    vm.runInContext(hud.slice(hud.indexOf('    if (vm.tacticsGoal)'),hud.indexOf('    if (vm.islandExplore)')),context);
    vm.runInContext(journal.slice(journal.indexOf('    if(!quiet&&!model.localSecond)'),journal.indexOf("    const toolbar=el('div','journal-filters')")),context);
    const summaries=nodes.filter(n=>n.dataset.zh);
    assert.equal(summaries.length,3);
    for(const node of summaries){
     assert.doesNotMatch(node.textContent,/\{\w+\}/);
     if(locale==='zh-CN')assert.equal(node.textContent,node.dataset.zh);
     else{assert.notEqual(node.textContent,node.dataset.zh);assert.doesNotMatch(node.textContent,/巡夜|练习|猎印|次胜利/);}
    }
    assert.ok(summaries[0].textContent.includes(`${challenge}/3`));
    assert.ok(summaries[0].textContent.includes(`${done}/4`));
    assert.ok(summaries[1].textContent.includes(`${marks}/40`));
    assert.ok(summaries[1].textContent.includes(String(wins)));
    assert.ok(summaries[2].textContent.includes(`${challenge}/3`));
    for(const node of nodes.filter(n=>n.tag==='button')){
     node.click();
     if(locale!=='zh-CN'){
      assert.doesNotMatch(node.children.join(''),/巡夜|战术练习|余烬讨伐/);
      assert.doesNotMatch(node.title||'',/巡夜|猎印|强化术|陷阱/);
      assert.doesNotMatch(node.attrs['aria-label']||'',/巡夜挑战/);
     }
    }
    assert.deepEqual(calls,['tactics-training','equipment','tactics-training']);
   }
  }finally{setTranslator(null);}
 });
}
