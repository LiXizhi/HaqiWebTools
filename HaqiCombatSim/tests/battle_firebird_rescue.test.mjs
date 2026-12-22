import test from 'node:test';
import {createQuestDialogueController} from '../js/adventure/quest_dialogue_controller.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {advanceRescue,rescueGoal,rescueInvitation,rescueTarget,rescueVictory,rescuePuzzle,validRescue,reunionXp} from '../js/firebird_rescue_core.js';
import {rescueOrders} from '../js/firebird_orders_core.js';
import {createAdventure,syncProgression} from '../js/adventure_core.js';
import {checkedRoleProgress} from '../js/adventure_roles_core.js';
import {makeCloudSnapshot,parseCloudSnapshot} from '../js/adventure_cloud_core.js';
import {splitRoleSave,joinRoleSave} from '../js/adventure_storage_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installCatalogQuests} from '../js/adventure_catalog_quests_core.js';
import {journeyHudPresentation} from '../js/first_journey_core.js';
import {recommendedLanguageQuest} from '../js/language_quest_core.js';

const read=name=>JSON.parse(fs.readFileSync(new URL('../data/adventure/'+name+'.json',import.meta.url)));
const {content,dataset}=installExpansion(read('chapter'),read('combat'),read('pets'),read('shop-candidates'),read('../kids/cards'),read('../kids/charms'));
installCatalogQuests(content,read('quest-runtime'));
const world={zone:'fire',npcs:[{id:30511},{id:30517}],encounters:read('island-encounters').encounters};
function start(){
    const save=createAdventure(content,{});
    Object.assign(save,{zone:'fire',graduated:true,openingJourney:{version:1,phase:'done'},
        languageLearning:{enabled:true,target:'en'},xp:content.progression.xpThresholds[13]-501});
    for(const id of [63014,62101,62109])save.quests[id]={accepted:true,claimed:true};
    syncProgression(save,content);
    return save;
}
test('Woody offers a detour without taking over an active lesson or another pinned quest',()=>{
    const save=start(),old=structuredClone(save);
    assert.equal(rescueInvitation(save).phase,'offer');
    assert.equal(rescueInvitation(save,[{region:'fire',status:'进行中'}]),null);
    assert.equal(rescueInvitation({...save,trackedQuestIds:[62115]}),null);
    assert.equal(rescueGoal({...save,zone:'camp'}),null);
    assert.equal(rescueGoal({...save,quests:{}}),null);
    assert.equal(rescueGoal({...save,languageLearning:{target:'ja',enabled:true}}),null);
    assert.deepEqual(save,old);
    assert.ok(advanceRescue(save,'offer','skip'));
    assert.equal(rescueGoal(save),null);
    assert.equal(save.xp,old.xp);
});
for(const first of ['call','tracks'])test(first+' selects a real route, two distinct guards and a single saved reunion',()=>{
    let save=start();
    const xp=save.xp;
    assert.ok(advanceRescue(save,'offer',first));
    assert.equal(advanceRescue(save,'offer','skip'),false);
    const guards=new Set();
    for(const route of [first,first==='call'?'tracks':'call']){
        const site=rescueGoal(save);
        assert.equal(site.route,route);
        assert.equal(rescueTarget(site,world).id,route==='call'?30517:30511);
        assert.equal(rescueVictory(save,{encounterId:site.guard}),false);
        assert.equal(advanceRescue(save,site.key,'rope'),false);
        assert.ok(advanceRescue(save,site.key,route));
        const guard=rescueGoal(save);
        const target=rescueTarget(guard,world);
        assert.equal(target.id,guard.guard);
        assert.match(target.monsterId,route==='call'?/GhostOctopus/:/LifePangolin/);
        guards.add(target.id);
        assert.equal(rescueOrders(save,{openWorldRing:{encounterId:'other'}}),null);
        assert.equal(rescueVictory(save,{encounterId:'other'}),false);
        assert.equal(rescueVictory(save,{encounterId:target.id}),true);
        assert.equal(rescueVictory(save,{encounterId:target.id}),false);
        save=structuredClone(save);
        const nest=rescueGoal(save);
        assert.equal(nest.phase,'nest');
        assert.ok(advanceRescue(save,nest.key,route==='call'?'rope':'guide'));
        assert.equal(advanceRescue(save,nest.key,'rope'),false);
        assert.ok(validRescue(save.firebirdRescue));
    }
    assert.equal(guards.size,2);
    assert.equal(save.xp,xp);
    const home=rescueGoal(save);
    assert.equal(rescueTarget(home,world).id,30511);
    assert.equal(advanceRescue(save,home.key,'reunite',content),true);
    assert.equal(advanceRescue(save,home.key,'reunite',content),false);
    assert.equal(save.xp,xp+reunionXp(content));
    assert.equal(save.level,14);
    assert.equal(journeyHudPresentation(save,content).departureId,62110);
    assert.equal(save.quests[62110],undefined);
    assert.equal(rescueGoal(save),null);
    const row={region:'fire',learningLanguage:'en',status:'可接取'};
    assert.equal(recommendedLanguageQuest(save,content,[row]),null);
    row.status='进行中';
    assert.equal(recommendedLanguageQuest(save,content,[row]),row);
    row.status='已完成';
    assert.equal(recommendedLanguageQuest(save,content,[row]),null);
});
test('role re-entry and cloud snapshots preserve a skipped, active or paid rescue',()=>{
    const run=start();
    const reload=()=>{
        // Carry the checkpoint on a complete role. The story fixtures above omit unrelated quests.
        const hero=createAdventure(content,{});
        hero.firebirdRescue=run.firebirdRescue;
        hero.xp=run.xp;
        syncProgression(hero,content);
        const {state,...parts}=splitRoleSave(hero);
        const local=checkedRoleProgress(joinRoleSave(state,parts,content),content,dataset).save;
        assert.deepEqual(local.firebirdRescue,run.firebirdRescue);
        const blob=makeCloudSnapshot(local,content,dataset,'2026-12-21T01:00:00.000Z','1111222233334444');
        const remote=parseCloudSnapshot(JSON.stringify(blob),content,dataset).save;
        assert.deepEqual(remote.firebirdRescue,run.firebirdRescue);
        assert.equal(remote.xp,run.xp);
        run.firebirdRescue=remote.firebirdRescue;
    };
    assert.ok(advanceRescue(run,'offer','tracks'));
    for(const [route,method] of [['tracks','rope'],['call','guide']]){
        reload();
        assert.equal(rescueGoal(run).route,route);
        assert.ok(advanceRescue(run,rescueGoal(run).key,route));
        reload();
        assert.ok(rescueVictory(run,{encounterId:rescueGoal(run).guard}));
        reload();
        assert.ok(advanceRescue(run,rescueGoal(run).key,method));
    }
    reload();
    const key=rescueGoal(run).key;
    assert.ok(advanceRescue(run,key,'reunite',content));
    const paid=run.xp;
    reload();
    assert.equal(rescueGoal(run),null);
    assert.equal(advanceRescue(run,key,'reunite',content),false);
    assert.equal(run.xp,paid);
    const skipped=start();
    assert.ok(advanceRescue(skipped,'offer','skip'));
    Object.assign(run,skipped);
    reload();
    assert.equal(rescueGoal(run),null);
});
test('lost state, repeated taps and wrong cues do not issue credit or silently clear a puzzle',()=>{
    assert.equal(validRescue({phase:'home',first:'call',methods:[],safe:2}),false);
    assert.equal(validRescue({phase:'skip',safe:1}),false);
    assert.equal(validRescue({phase:'search',first:['call'],methods:[],safe:0}),false);
    for(const kind of ['call','tracks','guide','rope']){
        const p=rescuePuzzle(kind,'tracks');
        assert.equal(p.pick('other'),false);
        assert.equal(p.step,0);
        for(let i=0;i<p.total;i++)assert.ok(p.pick(p.note(i)));
        assert.equal(p.complete,true);
        assert.equal(p.pick(undefined),false);
    }
});

