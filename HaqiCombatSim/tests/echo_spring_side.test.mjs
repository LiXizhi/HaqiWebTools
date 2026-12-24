import test from 'node:test';
import assert from 'node:assert/strict';
import { beginEcho, echoActions, echoBeat, echoJob, echoLines, echoTarget, stepEcho, stepEchoTouches, ECHO_TIMES } from '../js/echo_spring_core.js';
import { openSides, sideEntry } from '../js/echo_side_core.js';
import { letterScene } from '../js/echo_letter_core.js';

const near = { near: true };
const sign = { shape: 'moon', count: 3, complete: true };
const returnVisit = date => ({ ...beginEcho(42, 1, null, sign), date });

test('two fingers may combine separate reversible contributions only, never a launch or consent', () => {
    const bank = { ...beginEcho(2), paired: true, phase: 'shore', keeper: 1 };
    const both = stepEchoTouches(bank, ['boat','light'], near);
    assert.ok(both.light && both.boat);
    assert.equal(both.phase,'shore');
    assert.equal(stepEchoTouches(bank,['light','boat'],near),bank);
    assert.equal(stepEchoTouches(bank,['boat','light'],{near:false}),bank);
    assert.equal(stepEchoTouches(bank,['boat','light'],{near:true,dual:true}),bank);
    assert.equal(stepEchoTouches(both,['sail','dark'],near),both);
    const meet = { ...bank, phase:'meeting', place:'bells' };
    const glow = stepEchoTouches(meet,['warm','cool'],near);
    assert.ok(glow.warm && glow.cool);
    assert.equal(glow.phase,'weave');
    assert.equal(stepEchoTouches(meet,['agreeMeet','accept'],near),meet);
});

// Name the player on every turn. On a shared screen the last speaker, the
// current seat and the person taking the next action need not be the same.
function play(s, owner, ...actions) {
    for (const action of actions) {
        const next = stepEcho(s, owner, action, near);
        assert.notEqual(next, s, `${owner}: ${action} rejected at ${s.phase}`);
        s = next;
    }
    return s;
}
function reject(s, owner, action, options = near) {
    assert.equal(stepEcho(s, owner, action, options), s, `${owner}: ${action} accepted at ${s.phase}`);
}
function uncover(s, owner, phase) {
    assert.equal(s.phase, phase);
    assert.equal(s.seat, owner);
    assert.ok(s.hand && !openSides(s));
    assert.equal(echoBeat(s), 'idle');
    assert.equal(echoTarget(s), null);
    assert.deepEqual(echoLines(s, 0), []);
    assert.deepEqual(echoLines(s, 1), []);
    assert.deepEqual(echoActions(s, 1 - owner), []);
    assert.deepEqual(echoActions(s, owner), ['take']);
    reject(s, 1 - owner, 'take');
    const active = play(s, owner, 'take');
    assert.equal(active.hand, false);
    return active;
}

test('the shared phone needs a nearby invitation and a willing partner, and never replaces split controls', () => {
    const first = beginEcho(12);
    const dated = returnVisit('bells');
    const mail = play(dated, 0, 'post');
    for (const [s, entry] of [[first, 'side'], [dated, 'meet'], [mail, 'sideMail']]) {
        assert.ok(sideEntry(s).includes(entry));
        reject(s, 0, entry, { near: true, dual: true });
        reject(s, 0, entry, { near: false });
        reject(s, 1, entry);
        reject(s, -1, entry);
        reject(s, 0, entry, { near: true, ready: false });
        const offered = play(s, 0, entry);
        assert.ok(offered.paired && !offered.hand);
        reject(offered, 0, 'decline');
        assert.equal(play(offered, 1, 'decline'), null);
    }
    const dual = stepEcho(first, 0, 'invite', { near: true, dual: true });
    assert.ok(dual.hand && !dual.paired);
    reject(dual, 1, 'accept');
    assert.equal(play(dual, 1, 'take', 'accept').phase, 'first');
});

