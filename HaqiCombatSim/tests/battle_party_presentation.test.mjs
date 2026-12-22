import test from 'node:test';
import assert from 'node:assert/strict';
import {partyPresentation,relayCast,partyEventDuration,partyAmounts,createJourneyPlayback} from '../js/battle_party_presentation_core.js';
import {cinematicCast} from '../js/battle_camera_core.js';
const hero={id:'hero'},friend={id:'friend'},foe={id:'foe'};
const team={mode:'pve',sides:{near:[hero,friend],far:[foe]}};
test('Team beats cover the player ring and two players in one PvE party, not duels or challenge modes',()=>{
    assert.ok(partyPresentation({...team,openWorldRing:true}));
    assert.ok(partyPresentation({...team,localHumans:{hero:{},friend:{}}}));
    assert.equal(partyPresentation({...team,sides:{near:[hero],far:[foe]}}),false);
    for(const field of ['redMushroom','tacticalEncounter','tacticsField'])assert.equal(partyPresentation({...team,[field]:true}),false);
    assert.equal(partyPresentation({...team,mode:'pvp'}),false);
    const elite={...team,tacticalEncounter:{id:'elite'}};
    assert.equal(partyPresentation(elite),true);
    assert.equal(partyPresentation({...elite,tacticsField:{id:'elite',challenge:true}}),false);
    assert.equal(partyPresentation({...team,tacticalEncounter:{id:'hunt'}}),false);
});
test('A supporting cast uses a single camera while authored player casts and reflections are retained',()=>{
    const cast={type:'cast',caster:'friend',card:'ice'},card={pipcost:3};
    assert.equal(relayCast(team,cast,{}),true);
    assert.equal(relayCast(team,{...cast,caster:'hero'},{}),false);
    assert.equal(relayCast({...team,localHumans:{friend:{}}},cast,{}),false);
    for(const extra of [{sourceType:'reflection'},{label:'reflection'},{wordCardId:1},{enchanted:true}])assert.equal(relayCast(team,{...cast,...extra},{}),false);
    assert.equal(relayCast(team,cast,{choreography:{placement:'field'}}),false);
    assert.ok(cinematicCast(cast,card));
    assert.equal(cinematicCast({...cast,relay:true},card),false);
    assert.equal(partyEventDuration(cast,2000,false),2000);
    assert.equal(partyEventDuration(cast,2000,true),580);
    assert.equal(partyEventDuration({...cast,repeatTacticalCast:true},2000,true),460);
    assert.equal(partyEventDuration(cast,500,true,0,true),440);
    assert.equal(partyEventDuration(cast,550,true),550);
    assert.equal(partyEventDuration({type:'ally_join'},1050,false),1050);
    assert.equal(partyEventDuration({type:'movearrow'},0,false),0);
});
test('Firebird playback recognises a familiar spell across encounters, keeps firsts, finishers, loans and human turns intact',()=>{
    const mark=createJourneyPlayback(),save={zone:'fire',openingJourney:{version:1},quests:{62109:{claimed:true}}};
    const source=Object.freeze({type:'cast',target:'foe',card:'meteor',caster:'hero',turn:1});
    const cast=(b=team,epoch=1,e=source)=>mark(save,epoch,b,[e])[0];
    assert.equal(relayCast(team,cast(),{}),false);
    const familiar=cast({...team});
    assert.equal(relayCast(team,familiar,{}),true);
    assert.equal(partyEventDuration(familiar,2600,true),680);
    assert.equal(partyEventDuration(cast(team,1,{type:'ally_join'}),1050,false),280);
    assert.equal(partyEventDuration(cast(team,1,{type:'tactic_charge'}),600,false),120);
    for(const extra of [{finished:true},{localHumans:{hero:{}}},{tacticsField:{}},{fieldCast:{key:source.card,turn:1}}])
        assert.equal(relayCast(team,cast({...team,...extra}),{}),false);
    assert.equal(relayCast(team,cast(team,2),{}),false);
    assert.equal(mark({...save,zone:'camp'},2,team,[source])[0],source);
    assert.equal(relayCast(team,cast(team,2),{}),false);
    assert.equal(source.islandBeat,undefined);
});
test('Floating numbers overlap following spells exactly once and KOs keep a longer reaction',()=>{
    const a={},hit=Object.freeze({type:'damage',target:'mob0',amount:56,mark:'c'});
    const next={type:'heal',target:'hero',amount:32};
    assert.equal(partyAmounts(a,hit,true,100).length,1);
    assert.equal(partyAmounts(a,hit,false,200).length,1);
    const rows=partyAmounts(a,next,true,320);
    assert.deepEqual(rows.map(r=>[r.target,r.amount,r.critical,r.heal]),[['mob0',56,true,false],['hero',32,false,true]]);
    assert.equal(partyAmounts(a,next,false,960).length,1);
    assert.equal(partyAmounts(a,{},false,1300).length,0);
    assert.ok(partyEventDuration(hit,720,false,0)>partyEventDuration(hit,480,false,1));
});

