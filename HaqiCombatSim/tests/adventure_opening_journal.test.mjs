import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as adventure from '../js/adventure_core.js';
import * as journal from '../js/adventure_quest_journal_core.js';
import * as catalog from '../js/adventure_catalog_quests_core.js';
import {firstJourneyPresentation} from '../js/first_journey_core.js';
import {tacticsNextGoal} from '../js/tactics_progress_core.js';
import {tr,fill,setText} from '../js/locale_runtime.js';
const content=JSON.parse(fs.readFileSync(new URL('../data/adventure/chapter.json',import.meta.url)));
const source=fs.readFileSync(new URL('../js/views/adventure/view_adventure_quests.js',import.meta.url),'utf8');
function render(level){
    class Node{
        constructor(tag,cls='',...children){this.tag=tag;this.className=cls;this.children=[];this.dataset={};this.attributes={};this.isConnected=true;this.classList={contains:c=>this.className.split(' ').includes(c),add:c=>{this.className+=' '+c;},toggle(){}};this.append(...children);}
        append(...children){for(const child of children.flat().filter(x=>x!=null)){if(typeof child==='object')child.parentElement=this;this.children.push(child);}}
        prepend(...children){this.children.unshift(...children);}
        insertBefore(child,before){const index=this.children.indexOf(before);if(index<0)this.append(child);else{child.parentElement=this;this.children.splice(index,0,child);}}
        replaceChildren(...children){this.children=[];this.append(...children);}
        get childNodes(){return this.children;}
        get lastElementChild(){return this.children.at(-1);}
        setAttribute(k,v){this.attributes[k]=v;}
        removeAttribute(k){delete this.attributes[k];}
        addEventListener(){}
        closest(selector){return this.className.split(' ').includes(selector.slice(1))?this:this.parentElement?.closest(selector);}
        querySelector(selector){if(this.className.split(' ').includes(selector.slice(1)))return this;for(const child of this.children){const found=child?.querySelector?.(selector);if(found)return found;}return null;}
    }
    const el=(...args)=>new Node(...args),button=(label,click,cls='')=>Object.assign(el('button',cls,label),{click});
    const body=el('div'),header=el('header','modal-header',el('button','','关闭')),box=el('div','modal',header,body);
    const save=adventure.createAdventure(content);save.level=level;
    let loads=0;const calls=[];
    const model={save,assets:{content,loadQuestJournal:()=>{loads++;return new Promise(()=>{});}},selectedQuestId:62410,pinJournalQuest:true,languageTasks:{loading:true,rows:[{id:'course-other',courseId:'other',title:'其他语言任务'}]}};
    const context=vm.createContext({...adventure,...journal,...catalog,firstJourneyPresentation,tacticsNextGoal,tr,fill,setText,ItemDetails:class{},watchTreeText(){}});
    vm.runInContext(source.replace(/^import .*;\r?\n/gm,'').replaceAll('export function','function'),context);
    context.renderQuestJournal(body,model,{close:()=>calls.push('close'),track:id=>calls.push(id)},{el,button,objectiveLabel:g=>g.name});
    const nodes=[];const walk=n=>{if(n&&typeof n==='object'){nodes.push(n);n.children?.forEach(walk);}};walk(box);
    return {box,body,nodes,save,loads,calls,text:JSON.stringify(box, (key,value)=>key==='parentElement'?undefined:value)};
}
test('early journal shows the native current quest, rewards and one route without loading other islands',()=>{
    const ui=render(1),current=adventure.currentQuest(ui.save,content);
    assert.equal(ui.loads,0);
    for(const cls of ['journal-directory','journal-sidebar','journal-filters','journal-load-status','journal-language-status','journal-tactics-link'])assert.equal(ui.nodes.some(n=>n.className.split(' ').includes(cls)),false,cls);
    assert.equal(ui.body.querySelector('.journal-detail').dataset.questId,current.id);
    assert.ok(ui.body.querySelector('.journal-rewards'));
    const go=ui.nodes.find(n=>n.tag==='button'&&n.children[0]==='前往接取');assert.ok(go);go.click();
    assert.deepEqual(ui.calls,['close',current.id]);
    assert.equal(ui.text.includes('其他语言任务'),false);
});
test('level ten keeps the complete original journal and catalog loader',()=>{
    const ui=render(10);assert.equal(ui.loads,1);
    for(const cls of ['journal-directory','journal-sidebar','journal-filters','journal-load-status','journal-tactics-link'])assert.ok(ui.body.closest('.modal').querySelector('.'+cls),cls);
});
