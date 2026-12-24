import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {assignedKeyboardAction, normalizePlayerInputs} from '../js/player_input_core.js';
import {normalizeLocalKeys, localKeyAction} from '../js/local_controls_core.js';
import {constrainLocalPosition, wideEnough} from '../js/adventure_local_coop_core.js';
import {stepLocalWorldMotion} from '../js/social/local_play_world.js';
import * as W from '../js/adventure_world_core.js';

// Run the actual local controller methods with the DOM and storage isolated,
// just as in battle_local_leader_movement_intent.test.mjs.
const source = readFileSync(new URL('../js/social/local_play_controller.js', import.meta.url), 'utf8');
function section(start, end) {
    const from = source.indexOf(start), to = source.indexOf(end, from);
    assert.ok(from >= 0 && to > from);
    return source.slice(from, to);
}
const hooks = [
    section('const aiPaused =', 'function setFollowing('),
    section('function teamFollowing()', 'let aiCtrl ='),
    section('function localFollowing()', 'function syncWorld('),
    section('function key(event, down)', 'const input = createPlayerInput('),
    'this.hooks = {key,control,' + section('get echoHuman()', 'get secondFollowing()') + '};',
].join('\n');

function fixture() {
    const calls = [], team = [];
    const read = file => JSON.parse(readFileSync(new URL('../data/adventure/' + file + '.json',import.meta.url)));
    const content = read('chapter');
    content.worldMaps = {camp:read('maps/camp')};
    const save = {position:{x:1720, y:1700}};
    const state = {save, stage:'world', world:W.createWorld('camp',content), settings:{}};
    const session = {controller:'human', second:{position:{x:1762, y:1700}}};
    const context = {
        assignedKeyboardAction,normalizePlayerInputs,localKeyAction,normalizeLocalKeys,constrainLocalPosition,wideEnough,W,
        state:() => state, session, saves:() => [save, session.second], aiCtrl:{isAIFollowMode:() => false},
        innerWidth:800, innerHeight:480, document:{hidden:false}, companion:{typing:false}, busy:false,
        pressed:[new Set(),new Set()], paths:[[],[]], following:[false,false], mouseTargets:[null,null],
        panels:[null,null], dialogs:[null,null], navigate:() => {}, interact:owner => calls.push(['interact',owner]),
        api:{
            echoControl:(...args) => {calls.push(args); return true;},
            onLeaderMovementIntent:() => calls.push('cancel'), walkTo:point => calls.push(['walk',point.x,point.y,Object.keys(point)]),
            socialTeam:() => team, control:() => {},
        },
    };
    vm.runInNewContext(hooks, context);
    return {ctx:context, lp:context.hooks, calls, state, team};
}

test('local echo controls follow the assigned physical keyboard and suppress held-key movement', () => {
    const {ctx, lp, calls, state} = fixture();
    assert.equal(lp.echoHuman, true);
    assert.match(lp.echoKeys(0), /A\/D.*E.*点按/);
    assert.match(lp.echoKeys(1), /←\/→.*Enter/);
    lp.key({code:'Enter'},true);
    lp.key({code:'Enter'},false);
    lp.key({code:'KeyD',repeat:true},true);
    assert.deepEqual(calls, [[1,'confirm',false],[0,'right',true]]);
    assert.equal(ctx.pressed[0].size, 0);
    state.settings.playerInputs = [{type:'gamepad',id:'pad',index:2},{type:'keyboard-left'}];
    state.settings.localKeys = normalizeLocalKeys();
    state.settings.localKeys[0].confirm = 'KeyM';
    assert.match(lp.echoKeys(0), /手柄 3.*A/);
    assert.match(lp.echoKeys(1), /M 确认.*点按/);
    lp.key({code:'KeyM'},true);
    assert.deepEqual(calls.at(-1), [1,'confirm',false]);
    ctx.api.echoControl = () => false;
    lp.key({code:'KeyM'},true);
    assert.deepEqual(calls.at(-1), ['interact',1]);
});

test('AI, another team, blocked screens and stale movement targets cannot start echo walks', () => {
    const {ctx, lp, calls, state, team} = fixture();
    const destination = {x:1370,y:1430};
    ctx.session.controller = 'ai';
    assert.equal(lp.echoHuman, false);
    lp.control(1,'confirm',true);
    assert.equal(lp.echoWalk(1,destination),false);
    ctx.session.controller = 'human';
    ctx.panels[0] = {};
    lp.control(0,'confirm',true);
    assert.equal(lp.echoWalk(1,destination),false);
    ctx.panels[0] = null;
    state.globalPaused = true;
    assert.equal(lp.echoWalk(0,destination),false);
    state.globalPaused = false;
    assert.equal(lp.echoWalk(0,{x:10,y:10}),false);
    assert.equal(lp.echoWalk(1,{x:NaN,y:1400}),false);
    team.push({});
    assert.equal(lp.echoTeam,true);
    assert.equal(lp.echoFollowing(0),false);
    assert.equal(lp.echoFollowing(1),true);
    assert.equal(lp.echoWalk(1,destination),false);
    assert.deepEqual(calls,[]);
});

test('the second player can leave follow mode and physically walk to the spring without answering', t => {
    const {ctx, lp, state, calls} = fixture();
    Object.assign(globalThis,{innerWidth:ctx.innerWidth, innerHeight:ctx.innerHeight});
    t.after(() => {delete globalThis.innerWidth; delete globalThis.innerHeight;});
    const destination = {x:1370, y:1430, kind:'npc', id:36201};
    ctx.following[1] = true;
    ctx.mouseTargets[1] = destination;
    assert.equal(lp.echoFollowing(1),true);
    assert.equal(lp.echoWalk(1,destination),true);
    assert.equal(lp.echoFollowing(1),false);
    assert.equal(ctx.mouseTargets[1],null);
    assert.equal(ctx.session.second.position.x,1762);
    for (let frame = 0; frame < 210 && ctx.paths[1].length; frame++) {
        stepLocalWorldMotion({
            ...ctx, ...state, dt:1/60, now:frame*1000/60, careAt:Infinity, assets:{content:{}},
            localFollowing:() => ctx.following, teamFollowing:() => false, planAI:() => {},
            followMotion:{step:() => [false,false]}, talk:() => assert.fail('arriving must not auto-talk'),
        });
    }
    assert.ok(W.distance(ctx.session.second.position,destination)<5);
    assert.deepEqual(state.save.position,{x:1720,y:1700});
    assert.deepEqual(calls,[]);
    ctx.following[0] = true;
    assert.equal(lp.echoWalk(0,destination),true);
    assert.equal(lp.echoFollowing(0),false);
    assert.deepEqual(calls,['cancel',['walk',1370,1430,['x','y']]]);
});

test('the leader can approach with a trailing partner on the minimum display, but cannot opt them in', () => {
    const {ctx, lp, calls} = fixture();
    const target = {x:1435, y:1430};
    const second = ctx.session.second;
    second.position = {x:1720, y:1764};
    const before = structuredClone(second);
    assert.equal(lp.echoWalk(0,target),false);
    assert.deepEqual(calls,[]);
    ctx.following[1] = true;
    assert.equal(lp.echoWalk(0,target),true);
    assert.equal(lp.echoFollowing(1),true);
    assert.deepEqual(second,before);
    assert.deepEqual(calls,['cancel',['walk',1435,1430,['x','y']]]);
    ctx.following = [true,false];
    assert.equal(lp.echoWalk(0,target),false, 'the follower cannot drag the leader out of view');
});
