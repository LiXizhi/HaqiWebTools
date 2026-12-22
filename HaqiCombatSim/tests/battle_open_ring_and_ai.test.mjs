import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installExpansion } from '../js/adventure_expansion_core.js';
import {rescueOrders} from '../js/firebird_orders_core.js';
import {rescueGoal} from '../js/firebird_rescue_core.js';
import * as A from '../js/adventure_core.js';
import { createWorld } from '../js/adventure_world_core.js';
import * as P from '../js/combat_pve_core.js';
import { defaultParams } from '../js/combat_params_core.js';
import { presetDeck } from '../js/combat_presets_core.js';
import { makeSocialSnapshot } from '../js/adventure_social_core.js';
import { createRng } from '../js/rng_core.js';
import {
    OPEN_RING_DEFAULTS,
    buildRingAllySpec,
    isPointOnRingDisk,
    isRingSpotCoolingDown,
    nextFreeRingSlot,
    openRingProximity,
    openRingSlotPoint,
    openRingSupportsWorld,
    pickOpenRingSeat,
    selectAmbientRingAnchors,
    spectatorFacingToward,
    spectatorPetSpotOutsideRing,
    spectatorSpotOutsideRing,
} from '../js/open_ring_core.js';
import {
    diagnoseAllyPlay,
    pickOpenRingAllyAction,
    selectComplementaryAlly,
    shouldTriggerMidBattleJoin,
} from '../js/open_ring_ai_core.js';
import {
    buildSquadGreeting,
    companionPersona,
    companionQuickReplies,
    extractPracticedWords,
    findNearestWorldActivity,
    generateCompanionReply,
    parseCompanionIntent,
    pickAmbientStrollLine,
} from '../js/open_ring_companion_core.js';
import {
    assignPeerQuestPace,
    assignPeerVibe,
    buildQuestAwarePeerLine,
    pickCampPlazaQuestEncounter,
    resolvePlayerQuestContext,
    selectQuestAlignedRingAnchors,
} from '../js/open_ring_quest_core.js';
import {
    assignWorldPlayerRole,
    collectActiveErrandSpots,
    collectReasonableAfkSpots,
    computeSafeDispersalSpots,
    isClearOfRings,
    pathAvoidsRings,
    pickNextHumanRoutine,
} from '../js/open_ring_world_life_core.js';
import { createOpenRingController } from '../js/adventure/open_ring_controller.js';
import { stepSocialActors, socialTrailGap } from '../js/adventure_social_motion_core.js';
import { createPrologueController } from '../js/adventure/prologue_controller.js';
import {
    OPEN_RING_BONUS_PACKS,
    applyGoldenEnchantToCard,
    cardChantFor,
    openRingBonusCards,
} from '../js/open_ring_cards_core.js';
import {
    buildPlazaWelcomeInvite,
    pickPlazaDuoBanter,
    pickPlazaSoloLine,
} from '../js/open_ring_playground_core.js';
import {
    OPEN_RING_COMMANDS,
    parseOpenRingCommand,
    pickRingLine,
    resolveOpenRingLanguage,
} from '../js/open_ring_dialogue_core.js';

const readJson = p => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const dataset = { ...readJson('../data/adventure/combat.json'), cards: readJson('../data/kids/cards.json') };
const chapter = readJson('../data/adventure/chapter.json');
const dialogueBank = readJson('../data/adventure/open-ring-dialogue.json');

function makeProfile(id, name, school, level = 5, source = dataset) {
    const unit = { id, name, school, level, isBot: true, deck: presetDeck(source, school, { maxLevel: level, maxCards: 24 }), stats: {} };
    return {
        id,
        name,
        school,
        level,
        appearance: 'boy',
        kind: 'companion',
        native: 'en',
        target: 'zh',
        snapshot: makeSocialSnapshot(unit, source),
    };
}

test('open ring geometry keeps all 8 seats distinct and classifies proximity accurately', () => {
    const ring = { x: 1000, y: 800, rx: 168, ry: 96 };
    const seats = [];
    for (const side of ['near', 'far']) {
        for (let slot = 0; slot < 4; slot++) {
            const pt = openRingSlotPoint(ring, side, slot);
            for (const prev of seats) {
                assert.ok(Math.hypot(pt.x - prev.x, pt.y - prev.y) > 40, 'seat spacing should avoid overlap');
            }
            seats.push(pt);
        }
    }
    assert.equal(openRingProximity(ring, { x: 1000, y: 800 }), 'inside');
    assert.equal(openRingProximity(ring, { x: 1220, y: 800 }), 'spectate');
    assert.equal(openRingProximity(ring, { x: 1600, y: 800 }), 'far');

    const picked = pickOpenRingSeat(ring, openRingSlotPoint(ring, 'near', 2), new Set([0, 1]));
    assert.equal(picked?.slot, 2);

    assert.equal(openRingSupportsWorld({ zone: 'camp', isDungeon: false, isEarth: false }), true);
    assert.equal(openRingSupportsWorld({ zone: 'town', isDungeon: true, isEarth: false }), false);
    assert.equal(openRingSupportsWorld({ zone: 'earth', isDungeon: false, isEarth: true }), false);
    assert.equal(openRingSupportsWorld({ zone: 'camp' }, { localDuo: true }), false);
});

test('selectAmbientRingAnchors picks non-overlapping visible island encounters', () => {
    const world = {
        zone: 'camp',
        isDungeon: false,
        isEarth: false,
        encounters: [
            { id: 'e1', x: 500, y: 500 },
            { id: 'e2', x: 540, y: 520 },
            { id: 'e3', x: 1200, y: 900 },
            { id: 'e4', x: 1800, y: 900, hidden: true },
        ],
    };
    const anchors = selectAmbientRingAnchors(world, { x: 800, y: 600 }, OPEN_RING_DEFAULTS, 42);
    assert.equal(anchors.length, 2);
    assert.ok(Math.hypot(anchors[0].x - anchors[1].x, anchors[0].y - anchors[1].y) >= OPEN_RING_DEFAULTS.ringRx * 2.4);
});

test('joinPveAlly & decision.joiningAllies deterministically add an AI ally mid-battle and replay identically', () => {
    const player = {
        id: 'hero',
        name: '小哈奇',
        school: 'fire',
        level: 5,
        slot: 0,
        deck: presetDeck(dataset, 'fire', { maxLevel: 5, maxCards: 20 }),
        stats: {},
    };
    const mob = chapter.monsters['fire-scout'];
    const allyProfile = makeProfile('comp:life', '莉莉', 'life', 5);
    const allySpec = buildRingAllySpec(allyProfile, dataset, { id: 'ring_join_2_1', slot: 1 });
    assert.ok(allySpec && allySpec.arenaProfile?.school === 'life');

    const anchor = { x: 720, y: 1760, rx: 168, ry: 96, encounterId: 'fire-scout', ringId: 'player:camp:fire-scout' };
    const battle1 = P.createPveBattle({
        dataset,
        player,
        monsters: [mob],
        seed: 777,
        openRingAnchor: anchor,
        threatRulesVersion: 5,
    });
    assert.equal(battle1.sides.near.length, 1);
    assert.equal(battle1.openWorldRing.x, 720);

    // Round 1 solo
    const d1 = { pass: true, aiVersion: 1 };
    P.playPveRound(battle1, d1);
    assert.equal(shouldTriggerMidBattleJoin(battle1, OPEN_RING_DEFAULTS), true);

    // Round 2: AI ally drops into the open ring and acts immediately
    const d2 = { pass: true, aiVersion: 1, joiningAllies: [allySpec], squadIntent: { intent: 'heal' } };
    P.playPveRound(battle1, d2);
    assert.equal(battle1.sides.near.length, 2);
    assert.equal(battle1.sides.near[1].id, 'ring_join_2_1');
    assert.equal(battle1.sides.near[1].arenaProfile.name, '莉莉');
    assert.ok(battle1.events.some(e => e.type === 'ally_join' && e.unit === 'ring_join_2_1'));
    assert.ok(battle1.lastDecision.aiPicks['ring_join_2_1']);

    // Replay from scratch with recorded decisions must match bit-for-bit
    const battle2 = P.createPveBattle({
        dataset,
        player,
        monsters: [mob],
        seed: 777,
        openRingAnchor: anchor,
        threatRulesVersion: 5,
    });
    battle2.replaying = true;
    P.playPveRound(battle2, d1);
    P.playPveRound(battle2, battle1.lastDecision);
    battle2.replaying = false;

    assert.equal(battle2.sides.near.length, battle1.sides.near.length);
    assert.equal(battle2.sides.near[0].hp, battle1.sides.near[0].hp);
    assert.equal(battle2.sides.near[1].hp, battle1.sides.near[1].hp);
    assert.equal(battle2.sides.far[0].hp, battle1.sides.far[0].hp);
    assert.deepEqual(battle2.events.map(e => `${e.turn}:${e.type}:${e.caster || e.unit || ''}:${e.amount || ''}`), battle1.events.map(e => `${e.turn}:${e.type}:${e.caster || e.unit || ''}:${e.amount || ''}`));
});

