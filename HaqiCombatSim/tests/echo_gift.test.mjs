import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho, echoActions, echoBeat, echoJob, echoLines, echoScope, echoTarget,
    stepEcho, stepEchoTouches} from '../js/echo_spring_core.js';
import {meetingChoice, saveDiscovery, springMemory, validPromise} from '../js/echo_day_core.js';
import {bloomName, finishTrail, leaveTrail, onTrail, readTrails, sharedTrail,
    trailFromBook, trailSource} from '../js/echo_gift_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const sign = {shape:'star', count:2, complete:true};
const appointment = {shape:'star', count:2, place:'bells', day:'2028-03-02', guest:{kind:'fox', gift:'sun'}};
const waiting = {kind:'fox', gift:'sun', place:'bells', shape:'star', count:2};
const book = saveDiscovery(null, {kind:'owl', gift:'drop', site:'fireflies', trick:'tap', lead:0});
const options = {near:true, seed:17, day:'2028-03-03'};
const enter = (kept=sign) => beginEcho(7, 0, null, kept);
const aim = side => side === 'left' ? 'aimLeft' : 'aimRight';

function act(s, owner, action, extra) {
    const next = stepEcho(s, owner, action, {...options,...extra});
    assert.notEqual(next, s, s.phase + ' should allow ' + owner + ' to ' + action);
    return next;
}
function deny(s, owner, action, extra) {
    assert.equal(stepEcho(s, owner, action, {...options,...extra}), s,
        s.phase + ' should reject ' + owner + ' attempting ' + action);
}
function say(s, owner, id) {
    assert.ok(echoPhrase(id), id);
    const next = act(s, owner, 'say:' + id);
    assert.deepEqual(next, {...s, sent:id, speaker:owner}, 'speech alone cannot act for a player');
    return next;
}
function bridge(plan=appointment, today=plan.day, date=null) {
    const kept = {shape:plan.shape, count:plan.count, complete:true};
    const visit = {...enter(kept), ...meetingChoice(date, validPromise(plan, kept), today)};
    const invite = act(visit, 0, 'meet');
    const together = act(invite, 1, 'attend');
    return act(act(act(together, 1, 'cool'), 0, 'warm'), 0, 'link');
}
function follow(plan=appointment, history=readTrails(), seed=71) {
    return act(act(bridge(plan), 0, 'giftPath'), 1, 'enterTrail', {history,seed});
}
function findPresent(kept, history) {
    const offer = act(enter(kept), 0, 'roam', {book,history});
    const scout = act(offer, 1, 'joinTour', {book});
    const lead = scout.lead, other = 1-lead;
    const clues = act(act(scout, lead, 'readSite'), other, 'readTrick');
    const route = act(clues, other, 'chooseRoute');
    const rustle = act(act(route, other, scout.site), lead, scout.trick + 'It');
    return act(act(rustle, other, 'uncover'), other, 'drop');
}
function pick(s) {
    const a = s.trail.guide, b = 1-a;
    return act(act(act(s, a, 'traceSide'), b, 'countTrail'), b, 'compareTrail');
}
function solve(s) {
    const {guide,side,beats} = s.trail;
    let p = act(pick(s), 1-guide, aim(side));
    for (let i=0; i<beats; i++) p = act(p, guide, 'addPower');
    return act(p, 1-guide, 'testTrail');
}
function reveal(s) {
    const g = s.trail.guide;
    const first = act(solve(s), g, 'guessFlower');
    return act(act(first, 1-g, 'guessWheel'), g, 'openBud');
}

