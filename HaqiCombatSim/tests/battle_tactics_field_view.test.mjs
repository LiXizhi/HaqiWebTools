import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {createAdventure,beginEncounter} from '../js/adventure_core.js';
import {createLocalFormation,localParty,localHumanResources} from '../js/adventure_local_coop_core.js';
import {restorePveBattle,playPveRound} from '../js/combat_pve_core.js';
import {cardsInHand} from '../js/combat_unit_core.js';
import {renderBattle} from '../js/views/adventure/view_battle_layer.js';
import {createTacticsFieldBattle} from '../js/tactics_field_battle_core.js';
import {createTacticsChallenge} from '../js/tactics_challenge_core.js';
import {HUNT_ID,HUNT_MARK} from '../js/adventure_hunt_core.js';
import {syncProgression} from '../js/adventure_core.js';
import {installIslandEncounters} from '../js/adventure_island_encounters_core.js';
import {fieldTacticsProfile} from '../js/adventure_field_tactics_core.js';
import {parseLocaleFile} from '../js/locale_core.js';
import {setTranslator} from '../js/locale_runtime.js';
import {renderHuntForge} from '../js/views/adventure/view_adventure_hunt.js';
import {HUNT_EQUIPMENT} from '../js/adventure_hunt_core.js';
import {syncEquipmentInstances} from '../js/adventure_equipment_instances_core.js';
import {counterReadyText,tacticalIntentPanel} from '../js/views/adventure/view_tactical_intents.js';
import {installDungeonIndex} from '../js/adventure_dungeons_core.js';
import {renderDungeons} from '../js/views/adventure/view_adventure_dungeons.js';
import {dungeonList} from '../js/adventure_dungeon_recommendations_core.js';
import {openingTeamResult} from '../js/opening_result_guidance_core.js';
import {openingTurnGuidance} from '../js/opening_turn_guidance_core.js';
import {OPEN_RING_COMMANDS} from '../js/open_ring_dialogue_core.js';

test('an empty recommendation opens quests without changing dungeon or team state',t=>{
 fakeDom(t);
 const root=new Element('div'),opened=[],content={dungeons:[]},save={level:1,dungeonRuns:{}};
 const before=JSON.stringify(save),cb={close:()=>opened.push('close'),quests:()=>opened.push('quests')};
 const text=node=>node.textContent??node.children.map(text).join('');
 renderDungeons(root,{assets:{content},save},cb);
 root.querySelectorAll('button').find(b=>text(b)==='查看冒险任务').onclick();
 assert.deepEqual(opened,['quests']);assert.equal(JSON.stringify(save),before);
 renderDungeons(root,{assets:{content},save,social:{pickingDungeon:true}},cb);
 assert.ok(!root.querySelectorAll('button').some(b=>text(b)==='查看冒险任务'));
 root.querySelectorAll('button').find(b=>text(b)==='返回冒险').onclick();
 assert.deepEqual(opened,['quests','close']);assert.equal(JSON.stringify(save),before);
});

test('tracked dungeon cards are visible on their own page while ordinary entry recommends playable content',t=>{
 fakeDom(t);
 const read=name=>JSON.parse(fs.readFileSync(new URL(`../data/adventure/${name}.json`,import.meta.url)));
 const content=read('chapter');installDungeonIndex(content,read('dungeon-index'));
 const save=createAdventure(content,{name:'导航'});save.zone='town';
 const root=new Element('div'),opened=[],cb={close(){},lobby:id=>opened.push(id)};
 const text=node=>node.textContent??node.children.map(text).join('');
 const target=content.dungeons.find(d=>d.id==='dungeon:CrazyTower_1_to_5');
 renderDungeons(root,{assets:{content},save},cb);
 assert.equal(root.querySelectorAll('button').find(b=>b.dataset.filter==='recommended').getAttribute('aria-pressed'),'true');
 assert.ok(!root.querySelectorAll('.dungeon-card').some(card=>text(card.querySelector('h3'))===target.name));
 renderDungeons(root,{assets:{content},save,dungeonId:target.id},cb);
 const card=root.querySelectorAll('.dungeon-card').find(row=>text(row.querySelector('h3'))===target.name);
 assert.ok(card);card.querySelector('button').onclick();assert.deepEqual(opened,[target.id]);
 const rows=dungeonList({content,save,filter:'all'});
 assert.ok(rows.length>6);const late=rows.at(-1);
 renderDungeons(root,{assets:{content},save,dungeonId:late.id},cb);
 assert.ok(root.querySelectorAll('.dungeon-card').some(row=>text(row.querySelector('h3'))===late.name));
 assert.ok(text(root.querySelector('.dungeon-pagination')).includes(`${Math.floor((rows.length-1)/6)+1} /`));
 renderDungeons(root,{assets:{content},save},cb);
 assert.equal(root.querySelectorAll('button').find(b=>b.dataset.filter==='recommended').getAttribute('aria-pressed'),'true');
});

