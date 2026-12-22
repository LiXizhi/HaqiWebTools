import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {projectQuestRuntime,installCatalogQuests,catalogQuestStatus,catalogQuestReady,catalogAcceptBlock,noteCatalogKills,catalogGoalRows,trackedQuestIds,catalogTracksMonster} from '../js/adventure_catalog_quests_core.js';
import {createRng} from '../js/rng_core.js';
import * as A from '../js/adventure_core.js';
import {installFishing} from '../js/adventure_fishing_core.js';
import {installExpansion} from '../js/adventure_expansion_core.js';
import {journeyHudPresentation} from '../js/first_journey_core.js';
import {journalQuestStatus,filterJournalQuests} from '../js/adventure_quest_journal_core.js';

const read = name => JSON.parse(fs.readFileSync(new URL(`../data/adventure/${name}.json`, import.meta.url)));
const catalog = read('quest-catalog');
const chapter = read('chapter');
const runtime = projectQuestRuntime(catalog, chapter.quests.map(q => q.id));

test('default tracker puts a local available or active quest before previous island quests', () => {
    const quests = [
        {id:1,region:'fire',prerequisites:[],requirements:[]},
        {id:2,region:'ice',prerequisites:[],requirements:[]},
        {id:3,region:'fire',prerequisites:[{id:99,value:1}],requirements:[]}
    ];
    const content = {quests:[],catalogQuests:{quests,byId:Object.fromEntries(quests.map(q=>[q.id,q]))}};
    const save = {zone:'fire',quests:{2:{accepted:true,acceptedOrder:1}},trackedQuestIds:[2]};
    assert.deepEqual(trackedQuestIds(save,content),[1,2]);
    assert.deepEqual(save.trackedQuestIds,[2],'default recommendations do not mutate saved pins');
    save.quests[1]={accepted:true,acceptedOrder:2};
    save.trackedQuestIds=[1,2];
    assert.deepEqual(trackedQuestIds(save,content),[1,2],'the latest local acceptance stays first');
    save.quests[1].claimed=true;
    assert.deepEqual(trackedQuestIds(save,content),[2],'completed and locked local quests are excluded');
    save.quests[99]={claimed:true};
    assert.deepEqual(trackedQuestIds(save,content),[3,2],'the next unlocked local quest replaces it');
    save.zone='ice';
    assert.deepEqual(trackedQuestIds(save,content),[2]);
});

function playableContent() {
    const content = structuredClone(chapter);
    installCatalogQuests(content, runtime);
    return content;
}
function raise(save, content, level) {
    const caps = content.progression.xpThresholds;
    save.xp = caps[Math.min(caps.length, level) - 1] ?? caps.at(-1);
    A.syncProgression(save, content);
}
function expandedContent() {
    const {content} = installExpansion(structuredClone(chapter), read('combat'), read('pets'), read('shop-candidates'), read('../kids/cards'), read('../kids/charms'));
    installCatalogQuests(content, runtime);
    return content;
}

test('from graduation to the real gourd each hand-in opens the next stop even without farming',()=>{
    const content=expandedContent(),save=A.createAdventure(content,{});
    raise(save,content,10);
    Object.assign(save,{zone:'fire',graduated:true,openingJourney:{version:1,phase:'done'}});
    for(const q of content.quests)save.quests[q.id]={accepted:true,claimed:true};
    const original=runtime.quests.find(q=>q.id===62101).rewards[0].items[0].count;
    assert.equal(original,1300);
    assert.match(content.catalogQuests.byId[62108].startDialog.at(-1).text,/深蓝噬巫鼠/);
    assert.match(runtime.quests.find(q=>q.id===62108).startDialog.at(-1).text,/深蓝噬灵鼠/);
    for(const id of [63014,62101,62102,62103,62104,62105,62106,62107,62108,62109]){
        const q=content.catalogQuests.byId[id];
        if(id===63014)save.quests[id]={accepted:true};
        assert.equal(journeyHudPresentation(save,content).departureId,id);
        assert.equal(journeyHudPresentation(save,content,true).advanced,true);
        if(id!==63014)assert.equal(catalogAcceptBlock(save,content,q),'',String(id));
        if(id===62102){
            assert.equal(journeyHudPresentation({...save,level:10},content).advanced,true);
            assert.equal(journeyHudPresentation({...save,trackedQuestIds:[62104]},content).advanced,true);
        }
        const xp=A.rewardsFor(save,content,q).find(r=>r.id===113).count;
        save.xp+=xp;A.syncProgression(save,content);
        save.quests[id]={accepted:true,claimed:true};
    }
    assert.equal(save.level,13);assert.equal(journeyHudPresentation(save,content).advanced,true);
});

