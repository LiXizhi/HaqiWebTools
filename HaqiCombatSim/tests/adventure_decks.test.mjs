import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import {prepareDebugEdit} from '../js/adventure_debug_core.js';
import {setTranslator} from '../js/locale_runtime.js';
import {lookup,parseLocaleFile} from '../js/locale_core.js';
const content=JSON.parse(fs.readFileSync(new URL('../data/adventure/chapter.json',import.meta.url)));
const copy=x=>JSON.parse(JSON.stringify(x));
test('legacy single deck migrates without losing cards; layouts switch and round-trip independently',()=>{
    const s=A.createAdventure(content);delete s.deckLayouts;delete s.activeDeckLayout;
    const migrated=A.parseSave(s,content);assert.deepEqual(migrated.deckLayouts[0].deck,s.deck);
    migrated.inventory[24003]=2;migrated.xp=content.progression.xpThresholds[9];A.syncProgression(migrated,content);
    const first=copy(s.deck),second=[{key:s.deck[0].key,count:1}];
    A.applyAction(migrated,content,{type:'deck-layouts',layouts:[{bagItemId:0,name:'基础卡包',deck:first},{bagItemId:24003,name:'翡翠口袋',deck:second}],active:1});
    const restored=A.parseSave(JSON.stringify(migrated),content);
    assert.deepEqual(A.playerSpec(restored,content).deck,second);
    assert.equal(restored.deckLayouts.filter(row=>row.bagItemId===24003).length,1);
    assert.equal(restored.equipment[24],24003);
});
test('layout validation rejects malformed inactive decks and changes during battle atomically',()=>{
    const s=A.createAdventure(content),before=copy(s);
    for(const action of [
        {layouts:[{name:'',deck:s.deck}],active:0},
        {layouts:[{name:'正常',deck:s.deck},{name:'异常',deck:[{key:s.deck[0].key,count:999}]}],active:0},
        {layouts:[{name:'正常',deck:s.deck}],active:6},
    ]){assert.throws(()=>A.applyAction(s,content,{type:'deck-layouts',...action}));assert.deepEqual(s,before);}
    s.pendingEncounter={};assert.throws(()=>A.applyAction(s,content,{type:'deck-layouts',layouts:before.deckLayouts,active:0}),/战斗/);
    const bad=copy(before);bad.deckLayouts.push({name:'空卡包',deck:[]});assert.throws(()=>A.parseSave(bad,content));
});
test('capacity changes and debug ownership changes reconcile every saved layout',()=>{
    const s=A.createAdventure(content);s.xp=content.progression.xpThresholds[9];A.syncProgression(s,content);
    s.inventory[24003]=2;A.applyAction(s,content,{type:'equip',itemId:24003});
    const large=A.recommendedDeck(s,content);
    A.applyAction(s,content,{type:'deck-layouts',layouts:[{bagItemId:24003,name:'翡翠口袋',deck:large}],active:0});
    A.applyAction(s,content,{type:'unequip',slot:24});
    for(const layout of s.deckLayouts)A.validDeck({...s,equipment:{...s.equipment,24:layout.bagItemId}},content,layout.deck);
    const next=prepareDebugEdit(s,content,{['card:'+s.deck[0].key]:1}).save;
    for(const layout of next.deckLayouts)A.validDeck({...next,equipment:{...next.equipment,24:layout.bagItemId}},content,layout.deck);
    assert.deepEqual(next.deckLayouts[next.activeDeckLayout].deck,next.deck);
});
import {renderDeckEditor,hoverPreviewPosition} from '../js/views/adventure/view_adventure_deck.js';
function domHelpers(){
    class Element {
        constructor(tag,cls='',...children){this.tag=tag;this.className=cls;this.children=[];this.attributes={};this.dataset={};this.style={};this.isConnected=true;this.classList={add(){},remove(){}};this.append(...children);}
        append(...children){for(const child of children.flat().filter(x=>x!==null&&x!==undefined)){if(child&&typeof child==='object')child.parentElement=this;this.children.push(child);}}
        replaceChildren(...children){this.children=[];this.append(...children);}
        setAttribute(k,v){this.attributes[k]=v;}
        getAttribute(k){return this.attributes[k];}
        remove(){this.isConnected=false;if(this.parentElement?.children)this.parentElement.children=this.parentElement.children.filter(child=>child!==this);}
        addEventListener(type,fn,options){(this.listeners||=[]).push({type,fn,options});}
        closest(selector){const cls=selector.startsWith('.')?selector.slice(1):selector;for(let node=this;node;node=node.parentElement)if(String(node.className||'').split(/\s+/).includes(cls))return node;return null;}
        querySelector(selector){
            if(selector===':scope > .teach-pointer')return this.children.find(n=>n?.className==='teach-pointer')||null;
            const cls=selector.startsWith('.')?selector.slice(1):null;if(!cls)return null;
            const walk=node=>{if(String(node.className||'').split(/\s+/).includes(cls))return node;for(const child of node.children||[])if(child&&typeof child==='object'){const found=walk(child);if(found)return found;}return null;};
            return walk(this);
        }
        getContext(){return {};}
        getBoundingClientRect(){return {left:0,top:0,right:300,bottom:200};}
    }
    const el=(...args)=>new Element(...args),button=(label,fn,cls='')=>{const b=el('button',cls,label);b.onclick=fn;return b;};
    // The shared close control builds its own nodes; expose the harness DOM so
    // views can create them without a browser document.
    globalThis.document={body:new Element('body'),createElement:(...args)=>new Element(...args),createElementNS:()=>new Element('svg')};
    return {el,button,spellFace:()=>el('canvas')};
}
test('deck drag follows pointer; touch hold and right click inspect without removing',t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const c=copy(content),s=A.createAdventure(c),h=domHelpers(),body=h.el('section');
    const cards=Object.fromEntries(c.learn[s.school].map(row=>[row.key,{key:row.key,name:row.key}]));
    renderDeckEditor(body,{save:s,assets:{content:c,dataset:{cards},effects:{cards:{}},skillArt:{}}},{action(){}},h);
    const find=(node,cls)=>node?.className===cls?node:node?.children?.map(child=>find(child,cls)).find(Boolean);
    const slots=find(body,'bag-slots'),preview=find(body,'bag-detail'),count=()=>slots.children.filter(x=>x.tag==='button').length;
    const initial=count(),slot=slots.children[0];
    slot.onpointerdown({button:0,pointerType:'touch',clientX:20,clientY:20});t.mock.timers.tick(550);
    assert.equal(count(),initial);assert.equal(preview.hidden,false);assert.equal(preview.attributes.role,'dialog');
    slot.onpointerup({clientX:20,clientY:20});slot.onclick();assert.equal(count(),initial);
    slot.onpointerdown({button:0,pointerType:'mouse',clientX:20,clientY:20});
    slot.onpointermove({clientX:80,clientY:60});
    const ghost=document.body.children.at(-1);assert.equal(ghost.className,'bag-drag-ghost');assert.equal(ghost.hidden,false);
    assert.equal(ghost.style.left,'80px');assert.equal(ghost.style.top,'60px');
    slot.onpointermove({clientX:350,clientY:80});assert.equal(ghost.style.left,'350px');
    slot.onpointerup({clientX:350,clientY:80});assert.equal(count(),initial-1);assert.equal(ghost.hidden,true);
    const inside=slots.children[0];inside.onpointerdown({button:0,clientX:20,clientY:20});inside.onpointermove({clientX:80,clientY:20});inside.onpointerup({clientX:80,clientY:20});inside.onclick();
    assert.equal(count(),initial-1,'drop inside and generated click retain card');
    inside.onpointerdown({button:0,clientX:20,clientY:20});inside.onpointermove({clientX:350,clientY:20});inside.onpointercancel();
    assert.equal(count(),initial-1);assert.equal(ghost.hidden,true);
    inside.oncontextmenu({preventDefault(){}});assert.equal(count(),initial-1);assert.equal(preview.hidden,false);
    inside.onpointerdown({button:0,pointerType:'mouse',clientX:20,clientY:20});inside.onpointerup({clientX:20,clientY:20});
    inside.onpointerenter({pointerType:'mouse'});t.mock.timers.tick(350);assert.equal(preview.attributes.role,'tooltip');inside.onpointerleave();assert.equal(preview.hidden,true);
    inside.onkeydown({key:'Delete',preventDefault(){}});assert.equal(count(),initial-2);
    assert.equal(s.deck.reduce((n,row)=>n+row.count,0),initial,'draft keeps save intact');
});
import {installExpansion} from '../js/adventure_expansion_core.js';
test('equipment cards only show a transient card face without preview actions',t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const s=A.createAdventure(content);s.xp=114;A.syncProgression(s,content);s.inventory[1912]=1;
    A.applyAction(s,content,{type:'equip',itemId:1912});
    const fixed=A.playerSpec(s,content).fixedCards;assert.ok(fixed.length);
    const cards=Object.fromEntries([...content.learn[s.school],...fixed].map(row=>[row.key,{key:row.key,name:row.key}]));
    const h=domHelpers(),body=h.el('section');
    renderDeckEditor(body,{save:s,assets:{content,dataset:{cards},effects:{cards:{}},skillArt:{}}},{action(){}},h);
    const find=(node,cls)=>node?.className===cls?node:node?.children?.map(child=>find(child,cls)).find(Boolean);
    const equipmentPanel=find(body,'bag-equipment');
    assert.equal(equipmentPanel.tag,'details');assert.equal(equipmentPanel.open,true);
    const slot=find(body,'bag-slots equipment-card-slots').children[0],preview=find(body,'bag-detail');
    slot.onpointerenter({pointerType:'mouse'});t.mock.timers.tick(350);
    assert.equal(preview.hidden,false);assert.equal(preview.attributes.role,'tooltip');
    assert.deepEqual(preview.children.map(node=>node.tag),['canvas']);
    slot.onclick();assert.deepEqual(preview.children.map(node=>node.tag),['canvas']);
    assert.equal(slot.oncontextmenu,undefined);assert.equal(slot.onpointerup,undefined);
    slot.onpointerleave();assert.equal(preview.hidden,true);
    slot.onfocus();t.mock.timers.tick(350);assert.equal(preview.hidden,false);
    slot.onblur();assert.equal(preview.hidden,true);
});
import {trainingPoints,skillLearningStatus} from '../js/adventure_learning_core.js';
const readData=name=>JSON.parse(fs.readFileSync(new URL('../data/'+name+'.json',import.meta.url)));
function expanded(){return installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms','kids/card_names'].map(readData));}

test('training points enforce exchange prerequisites, class restrictions and atomic spending',()=>{
    const {content:c}=expanded(),s=A.createAdventure(c);
    const ice=c.cardItems[22139],iceNext=c.cardItems[22140],life=c.cardItems[22158];
    const learn=keys=>A.applyAction(s,c,{type:'deck-layouts',layouts:s.deckLayouts,active:0,learnedKeys:keys});
    const before=copy(s);assert.throws(()=>learn([ice]),/训练点/);assert.deepEqual(s,before);
    s.xp=c.progression.xpThresholds[3];A.syncProgression(s,c);assert.equal(trainingPoints(s,c),1);
    assert.throws(()=>learn([iceNext]),/前置/);
    const leveled=copy(s);assert.throws(()=>learn([ice,life]),/训练点/);assert.deepEqual(s,leveled);
    assert.throws(()=>A.applyAction(s,c,{type:'deck-layouts',learnedKeys:[ice],layouts:[{name:'非法卡包',deck:[{key:ice,count:999}]}],active:0}));
    assert.deepEqual(s,leveled,'invalid deck rolls back a valid paid lesson');
    const restricted=c.cardLibrary.find(row=>row.key===c.cardItems[22332]);
    assert.match(skillLearningStatus(s,c,restricted).reason,/仅本系/);
    learn([ice,ice]);assert.equal(trainingPoints(s,c),0);assert.equal(s.trainingPointsSpent,1);
    A.syncProgression(s,c);assert.equal(trainingPoints(A.parseSave(s,c),c),0);
    s.xp=c.progression.xpThresholds[7];A.syncProgression(s,c);assert.equal(trainingPoints(s,c),1);
    learn([iceNext]);assert.equal(trainingPoints(s,c),0);
    const own=c.cardLibrary.find(row=>row.key===c.cardItems[22101]);delete s.cards[own.key];
    assert.equal(skillLearningStatus(s,c,own).cost,0);learn([own.key]);assert.equal(s.trainingPointsSpent,2);
    const variant=c.cardLibrary.find(row=>row.key.endsWith('_Binding')&&!c.skillLearning.courses[row.key]&&!s.cards[row.key]);
    assert.equal(skillLearningStatus(s,c,variant).allowed,false);
    assert.throws(()=>learn([variant.key]),/其他途径/);
    const old=copy(s);delete old.trainingPointLevel;delete old.trainingPointsSpent;
    const migrated=A.parseSave(old,c);assert.deepEqual(migrated.cards,s.cards);assert.equal(trainingPoints(migrated,c),2);
    for(const spent of [-1,1.5,999]){const bad=copy(s);bad.trainingPointsSpent=spent;assert.throws(()=>A.parseSave(bad,c),/训练点/);}
    const invalid=copy(s);invalid.trainingPointLevel=999;assert.throws(()=>A.parseSave(invalid,c),/训练点/);
});

test('deck defaults to learned cards and stages learning points until save',t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const {content:c,dataset}=expanded(),s=A.createAdventure(c);s.xp=c.progression.xpThresholds[9];A.syncProgression(s,c);s.trainingPointsSpent=trainingPoints(s,c)-1;
    const h=domHelpers(),body=h.el('section');let action;
    renderDeckEditor(body,{save:s,assets:{content:c,dataset,effects:{cards:{}},skillArt:{}}},{action:value=>action=value},h);
    const all=node=>[node,...(node?.children||[]).flatMap(child=>typeof child==='object'?all(child):[])];
    const nodes=()=>all(body),byLabel=label=>nodes().find(node=>node.attributes?.['aria-label']===label);
    const toggle=nodes().find(node=>node.className==='bag-filter');assert.equal(toggle.attributes['aria-pressed'],'true');
    assert.equal(nodes().filter(node=>node.className==='bag-library-card ').length,Object.keys(s.cards).length);
    const badges=nodes().filter(node=>node.className==='bag-card-count');
    assert.equal(badges.length,s.deck.length);
    assert.deepEqual(badges.map(node=>Number(node.children[0])).sort(),s.deck.map(row=>row.count).sort());
    assert.ok(nodes().filter(node=>node.className==='bag-library-card ').every(node=>!node.children.some(child=>child?.tag==='small')));
    toggle.onclick();nodes().find(node=>node.dataset?.school==='ice').onclick();
    const key=c.cardItems[22139],add=byLabel('学习并放入'+dataset.cards[key].name);
    assert.equal(add.attributes['aria-disabled'],'false');
    assert.ok(!nodes().some(node=>node.className==='bag-quick-add'));
    const preview=nodes().find(node=>node.className==='bag-detail');
    add.onpointerdown({button:0,pointerType:'touch',clientX:20,clientY:20});t.mock.timers.tick(550);
    assert.equal(preview.hidden,false);add.onpointerup({clientX:20,clientY:20});add.onclick();
    assert.ok(!nodes().some(node=>node.textContent==='训练点：0'),'long press does not learn');
    add.onpointerdown({button:0,pointerType:'touch',clientX:20,clientY:20});add.onpointermove({clientX:20,clientY:80});t.mock.timers.tick(600);
    add.onpointercancel();add.onclick();assert.ok(!nodes().some(node=>node.textContent==='训练点：0'),'scroll does not learn');
    add.oncontextmenu({preventDefault(){}});assert.equal(preview.hidden,false);
    add.onpointerdown({button:0,pointerType:'mouse',clientX:20,clientY:20});add.onpointerup({clientX:20,clientY:20});add.onclick();
    assert.equal(s.cards[key],undefined);assert.equal(trainingPoints(s,c),1);
    assert.ok(nodes().some(node=>node.textContent==='训练点：0'));
    const pager=nodes().find(node=>node.className==='bag-pager');
    const save=pager.children.find(node=>node.tag==='button'&&node.children[0]==='保存');
    assert.equal(nodes().some(node=>node.className==='bag-footer'),false);
    save.onclick();
    A.applyAction(s,c,action);assert.ok(s.cards[key]);assert.equal(trainingPoints(s,c),0);
});

