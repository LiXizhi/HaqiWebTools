import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {campGuidance, campLantern, applyCampLantern} from '../js/camp_lantern_core.js';
import {buildChapterTrackLines,buildTrackerEntryState,buildCampScene} from '../js/adventure/presenters/hud_view_model.js';
import {startTrail,trailRound,collectWish} from '../js/star_trail_core.js';
import {openStarTrail} from '../js/learning/star_trail.js';
import {createAdventure,applyAction,parseSave} from '../js/adventure_core.js';

const read = file => JSON.parse(readFileSync(new URL('../data/adventure/'+file+'.json',import.meta.url)));
const c = read('chapter');
const trails = read('star-trail');
const pets = read('pets').pets;
function progress(id) {
    const save = createAdventure(c,{school:'fire',seed:5});
    for (const quest of c.quests.filter(q=>q.id<id)) {
        const progress=Object.fromEntries(quest.goals.map(g=>[g.kind+':'+g.id,g.count]));
        save.quests[quest.id] = {claimed:true,accepted:true,progress};
    }
    return save;
}

test('the scene and tracker distinguish talk, actual opening victory and legacy saves',()=>{
    const save = progress(63002);
    for (const route of [null,'talk','battle']) {
        if (route) save.openingJourney={version:1,phase:'done',route,petId:'gululu',firstCardKey:'blade'};
        const old = structuredClone(save);
        const scene = campGuidance(save,c);
        assert.equal(scene.hint.action,route==='battle'?'去领帽子':'找青龙约战');
        const entry=buildTrackerEntryState(save,c,{id:63002},{allow:true});
        assert.equal(entry.ready,route==='battle');
        assert.equal(buildChapterTrackLines(save,c,entry.chapter)[0].text,scene.hint.line);
        assert.deepEqual(save,old);
    }
    save.quests[63002]={accepted:true,claimed:true,progress:{}};
    assert.equal(campGuidance(save,c).hint.action,'去领法袍');
    save.pendingEncounter={};
    assert.equal(campGuidance(save,c),null);
    assert.equal(campGuidance({...save,pendingEncounter:null,zone:'town'},c),null);
});

test('only the storm reward opens the light choice and the cosmetic survives a serialized save',()=>{
    const save = progress(63004);
    const light = {type:'camp-lantern',step:'light',color:'blue'};
    assert.throws(()=>applyAction(save,c,light));
    save.quests[63004]={accepted:true,claimed:false,progress:{'defeat:40247':1}};
    assert.equal(campGuidance(save,c).hint.action,'回去点灯');
    assert.throws(()=>applyAction(save,c,light));
    save.quests[63004].claimed=true;
    assert.equal(campGuidance(save,c).kind,'light');
    assert.throws(()=>applyAction(save,c,{...light,color:'other'}));
    const before=structuredClone(save.inventory);
    applyAction(save,c,light);
    assert.throws(()=>applyAction(save,c,light));
    const loaded=parseSave(JSON.stringify(save),c);
    assert.equal(campGuidance(loaded,c).kind,'visitor');
    assert.equal(campLantern(loaded).color,'blue');
    assert.deepEqual(loaded.inventory,before);
});

test('each returning visitor starts with the advertised item and stale completions never advance twice',()=>{
    const save = progress(63002);
    const visitors = new Set();
    for(let count=0;count<4;count++) {
        const {visitor}=campGuidance(save,c);
        visitors.add(visitor.pet);
        assert.ok(pets[visitor.pet].art);
        const trail = trails.trails.find(t=>t.id===visitor.trail);
        let run = startTrail(trail,15,'solo',[visitor.wish]);
        assert.equal(trailRound(run).target,visitor.wish);
        for(let i=0;i<6;i++) run=collectWish(run,trailRound(run).target);
        assert.equal(trailRound(run).phase,'won');
        const receipt={step:'visit',count,trail:trail.id};
        applyCampLantern(save,c,receipt);
        assert.throws(()=>applyCampLantern(save,c,receipt));
        assert.deepEqual(campLantern(save).last,visitor);
    }
    assert.equal(visitors.size,4);
    assert.equal(campLantern(save).visitor.wish,'apple');
});

test('an early visit does not skip the next guest after the light comes on',()=>{
    const save=progress(63004);
    applyCampLantern(save,c,{step:'visit',count:0,trail:'picnic'});
    save.quests[63004]={accepted:true,claimed:true,progress:{'defeat:40247':1}};
    assert.throws(()=>applyCampLantern(save,c,{step:'visit',count:1,trail:'school'}));
    applyCampLantern(save,c,{step:'light',color:'gold'});
    assert.equal(campGuidance(save,c).kind,'visitor');
    assert.equal(campGuidance(save,c).visitor.wish,'book');
    applyCampLantern(save,c,{step:'visit',count:1,trail:'school'});
    assert.equal(campGuidance(save,c).kind,'quest');
    assert.equal(campGuidance(save,c).hint.id,63005);
});