test('selectComplementaryAlly prefers healing/shield schools for fire hero and obeys tactical intents', () => {
    const candidates = [
        makeProfile('p1', '小枫', 'fire', 5),
        makeProfile('p2', '安娜', 'ice', 5),
        makeProfile('p3', '莉莉', 'life', 5),
        makeProfile('p4', '云舟', 'storm', 5),
    ];
    const first = selectComplementaryAlly(candidates, [], 'fire', createRng(10));
    assert.equal(first.school, 'life');
    const second = selectComplementaryAlly(candidates, [first.id], 'fire', createRng(11));
    assert.equal(second.school, 'ice');

    // Verify heal intent picks a healing card targeting wounded hero
    const hero = { id: 'hero', name: '小哈奇', school: 'fire', level: 5, slot: 0, deck: presetDeck(dataset, 'fire', { maxLevel: 5, maxCards: 12 }), stats: {} };
    const healCardKey = Object.keys(dataset.cards).find(k => dataset.cards[k].type === 'SingleHeal' && Number(dataset.cards[k].pipcost) <= 2);
    const attackCardKey = Object.keys(dataset.cards).find(k => dataset.cards[k].type === 'SingleAttack' && Number(dataset.cards[k].pipcost) === 0);
    assert.ok(healCardKey && attackCardKey);
    const lifeAlly = {
        id: 'ally_life',
        name: '莉莉',
        school: 'life',
        level: 5,
        slot: 1,
        deck: [{ key: healCardKey, count: 4 }, { key: attackCardKey, count: 4 }],
        stats: {},
    };
    const arena = P.createPveBattle({
        dataset,
        player: hero,
        party: [hero, lifeAlly],
        monsters: [chapter.monsters['fire-scout']],
        seed: 99,
    });
    arena.sides.near[0].hp = Math.floor(arena.sides.near[0].maxHp * 0.4);
    arena.sides.near[1].pips = { normal: 4, power: 0 };
    const pick = pickOpenRingAllyAction(arena, arena.sides.near[1], { intent: 'heal' });
    assert.equal(pick.key, healCardKey);
    assert.equal(pick.targetId, 'hero');
});

test('open-ring bilingual dialogue corpus avoids repeats, has no emojis, and parses forgiving commands', () => {
    const raw = JSON.stringify(dialogueBank);
    assert.equal([...raw].some(ch => ch.codePointAt(0) >= 0x1f300), false, 'corpus must contain zero emojis');
    assert.equal(OPEN_RING_COMMANDS.length >= 4, true);

    assert.equal(resolveOpenRingLanguage({}).lang, 'en');
    assert.equal(resolveOpenRingLanguage({ languageLearning: { target: 'zh' } }).lang, 'zh');

    assert.equal(parseOpenRingCommand('Mia, heal me please!')?.id, 'heal');
    assert.equal(parseOpenRingCommand('shield up now')?.id, 'shield');
    assert.equal(parseOpenRingCommand('let us hit together')?.id, 'focus');
    assert.equal(parseOpenRingCommand('hu dun')?.id, 'shield');
    assert.equal(parseOpenRingCommand('加血')?.id, 'heal');

    const recent = [];
    const rng = createRng(12345);
    const ids = new Set();
    for (let i = 0; i < 6; i++) {
        const line = pickRingLine(dialogueBank, { slot: 'ambient_cast', school: 'any', lang: 'en', recentIds: recent, antiRepeatWindow: 12, rng });
        assert.ok(line && line.text && line.hint);
        assert.equal(ids.has(line.id), false, 'anti-repeat buffer should avoid duplicates while fresh lines exist');
        ids.add(line.id);
    }
    assert.equal(nextFreeRingSlot([{ slot: 0 }, { slot: 2 }]), 1);
    assert.equal(defaultParams('kids').openRing.enabled, true);
    assert.equal(typeof A.beginEncounter, 'function');
});

test('parseSave and restorePveBattle round-trip active open-ring battles with initial and mid-battle AI allies', () => {
    const readData = p => JSON.parse(fs.readFileSync(new URL(`../data/${p}`, import.meta.url), 'utf8'));
    const expanded = installExpansion(
        readData('adventure/chapter.json'),
        readData('adventure/combat.json'),
        readData('adventure/pets.json'),
        readData('adventure/shop-candidates.json'),
        readData('kids/cards.json'),
        readData('kids/charms.json'),
    );
    const fullContent = expanded.content;
    fullContent.worldMaps = Object.fromEntries(
        Object.entries(fullContent.worldMapIndex.islands).map(([id, row]) => [id, readJson(`../${row.file}`)]),
    );
    const fullDataset = expanded.dataset;
    const save = A.createAdventure(fullContent, { school: 'fire', starter: 'dragon_green', seed: 909 });

    const makeFullProfile = (id, name, school) => {
        const unit = { id, name, school, level: 4, isBot: true, deck: presetDeck(fullDataset, school, { maxLevel: 4, maxCards: 20 }), stats: {} };
        return { id, name, school, level: 4, appearance: 'girl', kind: 'companion', native: 'en', target: 'zh', snapshot: makeSocialSnapshot(unit, fullDataset) };
    };
    const joiner1 = buildRingAllySpec(makeFullProfile('comp:join1', '青芽', 'life'), fullDataset, { id: 'ring_ambient_1', slot: 2 });
    const joiner2 = buildRingAllySpec(makeFullProfile('comp:join2', '寒星', 'ice'), fullDataset, { id: 'ring_join_2_3', slot: 3 });
    assert.ok(joiner1 && joiner2);

    const anchor = { x: 860, y: 1580, rx: 168, ry: 96, encounterId: 'storm-scout', ringId: 'player:camp:storm-scout' };
    const { checkpoint } = A.beginEncounter(save, fullContent, 'storm-scout', {
        openRingAnchor: anchor,
        openRingAllies: [joiner1],
    });
    const battle = P.restorePveBattle(fullDataset, fullContent, checkpoint);
    const baseNearCount = battle.sides.near.length;
    assert.ok(baseNearCount >= 2, 'initial open-ring party should include hero plus initial AI ally');

    // Round 1 + Round 2 (with mid-battle drop-in ally)
    P.playPveRound(battle, { pass: true, aiVersion: 1 });
    A.recordDecision(save, battle.lastDecision, battle);
    P.playPveRound(battle, { pass: true, aiVersion: 1, joiningAllies: [joiner2], squadIntent: { intent: 'focus' } });
    A.recordDecision(save, battle.lastDecision, battle);
    assert.equal(battle.sides.near.length, baseNearCount + 1);

    // Reload checkpoint through JSON + parseSave + restorePveBattle
    const serialized = JSON.stringify(save);
    const reloadedSave = A.parseSave(serialized, fullContent);
    assert.equal(reloadedSave.pendingEncounter.openRingAnchor.x, 860);
    const restored = P.restorePveBattle(fullDataset, fullContent, reloadedSave.pendingEncounter);
    assert.equal(restored.openWorldRing.x, 860);
    assert.equal(restored.sides.near.length, battle.sides.near.length);
    assert.equal(restored.sides.near[0].hp, battle.sides.near[0].hp);
    assert.equal(restored.sides.far[0].hp, battle.sides.far[0].hp);

    // Security check: tampered extra ally school or missing openRingAnchor must still fail validation
    const tamperedSchool = JSON.parse(serialized);
    tamperedSchool.pendingEncounter.party.find(u => u.arenaProfile).school = 'fake';
    assert.throws(() => A.parseSave(JSON.stringify(tamperedSchool), fullContent), /存档阵容无效/);

    const strippedAnchor = JSON.parse(serialized);
    delete strippedAnchor.pendingEncounter.openRingAnchor;
    assert.throws(() => A.parseSave(JSON.stringify(strippedAnchor), fullContent), /存档阵容无效/);
});

