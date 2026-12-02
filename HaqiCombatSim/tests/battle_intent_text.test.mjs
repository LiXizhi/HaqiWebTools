import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseLocaleFile} from '../js/locale_core.js';
import {setTranslator} from '../js/locale_runtime.js';
import {battleIntentText} from '../js/adventure/presenters/battle_intent_text.js';
import {openingEnemyIntentInfo} from '../js/opening_training_core.js';
import {examinerEnemyIntentInfo} from '../js/examiner_intent_core.js';
import {dungeonEnemyIntentInfo} from '../js/dungeon_tactics_core.js';
import {battleUnitDisplayName} from '../js/battle_unit_labels.js';

const dictionaries=Object.fromEntries(['en','ja','ko'].map(id=>[id,parseLocaleFile(fs.readFileSync(new URL(`../data/adventure/locale/${id}.txt`,import.meta.url),'utf8'))]));
function translate(id,fn){setTranslator(source=>dictionaries[id][source]||source,id);try{return fn();}finally{setTranslator(null);}}

test('every authored opening intent has translated labels and explanations in three display languages',()=>{
 for(const id of ['en','ja','ko'])translate(id,()=>{
  for(const school of ['fire','ice','storm','life','death'])for(let turn=1;turn<=14;turn++){
   const intent=openingEnemyIntentInfo({turn,monsterTemplates:[{id:school+'-scout',openingLesson:true,openingTrainingVersion:3,pool:[{key:'attack'}]}]});
   const copy=structuredClone(intent),text=battleIntentText(intent);
   assert.ok(dictionaries[id][intent.label],`${id}: ${intent.label}`);
   assert.ok(dictionaries[id][intent.detail],`${id}: ${intent.detail}`);
   assert.equal(text.label,dictionaries[id][intent.label]);
   assert.equal(text.detail,dictionaries[id][intent.detail]);
   assert.deepEqual(intent,copy);
  }
 });
 assert.equal(battleIntentText(null),null);
});

test('dungeon intent translates contextual actions and stable duplicate names without changing IDs or scheduled actions',()=>{
 const unit=(id,role)=>({id,name:'火毛怪',hp:100,maxHp:100,pips:{normal:4,power:0},wards:[],charms:[],template:{school:'fire',pool:[{key:'Ice_GlobalShield'}],dungeonTactic:{version:1,role}}});
 const a=unit('mob0','charger'),b=unit('mob1','warden'),hero=unit('hero','warden');
 const battle={turn:1,sides:{near:[hero],far:[a,b]},resolved:{cards:{Ice_GlobalShield:{key:'Ice_GlobalShield',type:'Shield'},Fire_FireDamageBlade:{key:'Fire_FireDamageBlade',type:'Blade'}}}};
 const original=structuredClone(battle),plain=dungeonEnemyIntentInfo(battle);
 assert.match(plain.detail,/火毛怪 · 1：强化；火毛怪 · 2：护盾/);
 assert.equal(battleIntentText(plain).label,plain.label);
 assert.equal(battleIntentText(plain).detail,plain.detail);
 translate('en',()=>{
  const intent=dungeonEnemyIntentInfo(battle,battleUnitDisplayName),text=battleIntentText(intent);
  assert.equal(text.label,'Damage boost / Shield');
  assert.ok(text.detail.startsWith(`${dictionaries.en['火毛怪']} · 1: Damage boost; ${dictionaries.en['火毛怪']} · 2: Shield`));
  assert.doesNotMatch(text.detail,/强化|护盾|Upgrade|\{\w+\}/);
  assert.equal(intent.targetId,plain.targetId);
  assert.equal(intent.cardKey,plain.cardKey);
 });
 assert.deepEqual(battle,original);
 a.hp=0;
 translate('en',()=>assert.ok(battleIntentText(dungeonEnemyIntentInfo(battle,battleUnitDisplayName)).detail.startsWith(`${dictionaries.en['火毛怪']} · 2: Shield`)));
});