test('runtime keeps every active quest except the chapter lessons and omits story scripts', () => {
    assert.equal(runtime.version, 1);
    assert.equal(runtime.quests.length, 413);
    assert.equal(runtime.quests.some(q => q.id >= 63000 && q.id <= 63013), false);
    assert.equal(Object.keys(runtime.paths).length > 100, true);
    assert.equal(JSON.stringify(runtime).includes('dofunction'), false);
    assert.equal(JSON.stringify(runtime).includes('StartDialog'), false);
});

test('unported Trial Realm floors cannot be accepted and preserve old quest records', () => {
    const content = playableContent();
    const save = A.createAdventure(content, {name: '试炼秘境'});
    raise(save, content, 10);
    const floors = runtime.quests.filter(quest => quest.region === '22');
    const quest = content.catalogQuests.byId[62948];
    const unavailable = '原服试炼秘境尚未开放';

    assert.equal(floors.length, 98);
    assert.equal(filterJournalQuests(floors, {status: '可接取'}, save, content).length, 0);
    assert.equal(journalQuestStatus(save, content, quest), '未开启');
    assert.equal(catalogAcceptBlock(save, content, quest), unavailable);
    assert.throws(() => A.applyAction(save, content, {type: 'accept-catalog', questId: quest.id, npcId: quest.startNpc}), new RegExp(unavailable));
    assert.equal(save.quests[quest.id], undefined);

    save.quests[quest.id] = {accepted: true, claimed: false, progress: {}};
    const restored = A.parseSave(JSON.stringify(save), content);
    assert.equal(journalQuestStatus(restored, content, quest), '无法推进');
    assert.equal(catalogGoalRows(restored, content, quest)[0].blockReason, unavailable);
    A.applyAction(restored, content, {type: 'abandon-quest', questId: quest.id});
    assert.equal(journalQuestStatus(restored, content, quest), '未开启');

    save.quests[quest.id] = {accepted: true, claimed: true, progress: {'kill:40238': 1}};
    const completed = A.parseSave(JSON.stringify(save), content);
    assert.equal(journalQuestStatus(completed, content, quest), '已完成');
    assert.equal(catalogGoalRows(completed, content, quest)[0].value, 1);
});