class Element {
    constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attrs={};this.style={setProperty(){},removeProperty(){}};this.offsetHeight=40;this.offsetTop=22;this.className='';this.classList={add:(...names)=>{this.className+=' '+names.join(' ');},remove:(...names)=>{this.className=this.className.split(' ').filter(n=>!names.includes(n)).join(' ');},toggle:(name,on)=>{if(on)this.classList.add(name);else this.classList.remove(name);}};}
    get ownerDocument(){return document;}
    contains(node){return !!node&&(node===this||this.children.some(child=>child===node||child.contains?.(node)));}
    get firstChild(){return this.children[0];} get lastChild(){return this.children.at(-1);}
    get childNodes(){return this.children;}
    append(...nodes){for(let node of nodes){if(typeof node==='string')node={nodeType:3,textContent:node};node.remove?.();node.parent=this;this.children.push(node);}}
    prepend(...nodes){for(const node of nodes.reverse())this.insertBefore(node,this.firstChild);}
    insertBefore(node,before){node.remove?.();node.parent=this;const index=this.children.indexOf(before);if(index<0)this.children.push(node);else this.children.splice(index,0,node);}
    replaceChildren(...nodes){for(const node of this.children)node.parent=null;this.children=[];this.append(...nodes);}
    remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);this.parent=null;}
    setAttribute(k,v){this.attrs[k]=String(v);} getAttribute(k){return this.attrs[k];}
    addEventListener(){} removeEventListener(){} getContext(){return null;}
    querySelectorAll(selector){const match=n=>selector.startsWith('.')?selector.slice(1).split('.').every(cls=>n.className?.split(' ').includes(cls)):selector.startsWith('#')?n.id===selector.slice(1):n.tagName?.toLowerCase()===selector;return this.children.flatMap(n=>[...(match(n)?[n]:[]),...(n.querySelectorAll?.(selector)||[])]);}
    querySelector(s){return this.querySelectorAll(s)[0]||null;}
    getBoundingClientRect(){return {left:0,top:0,width:1500,height:900};}
}

function fakeDom(t){
 const original=Object.fromEntries(['document','Node','matchMedia','ResizeObserver','getComputedStyle'].map(k=>[k,globalThis[k]]));
 t.after(()=>{for(const [k,v] of Object.entries(original)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}});
 globalThis.Node=Element;
 globalThis.document={createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),createTextNode:text=>({nodeType:3,textContent:text}),addEventListener(){},removeEventListener(){},defaultView:{addEventListener(){},removeEventListener(){}}};
 globalThis.matchMedia=()=>({matches:false});globalThis.ResizeObserver=class{observe(){}disconnect(){}};globalThis.getComputedStyle=()=>({bottom:'24px'});
}

function scoutEncounter(id='fire-scout', school='fire') {
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 const save=createAdventure(content,{seed:1,school,starter:'dragon_green'});
 save.openingJourney={version:1,phase:'challenge',route:'battle'};
 const {checkpoint}=beginEncounter(save,content,id,{
  openRingAnchor:{x:860,y:1580,rx:168,ry:96,encounterId:id,ringId:'player:camp:'+id},
  openRingAllies:[{id:'mint',name:'青芽',school:'life',slot:2,level:3,stats:{},
   deck:[{key:'Life_SingleAttack_Level0_45',count:3},{key:'Life_SingleHeal_Level0',count:3}]}],
 });
 const battle=restorePveBattle(dataset,content,checkpoint);
 return {assets:{content,dataset,effects:{cards:{}}},save,battle,discarded:[],
  openRingUi:{active:true,lang:'en',commands:OPEN_RING_COMMANDS}};
}