test('only valid public tracks survive a reload, separately from the sign, promise and book', () => {
    const dirty = {...waiting, name:'secret', sent:'secret', guesses:['flower','wheel'], reward:42};
    const saved = readTrails({waiting:dirty, guide:1, drop:'wheel', sun:'flower', draft:'secret'});
    assert.deepEqual(saved, {waiting, guide:1, drop:'wheel', sun:'flower'});
    assert.deepEqual(readTrails({waiting:null, guide:2, drop:'__proto__', sun:'tap'}),
        {waiting:null, guide:0, drop:null, sun:null});
    for (const bad of [{gift:'gold'}, {kind:'other'}, {place:'spring'}, {shape:null}, {count:4}, {count:'2'}])
        assert.equal(readTrails({waiting:{...dirty,...bad}}).waiting, null);
    assert.equal(trailSource(null, 'bells', sign), null);
    assert.equal(trailSource(book.last, 'spring', sign), null);
    assert.deepEqual(trailSource(book.last, 'fireflies', null), {kind:'owl',gift:'drop',place:'fireflies'});

    const data = new Map();
    const store = {getItem:k=>data.get(k)??null, setItem:(k,v)=>data.set(k,v)};
    const role = id => springMemory(echoScope([id.repeat(16)]), ()=>store);
    const owner = role('a');
    assert.ok(owner.change(sign, null, appointment));
    assert.ok(owner.writeBook(book));
    assert.ok(owner.storeTrails(saved));
    assert.deepEqual(readTrails(role('a').trails()), saved);
    assert.deepEqual(readTrails(role('b').trails()), readTrails());
    assert.deepEqual(owner.promise(sign), appointment);
    assert.deepEqual(owner.book(), book);
    assert.equal(data.size, 3);
    const offline = springMemory(echoScope(['a'.repeat(16)]), ()=>{throw Error('unavailable');});
    assert.equal(offline.storeTrails(saved), false);
    assert.deepEqual(readTrails(offline.trails()), readTrails());
});

test('a gift is neither a free trail nor an automatic invitation to a partner', () => {
    const empty = act(enter(), 0, 'roam');
    deny(empty, 1, 'giftPath');
    deny(empty, 1, 'say:followGift');
    deny(enter(), 0, 'giftPath');
    deny(enter(), 0, 'roam', {dual:true});
    deny(enter(), 0, 'roam', {near:false});
    for (const visit of [
        bridge({...appointment,guest:undefined}),
        bridge(appointment, '2028-03-01', 'bells'),
        bridge(appointment, '2028-03-05', 'fireflies'),
    ]) deny(visit, 0, 'giftPath');

    const linked = bridge(appointment, '2028-03-05');
    deny(linked, 1, 'giftPath');
    deny(linked, 0, 'giftPath', {ready:false});
    deny(linked, 0, 'giftPath', {near:false});
    assert.deepEqual(act(linked, 0, 'plan').nextGuest, appointment.guest);
    const ask = act(linked, 0, 'giftPath');
    assert.deepEqual(ask.source, waiting);
    assert.equal(ask.returning, true);
    assert.equal(ask.phase, 'trailOffer');
    assert.ok(onTrail(ask) && !sharedTrail(ask));
    assert.equal(echoTarget(ask), null);
    assert.equal(echoBeat(ask), 'idle');
    deny(ask, 0, 'enterTrail');
    deny(ask, 0, 'decline');
    deny(ask, 1, 'giftPath');
    assert.equal(act(say(ask, 1, 'maybeNext'), 1, 'decline'), null);
    const ready = say(ask, 1, 'leadWay');
    assert.equal(ready.trail, undefined);
    assert.equal(act(ready, 1, 'enterTrail').phase, 'trailLook');
});

test('the book can invite from camp and a pending return wins over a later book entry', () => {
    const pending = leaveTrail(null, appointment);
    assert.deepEqual(pending.waiting, waiting);
    assert.deepEqual(trailFromBook(book, sign, pending), waiting);
    const old = act(enter(), 0, 'roam', {book,history:pending});
    const sent = say(old, 1, 'followGift');
    deny(sent, 0, 'giftPath');
    const offer = act(sent, 1, 'giftPath');
    assert.equal(offer.seat, 0);
    assert.equal(offer.received, 'followGift');
    assert.deepEqual(offer.source, waiting);
    assert.equal(offer.returning, true);
    deny(offer, 1, 'enterTrail');
    assert.equal(act(offer, 0, 'decline'), null);
    assert.deepEqual(act(offer, 0, 'enterTrail', {seed:71}).trail, follow().trail);
    const latest = act(enter(), 0, 'roam', {book});
    const invitation = act(say(latest, 1, 'leadWay'), 1, 'giftPath');
    assert.equal(invitation.received, null);
    assert.equal(invitation.returning, false);
    assert.deepEqual(invitation.source, {kind:'owl', gift:'drop', place:'fireflies', shape:'star', count:2});
    assert.equal(echoTarget(act(invitation, 0, 'enterTrail')), 'fireflies');
});

