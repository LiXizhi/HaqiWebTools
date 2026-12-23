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
    isSingleTargetShield,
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
    plazaQuestReply,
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

for (const phase of ['typing', 'answered']) {
    test(`伙伴${phase === 'typing' ? '输入中' : '已答应'}时改约，顶部按钮和短句只执行最后一项`, t => {
        t.mock.timers.enable({apis:['setTimeout']});
        const content = {
            ...chapter,
            worldMaps: Object.fromEntries(
                Object.entries(chapter.worldMapIndex.islands).map(([id, row]) => [id, readJson(`../${row.file}`)]),
            ),
        };
        const save = A.createAdventure(content, { name: '南风', school: 'fire', starter: 'dragon_green', seed: 303 });
        save.languageLearning = {native:'zh-CN', target:'ja'};
        const world = createWorld('camp', content, save);
        const partner = makeProfile('leaf', '小葵', 'life', 3);
        const trips = [];
        const ctrl = createOpenRingController({
            getContext: () => ({ stage:'world', world, save, assets:{ dataset, content } }),
            islandSocial: () => ({ actors:[], team:[partner], playPairedAction:(_id, action) => trips.push(action) }),
            walkTo: target => trips.push(target.id),
            goFishing: () => trips.push('fish'),
            visitHome: () => trips.push('home'),
        });
        const invite = text => {
            ctrl.toggleCompanionChat(true);
            ctrl.sendCompanionChat(text, {input:'read'});
            if (phase === 'answered') t.mock.timers.tick(1350);
            assert.equal(!!ctrl.companionUiModel().typingName, phase === 'typing');
        };
        const settle = () => {
            t.mock.timers.tick(1500);
            t.mock.timers.tick(750);
        };
        invite('釣りに行く？');
        ctrl.runCompanionActivity('boss');
        assert.equal(ctrl.companionUiModel().typingName, '');
        settle();
        assert.deepEqual(trips, ['life-scout']);
        assert.match(ctrl.worldBubbles.at(-1).text, /守る/);
        invite('ボスに挑む？');
        ctrl.runCompanionActivity('fish');
        settle();
        assert.deepEqual(trips, ['life-scout', 'fish']);
        assert.match(ctrl.worldBubbles.at(-1).text, /釣れ/);
        invite('釣りに行く？');
        ctrl.sendCompanionChat('ボスに挑む？', {input:'read'});
        settle();
        assert.deepEqual(trips, ['life-scout', 'fish', 'life-scout']);
        invite('一緒にジャンプ！');
        ctrl.runCompanionActivity('home');
        settle();
        assert.deepEqual(trips, ['life-scout', 'fish', 'life-scout', 'home']);
    });
}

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

function watchCampRing(seed=303,languageLearning=null,social={}){
    const content={...chapter,worldMaps:Object.fromEntries(Object.entries(chapter.worldMapIndex.islands)
        .map(([id,row])=>[id,readJson('../'+row.file)]))};
    const save=A.createAdventure(content,{name:'小哈奇',school:'fire',starter:'dragon_green',seed});
    if(languageLearning) save.languageLearning=languageLearning;
    const world=createWorld('camp',content,save);
    const profiles=[makeProfile('a','青芽','life',3),makeProfile('b','赤羽','fire',3)];
    const effects=readJson('../data/adventure/spell-effects.json');
    const ctx={stage:'world',world,save,assets:{dataset,content,effects}};
    const ctrl=createOpenRingController({
        getContext:()=>ctx,
        islandSocial:()=>({actors:[],team:[],extraCompanions:()=>profiles,...social}),
        localPlay:()=>({active:false}),
        onEnterAmbientRing:()=>assert.fail('重新开战'),
        onPracticeWords:()=>assert.fail('错误练习记录'),
    });
    ctrl.tick(1000,.01,{deferWalkIn:true});
    const ring=ctrl.renderRingsForFrame().find(r=>r.joinable);
    save.position={x:ring.x,y:ring.y-180};
    ctrl.tick(1100,.01);
    return {ctrl,ring,save,ctx};
}

test('散步邀请六种场景始终按同一语义搭配正文、母语和语音',()=>{
    const voices={zh:'zh-CN',en:'en-US',ja:'ja-JP',ko:'ko-KR'};
    const scripts={zh:/[\p{Script=Han}]/u,en:/[a-z]/i,ja:/[ぁ-んァ-ン]/,ko:/[가-힣]/};
    const context={bossName:'烈火侦察兵',bossEn:'Fire Scout',currentMonsterName:'寒冰侦察兵',
        currentMonsterEn:'Ice Scout',targetNpc:{name:'青龙'}};
    for(const cue of ['ring','shore','monster','npc','quest_boss','idle']){
        for(const questCtx of [context,null]) for(const draw of [0,.55,.99]){
            const line=(lang,native)=>pickAmbientStrollLine({cue,questCtx,lang,native,rng:{float:()=>draw}});
            for(const lang of Object.keys(voices)) for(const native of Object.keys(voices)){
                if(lang===native) continue;
                const {text,hint,voiceLocale}=line(lang,native);
                assert.equal(voiceLocale,voices[lang]);
                assert.match(text,scripts[lang],cue);
                assert.match(hint,scripts[native],cue);
                assert.equal(hint,line(native,lang).text,cue);
                if(lang==='en') assert.doesNotMatch(text,/[\p{Script=Han}]/u);
                if(cue==='ring') assert.doesNotMatch(text,/Ice Scout|寒冰侦察兵/,'不能把任务目标当成场内对手');
            }
        }
    }
});

function watchWithCompanion(t) {
    t.mock.timers.enable({apis:['setTimeout']});
    let now=15000;
    t.mock.method(performance,'now',()=>now);
    const companion=makeProfile('companion','远帆','ice',3);
    const actions=[];
    const social={team:[companion],actors:[],playPairedAction:(id,kind)=>actions.push([id,kind])};
    const state=watchCampRing(303,{target:'en',native:'ja'},social);
    social.actors.push({profile:companion,position:{...state.save.position},inParty:true});
    const tick=ms=>{now=ms;state.ctrl.tick(ms,.01);};
    tick(now);
    const invite=()=>state.ctrl.worldBubbles.find(b=>b.partnerId===companion.id);
    return {...state,actions,tick,invite,social};
}

