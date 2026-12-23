import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import {companionLessonDeck} from '../js/combat_presets_core.js';
import {makeSocialSnapshot,snapshotUnit} from '../js/adventure_social_core.js';
import {installNpcCatalog} from '../js/adventure_npc_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installIslandEncounters} from '../js/adventure_island_encounters_core.js';
import {installCatalogQuests,catalogQuestReady,catalogGoalRows} from '../js/adventure_catalog_quests_core.js';
import {firebirdSupport,birdPlans,birdForQuest,validRescue} from '../js/firebird_allies_core.js';
import {firebirdLines,nextFirebirdQuest,birdCourier} from '../js/firebird_story_core.js';
import {fieldMentorOffer,fieldMentorResult,checkedFieldSpell,fieldSpellTitle} from '../js/field_mentor_core.js';
import {partyHitReport} from '../js/adventure/presenters/party_hits.js';
import {cardsInHand} from '../js/combat_unit_deck_core.js';
import {restorePveBattle,playPveRound} from '../js/combat_pve_core.js';
import {journeyHudPresentation} from '../js/first_journey_core.js';
import {createFirebirdTrail} from '../js/firebird_trail_core.js';
import {createQuestDialogueController} from '../js/adventure/quest_dialogue_controller.js';
import {persistSaveChange} from '../js/adventure_reward_persistence.js';
import {makeCloudSnapshot,parseCloudSnapshot} from '../js/adventure_cloud_core.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file+'.json',import.meta.url)));
const {content:c,dataset}=installExpansion(...['adventure/chapter','adventure/combat','adventure/pets','adventure/shop-candidates','kids/cards','kids/charms'].map(read));
installIslandEncounters(c,dataset,read('adventure/island-encounters'),read('kids/cards'));
installNpcCatalog(c,read('adventure/npc-catalog'));
installCatalogQuests(c,read('adventure/quest-runtime'));
const q=c.catalogQuests.byId;

test('generated allies cannot draw a level-35 10000 damage card at level 15, even after pet and island spells load',()=>{
    const burst='Storm_AreaAttackWithStun_Level7';
    assert.equal(dataset.cards[burst].params.damage_max,10000);
    assert.equal(c.learn.storm.find(x=>x.key===burst).level,35);
    for(const school of Object.keys(c.learn)){
        const levelByCard=new Map(c.learn[school].map(row=>[row.key,row.level]));
        for(const level of [1,3,10,14,15,16,17,20,30,34]){
            const deck=companionLessonDeck(dataset,c,school,level);
            assert.ok(deck.length && deck.length<=24);
            assert.ok(deck.every(({key})=>levelByCard.get(key)<=level && key!==burst));
            if(level===15){
                const unit={id:'companion',name:'伙伴',school,level,isBot:true,deck,stats:{}};
                const snapshot=makeSocialSnapshot(unit,dataset);
                assert.deepEqual(snapshotUnit({snapshot,name:unit.name},dataset,'ally',1).deck,deck);
            }
        }
    }
    assert.equal(dataset.cards[burst].params.damage_max,10000);
});
const arena=i=>'island:fire:arena:FlamingPhoenixIsland.Arenas_Mobs:'+i;
const progress=claimed=>({accepted:true,claimed,progress:{}});
function player(quest=62112,first='tracks',methods=['rope','guide'],seed=21){
    const save=A.createAdventure(c,{seed,school:'fire',starter:'dragon_green'});
    Object.assign(save,{zone:'fire',xp:c.progression.xpThresholds[15],graduated:true,openingJourney:{version:1,phase:'done'},
        firebirdRescue:{phase:'done',safe:2,methods,first}});
    A.syncProgression(save,c);
    for(const chapter of c.quests){
        const state=save.quests[chapter.id]=progress(true);
        for(const goal of chapter.goals||[])state.progress[goal.kind+':'+goal.id]=goal.count;
    }
    for(const id of [63014,62101,62109,62110,62111,62112,62113,62114,62115,62118,62119,62120,62121,62122]){
        if(id===quest){save.quests[id]=progress(false);break;}
        save.quests[id]=progress(true);
    }
    return save;
}
test('the rescue counts once at the gate, never towards an optional patrol or a different kill',()=>{
    const s=player(),ready=()=>catalogQuestReady(s,c,q[62112]);
    const complete=s.firebirdRescue;
    for(const r of [undefined,{phase:'skip'},{first:'call',phase:'guard',safe:0,methods:[]},
        {first:'tracks',safe:1,phase:'guard',methods:['rope']},{...complete,methods:['rope']}]){
        s.firebirdRescue=r;
        assert.equal(ready(),false);
    }
    for(const r of [{first:'call',phase:'nest',safe:0,methods:[]},
        {first:'tracks',safe:1,phase:'nest',methods:['guide']},complete]){
        s.firebirdRescue=r;
        assert.equal(ready(),true);
    }
    s.quests[61076]=progress(false);
    assert.equal(catalogGoalRows(s,c,q[61076])[0].value,0);
    assert.equal(catalogGoalRows(s,c,q[62113])[0].value,0);
    const claim=()=>A.applyAction(s,c,{type:'claim-catalog',questId:62112,npcId:30517});
    assert.equal(claim().changed,true);
    const after=s.xp;
    assert.equal(claim().changed,false);
    assert.equal(s.xp,after);
    assert.equal(ready(),false);
    assert.equal(s.encounterSerial,0);
});