test('practice trails vary without changing a sign and alternate discoveries separately for each gift', () => {
    let history = readTrails();
    const directions = new Set(), counts = new Set(), results = new Set();
    for (let seed=1; seed<=36; seed++) {
        const gift = seed%3 === 0 ? 'sun' : 'drop';
        const last = saveDiscovery(null, {...book.last,gift,lead:0});
        const offer = act(act(enter(), 0, 'roam', {book:last,history}), 1, 'giftPath');
        const trial = act(offer, 0, 'enterTrail', {seed,history});
        assert.deepEqual(trial, act(offer, 0, 'enterTrail', {seed,history}));
        const t = trial.trail;
        assert.equal(t.returning, false);
        assert.equal(t.guide, (seed-1)%2);
        assert.notEqual(t.secret, history[gift]);
        directions.add(t.side);
        counts.add(t.beats);
        const bloom = reveal(trial);
        results.add(bloomName(bloom.trail));
        assert.deepEqual(bloom.kept, sign);
        history = readTrails(JSON.parse(JSON.stringify(finishTrail(history, bloom.trail))));
        assert.equal(history.waiting, null);
    }
    assert.deepEqual(directions, new Set(['left','right']));
    assert.deepEqual(counts, new Set([1,2,3]));
    assert.deepEqual(results, new Set(['sunflower','pinwheel','lily','waterwheel']));
});

test('the agreed sign and location determine the return clue, independent of seed or guide', () => {
    const visits = [
        ['star','fireflies','left'], ['star','bells','right'],
        ['moon','fireflies','right'], ['moon','bells','left'],
    ];
    for (const [shape,place,side] of visits) for (const count of [1,2,3])
        for (const gift of ['sun','drop']) for (const guide of [0,1]) {
            const other = 1-guide, sun = gift === 'sun';
            const plan = {...appointment, shape, place, count, guest:{kind:'bunny',gift}};
            const history = leaveTrail({guide}, plan);
            const s = follow(plan, history, guide ? 47 : 3);
            const t = s.trail;
            assert.equal(t.returning, true);
            assert.equal(t.guide, guide);
            assert.equal(t.kind, 'bunny');
            assert.equal(t.gift, gift);
            assert.equal(t.side, side);
            assert.equal(t.beats, count);
            assert.equal(echoTarget(s), place);
            assert.equal(echoBeat(s), 'trailLook');
            assert.ok(sharedTrail(s));
            assert.notEqual(echoJob(s,guide), echoJob(s,other));
            const quantity = (sun?'ray':'drop') + ['','One','Two','Three'][count];
            const question = sun?'howManyLights':'howManyDrops';
            const answer = sun?'gaveSun':'gaveDrop';
            deny(s, guide, 'say:'+side);
            deny(s, other, 'say:'+quantity);
            const spoken = say(say(s, guide, 'whatLeft'), other, answer);
            const one = act(spoken, other, 'countTrail');
            deny(one, other, 'compareTrail');
            const both = act(say(one, other, 'whichBud'), guide, 'traceSide');
            assert.deepEqual(echoLines(both, guide), [side,question]);
            assert.deepEqual(echoLines(both, other), [quantity,'whichBud']);
            deny(both, guide, 'say:whatLeft');
            deny(both, other, 'say:'+answer);
            const reply = say(say(both, guide, question), other, quantity);
            const switchJobs = act(say(reply, guide, side), other, 'compareTrail');
            assert.equal(switchJobs.trail.choice, null);
            assert.equal(switchJobs.trail.power, 0);
            assert.equal(switchJobs.sent, null);
            assert.deepEqual(echoLines(switchJobs, guide), [question,sun?'moreLight':'moreWater']);
            assert.deepEqual(echoLines(switchJobs, other), ['whichBud','ready']);
            const point=say(say(switchJobs, other, 'whichBud'),guide,side);
            const counted=say(say(point,guide,question),other,quantity);
            assert.equal(counted.trail,switchJobs.trail);
            deny(switchJobs,guide,'say:'+side);
            deny(switchJobs,other,'say:'+quantity);
            const complete = reveal(s);
            assert.equal(complete.phase, 'trailBloom');
            assert.deepEqual(finishTrail(history, complete.trail), {
                waiting:null, guide:other, sun:sun?t.secret:null, drop:sun?null:t.secret,
            });
        }
});