test('随行伙伴在观战时署名约喝彩，换语言不改变邀请人和读完时限，点按后一起鼓掌',t=>{
    const {ctrl,ring,save,tick,actions,invite}=watchWithCompanion(t);
    const first=invite();
    assert.equal(first.text,'Cheer with me?');
    assert.equal(first.hint,'一緒に応援しない？');
    assert.equal(first.speakerName,'远帆');
    assert.equal(first.until,19400);
    for(const [target,native,text,hint] of [
        ['ko','ja','같이 응원할까?','一緒に応援しない？'],
        ['ko','en','같이 응원할까?','Cheer with me?'],
        ['zh-CN','ko','一起喝彩吗？','같이 응원할까?'],
    ]){
        save.languageLearning={target,native};
        tick(performance.now()+300);
        assert.equal(invite().text,text);
        assert.equal(invite().hint,hint);
        assert.equal(invite().until,first.until);
        assert.equal(invite().speakerName,first.speakerName);
    }
    const before=structuredClone(save);
    assert.deepEqual(actions,[]);
    assert.ok(ctrl.cheerNearRing());
    assert.equal(invite(),undefined);
    assert.deepEqual(actions,[['companion','clap']]);
    t.mock.timers.tick(650);
    assert.ok(ring.bubbles.some(b=>b.cheerReply));
    assert.deepEqual(save,before);
});

test('独自喝彩后立即接受邀请，首次双人喝彩会并肩鼓掌且本场不再邀约',t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    let now=1100;
    t.mock.method(performance,'now',()=>now);
    const actions=[];
    // Fill both rings so the new arrival is free to invite us.
    const fighters=['青芽','赤羽','小枫','莉莉'].map((name,i)=>makeProfile('npc'+i,name,i%2?'fire':'life',3));
    const social={actors:[],extraCompanions:()=>fighters,playPairedAction:(id,kind,opts)=>actions.push([id,kind,opts])};
    const {ctrl,ring,save}=watchCampRing(303,{native:'zh-CN',target:'en'},social);
    const profile=makeProfile('buddy','海生','ice',3);
    social.actors.push({profile,position:{...save.position}});
    const tick=ms=>{
        const elapsed=ms-now;
        now=ms;
        t.mock.timers.tick(elapsed);
        ctrl.tick(now,.01);
    };
    tick(3600);
    assert.ok(ctrl.cheerNearRing());
    tick(4500);
    assert.ok(ctrl.acceptWelcomeInvite());
    tick(5500);
    assert.ok(ctrl.cheerNearRing());
    const claps=()=>actions.filter(([,kind])=>kind==='clap');
    assert.deepEqual(claps(),[['buddy','clap',{beside:true}]]);
    assert.ok(!ctrl.worldBubbles.some(b=>b.companionCue==='welcome'));
    tick(5700);
    assert.ok(ctrl.cheerNearRing());
    tick(6350);
    assert.equal(claps().length,1);
    assert.deepEqual(ring.bubbles.filter(b=>b.cheerReply).map(b=>b.text),["Thanks! Let's do this!"]);
    for(const ms of [15200,21200]){
        tick(ms);
        assert.equal(ctrl.spectatedRing(),ring);
        assert.ok(!ctrl.worldBubbles.some(b=>b.companionCue==='cheerTogether'));
    }
});

test('喝彩只对同一伙伴的当前动作去重，换人和气泡到期后可以再鼓掌',t=>{
    const {ctrl,save,social,actions,tick}=watchWithCompanion(t);
    assert.ok(ctrl.cheerNearRing());
    const profile=makeProfile('new','晴岚','fire',3);
    social.team=[profile];
    social.actors.push({profile,position:{...save.position},inParty:true});
    tick(15300);
    assert.ok(ctrl.cheerNearRing());
    assert.deepEqual(actions,[['companion','clap'],['new','clap']]);
    tick(18699);
    assert.ok(ctrl.cheerNearRing());
    assert.equal(actions.length,2);
    tick(22099);
    assert.ok(ctrl.cheerNearRing());
    assert.deepEqual(actions.at(-1),['new','clap']);
    assert.equal(actions.length,3);
});

test('伙伴鼓掌不因连点重复迈步，现场换语言后两句仍是同一个来回',t=>{
    const {ctrl,ring,save,tick,actions}=watchWithCompanion(t);
    const messages=ctrl.companionUiModel().messages.slice();
    const question=()=>ctrl.worldBubbles.find(b=>b.spectatorCheer);
    const answer=()=>ring.bubbles.find(b=>b.cheerReply);
    ctrl.cheerNearRing();
    tick(15200);
    ctrl.cheerNearRing();
    t.mock.timers.tick(650);
    assert.deepEqual(actions,[['companion','clap']]);
    const times=[question().until,answer().until];
    assert.equal(question().text,'Go team!');
    assert.equal(answer().text,"Thanks! Let's do this!");
    save.languageLearning={target:'ko',native:'en'};
    tick(16400);
    assert.deepEqual([question().text,question().hint],['힘내!','Go team!']);
    assert.deepEqual([answer().text,answer().hint],['고마워! 같이 힘내자!',"Thanks! Let's do this!"]);
    assert.deepEqual([question().until,answer().until],times);
    assert.deepEqual(ctrl.companionUiModel().messages,messages);
});

for(const reason of ['走远','帮忙','聊天','到期','离队']){
    test('随行喝彩邀请遇到'+reason+'及时收起，不代玩家回应',t=>{
        const {ctrl,save,tick,actions,invite,social}=watchWithCompanion(t);
        assert.ok(invite());
        if(reason==='走远') save.position={x:0,y:0};
        if(reason==='帮忙') ctrl.helpSpectated(ctrl.spectateUiModel(),'ask');
        if(reason==='聊天') ctrl.toggleCompanionChat(true);
        if(reason==='离队') social.team=[];
        tick(reason==='到期'?19401:15100);
        assert.equal(invite(),undefined);
        assert.deepEqual(actions,[]);
        if(reason==='离队'){
            assert.ok(ctrl.cheerNearRing());
            assert.deepEqual(actions,[]);
        }
        if(reason==='帮忙'){
            const end=ctrl.spectateUiModel().ring.picking.resolveAt;
            tick(end-1);
            assert.ok(ctrl.spectateUiModel().options.length);
            assert.equal(invite(),undefined);
            tick(end);
            assert.equal(ctrl.spectateUiModel().helping,false);
            tick(31000);
            assert.equal(invite(),undefined);
            assert.deepEqual(actions,[]);
        }
    });
}

test('同一场切磋只邀一次，不回应或走开再折返都能主动喝彩',t=>{
    const {ctrl,ring,save,tick,actions,invite}=watchWithCompanion(t);
    assert.ok(invite());
    const here=save.position;
    tick(19900);
    save.position={x:0,y:0};
    tick(22000);
    save.position=here;
    tick(31000);
    assert.equal(ctrl.spectatedRing(),ring);
    assert.equal(invite(),undefined);
    assert.deepEqual(actions,[]);
    assert.ok(ctrl.cheerNearRing());
    assert.deepEqual(actions,[['companion','clap']]);
    tick(48000);
    assert.equal(invite(),undefined);
});