test('opening ring shows one example, an optional command, then targeting and the earned receipt',t=>{
 fakeDom(t);
 const model=scoutEncounter(),{save,battle}=model,hero=battle.sides.near[0],root=new Element('div');
 const text=node=>(node.textContent||'')+(node.children?.map(text).join('')||'');
 const calls=[],cb={openRingCommand:id=>calls.push(id),finish(){}};
 const before=JSON.stringify({save,battle}),initialSave=structuredClone(save);
 renderBattle(root,model,cb);
 const examples=root.querySelectorAll('.opening-example-card');
 assert.equal(examples.length,1);
 assert.match(examples[0].querySelector('.card-select').getAttribute('aria-label'),/出击/);
 const hint=root.querySelector('.opening-turn-guidance');
 assert.equal(hint.dataset.cooperation,'1');
 assert.match(text(hint),/出击.*对手.*伙伴/);
 assert.equal(text(root.querySelector('.opening-chat-label')),'配合');
 let focused=false;
 root.querySelector('.open-ring-chat-trigger').focus=()=>{focused=true;};
 root.querySelectorAll('.open-ring-cmd-btn').find(b=>text(b).includes('Hit together!')).onclick();
 assert.deepEqual(calls,['focus']);assert.equal(focused,true);
 model.selected=cardsInHand(hero).find(entry=>String(entry.seq)===String(examples[0].dataset.seq));
 assert.ok(model.selected);
 renderBattle(root,model,cb);
 assert.equal(root.querySelectorAll('.opening-example-card').length,0);
 assert.equal(root.querySelectorAll('.opening-turn-guidance').length,0);
 assert.equal(root.querySelector('.battle-target-instruction').dataset.cooperation,'1');
 assert.match(text(root.querySelector('.battle-target-instruction')),/对手/);
 assert.equal(JSON.stringify({save,battle}),before);
 const hit=entry=>playPveRound(battle,{...entry,targetId:battle.sides.far[0].id,aiVersion:1,squadIntent:{intent:'focus'}});
 hit(model.selected);model.selected=null;
 for(let turn=0;turn<5&&!battle.finished;turn++){
  const attack=cardsInHand(hero).find(entry=>entry.key==='Fire_SingleAttack_Level0_120_adv');
  if(attack)hit(attack);else playPveRound(battle,{pass:true,aiVersion:1});
 }
 assert.equal(battle.winner,'near');
 renderBattle(root,model,cb);
 const result=root.querySelector('.result-card');
 assert.equal(result.querySelectorAll('.opening-cooperation-result').length,1);
 assert.match(text(result),/击中同一对手/);
 assert.match(text(result),/收下后永久获得试用牌/);
 assert.match(text(result),/莫尼/);
 assert.deepEqual(save,initialSave);
});

test('a pass brings the marker back, but commands, unavailable cards and old checkpoints never fake a partner attack',()=>{
 const {battle}=scoutEncounter(),[hero,ally]=battle.sides.near;
 const guide=(extra={})=>openingTurnGuidance({battle,hero,visibleHand:cardsInHand(hero),ring:true,...extra});
 const first=guide();
 assert.notEqual(guide({discarded:[first.seq]}).seq,first.seq);
 playPveRound(battle,{pass:true,aiVersion:1});
 assert.match(guide().text,/只跳过/);
 battle.lastDecision.squadIntent={intent:'focus'};
 assert.equal(guide().badge,undefined);
 assert.doesNotMatch(guide().text,/伙伴配合/);
 delete battle.lastDecision.squadIntent;
 ally.hp=0;
 assert.doesNotMatch(guide().text,/伙伴/);
 delete battle.openingCooperationVersion;
 assert.equal(guide().badge,undefined);
});