test('each seat controls only its contribution; wrong side and wrong count can be repaired separately', () => {
    const start = follow();
    deny(start, -1, 'traceSide');
    deny(start, 2, 'countTrail');
    deny(start, 0, 'traceSide', {near:false});
    deny(start, 1, 'traceSide');
    deny(start, 0, 'countTrail');
    deny(start, 1, 'compareTrail');
    deny(start, 1, 'enterTrail');
    const one = act(start, 0, 'traceSide');
    deny(one, 1, 'compareTrail');
    const both = act(one, 1, 'countTrail');
    deny(both, 0, 'compareTrail');
    const p = act(both, 1, 'compareTrail');
    deny(p, 1, 'countTrail');
    deny(p, 1, 'addPower');
    deny(p, 0, 'aimRight');
    deny(p, 1, 'testTrail');
    deny(p, 0, 'clearPower');
    deny(p, 0, 'addPower', {near:false});
    deny(p, 1, 'aimRight', {near:false});
    const off = act(p, 1, 'aimLeft');
    deny(off, 1, 'testTrail');
    const first = act(off, 0, 'addPower');
    deny(first, 0, 'testTrail');
    const miss = act(first, 1, 'testTrail');
    assert.equal(miss.trail.miss, 'side');
    assert.equal(miss.trail.power, 1);
    assert.ok(echoLines(miss, 1).includes('again'));
    const right = act(miss, 1, 'aimRight');
    assert.equal(right.trail.miss, null);
    const short = act(right, 1, 'testTrail');
    assert.equal(short.trail.miss, 'power');
    assert.equal(short.trail.choice, 'right');
    const extra = act(act(short, 0, 'addPower'), 0, 'addPower');
    deny(extra, 0, 'addPower');
    assert.equal(act(extra, 1, 'testTrail').trail.miss, 'power');
    const empty = act(extra, 0, 'clearPower');
    deny(empty, 1, 'testTrail');
    const reread = act(empty, 0, 'lookAgain');
    assert.deepEqual(reread.trail, {...start.trail, seen:[true,true], choice:'right'});
    const retry = act(reread, 1, 'compareTrail');
    const full = act(act(retry, 0, 'addPower'), 0, 'addPower');
    deny(full, 1, 'testTrail', {near:false});
    assert.equal(act(full, 1, 'testTrail').phase, 'trailGuess');
    assert.deepEqual(start.trail.seen, [false,false]);
    assert.equal(start.trail.power, 0);
});

test('the second guess cannot also reveal; a changed guess passes the reveal back', () => {
    for (const guide of [0,1]) for (const gift of ['sun','drop']) for (const secret of ['wheel','flower']) {
        const other = 1-guide;
        const history = {guide,[gift]:secret==='flower'?'wheel':'flower'};
        const pending = solve(follow({...appointment, guest:{kind:'fox',gift}}, history));
        assert.equal(pending.trail.secret, secret);
        assert.deepEqual(pending.trail.guesses, [null,null]);
        const hint = secret==='flower'?'petal':'spinning';
        deny(pending, guide, 'say:'+hint);
        deny(pending, guide, 'openBud');
        deny(pending, other, 'guessFlower', {near:false});
        deny(pending, other, 'say:'+hint);
        deny(pending, guide, 'studyBud');
        const inspected = act(pending, other, 'studyBud');
        assert.deepEqual(inspected.trail.guesses,[null,null]);
        const first = act(say(inspected, other, hint), guide, 'guessFlower');
        deny(first, other, 'openBud');
        const second = act(first, other, 'guessWheel');
        deny(second, other, 'openBud');
        const changed = act(second, guide, 'guessWheel');
        assert.equal(second.trail.guesses[guide], 'flower');
        assert.deepEqual(changed.trail.guesses, ['wheel','wheel']);
        deny(changed, guide, 'openBud');
        deny(changed, other, 'openBud', {near:false});
        deny(changed, other, 'openBud', {ready:false});
        const spoken = say(say(changed, guide, 'myWheel'), other, 'yourGuess');
        deny(spoken, guide, 'openBud');
        const bloom = act(spoken, other, 'openBud');
        const name = gift==='sun'?(secret==='wheel'?'pinwheel':'sunflower'):(secret==='wheel'?'waterwheel':'lily');
        assert.equal(bloomName(bloom.trail), name);
        assert.equal(echoBeat(bloom), 'trailBloom');
        say(bloom, guide, name);
        if (secret==='wheel') say(bloom, other, 'sameGuess');
        else deny(bloom, other, 'say:sameGuess');
        if (secret==='flower') say(act(second, guide, 'openBud'), other, 'youKnew');
        deny(bloom, guide, 'openBud');
        deny(bloom, other, 'openBud');
        deny(bloom, other, 'finish', {ready:false});
        deny(bloom, guide, 'sowSun', {ready:false});
        const replay = act(bloom, other, 'replay');
        assert.deepEqual(replay.trail, bloom.trail);
        assert.equal(act(replay, other, 'finish'), null);
        assert.equal(act(replay, other, 'another').phase, 'tourOffer');
    }
});

