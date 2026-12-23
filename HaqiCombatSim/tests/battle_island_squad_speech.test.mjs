import test from 'node:test';
import fs from 'node:fs';
import {createPveBattle} from '../js/combat_pve_core.js';
import {pickOpenRingAllyAction} from '../js/open_ring_ai_core.js';
import assert from 'node:assert/strict';
import {islandTurnSpeech,islandImpactSpeech,orderSpeech,islandSquad} from '../js/island_squad_speech_core.js';
import {compactReplyRect} from '../js/battle_viewport_core.js';
import {createOpenRingController} from '../js/adventure/open_ring_controller.js';

function scene(){
    const unit=(id,name)=>({id,name,hp:100,maxHp:100});
    const hero=unit('hero','小火苗'),pet=unit('pet','咕噜噜'),ally={...unit('ai','青芽'),arenaProfile:{},school:'life'};
    const near=[hero,pet,ally],far=[unit('boss','首领'),unit('left','小火蟹'),unit('right','小火蟹')];
    const b={turn:1,openWorldRing:{encounterId:'island:fire:arena:16'},islandScene:'swarm',
        sides:{near,far},unitsById:Object.fromEntries([...near,...far].map(u=>[u.id,u]))};
    return {b,hero,ally};
}

test('Turn advice follows the visible mark and current attack, never a queued attack or a solo target question',()=>{
    const {b,ally,hero}=scene(),ask=()=>islandTurnSpeech(b,ally,'en');
    assert.match(ask().text,/crabs/);
    b.turn=2;
    const attack={turn:2,kind:'attack',scope:'single',targetId:hero.id,caster:'boss'};
    b.tacticalEncounter={intents:[],queued:[attack]};
    assert.equal(ask(),null);
    b.tacticalEncounter.intents.push(attack);
    assert.match(ask().text,/after you/);
    b.islandScene='shadow';
    b.phoenixMark={turn:2,targetId:'pet'};
    assert.match(ask().hint,/咕噜噜/);
    b.phoenixMark.targetId=ally.id;
    assert.match(ask().text,/at me/);
    b.turn++;
    assert.equal(ask(),null);
    b.phoenixGuard={turn:2,targetId:'pet'};
    assert.match(ask().text,/Blocked/);
    assert.ok(islandSquad(b));
    assert.ok(!islandSquad({...b,localHumanIds:['hero']}));
    assert.ok(!islandSquad({...b,openWorldRing:{encounterId:'ice-scout'}}));
});

test('Use the actual result and shown HP. No false shield for a trap, empty heal or premature last crab',()=>{
    const {b,ally}=scene();
    const hp={left:0,right:40,boss:24,hero:70};
    const say=e=>islandImpactSpeech(b,e,hp,ally,'en');
    b.sides.far.forEach(u=>u.hp=0);
    assert.equal(say({type:'cast',caster:ally.id,target:'boss',card:'Fire_FireDamageTrap'}),null);
    const hit={type:'damage',caster:'pet',target:'right',amount:51};
    assert.equal(say(hit),null);
    hp.right=0;
    assert.match(say(hit).text,/boss/);
    hp.boss=0;
    assert.equal(say(hit),null);
    const heal={type:'heal',caster:'ai',target:'hero',amount:0};
    assert.equal(say(heal),null);
    assert.equal(say({...heal,caster:'pet',amount:9}),null);
    assert.match(say({...heal,amount:9}).text,/9 HP/);
    hp.hero=100;
    const credit=say({...heal,caster:'pet',amount:73});
    assert.match(credit.text,/Full health! \+73 HP/);
    assert.doesNotMatch(credit.hint,/给你回/);
    assert.match(say({type:'fizzle',caster:'hero'}).hint,/没打中/);
    assert.equal(say({type:'fizzle',caster:'boss'}),null);
    for(const lang of ['zh','en','ko','ja']){
        const reply=orderSpeech('heal','focus',lang);
        assert.ok(reply.text&&reply.hint);
        assert.notEqual(reply.text,orderSpeech('focus',null,lang).text);
        assert.equal(orderSpeech(null,'heal',lang),null);
    }
});

