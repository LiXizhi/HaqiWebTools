import test from 'node:test';
import assert from 'node:assert/strict';
import {partyPresentation,relayCast,partyEventDuration,partyAmounts,createJourneyPlayback,nextPartyBeat} from '../js/battle_party_presentation_core.js';
import {withBattlePointer} from '../js/battle_pointer_core.js';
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
    assert.equal(partyAmounts(a,next,false,1200).length,2);
    assert.equal(partyAmounts(a,next,false,1450).length,1);
    assert.equal(partyAmounts(a,{},false,1670).length,0);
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
    assert.deepEqual(chain.map(({partyChain,islandBeat,familiarArc,journeyStage,islandSequence,playerShot,...row})=>row),original);
    assert.ok(chain.every(e=>e.journeyStage==='crabs'&&e.islandSequence));
    assert.equal(withBattlePointer(chain).filter(e=>e.type==='movearrow').length,0);
    assert.deepEqual(rows,original);
    assert.ok(chain.every(e=>e.partyChain&&e.islandBeat));
    const ms=chain.map((e,i)=>partyEventDuration(e,i===0?2600:e.type==='cast'?900:600,
        relayCast(battle,e,{}),i===4?0:100,false,chain[i+1]));
    assert.deepEqual(ms,[510,80,45,300,240,300,45,300,80,0,80,45,210]);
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

const lateSave={zone:'fire',openingJourney:{version:1},quests:{62109:{claimed:true}}};
const lead={type:'cast',caster:'hero',target:'foe',card:'meteor',turn:3};
const follow={...lead,caster:'friend',card:'arc'};
const foeReply={...lead,caster:'foe',target:'hero',card:'ice'};
const shotTime=(row,reduced=false)=>partyEventDuration(row,2650,relayCast(team,row,{}),500,reduced);

test('An island sequence turns with the cast, preserving order, pass and the final planning pointer',()=>{
    const tag=createJourneyPlayback();
    const events=[lead,{type:'damage',caster:'hero',target:'foe',amount:10},follow,
        {type:'pass',caster:'hero'},foeReply,{type:'damage',caster:'foe',target:'hero',amount:40}];
    const original=structuredClone(events);
    const rows=tag(lateSave,1,team,events);
    assert.deepEqual(rows.map(e=>shotTime(e)),[830,45,240,65,240,45]);
    const queue=withBattlePointer(rows,'foe','hero');
    assert.deepEqual(queue.filter(e=>e.type==='cast').map(e=>e.pointerFrom),['foe','hero','hero']);
    assert.deepEqual(queue.filter(e=>e.type==='movearrow').map(e=>[e.from,e.caster]),[['friend','hero'],['foe','hero']]);
    assert.deepEqual(queue.filter(e=>e.type!=='movearrow').map(e=>e.type),events.map(e=>e.type));
    assert.deepEqual(events,original);
    assert.ok(!rows.some(e=>'pointerFrom' in e));
    const repeat=tag(lateSave,1,team,[lead,follow])[0];
    assert.equal(shotTime(repeat),370);
    assert.equal(shotTime(repeat,true),310);
    assert.equal(shotTime({...repeat,repeatTacticalCast:true}),330);
    assert.equal(partyEventDuration(repeat,190,true),190);
    assert.equal(partyEventDuration(rows[1],600,false,0),240);
});

test('Only a partner’s real finishing hit can replace the familiar player close-up',()=>{
    const tag=createJourneyPlayback();
    const hit=caster=>({type:'damage',caster,amount:100,target:'foe'});
    const finish=(...hits)=>tag(lateSave,1,{...team,finished:true},[lead,follow,...hits])[0];
    assert.equal(shotTime(finish(hit('friend'))),940);
    assert.equal(shotTime(finish(hit('hero'),hit('friend'),{...hit('hero'),amount:0})),370);
    for(const last of [hit('hero'),hit('foe'),{...hit('friend'),target:'hero'},undefined]){
        assert.equal(shotTime(finish(...(last?[last]:[]))),940);
    }
});

test('Only island support and the current Angus loan share the shorter wind-up with a teammate',()=>{
    const use=(extra,cast=lead)=>createJourneyPlayback()(lateSave,1,
        {...team,fieldCast:{key:lead.card,turn:3,mentorId:'bird'},...extra},[cast,follow])[0];
    assert.equal(shotTime(use({firebirdSupport:'bird'})),940);
    assert.equal(shotTime(use({islandScene:'puppet',angusHelpVersion:2})),940);
    assert.equal(shotTime(use({firebirdSupport:'scout'})),2650);
    for(const extra of [{wordCardId:5},{enchanted:true},{label:'reflection'},{sourceType:'reflection'}]){
        assert.equal(shotTime(use({firebirdSupport:'bird'},{...lead,...extra})),2650);
    }
    for(const [type,time] of [['tactic_shield_break',80],['tactic_counter_window',210],['heal',85]]){
        assert.equal(shotTime({...use({}),type}),time);
    }
});