function thirdRipple(keeper) {
    const entry = beginEcho(26, keeper);
    const greeting = keeper ? 'turn' : 'come';
    assert.deepEqual(echoLines(entry), [greeting, 'exploreNext']);
    const offer = play(entry, 0, 'say:' + greeting, 'side');
    assert.equal(offer.received, greeting);
    reject(offer, 0, 'accept');
    const first = play(offer, 1, 'accept');
    reject(first, 1 - keeper, 'touch');
    const second = play(first, keeper, 'touch');
    assert.equal(second.hand, false);
    reject(second, keeper, 'touch');
    return play(second, 1 - keeper, 'touch');
}

test('only the keeper sees the reflection. Both can talk by the leaf, but only the finder carries it', () => {
    for (const keeper of [0, 1]) {
        const finder = 1 - keeper;
        const third = thirdRipple(keeper);
        const hidden = play(third, finder, 'say:where', 'look');
        reject(hidden, keeper, 'tell');
        const watch = uncover(hidden, keeper, 'watch');
        assert.equal(watch.received, 'where');
        assert.equal(echoBeat(watch), 'watch');
        const hint = watch.clue === 'bells' ? 'bell' : 'tree';
        reject(watch, finder, 'say:' + hint);
        const seek = play(watch, keeper, 'say:' + hint, 'tell');
        assert.equal(seek.received, hint);
        assert.equal(echoBeat(seek), 'seek');
        const wrong = seek.clue === 'bells' ? 'fireflies' : 'bells';
        const retry = play(seek, finder, wrong, 'search', 'ask');
        const again = uncover(retry, keeper, 'watch');
        assert.equal(again.clue, watch.clue);
        const search = play(play(again, keeper, 'tell'), finder, again.clue);
        reject(search, finder, 'search', { near: false });
        const leaf = play(search, finder, 'search', 'say:spots');
        assert.ok(openSides(leaf));
        reject(leaf, finder, 'inspect');
        reject(leaf, keeper, 'carry');
        const studied = play(leaf, keeper, 'say:see', 'inspect');
        assert.equal(studied.speaker, keeper);
        assert.ok(studied.inspect);
        const returning = play(studied, finder, 'carry');
        assert.equal(returning.inspect, false);
        reject(returning, keeper, 'follow');
        reject(returning, finder, 'follow', { near: true, ready: false });
        const reeds = play(play(returning, keeper, 'say:howMany'), finder, 'follow');
        reject(reeds, finder, 'request');
        const seen = uncover(reeds, finder, 'reeds');
        assert.equal(echoBeat(seen), 'reeds');
        const reply = play(seen, finder, 'request');
        assert.equal(reply.received, null);
        assert.equal(echoBeat(reply), 'reply');
        reject(reply, finder, 'tap');
        const reread = uncover(play(reply, keeper, 'repeat'), finder, 'reeds');
        const count = reread.flashes === 1 ? 'one' : 'two';
        reject(reread, keeper, 'say:' + count);
        const told = play(reread, finder, 'say:' + count, 'request');
        assert.equal(told.received, count);
        assert.equal(told.taps, 0);
    }
});

function shore(keeper) {
    const finder = 1 - keeper;
    const s = thirdRipple(keeper);
    const reply = play(s, finder, 'explore', s.clue, 'search', 'carry', 'follow', 'take', 'request');
    return play(reply, keeper, ...Array(s.flashes).fill('tap'), 'confirm', 'rescue');
}

test('boat and light have separate owners. Wait! lasts through changes until the same person resumes', () => {
    for (const keeper of [0, 1]) {
        const finder = 1 - keeper;
        const bank = shore(keeper);
        assert.ok(openSides(bank));
        reject(bank, keeper, 'boat');
        reject(bank, finder, 'light');
        const boat = play(bank, finder, 'boat');
        reject(boat, finder, 'sail');
        const both = play(boat, keeper, 'light');
        reject(both, keeper, 'sail');
        reject(both, 2, 'sail');
        reject(both, finder, 'sail', { near: false });
        for (const owner of [keeper, finder]) {
            const wait = play(both, owner, 'say:wait');
            assert.ok(echoActions(wait, owner).includes('resumeBoat'));
            assert.ok(!echoActions(wait, finder).includes('sail'));
            reject(wait, finder, 'sail');
            reject(wait, 1 - owner, 'resumeBoat');
            const changed = play(play(wait, finder, 'lift', 'boat'), keeper, 'dark', 'light');
            const ready = play(changed, owner, 'say:ready');
            reject(ready, finder, 'sail');
            const resumed = play(ready, owner, 'resumeBoat');
            assert.equal(resumed.phase, 'shore');
            assert.ok(resumed.boat && resumed.light);
            assert.equal(play(resumed, finder, 'sail').phase, 'sail');
        }
    }
});

