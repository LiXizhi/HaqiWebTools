import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {createTacticsTraining,trainingStep,selectTrainingCard,castTrainingCard,trainingTargets} from '../js/tactics_training_core.js';
import {renderTacticsTraining} from '../js/views/adventure/view_tactics_training.js';
import {equipmentComparison} from '../js/views/adventure/view_adventure_guidance.js';
import {parseLocaleFile} from '../js/locale_core.js';
import {setTranslator,tr,fill} from '../js/locale_runtime.js';
import {TACTICS_MILESTONES} from '../js/battle_tactics_journal_core.js';

const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f,import.meta.url)));
const {content,dataset}=installExpansion(read('adventure/chapter.json'),read('adventure/combat.json'),read('adventure/pets.json'),read('adventure/shop-candidates.json'),read('kids/cards.json'),read('kids/charms.json'));
function dom(t){
 let focused;
 const matches=(n,selector)=>selector==='button'?n.tag==='button':selector.split('.').filter(Boolean).every(cls=>n.className.split(' ').includes(cls));
 function node(tag,className='',...children){
  return {tag,className,children:children.flat(),dataset:{},attrs:{},disabled:false,
   append(...v){this.children.push(...v.flat());},
   setAttribute(key,value){this.attrs[key]=value;},
   focus(){focused=this;},
   get textContent(){return this.text??this.children.map(v=>typeof v==='string'?v:v.textContent).join('');},
   set textContent(v){this.text=v;this.children=[];},
   querySelector(selector){const target=selector.split(' ').at(-1);for(const child of this.children){if(!child||typeof child!=='object')continue;if(matches(child,target))return child;const found=child.querySelector?.(selector);if(found)return found;}return null;}
  };
 }
 const previous=globalThis.document;globalThis.document={createElement:tag=>node(tag)};
 t.after(()=>{globalThis.document=previous;});
 const el=(tag,cls,...children)=>node(tag,cls,...children.flat().map(child=>typeof child==='string'?tr(child):child));
 return {node,el,get focused(){return focused;},button:(label,run,cls)=>Object.assign(el('button',cls,label),{click:run}),spellFace:()=>node('canvas')};
}
function paint(ui,state,{saved=true,save={}}={}){
 const body=ui.node('main'),model={save,assets:{content,dataset},tacticsTrainingSaved:saved};
 renderTacticsTraining(body,model,state,{target:id=>castTrainingCard(state,id),select:key=>selectTrainingCard(state,key),menu(){},start(){}},ui);
 return body;
}
test('keyboard flow moves from cards to legal recipients, then to the next step',t=>{
 const ui=dom(t),state=createTacticsTraining(dataset);
 paint(ui,state);assert.match(ui.focused.className,/practice-card/);assert.deepEqual(trainingTargets(state),[]);
 selectTrainingCard(state,'Fire_FireDamageBlade');const selected=paint(ui,state);
 assert.match(ui.focused.attrs['aria-label'],/^主攻.*可选目标/);
 assert.deepEqual(trainingTargets(state),['striker','support']);
 assert.equal(selected.querySelector('.tactics-unit.available'),ui.focused);
 assert.equal(castTrainingCard(state,'support'),false);paint(ui,state);
 assert.match(state.message,/本步需要交给主攻/);assert.match(ui.focused.attrs['aria-label'],/^主攻/);
 assert.equal(castTrainingCard(state,'striker'),true);paint(ui,state);
 assert.match(ui.focused.className,/practice-card/);assert.equal(state.actions.length,1);
});
test('opponent demonstration targets the player side and completion exposes save failure',t=>{
 const ui=dom(t),state=createTacticsTraining(dataset,{lessonId:'guard'});
 while(state.actions.length<2){const step=trainingStep(state);selectTrainingCard(state,step.card);castTrainingCard(state,step.target);}
 selectTrainingCard(state,trainingStep(state).card);paint(ui,state);
 assert.deepEqual(trainingTargets(state),['striker','support']);
 assert.match(ui.focused.attrs['aria-label'],/^主攻/);
 castTrainingCard(state,'striker');const body=paint(ui,state,{saved:false});
 assert.equal(state.done,true);assert.deepEqual(trainingTargets(state),[]);
 assert.match(body.textContent,/进度尚未保存/);assert.match(body.textContent,/少受了/);
 assert.equal(ui.focused.textContent,'返回课堂，查看记录');
 assert.equal(body.querySelector('.tactics-unit').disabled,true);
});
test('reward comparison preserves losses and keeps the original equipment table class separate',t=>{
 const ui=dom(t),card=equipmentComparison([{label:'最大生命',delta:-20},{label:'烈火伤害',delta:2,unit:'%'}]);
 assert.match(card.textContent,/最大生命-20烈火伤害\+2%/);
 assert.equal(card.querySelector('.equipment-comparison'),null);
 assert.equal(card.querySelector('.equipment-change-list').tag,'dl');
});