test('Extra hits, co-op, story fights and challenges keep separate pointer movement',()=>{
    const verify=(battle,save=lateSave,second=follow)=>{
        const rows=createJourneyPlayback()(save,1,{...team,...battle},[lead,second]);
        assert.ok(rows.every(row=>!row.islandSequence));
        assert.equal(withBattlePointer(rows).filter(row=>row.type==='movearrow').length,2);
    };
    for(const extra of [{islandScene:'chief'},{islandScene:'shadow'},{mode:'pvp'},
        {localHumanIds:['friend']},{localHumans:{friend:{}}},{tacticsField:{id:'elite'}}])verify(extra);
    verify({},{...lateSave,coopRun:{}});
    verify({},{...lateSave,quests:{}});
    verify({},lateSave,{...lead,target:'other'});
    verify({},lateSave,{...follow,sourceType:'reflection'});
});

const stormCamp={zone:'camp',openingJourney:{version:1}};
const stormParty={...team,fieldEncounter:'storm-scout',openingCooperationVersion:1};
test('Storm scout team follow-ups overlap the pointer, keeping the opening demonstration and ordered hits',()=>{
    const tag=createJourneyPlayback();
    const hits=[lead,{type:'damage',caster:'hero',target:'foe',amount:125},follow,foeReply];
    const original=structuredClone(hits);
    const shots=tag(stormCamp,1,stormParty,hits);
    assert.deepEqual(shots.map(e=>shotTime(e)),[1380,70,400,400]);
    assert.equal(shotTime({...shots[2],repeatTacticalCast:true}),340);
    assert.equal(shotTime(tag(stormCamp,1,stormParty,[lead,follow])[0]),1520);
    const queue=withBattlePointer(shots,'foe','hero');
    assert.deepEqual(queue.map(e=>e.type),['cast','damage','cast','cast','movearrow']);
    assert.deepEqual(queue.filter(e=>e.type==='cast').map(e=>e.pointerFrom),['foe','hero','friend']);
    assert.deepEqual(hits,original);
    const lesson={...stormParty,fieldCast:{turn:lead.turn,key:lead.card}};
    const intro=tag(stormCamp,1,lesson,hits);
    assert.equal(shotTime(intro[0]),2650);
    assert.equal(partyEventDuration(intro[1],600,false,0),240);
    assert.equal(partyEventDuration(shots[0],800,false,100,true),800);
    assert.equal(tag(lateSave,1,team,[lead,follow])[0].familiarArc,false);
});
test('A scout pair needs the solo storm lesson and multiple real casters',()=>{
    const tag=createJourneyPlayback(), pair=[lead,follow];
    for(const battle of [{fieldEncounter:'life-scout'},{openingCooperationVersion:undefined},
        {localHumanIds:['hero']},{localHumans:{hero:{}}},{mode:'pvp'},{tacticsField:{}}]){
        assert.equal(tag(stormCamp,1,{...stormParty,...battle},pair),pair);
    }
    assert.equal(tag({...stormCamp,coopRun:{}},1,stormParty,pair),pair);
    for(const rows of [[lead],[lead,{...follow,sourceType:'reflection'}],[lead,{...lead,target:'other'}]]){
        assert.equal(tag(stormCamp,1,stormParty,rows),rows);
    }
    for(const extra of [{enchanted:true},{wordCardId:8},{sourceType:'reflection'},{label:'reflection'}]){
        const [special]=tag(stormCamp,1,stormParty,[{...lead,...extra},follow,foeReply]);
        assert.equal(shotTime(special),2650);
    }
});

test('Life scout chains keep the healing lesson and its green number while shortening a later party attack',()=>{
    const tag=createJourneyPlayback();
    const life={...stormParty,fieldEncounter:'life-scout'};
    const heal={...foeReply,target:'foe',card:'heal'};
    const restore={type:'heal',caster:'foe',target:'foe',amount:100};
    const rows=[lead,follow,heal,restore];
    const tagged=tag(stormCamp,1,life,rows);
    assert.deepEqual(tagged.map(e=>shotTime(e)),[1380,400,400,110]);
    assert.equal(tagged.at(-1).amount,100);
    assert.deepEqual(withBattlePointer(tagged,'foe','hero').slice(0,4).map(e=>e.type),['cast','cast','cast','heal']);
    const lesson={...life,fieldCast:{turn:lead.turn,key:lead.card}};
    assert.equal(tag(stormCamp,1,lesson,rows),rows);
    for(const first of [{target:'friend'},{wordCardId:8},{enchanted:true},{sourceType:'reflection'}]){
        const special=[{...lead,...first},follow,heal,restore];
        assert.equal(tag(stormCamp,1,life,special),special);
    }
    for(const change of [{fieldEncounter:'ice-scout'},{openingCooperationVersion:undefined},{fieldEncounter:'fire-scout'}])
        assert.equal(tag(stormCamp,1,{...life,...change},rows),rows);
});

