import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../js/adventure/quest_dialogue_controller.js', import.meta.url), 'utf8');
const start = source.match(/    async function startLanguageTask\(row\) \{[\s\S]*?(?=\n    function tryLanguageScene)/)?.[0];
assert.ok(start, 'exercise the actual course navigation lifecycle');

function fixture(zone = 'town') {
    const calls = [];
    const origin = { zone };
    let current = { save: origin, stage: 'world', world: { zone } };
    let settle;
    const context = vm.createContext({
        close() { calls.push('close'); },
        getContext: () => current,
        travel: destination => { calls.push(['travel', destination]); return new Promise(resolve => { settle = resolve; }); },
        languageSceneTarget: (row, world) => ({ kind: 'npc', id: 4, zone: world.zone }),
        walkTo: target => calls.push(['walk', target.zone]),
        toast: message => calls.push(['toast', message]),
    });
    vm.runInContext(start + '\nthis.start=startLanguageTask;', context);
    return { calls, origin, start: () => context.start({ region: 'ice' }),
        arrive() { origin.zone = 'ice'; current.world = { zone: 'ice' }; },
        replace() { current = { ...current, save: { zone: 'ice' } }; },
        leave() { current.stage = 'entry'; },
        settle: value => settle(value) };
}

test('cross-island course waits for confirmation and then walks in the destination world', async () => {
    const f = fixture(); const pending = f.start();
    assert.deepEqual(f.calls, ['close', ['travel', 'ice']]);
    f.arrive(); f.settle(true); await pending;
    assert.deepEqual(f.calls.at(-1), ['walk', 'ice']);
});

for (const state of ['cancel', 'failed', 'role-changed', 'left-world']) {
    test(`pending course travel does not navigate after ${state}`, async () => {
        const f = fixture(); const pending = f.start();
        if (state !== 'failed') f.arrive();
        if (state === 'role-changed') f.replace();
        if (state === 'left-world') f.leave();
        f.settle(state !== 'cancel'); await pending;
        assert.equal(f.calls.some(call => Array.isArray(call) && call[0] === 'walk'), false);
    });
}

test('same-island course starts without asking to travel', async () => {
    const f = fixture('ice'); await f.start();
    assert.deepEqual(f.calls, ['close', ['walk', 'ice']]);
});