test('scout guidance marks a usable small hit against a shield in each school',()=>{
 for(const school of ['fire','ice','storm','life','death']){
  const {battle}=scoutEncounter('ice-scout',school),hero=battle.sides.near[0],visibleHand=cardsInHand(hero);
  const suggestion=openingTurnGuidance({battle,hero,visibleHand});
  assert.equal(suggestion.badge,'破盾',school);
  const entry=visibleHand.find(row=>row.seq===suggestion.seq);
  assert.equal(Number(battle.resolved.cards[entry.key].pipcost),0,school);
 }
});

test('two helpers cannot earn a joint hit for an idle player, and only effective healing counts',()=>{
 const battle={finished:true,openingCooperationVersion:1,monsterTemplates:[{openingTrainingVersion:5}],
  sides:{near:[{id:'hero'},{id:'a'},{id:'b'}],far:[{id:'mob'}]},events:[]};
 const hit={turn:1,type:'damage',target:'mob',amount:10};
 battle.events.push({...hit,caster:'a'},{...hit,caster:'b'},{...hit,caster:'hero',periodic:true},{...hit,caster:'hero',label:'reflection'},
  {type:'heal',caster:'a',target:'hero',amount:20,effective:0},{type:'heal',caster:'b',target:'hero',amount:30,effective:11});
 assert.equal(openingTeamResult(battle),'伙伴命中 2 次 · 伙伴为你恢复了 11 点生命');
 battle.events.push({...hit,caster:'hero'},{...hit,caster:'hero'});
 assert.equal(openingTeamResult(battle),'你和伙伴有 1 回合击中同一对手 · 伙伴为你恢复了 11 点生命');
});

test('hunt hand highlights one playable response and selection keeps native targeting instructions',t=>{
 fakeDom(t);
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 const save=createAdventure(content,{seed:17});save.xp=content.progression.xpThresholds[7];syncProgression(save,content);
 const {checkpoint}=beginEncounter(save,content,HUNT_ID),battle=restorePveBattle(dataset,content,checkpoint);
 playPveRound(battle,{pass:true});
 const root=new Element('div'),model={assets:{content,dataset,effects:{cards:{}}},save,battle,discarded:[]};
 const cb={select(){},target(){},swipePlay(){},discard(){},pass(){},retreat(){},finish(){},sound(){}};
 const text=node=>node.textContent??node.children.map(text).join('');
 const before=JSON.stringify({save,battle});renderBattle(root,model,cb);
 const controls=root.querySelectorAll('button');
 for(const control of ['pass','pet-cards','cast'])assert.ok(controls.some(n=>n.dataset.battleControl===control),control+' exposes a stable guide target');
 const marked=root.querySelectorAll('.hunt-suggested-card');assert.equal(marked.length,1);
 assert.match(marked[0].querySelector('.card-select').getAttribute('aria-label'),/挡重击/);
 assert.equal(text(marked[0].querySelector('.tactical-hand-role')),'挡重击');
 assert.match(text(root.querySelector('.cast-announcement')),/给自己加盾/);
 assert.equal(JSON.stringify({save,battle}),before);
 model.selected=cardsInHand(battle.sides.near[0]).find(row=>String(row.seq)===String(marked[0].dataset.seq));
 assert.ok(model.selected);renderBattle(root,model,cb);
 assert.equal(root.querySelectorAll('.hunt-suggested-card').length,0);
 assert.match(text(root.querySelector('.battle-target-instruction')),/点自己或伙伴施法/);
 model.selected=null;model.discarded=cardsInHand(battle.sides.near[0]).filter(row=>row.key==='Ice_GlobalShield').map(row=>row.seq);
 renderBattle(root,model,cb);assert.equal(root.querySelectorAll('.hunt-suggested-card').length,0);
});