test('Only one AI reaction in a round even if the simulation has resolved a later knockout',()=>{
    const {b,ally}=scene();
    const ctx={stage:'battle',save:{},battle:b,animation:{turn:1,hp:{ai:80,hero:60}}};
    const ctrl=createOpenRingController({getContext:()=>ctx,localPlay:()=>({active:false})});
    const act=(type)=>ctrl.onBattleAnimationEvent(b,{type,caster:'hero',targetId:'hero'},performance.now());
    ally.hp=0;
    act('fizzle');
    const first=ctrl.battleCanvasOverlay().squadLine;
    assert.match(first.hint,/没打中/);
    act('tactic_block');
    assert.equal(ctrl.battleCanvasOverlay().squadLine,first);
    ctrl.decorateRoundDecision(b,{pass:true});
    ctx.animation.turn++;
    ctx.animation.hp.ai=0;
    act('fizzle');
    assert.equal(ctrl.battleCanvasOverlay().squadLine,undefined);
});

test('Narrow layouts can fit the reply between the header and the cards, or stay silent if completely covered',()=>{
    const blocked=[{x:0,y:0,width:160,height:155},{x:160,y:0,width:160,height:92},{x:0,y:160,width:320,height:200}];
    const box={width:320,height:360},size={width:128,height:38},anchor={x:90,y:96};
    const r=compactReplyRect(anchor,size,box,blocked);
    assert.ok(r.x>=164&&r.y>=96&&r.y+r.height<=156&&r.x+r.width<320);
    assert.equal(compactReplyRect(anchor,size,box,[{x:0,y:0,...box}]),null);
});

test('Changing from focus to healing retracts the first reply and submits a single legal order',()=>{
    const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file+'.json',import.meta.url)));
    const dataset={...read('adventure/combat'),cards:read('kids/cards')};
    const attack='Life_SingleAttack_Level0_45',heal='Life_SingleHeal_Level0';
    const hero={id:'hero',name:'小火苗',school:'fire',slot:0,level:5,deck:[{key:attack,count:3}],stats:{}};
    const ally={...hero,id:'partner',name:'莉莉',school:'life',slot:1,deck:[{key:attack,count:2},{key:heal,count:2}]};
    const b=createPveBattle({dataset,player:hero,party:[hero,ally],seed:99,monsters:[read('adventure/chapter').monsters['fire-scout']]});
    const [me,friend]=b.sides.near;
    b.openWorldRing={encounterId:'island:fire:arena:16'};
    b.turn=2;
    me.hp=Math.floor(me.maxHp*.5);
    friend.arenaProfile={id:'ai'};
    const ctx={stage:'battle',battle:b,animation:{turn:1},save:{}};
    const ctrl=createOpenRingController({getContext:()=>ctx,localPlay:()=>({active:false})});
    const say=()=>ctrl.battleCanvasOverlay().squadLine?.hint;
    const order=id=>ctrl.planOpeningRound(b,1,id);
    const seed=b.rng.state();
    assert.ok(order('focus'));
    assert.match(say(),/一起打/);
    ctx.animation=null;
    assert.ok(order('heal'));
    assert.match(say(),/改成先回血/);
    assert.equal(order('missing'),false);
    assert.match(say(),/改成先回血/);
    assert.ok(order(null));
    assert.equal(say(),undefined);
    assert.ok(order('heal'));
    const decision={targetId:'mob0'};
    const cmd=ctrl.decorateRoundDecision(b,decision).squadIntent;
    assert.equal(say(),undefined);
    assert.equal(ctrl.decorateRoundDecision(b,decision).squadIntent,undefined);
    assert.equal(b.rng.state(),seed);
    assert.equal(cmd.intent,'heal');
    const choice=pickOpenRingAllyAction(b,friend,cmd);
    assert.equal(choice.key,heal);
    assert.equal(choice.targetId,me.id);
});

