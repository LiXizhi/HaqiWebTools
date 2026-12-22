import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installExpansion } from '../js/adventure_expansion_core.js';
import * as A from '../js/adventure_core.js';
import { playPveRound, restorePveBattle } from '../js/combat_pve_core.js';
import { castableCards } from '../js/combat_arena_core.js';
import { isAttackCard } from '../js/combat_cards_core.js';
import { presetDeck } from '../js/combat_presets_core.js';
import { makeSocialSnapshot } from '../js/adventure_social_core.js';
import { buildRingAllySpec } from '../js/open_ring_core.js';
import { ringPartnerOpening } from '../js/open_ring_cards_core.js';
import { OPENING_TRAINING_IDS } from '../js/opening_training_core.js';
import {stormChoices,stormReport,stormEmblem} from '../js/storm_lesson_core.js';
import {openingRoundPlans} from '../js/opening_round_plan_core.js';
import { createLocalFormation, localParty, localHumanResources } from '../js/adventure_local_coop_core.js';

const read = file => JSON.parse(readFileSync(new URL('../data/' + file, import.meta.url)));
const { content, dataset } = installExpansion(...[
    'adventure/chapter.json', 'adventure/combat.json', 'adventure/pets.json',
    'adventure/shop-candidates.json', 'kids/cards.json', 'kids/charms.json',
].map(read));
content.worldMaps = { camp: read('adventure/maps/camp.json') };
const pass = { pass: true, aiVersion: 1 };

function ally(id, slot, school = 'life') {
    const deck = presetDeck(dataset, school, { maxLevel: 1, maxCards: 24 });
    const snapshot = makeSocialSnapshot({ id, name: id, school, level: 1, isBot: true, deck, stats: {} }, dataset);
    const spec = buildRingAllySpec({ id, name: id, school, level: 1, snapshot }, dataset, { id, slot });
    spec.fixedCards = ringPartnerOpening(school, dataset.cards);
    return spec;
}

function start(id = 'ice-scout', { pet = true, teammate = false, ring = true, seed = 1 } = {}) {
    const save = A.createAdventure(content, { school: 'fire', starter: 'dragon_green', seed });
    save.openingJourney = { version: 1, phase: pet ? 'rescue' : 'challenge', route: pet ? 'talk' : 'battle' };
    if (pet) {
        const [x, y] = content.worldMaps.camp.npcPositions[36201];
        save.position = { x, y };
        A.applyAction(save, content, { type: 'opening-journey', step: 'rescue', join: true });
    }
    const { checkpoint } = A.beginEncounter(save, content, id, ring ? {
        openRingAnchor: { x: 720, y: 1760, encounterId: id },
        openRingAllies: teammate ? [ally('partner', pet ? 2 : 1)] : [],
    } : {});
    const battle = restorePveBattle(dataset, content, checkpoint);
    return { save, checkpoint, battle };
}

function round({ save, battle }, decision = pass, assist) {
    playPveRound(battle, decision, assist);
    A.recordDecision(save, battle.lastDecision, battle);
    return battle.lastDecision.aiPicks;
}

function checkReplay({ save, battle }) {
    const parsed = A.parseSave(JSON.stringify(save), content);
    const replay = restorePveBattle(dataset, content, parsed.pendingEncounter);
    assert.equal(replay.openingCooperationVersion, battle.openingCooperationVersion);
    // Optional avatar fields with undefined values disappear in the saved JSON.
    assert.deepEqual(replay.events, JSON.parse(JSON.stringify(battle.events)));
    assert.equal(replay.rng.state(), battle.rng.state());
    assert.deepEqual(replay.sides.near.map(u => [u.hp, u.deckMap]), battle.sides.near.map(u => [u.hp, u.deckMap]));
}

function attack(battle, actor) {
    const { seq, key } = castableCards(battle, actor).find(row => isAttackCard(row.card));
    return { seq, key, targetId: 'mob0' };
}