test('bag selector stages real equipment and five-copy decks; navigation uses owned upgrades before shopping',()=>{
    const {content:c,dataset}=expanded(),s=A.createAdventure(c);
    s.xp=c.progression.xpThresholds[29];A.syncProgression(s,c);s.inventory[24014]=1;
    const h=domHelpers(),body=h.el('section'),shopView={};let action,panel;
    const model={save:s,shopView,assets:{content:c,dataset,effects:{cards:{}},skillArt:{}}};
    const callbacks={action:value=>action=value,panel:(kind,options)=>panel={kind,options}};
    renderDeckEditor(body,model,callbacks,h);
    const all=node=>[node,...(node?.children||[]).flatMap(child=>typeof child==='object'?all(child):[])];
    const beforeNavigation=copy(s);
    all(body).find(node=>node.tag==='button'&&node.children[0]==='装备已有卡包').onclick();
    assert.deepEqual(panel,{kind:'equipment',options:{}});
    assert.equal(action,undefined,'opening owned equipment must not issue a purchase');
    assert.deepEqual(s,beforeNavigation,'navigation must not spend or equip');
    const selectBag=id=>all(body).find(node=>node.dataset?.bagItemId===String(id)).onclick();
    selectBag(24014);
    const recommend=all(body).find(node=>node.tag==='button'&&node.children[0]==='推荐');recommend.onclick();
    assert.equal(s.equipment[24],undefined,'changing equipment is only a draft');
    selectBag(0);selectBag(24014);
    all(body).find(node=>node.tag==='button'&&node.children[0]==='保存').onclick();
    assert.equal(action.bagItemId,24014);assert.ok(action.layouts[action.active].deck.length>0);assert.ok(action.layouts[action.active].deck.every(row=>row.count>0&&row.count<=5&&s.cards[row.key]));
    assert.ok(!all(body).some(node=>node.tag==='select'||node.className==='bag-add'));
    assert.equal(all(body).find(node=>node.className==='bag-status').hidden,true);
    A.applyAction(s,c,action);assert.equal(s.equipment[24],24014);
    const equippedBody=h.el('section');
    renderDeckEditor(equippedBody,model,callbacks,h);
    assert.ok(!all(equippedBody).some(node=>node.tag==='button'&&node.children[0]==='装备已有卡包'));
    const savedAction=action,afterEquip=copy(s);
    all(equippedBody).find(node=>node.tag==='button'&&node.children[0]==='查看可用卡包').onclick();
    assert.equal(panel.kind,'shop');assert.equal(panel.options.category,'bag');assert.equal(panel.options.mode,'catalog');
    assert.equal(action,savedAction,'opening the catalog must not issue a purchase');
    assert.deepEqual(s,afterEquip);
});
for(const locale of ['zh','en','ja','ko'])test('deck coach and bag navigation use UI language without spending or discarding the draft: '+locale,()=>{
    const dict=locale==='zh'?null:parseLocaleFile(fs.readFileSync(new URL('../data/adventure/locale/'+locale+'.txt',import.meta.url),'utf8'));
    setTranslator(key=>dict?lookup(key,locale,{[locale]:dict}):key,locale);
    try{
        const {content:c,dataset}=expanded(),s=A.createAdventure(c);
        s.xp=c.progression.xpThresholds[29];A.syncProgression(s,c);s.inventory[24014]=1;
        s.quests[63012]={accepted:true,claimed:false};
        const before=copy(s),h=domHelpers(),body=h.el('section');let panel;
        renderDeckEditor(body,{save:s,assets:{content:c,dataset,effects:{cards:{}},skillArt:{}}},{action(){assert.fail('navigation must not spend or save');},panel:(kind,options)=>panel={kind,options}},h);
        const all=node=>[node,...(node?.children||[]).flatMap(child=>typeof child==='object'?all(child):[])],nodes=all(body);
        assert.equal(nodes.find(node=>node.className==='bag-detail').attributes['aria-label'],{zh:'卡牌预览',en:'Card preview',ja:'カードプレビュー',ko:'카드 미리보기'}[locale]);
        const heading=nodes.find(node=>node.tag==='strong'&&String(node.children[0]).includes({zh:'考核准备',en:'Exam preparation',ja:'試験の準備',ko:'시험 준비'}[locale]));
        assert.ok(heading);assert.ok(nodes.some(node=>node.attributes?.['aria-label']==={zh:'考核配卡提示',en:'Exam deck hints',ja:'試験用デッキのヒント',ko:'시험 덱 구성 힌트'}[locale]));
        const shop=nodes.find(node=>node.tag==='button'&&node.children[0]==={zh:'装备已有卡包',en:'Equip an owned card bag',ja:'所持するカードバッグを装備',ko:'보유한 카드 가방 장착'}[locale]);
        assert.ok(shop);if(locale==='en'){
            assert.doesNotMatch(shop.title,/[\u4e00-\u9fff]/);
            assert.ok(nodes.some(node=>node.tag==='summary'&&node.children[0]==='Show hint'));
            assert.ok(nodes.some(node=>node.tag==='p'&&String(node.children[0]).startsWith('Add a trap card for your school')));
        }
        shop.onclick();assert.equal(panel.kind,'equipment');assert.deepEqual(s,before);
        s.equipment[24]=24014;
        const equipped=copy(s),equippedBody=h.el('section');
        renderDeckEditor(equippedBody,{save:s,assets:{content:c,dataset,effects:{cards:{}},skillArt:{}}},{action(){assert.fail('catalog navigation must not purchase');},panel:(kind,options)=>panel={kind,options}},h);
        const catalog=all(equippedBody).find(node=>node.tag==='button'&&node.children[0]==={zh:'查看可用卡包',en:'View available card bags',ja:'使えるカードバッグを見る',ko:'사용 가능한 카드 가방 보기'}[locale]);
        assert.ok(catalog);if(locale==='en')assert.doesNotMatch(catalog.title,/[\u4e00-\u9fff]/);
        catalog.onclick();assert.equal(panel.kind,'shop');assert.equal(panel.options.mode,'catalog');assert.equal(panel.options.category,'bag');assert.deepEqual(s,equipped);
    }finally{setTranslator(null);}
});