test('kills, delivery, talk and unsupported goals update only catalog quests', () => {
    const content = playableContent();
    const save = A.createAdventure(content, {name: '全岛任务'});
    raise(save, content, content.progression.levelCap);
    const kill = runtime.quests.find(q => q.requirements.every(r => r.id === 214 && (r.max === null || r.max >= save.level)) && q.groups.some(g => g.kind === 'kill') && q.prerequisites.length === 0);
    assert.ok(kill, '需要一条仅受等级限制的击败任务');
    for (const prerequisite of kill.prerequisites) save.quests[prerequisite.id] = {accepted: true, claimed: true, progress: {}};
    assert.equal(catalogQuestStatus(save, content, kill, A.catalogStatSnapshot(save, content)), '可接取');
    A.applyAction(save, content, {type: 'accept-catalog', questId: kill.id, npcId: kill.startNpc});
    const goal = kill.groups.find(g => g.kind === 'kill').items[0];
    const path = Object.entries(runtime.paths).find(([, id]) => id === goal.id)?.[0];
    assert.ok(path, '击败目标应能对应怪物模板');
    noteCatalogKills(save, content, Array.from({length: goal.count}, () => ({source: path})), createRng(7));
    assert.equal(catalogQuestReady(save, content, kill, A.catalogStatSnapshot(save, content)), true);
    const before = save.xp;
    A.applyAction(save, content, {type: 'claim-catalog', questId: kill.id, npcId: kill.endNpc});
    assert.equal(save.quests[kill.id].claimed, true);
    assert.equal(save.xp > before, true);
    assert.equal(A.currentQuest(save, content).id, 63000);

    const delivery = runtime.quests.find(q => !q.groups.length && q.requirements.every(r => r.id === 214) && q.prerequisites.every(p => content.catalogQuests.byId[p.id]));
    assert.ok(delivery);
    const levelReq = delivery.requirements.find(r => r.id === 214);
    if (levelReq) raise(save, content, Math.min(content.progression.levelCap, Math.max(levelReq.min, 1)));
    for (const prerequisite of delivery.prerequisites) save.quests[prerequisite.id] = {accepted: true, claimed: true, progress: {}};
    A.applyAction(save, content, {type: 'accept-catalog', questId: delivery.id, npcId: delivery.startNpc});
    assert.equal(catalogQuestStatus(save, content, delivery, A.catalogStatSnapshot(save, content)), '可交付');

    const talk = runtime.quests.find(q => q.groups.length === 1 && q.groups[0].kind === 'talk' && q.requirements.every(r => r.id === 214) && q.prerequisites.every(p => content.catalogQuests.byId[p.id]));
    assert.ok(talk);
    const talkLevel = talk.requirements.find(r => r.id === 214);
    if (talkLevel) raise(save, content, Math.min(content.progression.levelCap, Math.max(talkLevel.min, 1)));
    for (const prerequisite of talk.prerequisites) save.quests[prerequisite.id] = {accepted: true, claimed: true, progress: {}};
    content.npcs[talk.groups[0].items[0].id] ??= {id: talk.groups[0].items[0].id, name: '居民', zone: 'camp'};
    A.applyAction(save, content, {type: 'accept-catalog', questId: talk.id, npcId: talk.startNpc});
    A.applyAction(save, content, {type: 'talk', npcId: talk.groups[0].items[0].id});
    assert.equal(catalogGoalRows(save, content, talk)[0].value, 1);

    const blocked = runtime.quests.find(q => q.groups.some(g => g.items.some(i => i.id === 79038)));
    save.quests[blocked.id] = {accepted: true, claimed: false, progress: {}};
    assert.equal(catalogQuestStatus(save, content, blocked, A.catalogStatSnapshot(save, content)), '无法推进');
    installFishing(content, read('fishing'));
    const fishingQuest = runtime.quests.find(q => q.id === 61153);
    assert.equal(catalogGoalRows(save, content, fishingQuest, A.catalogStatSnapshot(save, content))[0].blocked, false);
    A.parseSave(save, content);
});

test('loot rolls are reproducible and harder than the web fight does not count', () => {
    const content = {quests: [], items: {113: {id: 113, name: '经验', stats: {}}}, schools: {fire: 1}, catalogQuests: null, progression: chapter.progression, learn: chapter.learn};
    installCatalogQuests(content, {version: 1, paths: {'config/mob.xml': 40001}, quests: [
        {id: 1, title: '收集', region: 'camp', startNpc: 1, endNpc: 1, repeat: false, prerequisites: [], requirements: [], rewards: [], groups: [{kind: 'loot', condition: 0, mode: 0, items: [{id: 70, name: '泪水', count: 5, producers: [40001], odds: 1, unit: 1, amount: 1}]}]},
        {id: 2, title: '噩梦', region: 'camp', startNpc: 1, endNpc: 1, repeat: false, prerequisites: [], requirements: [], rewards: [], groups: [{kind: 'kill', condition: 0, mode: 4, items: [{id: 40001, name: '守卫', count: 1}]}]}
    ]});
    const save = {quests: {1: {accepted: true, claimed: false, progress: {}}, 2: {accepted: true, claimed: false, progress: {}}}, inventory: {}, level: 1};
    noteCatalogKills(save, content, [{source: 'Config/Mob.xml'}, {source: 'config/mob.xml'}], createRng(3));
    const rolled = save.quests[1].progress['loot:70'];
    save.quests[1].progress = {};
    noteCatalogKills(save, content, [{source: 'config/mob.xml'}, {source: 'config/mob.xml'}], createRng(3));
    assert.equal(save.quests[1].progress['loot:70'], rolled);
    assert.equal(rolled, 2);
    assert.equal(save.quests[2].progress['kill:40001'], undefined);
});