test('An arrival never asks twice, and focus only names the boss once both helpers visibly fall',()=>{
    const {b,ally}=scene();
    const arrival={type:'ally_join',unit:ally.id};
    const ctx={stage:'battle',battle:b,save:{},animation:{hp:{ai:100},events:[{},arrival],turn:1,index:0}};
    const ctrl=createOpenRingController({getContext:()=>ctx,localPlay:()=>({active:false})});
    ctrl.onBattleAnimationEvent(b,{type:'fizzle',caster:'hero'},100);
    assert.equal(ctrl.battleCanvasOverlay().squadLine,undefined);
    ctx.animation.index=1;
    ctrl.onBattleAnimationEvent(b,arrival,300);
    assert.deepEqual(ctrl.battleCanvasOverlay().bubbles,[]);
    assert.equal(ctrl.battleCanvasOverlay().squadLine,undefined);
    b.sides.far[1].hp=b.sides.far[2].hp=0;
    const reply=hp=>orderSpeech('focus',null,'en',b,hp).hint;
    assert.doesNotMatch(reply({boss:34,left:0,right:40}),/首领/);
    assert.doesNotMatch(reply({boss:34}),/首领/);
    assert.match(reply({boss:34,left:0,right:0}),/首领/);
    assert.match(reply(),/首领/);
    b.lastDecision={squadIntent:{intent:'focus'}};
    assert.match(reply({boss:34,left:0,right:40}),/接着/);
    assert.match(orderSpeech('heal','focus','en',b).hint,/改成先回血/);
});

test('Camp exam announces a seated ally once even with the room request dialogue loaded',async t=>{
    const {b,ally}=scene();
    b.openWorldRing.encounterId='camp_exam';
    delete b.islandScene;
    const ctx={stage:'battle',battle:b,world:{zone:'camp',encounters:[]},save:{seed:42}};
    const bank=JSON.parse(fs.readFileSync(new URL('../data/adventure/open-ring-dialogue.json',import.meta.url),'utf8'));
    const load=t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>bank}));
    const ctrl=createOpenRingController({getContext:()=>ctx,localPlay:()=>({active:false}),islandSocial:()=>({actors:[],team:[]})});
    ctrl.tick(1000,.01,{deferWalkIn:true});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(load.mock.callCount(),1);
    ctrl.onBattleAnimationEvent(b,{type:'ally_join',unit:ally.id},1100);
    assert.deepEqual(ctrl.battleCanvasOverlay().bubbles,[]);
});

test('The counterattack comes after a real guard, in both languages of the player',()=>{
    const {b,ally}=scene();
    b.islandScene='nest';
    b.islandGuardVersion=1;
    b.turn=2;
    const languages={lang:'en',native:'ja'};
    assert.equal(islandTurnSpeech(b,ally,languages),null);
    b.islandResult='伙伴举盾护巢，食蚁兽撞晕了！';
    assert.deepEqual(islandTurnSpeech(b,ally,languages),{text:"Let's hit back!",hint:'一緒に反撃しよう！'});
    assert.deepEqual(orderSpeech('shield',null,{lang:'ja',native:'ko'}),{text:'まずは守ろう！',hint:'일단 방어부터!'});
    b.turn++;
    assert.equal(islandTurnSpeech(b,ally,languages),null);
    const hit={type:'heal',amount:35,caster:ally.id,target:'hero'};
    assert.deepEqual(islandImpactSpeech(b,hit,{hero:90},ally,languages),{text:'You got 35 HP back!',hint:'HPを35回復したよ！'});
});

test('a tide ally calls for the bird before the wave and thanks the player only after escape',()=>{
    const {b,ally}=scene();
    b.islandScene='tide';
    const ask=()=>islandTurnSpeech(b,ally,{lang:'en',native:'ja'});
    assert.equal(ask(),null);
    b.firebirdSupport='tracks:rope';
    assert.deepEqual(ask(),{text:'Follow the bird!',hint:'小鳥についていこう！'});
    b.turn=2;
    assert.equal(ask(),null);
    b.tideEscaped=true;
    assert.deepEqual(ask(),{text:'Thanks! We made it!',hint:'ありがとう！助かったよ！'});
    b.turn=3;
    assert.equal(ask(),null);
});