test('the first bird, the chosen scout and the lookout retain their own rescue method',()=>{
    for(const first of ['tracks','call'])for(const scout of ['tracks','call']){
        const s=player(62113,first);
        s.firebirdRescue.scout=scout;
        assert.equal(birdForQuest(s,62110).route,first);
        assert.equal(birdForQuest(s,62113).route,scout);
        assert.equal(birdForQuest(s,62113).method,first===scout?'rope':'guide');
        assert.notEqual(birdForQuest(s,62115).route,scout);
        assert.ok(firebirdLines(s,q[62113],true)[0].text.includes(birdForQuest(s,62115).name));
        assert.ok(validRescue(s.firebirdRescue));
        assert.equal(validRescue({...s.firebirdRescue,phase:'home'}),false);
        assert.equal(validRescue({...s.firebirdRescue,scout:'other'}),false);
    }
});

test('four borrowed spells resolve in real island rings, cost a turn and replay from a validated save',()=>{
    const seen=new Set();
    for(const [quest,ring,first,scout,method] of [[62110,6,'tracks',null,'rope'],[62113,20,'tracks','call','guide'],
        [62115,11,'call','tracks','rope'],[62115,13,'call','call','guide']]){
        const s=player(quest,first,[method,method]);
        if(scout)s.firebirdRescue.scout=scout;
        const expected=birdForQuest(s,quest);
        const deck=structuredClone(s.deck);
        const {checkpoint:p}=A.beginEncounter(s,c,arena(ring));
        assert.equal(p.firebirdSupport,expected.id);
        const battle=restorePveBattle(dataset,c,p);
        const offer=fieldMentorOffer(battle);
        assert.equal(offer?.key,expected.key,expected.id);
        seen.add(offer.key);
        const decision={mentorId:offer.id,key:offer.key,targetId:offer.target.id,aiVersion:1};
        assert.throws(()=>checkedFieldSpell(battle,{...decision,mentorId:'other'}));
        assert.throws(()=>checkedFieldSpell(battle,{...decision,targetId:battle.sides.near[0].id}));
        assert.equal(fieldMentorOffer(restorePveBattle(dataset,c,{...p,firebirdSupport:undefined})),null);
        playPveRound(battle,decision);
        A.recordDecision(s,battle.lastDecision,battle);
        assert.ok(battle.turn>1||battle.finished);
        assert.equal(battle.fieldCast.ok,true);
        assert.ok(fieldMentorResult(battle).includes(expected.name));
        assert.equal(fieldMentorOffer(battle),null);
        assert.deepEqual(s.deck,deck);
        const saved=A.parseSave(JSON.stringify(s),c);
        const replay=restorePveBattle(dataset,c,saved.pendingEncounter);
        assert.deepEqual(replay.events,battle.events);
        assert.deepEqual(replay.fieldCast,battle.fieldCast);
        const event = replay.events.find(e=>e.type==='cast' && e.caster===battle.sides.near[0].id && e.card===offer.key);
        assert.ok(event);
        assert.equal(fieldSpellTitle(replay,event),expected.action);
        assert.equal(fieldSpellTitle(replay,{...event,turn:event.turn+1}),null);
        assert.equal(fieldSpellTitle(replay,{...event,caster:offer.target.id}),null);
        assert.equal(fieldSpellTitle(replay,{...event,label:'reflection'}),null);
        assert.equal(fieldSpellTitle(replay,{...event,wordCardText:'help'}),'help');
        saved.pendingEncounter.firebirdSupport=expected.id==='tracks:rope'?'call:rope':'tracks:rope';
        assert.throws(()=>A.parseSave(saved,c),/火鸟同行/);
    }
    assert.equal(seen.size,4);
});