test('tracks up to three quests and can abandon an accepted quest', () => {
    const content = playableContent();
    const save = A.createAdventure(content, {name: '多任务追踪'});
    raise(save, content, content.progression.levelCap);
    const chapter = A.currentQuest(save, content);
    const available = runtime.quests.filter(q => q.requirements.every(r => r.id === 214) && q.prerequisites.length === 0);
    const picks = [...available.filter(q => q.region === 'camp'), available.find(q => q.region !== 'camp')].slice(0, 4);
    assert.equal(picks.length, 4);
    const first = A.applyAction(save, content, {type: 'track-catalog', questId: picks[0].id});
    assert.equal(first.changed, true);
    assert.deepEqual(trackedQuestIds(save), [chapter.id, picks[0].id]);
    A.applyAction(save, content, {type: 'track-catalog', questId: picks[1].id});
    const full = A.applyAction(save, content, {type: 'track-catalog', questId: picks[2].id});
    assert.equal(full.full, true);
    assert.deepEqual(trackedQuestIds(save), [chapter.id, picks[0].id, picks[1].id]);
    const again = A.applyAction(save, content, {type: 'track-catalog', questId: picks[0].id});
    assert.equal(again.already, true);
    A.applyAction(save, content, {type: 'track-catalog', questId: picks[0].id, remove: true});
    assert.deepEqual(trackedQuestIds(save), [chapter.id, picks[1].id]);

    A.applyAction(save, content, {type: 'accept-catalog', questId: picks[1].id, npcId: picks[1].startNpc});
    assert.equal(save.quests[picks[1].id].accepted, true);
    const dropped = A.applyAction(save, content, {type: 'abandon-quest', questId: picks[1].id});
    assert.equal(dropped.message, `已放弃：${picks[1].title}`);
    assert.equal(save.quests[picks[1].id], undefined);
    assert.equal(trackedQuestIds(save).includes(picks[1].id), false);
    assert.throws(() => A.applyAction(save, content, {type: 'abandon-quest', questId: picks[1].id}), /只能放弃进行中的任务/);

    A.applyAction(save, content, {type: 'accept', questId: chapter.id, npcId: chapter.startNpc});
    A.applyAction(save, content, {type: 'abandon-quest', questId: chapter.id});
    assert.equal(save.quests[chapter.id], undefined);

    save.trackedQuestId = picks[3].id;
    delete save.trackedQuestIds;
    const parsed = A.parseSave(save, content);
    assert.deepEqual(parsed.trackedQuestIds, [picks[3].id]);
    assert.equal(parsed.trackedQuestId, undefined);

    const monsterQuest = runtime.quests.find(q => q.groups.some(g => g.kind === 'kill'));
    const goal = monsterQuest.groups.find(g => g.kind === 'kill').items[0];
    const path = Object.entries(runtime.paths).find(([, id]) => id === goal.id)?.[0];
    save.quests[monsterQuest.id] = {accepted: true, claimed: false, progress: {}};
    save.trackedQuestIds = [monsterQuest.id];
    assert.equal(catalogTracksMonster(save, content, {source: path}), true);
    // The most recently accepted active quest remains visible even without a manual pin.
    assert.equal(catalogTracksMonster({...save, trackedQuestIds: [chapter.id]}, content, {source: path}), true);
});

test('changing islands hides old island pins without dropping them and keeps the latest accepted quest', () => {
    const content = playableContent();
    const save = A.createAdventure(content, {name: '换岛追踪'});
    raise(save, content, content.progression.levelCap);
    const openOn = zone => runtime.quests.filter(q => q.region === zone && !q.prerequisites.length && q.requirements.every(r => r.id === 214));
    const fire = openOn('fire');
    const town = openOn('town');
    assert.ok(fire.length >= 2 && town.length >= 1);
    const active = fire[0];
    A.applyAction(save, content, {type: 'accept-catalog', questId: active.id, npcId: active.startNpc});
    A.applyAction(save, content, {type: 'track-catalog', questId: active.id, remove: true});
    const before = trackedQuestIds(save).length;
    assert.equal(before < 3, true);
    A.applyAction(save, content, {type: 'travel', zone: 'fire'});
    const arrived = trackedQuestIds(save);
    assert.equal(arrived.includes(active.id), false, 'travel does not re-pin an explicitly unpinned quest');
    assert.equal(arrived.length, before, 'travel preserves manual pin slots');
    assert.ok(trackedQuestIds(save, content).includes(active.id), 'latest accepted quest remains visible without rewriting pins');
    const stayed = [...arrived];
    A.applyAction(save, content, {type: 'travel', zone: 'fire'});
    assert.deepEqual(trackedQuestIds(save), stayed);
    while (trackedQuestIds(save).length < 3) {
        const extra = [...town, ...fire].find(q => !trackedQuestIds(save).includes(q.id));
        A.applyAction(save, content, {type: 'track-catalog', questId: extra.id});
    }
    const pinned = trackedQuestIds(save);
    A.applyAction(save, content, {type: 'travel', zone: 'town'});
    assert.deepEqual(trackedQuestIds(save), pinned, 'travel must not rewrite manual pins');
    const visible = trackedQuestIds(save, content);
    assert.ok(visible.includes(active.id));
    assert.ok(visible.some(id => content.catalogQuests.byId[id]?.region === 'town'));
    assert.ok(visible.every(id => id === active.id || content.catalogQuests.byId[id]?.region === 'town'));
    assert.equal(visible.includes(A.currentQuest(save, content).id), false);
});

