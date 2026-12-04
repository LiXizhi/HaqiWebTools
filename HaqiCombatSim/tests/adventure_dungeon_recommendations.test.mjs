import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dungeonList,dungeonContinuationChallenge,dungeonProgressState,dungeonRecommendationLevel,dungeonRecommendationLineup} from '../js/adventure_dungeon_recommendations_core.js';
import {installDungeonIndex,installDungeons} from '../js/adventure_dungeons_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {installIslandEncounters} from '../js/adventure_island_encounters_core.js';
import {installIslandPackEncounters} from '../js/adventure_island_packs_core.js';
import {parseLocaleFile} from '../js/locale_core.js';
import {dungeonChallengeIntel,dungeonChallengeLevel} from '../js/adventure_dungeon_intel_core.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../data/'+file+'.json',import.meta.url)));
const packs=read('adventure/island-packs/index').packs.filter(p=>p.enabled).map(p=>JSON.parse(fs.readFileSync(new URL('../'+p.file,import.meta.url))));
const journeys=read('adventure/dungeon-journeys');
function startupContent(){
    const {content,dataset}=installExpansion(read('adventure/chapter'),read('adventure/combat'),read('adventure/pets'),read('adventure/shop-candidates'),read('kids/cards'),read('kids/charms'));
    const encounters=read('adventure/island-encounters'),cards=read('kids/cards'),names=read('kids/card_names');
    installIslandEncounters(content,dataset,encounters,cards,names);
    installIslandPackEncounters(content,dataset,packs,encounters.monsters,cards,names);
    content.dungeonJourneys={...journeys,entries:[...journeys.entries,...packs.flatMap(p=>p.journeys)]};
    content.worldMapIndex={islands:{}};
    return {content,dataset};
}
const {content}=startupContent();
installDungeonIndex(content,read('adventure/dungeon-index'));
const dungeon=(id,level,extra={})=>({id,name:id,recommendedLevel:level,playable:true,arenas:[{id:id+':1',blocked:[]},{id:id+':2',blocked:[]}],...extra});
const list=(dungeons,save={level:10},extra={})=>dungeonList({content:{dungeons},save,...extra});
const ids=rows=>rows.map(d=>d.id);

test('the actual level-10 sail-island save gets safe recommendations instead of its level-80 island content',()=>{
    const save={level:10,zone:'sail'};
    const rows=dungeonList({content,save});
    assert.ok(rows.length>=6);
    assert.ok(rows.every(d=>dungeonChallengeLevel(d,save)<=10&&d.arenas.every(a=>!a.blocked?.length)));
    assert.equal(dungeonChallengeLevel(rows[0],save),10);
    assert.ok(!rows.some(d=>d.id==='journey:tower-fire'));
    assert.ok(rows.some(d=>d.id==='journey:hanzi:stele-trial'));
    assert.ok(!rows.some(d=>d.name==='神秘篝火岛'));
    const island=dungeonList({content,save,filter:'island'});
    assert.ok(island.some(d=>d.recommendedLevel===80));
    assert.ok(!rows.some(d=>island.includes(d)));
});

test('real level bands keep playable choices and never advertise an over-level dungeon',()=>{
    for(const level of [1,5,10,20,30,50,80,100]){
        const rows=dungeonList({content,save:{level,zone:'sail'}});
        assert.ok(rows.length>0,'level '+level);
        assert.ok(rows.every(d=>dungeonChallengeLevel(d,{level})<=level),'level '+level);
        assert.ok(rows.every(d=>d.arenas.length&&d.arenas.every(a=>!a.blocked?.length)));
        assert.ok(rows.every(d=>d.kind!=='city'&&!/Instance_Test/i.test(d.id)));
    }
});

test('a high-level teammate cannot raise recommendations above the weakest team member',()=>{
    const dungeons=[dungeon('novice',5),dungeon('matched',10),dungeon('advanced',40),dungeon('late',80)];
    assert.equal(dungeonRecommendationLevel({level:10},{team:[{level:80}]}),10);
    assert.equal(dungeonRecommendationLevel({level:80},{team:[{level:10},{level:50}]}),10);
    assert.deepEqual(ids(list(dungeons,{level:10},{social:{team:[{level:80}]}})),['matched','novice']);
    assert.deepEqual(ids(list(dungeons,{level:80},{social:{team:[{level:10}]}})),['matched','novice']);
    assert.equal(dungeonRecommendationLevel({level:10},{team:[null,{level:NaN},{level:0},{level:'80'}]}),10);
    assert.equal(dungeonRecommendationLevel({}),1);
});

test('local two-player recommendations protect the lower-level character as well',()=>{
    const dungeons=[dungeon('novice',5),dungeon('matched',10),dungeon('advanced',40)];
    const social={localSecond:{level:10},team:[{level:50}],lineupCount:3};
    assert.equal(dungeonRecommendationLevel({level:80},social),10);
    assert.deepEqual(ids(list(dungeons,{level:80},{social})),['matched','novice']);
    assert.equal(dungeonRecommendationLevel({level:5},{localSecond:{level:80}}),5);
    assert.equal(dungeonRecommendationLevel({level:10},{localSecond:{level:NaN}}),10);
});

