import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import * as P from '../js/combat_pve_core.js';
import {SimpleBot} from '../js/combat_policy_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {firstJourneyPresentation,openingBladeKey,journeyHudPresentation} from '../js/first_journey_core.js';
import {buildHudTrackerViewModel} from '../js/adventure/presenters/hud_view_model.js';
import {createActionRewardController} from '../js/adventure/action_reward_controller.js';
import {rewardSnapshot} from '../js/adventure_reward_feedback_core.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file,import.meta.url)));
const {content,dataset}=installExpansion(read('adventure/chapter.json'),read('adventure/combat.json'),read('adventure/pets.json'),read('adventure/shop-candidates.json'),read('kids/cards.json'),read('kids/charms.json'));
content.worldMaps={camp:read('adventure/maps/camp.json')};
function fresh(school='fire') {
    const save=A.createAdventure(content,{school,starter:'dragon_green',seed:812});
    save.openingJourney={version:1,phase:'challenge',route:'battle'};
    return save;
}
function settle(save,{win=true,id='fire-scout'}={}) {
    A.beginEncounter(save,content,id,{now:1000000});
    const battle=P.restorePveBattle(dataset,content,save.pendingEncounter),bot=new SimpleBot();
    for(let turn=0;!battle.finished&&turn<120;turn++) {
        const pick=bot.pick(battle,battle.sides.near[0]);
        P.playPveRound(battle,pick);A.recordDecision(save,pick,battle);
    }
    assert.equal(battle.finished,true);assert.equal(battle.winner,'near');
    if(!win)battle.winner='far';
    A.settleEncounter(save,content,battle,{now:1000000});
    return battle;
}

test('native schools begin with two attack types and collect a blade after winning without auto-equipping',()=>{
    for(const school of Object.keys(content.learn)) {
        const save=fresh(school),key=openingBladeKey(save,content),before=structuredClone(save.deck);
        assert.equal(save.deck.length,2);assert.equal(save.cards[key],undefined);
        assert.equal(firstJourneyPresentation(save,content).deck,false);
        settle(save);
        assert.equal(save.level,2);assert.equal(save.xp,content.progression.xpThresholds[1]);
        assert.equal(save.cards[key],1);assert.deepEqual(save.deck,before);
        assert.equal(firstJourneyPresentation(save,content).cardLesson,null);
        assert.equal(buildHudTrackerViewModel({save,assets:{content,dataset}}).mode,'opening');
        const restored=A.parseSave(save,content);
        assert.equal(restored.openingJourney.firstCardKey,key);assert.deepEqual(restored.deck,before);
        A.applyAction(restored,content,{type:'deck',deck:[...before,{key,count:1}]});
        assert.equal(firstJourneyPresentation(restored,content).cardLesson,null);
        assert.equal(buildHudTrackerViewModel({save:restored,assets:{content,dataset}}).mode,'opening');
        assert.ok(A.playerSpec(restored,content).deck.some(row=>row.key===key));
    }
});

test('the active rescue and paired challenge take precedence over the first deck hint',()=>{
    const save=fresh(),key=openingBladeKey(save,content);
    const model={save,assets:{content,dataset}};
    settle(save);
    assert.equal(buildHudTrackerViewModel(model,{cardLesson:key}).mode,'opening');
    const [x,y]=content.worldMaps.camp.npcPositions[36201];
    save.position={x,y};
    A.applyAction(save,content,{type:'opening-journey',step:'rescue',join:true});
    assert.equal(firstJourneyPresentation(save,content).cardLesson,null);
    assert.equal(buildHudTrackerViewModel(model).mode,'opening');
    settle(save,{id:'ice-scout'});
    assert.equal(firstJourneyPresentation(save,content).cardLesson,key);
    assert.equal(buildHudTrackerViewModel(model).mode,'opening-card');
    A.applyAction(save,content,{type:'opening-journey',step:'continue'});
    assert.equal(buildHudTrackerViewModel(model).mode,'quests');
});