test('the four opening scouts survive full passes with a pet, a recruited teammate and a late arrival', () => {
    for (const id of OPENING_TRAINING_IDS) {
        const session = start(id, { teammate: true });
        const { battle, save } = session;
        assert.equal(battle.openingCooperationVersion, 1);
        const decisions = round(session, { ...pass, joiningAllies: [ally('arrival', 3, 'ice')] });
        assert.equal(battle.sides.near.length, 4);
        assert.equal(decisions.partner.key, 'Ice_GlobalShield');
        checkReplay(session);
        while (!battle.finished && battle.completedDecisions < 100) round(session);
        assert.equal(battle.finished, true, id);
        assert.notEqual(battle.winner, 'near', id);
        assert.equal(battle.sides.far[0].hp, battle.sides.far[0].maxHp, id);
        checkReplay(session);
        A.settleEncounter(save, content, battle);
        assert.equal(save.openingJourney.firstCardKey, undefined);
        assert.equal(save.openingJourney.phase, 'showcase');
    }
});

test('a single defensive action and subsequent passes do not authorize attacks', () => {
    const session = start('fire-scout', { pet: false });
    const { battle } = session;
    const { seq, key } = castableCards(battle, battle.sides.near[0]).find(c => c.key === 'Ice_GlobalShield');
    round(session, { seq, key, targetId: 'hero', aiVersion: 1, joiningAllies: [ally('arrival', 1)] });
    for (let i = 0; i < 6; i++) round(session, { ...pass, targetId: 'mob0' });
    assert.equal(battle.sides.far[0].hp, battle.sides.far[0].maxHp);
    checkReplay(session);
});

test('players can lead with attacks, request a focus turn, or ask the pet to attack directly', () => {
    const s = start();
    const { battle } = s;
    const pet = battle.sides.near[1];
    const joined = round(s, { ...attack(battle, battle.sides.near[0]), aiVersion: 1 });
    assert.equal(joined[pet.id].targetId, 'mob0');
    while (!battle.finished && battle.completedDecisions < 10) {
        round(s, { ...attack(battle, battle.sides.near[0]), aiVersion: 1 });
    }
    assert.equal(battle.winner, 'near');
    checkReplay(s);
    A.settleEncounter(s.save, content, battle);
    assert.equal(s.save.openingJourney.phase, 'done');
    assert.ok(s.save.openingJourney.firstCardKey);

    const chat = start('ice-scout', { ring: false });
    const petId = chat.battle.sides.near[1].id;
    assert.equal(round(chat, { ...pass, chatRequest: 'attack' })[petId].targetId, 'mob0');
    assert.notEqual(round(chat)[petId].targetId, 'mob0');
    checkReplay(chat);

    const focused = start('ice-scout', { teammate: true });
    const picks = round(focused, { ...pass, squadIntent: { intent: 'focus', allyId: 'partner' } });
    assert.equal(picks.partner.targetId, 'mob0');
    assert.notEqual(picks[focused.battle.sides.near[1].id].targetId, 'mob0');
    assert.notEqual(round(focused).partner.targetId, 'mob0');
    checkReplay(focused);
});

test('a scout plan uses the next playable hand without changing the battle, and expires with its round', () => {
    for (const id of OPENING_TRAINING_IDS) {
        const session = start(id,{teammate:true});
        const {battle} = session;
        const turn = battle.turn;
        round(session,pass);
        const before = battle.rng.state();
        const plans = openingRoundPlans(battle,turn);
        assert.ok(plans.includes('focus'),id);
        assert.equal(battle.rng.state(),before);
        for (const change of [{finished:true},{localHumans:{one:{}}},{openingCooperationVersion:0},{openWorldRing:null}]) {
            assert.deepEqual(openingRoundPlans({...battle,...change},turn),[]);
        }
        const picks = round(session,{...attack(battle,battle.sides.near[0]),aiVersion:1,squadIntent:{intent:plans[0]}});
        assert.ok(Object.values(picks).some(p=>p.targetId==='mob0'));
        assert.deepEqual(openingRoundPlans(battle,turn),[]);
        checkReplay(session);
    }
});

