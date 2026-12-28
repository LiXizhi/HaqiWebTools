import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createAdventure, parseSave } from '../js/adventure_core.js';
import { splitRoleSave, joinRoleSave } from '../js/adventure_storage_core.js';
import { addRole, emptyRoles, checkedRoleProgress } from '../js/adventure_roles_core.js';
import { validateWildlife } from '../js/wildlife_save_core.js';
import { makeCloudSnapshot, parseCloudSnapshot } from '../js/adventure_cloud_core.js';
import { createCloudClient } from '../js/adventure_cloud.js';
import { directCacheStore } from './helpers/direct_cache_store.js';

const load = name => JSON.parse(fs.readFileSync(new URL('../data/adventure/' + name + '.json', import.meta.url)));
const content = load('chapter'), dataset = load('combat');
const album = () => ({ album: {}, sites: {}, buddy: '' });
const first = { type: 'flood', day: 0, depth: 1, rare: false, stage: 1, kind: 'bird', variant: 0, seed: 0 };
const full = () => ({
    miles: 1000000,
    records: {
        0: { ...first },
        11: { type: 'glow', day: 20910, depth: 1, rare: true, stage: 2, kind: 'fox', variant: 1, seed: 8842 },
        21: { type: 'gust', day: 4000000, depth: 2, rare: true, stage: 3, kind: 'turtle', variant: 2, seed: 0xffffffff },
    },
});
const expedition = () => ({ ...createAdventure(content), wildlife: { ...album(), weather: full() } });

test('old journals remain unchanged and a landmark does not require a portrait', () => {
    const saved = createAdventure(content);
    for (const wildlife of [album(), { ...album(), weather: { miles: 0, records: {} } }, expedition().wildlife]) {
        const loaded = parseSave(JSON.stringify({ ...saved, wildlife }), content);
        assert.deepEqual(loaded.wildlife, wildlife);
    }
});

test('all 22 weather records travel together across JSON, role storage and checkpoint restore', () => {
    const save = expedition(), expected = full();
    for (let i = 1; i < 21; i++) expected.records[i] ??= { ...first, seed: i, kind: 'hare' };
    save.wildlife.weather = structuredClone(expected);
    const { state, ...parts } = JSON.parse(JSON.stringify(splitRoleSave(save)));
    assert.deepEqual(parts.records.wildlife.weather, expected);
    const loaded = checkedRoleProgress(joinRoleSave(state, parts, content), content, dataset).save;
    assert.deepEqual(loaded.wildlife.weather, expected);
    const snapshot = makeCloudSnapshot(loaded, content, dataset, '2026-12-28T06:00:00.000Z', '0123456789abcdef');
    assert.deepEqual(parseCloudSnapshot(JSON.stringify(snapshot), content, dataset).save.wildlife.weather, expected);
    snapshot.save.wildlife.weather.records[21].stage = 4;
    assert.throws(() => parseCloudSnapshot(JSON.stringify(snapshot), content, dataset), /天气地点/);
});

test('weather import rejects malformed journals, noncanonical keys and unknown properties', () => {
    const save = expedition();
    const invalid = [null, [], {}, { miles: 1 }, { records: {} }, { ...full(), extra: true }];
    for (const miles of [null, '1', 1.5, -1, 1000001]) invalid.push({ ...full(), miles });
    for (const records of [[], null, false, '']) invalid.push({ ...full(), records });
    for (const id of ['-1', '22', '00', '01', '1.5', '1e1', '', ' 0', 'constructor', '__proto__']) {
        invalid.push({ miles: 0, records: { [id]: first } });
    }
    for (const weather of invalid) {
        save.wildlife.weather = weather;
        assert.throws(() => parseSave(JSON.stringify(save), content), /天气/);
    }
    assert.throws(() => validateWildlife({ ...album(), weather: undefined }), /天气/);
    assert.throws(() => validateWildlife({ ...album(), weather: full(), other: {} }), /野外观察/);
});

test('weather rows require exact fields and bounded primitive types', () => {
    const wildlife = expedition().wildlife;
    const reject = row => {
        wildlife.weather.records[0] = row;
        assert.throws(() => validateWildlife(wildlife), /天气地点/);
    };
    for (const row of [null, false, [], { ...first, raw: 'extra' }]) reject(row);
    const invalid = {
        type: ['hail', ['flood']], day: [4000001, -1, '1', 2.5], depth: [0, 3, '1', 1.5],
        rare: [null, 0, 1, 'true'], stage: [0, 4, 2.5, '1'], kind: ['cat', ['bird']],
        variant: [-1, 3, 0.5, '1'], seed: [-1, 0x100000000, 1.5, '0', NaN, Infinity],
    };
    for (const [key, values] of Object.entries(invalid)) {
        const missing = { ...first };
        delete missing[key];
        reject(missing);
        for (const value of values) reject({ ...first, [key]: value });
    }
});

test('a stale cloud role cannot replace newer weather and a fresh reader recovers it', async () => {
    const files = new Map();
    let serial = 0;
    const uuid = () => String(++serial).padStart(16, '0');
    const sdk = {
        token: 'test', username: 'hiker', getUserProfile: async () => ({ username: 'hiker' }),
        onAuthStateChange: () => () => {},
        loadPage: async ({ sitePath, pagePath }) => {
            const path = sitePath + '/' + pagePath;
            if (!files.has(path)) throw Error('Page not found: ' + path);
            return { success: true, content: files.get(path) };
        },
        getFileByFullPath: async path => files.get(path) ?? null,
        editFileByFullPath: async (path, text) => { files.set(path, text); return { success: true }; },
    };
    const store = directCacheStore({
        getUsername: () => sdk.username, isUseLocal: () => false,
        getRemotePagePath: path => 'hiker/edunotes/store/HaqiAdventure/' + path,
    }, sdk);
    sdk.personalPageStore = { withWorkspace: () => store };
    const client = () => createCloudClient({ content, dataset, loadSDK: async () => sdk, uuid });
    const a = client(), b = client();
    await a.connect();
    await b.connect();
    const catalog = addRole(emptyRoles(), uuid(), expedition(), 1);
    const stale = structuredClone(catalog);
    delete stale.roles[0].save.wildlife.weather;
    await a.saveRoles(catalog, null);
    await assert.rejects(b.saveRoles(stale, null), /冲突/);
    assert.deepEqual((await b.roles({ refresh: true })).catalog.roles[0].save.wildlife.weather, full());
});
