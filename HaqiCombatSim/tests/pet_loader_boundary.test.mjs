import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createPetLoader } from '../js/pets/pet_loader.js';
import { createRoleStore } from '../js/adventure_roles.js';
import { createRuntimeStore } from '../js/adventure_runtime_store.js';
import { createAdventure } from '../js/adventure_core.js';
import { installExpansion } from '../js/adventure_expansion_core.js';
import { createPetInstance } from '../js/adventure_pet_interactions_core.js';
import { initializePetWorld } from '../js/adventure_pet_world_core.js';

const clone = value => structuredClone(value);
function deferred() {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return { promise, resolve, reject };
}
function harness() {
    const pending = deferred();
    const calls = { downloads: 0, hydrate: 0 };
    let available = false;
    const pet = { id: 'pet-one', hp: 100 };
    const state = {
        save: { pets: {}, petWorld: {}, petFileRefs: { 'pet-one': { path: 'pets/one.json', group: 'pets' } } },
        roleEpoch: 1,
        roleStorage: {},
        stage: 'world',
        roleStore: {
            owner: 'alice', catalog: { activeId: 'role-one' },
            petFileIO: () => ({ read() { if (!available) throw Error('offline file'); return pet; } }),
            loadPet(save, id) {
                calls.hydrate++;
                assert.equal(available, true);
                const next = clone(save);
                next[next.petFileRefs[id].group][id] = clone(pet);
                return next;
            },
        },
        cloudClient: {
            owner: 'alice',
            async petFile() { calls.downloads++; await pending.promise; available = true; },
        },
    };
    return { state, calls, pending, pet, load: createPetLoader({ getState: () => state }), local() { available = true; } };
}

const changes = {
    save: s => { s.save = clone(s.save); },
    owner: s => { s.roleStore.owner = 'bob'; },
    role: s => { s.roleStore.catalog.activeId = 'role-two'; },
    epoch: s => { s.roleEpoch++; },
    storage: s => { s.roleStorage = {}; },
    store: s => { s.roleStore = { ...s.roleStore }; },
    path: s => { s.save.petFileRefs['pet-one'].path = 'pets/two.json'; },
    group: s => { s.save.petFileRefs['pet-one'].group = 'petWorld'; },
    removed: s => { delete s.save.petFileRefs['pet-one']; },
};
for (const [name, change] of Object.entries(changes)) {
    for (const fails of [false, true]) test(`pet download ignores stale ${name} after ${fails ? 'failure' : 'success'}`, async () => {
        const h = harness(), oldSave = h.state.save;
        const result = h.load('pet-one');
        change(h.state);
        if (fails) h.pending.reject(Error('old download failed'));
        else h.pending.resolve();
        assert.equal(await result, null);
        assert.equal(h.calls.hydrate, 0);
        assert.deepEqual(oldSave.pets, {});
        assert.deepEqual(h.state.save.pets, {});
        assert.deepEqual(h.state.save.petWorld, {});
    });
}
test('replacement save hydrates separately while sharing the file download', async () => {
    const h = harness(), oldSave = h.state.save;
    const first = h.load('pet-one');
    h.state.save = clone(oldSave);
    const second = h.load('pet-one');
    h.pending.resolve();
    assert.equal(await first, null);
    assert.deepEqual(await second, h.pet);
    assert.deepEqual(oldSave.pets, {});
    assert.deepEqual(h.state.save.pets['pet-one'], h.pet);
    assert.equal(h.calls.downloads, 1);
    assert.equal(h.calls.hydrate, 1);
});
test('concurrent callers share one download and hydrate only once', async () => {
    const h = harness();
    const first = h.load('pet-one'), second = h.load('pet-one');
    h.pending.resolve();
    const [a, b] = await Promise.all([first, second]);
    assert.equal(a, b);
    assert.equal(a, h.state.save.pets['pet-one']);
    assert.equal(h.calls.downloads, 1);
    assert.equal(h.calls.hydrate, 1);
});
test('pet loaded by another path during download keeps its newer live changes', async () => {
    const h = harness(), result = h.load('pet-one');
    const newer = { ...h.pet, hp: 37 };
    h.state.save.pets['pet-one'] = newer;
    h.pending.resolve();
    assert.equal(await result, newer);
    assert.equal(h.state.save.pets['pet-one'].hp, 37);
    assert.equal(h.calls.hydrate, 0);
});
test('local pet hydration needs no cloud and scene changes do not invalidate ownership', async () => {
    const h = harness();
    h.local();
    assert.deepEqual(await h.load('pet-one'), h.pet);
    assert.equal(h.calls.downloads, 0);
    const remote = harness(), result = remote.load('pet-one');
    remote.state.stage = 'battle';
    remote.pending.resolve();
    assert.deepEqual(await result, remote.pet);
});
test('current download failures remain visible and retry does not reuse a failed task', async () => {
    const h = harness();
    const first = h.load('pet-one');
    h.pending.reject(Error('network down'));
    await assert.rejects(first, /network down/);
    h.state.cloudClient.petFile = async () => { h.calls.downloads++; h.local(); };
    assert.deepEqual(await h.load('pet-one'), h.pet);
    assert.equal(h.calls.downloads, 2);
});
test('guest or another cloud account cannot fetch missing local pet files', async () => {
    for (const guest of [true, false]) {
        const h = harness();
        if (guest) h.state.roleStore.owner = null;
        else h.state.cloudClient.owner = 'bob';
        await assert.rejects(h.load('pet-one'), /offline file/);
        assert.equal(h.calls.downloads, 0);
    }
});
test('real role store hydrates a shared cloud file into the replacement save only', async () => {
    const read = file => JSON.parse(fs.readFileSync(new URL('../data/' + file, import.meta.url)));
    const { content, dataset } = installExpansion(read('adventure/chapter.json'), read('adventure/combat.json'),
        read('adventure/pets.json'), read('adventure/shop-candidates.json'), read('kids/cards.json'), read('kids/charms.json'));
    const data = new Map(), storage = { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
    let serial = 0;
    const store = createRoleStore({ content, dataset, storage, runtimeStore: createRuntimeStore({ indexedDB: null }),
        uuid: () => `12345678-1234-1234-1234-${String(++serial).padStart(12, '0')}` });
    store.open('alice');
    const save = createAdventure(content, { starter: 'dragon_green' });
    initializePetWorld(save, content);
    const pet = createPetInstance(content, { id: 'lazy-one', speciesId: 'dragon_green', ownerId: save.petOwnerId });
    save.pets[pet.id] = pet;
    store.create(save);
    const current = store.catalog.roles[0].save, ref = current.petFileRefs[pet.id];
    const fileKey = [...data.keys()].find(key => key.endsWith('.pet-file.' + ref.path));
    assert.ok(fileKey);
    const file = data.get(fileKey);
    data.delete(fileKey);
    delete current.pets[pet.id];
    const pending = deferred();
    let downloads = 0;
    const state = { save: current, roleStore: store, roleStorage: store.scoped(), roleEpoch: 1,
        cloudClient: { owner: 'alice', async petFile() { downloads++; await pending.promise; data.set(fileKey, file); } } };
    const load = createPetLoader({ getState: () => state });
    const first = load(pet.id);
    state.save = clone(current);
    const second = load(pet.id);
    pending.resolve();
    assert.equal(await first, null);
    assert.equal((await second).id, pet.id);
    assert.equal(current.pets[pet.id], undefined);
    assert.equal(state.save.pets[pet.id].speciesId, pet.speciesId);
    assert.equal(downloads, 1);
});