test('转入剧情对话时，场边和法阵气泡不从窗口后露出，切磋本身仍保留',()=>{
    const {ctrl,ring,ctx}=watchCampRing();
    const line=ring.bubbles[0];
    assert.ok(line);
    const neighbor={actorId:'nearby',speakerName:'夜语',text:'Nice hit!',hint:'打得好！',until:4000};
    ctrl.worldBubbles.push(neighbor);
    for (const field of ['panel','dialog']) {
        ctx[field]=field==='panel'?'opening-journey':{};
        assert.deepEqual(ctrl.worldBubbles,[]);
        const shown=ctrl.renderRingsForFrame().find(r=>r.id===ring.id);
        assert.equal(shown.battle,ring.battle);
        assert.deepEqual(shown.bubbles,[]);
        ctx[field]=null;
    }
    assert.ok(ctrl.worldBubbles.includes(neighbor));
    assert.ok(ctrl.renderRingsForFrame().find(r=>r===ring).bubbles.includes(line));
    ctrl.tick(7000,.05);
    assert.ok(!ctrl.worldBubbles.includes(neighbor));
    assert.ok(!ring.bubbles.includes(line));
});

test('观战施法按实际卡牌说话，生命系的攻击、盾和治疗不会混用', async () => {
    const {ambientCastTag} = await import('../js/open_ring_ai_core.js');
    const {ring} = watchCampRing();
    const cards = {
        Life_SingleAttack_Level2: 'attack', Ice_GlobalShield: 'shield',
        Life_SingleHealWithHOT_Level1: 'heal', Fire_FireDamageBlade: 'boost',
        Fire_FireDamageTrap: 'magic', Life_HealBlade: 'magic', unknown: 'magic',
    };
    for (const [key,tag] of Object.entries(cards)) {
        assert.equal(ambientCastTag(ring.battle,key),tag,key);
        for (const lang of ['zh','en','ja','ko']) {
            const recentIds = [];
            for (let i=0; i<2; i++) {
                const line=pickRingLine(dialogueBank,{slot:'ambient_cast',school:'life',tag,lang,recentIds});
                assert.equal(dialogueBank[lang].ambient_cast.find(row=>row.id===line.id).tag,tag);
            }
            assert.notEqual(recentIds[0],recentIds[1]);
        }
    }
});

test('旧版未标注动作的施法语料不拿其他卡牌的台词顶替', () => {
    const old={en:{ambient_cast:[{id:'en_ac_3',school:'life',text:'here, quick heal!',hint:'快治疗！'}]}};
    const recentIds=[];
    assert.equal(pickRingLine(old,{slot:'ambient_cast',school:'life',tag:'attack',lang:'en',native:'zh',recentIds}),null);
    assert.deepEqual(recentIds,[]);
});

test('施法途中更换目标语和母语，保留说话人、动作、寿命与随机序列', async t=>{
    t.mock.method(globalThis,'fetch',async()=>({ok:true,json:()=>dialogueBank}));
    const {ctrl,ring,save}=watchCampRing(303,{target:'en',native:'zh-CN'});
    await new Promise(resolve=>setImmediate(resolve));
    let now=2100;
    while(now<16000 && !ring.bubbles.some(b=>b.ambientCast)) {
        ctrl.tick(now,.04);
        now+=40;
    }
    const original=structuredClone(ring.bubbles.find(b=>b.ambientCast));
    assert.ok(original);
    const row=dialogueBank.en.ambient_cast.find(r=>r.text===original.text);
    const rng=ring.rng.state();
    const turn=ring.battle.turn;
    for(const [target,native] of [['ko','zh'],['ko','ja'],['ja','ko'],['zh','en'],['en','zh']]){
        save.languageLearning={target,native};
        ctrl.tick(now++,.001);
        const [bubble]=ring.bubbles;
        const expected=dialogueBank[target].ambient_cast.find(r=>r.cue===row.cue);
        assert.equal(bubble.text,expected.text);
        assert.equal(bubble.hint,expected.hints[native]??expected.hint);
        assert.equal(bubble.until,original.until);
        assert.equal(bubble.unitId,original.unitId);
        assert.equal(ring.rng.state(),rng);
        assert.equal(ring.battle.turn,turn);
    }
});

test('施法语料四语按相同动作逐句对应，不依赖数组顺序',()=>{
    const ids=new Set();
    const cues=dialogueBank.en.ambient_cast.map(r=>r.cue).sort();
    assert.ok(cues.every(Boolean));
    assert.equal(new Set(cues).size,cues.length);
    for (const lang of ['en','ja','ko','zh']) {
        const pool=dialogueBank[lang].ambient_cast;
        assert.deepEqual(pool.map(r=>r.cue).sort(),cues);
        for (const r of pool) {
            assert.ok(!ids.has(r.id));
            ids.add(r.id);
            for (const native of ['en','ja','ko','zh']) {
                if(native===lang)continue;
                const translation=dialogueBank[native].ambient_cast.find(other=>other.cue===r.cue);
                assert.equal(translation.tag,r.tag);
                assert.equal(translation.school,r.school);
                assert.equal((r.hints[native]??r.hint).split(' · ').at(-1),translation.text);
            }
        }
    }
});

test('普通施法使用当前语言对和实际出牌，旧版与加载失败仍能观战', async t => {
    let bank;
    t.mock.method(globalThis,'fetch',async()=>({ok:!!bank,json:()=>bank}));
    for (bank of [dialogueBank,{en:dialogueBank.en},null]) {
        const {ctrl,ring,save}=watchCampRing(303,{target:'ko-KR',native:'ja-JP'});
        await new Promise(resolve=>setImmediate(resolve));
        const before=structuredClone(save);
        assert.match(ring.bubbles[0].text,/[가-힣]/);
        assert.match(ring.bubbles[0].hint,/[ぁ-んァ-ン]/);
        const casts=new Set();
        for (let now=2100; now<65000 && !ring.finishedAt; now+=80) {
            ctrl.tick(now,.08);
            const event=ring.presentation?.event;
            if (event?.type!=='cast' || ring.battle.unitsById[event.caster]?.side!=='near') continue;
            // Presentation copies the event every frame. Count each fresh
            // utterance just once, even when it remains visible for seconds.
            const [bubble]=ring.bubbles;
            if (casts.has(bubble)) continue;
            casts.add(bubble);
            assert.equal(bubble.unitId,event.caster);
            assert.match(bubble.text,/[가-힣]/);
            assert.match(bubble.hint,/[ぁ-んァ-ン]/);
            if (bank===dialogueBank) {
                const row=bank.ko.ambient_cast.find(r=>r.text===bubble.text);
                assert.equal(row.hints.ja,bubble.hint);
                const type=ring.battle.resolved.cards[event.card].type;
                if (/Attack/.test(type)) assert.equal(row.tag,'attack');
                if (/^SingleHeal|^AreaHeal/.test(type)) assert.equal(row.tag,'heal');
            }
        }
        assert.ok(casts.size>=2);
        if (bank===dialogueBank) {
            const tags=[...casts].map(b=>bank.ko.ambient_cast.find(r=>r.cue===b.cue).tag);
            for (const tag of ['attack','shield','boost','heal']) assert.ok(tags.includes(tag),tag);
        }
        assert.deepEqual(save,before);
    }
});

