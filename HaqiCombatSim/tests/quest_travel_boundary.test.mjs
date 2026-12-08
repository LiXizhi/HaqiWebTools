import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as A from '../js/adventure_core.js';
import { installCatalogQuests } from '../js/adventure_catalog_quests_core.js';
import { installNpcCatalog } from '../js/adventure_npc_core.js';
import { createQuestDialogueController } from '../js/adventure/quest_dialogue_controller.js';
import { createSaveCommitter } from '../js/adventure_reward_persistence.js';

const read = name => JSON.parse(fs.readFileSync(new URL(`../data/adventure/${name}.json`, import.meta.url)));

function fixture(kind) {
    const content = read('chapter');
    installCatalogQuests(content, read('quest-runtime'));
    installNpcCatalog(content, read('npc-catalog'));
    let save = A.createAdventure(content, { name: '跨岛导航' });
    save.xp = content.progression.xpThresholds.at(-1);
    A.syncProgression(save, content);
    save.zone = 'ice';
    const id = kind === 'puzzle' ? 'island-puzzle:hanzi-road' : kind === 'catalog' ? 61099 : 63000;
    const targetZone = kind === 'puzzle' ? 'hanzi' : content.npcs[(kind === 'catalog' ? content.catalogQuests.byId[id] : content.quests.find(q => q.id === id)).startNpc].zone;
    const state = { save, roleEpoch: 1, stage: 'world', world: {}, assets: { content } };
    state.roleStorage = { getItem: () => null, setItem() {} };
    state.setSave = next => { save = next; state.save = next; };
    const walks = [], panels = [], travels = [];
    let resolve;
    const controller = createQuestDialogueController({
        getContext: () => state, close() {}, persist() {}, paintHud() {}, toast() {}, safely: fn => fn(),
        walkTo: target => walks.push(target), openPanel: (...args) => panels.push(args),
        travel: zone => { travels.push(zone); return new Promise(done => { resolve = done; }); },
    });
    return { state, get save() { return save; }, id, walks, panels, travels, controller,
        arrive() {
            save.zone = targetZone;
            state.world = { npcs: [{ id: 36211, x: 2, y: 3 }], landmarks: [{ name: '石头路', x: 3, y: 4 }] };
        },
        settle: result => resolve(result),
    };
}

for (const kind of ['puzzle', 'chapter', 'catalog']) {
    test(`${kind} tracking continues after confirmed cross-island travel`, async () => {
        const f = fixture(kind), pending = f.controller.track(f.id, { pin: false });
        assert.equal(f.travels.length, 1);
        assert.equal(f.walks.length, 0);
        assert.equal(f.save.quests[61099]?.accepted, undefined);
        f.arrive(); f.settle(true); await pending;
        if (kind === 'catalog') assert.equal(f.save.quests[61099].accepted, true);
        else assert.equal(f.walks.at(-1)?.kind, kind === 'puzzle' ? 'landmark' : 'npc');
    });
    for (const reason of ['cancel', 'wrong-zone', 'role-changed', 'epoch-changed', 'left-world']) {
        test(`${kind} tracking stops after ${reason}`, async () => {
            const f = fixture(kind), pending = f.controller.track(f.id, { pin: false });
            if (reason !== 'wrong-zone') f.arrive();
            if (reason === 'role-changed') f.state.save = structuredClone(f.save);
            if (reason === 'epoch-changed') f.state.roleEpoch++;
            if (reason === 'left-world') f.state.stage = 'title';
            f.settle(reason !== 'cancel'); await pending;
            assert.equal(f.walks.length, 0);
            assert.equal(f.panels.length, 0);
            assert.equal(f.save.quests[61099]?.accepted, undefined);
        });
    }
}

const source = fs.readFileSync(new URL('../js/adventure/dungeon_controller.js', import.meta.url), 'utf8');
const travelSource = source.match(/    function travel\(zone\) \{[\s\S]*?(?=\n    function getState)/)?.[0];
assert.ok(travelSource);
for (const reason of ['confirmed', 'cancelled', 'role-changed', 'epoch-changed', 'left-world']) {
    test(`travel confirmation is safe when ${reason}`, async () => {
        let resolve;
        const state = { save: { zone: 'town' }, assets: { content: {} }, world: {}, roleEpoch: 1, stage: 'world' };
        state.roleStorage = { getItem: () => null, setItem() {} };
        state.setSave = next => { state.save = next; };
        const calls = [];
        const context = vm.createContext({
            getContext: () => state, safely: fn => fn(), travelStatus: () => ({ allowed: true, requiresConfirmation: true }),
            saveCommitter: createSaveCommitter({ getContext: () => state }),
            askAdventureConfirm: () => new Promise(done => { resolve = done; }), tr: s => s,
            dungeonFor: () => null, A: { applyAction: (...args) => calls.push(args) },
            earth: { resetSession() {} }, enterWorld() {}, showTeleportEffect() {}, toast() {}, islandName: s => s,
        });
        vm.runInContext(travelSource + '\nthis.start=travel;', context);
        const pending = context.start('ice');
        if (reason === 'role-changed') state.save = { zone: 'camp' };
        if (reason === 'epoch-changed') state.roleEpoch++;
        if (reason === 'left-world') state.stage = 'title';
        resolve(reason !== 'cancelled'); await pending;
        assert.equal(calls.length, reason === 'confirmed' ? 1 : 0);
    });
}