test('proactive Round 1 join, crisis school priority, and autonomous human-IQ board reading', () => {
    const candidates = [
        makeProfile('p1', '小枫', 'fire', 5),
        makeProfile('p2', '安娜', 'ice', 5),
        makeProfile('p3', '莉莉', 'life', 5),
        makeProfile('p4', '云舟', 'storm', 5),
    ];
    // Crisis priorities override default school order
    assert.equal(selectComplementaryAlly(candidates, [], 'life', createRng(1), { needsHeal: true }).school, 'life');
    assert.equal(selectComplementaryAlly(candidates, [], 'fire', createRng(2), { needsShield: true }).school, 'ice');

    const hero = { id: 'hero', name: '小哈奇', school: 'fire', level: 5, slot: 0, deck: presetDeck(dataset, 'fire', { maxLevel: 5, maxCards: 12 }), stats: {} };
    const mob = chapter.monsters['fire-scout'];
    const soloBattle = P.createPveBattle({
        dataset,
        player: hero,
        monsters: [mob],
        seed: 55,
        openRingAnchor: { x: 720, y: 1760, rx: 168, ry: 96, encounterId: 'fire-scout', ringId: 'player:camp:fire-scout' },
    });
    assert.equal(shouldTriggerMidBattleJoin(soloBattle, OPEN_RING_DEFAULTS, { elapsedMs: 800 }), false);
    assert.equal(shouldTriggerMidBattleJoin(soloBattle, OPEN_RING_DEFAULTS, { elapsedMs: 2500 }), true);

    // Regression: bringing a battle pet (speciesId without arenaProfile) must still count as 0 adventurer allies and allow Round 1 proactive join!
    const petUnit = { id: 'pet_dragon', name: '抱抱龙', school: 'life', level: 1, slot: 1, speciesId: 'dragon_green', deck: presetDeck(dataset, 'life', { maxLevel: 1, maxCards: 8 }), stats: {} };
    const heroWithPetBattle = P.createPveBattle({
        dataset,
        player: hero,
        party: [hero, petUnit],
        monsters: [mob],
        seed: 56,
        openRingAnchor: { x: 720, y: 1760, rx: 168, ry: 96, encounterId: 'fire-scout', ringId: 'player:camp:fire-scout' },
    });
    assert.equal(heroWithPetBattle.sides.near.length, 2);
    assert.equal(shouldTriggerMidBattleJoin(heroWithPetBattle, OPEN_RING_DEFAULTS, { elapsedMs: 2500 }), true);

    // Autonomous triage heal (<55% HP), proactive shield (dangerous enemy), finisher (<=115 HP) without any manual squadIntent
    const resolvedWards = soloBattle.resolved.wards;
    const healCardKey = Object.keys(dataset.cards).find(k => dataset.cards[k].type === 'SingleHeal' && Number(dataset.cards[k].pipcost) <= 2);
    const shieldCardKey = Object.keys(dataset.cards).find(k => {
        const c = dataset.cards[k];
        if (!c || Number(c.pipcost) > 1) return false;
        if (c.type === 'Absorb') return true;
        if (c.type === 'Wards') {
            const ids = String(c.params?.wards || '').split(',').filter(Boolean);
            return ids.length > 0 && ids.every(id => resolvedWards[id]?.positive === true);
        }
        return false;
    });
    const zeroFireAttack = Object.keys(dataset.cards).find(k => {
        const c = dataset.cards[k];
        return c && c.type === 'SingleAttack' && Number(c.pipcost) === 0 && (c.spellSchool === 'fire' || c.school === 'fire');
    }) || Object.keys(dataset.cards).find(k => dataset.cards[k].type === 'SingleAttack' && Number(dataset.cards[k].pipcost) === 0);
    assert.ok(healCardKey && shieldCardKey && zeroFireAttack);

    const smartAlly = {
        id: 'ally_smart',
        name: '花音',
        school: 'life',
        level: 5,
        slot: 1,
        deck: [
            { key: healCardKey, count: 3 },
            { key: shieldCardKey, count: 3 },
            { key: zeroFireAttack, count: 3 },
        ],
        stats: {},
    };
    const arena = P.createPveBattle({
        dataset,
        player: hero,
        party: [hero, smartAlly],
        monsters: [mob],
        seed: 101,
        openRingAnchor: { x: 720, y: 1760, rx: 168, ry: 96, encounterId: 'fire-scout', ringId: 'player:camp:fire-scout' },
    });
    const allyUnit = arena.sides.near[1];
    allyUnit.pips = { normal: 4, power: 0 };

    // Make the visible choices agree with the real command policy, including
    // a changed hand, a stunned partner and returning to an unrelated arena.
    const saveRescue={zone:'fire',openingJourney:{version:1},quests:{62109:{claimed:true}},
        firebirdRescue:{first:'tracks',phase:'guard',safe:0,methods:[]}};
    const field={...arena,openWorldRing:{encounterId:rescueGoal(saveRescue).guard}};
    const partner={...allyUnit,arenaProfile:{id:'ally_smart'}};
    field.sides={...arena.sides,near:[arena.sides.near[0],partner]};
    const before=structuredClone(partner.hand);
    assert.deepEqual(rescueOrders(saveRescue,field).orders,['focus','shield']);
    assert.deepEqual(partner.hand,before);
    assert.equal(pickOpenRingAllyAction(field,partner,'focus').targetId,arena.sides.far[0].id);
    assert.equal(pickOpenRingAllyAction(field,partner,'shield').key,shieldCardKey);
    partner.stunned=true;
    assert.equal(rescueOrders(saveRescue,field),null);
    assert.equal(rescueOrders(saveRescue,arena),null);

    // 1) Emergency heal when hero <55% HP
    arena.sides.near[0].hp = Math.floor(arena.sides.near[0].maxHp * 0.42);
    arena.sides.far[0].hp = 400;
    const healPick = pickOpenRingAllyAction(arena, allyUnit, null);
    assert.equal(healPick.key, healCardKey);
    assert.equal(healPick.targetId, 'hero');
    assert.equal(diagnoseAllyPlay(arena, allyUnit, healPick), 'emergency_heal');

    // 2) Proactive shield when hero is healthy but enemy has high pips (charged/dangerous)
    arena.sides.near[0].hp = arena.sides.near[0].maxHp;
    arena.sides.near[0].wards = [];
    arena.sides.near[0].absorbs = [];
    arena.sides.far[0].pips = { normal: 4, power: 0 };
    const shieldPick = pickOpenRingAllyAction(arena, allyUnit, null);
    assert.equal(shieldPick.key, shieldCardKey);
    assert.equal(shieldPick.targetId, 'hero');
    assert.equal(diagnoseAllyPlay(arena, allyUnit, shieldPick), 'proactive_shield');

    // 3) Lethal finisher when enemy is <=115 HP and hero is safe
    arena.sides.far[0].pips = { normal: 0, power: 0 };
    arena.sides.far[0].hp = 50;
    const finishPick = pickOpenRingAllyAction(arena, allyUnit, null);
    assert.equal(finishPick.key, zeroFireAttack);
    assert.equal(finishPick.targetId, arena.sides.far[0].id);
    assert.equal(diagnoseAllyPlay(arena, allyUnit, finishPick), 'finisher');

    // 4) Trap etiquette: enemy has a Fire trap & high HP, hero is Fire -> ally must not waste trap with 0-pip attack
    const fireTrapId = Object.keys(resolvedWards).find(id => resolvedWards[id]?.positive === false && ['fire', 'all'].includes(resolvedWards[id]?.school));
    if (fireTrapId) {
        arena.sides.far[0].hp = 450;
        arena.sides.far[0].wards = [{ id: fireTrapId, def: resolvedWards[fireTrapId] }];
        arena.sides.near[0].wards = [{ id: Object.keys(resolvedWards).find(id => resolvedWards[id]?.positive === true), def: { positive: true } }];
        const trapAwarePick = pickOpenRingAllyAction(arena, allyUnit, null);
        assert.notEqual(trapAwarePick.key, zeroFireAttack, 'ally should avoid popping hero school trap with a 0-pip hit');
    }
});

test('companion persona replies, natural intents, WordTree words, stroll cues, and seeded follow trail work cleanly', () => {
    assert.equal(parseCompanionIntent('Let us go fishing at the beach!'), 'fish');
    assert.equal(parseCompanionIntent('一起去钓鱼吧'), 'fish');
    assert.equal(parseCompanionIntent('Teach me a cool English phrase!'), 'learn_phrase');
    assert.equal(parseCompanionIntent('Victory dance time!'), 'jump');
    assert.equal(parseCompanionIntent('再去打下一只怪'), 'hunt');
    assert.equal(parseCompanionIntent('Hello friend'), 'greet');

    const wordsEn = extractPracticedWords('Let us go fishing together!', 'en');
    assert.ok(wordsEn.includes('fishing') && wordsEn.includes('together'));

    const partner = { id: 'comp:1', name: '花音', school: 'life' };
    assert.equal(companionPersona('life').trait, '暖心治愈搭子');
    const memory = { winsTogether: 2, lastMonsterName: '烈火侦察兵' };

    const greeting = buildSquadGreeting({ partner, memory, lang: 'en', won: true });
    assert.match(greeting.text, /2 wins/);
    assert.equal([...greeting.text, ...greeting.hint].some(ch => ch.codePointAt(0) >= 0x1f300), false);

    const fishReply = generateCompanionReply({ partner, input: 'Let us go fishing!', memory, lang: 'en', rng: createRng(7) });
    assert.equal(fishReply.intent, 'fish');
    assert.equal(fishReply.action, 'fish');
    assert.ok(fishReply.words.includes('fish') || fishReply.words.includes('fishing'));
    assert.equal(companionQuickReplies('en').length, 4);

    const phraseReply = generateCompanionReply({ partner, input: 'Teach me a cool phrase!', memory, lang: 'en', rng: createRng(8) });
    assert.equal(phraseReply.intent, 'learn_phrase');
    assert.equal(phraseReply.action, null);
    assert.ok(phraseReply.text.length > 10 && phraseReply.hint.length > 4);

    for (const cue of ['shore', 'ring', 'monster', 'npc', 'idle']) {
        const line = pickAmbientStrollLine({ partner, cue, lang: 'en', rng: createRng(9) });
        assert.ok(line.text && line.hint);
        assert.equal([...line.text, ...line.hint].some(ch => ch.codePointAt(0) >= 0x1f300), false, 'stroll banter must contain zero emojis');
    }

    // Seeded post-battle follow trail places newly recruited companion visibly behind hero immediately
    const w = { zone: 'camp', w: 2000, h: 2000, buildings: [], trees: [], npcs: [], paths: [] };
    const actors = [{ profile: partner, position: { x: 400, y: 400 }, path: [], facing: 0 }];
    stepSocialActors(actors, w, 0.02, { team: [partner.id], leader: { x: 500, y: 500, facing: 2 }, seedTrail: true });
    const dist = Math.hypot(actors[0].position.x - 500, actors[0].position.y - 500);
    assert.ok(dist >= socialTrailGap() - 1 && dist <= socialTrailGap() + 1, 'seeded companion should stand one follow gap behind hero');
});

test('prologue controller skips auto-play when autoPlay is false while marking hidden state cleanly', async () => {
    const ctrl = createPrologueController({
        getContext: () => ({}),
        secondLocaleFor: () => 'en',
        toast: () => {},
        autoPlay: false,
    });
    assert.equal(ctrl.isAutoHidden(), true);
    assert.equal(ctrl.wasOffered(), false);
    const res = await ctrl.runPrologue();
    assert.equal(res, null);
    assert.equal(ctrl.wasOffered(), true);
    assert.equal(ctrl.isRunning(), false);
});