test('场边观众、散步搭话和双人闲聊的每句都能按十二个方向搭配', () => {
    const scripts={zh:/[\p{Script=Han}]/u,en:/[a-z]/i,ja:/[ぁ-んァ-ン]/,ko:/[가-힣]/};
    const voices={zh:'zh-CN',en:'en-US',ja:'ja-JP',ko:'ko-KR'};
    for (const lang of Object.keys(scripts)) for (const native of Object.keys(scripts)) {
        if (lang===native) continue;
        const check=line=>{
            assert.match(line.text,scripts[lang],line.text);
            assert.match(line.hint,scripts[native],line.hint);
            assert.equal(line.voiceLocale,voices[lang]);
        };
        const pair={lang,native};
        for (const pace of ['behind','same','ahead']) check(plazaQuestReply(pace,lang,native));
        for (const school of ['fire','ice','life','storm','death']) {
            check(buildPlazaWelcomeInvite({...pair,partner:{school}}));
            const recentIds=[];
            for(let i=0;i<6;i++) check(pickPlazaSoloLine({...pair,school,recentIds}));
        }
        const crowd=[],duos=[];
        for(let i=0;i<4;i++) check(pickPlazaSoloLine({...pair,crowd:true,recentIds:crowd}));
        for(let i=0;i<8;i++){
            const duo=pickPlazaDuoBanter({...pair,recentIds:duos});
            check(duo.first);
            check(duo.second);
        }
        assert.equal(new Set(crowd).size,4);
        assert.equal(new Set(duos).size,8);
        for (const slot of ['early_ring','plaza','boss_invite','welcome_quest','late_join']) {
            for (const pace of ['ahead','behind','same']) for (const vibe of ['hyped','shy','joker','chill']) {
                for(const roll of [0,.49,.99]) check(buildQuestAwarePeerLine({...pair,slot,pace,vibe,
                    questCtx:{targetNpc:{name:'青龙'}},rng:{float:()=>roll}}));
            }
        }
    }
});

test('观战邀请用词典里对应的怪名，无译名也不借用第三种语言',()=>{
    const questCtx={currentMonsterName:'烈火侦察兵',currentMonsterEn:'Fire Scout'};
    const options={slot:'early_ring',lang:'ko',native:'ja',questCtx};
    const local=buildQuestAwarePeerLine({...options,translate:(name,lang)=>{
        assert.equal(name,questCtx.currentMonsterName);
        return {ja:'ファイスカウト',ko:'파이어 스카우트'}[lang];
    }});
    assert.match(local.text,/파이어 스카우트/);
    assert.match(local.hint,/ファイスカウト/);
    const missing=buildQuestAwarePeerLine({...options,translate:name=>name});
    assert.doesNotMatch(missing.text+missing.hint,/烈火侦察兵|Fire Scout|undefined/);
});

test('观战施法、喝彩和领队答话的十二种语言对逐句匹配，切换母语不改变抽句和语音',()=>{
    const scripts={zh:/\p{Script=Han}/u,en:/[a-z]/i,ja:/[ぁ-んァ-ン]/,ko:/[가-힣]/};
    const voices={zh:'zh-CN',en:'en-US',ja:'ja-JP',ko:'ko-KR'};
    for(const lang of Object.keys(scripts)) for(const slot of ['ambient_cast','spectator_cheer','spectator_reply']){
        const rows=dialogueBank[lang][slot];
        assert.ok(rows?.length>=2,lang+' '+slot);
        for(const native of Object.keys(scripts)){
            if(native===lang)continue;
            const recentIds=[];
            for(let i=0;i<rows.length;i++){
                const line=pickRingLine(dialogueBank,{slot,lang,native,recentIds});
                const row=rows.find(r=>r.id===line.id);
                assert.equal(line.text,row.text);
                assert.match(line.text,scripts[lang]);
                assert.match(line.hint,scripts[native],line.id+' / '+native);
                assert.equal(line.hint,row.hints[native]??row.hint);
                assert.equal(line.voiceLocale,voices[lang]);
                assert.deepEqual(line.words,row.words||[]);
                assert.equal(pickRingLine(dialogueBank,{slot,lang,recentIds:recentIds.slice(0,-1)}).id,line.id);
            }
            assert.equal(new Set(recentIds).size,rows.length);
        }
    }
});

async function narrowSpectatorLines(text,hint) {
    const {drawBilingualWorldBubble}=await import('../js/adventure/renderer/open_ring_pass.js');
    const lines=[];
    const ctx=new Proxy({
        measureText:s=>({width:Array.from(s).reduce((w,c)=>w+(/[\p{Script=Hangul}\p{Script=Han}ぁ-ん！]/u.test(c)?13:5),0)}),
        createLinearGradient:()=>({addColorStop(){}}),fillText:s=>lines.push(s),
    },{get:(obj,k)=>obj[k]??(()=>{})});
    drawBilingualWorldBubble(ctx,{x:60,y:180,text,hint,screenScale:1,compactWidth:96});
    return lines;
}

test('短横屏日韩语领队答话保留完整词组，句尾不单剩一个音节',async()=>{
    for (const [lang,native] of [['ja','ko'],['ko','ja']]) {
        const line=pickRingLine(dialogueBank,{slot:'spectator_reply',school:'fire',lang,native});
        const text='晴川: '+line.text;
        const lines=await narrowSpectatorLines(text,line.hint);
        assert.equal(lines.join('').replaceAll(' ',''),(text+line.hint).replaceAll(' ',''));
        for(const s of lines)assert.doesNotMatch(s,/^.?[！!？?]$/u,lines.join(' / '));
        for(const word of (lang==='ko'?line.text:line.hint).split(' ')){
            assert.ok(lines.some(s=>s.includes(word)),lines.join(' / '));
        }
    }
});

test('学中文时观战喝彩的短句和拼音在窄栏中保持完整',async()=>{
    const row=dialogueBank.zh.spectator_cheer.find(r=>r.id==='zh_sc_2');
    const lines=await narrowSpectatorLines(row.text,row.hints.ja);
    assert.deepEqual(lines.slice(0,2),['太强了！','加油！']);
    assert.ok(lines.some(s=>s.includes('jiāyóu')));
    assert.equal(lines.slice(2).join('').replaceAll(' ',''),row.hints.ja.replaceAll(' ',''));
});