test('paired assists and editable guesses cannot also reveal, replace a gift or claim a reward', () => {
    const look = follow();
    const ask = act(bridge(), 0, 'giftPath');
    const guessing = solve(look);
    const guessed = act(act(guessing, 0, 'guessFlower'), 1, 'guessWheel');
    const bloom = act(guessed, 0, 'openBud');
    const pact = act(bloom, 0, 'sowSun');
    for (const s of [ask, look, pick(look), guessing, guessed, bloom, pact]) {
        const covered = {...s,hand:true,covered:true};
        assert.equal(echoTarget(covered), null);
        assert.equal(echoBeat(covered), 'idle');
        assert.deepEqual(echoActions(covered), ['take']);
        deny(covered, 1-s.seat, 'take');
        for (const owner of [0,1]) {
            assert.deepEqual(echoLines(covered, owner), []);
            for (const id of echoActions(s, owner)) {
                deny(covered, owner, id);
                deny(s, owner, id, {ready:false});
                if (sharedTrail(s)) deny(s, owner, id, {near:false});
            }
            for (const id of echoLines(s, owner)) deny(covered, owner, 'say:'+id);
            for (const id of ['claim','keepDay','seal','link','touchBoth']) deny(s, owner, id);
        }
        for (const pair of [['guessFlower','openBud'], ['guessWheel','sowDrop'], ['warm','cool'], ['sowSun','takeGift']])
            assert.equal(stepEchoTouches(s,pair,options), s);
        const resumed = act(covered, s.seat, 'take');
        assert.equal(resumed.phase, s.phase);
        assert.deepEqual(resumed.trail, s.trail);
        assert.deepEqual(resumed.nextGuest, s.nextGuest);
    }
    assert.deepEqual(stepEchoTouches(look,['traceSide','countTrail'],options).trail.seen,[true,true]);
    assert.equal(stepEchoTouches(look,['countTrail','traceSide'],options),look);
    const aimTogether=stepEchoTouches(pick(look),['addPower','aimLeft'],options);
    assert.equal(aimTogether.phase,'trailPick');
    assert.equal(aimTogether.trail.power,1);
    assert.equal(aimTogether.trail.choice,'left');
    assert.equal(stepEchoTouches(aimTogether,['addPower','testTrail'],options),aimTogether);
    for(const pair of [['guessWheel','guessWheel'],['guessFlower','guessWheel']]){
        const both=stepEchoTouches(guessing,pair,options);
        assert.equal(both.phase,'trailGuess');
        assert.deepEqual(both.trail.guesses,pair.map(k=>k==='guessWheel'?'wheel':'flower'));
        assert.equal(stepEchoTouches(guessing,pair,{...options,near:false}),guessing);
    }
});

test('today’s new gift cannot consume yesterday’s trail, even when every source field matches', () => {
    const pending = leaveTrail(null, appointment);
    const present = findPresent(sign, pending);
    assert.equal(present.returning, false);
    assert.equal(present.source, null);
    deny(present, 1-present.lead, 'giftPath');
    deny(present, present.lead, 'giftPath', {ready:false});
    const offer = act(present, present.lead, 'giftPath');
    assert.equal(offer.returning, false);
    assert.deepEqual(offer.source, {kind:present.kind, gift:'drop', place:present.site, shape:'star', count:2});
    const fresh = act(offer, offer.seat, 'enterTrail', {history:pending});
    assert.equal(fresh.trail.returning, false);
    const played = reveal(fresh);
    const after = finishTrail(pending, played.trail);
    assert.deepEqual(after.waiting, waiting);
    assert.deepEqual(trailFromBook(book, sign, after), waiting);
    assert.equal(after.guide, 1-fresh.trail.guide);
    const repeat = act(offer, offer.seat, 'enterTrail', {history:after});
    assert.notEqual(repeat.trail.secret, fresh.trail.secret);
    assert.equal(repeat.trail.guide, after.guide);

    const old = reveal(follow()).trail;
    for (const change of [{returning:false}, {gift:'drop'}, {kind:'kitten'}, {place:'fireflies'}, {shape:'moon'}, {count:1}])
        assert.deepEqual(finishTrail(pending, {...old,...change}).waiting, waiting);
    assert.deepEqual(pending, {waiting,guide:0,sun:null,drop:null});
    assert.deepEqual(finishTrail(after,old), {waiting:null,guide:1,sun:old.secret,drop:played.trail.secret});
});

