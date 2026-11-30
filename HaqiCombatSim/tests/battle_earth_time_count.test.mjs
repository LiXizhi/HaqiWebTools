import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {installCityDungeons} from '../js/adventure_city_dungeons_core.js';
import {earthTimeStats, claimEarthTimeMilestone} from '../js/earth_time_rewards_core.js';

const read = name => JSON.parse(fs.readFileSync(new URL('../data/adventure/' + name, import.meta.url), 'utf8'));

test('Shenzhen milestone counts mirrored battle clears once and preserves single-source history', () => {
    const content = read('chapter.json');
    content.dungeons = [];
    content.worldMaps = {camp: JSON.parse(fs.readFileSync(new URL('../' + content.worldMapIndex.islands.camp.file, import.meta.url), 'utf8'))};
    installCityDungeons(content, read('earth/cities/shenzhen.json'));
    const id = 'city:shenzhen:huaqiangbei';
    const encounter = content.encounters.find(row => row.id === id + ':magic');
    assert.ok(encounter, 'real installed Shenzhen battle');
    const run = {cleared: [encounter.id]};
    const cityProgress = {cities: {shenzhen: {dungeons: {[id]: run}}}};
    for (const source of ['both', 'city', 'dungeon']) {
        const save = {inventory: {}, revision: 0};
        if (source !== 'dungeon') save.earthCityProgress = structuredClone(cityProgress);
        if (source !== 'city') save.dungeonRuns = {[id]: structuredClone(run)};
        assert.equal(earthTimeStats(save).cityDungeonClears, 1, source);
        assert.equal(claimEarthTimeMilestone(save, content, 'earth-city-clear').changed, true);
        const after = structuredClone(save);
        assert.equal(claimEarthTimeMilestone(save, content, 'earth-city-clear').changed, false);
        assert.deepEqual(save, after, 'repeat claim cannot mint rewards');
    }
});