test('first-30-min bonus combo pack and +12% voluntary golden chant enchantment work deterministically', () => {
    for (const school of ['fire', 'ice', 'storm', 'life', 'death']) {
        const bonus = openRingBonusCards(school, dataset.cards, { heroLevel: 1 });
        assert.equal(bonus.length, OPEN_RING_BONUS_PACKS[school].length);
        assert.equal(openRingBonusCards(school, dataset.cards, { heroLevel: 8 }).length, 0);
    }

    const hero = {
        id: 'hero',
        name: '小哈奇',
        school: 'fire',
        level: 1,
        slot: 0,
        deck: [
            { key: 'Fire_SingleAttack_Level0_120_adv', count: 3 },
            { key: 'Fire_SingleAttackWithDOT_Level1', count: 3 },
        ],
        stats: {},
    };
    const mob = chapter.monsters['fire-scout'];
    const anchor = { x: 720, y: 1760, rx: 168, ry: 96, encounterId: 'fire-scout', ringId: 'player:camp:fire-scout' };
    const bNormal = P.createPveBattle({ dataset, player: hero, monsters: [mob], seed: 808, heroLevel: 1, openRingAnchor: anchor });
    const bGold = P.createPveBattle({ dataset, player: hero, monsters: [mob], seed: 808, heroLevel: 1, openRingAnchor: anchor });

    // Starter Lv.1 hand immediately includes the loaned combo/summon cards
    const handKeys = bNormal.sides.near[0].deckSeq.filter((_, i) => bNormal.sides.near[0].deckMap[i] === 1);
    assert.ok(handKeys.includes('Fire_FireDamageBlade'));
    assert.ok(handKeys.includes('Ice_GlobalShield'));
    assert.ok(handKeys.includes('Fire_SingleAttackWithDOT_Level3'));

    // Golden chant enchantment boosts damage by +12% without mutating base dataset card
    const atkSeq = bNormal.sides.near[0].deckSeq.findIndex((k, i) => k === 'Fire_SingleAttack_Level0_120_adv' && bNormal.sides.near[0].deckMap[i] === 1);
    assert.ok(atkSeq >= 0);
    const baseCard = dataset.cards.Fire_SingleAttack_Level0_120_adv;
    const baseMinBefore = baseCard.params.damage_min;
    const boostedCard = applyGoldenEnchantToCard(baseCard, 12);
    assert.equal(baseCard.params.damage_min, baseMinBefore, 'base card must remain immutable');
    assert.ok(boostedCard.params.damage_min > baseMinBefore);

    const chant = cardChantFor(baseCard, { seq: atkSeq, lang: 'en' });
    assert.ok(chant.text && chant.hint && chant.words.length > 0);
    assert.equal([...chant.text, ...chant.hint].some(ch => ch.codePointAt(0) >= 0x1f300), false);

    P.playPveRound(bNormal, { seq: atkSeq, key: 'Fire_SingleAttack_Level0_120_adv', targetId: 'mob0', aiVersion: 1 });
    P.playPveRound(bGold, { seq: atkSeq, key: 'Fire_SingleAttack_Level0_120_adv', targetId: 'mob0', enchantSeq: atkSeq, aiVersion: 1 });
    const normalDmg = bNormal.events.find(e => e.type === 'damage' && e.caster === 'hero')?.amount || 0;
    const goldDmg = bGold.events.find(e => e.type === 'damage' && e.caster === 'hero')?.amount || 0;
    assert.ok(goldDmg > normalDmg, `golden enchanted damage (${goldDmg}) should exceed normal (${normalDmg})`);
    assert.equal(bGold.events.some(e => e.type === 'cast' && e.caster === 'hero' && e.enchanted === true), true);

    // Replay with recorded decision reproduces golden enchanted cast deterministically
    const bReplay = P.createPveBattle({ dataset, player: hero, monsters: [mob], seed: 808, heroLevel: 1, openRingAnchor: anchor });
    bReplay.replaying = true;
    P.playPveRound(bReplay, bGold.lastDecision);
    bReplay.replaying = false;
    assert.equal(bReplay.sides.far[0].hp, bGold.sides.far[0].hp);
});

test('multiplayer playground chatter & welcome invites stay foreign-language first with zero emojis', () => {
    const rng = createRng(42);
    const recent = [];
    const seenDuo = new Set();
    for (let i = 0; i < 4; i++) {
        const duo = pickPlazaDuoBanter({ lang: 'en', recentIds: recent, rng });
        assert.equal(seenDuo.has(duo.id), false);
        seenDuo.add(duo.id);
        assert.match(duo.first.text, /[A-Za-z]/, 'AI duo line 1 must speak English when target=en');
        assert.match(duo.second.text, /[A-Za-z]/, 'AI duo line 2 must speak English when target=en');
        assert.equal([...duo.first.text, ...duo.first.hint, ...duo.second.text, ...duo.second.hint].some(ch => ch.codePointAt(0) >= 0x1f300), false);
    }
    const solo = pickPlazaSoloLine({ school: 'ice', crowd: false, lang: 'en', recentIds: recent, rng });
    assert.match(solo.text, /[A-Za-z]/);
    const crowd = pickPlazaSoloLine({ crowd: true, lang: 'en', recentIds: recent, rng });
    assert.match(crowd.text, /[A-Za-z]/);
    const invite = buildPlazaWelcomeInvite({ partner: { name: '莉莉', school: 'life' }, lang: 'en' });
    assert.match(invite.text, /[A-Za-z]/);
    assert.equal([...invite.text, ...invite.hint].some(ch => ch.codePointAt(0) >= 0x1f300), false);
});

test('unrelated characters overlapping a battle ring relocate cleanly outside as non-overlapping inward-facing spectators', () => {
    const ring = { x: 800, y: 1200, rx: 204, ry: 110 };

    // Disk hit detection including asymmetric bottom head clearance & front tree canopy
    assert.equal(isPointOnRingDisk(ring, { x: 800, y: 1200 }), true);
    assert.equal(isPointOnRingDisk(ring, { x: 860, y: 1140 }), true);
    assert.equal(isPointOnRingDisk(ring, { x: 800, y: 1365 }, { padX: 1.24, padY: 1.34, bottomPadY: 1.66 }), true);
    assert.equal(isPointOnRingDisk(ring, { x: 800, y: 1365 }, { padX: 1.24, padY: 1.34, bottomPadY: 1.34 }), false);
    assert.equal(isPointOnRingDisk(ring, { x: 820, y: 1350 }, { padX: 1.16, padY: 1.24, frontCanopy: 1.52 }), true);
    assert.equal(isPointOnRingDisk(ring, { x: 1150, y: 1200 }), false);

    // Facing direction always points inward toward ring center (0=down, 1=left, 2=right, 3=up)
    assert.equal(spectatorFacingToward({ x: 520, y: 1200 }, ring), 2);
    assert.equal(spectatorFacingToward({ x: 1080, y: 1200 }, ring), 1);
    assert.equal(spectatorFacingToward({ x: 800, y: 1010 }, ring), 0);
    assert.equal(spectatorFacingToward({ x: 800, y: 1410 }, ring), 3);

    // Multiple bystanders standing on top of the ring fan out to distinct outer spots strictly off the disk
    const taken = [];
    const intruders = [
        { x: 820, y: 1180 },
        { x: 785, y: 1210 },
        { x: 850, y: 1150 },
        { x: 740, y: 1230 },
        { x: 810, y: 1190 },
    ];
    for (let i = 0; i < intruders.length; i++) {
        const spot = spectatorSpotOutsideRing(ring, intruders[i], {
            slotIndex: i,
            padX: 1.34,
            padY: 1.44,
            bottomPadY: 1.76,
            taken,
            minSpacing: 56,
        });
        assert.equal(isPointOnRingDisk(ring, spot, { padX: 1.05, padY: 1.05 }), false, `spectator ${i} must stand strictly outside disk`);
        assert.equal(spot.facing, spectatorFacingToward(spot, ring));
        for (const prev of taken) {
            assert.ok(Math.hypot(spot.x - prev.x, spot.y - prev.y) >= 50, 'relocated spectators must not stack on top of each other');
        }
        const petSpot = spectatorPetSpotOutsideRing(ring, spot, { offset: 30, padX: 1.14, padY: 1.24, bottomPadY: 1.48 });
        assert.ok(petSpot, 'spectator pet should find clean spot beside owner outside disk');
        assert.equal(isPointOnRingDisk(ring, petSpot, { padX: 1.05, padY: 1.05 }), false);
        taken.push({ x: spot.x, y: spot.y });
    }

    // Active-battle shoulder mode avoids dead-top (-90deg) and dead-bottom (+90deg) HUD center zones
    const activeRing = { x: 1000, y: 900, rx: 300, ry: 162 };
    const activeTaken = [];
    const bounds = { minX: 640, maxX: 1360, minY: 620, maxY: 1180 };
    for (let i = 0; i < 4; i++) {
        const spot = spectatorSpotOutsideRing(activeRing, { x: 1000 + (i % 2 ? 40 : -40), y: 900 + (i < 2 ? -30 : 30) }, {
            slotIndex: i,
            padX: 1.14,
            padY: 1.24,
            bottomPadY: 1.46,
            avoidTopBottom: true,
            taken: activeTaken,
            minSpacing: 56,
            bounds,
        });
        assert.equal(isPointOnRingDisk(activeRing, spot, { padX: 1.02, padY: 1.02 }), false);
        assert.ok(Math.abs(spot.x - activeRing.x) >= activeRing.rx * 0.5, 'active-battle spectators should stay on left/right shoulders clear of center UI');
        activeTaken.push({ x: spot.x, y: spot.y });
    }

    // canStand predicate prevents relocating an actor out of one ring directly onto a neighboring ring
    const secondRing = { x: 1280, y: 1200, rx: 204, ry: 110 };
    const safeSpot = spectatorSpotOutsideRing(ring, { x: 960, y: 1200 }, {
        padX: 1.34,
        padY: 1.44,
        bottomPadY: 1.76,
        canStand: (x, y) => !isPointOnRingDisk(secondRing, { x, y }, { padX: 1.24, padY: 1.34, bottomPadY: 1.66 }),
    });
    assert.equal(isPointOnRingDisk(ring, safeSpot, { padX: 1.05, padY: 1.05 }), false);
    assert.equal(isPointOnRingDisk(secondRing, safeSpot, { padX: 1.20, padY: 1.30 }), false);
});

