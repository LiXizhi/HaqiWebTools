import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as A from '../js/adventure_core.js';
import * as P from '../js/combat_pve_core.js';
import { settleFinishedEncounter } from '../js/adventure/encounter_settlement.js';

const read = name => JSON.parse(fs.readFileSync(new URL(`../data/adventure/${name}.json`, import.meta.url)));
const content = read('chapter'), dataset = read('combat');
function fixture() {
    const save = A.createAdventure(content);
    A.beginEncounter(save, content, 'fire-scout');
    const battle = P.restorePveBattle(dataset, content, save.pendingEncounter);
    battle.finished = true;
    battle.winner = 'near';
    return { save, battle, content, loadPet: async () => {}, completeLanguageTask: async () => {}, isCurrent: () => true };
}
function deferred() {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return { promise, resolve, reject };
}

test('a completed encounter settles once and retains its original reward snapshot', async () => {
    const args = fixture(), before = structuredClone(args.save);
    const outcome = await settleFinishedEncounter(args);
    assert.equal(outcome.encounterId, 'fire-scout');
    assert.equal(outcome.before.xp, before.xp);
    assert.equal(args.save.pendingEncounter, null);
    const settled = structuredClone(args.save);
    assert.equal(await settleFinishedEncounter(args), null);
    assert.deepEqual(args.save, settled);
});

test('changing character during captured-pet loading cannot settle the old character', async () => {
    const args = fixture(), loading = deferred();
    args.save.petFileRefs = { captured: { group: 'pets', summary: { id: 'captured', speciesId: 99 } } };
    args.battle.captured = [99];
    let current = true, loaded;
    args.isCurrent = () => current;
    args.loadPet = id => { loaded = id; return loading.promise; };
    const before = structuredClone(args.save), pending = settleFinishedEncounter(args);
    assert.equal(loaded, 'captured');
    current = false;
    loading.resolve();
    assert.equal(await pending, null);
    assert.deepEqual(args.save, before);
});

test('replacing the checkpoint while language progress is pending leaves the new battle intact', async () => {
    const args = fixture(), language = deferred();
    args.save.pendingEncounter.languageTask = { id: 'lesson' };
    args.completeLanguageTask = () => language.promise;
    const pending = settleFinishedEncounter(args);
    await Promise.resolve();
    args.save.pendingEncounter = { ...args.save.pendingEncounter, encounterId: 'replacement' };
    const before = structuredClone(args.save);
    language.resolve();
    assert.equal(await pending, null);
    assert.deepEqual(args.save, before);
});

test('failed language progress keeps the checkpoint and rewards unchanged for a successful retry', async () => {
    const args = fixture();
    args.save.pendingEncounter.languageTask = { id: 'lesson' };
    const before = structuredClone(args.save);
    args.completeLanguageTask = async () => { throw Error('offline'); };
    await assert.rejects(settleFinishedEncounter(args), /offline/);
    assert.deepEqual(args.save, before);
    args.completeLanguageTask = async () => {};
    assert.ok(await settleFinishedEncounter(args));
    assert.equal(args.save.pendingEncounter, null);
});

test('unfinished battles do not load pets or record language progress', async () => {
    const args = fixture(), before = structuredClone(args.save);
    args.battle.finished = false;
    args.loadPet = args.completeLanguageTask = () => assert.fail('unfinished battle must not start settlement');
    assert.equal(await settleFinishedEncounter(args), null);
    assert.deepEqual(args.save, before);
});