for(const locale of ['zh-CN','en','ja','ko'])test(`tactical classroom translates complete messages and preserves interaction in ${locale}`,t=>{
 const dict=locale==='zh-CN'?{}:parseLocaleFile(fs.readFileSync(new URL(`../data/adventure/locale/${locale}.txt`,import.meta.url),'utf8'));
 setTranslator(source=>dict[source]||source,locale);t.after(()=>setTranslator());
 const ui=dom(t),assertText=(body,source,vars)=>{if(locale!=='zh-CN')assert.ok(dict[source],`missing ${locale}: ${source}`);assert.ok(body.textContent.includes(fill(source,vars).text),source);};
 const menu=paint(ui,null,{save:{tacticsTraining:{completed:{focus:{runs:2}}},tacticsRecord:{wins:7,combo:1}}});
 assertText(menu,'已完成 {runs} 次 · 可重复练习',{runs:2});
 assertText(menu,'战术委托 · {done}/{total}',{done:0,total:4});
 assertText(menu,'已记录 {wins} 场胜利。重复挑战可以继续积累实绩。',{wins:7});
 assertText(menu,'已达成 · {title}：{body}',{title:'一击双重铺垫',body:'在正式战斗中，让强化与陷阱一起增强同一击。'});
 assertText(menu,'待挑战 · {title}：{body}',{title:'让重击轻下来',body:'在正式战斗中，让虚弱与护盾共同削弱同一击。'});
 if(locale==='en')assert.doesNotMatch(menu.textContent,/[\u3400-\u9fff]/);
 for(const lessonId of ['focus','break-shield','guard','squad']){
  const state=createTacticsTraining(dataset,{lessonId});
  let body=paint(ui,state);body.querySelector('.practice-card').click();body=paint(ui,state);
  const target=body.querySelector('.tactics-unit.available');
  assert.ok(target.attrs['aria-label'].toLocaleLowerCase().includes(tr('可选目标').toLocaleLowerCase()));
  target.click();assert.equal(state.actions.length,1);body=paint(ui,state);
  if(locale==='en')assert.doesNotMatch(body.textContent+ui.focused.attrs['aria-label'],/[\u3400-\u9fff]/);
  while(!state.done){const step=trainingStep(state);selectTrainingCard(state,step.card);castTrainingCard(state,step.target);}
  body=paint(ui,state,{saved:false});
  assertText(body,state.result.kind==='prevented'?'这一击少受了 {damage} 点伤害':'这一击多造成了 {damage} 点伤害',{damage:Math.abs(state.result.actual-state.result.plain)});
  assertText(body,lessonId==='break-shield'?'直接攻击带盾目标：{damage} 点伤害':'直接攻击：{damage} 点伤害',{damage:state.result.plain});
  assertText(body,'完成配合：{damage} 点伤害',{damage:state.result.actual});
  assertText(body,'演练已完成，进度尚未保存。点击返回课堂可重试；按 Esc 离开后，再进课堂仍可重试。请先保存成功再切换角色或关闭游戏。');
  assert.equal(ui.focused.textContent,tr('返回课堂，查看记录'));
  assert.doesNotMatch(body.textContent,/\{(?:damage|step|actor|number|example|feedback)\}/);
  if(locale==='en')assert.doesNotMatch(body.textContent,/[\u3400-\u9fff]/);
 }
 const trial=createTacticsTraining(dataset);
 for(let i=0;i<2;i++){const step=trainingStep(trial);selectTrainingCard(trial,step.card);castTrainingCard(trial,step.target);}
 selectTrainingCard(trial,'Ice_SingleAttack_Level0_45');castTrainingCard(trial,'enemy');
 const example=paint(ui,trial);
 assertText(example,'进攻者身上的强化和目标身上的陷阱仍未触发；攻击需要与效果的学派匹配。');
 if(locale==='en')assert.doesNotMatch(example.textContent,/[\u3400-\u9fff]/);
 const wrong=createTacticsTraining(dataset),untouched=JSON.stringify(wrong.arena);
 const checkMessage=(key,vars)=>{
  const body=paint(ui,wrong);assertText(body,key,vars);
  assert.equal(JSON.stringify(wrong.arena),untouched);assert.equal(wrong.actions.length,0);
  if(locale==='en')assert.doesNotMatch(body.textContent,/[\u3400-\u9fff]/);
 };
 castTrainingCard(wrong,'striker');checkMessage('先选一张卡牌，再选目标。');
 selectTrainingCard(wrong,'Fire_FireDamageBlade');castTrainingCard(wrong,'enemy');
 checkMessage('这张牌不能对这个目标使用。看看它是给伙伴的强化、护盾，还是给敌人的陷阱、削弱。');
 castTrainingCard(wrong,'support');checkMessage('效果交给了{target}；本步需要交给{expected}。',{target:tr('辅助'),expected:tr('主攻')});
 selectTrainingCard(wrong,'Ice_GlobalShield');castTrainingCard(wrong,'striker');checkMessage('目标选对了，但这张牌的作用不符合本步分工。');
 selectTrainingCard(wrong,'Death_AreaDamageWeakness');castTrainingCard(wrong,'enemy');checkMessage('群体虚弱影响了敌方全体；这张牌的作用不符合本步分工。');
 selectTrainingCard(wrong,'Fire_SingleAttack_Level0_45');castTrainingCard(wrong,'enemy');checkMessage('这次对{target}造成了 {damage} 点伤害。{unspent}',{target:tr('训练靶'),damage:45,unspent:''});
 const fieldSave={tacticsTraining:{completed:Object.fromEntries(['focus','break-shield','guard','squad'].map(id=>[id,{runs:1,fieldWins:1}]))}};
 const fieldMenu=paint(ui,null,{save:fieldSave});
 assertText(fieldMenu,'实战委托 · {done}/{total}',{done:0,total:TACTICS_MILESTONES.length});
 assertText(fieldMenu,'{goal} 胜利后领取战利品，才会保存这项实绩。',{goal:tr(TACTICS_MILESTONES[0].body)});
 fieldSave.tacticsRecord=Object.fromEntries(TACTICS_MILESTONES.map(row=>[row.id,1]));fieldSave.tacticsRecord.wins=3;
 const completeMenu=paint(ui,null,{save:fieldSave});assertText(completeMenu,'战术委托已完成');
 if(locale==='en')assert.doesNotMatch(fieldMenu.textContent+completeMenu.textContent,/[\u3400-\u9fff]/);
});
