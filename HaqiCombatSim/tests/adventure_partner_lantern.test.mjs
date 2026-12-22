import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createTerrainPass } from '../js/adventure/renderer/terrain_pass.js';

test('only a completed pair lights the mentor plaza, including after reload, without changing world or save', t => {
    const map = JSON.parse(fs.readFileSync(new URL('../data/adventure/maps/camp.json', import.meta.url)));
    const [x, y] = map.npcPositions[36211];
    const mentor = { id: 36211, x, y };
    const world = { zone: 'camp', w: map.w, h: map.h, center: map.center, npcs: [mentor],
        paths: [], decorations: [], portal: { hidden: true } };
    const viewport = { x: x - 180, y: y - 240, w: 380, h: 480 };
    const frame = { viewport, mark() {}, t: 1 };
    const none = () => {};
    const gradient = () => ({ addColorStop: none });
    const backing = new Proxy({ createRadialGradient: gradient }, {get: (obj, key) => obj[key] ?? none});
    const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
    t.after(() => original ? Object.defineProperty(globalThis, 'document', original) : delete globalThis.document);
    globalThis.document = {createElement: () => ({ getContext: () => backing })};
    const labels = [], stamps = [], radii = [];
    const ctx = new Proxy({
        fillText: label => labels.push(label),
        createRadialGradient(...args) { radii.push(args.at(-1)); return gradient(); },
    }, {get: (obj, key) => obj[key] ?? none});
    let loaded = true;
    const assets = { terrainDecorationArt: { draw(_, ...args) { stamps.push(args); return loaded; } } };
    const reducedMotion = {matches: true};
    const renderer = createTerrainPass({ ctx, assets, reducedMotion });
    const save = { zone: 'camp', openingJourney: { version: 1, phase: 'done' } };
    function render(options = {}) {
        const inputs = { world, save, frame, path: [], graphics: {}, earthEnvironment: {ground: none},
            interactionFeedback: {drawGround: none}, idleGuide: {draw: none}, ...options };
        const before = JSON.stringify([inputs.world, inputs.save]);
        renderer.draw(inputs);
        assert.equal(JSON.stringify([inputs.world, inputs.save]), before);
    }
    render({save: {zone: 'camp'}});
    render({save: {...save, openingJourney: {version: 1, phase: 'showcase'}}});
    render({title: true});
    render({world: {...world, zone: 'town'}, save: {...save, zone: 'town'}});
    render({world: {...world, npcs: []}});
    render({frame: {...frame, viewport: {...viewport, x: 0}}});
    assert.deepEqual(stamps, []);
    assert.deepEqual(labels, []);
    render();
    loaded = false;
    render({save: JSON.parse(JSON.stringify(save)), frame: {...frame, t: 2}});
    assert.equal(stamps.length, 2);
    assert.deepEqual(stamps[0], ['campProps', 'magicLantern', x - 92 - 40, y + 20 - 80, 80, 80]);
    assert.deepEqual(labels, ['搭档灯', '搭档灯']);
    assert.equal(radii[0], radii[1]);
    reducedMotion.matches = false;
    render();
    assert.notEqual(radii[2], radii[0]);
});
