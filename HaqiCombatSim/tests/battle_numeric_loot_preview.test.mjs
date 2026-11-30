import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { beginEncounter, createAdventure, parseSave, recommendedDeck, settleEncounter, syncProgression } from '../js/adventure_core.js';
import { installExpansion } from '../js/adventure_expansion_core.js';
import { HUNT_ID, HUNT_MARK, HUNT_COMMON_EQUIPMENT, previewHuntReward } from '../js/adventure_hunt_core.js';
import { buildBattleResultViewModel } from '../js/adventure/presenters/battle_view_model.js';
import { restorePveBattle } from '../js/combat_pve_core.js';
import { createRng } from '../js/rng_core.js';

const read = path => JSON.parse(fs.readFileSync(new URL(`../data/${path}.json`, import.meta.url)));
const { content, dataset } = installExpansion(...[
    'adventure/chapter', 'adventure/combat', 'adventure/pets', 'adventure/shop-candidates', 'kids/cards', 'kids/charms',
].map(read));

function finishedVictory(id, seed, legacy = false) {
    let save = createAdventure(content, { school: 'fire', seed });
    save.xp = content.progression.xpThresholds[9];
    syncProgression(save, content);
    save.deck = recommendedDeck(save, content);
    if (id === 'water-bubble') save.zone = 'town';
    beginEncounter(save, content, id);
    if (legacy) delete save.pendingEncounter.monsterLootVersion;
    save = parseSave(JSON.stringify(save), content);
    const battle = restorePveBattle(dataset, content, save.pendingEncounter);
    battle.finished = true;
    battle.winner = 'near';
    return { save, battle, assets: { content } };
}

function verifyPreview(fixture) {
    const { save, battle } = fixture;
    const before = JSON.stringify(save);
    const rngState = battle.rng.state();
    const preview = buildBattleResultViewModel(fixture).droppedItems;
    assert.deepEqual(buildBattleResultViewModel(fixture).droppedItems, preview);
    assert.equal(JSON.stringify(save), before);
    assert.equal(battle.rng.state(), rngState);
    const prior = { ...save.inventory };
    const result = settleEncounter(save, content, battle);
    assert.deepEqual(result.droppedItems, preview);
    for (const drop of preview) {
        assert.equal((save.inventory[drop.itemId] || 0) - (prior[drop.itemId] || 0), drop.count);
    }
    return preview;
}

test('peekInt matches the next draw without moving the encounter RNG, including at state zero', () => {
    const rng = createRng((-0x6d2b79f5) >>> 0);
    rng.int(1, 100);
    assert.equal(rng.state(), 0);
    for (const [min, max] of [[1, 100], [0, 1000], [4, -2]]) {
        const state = rng.state();
        const next = rng.peekInt(min, max);
        assert.equal(rng.state(), state);
        assert.equal(rng.int(min, max), next);
    }
});

for (const legacy of [false, true]) {
    test(`Water Bubble loot preview matches settlement for drop and no drop (legacy=${legacy})`, () => {
        const seen = new Set();
        for (let seed = 1; seed <= 100 && seen.size < 2; seed++) {
            const fixture = finishedVictory('water-bubble', seed, legacy);
            const { battle } = fixture;
            const expected = battle.rng.peekInt(1, 100) <= 20;
            if (seen.has(expected)) continue;
            const water = verifyPreview(fixture).filter(drop => drop.itemId === 17114);
            assert.equal(water.length, Number(expected));
            seen.add(expected);
        }
        assert.equal(seen.size, 2);
    });
}

test('hunt result lists guaranteed and seeded bonus rewards with their settled quantities', () => {
    const seen = new Set();
    for (let seed = 1; seed <= 100 && seen.size < 2; seed++) {
        const fixture = finishedVictory(HUNT_ID, seed);
        const reward = previewHuntReward(fixture.save, content, fixture.save.pendingEncounter);
        if (seen.has(reward.dropped)) continue;
        const preview = verifyPreview(fixture);
        assert.ok(preview.some(drop => drop.itemId === HUNT_MARK && drop.count === reward.marksPerWin));
        assert.ok(preview.some(drop => drop.itemId === HUNT_COMMON_EQUIPMENT && drop.count === 1));
        assert.equal(preview.some(drop => drop.itemId === reward.selected), reward.dropped);
        seen.add(reward.dropped);
    }
    assert.equal(seen.size, 2);
});