test('live hunt intent panel distinguishes an earned counter from automatic retaliation and has no unused clue entry',t=>{
 fakeDom(t);
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 const save=createAdventure(content,{seed:37});save.xp=content.progression.xpThresholds[7];syncProgression(save,content);
 const {checkpoint}=beginEncounter(save,content,HUNT_ID),battle=restorePveBattle(dataset,content,checkpoint);
 assert.equal(counterReadyText(battle),'');
 const hero=battle.sides.near[0];hero.charms.push(battle.resolved.tacticalEncounter.counterCharms[hero.school]);
 assert.match(counterReadyText(battle),/你的反击机会.*本系攻击 \+100%/);
 const before=structuredClone(save),charms=[...hero.charms];
 const panel=tacticalIntentPanel({save,battle,assets:{dataset,effects:{cards:{}}}},{answerTacticalClue(){}},{open:false,answer:'',feedback:''});
 const text=node=>node.textContent??node.children.map(text).join('');
 assert.equal(text(panel.querySelector('summary')).includes('口令'),false);
 assert.match(text(panel.querySelector('.tactical-counter-ready')),/反击机会/);
 assert.equal(panel.querySelectorAll('form').length,0);
 assert.deepEqual(save,before);assert.deepEqual(hero.charms,charms,'preview cannot consume the earned counter');
 hero.hp=0;assert.equal(counterReadyText(battle),'');
});

test('hunt forge previews native stats, current health and exact action intents without changing inventory',t=>{
 fakeDom(t);
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 const save=createAdventure(content,{seed:29});save.xp=content.progression.xpThresholds[7];syncProgression(save,content);save.heroHp=123;save.inventory[HUNT_MARK]=40;
 const before=structuredClone(save),body=new Element('div'),actions=[];
 const el=(tag,cls='',...children)=>{const node=new Element(tag);node.className=cls;node.append(...children);return node;};
 const button=(label,onclick,cls)=>{const node=el('button',cls,label);node.onclick=onclick;return node;};
 renderHuntForge(body,{save,assets:{content,dataset}},{action:a=>actions.push(a),encounter:id=>actions.push(id)},{el,button,art:()=>el('img')});
 const text=node=>node.textContent??node.children.map(text).join('');
 assert.equal(body.querySelectorAll('.hunt-gear').length,3);
 assert.equal(body.querySelectorAll('.hunt-gear-spell').length,3);
 assert.match(text(body.querySelector('.hunt-readiness')),/当前生命 123/);
 assert.match(text(body.querySelector('.hunt-gear-stats')),/生命值 \+75/);
 assert.match(text(body.querySelector('.hunt-gear-spell')),/结界守护.*50%/);
 const second=body.querySelectorAll('.hunt-gear')[1].querySelectorAll('button');
 second[0].onclick();second[1].onclick();body.querySelector('.hunt-start').onclick();
 assert.deepEqual(actions,[{type:'hunt-forge',op:'select',itemId:HUNT_EQUIPMENT[1]},{type:'hunt-forge',op:'exchange',itemId:HUNT_EQUIPMENT[1]},HUNT_ID]);
 assert.deepEqual(save,before,'display and action dispatch must not mutate the save');
 assert.match(text(body.querySelector('.hunt-wallet')),/奇豆/);
 assert.match(text(body.querySelector('.hunt-recipe-status')),/还缺 3 装备精华/);
 assert.match(text(body.querySelector('.hunt-upgrade-hint')),/70.*仙豆/);
 for(const [i,item]of [17213,17487].entries()){
  const count=i===0?20:1,owned=save.inventory[item]||0;
  assert.equal(text(body.querySelectorAll('.hunt-recipe-stock')[i]),content.items[item].name+'：现有 '+owned+'，锻造后 '+(owned+count));
  assert.equal(body.querySelectorAll('.hunt-recipe')[i].querySelector('button').disabled,true);
 }
 for(const locale of ['en','ja','ko']){
  const table=parseLocaleFile(fs.readFileSync(new URL('../data/adventure/locale/'+locale+'.txt',import.meta.url),'utf8'));
  setTranslator(value=>table[value]||value,locale);
  try{
   for(const item of [17213,17487])assert.ok(table[content.items[item].name]);
   save.inventory[17213]=960;delete save.inventory[17487];const snapshot=structuredClone(save),translated=new Element('div');
   renderHuntForge(translated,{save,assets:{content,dataset}},{},{el,button,art:()=>el('img')});
   const stock=translated.querySelectorAll('.hunt-recipe-stock');
   assert.equal(text(stock[0]),table['{item}：现有 {owned}，锻造后 {after}'].replace('{item}',table[content.items[17213].name]).replace('{owned}','960').replace('{after}','980'));
   assert.equal(text(stock[1]),table['{item}：现有 {owned}，锻造后 {after}'].replace('{item}',table[content.items[17487].name]).replace('{owned}','0').replace('{after}','1'));
   assert.deepEqual(save,snapshot);
  }finally{setTranslator(null);}
 }
 save.inventory[HUNT_EQUIPMENT[0]]=1;save.equipment[2]=HUNT_EQUIPMENT[0];
 const ownedBody=new Element('div'),panels=[];
 renderHuntForge(ownedBody,{save,assets:{content,dataset}},{panel:(...args)=>panels.push(args)},{el,button,art:()=>el('img')});
 const owned=ownedBody.querySelector('.hunt-owned');assert.match(text(owned),/已穿戴/);owned.onclick();
 assert.deepEqual(panels,[['equipment',{itemId:HUNT_EQUIPMENT[0]}]]);
});