test('fire rewards can announce the blade without requesting a deck change on the way to Moni',()=>{
    const save=fresh(),key=openingBladeKey(save,content);
    save.openingJourney={version:1,phase:'offer'};
    const before=rewardSnapshot(save);
    settle(save);
    const controller=createActionRewardController({
        getContext:()=>({save,stage:'world',assets:{content,dataset}}),
        queueCloudSave(){},rewardSoundFn:()=>null,
    });
    const events=[];
    controller.rewardFeedback.push=event=>events.push(event);
    controller.showRewards(before);
    assert.ok(events[0].xp>0);
    assert.equal(events[0].items.find(item=>item.key===key)?.bannerOnly,true);
    assert.equal(save.cards[key],1);
    const prior=rewardSnapshot(save);
    const extra=Object.keys(dataset.cards).find(card=>!save.cards[card]);
    save.cards[extra]=1;
    controller.showRewards(prior);
    assert.ok(events[1].items.some(item=>item.key===extra&&!item.bannerOnly));
});

test('loss does not grant the opening card and settlement cannot duplicate rewards',()=>{
    const loser=fresh(),key=openingBladeKey(loser,content);
    settle(loser,{win:false});
    assert.equal(loser.cards[key],undefined);assert.equal(loser.openingJourney.firstCardKey,undefined);
    const save=fresh(),battle=settle(save),cards=structuredClone(save.cards);
    assert.throws(()=>A.settleEncounter(save,content,battle),/战斗/);
    assert.deepEqual(save.cards,cards);
});

test('presentation follows real collection, partner and level milestones without changing pending battles',()=>{
    const save=fresh();save.pendingEncounter={seed:123,player:{deck:structuredClone(save.deck)}};
    const before=structuredClone(save.pendingEncounter);
    assert.deepEqual(firstJourneyPresentation(save,content),{quiet:true,deck:false,pet:false,advanced:false,cardLesson:null});
    save.cards[openingBladeKey(save,content)]=1;
    assert.equal(firstJourneyPresentation(save,content).deck,true);
    save.openingJourney.petId='actual-partner';assert.equal(firstJourneyPresentation(save,content).pet,true);
    save.level=9;assert.equal(firstJourneyPresentation(save,content).advanced,false);
    save.level=10;assert.equal(firstJourneyPresentation(save,content).advanced,true);
    assert.deepEqual(save.pendingEncounter,before);
});

test('graduation follows the captain without locking level ten features or suppressing legacy menus',()=>{
    const departure={id:63014,title:'启程火鸟岛'};
    const catalog={...content,catalogQuests:{byId:{63014:departure},quests:[departure]}};
    const save=A.createAdventure(content,{});
    Object.assign(save,{level:10,graduated:true,zone:'camp',openingJourney:{version:1,phase:'done',celebrated:true}});
    for(const quest of content.quests)save.quests[quest.id]={accepted:true,claimed:true};
    const ui=journeyHudPresentation(save,catalog);
    assert.equal(ui.departureId,63014);
    assert.equal(ui.advanced,false);
    assert.ok(ui.deck&&ui.pet);
    assert.equal(firstJourneyPresentation(save,catalog).advanced,true);
    assert.equal(journeyHudPresentation(save,catalog,true).advanced,true);
    assert.equal(journeyHudPresentation(save,content).advanced,true);
    assert.equal(journeyHudPresentation({...save,openingJourney:null},catalog).advanced,true);
    assert.equal(journeyHudPresentation({...save,zone:'fire'},catalog).advanced,true);
    assert.equal(journeyHudPresentation({...save,level:11},catalog).advanced,true);
    save.quests[63014]={accepted:true};
    assert.equal(journeyHudPresentation(save,catalog).departureId,63014);
    save.zone='fire';
    assert.equal(journeyHudPresentation(save,catalog).departureId,63014);
    assert.equal(journeyHudPresentation({...save,zone:'town'},catalog).advanced,true);
    save.quests[63014].claimed=true;
    assert.equal(journeyHudPresentation(save,catalog).advanced,true);
    catalog.catalogQuests.byId[62101]={id:62101,title:'伍迪渴望的玄冰葫芦'};
    assert.equal(journeyHudPresentation(save,catalog).departureId,62101);
    assert.equal(journeyHudPresentation(save,catalog,true).advanced,true);
    assert.equal(journeyHudPresentation({...save,zone:'camp'},catalog).advanced,true);
    save.quests[62101]={accepted:true,claimed:true};
    assert.equal(journeyHudPresentation(save,catalog).advanced,true);
});