test('日语界面学韩语，先喝彩再开手牌，收到带日语释义的同一领队答话',async t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    t.mock.method(globalThis,'fetch',async()=>({ok:true,json:()=>dialogueBank}));
    const {ctrl,ring,save}=watchCampRing();
    await new Promise(resolve=>setImmediate(resolve));
    save.languageLearning={native:'ja-JP',target:'ko-KR'};
    const before=structuredClone(save);
    assert.ok(ctrl.cheerNearRing());
    ctrl.helpSpectated(ctrl.spectateUiModel(),'ask');
    t.mock.timers.tick(650);
    const cheer=ctrl.worldBubbles.find(b=>b.spectatorCheer);
    const reply=ring.bubbles.find(b=>b.cheerReply);
    assert.equal(reply.unitId,ring.battle.sides.near[0].id);
    for(const [bubble,slot] of [[cheer,'spectator_cheer'],[reply,'spectator_reply']]){
        assert.match(bubble.text,/[가-힣]/);
        assert.match(bubble.hint,/[ぁ-んァ-ン]/);
        assert.ok(dialogueBank.ko[slot].some(row=>row.text===bubble.text && row.hints.ja===bubble.hint));
    }
    assert.deepEqual(save,before);
});

test('观战语料加载失败时仍用当前语言对，切换母语后不补发旧答话',async t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    t.mock.method(globalThis,'fetch',async()=>({ok:false}));
    const {ctrl,ring,save}=watchCampRing();
    await new Promise(resolve=>setImmediate(resolve));
    save.languageLearning={native:'ko',target:'ja'};
    const answer=()=>ring.bubbles.find(b=>b.cheerReply);
    ctrl.cheerNearRing();
    save.languageLearning.native='en';
    t.mock.timers.tick(650);
    assert.equal(answer(),undefined);
    ctrl.cheerNearRing();
    const cheer=ctrl.worldBubbles.find(b=>b.spectatorCheer);
    t.mock.timers.tick(650);
    for(const b of [cheer,answer()]){
        assert.match(b.text,/[ぁ-んァ-ン]/);
        assert.match(b.hint,/[a-z]/i);
    }
});

test('观战语料是旧版时，明确请求的语言对不会收到其他语言',()=>{
    const old={en:{spectator_cheer:[{id:'en_sc_1',text:'whoa cool spell!',hint:'哇这招好帅！'}]}};
    const recentIds=[];
    for(const lang of ['ko','en']){
        assert.equal(pickRingLine(old,{lang,native:'ja',slot:'spectator_cheer',recentIds}),null);
    }
    assert.deepEqual(recentIds,[]);
});

test('喝彩后保留伙伴的答谢，不让普通出牌闲聊提前覆盖',async t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    t.mock.method(globalThis,'fetch',async()=>({ok:true,json:()=>dialogueBank}));
    let now=1100;
    t.mock.method(performance,'now',()=>now);
    const {ctrl,ring,save}=watchCampRing();
    await new Promise(resolve=>setImmediate(resolve));
    ctrl.tick(2100,.02);
    now=ring.picking.resolveAt-700;
    const before=structuredClone(save);
    assert.equal(ctrl.cheerNearRing(),true);
    t.mock.timers.tick(649);
    assert.ok(!ring.bubbles.some(b=>dialogueBank.en.spectator_reply.some(r=>r.text===b.text)));
    now+=650;
    t.mock.timers.tick(1);
    const reply=ring.bubbles.at(-1);
    assert.ok(dialogueBank.en.spectator_reply.some(r=>r.text===reply.text));
    for(;now<reply.until;now+=50){
        ctrl.tick(now,.05);
        assert.ok(ring.bubbles.includes(reply),'答谢被覆盖 '+now);
    }
    assert.ok(ring.battle.completedDecisions>0);
    ctrl.tick(now,.05);
    assert.ok(!ring.bubbles.includes(reply));
    assert.deepEqual(save,before);
});

test('短时间连点喝彩只保留最后一问一答，打开和收起手牌不打断',async t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    t.mock.method(globalThis,'fetch',async()=>({ok:true,json:()=>dialogueBank}));
    let now=1100;
    t.mock.method(performance,'now',()=>now);
    const {ctrl,ring,save}=watchCampRing();
    await new Promise(resolve=>setImmediate(resolve));
    const advance=ms=>{now+=ms;t.mock.timers.tick(ms);};
    const replies=()=>ring.bubbles.filter(b=>b.cheerReply);
    const before=structuredClone(save);
    const neighbor={actorId:'watcher',text:'Hi!',until:10000};
    ctrl.worldBubbles.push(neighbor);
    for (let i=0;i<3;i++) {
        if (i) advance(480);
        assert.equal(ctrl.cheerNearRing(),true);
    }
    const last=ctrl.worldBubbles.at(-1);
    assert.ok(dialogueBank.en.spectator_cheer.some(r=>r.text===last.text));
    assert.deepEqual(ctrl.worldBubbles,[neighbor,last]);
    advance(480);
    ctrl.helpSpectated(ctrl.spectateUiModel(),'ask');
    assert.ok(ctrl.spectateUiModel().options.length);
    advance(169);
    assert.deepEqual(replies(),[],'先前的答谢不能抢答');
    advance(1);
    assert.equal(replies().length,1);
    const reply=replies()[0];
    assert.equal(reply.until,now+3800);
    ctrl.helpSpectated(ctrl.spectateUiModel(),'leave');
    assert.deepEqual(replies(),[reply]);
    advance(200);
    ctrl.cheerNearRing();
    assert.deepEqual(replies(),[],'再问时移去已经显示的旧答谢');
    advance(650);
    assert.equal(replies().length,1);
    assert.notEqual(replies()[0],reply);
    assert.deepEqual(save,before);
});

test('喝彩后走远又折返，不补发上一趟的答谢',t=>{
    t.mock.timers.enable({apis:['setTimeout']});
    const {ctrl,ring,save}=watchCampRing();
    const here=save.position;
    assert.ok(ctrl.cheerNearRing());
    save.position={x:0,y:0};
    ctrl.tick(1200,.05);
    assert.equal(ctrl.spectateUiModel(),null);
    save.position=here;
    ctrl.tick(1400,.05);
    assert.equal(ctrl.spectateUiModel().ring,ring);
    t.mock.timers.tick(650);
    assert.ok(!ring.bubbles.some(b=>b.cheerReply));
    assert.ok(ctrl.cheerNearRing());
    t.mock.timers.tick(650);
    assert.equal(ring.bubbles.filter(b=>b.cheerReply).length,1);
});