test('story handoffs respect player tracking and no unrelated fight gets a bird',()=>{
    const s=player(62113);
    assert.equal(firebirdSupport(s,c,arena(21)),undefined);
    assert.equal(firebirdSupport({...s,coopRun:{}},c,arena(20)),undefined);
    assert.equal(firebirdSupport({...s,firebirdRescue:{phase:'skip'}},c,arena(20)),undefined);
    s.quests[62113].progress['kill:40026']=1;
    assert.equal(firebirdSupport(s,c,arena(20)),undefined);
    assert.equal(nextFirebirdQuest(s,c,q[62113]),q[62114]);
    s.trackedQuestIds=[61076];
    assert.equal(nextFirebirdQuest(s,c,q[62113]),null);
    assert.equal(journeyHudPresentation(s,c).departureId,undefined);
    const next=player(62118);
    assert.equal(journeyHudPresentation(next,c).departureId,62118);
    for(const id of [62106,62107,62108,62111,62112,62113,62114,62115]){
        for(const end of [true,false])assert.equal(firebirdLines(s,q[id],end).length,1);
        assert.equal(firebirdLines({...s,openingJourney:null},q[id]),q[id].startDialog);
    }
});

test('a roadside bird cue is optional, changes pace and never spends a regular trail stop',()=>{
    const t=createFirebirdTrail();
    for(const scout of birdPlans(player())){
        const leg=t.start(scout.id,{x:0,y:0},1600,200,false,scout);
        t.advance({x:100,y:0});
        assert.equal(t.pick(leg,scout.method==='rope'?'leaf':'feather'),false);
        const before=t.pace();
        assert.equal(t.pick(leg,scout.method==='rope'?'feather':'leaf'),true);
        assert.ok(t.pace()>before);
        assert.equal(t.count,0);
        t.close(true);
    }
});

test('one tracked Angus reply settles 62111, credits the earlier guard and offers a real choice',async()=>{
    const state={save:player(62111),assets:{content:c},stage:'world',
        dialog:{npcId:30517,fromQuestTracking:true},setDialogDone:fn=>{state.dialogDone=fn;}};
    let callbacks,fail=true,writes=0,offers=0,tracked;
    const controller=createQuestDialogueController({
        nodes:{overlay:{}},getContext:()=>state,model:()=>({}),renderDialogue:(root,model,dialog,cb)=>{callbacks=cb;},
        missingRewardPets:()=>[],loadPet:async()=>{},currentQuestFn:()=>null,opening:{},petScene:()=>({dialogue(){}}),safely:fn=>fn(),
        islandSocial:()=>({activity(){}}),wordLearning:{refreshWordGoals(){}},toast(){},paintHud(){},
        commitSave(change){
            const committed=persistSaveChange(state.save,{},change,next=>{
                if(fail)throw Error('disk full');
                A.parseSave(JSON.stringify(next),c);
                writes++;
            });
            state.save=committed.save;
            return committed;
        },
        close(){state.dialog=null;},persist(){},queueCloudSave(){},showRewards(){offers++;},
        rewardFeedback:{hasPendingItems:false},onTrack:id=>{tracked=id;},
    });
    controller.paintDialogue();
    callbacks.finishCatalog(q[62111]);
    const before=structuredClone(state.save);
    await assert.rejects(controller.nextDialogue(),/disk full/);
    assert.deepEqual(state.save,before);
    fail=false;
    await Promise.all([controller.nextDialogue(),controller.nextDialogue()]);
    assert.equal(tracked,62112);
    assert.equal(state.save.quests[62111].claimed,true);
    assert.equal(catalogQuestReady(state.save,c,q[62112]),true);
    assert.equal(state.save.quests[62113],undefined);
    assert.equal(state.save.firebirdRescue.scout,undefined);
    assert.equal(writes,1);
    assert.equal(offers,1);
    assert.equal(firebirdLines(state.save,q[62112],true)[0].scouts.length,2);
});

