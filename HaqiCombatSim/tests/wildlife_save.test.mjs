import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createAdventure, parseSave } from '../js/adventure_core.js';
import { installExpansion } from '../js/adventure_expansion_core.js';
import { createRoleStore } from '../js/adventure_roles.js';
import { createRuntimeStore } from '../js/adventure_runtime_store.js';
import { createSaveCommitter } from '../js/adventure_reward_persistence.js';
import { readLocal } from '../js/adventure_assets.js';
import { splitRoleSave, joinRoleSave } from '../js/adventure_storage_core.js';
import { checkedRoleProgress } from '../js/adventure_roles_core.js';
import { makeCloudSnapshot, parseCloudSnapshot } from '../js/adventure_cloud_core.js';
import { validateWildlife } from '../js/wildlife_save_core.js';

const read = path => JSON.parse(fs.readFileSync(new URL('../data/' + path + '.json', import.meta.url)));
const { content, dataset } = installExpansion(read('adventure/chapter'), read('adventure/combat'),
    read('adventure/pets'), read('adventure/shop-candidates'), read('kids/cards'), read('kids/charms'));
const fieldNotes = () => ({
    sites: {
        0: { day: 21010, kind: 'hare', variant: 1, pose: 0, care: 'food', other: 'fox-2' },
        23: { day: 21009, kind: 'fox', variant: 2, pose: 1, care: 'nest' },
    },
    album: {
        'hare-1': { day: 20998, id: 23, pose: 2, other: 'bird-0' },
        'fox-2': { day: 21009, id: 23, pose: 1 },
        'bird-0': { day: 20970, id: 0, pose: 1 },
    },
    buddy: 'bird-0',
});

test('old saves and a first empty album need no migration', () => {
    const save = createAdventure(content);
    assert.equal(checkedRoleProgress(save, content, dataset).save.wildlife, undefined);
    const wildlife = { sites: {}, album: {}, buddy: '' };
    assert.deepEqual(parseSave({ ...save, wildlife }, content).wildlife, wildlife);
});

test('wildlife stays in records across role and cloud checks, including a best photo from another day and site', () => {
    const save = createAdventure(content);
    const original = splitRoleSave(save);
    save.wildlife = fieldNotes();
    const { state, ...parts } = splitRoleSave(save);
    assert.deepEqual(state, original.state);
    assert.deepEqual(parts.battle, original.battle);
    assert.deepEqual(parts.records.wildlife, fieldNotes());
    const loaded = checkedRoleProgress(joinRoleSave(state, parts, content), content, dataset).save;
    assert.deepEqual(loaded.wildlife, fieldNotes());
    const snapshot = makeCloudSnapshot(loaded, content, dataset, '2026-12-28T12:34:00.000Z', 'abcdabcdabcdabcd');
    assert.deepEqual(parseCloudSnapshot(JSON.stringify(snapshot), content, dataset).save.wildlife, fieldNotes());
});

test('a reopened guest store keeps notes and buddy, a second role stays empty and stale tabs cannot overwrite them', () => {
    const bytes = new Map();
    const storage = { getItem: k => bytes.get(k) ?? null, setItem: (k, v) => bytes.set(k, v) };
    let serial = 0;
    function openGuest() {
        const store = createRoleStore({ content, dataset, storage, runtimeStore: createRuntimeStore({ indexedDB: null }),
            uuid: () => (++serial).toString().padStart(16, '0'), now: () => 1 });
        store.open(null);
        return store;
    }
    function session(roleStore) {
        const roleStorage = roleStore.scoped();
        const ctx = { roleStorage, roleStore, save: JSON.parse(readLocal(roleStorage)), setSave(next) { this.save = next; } };
        return { ctx, ...createSaveCommitter({ getContext: () => ctx }) };
    }
    const first = openGuest();
    const id = first.create(createAdventure(content));
    const active = session(first), stale = session(openGuest());
    active.commitSave(next => { next.wildlife = fieldNotes(); });
    assert.throws(() => stale.commitSave(next => { next.wildlife = { ...fieldNotes(), buddy: '' }; }), /其他页面/);
    assert.equal(stale.ctx.save.wildlife, undefined);
    const restart = openGuest();
    assert.deepEqual(session(restart).ctx.save.wildlife, fieldNotes());
    restart.create(createAdventure(content));
    assert.equal(session(restart).ctx.save.wildlife, undefined);
    restart.select(id);
    assert.deepEqual(session(openGuest()).ctx.save.wildlife, fieldNotes());
});

test('all 12 forms fit the album and both ends of the site and day ranges are valid', () => {
    const wildlife = { sites: {}, album: {}, buddy: 'turtle-2' };
    for (const kind of ['hare', 'fox', 'bird', 'turtle']) {
        for (const variant of [0, 1, 2]) wildlife.album[kind + '-' + variant] = { day: 0, id: 0, pose: 0 };
    }
    for (let id = 0; id < 24; id++) {
        wildlife.sites[id] = { day: 4000000, kind: 'turtle', variant: 2, pose: 2, care: 'nest' };
    }
    assert.doesNotThrow(() => validateWildlife(wildlife));
});

test('paired photos accept empty or collected companions only, independently of the current buddy', () => {
    const save = createAdventure(content);
    for (const target of [notes => notes.sites[0], notes => notes.album['hare-1']]) {
        const wildlife = { ...fieldNotes(), buddy: '' };
        for (const other of ['', 'bird-0', 'fox-2', 'hare-1']) {
            target(wildlife).other = other;
            assert.deepEqual(parseSave({ ...save, wildlife }, content).wildlife, wildlife);
        }
        for (const other of [null, 0, false, ['fox-2'], {}, 'hare-0', 'fox-02', 'bird-3', '__proto__']) {
            target(wildlife).other = other;
            assert.throws(() => parseSave({ ...save, wildlife }, content), /野外观察/);
        }
    }
});

test('malformed notes, unknown properties and dangling references are rejected during save import', () => {
    const save = createAdventure(content);
    const valid = fieldNotes(), site = valid.sites[0], photo = valid.album['hare-1'];
    const invalid = [null, [], {}, { ...valid, raw: 'extra' }, { ...valid, buddy: 'bird-1' },
        { ...valid, buddy: ['bird-0'] }, { ...valid, sites: [] }, { ...valid, album: [] },
        { ...valid, album: { 'bird-0': photo } }];
    for (const id of ['24', '-1', '01', '', '1.5', '2e0', 'constructor']) invalid.push({ ...valid, sites: { [id]: site } });
    for (const patch of [{ day: 4000001 }, { day: -1 }, { kind: 'cat' }, { variant: '1' },
        { variant: 3 }, { pose: 2.5 }, { care: 'unknown' }, { care: undefined }, { freeText: 'extra' }]) {
        invalid.push({ ...valid, sites: { 0: { ...site, ...patch } } });
    }
    for (const key of ['hare-3', 'fox-01', 'wolf-1', '__proto__']) {
        invalid.push({ ...valid, album: { ...valid.album, [key]: photo } });
    }
    for (const patch of [{ id: -1 }, { id: 24 }, { id: '0' }, { pose: 3 }, { day: '0' }, { raw: 'extra' }]) {
        invalid.push({ ...valid, album: { ...valid.album, 'hare-1': { ...photo, ...patch } } });
    }
    for (const wildlife of invalid) assert.throws(() => parseSave({ ...save, wildlife }, content), /野外观察/);
});