test('finished battle ring spots stay clear during respawn cooldown before a new monster/arena reappears', () => {
    const cooldowns = [
        { zone: 'camp', x: 1740, y: 1965, encounterId: 'fire-scout', radius: 380, until: 10000 },
    ];
    // Immediately after combat ends (t=1000): exact spot, nearby spot, and same encounter are blocked
    assert.equal(isRingSpotCoolingDown(cooldowns, { zone: 'camp', x: 1740, y: 1965 }, 1000), true);
    assert.equal(isRingSpotCoolingDown(cooldowns, { zone: 'camp', x: 1820, y: 2020, encounterId: 'ice-scout' }, 1000), true);
    assert.equal(isRingSpotCoolingDown(cooldowns, { zone: 'camp', x: 720, y: 1760, encounterId: 'fire-scout' }, 1000), true);
    // Distant encounters in camp or another zone are unaffected
    assert.equal(isRingSpotCoolingDown(cooldowns, { zone: 'camp', x: 2820, y: 1740, encounterId: 'life-scout' }, 1000), false);
    assert.equal(isRingSpotCoolingDown(cooldowns, { zone: 'town', x: 1740, y: 1965 }, 1000), false);
    // Once respawn cooldown elapses (t=10001): spot is clear to respawn a fresh battle ring
    assert.equal(isRingSpotCoolingDown(cooldowns, { zone: 'camp', x: 1740, y: 1965 }, 10001), false);
    assert.equal(isRingSpotCoolingDown(cooldowns, { zone: 'camp', x: 720, y: 1760, encounterId: 'fire-scout' }, 10001), false);
});

test('AI peers see real player main quest, rotate quest-line battle rings, pace ahead/behind, and invite main-quest boss challenges', () => {
    const content = {
        ...chapter,
        worldMaps: Object.fromEntries(
            Object.entries(chapter.worldMapIndex.islands).map(([id, row]) => [id, readJson(`../${row.file}`)]),
        ),
    };
    // 1. Fresh arrival (quest 63000 available): sees real quest title, 青龙 NPC, fire-scout current, ice-scout ahead, life-scout boss
    const freshSave = A.createAdventure(content, { name: '小哈奇', school: 'fire', starter: 'dragon_green', seed: 101 });
    const campWorld = createWorld('camp', content, freshSave);
    const ctxFresh = resolvePlayerQuestContext(freshSave, content, campWorld);
    assert.equal(ctxFresh.questId, 63000);
    assert.equal(ctxFresh.questTitle, '开启全新魔法之旅');
    assert.equal(ctxFresh.targetNpc?.name, '青龙');
    assert.equal(ctxFresh.currentEncounter?.id, 'fire-scout');
    assert.equal(ctxFresh.aheadEncounter?.id, 'ice-scout');
    assert.equal(ctxFresh.bossEncounter?.id, 'life-scout');

    // 2. Mid-camp quest 63003 (defeat ice-scout): sees behind=fire-scout, current=ice-scout, ahead=storm-scout, boss=life-scout
    const midSave = A.createAdventure(content, { name: '小哈奇', school: 'fire', starter: 'dragon_green', seed: 102 });
    for (const qid of [63000, 63001, 63002]) midSave.quests[qid] = { accepted: true, claimed: true, progress: {} };
    midSave.quests[63003] = { accepted: true, claimed: false, progress: {} };
    const ctxMid = resolvePlayerQuestContext(midSave, content, campWorld);
    assert.equal(ctxMid.questId, 63003);
    assert.equal(ctxMid.hasPendingDefeatGoal, true);
    assert.equal(ctxMid.behindEncounter?.id, 'fire-scout');
    assert.equal(ctxMid.currentEncounter?.id, 'ice-scout');
    assert.equal(ctxMid.aheadEncounter?.id, 'storm-scout');
    assert.equal(ctxMid.bossEncounter?.id, 'life-scout');

    // 3. Final camp exam quest 63013 (63012 claimed): death-scout unlocks as main-quest Boss
    const examSave = A.createAdventure(content, { name: '小哈奇', school: 'fire', starter: 'dragon_green', seed: 103 });
    for (let qid = 63000; qid <= 63012; qid++) examSave.quests[qid] = { accepted: true, claimed: true, progress: {} };
    examSave.quests[63013] = { accepted: true, claimed: false, progress: {} };
    const ctxExam = resolvePlayerQuestContext(examSave, content, campWorld);
    assert.equal(ctxExam.questId, 63013);
    assert.equal(ctxExam.currentEncounter?.id, 'death-scout');
    assert.equal(ctxExam.bossEncounter?.id, 'death-scout');
    assert.equal(ctxExam.bossIsFinalExam, true);

    // 4. Deterministic peer pace spans ahead / same / behind
    const paces = new Set();
    for (let i = 0; i < 24; i++) paces.add(assignPeerQuestPace({ id: `peer_${i}`, name: `伙伴${i}` }, 77));
    assert.ok(paces.has('ahead') && paces.has('same') && paces.has('behind'));

    // 5. Quest-aligned ring anchors & plaza encounter rotate forward instead of grinding one monster
    const eligibleCamp = campWorld.encounters.filter(e => e.id !== 'death-scout');
    const firstPlaza = pickCampPlazaQuestEncounter(eligibleCamp, ctxFresh, []);
    assert.equal(firstPlaza.id, 'fire-scout');
    const nextPlaza = pickCampPlazaQuestEncounter(eligibleCamp, ctxFresh, ['fire-scout']);
    assert.equal(nextPlaza.id, 'ice-scout', 'plaza ring must rotate forward along questline after fire-scout');

    const rings1 = selectQuestAlignedRingAnchors(campWorld, ctxMid, {
        heroPos: midSave.position,
        recentEncounterIds: [],
        eligibleIds: new Set(eligibleCamp.map(e => e.id)),
    });
    assert.equal(rings1.length, 2);
    assert.equal(rings1[0].enc.id, 'ice-scout');
    assert.notEqual(rings1[0].enc.id, rings1[1].enc.id);
    const rings2 = selectQuestAlignedRingAnchors(campWorld, ctxMid, {
        heroPos: midSave.position,
        recentEncounterIds: ['ice-scout'],
        eligibleIds: new Set(eligibleCamp.map(e => e.id)),
    });
    assert.notEqual(rings2[0].enc.id, 'ice-scout', 'anchors should advance to another quest target rather than repeating the same monster');

    // 6. Quest-aware peer bubbles stay English-first + Chinese micro-hint with zero emojis
    for (const slot of ['early_ring', 'late_join', 'boss_invite', 'welcome_quest', 'plaza']) {
        for (const pace of ['ahead', 'same', 'behind']) {
            const line = buildQuestAwarePeerLine({ slot, pace, questCtx: ctxMid, lang: 'en', rng: createRng(17) });
            assert.match(line.text, /[A-Za-z]/, `${slot}/${pace} must speak English`);
            assert.ok(line.hint.length > 3, `${slot}/${pace} must carry Chinese hint`);
            assert.equal([...line.text, ...line.hint].some(ch => ch.codePointAt(0) >= 0x1f300), false);
        }
    }

    // 7. Late drop-in on quest target works even when player already has 1 buddy (Round 2)
    const mockQuestBattle = {
        finished: false,
        turn: 2,
        sides: {
            near: [
                { id: 'hero', hp: 120, maxHp: 120 },
                { id: 'ally1', hp: 120, maxHp: 120, arenaProfile: { id: 'p1' } },
            ],
            far: [{ id: 'mob0', hp: 130, maxHp: 130 }],
        },
    };
    assert.equal(shouldTriggerMidBattleJoin(mockQuestBattle, OPEN_RING_DEFAULTS, { elapsedMs: 1800, isQuestTarget: false }), false);
    assert.equal(shouldTriggerMidBattleJoin(mockQuestBattle, OPEN_RING_DEFAULTS, { elapsedMs: 1800, isQuestTarget: true }), true);

    // 8. Companion chat understands 'boss' & 'quest', exposes live quest chips, and navigates to real boss/quest target
    assert.equal(parseCompanionIntent('Wanna challenge the main quest boss?'), 'boss');
    assert.equal(parseCompanionIntent('要不要一起打主线Boss'), 'boss');
    assert.equal(parseCompanionIntent('What is our main quest?'), 'quest');
    assert.equal(parseCompanionIntent('现在的主线任务是什么'), 'quest');

    const partner = { id: 'ally-ice', name: '雪歌', school: 'ice' };
    const chips = companionQuickReplies('en', ctxMid);
    assert.equal(chips.length, 4);
    assert.match(chips[0].label, /Life Scout/i);
    assert.match(chips[1].hint, /阵营训练（二）/);

    const bossReply = generateCompanionReply({
        partner,
        input: 'Wanna challenge the main quest boss?',
        memory: { winsTogether: 1, lastMonsterName: '烈火侦察兵' },
        lang: 'en',
        rng: createRng(5),
        questCtx: ctxMid,
    });
    assert.equal(bossReply.intent, 'boss');
    assert.equal(bossReply.action, 'boss');
    assert.match(bossReply.text, /Life Scout/i);
    assert.match(bossReply.hint, /生命侦察兵/);

    const questReply = generateCompanionReply({
        partner,
        input: 'What is our main quest?',
        memory: {},
        lang: 'en',
        rng: createRng(5),
        questCtx: ctxMid,
    });
    assert.equal(questReply.intent, 'quest');
    assert.equal(questReply.action, 'quest');
    assert.match(questReply.text, /Ice Scout/i);
    assert.match(questReply.hint, /阵营训练（二）/);

    const greeting = buildSquadGreeting({
        partner,
        memory: { winsTogether: 1, lastMonsterName: '烈火侦察兵' },
        lang: 'en',
        won: true,
        questCtx: ctxFresh,
    });
    assert.match(greeting.text, /Ice Scout/i);

    const bossNav = findNearestWorldActivity(campWorld, freshSave.position, { kind: 'boss', questCtx: ctxFresh });
    assert.equal(bossNav?.kind, 'encounter');
    assert.equal(bossNav?.encounter?.id, 'life-scout');

    const questNpcNav = findNearestWorldActivity(campWorld, freshSave.position, { kind: 'quest', questCtx: ctxFresh });
    assert.equal(questNpcNav?.kind, 'npc');
    assert.equal(questNpcNav?.npc?.name, '青龙');

    const questMobNav = findNearestWorldActivity(campWorld, midSave.position, { kind: 'quest', questCtx: ctxMid });
    assert.equal(questMobNav?.kind, 'encounter');
    assert.equal(questMobNav?.encounter?.id, 'ice-scout');
});