test('a selected scout survives cloud and role validation only after the gate is resolved',()=>{
    const s=player(62113,'call',['guide','rope']);
    s.firebirdRescue.scout='tracks';
    const snapshot=makeCloudSnapshot(s,c,dataset,'2026-12-21T02:00:00.000Z','1111222233334444');
    const copy=parseCloudSnapshot(JSON.stringify(snapshot),c,dataset).save;
    assert.equal(firebirdSupport(copy,c,arena(20)),'tracks:rope');
    copy.quests[62112].claimed=false;
    assert.throws(()=>A.parseSave(copy,c),/火鸟同行选择/);
});

test('Snowman has a clue instead of a second anteater only after the rescue, never for the side errand',()=>{
    const s=player(62120),rescued=s.firebirdRescue;
    s.quests[61077]=progress(false);
    assert.equal(catalogQuestReady(s,c,q[62120]),true);
    assert.equal(catalogQuestReady(s,c,q[61077]),false);
    assert.equal(firebirdLines(s,q[62120],true)[0].investigate,true);
    assert.equal(nextFirebirdQuest(s,c,q[62120]),q[62121]);
    for(const rescue of [undefined,{phase:'skip'},{...rescued,phase:'home'},
        {first:'tracks',safe:1,phase:'search',methods:['guide']}]){
        s.firebirdRescue=rescue;
        assert.equal(catalogQuestReady(s,c,q[62120]),false);
        assert.equal(firebirdLines(s,q[62120],true)[0].investigate,undefined);
    }
});

test('the other bird carries only the selected report and does not talk, claim or travel on preview',async()=>{
 for(const signal of ['tracks','call']){
  const save=player(62121);
  save.xp=c.progression.xpThresholds[18];
  A.syncProgression(save,c);
  save.firebirdRescue.signal=signal;
  const call={type:'talk',npcId:30510,courierQuest:62121};
  assert.equal(birdCourier(save,62121,30510),null);
  assert.throws(()=>A.applyAction(save,c,call),/回信/);
  save.quests[62120].progress.courier=1;
  const copy=A.parseSave(JSON.stringify(save),c);
  const mate=birdCourier(copy,62121,30510);
  assert.ok(mate&&mate.route!==signal);
  assert.equal(birdCourier(copy,62121,30513).name,mate.name);
  assert.equal(birdCourier(copy,62126,30511).name,mate.name);
  assert.equal(birdCourier(copy,62127,30513),null);
  assert.equal(birdCourier(copy,62123,30510),null);
  const before=structuredClone(copy.position);
  const ctx={save:copy,assets:{content:c},stage:'world',setDialog(d){ctx.dialog=d},setDialogDone(fn){ctx.dialogDone=fn}};
  let next,steps=0,rendered;
  const dlg=createQuestDialogueController({
   nodes:{overlay:{}},getContext:()=>ctx,model:()=>({}),renderDialogue:(root,m,dialog,callbacks)=>{rendered=dialog;},
   currentQuestFn:()=>null,missingRewardPets:()=>[],loadPet:async()=>{},opening:{},petScene:()=>({dialogue(){}}),safely:fn=>fn(),
   islandSocial:()=>({activity(){}}),wordLearning:{refreshWordGoals(){}},toast(){},paintHud(){},close(){ctx.dialog=null;},
   commitReward(action){A.applyAction(copy,c,action);steps++;},persist(){},queueCloudSave(){},rewardFeedback:{hasPendingItems:false},
   onTrack:id=>{next=id},walkTo(){throw Error('unexpected walk')},
  });
  dlg.trackCatalog(62121);
  assert.ok(rendered.courier&&rendered.locationLabel.includes(mate.name));
  assert.equal(catalogQuestReady(copy,c,q[62121]),false);
  ctx.dialog=null;
  assert.equal(steps,0);
  dlg.trackCatalog(62121);
  await Promise.all([dlg.nextDialogue(),dlg.nextDialogue()]);
  assert.equal(next,62121);
  assert.equal(steps,1);
  assert.equal(catalogQuestReady(copy,c,q[62121]),true);
  assert.equal(copy.quests[62121].claimed,false);
  dlg.trackCatalog(62121);
  assert.equal(rendered.npcId,30513);
  assert.equal(rendered.npc.trackedCatalogId,62121);
  assert.deepEqual(copy.position,before);
  assert.throws(()=>A.applyAction(copy,c,{...call,courierQuest:62123}),/回信/);
 }
});
test('at the farewell the offered challenge is optional and the player can track another activity instead',()=>{
 const save=player(62126);
 save.xp=c.progression.xpThresholds[19];
 A.syncProgression(save,c);
 for(let i=62123;i<=62127;i++)save.quests[i]=progress(true);
 assert.equal(journeyHudPresentation(save,c).departureId,62129);
 assert.equal(save.quests[62129],undefined);
 save.quests[62129]=progress(true);
 assert.equal(journeyHudPresentation(save,c).departureId,62130);
 save.trackedQuestIds=[61076];
 save.quests[61076]=progress(false);
 assert.equal(journeyHudPresentation(save,c).departureId,undefined);
});
test('the investigation appoints a new bird for the iron wings, without changing the earlier boss or its replay',()=>{
    for(const signal of ['tracks','call']){
        const s=player(62122);
        s.xp=c.progression.xpThresholds[17];
        A.syncProgression(s,c);
        s.firebirdRescue.scout='tracks';
        assert.equal(firebirdSupport(s,c,arena(7)),undefined);
        s.firebirdRescue.signal=signal;
        const before=A.parseSave(JSON.stringify(s),c);
        assert.equal(birdForQuest(before,62113).route,'tracks');
        const {checkpoint}=A.beginEncounter(s,c,arena(7));
        const battle=restorePveBattle(dataset,c,checkpoint);
        const offer=fieldMentorOffer(battle);
        assert.equal(offer?.route,signal);
        assert.equal(offer?.key,signal==='tracks'?'Fire_SingleAttackWithDOT_Level2':'Storm_SingleAttack_Level2');
        playPveRound(battle,{mentorId:offer.id,key:offer.key,targetId:offer.target.id,aiVersion:1});
        A.recordDecision(s,battle.lastDecision,battle);
        const copy=A.parseSave(JSON.stringify(s),c);
        assert.deepEqual(restorePveBattle(dataset,c,copy.pendingEncounter).events,battle.events);
        before.quests[62120].claimed=false;
        assert.throws(()=>A.parseSave(before,c),/火鸟调查选择/);
    }
});