test('two independent Wait! requests need two independent resumptions, in either order', () => {
    const ready = play(play(shore(0), 0, 'light'), 1, 'boat');
    for (const first of [0, 1]) {
        const waiting = play(play(ready, first, 'say:wait'), 1 - first, 'say:wait');
        reject(waiting, 1, 'sail');
        for (const owner of [0, 1]) {
            const one = play(waiting, owner, 'resumeBoat');
            reject(one, owner, 'resumeBoat');
            assert.ok(echoActions(one, 1 - owner).includes('resumeBoat'));
            assert.ok(!echoActions(one, 1).includes('sail'));
            reject(one, 1, 'sail');
            const both = play(one, 1 - owner, 'resumeBoat');
            assert.equal(play(both, 1, 'sail').phase, 'sail');
        }
    }
});

test('a counterproposal needs a fresh agreement and a return visit needs a fresh invitation', () => {
    const lit = play(shore(0), 0, 'light');
    const shape = play(lit, 1, 'boat', 'sail', 'home', 'sign');
    reject(shape, 1, 'moon');
    const count = play(shape, 0, 'moon');
    reject(count, 0, '3');
    const preview = play(count, 1, '3');
    reject(preview, 0, 'seal');
    const seal = play(preview, 1, 'approve');
    reject(seal, 1, 'seal');
    const plan = play(seal, 0, 'seal', 'plan');
    assert.deepEqual(plan.kept, sign);
    const offer = play(plan, 0, 'say:meetTree', 'fireflies');
    assert.equal(offer.received, 'meetTree');
    assert.equal(offer.date, undefined);
    reject(offer, 0, 'agreeMeet');
    assert.equal(play(offer, 1, 'decline'), null);
    const counter = play(offer, 1, 'say:otherBell', 'counter');
    assert.equal(counter.place, 'bells');
    assert.equal(counter.received, 'otherBell');
    assert.equal(counter.date, undefined);
    reject(counter, 1, 'agreeMeet');
    assert.equal(play(counter, 0, 'decline'), null);
    const agreed = play(counter, 0, 'say:seeYou', 'agreeMeet');
    assert.equal(agreed.phase, 'booked');
    assert.equal(agreed.date, 'bells');
    assert.equal(play(agreed, 0, 'finish'), null);
    reject(returnVisit(null), 0, 'meet');
    reject({ ...beginEcho(42), date: agreed.date }, 0, 'meet');
    const invite = play(returnVisit(agreed.date), 0, 'meet');
    assert.equal(echoTarget(invite), null);
    reject(invite, 0, 'attend');
    assert.equal(play(invite, 1, 'decline'), null);
    const met = play(invite, 1, 'attend');
    assert.equal(echoBeat(met), 'meeting');
    assert.equal(echoTarget(met), agreed.date);
    assert.equal(met.shape, sign.shape);
    assert.equal(met.count, sign.count);
});