test('fixed-party challenges are recommended only when the current lineup can actually enter',()=>{
    const pair=dungeon('pair',6,{kind:'elite',partySize:2});
    const trio=dungeon('trio',10,{kind:'elite',partySize:3});
    const companion=dungeon('journey:first-watch',5,{kind:'elite',partySize:1});
    const solo={level:10,formation:['hero',null,null,null],heroSlot:0};
    const duo={...solo,formation:['hero','pet',null,null]};
    assert.equal(dungeonRecommendationLineup(solo),1);
    assert.equal(dungeonRecommendationLineup(duo),2);
    assert.deepEqual(ids(list([pair,trio,companion],solo)),[companion.id]);
    assert.deepEqual(ids(list([pair,trio,companion],duo)),[pair.id,companion.id]);
    assert.ok(list([trio],duo,{filter:'elite'}).includes(trio));
    assert.ok(list([trio],solo,{social:{team:[{level:10},{level:10}],lineupCount:3}}).includes(trio));
    assert.deepEqual(list([trio],duo,{social:{lineupCount:2}}),[]);
});

test('a tower describes its next uncleared floor and stops recommending a run once that floor is over-level',()=>{
    const arenas=[2,5,12].map((level,i)=>({id:'tower:'+i,blocked:[],enemySummary:{minLevel:level,maxLevel:level,count:1,levels:[level]}}));
    const tower=dungeon('tower',1,{kind:'tower',arenas});
    assert.deepEqual(dungeonChallengeIntel(tower,{}),{...arenas[0].enemySummary,floor:1});
    const save={level:10,dungeonRuns:{tower:{cleared:['tower:0','tower:1']}}};
    assert.equal(dungeonChallengeIntel(tower,save).floor,3);
    assert.deepEqual(list([tower],save),[]);
    assert.deepEqual(ids(list([tower],save,{filter:'progress'})),['tower']);
    assert.equal(dungeonChallengeIntel(tower,{towerRecords:{tower:{floor:1}}}).maxLevel,5);
    assert.equal(dungeonChallengeIntel(tower,{towerRecords:{tower:{floor:3}}}).floor,3);
    assert.equal(dungeonChallengeLevel(tower,{towerRecords:{tower:{floor:-1}}}),2);
});

test('earned tower progress can continue exactly one level higher without opening future content',()=>{
    const arenas=[1,2,3].map((level,i)=>({id:'novice:'+i,blocked:[],enemySummary:{minLevel:level,maxLevel:level,count:1,levels:[level]}}));
    const tower=dungeon('novice',1,{kind:'tower',arenas});
    const save={level:1,dungeonRuns:{novice:{cleared:['novice:0']}}};
    assert.equal(dungeonChallengeLevel(tower,save),2);
    assert.deepEqual(ids(list([tower],save)),['novice']);
    assert.deepEqual(list([tower],{level:1,dungeonRuns:{novice:{cleared:['novice:0','novice:1']}}}),[]);
    assert.equal(dungeonContinuationChallenge(tower,{level:1,dungeonRuns:{novice:{cleared:['obsolete']}}}),false);
    assert.deepEqual(list([dungeon('future',2,{kind:'tower',arenas})],{level:1}),[]);
    assert.deepEqual(list([dungeon('elite',2,{kind:'elite'})],{level:1}),[]);
    assert.deepEqual(list([tower],{level:10,dungeonRuns:{novice:{cleared:['novice:0','novice:1']}}},{social:{team:[{level:1}]}}),[]);
});

test('recommended excludes partial migrations but ordinary solo browsing retains them and future challenges',()=>{
    const ready=dungeon('ready',10),blocked=dungeon('partial',5,{arenas:[{id:'a',blocked:['unsupported spell']}]}),future=dungeon('future',11);
    const hidden=[dungeon('empty',1,{arenas:[]}),dungeon('closed',1,{playable:false}),dungeon('city:x',1,{kind:'city'}),dungeon('dungeon:Instance_Test',1),dungeon('no-level',NaN)];
    assert.deepEqual(ids(list([ready,blocked,future,...hidden])),['ready']);
    assert.deepEqual(ids(list([ready,blocked,future],{level:10},{filter:'all'})),['partial','ready','future']);
    assert.deepEqual(ids(list([ready,blocked,future],{level:10},{filter:'all',social:{pickingDungeon:true}})),['ready','future']);
});

test('unfinished runs resume first; nearby new adventures precede replays without burying them under trivial content',()=>{
    const dungeons=[dungeon('trivial',1),dungeon('replay',10),dungeon('new',7),dungeon('resume',5)];
    const save={level:10,dungeonRuns:{replay:{cleared:['replay:1','replay:2']},resume:{cleared:['resume:1']}}};
    assert.deepEqual(ids(list(dungeons,save)),['resume','new','replay','trivial']);
    assert.deepEqual(ids(list(dungeons,save,{filter:'progress'})),['resume']);
    assert.deepEqual(dungeonProgressState(save,dungeons[1]),{cleared:2,complete:true,inProgress:false});
    assert.deepEqual(dungeonProgressState({dungeonRuns:{resume:{cleared:[]}}},dungeons[3]),{cleared:0,complete:false,inProgress:true});
});

