import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {BATTLE_CHAT,chatSupportPick,chatSupportPreview} from '../js/battle_chat_core.js';
import {createPveBattle,playPveRound} from '../js/combat_pve_core.js';
import {loadLocaleFiles,textFor} from '../js/locale.js';
import {createBattleChat} from '../js/views/adventure/view_battle_chat.js';
const read=path=>JSON.parse(fs.readFileSync(new URL(path,import.meta.url)));
const dataset={...read('../data/adventure/combat.json'),cards:read('../data/kids/cards.json')};
const chapter=read('../data/adventure/chapter.json');
const heal='Life_SingleHeal_ForLife_Level2',shield='Life_Absorb_Level3';
function setup(){
    const spec=id=>({id,school:'life',level:50,maxHp:10000,deckCapacity:40,deckEachCapacity:6,deck:[{key:heal,count:2},{key:shield,count:2}]});
    const hero={...spec('hero'),slot:0},ally={...spec('ally'),slot:1};
    const a=createPveBattle({dataset,player:hero,party:[hero,ally],monsters:[structuredClone(chapter.monsters['water-bubble'])],seed:39,firstSide:'near'});
    for(const u of a.sides.near){u.maxHp=10000;u.hp=5000;u.pips={normal:7,power:0};}
    return a;
}
test('requests choose legal healing or protection; emotes do not affect strategy',()=>{
    const a=setup(),ally=a.sides.near[1];
    assert.equal(chatSupportPick(a,ally,'heal').key,heal);
    assert.equal(chatSupportPick(a,ally,'help').targetId,'hero');
    assert.equal(chatSupportPick(a,ally,'charge').key,shield);
    assert.equal(chatSupportPick(a,ally,'smile'),null);
    assert.equal(chatSupportPick(a,a.sides.near[0],'heal'),null);
    assert.equal(chatSupportPick(a,a.sides.far[0],'heal'),null);
    a.sides.near[0].hp=10000;assert.equal(chatSupportPick(a,ally,'heal'),null);
    a.sides.near[0].hp=0;assert.equal(chatSupportPick(a,ally,'help'),null);
});
test('requests cannot manufacture mana, cards, or bypass cooldowns',()=>{
    const a=setup(),ally=a.sides.near[1];
    ally.pips={normal:0,power:0};assert.equal(chatSupportPick(a,ally,'heal'),null);
    ally.pips.normal=7;ally.cooldowns[a.resolved.cards[heal].spellName]=2;
    assert.equal(chatSupportPick(a,ally,'heal'),null);
    ally.deckMap.fill(2);assert.equal(chatSupportPick(a,ally,'charge'),null);
});

test('request preview uses the real hand without changing the battle, and excludes unavailable companions',()=>{
    const a=setup(),ally=a.sides.near[1],before=JSON.stringify(a);
    const preview=chatSupportPreview(a,'heal');
    assert.deepEqual(preview,{reason:'ready',responses:[{unitId:ally.id,...chatSupportPick(a,ally,'heal')}]});
    assert.equal(JSON.stringify(a),before);
    ally.pips.normal=0;assert.equal(chatSupportPreview(a,'heal').reason,'unavailable');
    ally.pips.normal=7;ally.stunned=true;assert.equal(chatSupportPreview(a,'heal').reason,'disabled');
    ally.stunned=false;ally.freezeRounds=1;assert.equal(chatSupportPreview(a,'heal').responses.length,0);
    ally.freezeRounds=0;a.sides.near[0].hp=10000;assert.equal(chatSupportPreview(a,'heal').reason,'healthy');
    assert.equal(chatSupportPick(a,ally,'heal'),null);
    ally.pips.normal=0;assert.equal(chatSupportPreview(a,'heal').reason,'unavailable');
    ally.pips.normal=7;ally.cooldowns[a.resolved.cards[heal].spellName]=2;
    assert.equal(chatSupportPreview(a,'heal').reason,'unavailable');
    ally.hp=0;assert.equal(chatSupportPreview(a,'heal').reason,'alone');
});