test('protected equipment cannot hide a recyclable duplicate beyond the first twelve rows',t=>{
 fakeDom(t);
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 const save=createAdventure(content,{seed:1});save.xp=content.progression.xpThresholds[7];syncProgression(save,content);
 const id=HUNT_EQUIPMENT[0];save.inventory[id]=14;syncEquipmentInstances(save,content);
 const rows=save.equipmentInstances.filter(row=>row.gsid===id);
 for(const row of rows.slice(0,13))row.serverdata.addlel=1;
 const before=structuredClone(save),actions=[],body=new Element('div');
 const el=(tag,cls='',...children)=>{const node=new Element(tag);node.className=cls;node.append(...children);return node;};
 const button=(label,onclick,cls)=>{const node=el('button',cls,label);node.onclick=onclick;return node;};
 renderHuntForge(body,{save,assets:{content,dataset}},{action:a=>actions.push(a)},{el,button,art:()=>el('img')});
 const buttons=body.querySelector('.hunt-recycle-list').querySelectorAll('button');
 assert.equal(buttons.length,12);
 const available=buttons.filter(button=>!button.disabled);assert.equal(available.length,1);
 available[0].onclick();assert.deepEqual(actions,[{type:'hunt-forge',op:'salvage',guid:rows[13].guid}]);
 assert.deepEqual(save,before,'sorting and painting keep equipment untouched');
});

test('monster practice uses the full battle HUD with normal cards, targeting, retreat and simple results',t=>{
 fakeDom(t);
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 for(const lessonId of ['focus','squad']){
  const battle=createTacticsFieldBattle(dataset,content,{lessonId}),save=createAdventure(content,{seed:1});
  const root=new Element('div'),model={assets:{content,dataset,effects:{cards:{}}},save,battle,discarded:[]};
  let target,retreated=0,next=0,finished=0;
  const callbacks={select(){},target:id=>{target=id;},swipePlay(){},discard(){},pass(){},retreat:()=>retreated++,finish:()=>finished++,practiceNext:()=>next++,sound(){}};
  renderBattle(root,model,callbacks);
  assert.equal(root.querySelectorAll('.battle-canvas').length,1);assert.equal(root.querySelectorAll('.battle-hand').length,1);
  assert.equal(root.querySelectorAll('.hand-card').length,cardsInHand(battle.sides.near[0]).length);assert.equal(root.querySelectorAll('.tactics-training').length,0);
  assert.equal(root.querySelectorAll('.opening-enemy-intent').length,1);
  const canvas=root.querySelector('.battle-canvas');canvas.battlePositions={mob0:{x:100,y:100}};canvas.clientWidth=1500;canvas.clientHeight=900;
  canvas.onclick({clientX:100,clientY:100});assert.equal(target,'mob0');
  root.querySelector('.battle-heading-actions').querySelectorAll('button').at(-1).onclick();assert.equal(retreated,1);
  battle.finished=true;battle.winner='near';renderBattle(root,model,callbacks);
  const result=root.querySelector('.result-card');assert.ok(result);
  const buttons=result.querySelectorAll('button');assert.equal(buttons.length,2);buttons[0].onclick();buttons[1].onclick();
  assert.equal(next,1);assert.equal(finished,1);
 }
});