test('co-op recommendations use the shared run instead of another solo run or duplicate obsolete clear IDs',()=>{
    const d=dungeon('shared',5),solo=dungeon('solo',10);
    const save={level:10,dungeonRuns:{solo:{cleared:[]}},coopRun:{runs:{shared:{cleared:['shared:1','shared:1','obsolete']}}}};
    assert.deepEqual(dungeonProgressState(save,d),{cleared:1,complete:false,inProgress:true});
    assert.deepEqual(ids(list([solo,d],save,{filter:'progress'})),['shared']);
    assert.deepEqual(dungeonProgressState(save,solo),{cleared:0,complete:false,inProgress:false});
});

test('recommendation ties prefer the return island and explicit categories still browse their original content',()=>{
    const local=dungeon('local',10,{island:'town',kind:'elite'}),remote=dungeon('remote',10,{island:'camp',kind:'tower'}),future=dungeon('future',80,{island:'town',kind:'elite'});
    const save={level:10,zone:'dungeon:current',dungeonReturn:{zone:'town'}};
    assert.deepEqual(ids(list([remote,local,future],save)),['local','remote']);
    assert.deepEqual(ids(list([remote,local,future],save,{filter:'island'})),['local','future']);
    assert.deepEqual(ids(list([remote,local,future],save,{filter:'tower'})),['remote']);
    assert.deepEqual(ids(list([remote,local,future],save,{filter:'elite'})),['local','future']);
    assert.deepEqual(list([future],save),[]);
});

test('opening or sorting recommendations is read-only, including frozen saves and catalogs',()=>{
    const freeze=value=>{if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value);}return value;};
    const input=freeze({content:{dungeons:[dungeon('a',5),dungeon('b',10)]},save:{level:10,dungeonRuns:{a:{cleared:['a:1']}}},social:{team:[{level:80}]}});
    assert.deepEqual(ids(dungeonList(input)),['a','b']);
});

test('recommendation results stay the same when the real lazy catalog is loaded',()=>{
    const readData=file=>read(file),{content:loaded,dataset}=installExpansion(readData('adventure/chapter'),readData('adventure/combat'),readData('adventure/pets'),readData('adventure/shop-candidates'),readData('kids/cards'),readData('kids/charms'));
    const encounters=read('adventure/island-encounters'),cards=read('kids/cards'),names=read('kids/card_names');
    installIslandEncounters(loaded,dataset,encounters,cards,names);
    installIslandPackEncounters(loaded,dataset,packs,encounters.monsters,cards,names);
    loaded.worldMaps={camp:read('adventure/maps/camp')};
    loaded.dungeonJourneys=structuredClone(content.dungeonJourneys);
    installDungeons(loaded,dataset,read('adventure/dungeons'),read('kids/cards'));
    for(const level of [1,10,50,80])assert.deepEqual(ids(dungeonList({content:loaded,save:{level,zone:'sail'}})),ids(dungeonList({content,save:{level,zone:'sail'}})),'level '+level);
    let checked=0;
    for(const dungeon of loaded.dungeons){
        const preview=content.dungeons.find(row=>row.id===dungeon.id);
        assert.ok(preview,dungeon.id);
        for(const arena of dungeon.arenas){
            const expected=preview.arenas.find(row=>row.id===arena.id)?.enemySummary;
            const actual=arena.enemySummary;
            if(!actual)continue;
            assert.ok(expected,arena.id);
            for(const key of ['minLevel','maxLevel','count','levels'])assert.deepEqual(actual[key],expected[key],arena.id+': '+key);
            checked++;
        }
    }
    assert.ok(checked>=315);
});

test('all new recommendation messages are translated with their level and count placeholders',()=>{
    const source=fs.readFileSync(new URL('../js/views/adventure/view_adventure_dungeons.js',import.meta.url),'utf8');
    const keys=['查看冒险任务','继续挑战 · 下一层略高 1 级','剧情精英 · 可携一位伙伴','队伍最低 {level} 级 · {size} 位出战 · {count} 个推荐副本','{level} 级 · {size} 位出战 · {count} 个推荐副本','继续上次的探索','已通关 · 可以再练练','等级相近 · 尚未通关','基础练习 · 尚未通关','暂时没有等级相符的副本。先完成冒险任务提升等级，也可以查看全部副本。','查看全部副本','第 {floor} 层敌人 {level} 级 · 人数随出战阵容匹配','敌人 {min}–{max} 级 · 每波最多 {count} 位','敌人 {level} 级 · 每波最多 {count} 位'];
    for(const locale of ['en','ja','ko']){
        const dictionary=parseLocaleFile(fs.readFileSync(new URL('../data/adventure/locale/'+locale+'.txt',import.meta.url),'utf8'));
        for(const key of keys){
            assert.ok(source.includes(key),key);
            assert.ok(dictionary[key]&&dictionary[key]!==key,locale+': '+key);
            for(const token of key.match(/\{\w+\}/g)||[])assert.ok(dictionary[key].includes(token),locale+': '+token);
        }
    }
});