test('a first-visit family shortcut opens on a free choice, including after a retry, and keeps the map usable',async()=>{
    const save = createAdventure(c,{school:'fire',seed:5});
    save.languageLearning = {native:'zh-CN',target:'ko'};
    const ctx = {stage:'world',panel:'star-trail',assets:{},save,world:{}};
    const meeting = {name:'约好的营地'}, screens = [];
    let ui,model;
    const app=openStarTrail({getContext:()=>ctx,arrival:{mode:'family',meeting},
        load:async()=>{if(!screens.length)throw Error('offline');return {data:trails};},
        makeView:(_,m,cb)=>{
            ui=cb;
            return {loading(){},center(){},dispose(){},failed(){screens.push('failed');},meet(){screens.push('online');},
                paint(next){model=next;screens.push(next.round?.phase||'map');}};
        }});
    try {
        await new Promise(resolve=>setImmediate(resolve));
        assert.deepEqual(screens,['failed']);
        await ui.retry();
        assert.deepEqual(screens,['failed','choose']);
        assert.equal(model.run.mode,'family');
        assert.equal(model.pending,null);
        assert.equal(model.language,'ko');
        const original=model.run;
        ui.wish('banana');
        assert.equal(model.canReselect,true);
        ui.wish('banana');
        assert.equal(model.pending,'banana');
        ui.reselect();
        assert.equal(model.run,original);
        assert.equal(model.pending,null);
        assert.equal(model.canReselect,false);
        ui.wish('apple');
        assert.equal(model.pending,'apple');
        ui.wish();
        ui.reselect();
        assert.equal(model.round.target,'apple');
        ui.lobby();
        await ui.setLanguages('zh','ja');
        assert.equal(model.run,null);
        assert.equal(model.language,'ja');
        assert.equal(model.meeting,meeting);
    } finally {app.dispose();}
});

test('family turn one is the promised clue and going back to the map clears the visitor before language changes',async()=>{
    const save = progress(63002);
    for (const count of [0,1,2,3]) {
        save.tips.campVisits = count;
        const {visitor} = campGuidance(save,c);
        const ctx = {stage:'world',panel:'star-trail',assets:{},save,world:{}};
        let ui,model;
        const app=openStarTrail({getContext:()=>ctx,arrival:{camp:{...visitor,mode:'family'},
            delivered:()=>assert.fail('leaving a trail is not a delivery')},
            load:async()=>({data:trails}),
            makeView:(_,m,cb)=>{
                ui=cb;
                return {loading(){model=null;},center(){},paint(next){model=next;},
                    dispose(){},failed(){assert.fail('load failed');},prompt(){return null;}};
            }});
        try {
            await new Promise(resolve=>setImmediate(resolve));
            assert.equal(model.canReselect,false);
            ui.reselect();
            assert.equal(model.pending,visitor.wish);
            ui.wish();
            assert.equal(model.round.target,visitor.wish);
            assert.equal(model.run.wishes.length,1);
            ui.lobby();
            await ui.setLanguages('zh','ja');
            assert.equal(model.guest,undefined);
            assert.equal(model.delivered,false);
            assert.equal(model.language,'ja');
            assert.equal(model.run,null);
        } finally {app.dispose();}
    }
});

test('each school sees the spell from its own actual quest reward',()=>{
    const save = progress(63002);
    const cards = Object.fromEntries(Object.values(c.cardItems).map(key=>[key,{name:key}]));
    for(const school of ['fire','ice','storm','life','death']) {
        save.school=school;
        const {spell}=buildCampScene(save,{content:c,dataset:{cards}});
        const item = c.quests.find(q=>q.id===63002).rewards[1].items
            .map(r=>c.items[r.id]).find(item=>item.stats[137]===c.schools[school]);
        assert.equal(spell,c.cardItems[item.stats[139]]);
        assert.ok(spell);
    }
});

test('every remaining camp invitation points to the giver and hands back to live goals after acceptance',()=>{
    for (const id of [63006,63007,63008,63009,63010,63011,63012,63013]) {
        const save=progress(id);
        const entry=buildTrackerEntryState(save,c,{id},{allow:true});
        assert.equal(entry.hint.action,'找'+c.npcs[entry.quest.startNpc].name);
        const [line]=buildChapterTrackLines(save,c,entry.quest);
        assert.equal(line.text,entry.hint.line);
        assert.doesNotMatch(line.text,/新的任务/);
        save.quests[id]={accepted:true,claimed:false,progress:{}};
        assert.equal(buildTrackerEntryState(save,c,{id},{allow:true}).hint,null);
    }
});