test('storm orders change actual teammate casts even when the hero attacks, and replay identically', () => {
    const results = [];
    for (const intent of ['cover','focus']) {
        const session = start('storm-scout', {teammate:true});
        const {battle} = session;
        const before = battle.rng.state();
        assert.equal(stormChoices(battle).canAttack,true);
        assert.equal(battle.rng.state(),before);
        const picks = round(session,{...attack(battle,battle.sides.near[0]),aiVersion:1,squadIntent:{intent}});
        const hits = Object.values(picks).filter(p => p.targetId === 'mob0');
        assert.equal(!!hits.length,intent === 'focus');
        results.push(battle.sides.far[0].hp);
        checkReplay(session);
        if (!battle.finished) round(session,{...pass,squadIntent:{intent:'focus'}});
        checkReplay(session);
    }
    assert.ok(results[0] > results[1]);
    assert.equal(stormChoices(start('ice-scout').battle),null);
});

test('storm recap distinguishes a real heavy hit from an early win and from a missed attack', () => {
    const {battle} = start('storm-scout',{teammate:true});
    assert.equal(stormReport(battle),'');
    Object.assign(battle,{finished:true,turn:2,winner:'near'});
    const pending = {encounterId:'storm-scout',tactics:{shield:0}};
    assert.equal(stormEmblem(battle,pending),'bolt');
    assert.match(stormReport(battle),/还没/);
    battle.turn = 3;
    assert.equal(stormEmblem(battle,pending),'star');
    pending.tactics.shield = 1;
    assert.equal(stormEmblem(battle,pending),'shield');
    const hit = {type:'damage',turn:3,caster:battle.sides.far[0].id,target:battle.sides.near[0].id,amount:0};
    battle.events.push(hit);
    assert.match(stormReport(battle),/没能/);
    hit.amount = 83;
    assert.match(stormReport(battle),/扛住/);
    battle.winner = 'far';
    assert.equal(stormEmblem(battle,pending),null);
    assert.equal(stormReport(battle),'');
});

test('legal guest attacks survive replay and an expired input falls back to support', () => {
    for (const turn of [1, 0]) {
        const s = start('ice-scout', { teammate: true });
        const pick = attack(s.battle, s.battle.unitsById.partner);
        const answer = round(s, pass, { turn, id: 'partner', pick });
        if (turn === 1) assert.deepEqual(answer.partner, pick);
        else assert.notEqual(answer.partner.targetId, 'mob0');
        checkReplay(s);
    }
});

test('either local player can lead a follow-up', () => {
    const { save, checkpoint } = start('ice-scout', { ring: false });
    const second = A.createAdventure(content, { school: 'ice', seed: 100 });
    const saves = [save, second];
    const party = localParty(createLocalFormation(['a', 'b'], saves), saves, content);
    const cp = { ...checkpoint, party, player: party[0], localHumans: localHumanResources(saves, content) };
    const battle = restorePveBattle(dataset, content, cp);
    const pet = battle.sides.near.find(u => u.speciesId === 'legacy_gululu');
    const secondPick = attack(battle, battle.unitsById['local-hero-1']);
    playPveRound(battle, { aiVersion: 1, humanDecisions: { hero: { pass: true }, 'local-hero-1': secondPick } });
    assert.equal(battle.lastDecision.aiPicks[pet.id].targetId, 'mob0');
    cp.decisions.push(battle.lastDecision);
    assert.deepEqual(restorePveBattle(dataset, content, cp).events, battle.events);
});

test('unversioned saves replay the old autonomous partner and reject a misplaced cooperation version', () => {
    const { save, checkpoint } = start('ice-scout', { ring: false });
    const unknown = structuredClone(save);
    unknown.pendingEncounter.openingCooperationVersion = 2;
    assert.throws(() => A.parseSave(unknown, content), /新手协作/);
    delete unknown.pendingEncounter.openingTrainingVersion;
    unknown.pendingEncounter.openingCooperationVersion = 1;
    assert.throws(() => A.parseSave(unknown, content), /新手协作/);
    delete checkpoint.openingCooperationVersion;
    const battle = restorePveBattle(dataset, content, checkpoint);
    assert.equal(battle.openingCooperationVersion, undefined);
    round({ save, battle }, { pass: true });
    assert.ok(battle.sides.far[0].hp < battle.sides.far[0].maxHp);
    round({ save, battle });
    checkReplay({ save, battle });
});