test('either light can be first or withdrawn. Only a deliberate link starts a protected six second bridge', () => {
    for (const place of ['bells', 'fireflies']) {
        const met = play(play(returnVisit(place), 0, 'meet'), 1, 'attend');
        reject(met, 0, 'cool');
        reject(met, 1, 'warm');
        reject(met, 0, 'warm', { near: false });
        const first = place === 'bells' ? play(met, 0, 'warm') : play(met, 1, 'cool');
        reject(first, 0, 'link');
        const both = first.warm ? play(first, 1, 'cool') : play(first, 0, 'warm');
        assert.equal(echoBeat(both), 'weave');
        assert.ok(both.warm && both.cool);
        reject(both, 0, 'dimCool');
        reject(both, 1, 'dimWarm');
        reject(both, 1, 'link');
        for (const [owner, dim, other] of [[0, 'dimWarm', 'cool'], [1, 'dimCool', 'warm']]) {
            const one = play(both, owner, dim);
            assert.ok(one[other]);
            reject(one, 0, 'link');
        }
        const bridge = play(both, 0, 'link');
        assert.equal(echoBeat(bridge), 'bridge');
        assert.equal(echoTarget(bridge), place);
        assert.equal(ECHO_TIMES.bridge, 6000);
        for (const [owner, action] of [[0, 'plan'], [0, 'finish'], [1, 'replay'], [1, 'say:beautiful']]) {
            reject(bridge, owner, action, { near: true, ready: false });
        }
        reject(bridge, 0, 'replay');
        const replay = play(bridge, 1, 'say:beautiful', 'replay');
        assert.equal(echoBeat(replay), 'bridge');
        assert.equal(play(replay, 0, 'finish'), null);
        assert.deepEqual(play(replay, 0, 'plan').kept, sign);
    }
});

function letter(place, side) {
    const offer = play(returnVisit(null), 0, 'post', 'sideMail');
    reject(offer, 0, 'accept');
    const hidden = play(offer, 1, 'accept');
    assert.equal(letterScene(hidden).place, undefined);
    const writing = uncover(hidden, 0, 'compose');
    const folded = play(writing, 0, 'say:fun', place, side);
    const again = play(folded, 0, 'changeSpot');
    assert.equal(again.hand, false);
    assert.equal(again.sent, 'fun');
    assert.equal(play(again, 0, place, 'back').hand, false);
    reject(folded, 1, 'deliver');
    return play(folded, 0, 'deliver');
}

test('a public request for a hint reveals neither the private location nor the written note', () => {
    const requests = [];
    for (const place of ['fireflies', 'bells']) for (const side of ['left', 'right']) {
        const finder = letter(place, side);
        assert.equal(echoBeat(finder), 'find');
        assert.equal(finder.received, null);
        const hint = play(finder, 1, 'bells', 'say:which', 'ask');
        assert.equal(echoBeat(hint), 'peek');
        assert.equal(hint.received, 'which');
        assert.equal(hint.sent, null);
        assert.deepEqual(echoLines(hint), []);
        reject(hint, 1, 'answer');
        reject(hint, 0, 'say:' + side);
        assert.ok(!('note' in letterScene(hint)) && !('packet' in letterScene(hint)));
        requests.push([letterScene(finder), letterScene(hint), echoTarget(hint), echoActions(hint)]);
        const silent = play(hint, 0, 'answer', 'erase', 'tell');
        assert.equal(silent.phase, 'peek');
        assert.equal(silent.place, 'bells');
        assert.equal(silent.received, null);
    }
    for (const view of requests) assert.deepEqual(view, requests[0]);
});

test('the writer redirects a wrong landmark before answering which side, and a swap covers the new note', () => {
    for (const [place, wrong, word] of [['bells', 'fireflies', 'bell'], ['fireflies', 'bells', 'tree']]) {
        const lost = play(letter(place, 'right'), 1, wrong, 'left', 'say:which', 'ask');
        const redirect = play(lost, 0, 'answer', 'tell');
        assert.equal(redirect.phase, 'find');
        assert.equal(redirect.received, word);
        assert.equal(redirect.place, null);
        const nearby = play(redirect, 1, place, 'say:which', 'ask');
        const reply = play(nearby, 0, 'answer', 'tell');
        assert.equal(reply.phase, 'peek');
        assert.equal(reply.received, 'right');
        reject(reply, 1, 'right', { near: false });
        const found = play(reply, 1, 'right');
        assert.equal(found.received, 'fun');
        const thanks = play(found, 1, 'say:together', 'replyPost');
        assert.equal(thanks.received, 'together');
        assert.deepEqual(play(thanks, 0, 'plan').kept, sign);
        const swap = play(thanks, 0, 'exchange');
        reject(swap, 0, 'accept');
        assert.equal(play(swap, 1, 'decline'), null);
        const swapped = uncover(play(swap, 1, 'accept'), 1, 'compose');
        assert.equal(echoJob(swapped, 1), '藏信人');
        assert.equal(swapped.note, null);
        assert.equal(swapped.packet, null);
    }
});