test('all six schools are searchable; verified cross-school learning spends points and persists',()=>{
    const {content:c,dataset}=expanded(),s=A.createAdventure(c);
    s.xp=c.progression.xpThresholds[7];A.syncProgression(s,c);
    assert.deepEqual(new Set(c.cardLibrary.map(row=>row.school)),new Set(['fire','ice','storm','life','death','balance']));
    assert.ok(c.cardLibrary.length>600);
    assert.ok(c.cardLibrary.every(row=>dataset.cards[row.key]));
    assert.ok(!c.cardLibrary.some(row=>row.key==='Pass'||row.key==='Dead'));
    const rows=[22139,22158].map(id=>c.cardLibrary.find(row=>row.key===c.cardItems[id]));
    assert.ok(rows.every(Boolean));
    A.applyAction(s,c,{type:'deck-layouts',learnedKeys:rows.map(row=>row.key),layouts:[{name:'混合系',deck:rows.map(row=>({key:row.key,count:2}))}],active:0});
    const restored=A.parseSave(JSON.stringify(s),c);
    assert.equal(restored.school,'fire');assert.equal(restored.deck.reduce((n,row)=>n+row.count,0),4);
    for(const row of rows)assert.equal(restored.cards[row.key],3);
    assert.deepEqual(A.playerSpec(restored,c).deck,s.deck);
    assert.equal(restored.trainingPointsSpent,2);
});
test('learning and deck changes commit atomically, respecting required levels and unsupported effects',()=>{
    const {content:c}=expanded(),s=A.createAdventure(c),before=copy(s);
    for(const lesson of [c.cardLibrary.find(row=>row.level>1),c.cardLibrary.find(row=>!row.supported)]){
        assert.throws(()=>A.applyAction(s,c,{type:'deck-layouts',learnedKeys:[lesson.key],layouts:s.deckLayouts,active:0}));assert.deepEqual(s,before);
    }
    const lesson=c.cardLibrary.find(row=>row.school==='balance'&&row.supported&&row.level===1);
    assert.throws(()=>A.applyAction(s,c,{type:'deck-layouts',learnedKeys:[lesson.key],layouts:[{name:'无效',deck:[{key:lesson.key,count:99}]}],active:0}));
    assert.deepEqual(s,before);
});