test('level 50 can accept the original 21–29 quest without changing its configuration', () => {
    const content = expandedContent(), save = A.createAdventure(content);
    const quest = runtime.quests.find(q => q.title === '虾米粒被欺负');
    assert.ok(quest);
    const level = quest.requirements.find(r => r.id === 214);
    assert.deepEqual([level.min, level.max], [21, 29]);
    raise(save, content, 20);
    assert.equal(save.level,20);
    assert.equal(catalogAcceptBlock(save, content, quest, A.catalogStatSnapshot(save, content)), '需要等级 21');
    raise(save, content, 21);
    assert.equal(catalogAcceptBlock(save, content, quest, A.catalogStatSnapshot(save, content)), '');
    raise(save, content, 50);
    assert.equal(save.level,50);
    assert.equal(catalogQuestStatus(save, content, quest, A.catalogStatSnapshot(save, content)), '可接取');
    A.applyAction(save, content, {type:'accept-catalog', questId:quest.id, npcId:quest.startNpc});
    assert.equal(save.quests[quest.id].accepted, true);
    assert.deepEqual([level.min, level.max], [21, 29]);
    const alternate = {...quest, id:999999, prerequisites:[], requirements:[{id:79031,min:21,max:29}]};
    assert.equal(catalogAcceptBlock(save, content, alternate), '');
    assert.equal(catalogAcceptBlock(save, content, {...alternate, requirements:[{id:965,min:21,max:29}]}, {965:50}), '条件不足：965');
    assert.equal(catalogAcceptBlock(save, content, {...alternate, prerequisites:[{id:999998,value:1}]}), '请先完成前置任务');
});

test('a full tracker reserves the latest acceptance across islands, save reload, delivery and abandonment', () => {
    const content = expandedContent(), save = A.createAdventure(content);
    raise(save, content, 50);
    const open = region => runtime.quests.filter(q => q.region === region && !q.prerequisites.length && q.requirements.every(r => r.id === 214));
    const ice = open('ice'), fire = open('fire');
    assert.ok(ice.length >= 3 && fire.length >= 2);
    A.applyAction(save, content, {type:'travel',zone:'ice'});
    for (const q of ice.slice(0,3)) A.applyAction(save,content,{type:'accept-catalog',questId:q.id,npcId:q.startNpc});
    assert.equal(trackedQuestIds(save,content).length,3);
    // Accept a higher ID first, then a lower ID: chronology must win over quest numbering.
    const [first,last] = fire.slice(0,2).sort((a,b)=>b.id-a.id);
    for (const q of [first,last]) A.applyAction(save,content,{type:'accept-catalog',questId:q.id,npcId:q.startNpc});
    let visible = trackedQuestIds(save,content);
    assert.equal(visible.length,3);
    assert.ok(visible.includes(last.id));
    assert.equal(visible.includes(first.id),false);
    assert.ok(visible.every(id=>id===last.id||content.catalogQuests.byId[id].region==='ice'));
    const loaded = A.parseSave(save,content);
    assert.deepEqual(trackedQuestIds(loaded,content),visible);
    // Ready quests remain tracked until delivered; a delivered quest no longer occupies the extra slot.
    loaded.quests[last.id].claimed = true;
    visible = trackedQuestIds(loaded,content);
    assert.ok(visible.includes(first.id));
    assert.equal(visible.includes(last.id),false);
    A.applyAction(loaded,content,{type:'abandon-quest',questId:first.id});
    assert.ok(trackedQuestIds(loaded,content).every(id=>content.catalogQuests.byId[id].region==='ice'));
    loaded.zone='dungeon:test';loaded.dungeonReturn={zone:'ice'};
    assert.ok(trackedQuestIds(loaded,content).every(id=>content.catalogQuests.byId[id].region==='ice'));
});
