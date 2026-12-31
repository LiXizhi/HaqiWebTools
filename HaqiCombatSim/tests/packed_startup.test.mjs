import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packageRuntimeData } from '../scripts/package_runtime_data.mjs';

test('adventure startup stops after one retry and a fresh start loads two published packs with CDN images', async () => {
    const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'haqi-pack-startup-'));
    const globals = ['fetch', 'Image', 'location', '__HAQI_PACKED_DATA__','document'];
    const previous = globals.map(key => Object.getOwnPropertyDescriptor(globalThis, key));
    const requests = [], images = [];
    try {
        packageRuntimeData(fileURLToPath(new URL('../data/', import.meta.url)), temporary);
        globalThis.__HAQI_PACKED_DATA__ = true;
        globalThis.location = { hostname: 'localhost', search: '' };
        let unavailable = true;
        globalThis.fetch = async url => {
            requests.push(url);
            assert.match(url, /^data\/(adventure|kids)\.json$/);
            if (unavailable && url === 'data/adventure.json') return new Response(null, {status: 503});
            return { ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(temporary, url.slice(5)))) };
        };
        const school=JSON.parse(fs.readFileSync(new URL('../data/adventure/school-icons.json', import.meta.url)));
        globalThis.Image = class {
            width=1;height=1;
            set src(url) {
                assert.match(url, /^https:\/\/cdn\.keepwork\.com\//);
                assert.equal(this.crossOrigin, 'anonymous');
                if (url === school.cdn) {
                    this.naturalWidth = school.width;
                    this.naturalHeight = school.height;
                }
                images.push(url);
                queueMicrotask(() => this.onload());
            }
        };
        globalThis.document={getElementById:id=>id==='boot-loading'?{}:null,createElement(tag){assert.equal(tag,'canvas');return {width:1,height:1,getContext:()=>({drawImage(){},getImageData:(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4).fill(255)})})};}};
        const { loadResources } = await import('../js/adventure_assets.js');
        assert.deepEqual(requests, [], 'school icons must not fetch the pack before world startup');
        // Exercise the full prefetch queue. Once the pack fails, the other
        // workers must not start a new download for its next group of rows.
        await assert.rejects(loadResources(), /adventure\.json.*503/);
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(requests, ['data/adventure.json', 'data/adventure.json']);
        assert.equal(images.length, 0);
        unavailable = false;
        requests.length = 0;
        const resources = await loadResources();
        const journal = await resources.loadQuestJournal();
        assert.ok(journal.quests.length > 400);
        assert.ok(resources.content.catalogQuests.quests.length > 400);
        assert.deepEqual(requests.sort(), ['data/adventure.json', 'data/kids.json']);
        assert.equal(resources.mode, 'cdn');
        assert.equal(images.filter(url=>url===school.cdn).length,1);
        assert.ok(!images.includes(resources.media.entries.creatures.cdn));
        assert.ok(!images.includes(resources.media.entries.summons.cdn));
        const portrait={canvas:{isConnected:false}};
        resources.tile(portrait,'creatures',7,0,0,120,128);
        await resources.ensureImage('creatures');
        assert.equal(images.filter(url=>url===resources.media.entries.creatures.cdn).length,1);
        assert.ok(resources.images.has('creatures'));
        assert.equal(Object.values(resources.content.pets).filter(pet => !pet.staticAppearance).length, 360);
        assert.ok(Object.values(resources.content.pets).some(pet => pet.staticAppearance));
        assert.ok(resources.content.shop.length > 1000);
        // Startup keeps only essential sheets + school frames; cards and other-island scenery stay lazy.
        assert.ok(images.length >= 3 && images.length < 40);
        assert.ok(!images.some(url => /buildings-ice|snow-trees|\/item\/|death_/i.test(url)));
        assert.deepEqual(Object.keys(resources.buildingArt.images), []);
        assert.deepEqual(Object.keys(resources.environmentArt.images), []);
        assert.deepEqual(Object.keys(resources.terrainDecorationArt.images), []);
    } finally {
        globals.forEach((key, index) => {
            if (previous[index]) Object.defineProperty(globalThis, key, previous[index]);
            else delete globalThis[key];
        });
        assert.ok(path.resolve(temporary).startsWith(path.resolve(os.tmpdir()) + path.sep));
        fs.rmSync(temporary, { recursive: true, force: true });
    }
});