test('AI dialogue stays natural and kid-like with distinct vibes and zero bot/tutorial clichés', () => {
    const content = {
        ...chapter,
        worldMaps: Object.fromEntries(
            Object.entries(chapter.worldMapIndex.islands).map(([id, row]) => [id, readJson(`../${row.file}`)]),
        ),
    };
    const save = A.createAdventure(content, { name: '小哈奇', school: 'fire', starter: 'dragon_green', seed: 202 });
    const campWorld = createWorld('camp', content, save);
    const questCtx = resolvePlayerQuestContext(save, content, campWorld);

    // Distinct deterministic kid-player vibes across roster
    const vibes = new Set();
    for (let i = 0; i < 16; i++) vibes.add(assignPeerVibe({ id: `kid_${i}`, name: `伙伴${i}` }, 99));
    assert.deepEqual([...vibes].sort(), ['chill', 'hyped', 'joker', 'shy']);

    // Casual kid chat intents parse naturally
    assert.equal(parseCompanionIntent('im kinda bored lol'), 'bored');
    assert.equal(parseCompanionIntent('im scared is it hard?'), 'scared');
    assert.equal(parseCompanionIntent('haha'), 'laugh');

    const botPatterns = [/—/, /\bCaptain\b/i, /\bLet us\b/i, /Good news!/i, /Step into any open ring/i, /Tell me "boss"/i, /Twelve percent/i];
    const assertHuman = (line, label) => {
        for (const re of botPatterns) {
            assert.equal(re.test(line), false, `${label} should avoid bot/tutorial phrasing (${re}): "${line}"`);
        }
    };

    for (const vibe of ['hyped', 'chill', 'shy', 'joker']) {
        for (const slot of ['early_ring', 'late_join', 'boss_invite', 'welcome_quest', 'plaza']) {
            const out = buildQuestAwarePeerLine({ slot, pace: 'ahead', vibe, questCtx, lang: 'en', rng: createRng(11) });
            assertHuman(out.text, `${slot}/${vibe}`);
        }
    }
    for (const [slot, rows] of Object.entries(dialogueBank.en)) {
        for (const row of rows) assertHuman(row.text, `dialogueBank.en.${slot}.${row.id}`);
    }
    const partner = { id: 'kid_boss', name: '露娜', school: 'ice' };
    for (const msg of ['Wanna fight Life Scout?', 'What quest are you on?', 'im bored', 'haha', 'hi', 'Let us go fishing']) {
        const rep = generateCompanionReply({ partner, input: msg, memory: { winsTogether: 1, lastMonsterName: '烈火侦察兵' }, lang: 'en', rng: createRng(13), questCtx });
        assertHuman(rep.text, `companionReply(${msg})`);
    }
});

test('walking through a plaza ring on an errand never auto-joins until a fresh walk-in', () => {
    const content = {
        ...chapter,
        worldMaps: Object.fromEntries(
            Object.entries(chapter.worldMapIndex.islands).map(([id, row]) => [id, readJson(`../${row.file}`)]),
        ),
    };
    const save = A.createAdventure(content, { name: '小哈奇', school: 'fire', starter: 'dragon_green', seed: 303 });
    const world = createWorld('camp', content, save);
    const profiles = [makeProfile('a', '青芽', 'life', 3), makeProfile('b', '赤羽', 'fire', 3)];
    const entered = [];
    const ctrl = createOpenRingController({
        getContext: () => ({ stage: 'world', world, save, assets: { dataset, content } }),
        islandSocial: () => ({ actors: [], team: [], extraCompanions: () => profiles }),
        localPlay: () => ({ active: false }),
        onEnterAmbientRing: ring => entered.push(ring.id),
    });
    ctrl.tick(1000, 0.01, { deferWalkIn: true });
    const ring = ctrl.renderRingsForFrame().find(r => r.joinable);
    assert.ok(ring);
    save.position = { x: ring.x, y: ring.y };
    ctrl.tick(1020, 0.02, { deferWalkIn: true });
    ctrl.tick(1040, 0.02);
    assert.deepEqual(entered, []);
    save.position = { x: ring.x + 340, y: ring.y };
    ctrl.tick(1060, 0.02);
    save.position = { x: ring.x, y: ring.y };
    ctrl.tick(1080, 0.02);
    assert.deepEqual(entered, [ring.id]);
});

test('non-party AI players pick real island errands or reasonable AFK landmarks strictly clear of battle rings', () => {
    const content = {
        ...chapter,
        worldMaps: Object.fromEntries(
            Object.entries(chapter.worldMapIndex.islands).map(([id, row]) => [id, readJson(`../${row.file}`)]),
        ),
    };
    const save = A.createAdventure(content, { name: '小哈奇', school: 'fire', starter: 'dragon_green', seed: 303 });
    const campWorld = createWorld('camp', content, save);
    const questCtx = resolvePlayerQuestContext(save, content, campWorld);
    const plazaRing = { x: 1740, y: 1965, rx: 204, ry: 110, battle: { finished: false } };
    const scoutRing = { x: 720, y: 1760, rx: 204, ry: 110, battle: { finished: false } };
    const rings = [plazaRing, scoutRing];

    // 1. Deterministic split between active players (~70%) and reasonable AFK players (~30%)
    const roles = new Set();
    for (let i = 0; i < 20; i++) roles.add(assignWorldPlayerRole({ id: `p_${i}` }, 42));
    assert.deepEqual([...roles].sort(), ['active', 'afk']);

    // 2. Reasonable AFK spots live at real landmarks (plaza, cabin/tent porch, NPC front, portal) & never beside battle rings
    const afkSpots = collectReasonableAfkSpots(campWorld, { rings });
    assert.ok(afkSpots.length >= 6, 'camp should offer multiple believable AFK spots');
    const afkKinds = new Set(afkSpots.map(s => s.kind));
    assert.ok(afkKinds.has('afk_plaza') && afkKinds.has('afk_porch') && afkKinds.has('afk_npc'));
    for (const spot of afkSpots) {
        assert.equal(isClearOfRings(spot, rings), true, `AFK spot (${spot.kind} ${spot.label}) must stay well outside battle rings`);
    }

    // 3. Active errand spots cover real human tasks (visiting NPCs, porches, plaza, shore) & never loiter beside rings
    const errandSpots = collectActiveErrandSpots(campWorld, { rings, questCtx });
    assert.ok(errandSpots.length >= 8);
    assert.ok(errandSpots.some(s => s.kind === 'npc_visit'));
    for (const spot of errandSpots) {
        assert.equal(isClearOfRings(spot, rings), true, `errand spot (${spot.kind}) must stay clear of battle rings`);
    }

    // 4. pickNextHumanRoutine yields calm AFK dwell (20-38s) vs active errand hops (2-8s) clear of rings
    const afkPick = pickNextHumanRoutine({
        actor: { profile: { id: 'p_afk' }, position: { x: 1720, y: 1700 } },
        world: campWorld,
        rings,
        questCtx,
        heroPos: save.position,
        preferNearHero: true,
        rng: createRng(15),
        role: 'afk',
    });
    assert.ok(afkPick && afkPick.afk === true && afkPick.dwellSec >= 20);
    assert.equal(isClearOfRings(afkPick, rings), true);

    const activePick = pickNextHumanRoutine({
        actor: { profile: { id: 'p_act' }, position: { x: 1720, y: 1700 } },
        world: campWorld,
        rings,
        questCtx,
        heroPos: save.position,
        preferNearHero: true,
        rng: createRng(16),
        role: 'active',
    });
    assert.ok(activePick && activePick.afk === false && activePick.dwellSec < 10);
    assert.equal(isClearOfRings(activePick, rings), true);
    assert.ok(Math.hypot(activePick.x - 1720, activePick.y - 1700) >= 130, 'active player should pick a real walk destination');

    // 5. pathAvoidsRings catches paths cutting across a live ring and passes clear routes
    assert.equal(pathAvoidsRings([{ x: 1500, y: 1965 }, { x: 1980, y: 1965 }], rings), false);
    assert.equal(pathAvoidsRings([{ x: 1240, y: 1700 }, { x: 1720, y: 1460 }], rings), true);

    // 6. computeSafeDispersalSpots separates post-battle co-fighters cleanly away from hero and each other
    const heroExitPos = { x: 1740, y: 2050 };
    const dispersal = computeSafeDispersalSpots(campWorld, plazaRing, heroExitPos, 3, { rng: createRng(7) });
    assert.equal(dispersal.length, 3);
    for (let i = 0; i < dispersal.length; i++) {
        assert.ok(Math.hypot(dispersal[i].x - heroExitPos.x, dispersal[i].y - heroExitPos.y) >= 90, 'co-fighter must disperse clear of hero');
        for (let j = i + 1; j < dispersal.length; j++) {
            assert.ok(Math.hypot(dispersal[i].x - dispersal[j].x, dispersal[i].y - dispersal[j].y) >= 90, 'co-fighters must separate from each other');
        }
    }

    // 7. onBattleExit NEVER auto-recruits non-team ring co-fighters into a follow line; only explicit teaming adds to squad
    const pA = makeProfile('comp:a', '青芽', 'life', 3);
    const pB = makeProfile('comp:b', '赤羽', 'fire', 3);
    const recruited = [];
    const dispersed = [];
    const dismissed = [];
    const mockSocial = {
        actors: [],
        team: [],
        state: () => ({ roster: [pA, pB] }),
        extraCompanions: () => [pA, pB],
        recruitCompanion: p => { recruited.push(p.id); mockSocial.team.push(p); return true; },
        placeIndependentActor: (p, pos, facing) => { dispersed.push({ id: p.id, pos, facing }); return { profile: p, position: pos, facing, inParty: false }; },
        dismissCompanion: id => { dismissed.push(id); mockSocial.team = mockSocial.team.filter(m => m.id !== id); return true; },
        playPairedAction: () => true,
    };
    const ctrl = createOpenRingController({
        getContext: () => ({
            stage: 'world',
            world: campWorld,
            save: { ...save, position: heroExitPos },
            assets: { dataset, content },
            renderer: { setBattleRingCamera: () => {} },
        }),
        islandSocial: () => mockSocial,
        localPlay: () => ({ active: false }),
    });
    const fakeBattle = {
        seed: 555,
        openWorldRing: { x: 1740, y: 1965, rx: 204, ry: 110, encounterId: 'fire-scout' },
        monsterTemplates: [{ name: '烈火侦察兵' }],
        sides: {
            near: [
                { id: 'hero', school: 'fire' },
                { id: 'ally1', school: 'life', arenaProfile: pA },
                { id: 'ally2', school: 'fire', arenaProfile: pB },
            ],
            far: [{ id: 'mob0', hp: 0 }],
        },
    };
    ctrl.onBattleExit(fakeBattle, { won: true });
    assert.equal(recruited.length, 0, 'battle-ring co-fighters must NOT be auto-recruited into follow team');
    assert.equal(ctrl.squadCount, 0, 'squadCount must stay 0 unless hero explicitly teamed');
    assert.equal(dispersed.length, 2, 'both co-fighters should disperse independently around safe arena area');
    assert.ok(Math.hypot(dispersed[0].pos.x - dispersed[1].pos.x, dispersed[0].pos.y - dispersed[1].pos.y) >= 90);
    // Optional post-battle invite is offered, and ONLY clicking accept (explicit team) recruits that 1 buddy
    const invite = ctrl.welcomeInviteUiModel();
    assert.equal(invite?.partner?.id, pA.id);
    assert.equal(ctrl.acceptWelcomeInvite(), true);
    assert.equal(ctrl.squadCount, 1);
    assert.deepEqual(recruited, [pA.id]);
    // Explicit leave disbands cleanly back to solo
    assert.equal(ctrl.runCompanionActivity('leave'), true);
    assert.equal(ctrl.squadCount, 0);
    assert.deepEqual(dismissed, [pA.id]);
});