test('overlapping Flame Rope and a paid copy keep separate tick sources in the hit list after reload',()=>{
    const s=player(62113,'call',['guide','rope'],8);
    const key='Fire_SingleAttackWithDOT_Level2';
    s.deck=[{key,count:2},{key:'Fire_SingleAttack_Level0_120_adv',count:2}];
    s.deckLayouts[0].deck=structuredClone(s.deck);
    const {checkpoint}=A.beginEncounter(s,c,arena(20));
    const b=restorePveBattle(dataset,c,checkpoint);
    const offer=fieldMentorOffer(b);
    assert.equal(offer.key,key);
    const cast=decision=>{
        playPveRound(b,{...decision,aiVersion:1});
        A.recordDecision(s,b.lastDecision,b);
    };
    cast({mentorId:offer.id,key,targetId:offer.target.id});
    const own=cardsInHand(b.sides.near[0]).find(row=>row.key===key);
    cast({seq:own.seq,key,targetId:offer.target.id});
    cast({pass:true});
    const replay=restorePveBattle(dataset,c,A.parseSave(JSON.stringify(s),c).pendingEncounter);
    assert.deepEqual(replay.events,b.events);
    const ticks=replay.events.filter(e=>e.type==='dot'&&e.card===key);
    assert.equal(ticks.length,5);
    assert.equal(ticks.filter(e=>fieldSpellTitle(replay,e)==='火绳缠身').length,3);
    assert.match(fieldMentorResult(replay),/灼烧 3 次共 132，合计 176/);
    const {rows}=partyHitReport({...replay,finished:true},dataset.cards);
    const hits=rows.filter(row=>row.card===key&&row.caster===b.sides.near[0].id);
    assert.equal(hits.filter(row=>row.source.includes('火绳缠身')).length,4);
    assert.equal(hits.filter(row=>row.source.includes(dataset.cards[key].name)).length,1);
    assert.equal(hits.filter(row=>row.periodic&&!row.source.includes('火绳缠身')).length,2);
});
