import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogGoalEncounter,catalogGoalSupply} from '../js/adventure_quest_supply_core.js';
import {catalogAcceptBlock,catalogGoalRows,catalogQuestStatus,catalogQuestReady} from '../js/adventure_catalog_quests_core.js';

function fixture() {
    const goal = {id:1,name:'守卫',count:1,value:0,kind:'kill'};
    const quest = {id:10,region:'town',groups:[{kind:'kill',condition:0,items:[goal]}],prerequisites:[],requirements:[]};
    const content = {catalogQuests:{paths:{'mob/guard.xml':1},quests:[quest],byId:{10:quest}},monsters:{guard:{source:'Mob/Guard.xml'}},encounters:[{id:'nearby',zone:'town',monsterIds:['guard'],blocked:['脚本未迁移']}],dungeons:[]};
    const save = {level:1,zone:'town',quests:{}};
    return {goal,quest,content,save};
}

test('known unavailable encounter is distinct from an unloaded dungeon and a partial catalog',()=>{
    const {content,goal}=fixture();
    assert.equal(catalogGoalSupply(content,goal),'blocked');
    content.dungeons=[{id:'dungeon:test',loaded:false}];
    assert.equal(catalogGoalSupply(content,goal),'pending');
    content.dungeons=[];content.encounters=[];
    assert.equal(catalogGoalSupply(content,goal),'missing');
    delete content.dungeons;
    assert.equal(catalogGoalSupply(content,goal),'unknown');
    assert.equal(catalogGoalSupply({}, {...goal,value:1}),'complete');
});

test('playable alternative wins over nearer blocked sources, including loot producers and duplicate slots',()=>{
    const {content,goal}=fixture();
    content.encounters.push({id:'far',zone:'dungeon:test',monsterIds:['guard','guard'],blocked:[]});
    assert.equal(catalogGoalSupply(content,goal),'playable');
    assert.equal(catalogGoalEncounter(content,goal,'town','town').id,'far');
    assert.equal(catalogGoalEncounter(content,goal,'town','town',true).id,'nearby');
    assert.equal(catalogGoalSupply(content,{...goal,kind:'loot',id:20,producers:[1]}),'playable');
    content.encounters[1].legacyOnly=true;
    assert.equal(catalogGoalSupply(content,goal),'blocked');
});

test('unavailable objectives cannot be newly offered and existing progress remains intact',()=>{
    const {content,save,quest}=fixture();
    assert.equal(catalogQuestStatus(save,content,quest),'未开启');
    assert.equal(catalogAcceptBlock(save,content,quest),'这个目标目前还无法挑战');
    save.quests[10]={accepted:true,claimed:false,progress:{}};
    const before=structuredClone(save);
    assert.equal(catalogQuestStatus(save,content,quest),'无法推进');
    assert.equal(catalogGoalRows(save,content,quest)[0].blocked,true);
    assert.deepEqual(save,before);
    save.quests[10].progress['kill:1']=1;
    assert.equal(catalogQuestStatus(save,content,quest),'可交付');
    assert.equal(catalogQuestReady(save,content,quest),true);
    save.quests[10].claimed=true;
    assert.equal(catalogQuestStatus(save,content,quest),'已完成');
});

test('pending dungeon objectives remain acceptable and unavailable repeat quests reset old completion for availability',()=>{
    const {content,save,quest}=fixture();
    content.dungeons=[{loaded:false}];
    assert.equal(catalogAcceptBlock(save,content,quest),'');
    content.dungeons=[];quest.repeat=true;
    save.quests[10]={accepted:true,claimed:true,progress:{'kill:1':1}};
    assert.equal(catalogQuestStatus(save,content,quest),'未开启');
    assert.equal(save.quests[10].progress['kill:1'],1);
});

test('an OR group can use a playable or completed alternative while mandatory unavailable goals block acceptance',()=>{
    const {content,save,quest}=fixture();
    quest.groups[0].items.push({id:2,name:'另一名守卫',count:1});
    content.catalogQuests.paths['mob/other.xml']=2;
    content.monsters.other={source:'mob/other.xml'};
    content.encounters.push({id:'other',zone:'town',monsterId:'other',blocked:[]});
    quest.groups[0].condition=1;
    assert.equal(catalogAcceptBlock(save,content,quest),'');
    save.quests[10]={accepted:true,claimed:false,progress:{'kill:2':1}};
    assert.equal(catalogQuestStatus(save,content,quest),'可交付');
    quest.groups[0].condition=0;
    assert.equal(catalogQuestStatus(save,content,quest),'无法推进');
});