test('帮忙选牌后的感谢保留到自然结束，另一名队友仍可施法',async t=>{
    t.mock.method(globalThis,'fetch',async()=>({ok:true,json:()=>dialogueBank}));
    const {ctrl,ring}=watchCampRing();
    await new Promise(resolve=>setImmediate(resolve));
    ctrl.helpSpectated(ctrl.spectateUiModel(),'ask');
    ctrl.helpSpectated(ctrl.spectateUiModel(),1);
    let reply,secondCast=false;
    for(let now=2100;now<26200;now+=40){
        ctrl.tick(now,.04);
        reply??=ring.bubbles.find(b=>b.text==='Good call!'||b.text==='Almost!');
        if(!reply)continue;
        if(now>=reply.until){
            assert.ok(!ring.bubbles.includes(reply));
            break;
        }
        const e=ring.presentation?.event;
        if(e?.type==='cast'&&e.caster===ring.battle.sides.near[1].id)secondCast=true;
        assert.ok(ring.bubbles.includes(reply),'感谢被打断，剩余毫秒 '+(reply.until-now));
    }
    assert.ok(reply);
    assert.ok(secondCast);
});

async function quickCampAssist(t,{seed,turn=3,last=false,pickDelay=260}={}) {
    t.mock.timers.enable({apis:['setTimeout']});
    t.mock.method(globalThis,'fetch',async()=>({ok:true,json:()=>dialogueBank}));
    let now=1100;
    t.mock.method(performance,'now',()=>now);
    const {ctrl,ring,save}=watchCampRing(seed);
    await new Promise(resolve=>setImmediate(resolve));
    function advance(ms) {
        const end=now+ms;
        while (now<end) {
            const step=Math.min(10,end-now);
            now+=step;
            t.mock.timers.tick(step);
            ctrl.tick(now,step/1000);
        }
    }
    while (now<60000 && !(ring.picking && ring.battle.turn===turn)) advance(10);
    assert.equal(ring.battle.turn,turn);
    assert.ok(ring.picking);
    const before=structuredClone(save);
    assert.ok(ctrl.cheerNearRing());
    advance(110);
    ctrl.helpSpectated(ctrl.spectateUiModel(),'ask');
    advance(pickDelay);
    const hand=ctrl.spectateUiModel();
    ctrl.helpSpectated(hand,last ? hand.options.length : 1);
    const choice=ring.help.choice;
    const untilCheer=650-110-pickDelay;
    advance(untilCheer);
    const cheer=ring.bubbles.find(b=>b.cheerReply);
    assert.ok(cheer);
    advance(750-untilCheer);
    assert.equal(ring.battle.lastDecision.key,choice.key,'选牌后仍按原来的 750 毫秒结算');
    const leadCast=()=>ring.presentation?.event?.caster===cheer.unitId
        && ['cast','fizzle'].includes(ring.presentation.event.type);
    while (now<cheer.until && !leadCast()) advance(10);
    assert.ok(now<cheer.until);
    assert.ok(leadCast());
    return {ctrl,ring,save,before,cheer,advance,remaining:cheer.until-now};
}

test('第三回合快速选牌，领队按时施法，两句答谢先后显示完整时长',async t=>{
    const {ring,save,before,cheer,advance,remaining}=await quickCampAssist(t);
    assert.deepEqual(ring.bubbles.filter(b=>b.cheerReply||b.helpReply),[cheer]);
    advance(remaining-10);
    assert.ok(ring.bubbles.includes(cheer));
    assert.ok(!ring.bubbles.some(b=>b.helpReply));
    advance(10);
    const [thanks]=ring.bubbles;
    assert.ok(thanks.helpReply);
    assert.equal(thanks.until,cheer.until+3200);
    assert.ok(!ring.bubbles.includes(cheer));
    advance(3190);
    assert.ok(ring.bubbles.includes(thanks));
    advance(10);
    assert.ok(!ring.bubbles.includes(thanks));
    assert.deepEqual(save,before);
});

for (const [seed,pickDelay] of [[359,260],[371,150]]) {
    test('第四回合末张火攻7结束切磋后，留在原地可读完感谢 '+seed,async t=>{
        const {ctrl,ring,save,before,cheer,advance,remaining}=await quickCampAssist(t,{seed,turn:4,last:true,pickDelay});
        assert.ok(ring.battle.finished);
        const {key,targetId}=ring.battle.lastDecision;
        assert.equal(key,'Fire_AreaSingleAttackWithDOT_Level7');
        assert.equal(targetId,ring.battle.sides.far[0].id);
        const decisions=ring.battle.completedDecisions;
        advance(remaining-10);
        assert.ok(ring.bubbles.includes(cheer));
        advance(10);
        const thanks=ring.bubbles.find(b=>b.helpReply);
        assert.equal(thanks?.text,'Good call!');
        assert.equal(thanks.until,cheer.until+3200);
        advance(3190);
        assert.ok(ring.finishedAt && !ring.animation);
        assert.ok(ctrl.renderRingsForFrame().includes(ring));
        assert.ok(ring.bubbles.includes(thanks));
        assert.equal(ctrl.spectatedRing(),ring);
        assert.ok(ctrl.cameraFocusForFrame());
        assert.equal(ctrl.spectateUiModel().joinable,false);
        ctrl.joinSpectated(ring.id);
        advance(10);
        assert.equal(ctrl.spectateUiModel(),null);
        assert.equal(ctrl.cameraFocusForFrame(),null);
        assert.ok(!ctrl.renderRingsForFrame().includes(ring));
        assert.ok(!ring.bubbles.includes(thanks));
        assert.equal(ring.battle.completedDecisions,decisions);
        assert.deepEqual(save,before);
    });
}

test('同一批伙伴只参加一场切磋，不会又去岛外侧占住席位',()=>{
    const {ctrl}=watchCampRing(359);
    const ids=ctrl.renderRingsForFrame().flatMap(r=>r.socialIds);
    assert.deepEqual(ids.sort(),['a','b']);
});

test('最后的感谢不推迟营地下一场切磋，新的伙伴还能接受帮忙',async t=>{
    const {ctrl,ring,advance,remaining}=await quickCampAssist(t,{seed:371,turn:4,last:true,pickDelay:150});
    advance(remaining+3200);
    const nextAt=ring.finishedAt+OPEN_RING_DEFAULTS.ambientFinishFadeMs+OPEN_RING_DEFAULTS.ambientRespawnMs;
    ctrl.tick(nextAt-1,.01);
    assert.equal(ctrl.spectateUiModel(),null);
    ctrl.tick(nextAt,.001);
    const next=ctrl.spectateUiModel();
    assert.ok(next?.joinable);
    assert.notEqual(next.ring,ring);
    assert.notEqual(next.encounterId,ring.encounterId);
    assert.ok(!next.ring.bubbles.some(b=>b.cheerReply||b.helpReply));
    ctrl.helpSpectated(next,'ask');
    assert.ok(ctrl.spectateUiModel().options.length);
});