test('a counter-gift changes hands before a new place and day can be agreed', () => {
    for (const guide of [0,1]) {
        const other = 1-guide;
        const bloom = reveal(follow(appointment, {guide}));
        deny(bloom, other, 'sowSun');
        deny(bloom, guide, 'takeGift');
        const pact = act(say(bloom, guide, 'growAgain'), guide, 'sowSun');
        assert.equal(pact.phase, 'trailPact');
        assert.equal(pact.seat, other);
        assert.deepEqual(pact.nextGuest, appointment.guest);
        assert.equal(act(say(pact, other, 'maybeNext'), other, 'leave'), null);
        deny(pact, guide, 'takeGift');
        deny(pact, guide, 'switchGift');
        deny(pact, other, 'say:giveSun');
        const counter = act(say(pact, other, 'giveDrop'), other, 'switchGift');
        const nextGift = {kind:'fox', gift:'drop'};
        assert.deepEqual(counter.nextGuest, nextGift);
        assert.equal(counter.received, 'giveDrop');
        deny(counter, other, 'takeGift');
        const back = act(say(counter, guide, 'giveSun'), guide, 'switchGift');
        assert.deepEqual(back.nextGuest, appointment.guest);
        assert.equal(back.seat, other);
        const plan = act(say(counter, guide, 'yesPlease'), guide, 'takeGift');
        assert.equal(plan.phase, 'plan');
        assert.equal(plan.trail, undefined);
        assert.deepEqual(plan.kept, sign);
        assert.deepEqual(plan.nextGuest, nextGift);
        deny(plan, guide, 'askDay');
        const proposal = act(plan, guide, 'bells');
        const changed = act(proposal, other, 'counter');
        deny(changed, other, 'agreeMeet');
        const booked = act(changed, guide, 'agreeMeet');
        assert.equal(booked.date, 'fireflies');
        assert.equal(booked.day, undefined);
        const ask = act(booked, guide, 'askDay');
        deny(ask, guide, 'keepDay');
        assert.equal(act(ask, other, 'noDay').phase, 'booked');
        const saved = act(ask, other, 'keepDay');
        assert.deepEqual(saved.nextGuest, nextGift);
        assert.equal(saved.day, options.day);
    }
});

test('a first-time guest can decline a sign or transfer the gift through signing and re-selection', () => {
    const fresh = findPresent(null);
    const ask = act(fresh, fresh.lead, 'giftPath');
    const bloom = reveal(act(ask, ask.seat, 'enterTrail'));
    const guide = bloom.trail.guide;
    const offer = act(bloom, guide, 'sowDrop');
    const accepted = act(offer, 1-guide, 'takeGift');
    assert.equal(accepted.phase, 'shape');
    assert.equal(accepted.kept, null);
    assert.equal(echoTarget(accepted), 'fireflies');
    assert.equal(act(accepted, 0, 'leave'), null);
    deny(accepted, 0, 'plan');
    const shape = act(act(accepted, 0, 'moon'), 1, 'changeShape');
    const approve = act(act(shape, 0, 'star'), 1, '2');
    deny(approve, 1, 'seal');
    const seal = act(approve, 1, 'approve');
    deny(seal, 1, 'seal');
    const plan = act(act(seal, 0, 'seal'), 0, 'plan');
    assert.deepEqual(plan.kept, sign);
    assert.deepEqual(plan.nextGuest, {kind:fresh.kind, gift:'drop'});
    assert.equal(plan.trail, undefined);
    assert.equal(plan.source, undefined);
});