test('The early crab round recognises four casters, including a shield break and a counter, before quest 62109',()=>{
    const save={zone:'fire',openingJourney:{version:1},quests:{62107:{accepted:true}}};
    const battle={...team,tacticalEncounter:{id:'elite'},islandScene:'swarm'};
    const spell=Object.freeze({type:'cast',caster:'hero',card:'stone',target:'foe',turn:2});
    const rows=[spell,{type:'tactic_shield_break'},{type:'damage',amount:64},
        {...spell,caster:'pet',card:'bolt'},{type:'damage',amount:48},
        {...spell,caster:'friend',card:'flower'},{type:'damage',amount:109},
        {...spell,caster:'foe',card:'fire',target:'hero'},{type:'tactic_charge'},
        {type:'status'},{type:'tactic_block'},{type:'damage',amount:313},{type:'tactic_counter_window'}];
    const original=structuredClone(rows);
    const mark=createJourneyPlayback();
    // A repeated hit, a second spell by the same actor and a reflection are not three actors.
    const alone=mark(save,1,battle,[spell,spell,rows[3],{...rows[7],label:'reflection'}]);
    assert.equal(alone[0],spell);
    const chain=mark(save,1,battle,rows);
    assert.deepEqual(chain.map(({partyChain,islandBeat,familiarArc,...row})=>row),original);
    assert.deepEqual(rows,original);
    assert.ok(chain.every(e=>e.partyChain&&e.islandBeat));
    const ms=chain.map((e,i)=>partyEventDuration(e,i===0?2600:e.type==='cast'?900:600,
        relayCast(battle,e,{}),i===4?0:100,false,chain[i+1]));
    assert.deepEqual(ms,[840,160,85,400,240,400,85,400,160,0,160,85,260]);
    assert.equal(relayCast(battle,mark(save,2,battle,rows)[0],{}),false);
    for(const extra of [{finished:true},{fieldCast:{key:'stone',turn:2}}])
        assert.equal(relayCast(battle,mark(save,2,{...battle,...extra},rows)[0],{}),false);
    for(const extra of [{localHumanIds:['hero']},{localHumans:{hero:{}}},{tacticsField:{}},{redMushroom:true}])
        assert.equal(mark(save,2,{...battle,...extra},rows),rows);
    assert.equal(mark({...save,coopRun:{}},2,battle,rows),rows);
});

test('The camp life tap keeps its camera, then both amounts overlap the party follow-ups',()=>{
 const tag=createJourneyPlayback(), save={zone:'camp',openingJourney:{version:1}};
 const battle={...team,fieldEncounter:'death-scout',examOpening:true,fieldCast:{turn:2,key:'tap'}};
 const spell={type:'cast',turn:2,caster:'hero',target:'foe',card:'tap'};
 const rows=[{type:'ally_join'},spell,{type:'damage',target:'foe',amount:219},{type:'heal',target:'hero',amount:88},
  ...['pet','helper','ally','foe'].map(caster=>({...spell,caster,card:'follow'}))];
 const view=tag(save,1,battle,rows);
 const times=view.map(e=>partyEventDuration(e,e.type==='cast'?2600:1050,relayCast(battle,e,{}),200,false));
 assert.deepEqual(times,[280,1650,70,110,340,340,340,340]);
 assert.equal(relayCast(battle,view[1],{}),false);
 assert.ok(cinematicCast(view[1],{pipcost:2}));
 const transient={};
 partyAmounts(transient,view[2],true,2000);
 partyAmounts(transient,view[3],true,2070);
 assert.deepEqual(partyAmounts(transient,view[4],true,2240).map(r=>r.amount),[219,88]);
 assert.equal(partyEventDuration(view[1],500,false,0,true),500);
 for(const extra of [{examOpening:false},{fieldEncounter:'storm-scout'},{localHumanIds:['hero']},{localHumans:{}},{tacticsField:{}}])
   assert.equal(tag(save,1,{...battle,...extra},rows),rows);
 assert.equal(tag({...save,coopRun:{}},1,battle,rows),rows);
 assert.equal(spell.playerShot,undefined);
});

test('A late boss finisher keeps its own shot, the original loan, reflection, enchantment and word clocks survive',()=>{
 const mark=createJourneyPlayback(),save={zone:'fire',openingJourney:{version:1},quests:{62109:{claimed:true}}};
 const spell={type:'cast',caster:'hero',target:'foe',card:'meteor',turn:3};
 const play=(extra={},e=spell)=>mark(save,1,{...team,...extra},[e])[0];
 assert.equal(partyEventDuration(play(),2600,false),1500);
 assert.equal(partyEventDuration(play({finished:true}),2600,false),1500);
 assert.equal(partyEventDuration(play({fieldCast:{key:'meteor',turn:3}}),2600,false),2600);
 for(const extra of [{wordCardId:3},{enchanted:true},{sourceType:'reflection'},{label:'reflection'}]){
  const shot=play({},{...spell,...extra});
  assert.equal(partyEventDuration(shot,2600,relayCast(team,shot,{})),2600);
 }
 assert.equal(partyEventDuration(play({},{...spell,repeatTacticalCast:true}),2600,true),580);
});

test('Only the repeatable emergency loan uses a familiar shot on a subsequent use',()=>{
 const tag=createJourneyPlayback(), save={zone:'fire',openingJourney:{version:1},quests:{62109:{claimed:true}}};
 const play=(turn,extra={})=>{
    const spell={type:'cast',card:'Fire_SingleAttack_Level0_45',turn,caster:'hero',target:'foe'};
    const battle={...team,angusHelpVersion:1,islandScene:'puppet',fieldCast:{key:spell.card,turn},...extra};
    return tag(save,1,battle,[spell])[0];
 };
 assert.equal(play(2).familiarArc,false);
 assert.equal(play(3).familiarArc,true);
 assert.equal(play(4,{finished:true}).familiarArc,false);
 assert.equal(play(5,{angusHelpVersion:0}).familiarArc,false);
});
