import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {createOpeningController} from '../js/adventure/opening_controller.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file,import.meta.url)));
const {dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
function harness(kind){
 const ctx={save:{school:'fire',seed:41,languageLearning:{target:'en',native:'zh-CN'}},roleEpoch:1,roleStorage:{},roleStore:{owner:'one',catalog:{activeId:'hero'}},stage:'world',panel:null,assets:{dataset,content:{}}};
 ctx.setPanel=value=>{ctx.panel=value;};
 const effects={writes:0,closes:0,tracked:0,dialogues:0,errors:[],renders:0};let actions,outcome='success';
 const controller=createOpeningController({getContext:()=>ctx,nodes:{overlay:{}},model:()=>({}),currentQuestFn:()=>({id:63010}),
  close:()=>{ctx.panel=null;effects.closes++;},renderCompanionPractice:(_r,_m,_l,cb)=>{actions=cb;effects.renders++;},renderMentorPractice:(_r,_m,_l,cb)=>{actions=cb;effects.renders++;},
  safely:fn=>{try{return fn();}catch(error){effects.errors.push(error.message);return false;}},spellSound:{play(){}},
  commitSave(){},commitReward:()=>{effects.writes++;if(outcome==='throw')throw Error('storage full');if(outcome==='null')return null;if(outcome!=='success')return {[outcome]:true};ctx.save=structuredClone(ctx.save);return {save:ctx.save,result:{},skipped:false,rejected:false};},
  petScene:()=>({dialogue:()=>effects.dialogues++}),paintHud(){},track:()=>effects.tracked++,
 });
 if(kind==='companion')controller.openCompanionPractice();else controller.openMentorPractice(36209);
 const session=kind==='companion'?controller.getCompanionPractice():controller.getMentorPractice();
 return {ctx,effects,controller,session,get actions(){return actions;},outcome:value=>{outcome=value;}};
}
const changes={owner:h=>{h.ctx.roleStore.owner='two';},role:h=>{h.ctx.roleStore.catalog.activeId='other';},storage:h=>{h.ctx.roleStorage={};},epoch:h=>{h.ctx.roleEpoch++;},save:h=>{h.ctx.save=structuredClone(h.ctx.save);},stage:h=>{h.ctx.stage='title';},panel:h=>{h.ctx.panel='pets';}};
for(const [reason,change] of Object.entries(changes))test('companion practice ignores stale '+reason+' callbacks',()=>{
 const h=harness('companion'),before=JSON.stringify(h.session.lesson),renders=h.effects.renders,closes=h.effects.closes;
 change(h);h.actions.select(h.session.lesson.keys[1]);h.actions.target();h.session.lesson.done=true;h.actions.complete();h.session.lesson.done=false;h.actions.close();
 assert.equal(JSON.stringify(h.session.lesson),before);assert.equal(h.effects.writes,0);assert.equal(h.effects.renders,renders);assert.equal(h.effects.closes,closes);assert.equal(h.effects.dialogues,0);
});
for(const kind of ['companion','mentor'])for(const outcome of ['null','skipped','rejected','throw'])test(kind+' completion preserves finished lesson on '+outcome+' and retries once',()=>{
 const h=harness(kind);h.session.lesson.done=true;h.outcome(outcome);const closes=h.effects.closes;h.actions.complete();
 assert.equal(h.ctx.panel,kind+'-practice');assert.equal(h.effects.closes,closes);assert.equal(h.effects.tracked,0);assert.equal(h.effects.dialogues,0);
 assert.equal(kind==='companion'?h.controller.getCompanionPractice():h.controller.getMentorPractice(),h.session);
 h.outcome('success');h.actions.complete();h.actions.complete();assert.equal(h.effects.writes,2);assert.equal(h.effects.tracked,1);assert.equal(h.ctx.panel,null);
});
test('current companion practice completes its legal heal and closes only once',()=>{
 const h=harness('companion');h.actions.complete();assert.equal(h.effects.writes,0);h.actions.select(h.session.lesson.keys[1]);h.actions.target();assert.equal(h.session.lesson.done,true);
 h.actions.complete();h.actions.complete();assert.equal(h.effects.writes,1);assert.equal(h.effects.tracked,1);assert.equal(h.effects.dialogues,1);
});
