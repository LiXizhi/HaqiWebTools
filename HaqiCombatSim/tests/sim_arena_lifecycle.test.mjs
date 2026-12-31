import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {releaseFinishedBattle} from '../js/combat/view_sim_arena.js';

test('模拟器结束动画期间离开对战页，最后一帧不能再访问已清理的战斗', async () => {
    let frames = 0;
    const session = {arena:{finished:true}, timer:setTimeout(() => frames++, 0)};
    assert.equal(releaseFinishedBattle(session), null);
    assert.equal(session.timer, null);
    assert.equal(releaseFinishedBattle(null), null);
    await wait(5);
    assert.equal(frames, 0);
});

test('暂离未结束的对战，保留原局和回合定时器', async () => {
    let turns = 0;
    const session = {arena:{finished:false}, timer:setTimeout(() => turns++, 0)};
    assert.equal(releaseFinishedBattle(session), session);
    await wait(5);
    assert.equal(turns, 1);
});