test('在空场等候时法阵重新出现，不会把站在中间的玩家直接拉入战斗',async t=>{
    const {ctrl,ring,save,advance,remaining}=await quickCampAssist(t,{seed:359,turn:4,last:true});
    advance(remaining+3200);
    const here=save.position;
    save.position={x:ring.x,y:ring.y};
    advance(OPEN_RING_DEFAULTS.ambientRespawnMs);
    const next=ctrl.renderRingsForFrame().find(r=>r.joinable && r.x===ring.x && r.y===ring.y);
    assert.ok(next);
    assert.equal(ctrl.spectateUiModel(),null);
    save.position=here;
    advance(10);
    assert.equal(ctrl.spectateUiModel()?.ring,next);
});

for (const action of ['结束帮忙','走远','走进已结束的法阵']) {
    test('终局感谢显示时'+action+'，立即离开且不重新开战',async t=>{
        const {ctrl,ring,save,advance,remaining}=await quickCampAssist(t,{seed:359,turn:4,last:true});
        advance(remaining+500);
        assert.ok(ring.finishedAt && ring.bubbles.some(b=>b.helpReply));
        const here=save.position;
        if (action==='结束帮忙') ctrl.helpSpectated(ctrl.spectateUiModel(),'leave');
        else save.position=action==='走远'?{x:0,y:0}:{x:ring.x,y:ring.y};
        advance(10);
        assert.equal(ctrl.spectateUiModel(),null);
        assert.equal(ctrl.cameraFocusForFrame(),null);
        assert.ok(!ring.bubbles.some(b=>b.helpReply));
        save.position=here;
        advance(30);
        assert.equal(ctrl.spectateUiModel(),null);
        advance(1400);
        assert.ok(!ctrl.renderRingsForFrame().includes(ring));
    });
}

for (const action of ['走远再回来','切换目标语','切换母语','重新喝彩','后台超时']) {
    test('选牌感谢等待喝彩回复读完时，'+action+'不补发旧感谢',async t=>{
        const {ctrl,ring,save,cheer,advance,remaining}=await quickCampAssist(t);
        assert.ok(ring.bubbles.includes(cheer));
        if (action==='走远再回来') {
            const here=save.position;
            save.position={x:0,y:0};
            advance(20);
            assert.equal(ctrl.spectateUiModel(),null);
            assert.ok(!ring.bubbles.includes(cheer),'离开时收起答谢，避免在画面边缘残留');
            assert.ok(!ctrl.worldBubbles.some(b=>b.spectatorCheer));
            save.position=here;
            advance(20);
            assert.equal(ctrl.spectateUiModel().ring,ring);
        } else if (action==='切换目标语') {
            save.languageLearning={...save.languageLearning,target:'zh-CN'};
        } else if (action==='切换母语') {
            save.languageLearning={...save.languageLearning,native:'ko'};
        } else if (action==='重新喝彩') {
            ctrl.helpSpectated(ctrl.spectateUiModel(),'leave');
            assert.ok(ctrl.cheerNearRing());
        } else {
            ctrl.tick(cheer.until+3300,.02);
            assert.ok(!ring.bubbles.some(b=>b.helpReply));
            return;
        }
        advance(remaining+50);
        assert.ok(!ring.bubbles.some(b=>b.helpReply));
        if (action==='重新喝彩') assert.ok(ring.bubbles.some(b=>b.cheerReply && b!==cheer));
    });
}

test('领队施法后收起帮忙再选下一回合，前一段动画结束不清掉新选择',async t=>{
    const {ctrl,ring,advance}=await quickCampAssist(t);
    const model=()=>ctrl.spectateUiModel();
    ctrl.helpSpectated(model(),'leave');
    ctrl.helpSpectated(model(),'ask');
    const menu=model();
    assert.equal(menu.turn,4);
    assert.ok(menu.options.length);
    ctrl.helpSpectated(menu,menu.options.length);
    const next=ring.help.choice;
    assert.equal(model().hint,menu.options.at(-1)+'（已选）','确认施法目标，区分同一张牌的不同队友');
    for(let i=0;i<300 && !ring.picking;i++) advance(100);
    assert.ok(ring.picking);
    assert.equal(ring.help?.choice,next);
    assert.equal(ring.picking.leadPick,next);
    advance(750);
    assert.equal(ring.battle.lastDecision.key,next.key);
    assert.equal(ring.battle.lastDecision.targetId,next.targetId);
});