test('开局首帧邀请场内伙伴，入队后不强加路人，离队后可独自继续', () => {
    const { content, dataset: fullDataset } = installExpansion(...[
        'adventure/chapter.json', 'adventure/combat.json', 'adventure/pets.json',
        'adventure/shop-candidates.json', 'kids/cards.json', 'kids/charms.json',
    ].map(file => readJson('../data/' + file)));
    content.worldMaps = { camp: readJson('../data/adventure/maps/camp.json') };
    const save = A.createAdventure(content, { school: 'fire', starter: 'dragon_green', seed: 303 });
    save.openingJourney = { version: 1, phase: 'offer' };
    const world = createWorld('camp', content, save);
    const scout = world.encounters.find(e => e.id === 'fire-scout');
    const partner = makeProfile('comp:partner', '青芽', 'life', 1, fullDataset);
    const passerby = makeProfile('comp:passerby', '小霜', 'ice', 1, fullDataset);
    const extras = ['fire', 'storm', 'ice', 'life'].map((school, i) =>
        makeProfile('extra:' + i, '切磋伙伴' + i, school, 1, fullDataset));
    const social = {
        actors: [{ profile: partner, position: { ...save.position }, path: [] }],
        state: () => ({ roster: [partner, passerby] }),
        team: [],
        extraCompanions: () => extras,
        recruitCompanion(p) { this.team.push(p); },
        dismissCompanion(id) { this.team = this.team.filter(p => p.id !== id); },
    };
    const effects = { cards: {}, bases: {}, timeline: { impact: .5 } };
    const ctx = { stage: 'world', world, save, assets: { dataset: fullDataset, content, effects } };
    const ctrl = createOpenRingController({
        getContext: () => ctx, islandSocial: () => social, localPlay: () => ({ active: false }),
    });
    const start = performance.now() + 1;
    ctrl.tick(start, .01, { deferWalkIn: true });
    assert.ok(ctrl.guidingFirstTeam);
    assert.deepEqual(ctrl.openingParty(), { id: partner.id, name: partner.name, joined: false });
    assert.deepEqual(ctrl.prepareEncounterOptions(scout).openRingAllies, []);
    assert.equal(ctrl.acceptWelcomeInvite(), true);
    assert.equal(ctrl.openingParty().joined, true);
    const options = ctrl.prepareEncounterOptions(scout);
    assert.deepEqual(options.openRingAllies.map(u => u.arenaProfile.id), [partner.id]);

    const { checkpoint } = A.beginEncounter(save, content, scout.id, options);
    const battle = P.restorePveBattle(fullDataset, content, checkpoint);
    Object.assign(ctx, { stage: 'battle', battle });
    ctrl.onBattleEntered(battle);
    assert.equal(battle.openingCooperationVersion, 1);
    assert.equal(battle.sides.near[1].arenaProfile.id, partner.id);
    const pass = () => ctrl.decorateRoundDecision(battle, { pass: true, aiVersion: 1 });
    P.playPveRound(battle, pass());
    ctrl.tick(start + 1000, .01);
    ctrl.tick(start + 4000, .01);
    assert.ok(shouldTriggerMidBattleJoin(battle, OPEN_RING_DEFAULTS, { elapsedMs: 3000, isQuestTarget: true }));
    assert.equal(pass().joiningAllies, undefined);
    assert.equal(ctrl.requestAllyDropIn(battle), true);
    assert.deepEqual(pass().joiningAllies.map(u => u.arenaProfile.id), [passerby.id]);

    A.applyAction(save, content, { type: 'retreat' });
    Object.assign(ctx, { stage: 'world', battle: null });
    ctrl.onBattleExit(battle, { retreated: true });
    // A second agreement on the walk to the ice scout replaces the first.
    const ice = world.encounters.find(e => e.id === 'ice-scout');
    const iceSave = structuredClone(save);
    iceSave.openingJourney = { version:1, phase:'showcase' };
    ctx.save = iceSave;
    const opening = A.beginEncounter(iceSave, content, ice.id, ctrl.prepareEncounterOptions(ice));
    const iceBattle = P.restorePveBattle(fullDataset, content, opening.checkpoint);
    const buddyId = iceBattle.sides.near.find(u=>u.arenaProfile?.id===partner.id).id;
    const plan = (...orders) => {
        for(const order of orders) ctrl.planOpeningTurn(partner.id,order);
        ctrl.onBattleEntered(iceBattle);
    };
    plan('shield');
    assert.deepEqual(ctrl.decorateRoundDecision(iceBattle,{pass:true}).squadIntent,{intent:'shield',allyId:buddyId});
    plan('shield','follow');
    const targetId = iceBattle.sides.far[0].id;
    assert.deepEqual(ctrl.decorateRoundDecision(iceBattle,{targetId}).squadIntent,{intent:'focus',allyId:buddyId,targetId});
    plan('follow');
    assert.equal(ctrl.decorateRoundDecision(iceBattle,{pass:true,targetId}).squadIntent,undefined);
    plan('follow');
    assert.equal(ctrl.decorateRoundDecision(iceBattle,{targetId:'hero'}).squadIntent,undefined);
    ctx.save = save;
    assert.equal(ctrl.runCompanionActivity('leave'), true);
    assert.equal(ctrl.openingParty(), null);
    assert.deepEqual(ctrl.prepareEncounterOptions(scout).openRingAllies, []);
    const [x, y] = content.worldMaps.camp.npcPositions[36211];
    save.position = { x, y };
    A.applyAction(save, content, { type: 'opening-journey', step: 'accept' });
    assert.equal(save.openingJourney.phase, 'guide');

    const solo = A.beginEncounter(save, content, scout.id, ctrl.prepareEncounterOptions(scout));
    ctx.battle = P.restorePveBattle(fullDataset, content, solo.checkpoint);
    ctx.stage = 'battle';
    ctrl.onBattleEntered(ctx.battle);
    assert.equal(ctx.battle.sides.near.length, 1);
    const now = performance.now() + 3000;
    ctrl.tick(now, .01);
    assert.ok(shouldTriggerMidBattleJoin(ctx.battle, OPEN_RING_DEFAULTS, { elapsedMs: 3000 }));
    assert.equal(ctrl.decorateRoundDecision(ctx.battle, { pass: true, aiVersion: 1 }).joiningAllies, undefined);
});

