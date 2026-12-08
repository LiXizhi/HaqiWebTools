import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createAdventure,syncProgression} from '../js/adventure_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {renderHuntForge} from '../js/views/adventure/view_adventure_hunt.js';
import {HUNT_EQUIPMENT,HUNT_MARK,EQUIPMENT_ESSENCE,huntParams} from '../js/adventure_hunt_core.js';
import {fill,setTranslator} from '../js/locale_runtime.js';
import {lookup,parseLocaleFile} from '../js/locale_core.js';

const read=f=>JSON.parse(readFileSync(new URL('../data/'+f,import.meta.url)));
const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
function render({marks=7,essence=2,coins=123,pending=false,level=8}={}){
 const save=createAdventure(content);save.xp=content.progression.xpThresholds[level-1];syncProgression(save,content);
 Object.assign(save.inventory,{[HUNT_MARK]:marks,[EQUIPMENT_ESSENCE]:essence,100:coins});
 if(pending)save.pendingEncounter={};
 const nodes=[],calls=[];
 const el=(tag,cls='',...children)=>{const node={tag,cls,children,attrs:{},append(...items){this.children.push(...items);},setAttribute(key,value){this.attrs[key]=value;}};nodes.push(node);return node;};
 const button=(label,click,cls)=>Object.assign(el('button',cls,label),{click});
 const before=JSON.stringify(save);
 renderHuntForge(el('div'),{save,assets:{content,dataset}},{action:a=>calls.push(a),encounter:id=>calls.push(id),panel:id=>calls.push(id)},{el,button,art:()=>el('canvas')});
 assert.equal(JSON.stringify(save),before,'rendering does not alter inventory or progression');
 return {save,nodes,calls,text:nodes.flatMap(n=>n.children.filter(v=>typeof v==='string')).join('\n')};
}

for(const lang of ['zh','en','ja','ko'])test('hunt wallet, costs, and action identities survive UI translation: '+lang,()=>{
 const dict=lang==='zh'?null:parseLocaleFile(readFileSync(new URL('../data/adventure/locale/'+lang+'.txt',import.meta.url),'utf8'));
 setTranslator(key=>dict?lookup(key,lang,{[lang]:dict}):key);
 try{
  const p=huntParams(content),f=render();
  assert.ok(f.text.includes(fill('余烬猎印 {marks} / {cost}',{marks:7,cost:p.exchangeCost}).text));
  assert.equal(f.nodes.find(n=>n.cls==='hunt-progress').attrs['aria-label'],fill('猎印兑换进度 {marks}/{cost}',{marks:7,cost:p.exchangeCost}).text);
  const exchange=f.nodes.filter(n=>n.tag==='button'&&n.children[0]===fill('{cost} 猎印兑换',{cost:p.exchangeCost}).text);
  assert.equal(exchange.length,3);assert.ok(exchange.every(n=>n.disabled));
  // Static labels are translated by the browser's DOM observer; this fixture keeps source labels.
  const target=f.nodes.find(n=>n.tag==='button'&&n.children[0]==='选择为掉落目标');target.click();
  assert.deepEqual(f.calls,[{type:'hunt-forge',op:'select',itemId:HUNT_EQUIPMENT[1]}]);
  const funded=render({marks:p.exchangeCost,essence:99,coins:9999});
  const ready=funded.nodes.filter(n=>n.tag==='button'&&n.children[0]===fill('{cost} 猎印兑换',{cost:p.exchangeCost}).text);
  assert.ok(ready.every(n=>!n.disabled));ready[2].click();
  assert.deepEqual(funded.calls,[{type:'hunt-forge',op:'exchange',itemId:HUNT_EQUIPMENT[2]}]);
  for(const recipe of p.recipes)assert.ok(funded.text.includes(fill('{item}：现有 {owned}，锻造后 {after}',{item:content.items[recipe.itemId].name,owned:funded.save.inventory[recipe.itemId]||0,after:(funded.save.inventory[recipe.itemId]||0)+recipe.count}).text));
  const blocked=render({marks:p.exchangeCost,essence:99,coins:9999,pending:true});
  assert.ok(blocked.nodes.filter(n=>n.tag==='button').every(n=>n.disabled),'pending battle blocks all inventory actions');
  const low=render({level:1}),start=low.nodes.find(n=>n.cls==='primary hunt-start');assert.ok(start.disabled);
  assert.equal(start.title,fill('达到{level}级后解锁讨伐',{level:p.level}).text);
  if(dict){assert.doesNotMatch(f.text,/余烬猎印 7|猎印兑换进度|每次胜利固定|还差 \d+ 枚猎印/);}
 }finally{setTranslator(null);}
});