test('帮一回合沿用场内切磋，点牌没有新遭遇、奖励或练习计数',()=>{
    const {ctrl,ring,save}=watchCampRing();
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

test('四语战术口令可按原句指挥，AI 应答与观战施法都用目标语，旧语料保留默认配音',()=>{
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
        assert.equal(ambient.voiceLocale,voiceLocale);
        const legacy=pickRingLine({en:dialogueBank.en},{lang,slot:'ambient_cast'});
        assert.equal(legacy.voiceLocale,'en-US');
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

test('钓鱼同伴让出抛竿位置，离岸后继续跟随，岸边受阻时不穿墙', () => {
    const world = {zone:'camp',w:2000,h:2000,buildings:[],trees:[],npcs:[],paths:[]};
    const leader = {x:500,y:500,facing:0};
    const actor = {profile:{id:'leaf'},position:{...leader},path:[],facing:0};
    const actors = [actor];
    const step = (now,fishing) => stepSocialActors(actors,world,.05,{leader,team:['leaf'],seedTrail:true,now,fishing});
    step(10,false);
    const behind = {...actor.position};
    step(100,true);
    step(190,true);
    const midway = actor.position.x;
    step(1000,true);
    assert.ok(midway>leader.x && midway<actor.position.x);
    assert.ok(actor.position.x-leader.x>socialTrailGap()*2);
    assert.ok(actor.position.y<leader.y);
    const slot = {...actor.position};
    assert.equal(actor.facing,1);
    step(1100,false);
    step(2100,false);
    assert.deepEqual(actor.position,behind);
    world.movementExclusions=[1,-1].map(sign=>({x:leader.x+sign*(slot.x-leader.x),y:slot.y,radius:30}));
    step(2200,true);
    step(3200,true);
    assert.deepEqual(actor.position,behind);
});

test('护盾求助只认单体减伤盾，排除陷阱、眩晕吸收和普通攻击',()=>{
    const {ring}=watchCampRing();
    assert.ok(isSingleTargetShield(ring.battle,'Ice_GlobalShield'));
    for(const key of ['Fire_FireDamageTrap','Ice_StunAbsorb','Fire_SingleAttackWithDOT_Level2']){
        assert.ok(ring.battle.resolved.cards[key]);
        assert.equal(isSingleTargetShield(ring.battle,key),false);
    }
});

function campShieldHand(t,seed=303) {
    t.mock.timers.enable({apis:['setTimeout']});
    let now=1100;
    t.mock.method(performance,'now',()=>now);
    const {ctrl,ring,save}=watchCampRing(seed);
    function advance(ms) {
        const end=now+ms;
        while(now<end){
            const step=Math.min(20,end-now);
            now+=step;
            t.mock.timers.tick(step);
            ctrl.tick(now,step/1000);
        }
    }
    while(now<50000 && !(ring.picking && ring.battle.turn===2)) advance(20);
    assert.equal(ring.battle.turn,2);
    const ask=()=>{
        ctrl.helpSpectated(ctrl.spectateUiModel(),'ask');
        return ctrl.spectateUiModel();
    };
    return {ctrl,ring,save,advance,ask};
}

test('场外帮忙只请人给能选到的无盾队友加盾，换语言不换牌，收起不出牌',t=>{
    const {ctrl,ring,save,ask}=campShieldHand(t);
    const hand=ask();
    assert.equal(hand.shieldRequest?.index,6);
    assert.equal(hand.shieldRequest.name,'赤羽');
    assert.equal(hand.shieldRequest.text,'Shield me!');
    assert.equal(hand.shieldRequest.hint,'用盾保护我！');
    assert.match(hand.options[5],/ → 赤羽$/);
    assert.equal(ring.help.choice,undefined);
    save.languageLearning={native:'en',target:'ko'};
    const changed=ctrl.spectateUiModel();
    assert.equal(changed.shieldRequest.text,'지켜 줘!');
    assert.equal(changed.shieldRequest.hint,'Shield me!');
    assert.deepEqual(changed.options,hand.options);
    ctrl.helpSpectated(changed,'leave');
    assert.ok(!ctrl.spectateUiModel().shieldRequest);
    assert.equal(ring.help,null);
    ring.battle.sides.near[1].wards.push({id:ring.battle.resolved.cards.Ice_GlobalShield.params.wards});
    assert.ok(!ask().shieldRequest);
});

test('有盾牌但六个选项内只有领队自己可选，不向玩家求助',t=>{
    const {ask,ring}=campShieldHand(t,359);
    const hand=ask();
    assert.ok(ring.help.options.some(o=>o.key==='Ice_GlobalShield'));
    assert.equal(hand.options.length,6);
    assert.ok(!hand.shieldRequest);
    assert.match(hand.hint,/替我挑一张牌/);
});

for (const [pick,miss,expected] of [[6,false,'Thanks for the shield!'],[3,false,'Thanks for the shield!'],[6,true,'Almost!']]) {
    test('第 2 回合选盾第 '+pick+' 项，'+(miss?'失误由领队回应':'实际收到盾的人道谢'),t=>{
        const {ctrl,ring,save,advance,ask}=campShieldHand(t);
        const before=structuredClone(save);
        const [lead,ally]=ring.battle.sides.near;
        if(miss)ring.battle.resolved={...ring.battle.resolved,fairPlay:{forceAccuracy:0}};
        ctrl.cheerNearRing();
        const hand=ask();
        ctrl.helpSpectated(hand,pick);
        const selected=ctrl.spectateUiModel();
        assert.ok(!selected.shieldRequest);
        assert.ok(selected.hint.includes(hand.options[pick-1]));
        advance(650);
        const cheer=ring.bubbles.find(b=>b.cheerReply);
        assert.equal(cheer.unitId,lead.id);
        advance(3780);
        assert.ok(ring.bubbles.includes(cheer));
        advance(20);
        const reply=ring.bubbles.find(b=>b.helpReply);
        assert.equal(reply?.text,expected);
        const speaker=miss||pick===3?lead:ally;
        assert.equal(reply.unitId,speaker.id);
        assert.equal(reply.school,speaker.school);
        if(!miss){
            assert.equal(reply.hint,'谢谢你给我加盾！');
            assert.ok(ring.battle.events.some(e=>e.turn===2&&e.type==='ward'&&e.caster===lead.id&&e.target===speaker.id));
        }
        assert.equal(reply.until,cheer.until+3200);
        advance(3200);
        assert.ok(!ring.bubbles.includes(reply));
        assert.deepEqual(save,before);
    });
}

for (const fail of [false,true]) {
    test('英语学日语，放弃加盾后领队用所选语言回应'+(fail?'失误':'出牌'),t=>{
        const {ctrl,ring,save,advance,ask}=campShieldHand(t);
        save.languageLearning={native:'en',target:'ja'};
        ring.battle.resolved={...ring.battle.resolved,fairPlay:{forceAccuracy:fail?0:100}};
        const hand=ask();
        assert.equal(hand.shieldRequest.text,'守って！');
        ctrl.helpSpectated(hand,2);
        advance(2800);
        const reply=ring.bubbles.find(b=>b.helpReply);
        assert.equal(reply?.unitId,ring.battle.sides.near[0].id);
        assert.equal(reply.text,fail?'惜しい！':'いいね！');
        assert.equal(reply.hint,fail?'Almost!':'Good call!');
    });
}

test('landing inside a newly spawned encounter ring waits for a fresh walk-in, including outside the plaza',()=>{
    const content={...chapter,worldMaps:Object.fromEntries(Object.entries(chapter.worldMapIndex.islands)
        .map(([id,row])=>[id,readJson('../'+row.file)]))};
    const save=A.createAdventure(content,{name:'小澄',school:'fire',starter:'dragon_green',seed:303});
    const world=createWorld('camp',content,save);
    const scout=world.encounters.find(e=>e.id==='life-scout');
    world.encounters=[scout];
    save.position={x:scout.x+120,y:scout.y};
    const profiles=[makeProfile('a','青芽','life',3),makeProfile('b','赤羽','fire',3)];
    const entered=[];
    const ctrl=createOpenRingController({
        getContext:()=>({stage:'world',world,save,assets:{dataset,content}}),
        islandSocial:()=>({actors:[],team:[],extraCompanions:()=>profiles}),
        localPlay:()=>({active:false}),
        onEnterAmbientRing:ring=>entered.push(ring.id),
    });
    ctrl.tick(1000,.01);
    const ring=ctrl.renderRingsForFrame().find(r=>r.joinable);
    assert.equal(ring.encounterId,scout.id);
    assert.equal(openRingProximity(ring,save.position),'inside');
    ctrl.tick(1020,.02);
    assert.deepEqual(entered,[]);
    save.position={x:ring.x+340,y:ring.y};
    ctrl.tick(1040,.02);
    save.position={x:ring.x,y:ring.y};
    ctrl.tick(1060,.02);
    assert.deepEqual(entered,[ring.id]);
});