test('帮一回合沿用场内切磋，点牌没有新遭遇、奖励或练习计数',()=>{
    const content={...chapter,worldMaps:Object.fromEntries(Object.entries(chapter.worldMapIndex.islands)
        .map(([id,row])=>[id,readJson('../'+row.file)]))};
    const save=A.createAdventure(content,{name:'小哈奇',school:'fire',starter:'dragon_green',seed:303});
    const world=createWorld('camp',content,save);
    const profiles=[makeProfile('a','青芽','life',3),makeProfile('b','赤羽','fire',3)];
    const ctrl=createOpenRingController({
        getContext:()=>({stage:'world',world,save,assets:{dataset,content,effects:{cards:{},bases:{},timeline:{impact:.5}}}}),
        islandSocial:()=>({actors:[],team:[],extraCompanions:()=>profiles}),
        localPlay:()=>({active:false}),
        onEnterAmbientRing:()=>assert.fail('重新开战'),
        onPracticeWords:()=>assert.fail('错误练习记录'),
    });
    ctrl.tick(1000,.01,{deferWalkIn:true});
    const ring=ctrl.renderRingsForFrame().find(r=>r.joinable);
    save.position={x:ring.x,y:ring.y-180};
    ctrl.tick(1100,.01);
    const before=structuredClone(save),battle=ring.battle;
    const model=ctrl.spectateUiModel();
    assert.equal(model.ringId,ring.id);
    ctrl.helpSpectated(model,'ask');
    const menu=ctrl.spectateUiModel();
    assert.ok(menu.options.length);
    ctrl.helpSpectated(menu,1);
    const pick=ring.help.choice;
    ctrl.tick(2100,.02);
    assert.equal(ring.picking.leadPick.key,pick.key);
    ctrl.tick(ring.picking.resolveAt+1,.02);
    assert.equal(ring.battle,battle);
    assert.equal(battle.completedDecisions,1);
    assert.equal(battle.lastDecision.key,pick.key);
    assert.equal(battle.lastDecision.targetId,pick.targetId);
    assert.deepEqual(before,save);
});

test('四语战术口令可按原句指挥，AI 应答同语种，缺少的闲聊沿用原配音',()=>{
    for(const [target,lang,voiceLocale] of [['JA-jp','ja','ja-JP'],['ko-KR','ko','ko-KR'],['ZH-cn','zh','zh-CN'],['en','en','en-US'],['fr','en','en-US']]){
        assert.deepEqual(resolveOpenRingLanguage({languageLearning:{target}}),{lang,voiceLocale});
        for(const cmd of OPEN_RING_COMMANDS){
            assert.equal(parseOpenRingCommand(cmd[lang].replace(/[！!,、 ]/g,''))?.id,cmd.id);
            const reply=pickRingLine(dialogueBank,{lang,slot:'command_ack',tag:cmd.intent});
            assert.equal(reply.voiceLocale,voiceLocale);
            assert.ok(reply.id.startsWith(lang+'_ca_'));
            assert.ok(reply.text && reply.hint);
        }
        const ambient=pickRingLine(dialogueBank,{lang,slot:'ambient_cast'});
        assert.equal(ambient.voiceLocale,lang==='zh'?'zh-CN':'en-US');
    }
});

test('完整口令才记目标词，点选和其他语种不记，口令词在对应词典可查',async()=>{
    const {buildWordIndex,parseWordLexicon,canonicalWord}=await import('../js/word_lexicon_core.js');
    const battle={seed:888,turn:1,openWorldRing:{},sides:{near:[{id:'hero',hp:100}]}};
    for(const lang of ['en','zh','ja','ko']){
        const tree=buildWordIndex(parseWordLexicon(fs.readFileSync(new URL('../data/adventure/locale/word_'+lang+'.txt',import.meta.url),'utf8'),lang));
        const practice=[];
        const ctrl=createOpenRingController({
            getContext:()=>({battle,stage:'battle',save:{languageLearning:{target:lang}}}),
            onPracticeWords:(...args)=>practice.push(args),
        });
        for(const cmd of OPEN_RING_COMMANDS){
            const count=practice.length;
            assert.ok(ctrl.sendTacticalCommand(cmd.id));
            assert.equal(ctrl.battleCanvasOverlay().bubbles.at(-1).text,cmd[lang]);
            assert.ok(ctrl.sendTacticalCommand(cmd[lang==='ja'?'ko':'ja'],{input:'voice'}));
            assert.equal(practice.length,count);
            assert.ok(ctrl.sendTacticalCommand(cmd[lang],{input:'voice'}));
            assert.equal(practice.length,count+1);
            const [words,language,input]=practice.at(-1);
            assert.equal(language,lang);
            assert.equal(input,'speech');
            assert.equal(words.length,1);
            assert.ok(cmd[lang].toLowerCase().includes(words[0]));
            assert.ok(canonicalWord(tree,words[0]),words[0]);
        }
    }
});

test('取消、过期或重复的语音回调不能改变新战术，也不能多记一次练习',()=>{
    const battle={seed:11,turn:1,openWorldRing:{},sides:{near:[{id:'hero'}]}};
    const save={languageLearning:{target:'ko'}};
    const practice=[];
    const ctrl=createOpenRingController({getContext:()=>({battle,stage:'battle',save}),onPracticeWords:(...args)=>practice.push(args)});
    const old=globalThis.window;
    let mic;
    globalThis.window={SpeechRecognition:class{
        start(){mic=this;}
        abort(){}
        say(...texts){this.onresult({results:[texts.map(transcript=>({transcript}))]});}
    }};
    try{
        ctrl.toggleVoiceCommand();
        assert.equal(mic.lang,'ko-KR');
        const cancelled=mic;
        ctrl.stopVoice();
        ctrl.toggleVoiceCommand();
        cancelled.say('같이 공격!');
        assert.ok(ctrl.battleUiModel(battle).listening);
        battle.turn++;
        mic.say('지켜 줘!');
        ctrl.toggleVoiceCommand();
        save.languageLearning.target='ja';
        mic.say('같이 공격!');
        assert.equal(ctrl.battleUiModel(battle).activeIntent,null);
        assert.equal(practice.length,0);
        ctrl.toggleVoiceCommand();
        assert.equal(mic.lang,'ja-JP');
        mic.say('守って','一緒に攻撃！');
        mic.say('一緒に攻撃！');
        assert.equal(ctrl.battleUiModel(battle).activeIntent,'shield');
        assert.equal(practice.length,1);
        assert.deepEqual(practice[0][0],['守って']);
    }finally{
        if(old===undefined)delete globalThis.window;
        else globalThis.window=old;
    }
});

test('日语韩语求援、出牌反应和伙伴战术短评都覆盖实际触发的意图',()=>{
    for(const lang of ['ja','ko'])for(const slot of ['turn_signal','cast_reaction','smart_play']){
        const tags=rows=>new Set(rows.map(r=>r.tag));
        assert.deepEqual(tags(dialogueBank[lang][slot]),tags(dialogueBank.en[slot]));
        for(const tag of tags(dialogueBank.en[slot])){
            const line=pickRingLine(dialogueBank,{lang,slot,tag});
            assert.ok(line.id.startsWith(lang+'_'));
            assert.match(line.text,lang==='ja'?/[ぁ-んァ-ン]/:/[가-힣]/);
            assert.ok(line.hint);
        }
    }
});

async function commandScene(t, seed, target) {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: () => dialogueBank }));
    const ally = { id: 'ally', school: 'ice', hp: 100, arenaProfile: { id: 'buddy' } };
    const battle = {
        seed, turn: 1, openWorldRing: {}, unitsById: { ally },
        sides: { near: [{ id: 'hero', hp: 100 }, ally] },
    };
    const ctx = { stage: 'world', save: { seed, languageLearning: { target } }, world: { encounters: [] } };
    const ctrl = createOpenRingController({ getContext: () => ctx });
    ctrl.tick(0, 0);
    await new Promise(resolve => setImmediate(resolve));
    Object.assign(ctx, { stage: 'battle', battle });
    const replies = () => ctrl.battleCanvasOverlay().bubbles.filter(b => b.unitId === ally.id).map(b => b.text);
    return { ctrl, battle, replies };
}

for (const [seed, lang, first, last, answer] of [
    [444023790, 'ja', 'shield', 'focus', '同じ敵を狙うよ！'],
    [760183627, 'ko', 'focus', 'shield', '내가 지켜 줄게!'],
]) {
    test('快速改口令只回应末句，旧应答不能覆盖新战术 ' + lang, async t => {
        const { ctrl, battle, replies } = await commandScene(t, seed, lang);
        ctrl.sendTacticalCommand(first);
        t.mock.timers.tick(152);
        ctrl.sendTacticalCommand(last);
        t.mock.timers.tick(600);
        assert.deepEqual(replies(), [answer]);
        t.mock.timers.tick(300);
        assert.deepEqual(replies(), [answer]);
        assert.equal(ctrl.decorateRoundDecision(battle, { pass: true }).squadIntent.intent, last);
    });
}

test('已说出口的旧应答立即收起，随后夸奖只换应答，保留刚改的战术', async t => {
    const { ctrl, battle, replies } = await commandScene(t, 19, 'ja');
    ctrl.sendTacticalCommand('focus');
    t.mock.timers.tick(900);
    assert.deepEqual(replies(), ['同じ敵を狙うよ！']);
    ctrl.sendTacticalCommand('shield');
    assert.deepEqual(replies(), []);
    t.mock.timers.tick(70);
    ctrl.sendTacticalCommand('cheer');
    t.mock.timers.tick(1000);
    assert.deepEqual(replies(), ['ありがとう！']);
    assert.equal(ctrl.decorateRoundDecision(battle, { pass: true }).squadIntent.intent, 'shield');
});

test('回合结束或同一场战斗重新入场，不补说已经过期的指令', async t => {
    const { ctrl, battle, replies } = await commandScene(t, 19, 'ko');
    ctrl.sendTacticalCommand('shield');
    battle.turn++;
    t.mock.timers.tick(900);
    assert.deepEqual(replies(), []);
    ctrl.sendTacticalCommand('focus');
    ctrl.onBattleEntered(battle);
    const opening = replies();
    t.mock.timers.tick(900);
    assert.deepEqual(replies(), opening);
});
