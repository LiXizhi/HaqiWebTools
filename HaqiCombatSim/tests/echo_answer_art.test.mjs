import test from 'node:test';
import assert from 'node:assert/strict';
import { drawEchoSpring } from '../js/adventure/renderer/echo_spring_art.js';
import { createAnswerArt } from '../js/adventure/renderer/echo_answer_art.js';
import { answerPlace, endingLine, aidFor } from '../js/echo_answer_core.js';
import { visitors } from '../js/echo_day_core.js';
import { toyKeys } from '../js/echo_memory_core.js';

const sites = [
    {id:'spring', x:1370, y:1390},
    {id:'bells', x:1390, y:1580},
    {id:'fireflies', x:1260, y:1520}
];
const openBeats = ['answerRead', 'answerSeek', 'answerHelp', 'answerRise'];
const routes = ['feather', 'shell'].flatMap(token => ['star', 'moon'].map(sky => ({
    token, sky, place:answerPlace({token, sky}), gift:'kite'
})));
const scene = (beat, fields={}) => ({beat, answer:Object.freeze({...routes[0], ...fields})});

// Capture the real public map pass, including all nested toy and guest painters.
function frame(state, age=5000, reduced=false, map=sites) {
    const ops = [], stack = [];
    let style = {globalAlpha:1};
    const ctx = new Proxy({}, {
        set(_, prop, value) {
            if (prop === 'globalAlpha') assert.ok(value >= 0 && value <= 1);
            style[prop] = value;
            ops.push([prop, value]);
            return true;
        },
        get(_, prop) {
            if (Object.hasOwn(style, prop)) return style[prop];
            return (...args) => {
                if (prop === 'save') stack.push({...style});
                if (prop === 'restore') style = stack.pop();
                for (const n of args) if (typeof n === 'number') assert.ok(Number.isFinite(n), prop);
                if (prop === 'ellipse') assert.ok(args[2] > 0 && args[3] > 0);
                ops.push([prop, ...args]);
                if (prop.endsWith('Gradient')) return {addColorStop:(...stop) => ops.push(stop)};
            };
        }
    });
    const since = 37520;
    drawEchoSpring(ctx, map, Object.freeze(Object.create(state, {since:{value:since}})), since+age, reduced);
    assert.equal(stack.length, 0);
    assert.deepEqual(style, {globalAlpha:1});
    return JSON.stringify(ops);
}

test('the shared map never reads a draft, waiting reply, route preview or covered letter', () => {
    const bare = frame({beat:'none'});
    const secret = {get answer() { throw Error('looked inside a private reply'); }};
    for (const beat of ['answerWrite', 'answerSent', 'answerDesk', 'answerRoute', ...openBeats]) {
        const state = Object.assign(Object.create(secret), {beat, hand:openBeats.includes(beat)});
        assert.equal(frame(state), bare);
    }
    for (const beat of openBeats) {
        assert.equal(frame({beat}), bare);
        assert.equal(frame(scene(beat, {place:'unknown'})), bare);
        assert.equal(frame(scene(beat, {token:null})), bare);
        if (beat !== 'answerRead') assert.equal(frame(scene(beat, {sky:null})), bare);
    }
});

test('opening connects the original toy, optional shared moment, reply and chosen sky', () => {
    const show = fields => frame(scene('answerRead', {sky:null, ...fields}));
    const moment = {type:'friend', key:'owl', place:'bells', detail:'tap'};
    const frames = [{}, {moment}, {gift:'plane'}, {token:'shell'}, {sky:'star'}, {sky:'moon'}].map(show);
    assert.equal(new Set(frames).size, frames.length);
    const opened = scene('answerRead', {moment, sky:null});
    assert.notEqual(frame(opened, 0), frame(opened, 1100));
    assert.equal(frame(opened, 1600), frame(opened, 0, true));
    assert.equal(frame(opened, 1600), frame(opened, 60000));
});

test('the obstacle changes with the rescue verb, even if the original toy itself is hidden', () => {
    const obstacles = new Map();
    for (const token of ['feather', 'shell']) {
        for (const gift of toyKeys) {
            const answer = {token, gift, sky:'star'};
            const aid = aidFor(answer);
            const marks = [];
            const skip = () => {};
            const trace = name => (...args) => marks.push([name, ...args.slice(1)]);
            const draw = createAnswerArt({
                oval:trace('oval'), path:trace('path'), dryLeaf:trace('leaf'),
                firefly:skip, glow:skip, glint:skip, drawToy:skip
            });
            const ctx = {save:skip, restore:skip, translate:skip, scale:skip, rotate:skip};
            draw(ctx, sites[1], 'answerSeek', answer, 0, true);
            const traceOfAid = JSON.stringify(marks);
            if (obstacles.has(aid)) assert.equal(obstacles.get(aid), traceOfAid);
            obstacles.set(aid, traceOfAid);
        }
    }
    assert.deepEqual([...obstacles.keys()].sort(), ['lift', 'pop', 'push', 'untie']);
    assert.equal(new Set(obstacles.values()).size, 4);
});

test('the obstacle goes to its landmark and each partner can prepare or let go independently', () => {
    for (const route of routes) {
        for (const gift of toyKeys) {
            const answer = {...route, gift};
            const seek = scene('answerSeek', answer);
            const pairs = [[false,false], [true,false], [false,true], [true,true]];
            const frames = pairs.map(ready => frame(scene('answerHelp', {...answer, ready}), 0, true));
            assert.equal(new Set(frames).size, 4);
            assert.equal(frames[0], frame(seek, 0, true));
            assert.equal(frames[0], frame(seek, 68000, true));
            const moved = sites.map(s => s.id === route.place ? {...s, x:s.x+50} : s);
            assert.notEqual(frame(seek), frame(seek, 5000, false, moved));
        }
    }
});

test('all four rescues animate for five seconds, then keep the same final shot as reduced motion', () => {
    const endings = new Set(), silhouettes = new Set();
    for (const route of routes) {
        const rise = scene('answerRise', {...route, ready:[true,true], guest:'owl'});
        const shots = [0, 400, 700, 940, 1300, 1900, 2600, 3400, 4100, 4800, 5000].map(t => frame(rise, t));
        assert.equal(new Set(shots).size, shots.length);
        const still = shots.at(-1);
        assert.equal(still, frame(rise, 90000));
        assert.equal(still, frame(rise, 0, true));
        assert.equal(still, frame(rise, 3300, true));
        endings.add(endingLine(route));
        // Ignore position and colour so changing the backdrop alone can't pass.
        silhouettes.add(JSON.parse(still).map(op => op[0]).join('|'));
    }
    assert.equal(endings.size, 4);
    assert.equal(silhouettes.size, 4);
});

test('every ending still shows the original toy and any returning companion', () => {
    for (const route of routes) {
        const show = fields => frame(scene('answerRise', {...route, ...fields}));
        assert.equal(new Set(toyKeys.map(gift => show({gift}))).size, toyKeys.length);
        const shots = visitors.map(guest => show({guest}));
        assert.equal(new Set([show({}), ...shots]).size, visitors.length+1);
        assert.equal(show({guest:'unknown'}), show({}));
    }
});