test('deck arrow stays on the next owned card while the deck is under 8, even after a click',()=>{
    const {content:c,dataset}=expanded(),s=A.createAdventure(c),key='Fire_FireDamageBlade';
    assert.equal(dataset.cards[key].name,'烈火术');
    assert.ok(s.deck.reduce((n,row)=>n+row.count,0)<8);
    s.cards[key]=1;s.tips.teachDeck=true;
    const h=domHelpers(),body=h.el('section');
    renderDeckEditor(body,{save:s,assets:{content:c,dataset,effects:{cards:{}},skillArt:{}}},{action(){}},h);
    const all=node=>[node,...(node?.children||[]).flatMap(child=>typeof child==='object'?all(child):[])];
    const nodes=()=>all(body);
    const pointed=()=>nodes().find(node=>node.children?.some(child=>child?.className==='teach-pointer'));
    assert.equal(pointed().attributes['aria-label'],'放入烈火术');
    assert.equal(nodes().some(node=>node.attributes?.['aria-label']?.startsWith('烈火术，第')),false);
    pointed().onclick();
    assert.ok(nodes().some(node=>node.attributes?.['aria-label']?.startsWith('烈火术，第 1 张')));
    assert.equal(s.deck.some(row=>row.key===key),false);
    assert.equal(pointed().attributes['aria-label'],'放入烈火术');
    const full=A.createAdventure(c);full.cards[key]=1;
    full.deck=[{key:full.deck[0].key,count:8}];full.deckLayouts[full.activeDeckLayout].deck=full.deck.map(row=>({...row}));
    const fullBody=h.el('section');
    renderDeckEditor(fullBody,{save:full,assets:{content:c,dataset,effects:{cards:{}},skillArt:{}}},{action(){}},h);
    const fullNodes=all(fullBody);
    assert.equal(fullNodes.some(node=>node.children?.some(child=>child?.className==='teach-pointer')),false);
    const town=A.createAdventure(c);town.zone='town';town.cards[key]=1;
    const townBody=h.el('section');
    renderDeckEditor(townBody,{save:town,assets:{content:c,dataset,effects:{cards:{}},skillArt:{}}},{action(){}},h);
    assert.equal(all(townBody).find(node=>node.children?.some(child=>child?.className==='teach-pointer'))?.attributes['aria-label'],'放入烈火术');
});
test('close and save both commit clean or changed decks without a prompt and retain failed drafts',()=>{
    const {content:c,dataset}=expanded(),s=A.createAdventure(c),h=domHelpers();
    const open=(fail=false)=>{
        const modal=h.el('section','modal'),body=h.el('section');
        let closed=0;const close=h.button('',()=>{closed++;},'close-button');
        modal.append(close,body);
        let saved=0;
        renderDeckEditor(body,{save:s,assets:{content:c,dataset,effects:{cards:{}},skillArt:{}}},{action(action){saved++;if(fail)return false;A.applyAction(s,c,action);return true;},close:()=>{closed++;},panel(){}},h);
        const prompt=()=>modal.querySelector('.bag-save-prompt');
        const text=node=>node?.children?.[0];
        return {close,prompt,text,closed:()=>closed,saved:()=>saved,modal};
    };
    s.cards.Fire_FireDamageBlade=1;
    const clean=open();
    clean.close.onclick();
    assert.equal(clean.closed(),1);
    assert.equal(clean.saved(),1);
    assert.equal(s.tips.deckEdited,true);
    assert.equal(clean.prompt(),null);
    const dirty=open();
    const nodes=[dirty.modal];for(let i=0;i<nodes.length;i++)for(const child of nodes[i].children||[])if(child&&typeof child==='object')nodes.push(child);
    const card=nodes.find(node=>node.children?.some(child=>child?.className==='teach-pointer'));
    assert.ok(card, `no pointer among ${nodes.length} nodes`);
    const before=s.deck.reduce((sum,row)=>sum+row.count,0);
    card.onclick();
    dirty.close.onclick();
    assert.equal(dirty.prompt(),null);
    assert.equal(dirty.saved(),1);
    assert.equal(dirty.closed(),1);
    assert.equal(s.deck.reduce((sum,row)=>sum+row.count,0),before+1);
    const findSave=node=>node?.tag==='button'&&node.children[0]==='保存'?node:node?.children?.map(findSave).find(Boolean);
    s.tips.deckEdited=false;
    const explicit=open();findSave(explicit.modal).onclick();
    assert.equal(explicit.saved(),1);assert.equal(explicit.closed(),1);assert.equal(s.tips.deckEdited,true);
    const failed=open(true);failed.close.onclick();
    assert.equal(failed.saved(),1);assert.equal(failed.closed(),0);assert.equal(failed.prompt(),null);
    findSave(failed.modal).onclick();assert.equal(failed.saved(),2);assert.equal(failed.closed(),0);
});
test('hover card is fully visible above/below the icon row, including viewport edges and short screens',()=>{
    for(const [rect,w,h]of [
        [{left:10,right:54,top:100,bottom:144},1280,720],
        [{left:1200,right:1244,top:600,bottom:644},1280,720],
        [{left:4,right:48,top:160,bottom:204},390,320],
        [{left:350,right:394,top:100,bottom:144},400,260],
    ]){
        const p=hoverPreviewPosition(rect,w,h);
        assert.ok(p.top+p.height<=rect.top-7.99||p.top>=rect.bottom+7.99);
        assert.ok(p.left>=0&&p.left+p.width<=w&&p.top>=0&&p.top+p.height<=h);
        assert.ok(Math.abs(p.width/p.height-151/230)<.0001);
    }
});