test('examiner fixed scripts translate their current and next actions without exposing unscripted moves',()=>{
 const cards=['Death_DeathDamageTrap','Death_DeathDamageBlade','Death_SingleAttackWithLifeTap_Level2','Death_SingleAttack_Level3','Death_SingleAttack_Level0_120_adv'];
 for(const language of ['en','ja','ko'])translate(language,()=>{
  for(const [index,card] of cards.entries())for(const sneak of [false,true]){
   const sequences=[[{round:'1',card},...(sneak?[{round:'1-',card:'Death_SingleAttack_Level0_120_adv'}]:[])]];
   const battle={turn:1,monsterTemplates:[{id:'death-scout',sequences}],sides:{far:[{hp:100,template:{id:'death-scout'}}]}};
   const intent=examinerEnemyIntentInfo(battle),copy=structuredClone(intent),text=battleIntentText(intent);
   for(const key of ['label','detail'])assert.equal(text[key],dictionaries[language][intent[key]],`${language}/${index}/${key}`);
   if(intent.nextLabel){assert.ok(dictionaries[language][intent.nextLabel]);assert.doesNotMatch(text.next,/\{action\}/);}
   assert.deepEqual(intent,copy);
   assert.equal(examinerEnemyIntentInfo({...battle,turn:9}),null);
  }
 });
});

test('a scripted single enemy keeps its real target and next action in localized intent details',()=>{
 const card={key:'Fire_TestAttack',type:'SingleAttack',spellSchool:'fire'};
 const hero={id:'hero',name:'Player_42',side:'near',hp:100,maxHp:100};
 const enemy={id:'mob',name:'火毛怪',side:'far',hp:100,maxHp:100,template:{school:'fire',pool:[{key:card.key}],dungeonTactic:{version:2,role:'charger',cycle:['blade','attack']}}};
 const battle={turn:2,sides:{near:[hero],far:[enemy]},resolved:{cards:{[card.key]:card,Fire_FireDamageBlade:{key:'Fire_FireDamageBlade',type:'Blade'}}}};
 const original=structuredClone(battle),plain=dungeonEnemyIntentInfo(battle);
 assert.equal(plain.targetId,'hero');
 assert.equal(plain.nextLabel,'强化');
 assert.equal(battleIntentText(plain).detail,plain.detail);
 for(const language of ['en','ja','ko'])translate(language,()=>{
  const intent=dungeonEnemyIntentInfo(battle,battleUnitDisplayName),text=battleIntentText(intent);
  assert.equal(intent.targetId,'hero');
  assert.equal(intent.cardKey,card.key);
  assert.ok(text.detail.includes('Player_42'));
  assert.ok(text.detail.includes(dictionaries[language]['战斗预告 · 攻击']));
  assert.ok(text.detail.includes(dictionaries[language]['战斗预告 · 强化']));
  assert.doesNotMatch(text.detail,/当前瞄准|下一回合|\{\w+\}/);
  assert.equal(text.next,dictionaries[language]['下回合：{action}'].replace('{action}',dictionaries[language]['战斗预告 · 强化']));
 });
 assert.deepEqual(battle,original);
});

test('dynamic practice cues translate templates and names, while next-turn and unknown names remain intact',()=>{
 for(const id of ['en','ja','ko'])translate(id,()=>{
  for(const source of ['{name}有盾：先用小攻击消耗护盾。','强化和陷阱都在：用烈火攻击打{name}！','身上已有强化：给{name}挂烈火陷阱，再攻击它。','选手里能用的攻击，和茜茜一起打退{name}。']){
   const intent={label:'legacy',labelMessage:{source,vars:{name:'Player_42'}},nextLabel:'攻击'};
   const copy=structuredClone(intent),text=battleIntentText(intent);
   assert.ok(dictionaries[id][source]);assert.ok(text.label.includes('Player_42'));
   assert.doesNotMatch(text.label,/\{\w+\}/);assert.notEqual(text.label,source);
   assert.equal(text.next,dictionaries[id]['下回合：{action}'].replace('{action}',dictionaries[id]['战斗预告 · 攻击']));
   assert.deepEqual(intent,copy);
  }
 });
 setTranslator(null);
 const source='{name}有盾：先用小攻击消耗护盾。';
 assert.equal(battleIntentText({labelMessage:{source,vars:{name:'测试伙伴'}}}).label,'测试伙伴有盾：先用小攻击消耗护盾。');
});