test('selected request survives a view redraw, can be cancelled, and a rejected request does not change selection',()=>{
    const el=(tag,className,...children)=>({tag,className,children,attributes:{},append(...items){this.children.push(...items);},setAttribute(k,v){this.attributes[k]=v;},focus(){}});
    const button=(label,onclick,className)=>({...el('button',className,label),onclick});
    const sent=[],options={el,button,battle:setup(),cards:{[heal]:{name:'静水灵体'}},compact:true,onSend:id=>{sent.push(id);return id!=='attack';}};
    const panel=createBattleChat({...options,requestId:'heal'}),[trigger,menu]=panel.children;
    const commands=menu.children.filter(node=>node.tag==='button');
    assert.equal(trigger.children[1].textContent,'给我加血');
    assert.equal(commands[0].attributes['aria-pressed'],'true');
    assert.ok(commands[0].children.some(node=>node?.className==='battle-chat-availability'));
    assert.match(commands[0].children.find(node=>node?.className==='battle-chat-availability').children[0],/静水灵体/);
    commands[3].onclick();assert.equal(trigger.children[1].textContent,'给我加血');
    const cancel=commands.at(-1);assert.equal(cancel.hidden,false);cancel.onclick();
    assert.equal(trigger.children[1].textContent,'伙伴配合');assert.equal(cancel.hidden,true);
    assert.equal(commands[0].attributes['aria-pressed'],'false');
    assert.deepEqual(sent,['attack',null]);
    const redraw=createBattleChat({...options,requestId:'charge'});
    assert.equal(redraw.children[0].children[1].textContent,'我在憋大招');
});
test('companion response is recorded and replays deterministically',()=>{
    const a=setup(),b=setup();
    playPveRound(a,{pass:true,aiVersion:1,chatRequest:'heal'});
    assert.equal(a.lastDecision.aiPicks.ally.key,heal);
    assert.equal(a.lastDecision.chatRequest,'heal');
    assert.ok(a.events.some(e=>e.type==='heal'&&e.target==='hero'));
    b.replaying=true;playPveRound(b,a.lastDecision);
    assert.deepEqual(a.events,b.events);
    assert.deepEqual(a.sides.near.map(u=>u.hp),b.sides.near.map(u=>u.hp));
    assert.throws(()=>playPveRound(setup(),{pass:true,aiVersion:1,chatRequest:'invented'}),/对白/);
});
test('charging prefers a matching damage blade and never puts an enemy trap on the hero',()=>{
    const a=setup(),ally=a.sides.near[1],hero=a.sides.near[0];
    hero.school='fire';
    ally.deckSeq=['Fire_FireDamageTrap','Fire_FireDamageBlade'];ally.deckMap=[1,1];
    assert.equal(chatSupportPick(a,ally,'help'),null);
    assert.equal(chatSupportPick(a,ally,'charge').key,'Fire_FireDamageBlade');
    hero.charms.push(11);assert.equal(chatSupportPick(a,ally,'charge'),null);
    hero.charms=[];hero.school='ice';assert.equal(chatSupportPick(a,ally,'charge'),null);
});

test('attack request follows the player target with a legal affordable card and replays',()=>{
    const a=setup(),b=setup(),key='Life_SingleAttack_Level0_45';
    for(const battle of [a,b]){
        const ally=battle.sides.near[1];ally.deckSeq=[key];ally.deckMap=[1];
    }
    const target=a.sides.far[0],pick=chatSupportPick(a,a.sides.near[1],'attack',target.id);
    assert.equal(pick.key,key);assert.equal(pick.targetId,target.id);
    playPveRound(a,{pass:true,targetId:target.id,aiVersion:1,chatRequest:'attack'});
    assert.equal(a.lastDecision.aiPicks.ally.targetId,target.id);
    b.replaying=true;playPveRound(b,a.lastDecision);assert.deepEqual(a.events,b.events);
    const empty=setup();assert.equal(chatSupportPick(empty,empty.sides.near[1],'attack'),null);
});

test('early partner menu shows only tactical requests',()=>{
    const el=(tag,className,...children)=>({tag,className,children,append(...items){this.children.push(...items);},setAttribute(){},focus(){}});
    const button=(label,onclick,className)=>({...el('button',className,label),onclick});
    const panel=createBattleChat({el,button,compact:true,onSend(){}});
    assert.equal(panel.children[0].children.length,2);
    assert.equal(panel.children[1].children.filter(node=>node.tag==='button'&&!node.hidden).length,4);
});
test('quick chat closes after sending and Escape returns focus to its trigger',()=>{
    const el=(tag,className,...children)=>({tag,className,children,append(...items){this.children.push(...items);},setAttribute(){},focus(){this.focused=true;}});
    const button=(label,onclick,className)=>({...el('button',className,label),onclick});
    const sent=[],panel=createBattleChat({el,button,onSend:id=>sent.push(id)}),[trigger,menu]=panel.children;
    assert.equal(trigger.children.length,1);
    assert.equal(trigger.children[0].className,'battle-chat-icon');
    assert.match(trigger.children[0].innerHTML,/<svg/);
    panel.open=true;menu.children.find(node=>node.tag==='button').onclick();
    assert.deepEqual(sent,['heal']);assert.equal(panel.open,false);assert.equal(trigger.focused,true);
    panel.open=true;panel.onkeydown({key:'Escape',stopPropagation(){},preventDefault(){}});assert.equal(panel.open,false);
    const disabled=createBattleChat({el,button,onSend(){},disabled:true});
    assert.ok(disabled.children[1].children.filter(node=>node.tag==='button').every(node=>node.disabled));
});
test('all quick phrases have translations for every supported second language',async()=>{
    for(const locale of ['en','ja','ko']){
        await loadLocaleFiles([locale],path=>Promise.resolve(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8')));
        for(const row of BATTLE_CHAT)assert.notEqual(textFor(row.text,locale),row.text,`${locale}: ${row.text}`);
    }
});

test('training menu merges identical reactions, keeps shields and never advertises a missing attack',()=>{
    const el=(tag,className,...children)=>({tag,className,children,attributes:{},append(...items){this.children.push(...items);},setAttribute(k,v){this.attributes[k]=v;},focus(){}});
    const button=(label,onclick,className)=>({...el('button',className,label),onclick});
    const battle=setup();battle.monsterTemplates[0].openingTrainingVersion=5;
    const show=()=>createBattleChat({el,button,battle,compact:true,onSend:()=>true}).children[1].children.filter(node=>node.tag==='button');
    const normal=show();
    assert.deepEqual(normal.map(row=>row.children[0]),['给我加血','我在憋大招','一起进攻吧','取消本回合指令']);
    assert.equal(normal[2].disabled,true);
    battle.sides.near[0].hp=battle.sides.near[0].maxHp;
    const healthy=show();
    assert.deepEqual(healthy.map(row=>row.children[0]),['给我加血','救我','一起进攻吧','取消本回合指令']);
    assert.ok(!healthy[0].disabled);
});