for(const language of ['zh-CN','en','ja','ko'])test(`practice and tactical results translate complete headings and keep actions in ${language}`,t=>{
 fakeDom(t);t.after(()=>setTranslator(value=>value));
 const table=language==='zh-CN'?{}:parseLocaleFile(fs.readFileSync(new URL(`../data/adventure/locale/${language}.txt`,import.meta.url),'utf8'));
 setTranslator(value=>table[value]||value,language);
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 const text=node=>node.textContent??node.children.map(text).join('');
 for(const tactical of [false,true])for(const winner of ['near','far']){
  const battle=tactical?createTacticsChallenge(dataset,content,{id:'normal'}):createTacticsFieldBattle(dataset,content,{lessonId:'squad'});
  battle.finished=true;battle.winner=winner;
  const save=createAdventure(content,{seed:1}),before=JSON.stringify(save),root=new Element('div'),calls=[];
  renderBattle(root,{assets:{content,dataset,effects:{cards:{}}},save,battle,discarded:[]},{practiceNext:()=>calls.push('next'),adjustChallenge:()=>calls.push('adjust'),finish:()=>calls.push('finish')});
  const result=root.querySelector('.result-card');assert.ok(result);
  const title=tactical?(winner==='near'?'挑战成功':'挑战失利'):(winner==='near'?'拦路怪被打退了！':'再准备一下，重新来！');
  assert.equal(text(result.querySelector('h2')),table[title]||title);
  if(!tactical){
   const pattern=table['{size} 对 {size} · 实战']||'{size} 对 {size} · 实战';
   assert.equal(text(result.querySelector('.eyebrow')),pattern.replaceAll('{size}','4'));
  }else if(winner==='near'){
   const pattern=table['首次通关称号 · {honor}']||'首次通关称号 · {honor}';
   assert.ok(text(result).includes(pattern.replace('{honor}',table[battle.tacticsField.honor]||battle.tacticsField.honor)));
  }
  const buttons=result.querySelectorAll('button');buttons.forEach(button=>button.onclick());
  assert.deepEqual(calls,tactical?['next','adjust','finish']:['next','finish']);
  assert.equal(text(buttons.at(-1)),table['返回森林']||'返回森林');
  assert.doesNotMatch(text(result),/\{(?:size|honor|school|near|far)\}/);
  assert.equal(JSON.stringify(save),before,'rendering cannot claim rewards or change records');
 }
});

for(const language of ['zh-CN','en','ja','ko'])test(`dungeon settlement keeps record counts and equipment requirements translated in ${language}`,t=>{
 fakeDom(t);t.after(()=>setTranslator(value=>value));
 const table=language==='zh-CN'?{}:parseLocaleFile(fs.readFileSync(new URL(`../data/adventure/locale/${language}.txt`,import.meta.url),'utf8'));
 setTranslator(value=>table[value]||value,language);
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 const dungeon={id:'journey:first-watch',kind:'elite',arenas:[{id:'last'}]};content.dungeons=[dungeon];
 const save=createAdventure(content,{seed:1});save.zone=dungeon.id;
 save.dungeonRuns={[dungeon.id]:{cleared:[],challenge:{version:1,wins:0,turns:8,defeats:2,recorded:false}}};
 save.pendingEncounter={encounterId:'last',dungeonMonsterIds:[],tactics:{combo:1}};
 const battle=createTacticsFieldBattle(dataset,content,{lessonId:'focus'});
 delete battle.tacticsField;delete battle.tacticalEncounter;Object.assign(battle,{finished:true,winner:'near',turn:4});
 const before=JSON.stringify(save),root=new Element('div'),text=node=>node.textContent??node.children.map(text).join('');
 renderBattle(root,{assets:{content,dataset,effects:{cards:{}}},save,battle,discarded:[]},{finish(){}});
 const result=root.querySelector('.result-card');assert.ok(result);
 const cards=result.querySelectorAll('.battle-tactics-result');assert.equal(cards.length,3);
 const summary=table['累计 {turns} 回合 · 期间失利 {defeats} 次']||'累计 {turns} 回合 · 期间失利 {defeats} 次';
 assert.ok(text(cards[0]).includes(summary.replace('{turns}','12').replace('{defeats}','2')));
 const requirement=cards[1].querySelectorAll('li').at(-1);assert.ok(requirement);
 assert.equal(requirement.dataset.zh,'2 级可装备');
 assert.equal(requirement.textContent,(table['{level} 级可装备']||'{level} 级可装备').replace('{level}','2'));
 const milestone=cards[2].querySelector('.adventure-guidance-title');
 assert.equal(milestone.dataset.zh,'首次实绩 · '+(table['一击双重铺垫']||'一击双重铺垫'));
 assert.doesNotMatch(text(result),/\{(?:turns|defeats|level|titles)\}/);
 assert.equal(JSON.stringify(save),before,'settlement preview cannot save records or grant equipment');
});