test('a failed third cast still gets its full cue during a crab handoff without counting a pass as a cast',()=>{
    const mark=createJourneyPlayback(),save={zone:'fire',openingJourney:{version:1}};
    const b={...team,islandScene:'swarm'},miss={...foeReply,type:'fizzle'};
    const rows=[{type:'ally_join'},lead,{type:'tactic_shield_break'},follow,miss];
    const before=structuredClone(rows);
    const shots=mark(save,1,b,rows);
    assert.ok(shots.every(e=>e.journeyStage==='crabs'&&e.islandSequence&&!e.partyChain));
    assert.deepEqual(shots.map(e=>partyEventDuration(e,e.type==='fizzle'?820:2650,relayCast(team,e,{}),300,false)),[320,1320,80,300,820]);
    assert.deepEqual(withBattlePointer(shots).filter(e=>e.type==='fizzle'),[shots.at(-1)]);
    assert.deepEqual(rows,before);
    for(const extra of [{type:'pass'},{label:'reflection'},{sourceType:'reflection'},{caster:'hero'},{caster:null}]){
        assert.equal(mark(save,1,b,[lead,follow,{...miss,...extra}])[0],lead);
    }
    assert.equal(mark(save,1,{...team,islandScene:'shell'},rows)[1],lead);
});

test('a multi-actor beat keeps frame overshoot bounded and leaves an isolated cast alone',()=>{
    const beat={islandSequence:true};
    assert.equal(nextPartyBeat(beat,20,267,240,1),260);
    assert.equal(nextPartyBeat(beat,20,145,240,2),140);
    assert.equal(nextPartyBeat(beat,20,49,0,1),20);
    assert.equal(nextPartyBeat(beat,20,2300,240,1),2268);
    assert.equal(nextPartyBeat({},20,267,240,1),267);
});

test('a lone final crab hit keeps the player camera and the KO, never speeds a retreat or a loan',()=>{
    const save={zone:'fire',openingJourney:{version:1}};
    const battle={...team,islandScene:'claw',finished:true,winner:'near'};
    const hit={type:'damage',amount:120,caster:'hero',target:'foe'};
    const render=(extra={},rows=[lead,hit])=>createJourneyPlayback()(save,1,{...battle,...extra},rows);
    const [cast,impact]=render();
    assert.equal(shotTime(cast),1080);
    assert.equal(!!cast.islandSequence,false);
    assert.equal(partyEventDuration(impact,700,false,0),240);
    assert.equal(shotTime(render({winner:'far'})[0]),2650);
    assert.equal(shotTime(render({},[lead,{...hit,amount:0}])[0]),2650);
    assert.equal(shotTime(render({fieldCast:{key:lead.card,turn:3}})[0]),2650);
});

test('shell follow-up keeps the impact, even if only the player and pet act after a late join',()=>{
    const save={zone:'fire',openingJourney:{version:1}};
    const b={...team,islandScene:'shell',finished:true,winner:'near'};
    const final={...lead,turn:2},damage={type:'damage',target:'foe',caster:'hero',amount:130};
    const rows=[{type:'ally_join'},final,damage,{...follow,turn:2},{...damage,caster:'friend',amount:52}];
    const mark=(battle,events)=>createJourneyPlayback()(save,1,battle,events);
    const original=structuredClone(rows);
    const shots=mark(b,rows);
    assert.deepEqual(shots.map(e=>shotTime(e)),[190,1200,45,300,45]);
    assert.equal(partyEventDuration(shots.at(-1),400,false,0),240);
    assert.equal(partyEventDuration(shots[1],440,false,0,true),440);
    assert.deepEqual(withBattlePointer(shots).filter(e=>e.type!=='movearrow').map(e=>e.type),rows.map(e=>e.type));
    assert.equal(shotTime(mark(b,[final,damage])[0]),1080);
    assert.equal(shotTime(mark(b,rows.slice(1))[0]),1200);
    for(const change of [{turn:1},{enchanted:true},{wordCardId:'word'},{label:'reflection'},{target:'friend'}]){
        const cast={...final,...change};
        assert.equal(mark(b,[cast,damage,follow])[0],cast);
    }
    for(const change of [{finished:false},{winner:'far'},{islandScene:'chase'},{localHumanIds:['hero']},
        {fieldCast:{key:final.card,turn:2}}])assert.equal(mark({...b,...change},rows)[1],final);
    assert.equal(mark(b,[final,{...damage,amount:0}])[0],final);
    assert.deepEqual(rows,original);
});