test('the last safe move survives Later, prevents duplicate saves and still requires a reunion',()=>{
    const save=start(),xp=save.xp;
    let writes=0,fail=true;
    const arrivals=[];
    const ctx={save,world,stage:'world',assets:{content},roleEpoch:1,
        setPanel(panel){ctx.panel=panel;},setCourseView(view){ctx.courseView=view;},resetMovementInput(){}};
    const controller=createQuestDialogueController({
        nodes:{overlay:{}},getContext:()=>ctx,paintHud(){},safely:fn=>fn(),
        close(){ctx.courseView=null;ctx.panel=null;},
        renderRescue:(root,goal,s,handlers)=>handlers,
        commitSave(change){
            if(fail)return null;
            const next=structuredClone(ctx.save);
            const result=change(next);
            if(result){ctx.save=next;writes++;}
            return {result};
        },
        walkTo:where=>arrivals.push(where.id),
    });
    save.firebirdRescue={first:'tracks',phase:'nest',safe:0,methods:[]};
    controller.track('firebird-rescue');
    const first=ctx.courseView;
    const complete={celebrate:true};
    assert.ok(!first.choose('rope',complete));
    assert.equal(ctx.save.firebirdRescue.safe,0);
    fail=false;
    ctx.roleEpoch++;
    assert.ok(!first.choose('rope',complete));
    assert.equal(writes,0);
    ctx.roleEpoch--;
    assert.equal(first.choose('rope',complete),true);
    assert.equal(ctx.courseView,first);
    assert.equal(ctx.save.firebirdRescue.safe,1);
    assert.deepEqual(arrivals,[]);
    first.close();
    first.choose('rope');
    assert.deepEqual(arrivals,[]);
    controller.track('firebird-rescue');
    assert.deepEqual(arrivals,[30517]);
    assert.ok(advanceRescue(ctx.save,rescueGoal(ctx.save).key,'call'));
    assert.ok(rescueVictory(ctx.save,{encounterId:rescueGoal(ctx.save).guard}));
    controller.track('firebird-rescue');
    const second=ctx.courseView;
    assert.ok(second.choose('guide',complete));
    assert.equal(ctx.save.firebirdRescue.safe,2);
    second.choose('guide',complete);
    second.choose('rope');
    assert.equal(ctx.courseView,second);
    second.choose('guide');
    second.choose('guide');
    assert.deepEqual(arrivals,[30517,30511]);
    assert.deepEqual(ctx.save.firebirdRescue.methods,['rope','guide']);
    assert.equal(writes,2);
    assert.equal(ctx.save.xp,xp);
    assert.equal(rescueGoal(ctx.save).phase,'home');
});