test('hunt and wild elite results render normal settlement instead of dereferencing a training lesson',t=>{
 fakeDom(t);
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 installIslandEncounters(content,dataset,read('adventure/island-encounters.json'),read('kids/cards.json'));
 const elite=content.encounters.find(row=>fieldTacticsProfile(row,content));
 assert.ok(elite,'curated map elite exists');
 for(const encounterId of [HUNT_ID,elite.id])for(const winner of ['near','far']){
  const save=createAdventure(content,{seed:17});save.xp=content.progression.xpThresholds[7];syncProgression(save,content);
  if(encounterId!==HUNT_ID){save.zone='fire';save.position={...elite.position};}
  const {checkpoint}=beginEncounter(save,content,encounterId),battle=restorePveBattle(dataset,content,checkpoint);
  battle.finished=true;battle.winner=winner;
  const root=new Element('div'),model={assets:{content,dataset,effects:{cards:{}}},save,battle,discarded:[]};
  const before=structuredClone(save);
  renderBattle(root,model,{select(){},target(){},swipePlay(){},discard(){},pass(){},retreat(){},finish(){},sound(){}});
  assert.equal(root.querySelectorAll('.result-card').length,1,encounterId+': '+winner);
  assert.equal(root.querySelectorAll('.tactical-result').length,0);
  assert.equal(root.querySelectorAll('.battle-hand').length,1);
  assert.deepEqual(save,before,'rendering cannot grant or consume rewards');
  assert.equal(save.inventory[HUNT_MARK]||0,0);
  if(encounterId===HUNT_ID){
   assert.equal(root.querySelector('.result-card').querySelectorAll('.adventure-guidance').length,1);
   assert.equal(root.querySelector('.adventure-guidance-steps').querySelectorAll('li').length,winner==='near'?2:1);
  }
 }
});


test('defeat and draw results disclose consumed runes only when actually used',t=>{
 fakeDom(t);
 const read=p=>JSON.parse(fs.readFileSync(new URL('../data/'+p,import.meta.url)));
 const {content,dataset}=installExpansion(...['adventure/chapter.json','adventure/combat.json','adventure/pets.json','adventure/shop-candidates.json','kids/cards.json','kids/charms.json'].map(read));
 const save=createAdventure(content,{seed:17});
 const {checkpoint}=beginEncounter(save,content,'ice-scout'),battle=restorePveBattle(dataset,content,checkpoint);
 battle.finished=true;
 const root=new Element('div'),model={assets:{content,dataset,effects:{cards:{}}},save,battle,discarded:[]};
 const text=node=>node.textContent??node.children.map(text).join('');
 for(const winner of ['far',null])for(const runeUsed of [{},{23104:1}]){
  Object.assign(battle,{winner,runeUsed});renderBattle(root,model,{finish(){}});
  const message=text(root);
  assert.equal(message.includes('本场已使用的符文仍会消耗'),!!runeUsed[23104]);
  assert.equal(message.includes('已保留你的物品与任务进度'),!runeUsed[23104]);
 }
});
