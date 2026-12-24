import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho, echoActions, echoBeat, echoJob, echoLines, echoScope, echoTarget,
    stepEcho, stepEchoTouches} from '../js/echo_spring_core.js';
import {meetingChoice, springMemory} from '../js/echo_day_core.js';
import {leaveTrail} from '../js/echo_gift_core.js';
import {afterPaper, details, letterReady, mailbox, nextToy, paperGuess, paperPuzzle,
    readPaper, samePaper, sharedPaper, toys, wishes} from '../js/echo_pocket_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const sign = {shape:'star',count:1,complete:true};
const today = '2028-02-28', tomorrow = '2028-02-29', later = '2028-03-01';
const saved = {phase:'savedDay',paired:true,hand:false,seat:0,day:tomorrow,place:'bells',kept:sign};
const promise = {day:tomorrow,place:'bells',shape:'star',count:1,guest:{kind:'owl',gift:'sun'}};
const kite = {day:tomorrow,place:'bells',item:'kite',wish:'pSmile'};
const crown = {...kite,item:'crown',wish:'pBrave'};
const items = ['kite','boat','lantern','umbrella','balloon','plane','crown','pinwheel'];
const start = {near:true,seed:17,today,tomorrow,paper:readPaper()};
const due = { ...start, today:tomorrow, tomorrow:later, paper:readPaper({notes:[crown,kite]}) };
const invite = opts => ({...beginEcho(17,0,null,sign),mail:mailbox(opts.paper,opts.today)});
const word = (item,found=false) => (found?'pFound':'p') + item[0].toUpperCase() + item.slice(1);

test('the optional backlit detail stays with the helper and never makes a guess or opens a package',()=>{
    for(const item of items)for(const owner of [0,1])for(const phase of ['noteGuess','pocketGuess']){
        const p={phase,paired:true,place:'bells',seat:owner,pocket:paperPuzzle(item,owner,'bells',13)};
        const helper=1-owner;
        const extra=details[item];
        assert.ok(echoPhrase(extra));
        deny(p,helper,'holdLight');
        const both=stepEchoTouches(p,['peekPaper','peekPaper'],start);
        deny(both,owner,'holdLight');
        deny(both,helper,'say:'+extra);
        const lit=act(both,helper,'holdLight');
        deny(lit,helper,'holdLight');
        deny(lit,owner,'say:'+extra);
        const clue=say(lit,helper,extra);
        assert.deepEqual(clue.pocket.guesses,[null,null]);
        deny(clue,owner,'tearPaper');
    }
});

function act(s,i,action,opts=start) {
    const next = stepEcho(s,i,action,opts);
    assert.notEqual(next,s,s.phase+' should allow '+i+' to '+action);
    return next;
}
function deny(s,i,action,opts=start) {
    assert.equal(stepEcho(s,i,action,opts),s,s.phase+' should reject '+i+' attempting '+action);
}
function say(s,i,id,opts=start) {
    assert.ok(echoPhrase(id),id);
    const next = act(s,i,'say:'+id,opts);
    assert.deepEqual(next,{...s,speaker:i,sent:id},'a spoken line alone cannot advance a puzzle');
    return next;
}
function play(s,i,actions,opts=start) {
    return actions.reduce((p,id)=>act(p,i,id,opts),s);
}
function seal(desk,writer,note,opts) {
    const prev = play(desk,writer,['writeNote','take','fold-'+note.item,'wish-'+note.wish],opts);
    const next = act(prev,writer,'sealNote',opts);
    return {desk:next,paper:afterPaper(opts.paper,prev,next)};
}
function revealClues(s,opts) {
    const next = stepEchoTouches(s,['peekPaper','peekPaper'],opts);
    assert.deepEqual(next.pocket.seen,[true,true]);
    assert.deepEqual(s.pocket.seen,[false,false]);
    assert.deepEqual(next.pocket.guesses,[null,null]);
    assert.equal(next.phase,s.phase);
    return next;
}

test('only the sender of a future note asks a friend to wait until tomorrow',()=>{
    const desk=(notes,day)=>({phase:'noteDesk',mail:mailbox(readPaper({notes}),day),paired:true,seat:0});
    assert.deepEqual(echoLines(desk([crown,kite],today),1),['pSecret','pTomorrow']);
    assert.deepEqual(echoLines(desk([crown,kite],tomorrow),1),['pMe','pYou']);
    for(const i of [0,1]){
        const one=desk(i?[null,kite]:[crown,null],later);
        assert.deepEqual(echoLines(one,i),['pMe']);
        assert.deepEqual(echoLines(one,1-i),['pSecret','pYou']);
        deny(one,1-i,'say:pTomorrow',due);
        say(one,1-i,'pYou',due);
    }
});

test('paper storage accepts eight toys and four short wishes, never private drafts or guessed answers',()=>{
    assert.deepEqual(Object.keys(toys).sort(),[...items].sort());
    assert.deepEqual(wishes,['pSmile','pBrave','pAdventure','pRemember']);
    const clean = readPaper({
        bag:['kite','unknown','boat','kite',null,'__proto__'],
        notes:[{...crown,body:'private',guesses:['crown']},kite,kite],sent:'pSecret',coins:80,
    });
    assert.deepEqual(clean,{bag:['kite','boat'],notes:[crown,kite]});
    assert.ok(samePaper(clean,readPaper(JSON.parse(JSON.stringify(clean)))));
    assert.ok(!samePaper(clean,readPaper({notes:[kite,crown]})));
    for (const bad of [{day:'2027-02-29'},{day:'2028-13-01'},{day:'2028-02-29T00:00'},{day:1},
        {place:'spring'},{item:'owl'},{item:'constructor'},{wish:'pSecret'},{wish:'free text'}]) {
        assert.deepEqual(readPaper({notes:[kite,{...crown,...bad}]}).notes,[kite,null]);
    }
    for (const data of [null,{},false,42,{notes:'bad',bag:'kite'}])
        assert.deepEqual(readPaper(data),{notes:[null,null],bag:[]});
    for (const date of [today,tomorrow,later]) {
        const m = {day:tomorrow,place:'bells',due:date!==today};
        assert.deepEqual(mailbox(clean,date),[m,m]);
    }
});

test('a device keeps each role’s paper, appointments and trail history separate',()=>{
    const values = new Map();
    const storage = {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
    const role = (...ids)=>springMemory(echoScope(ids),()=>storage);
    const a = 'a'.repeat(16), b = 'b'.repeat(16);
    assert.ok(role(a).change(sign,null,promise));
    const trails = leaveTrail(null,promise);
    assert.ok(role(a).storeTrails(trails));
    assert.ok(role(a).storePaper(due.paper));
    assert.deepEqual(role(a).promise(sign),promise);
    assert.deepEqual(role(a).trails(),trails);
    assert.deepEqual(readPaper(role(a).paper()),due.paper);
    for (const other of [role(b),role(a,b),role(b,a)]) assert.deepEqual(readPaper(other.paper()),readPaper());
    const unavailable = springMemory(echoScope([a]),()=>{throw Error('local storage disabled');});
    assert.equal(unavailable.storePaper(due.paper),false);
    assert.deepEqual(readPaper(unavailable.paper()),readPaper());
});

test('only a booked date lets a partner privately fold, change or discard a dedication',()=>{
    deny(invite(start),0,'checkNotes');
    const early = {...invite(start),...meetingChoice(null,promise,today)};
    const manage = act(early,0,'manageDay');
    const desk = act(manage,0,'checkNotes');
    assert.equal(desk.sendDay,tomorrow);
    assert.equal(desk.place,'bells');
    deny(desk,0,'writeNote',due);
    const cover = act(desk,1,'writeNote');
    assert.equal(cover.hand,true);
    assert.equal(sharedPaper(cover),false);
    assert.deepEqual(echoActions(cover,1),['take']);
    assert.deepEqual(echoActions(cover,0),[]);
    deny(cover,0,'take');
    deny(cover,1,'fold-kite');
    const fold = act(cover,1,'take');
    assert.equal(echoTarget(fold),null);
    deny(fold,0,'fold-boat');
    deny(fold,1,'fold-owl');
    const note = act(fold,1,'fold-boat');
    assert.equal(echoBeat(note),'idle');
    assert.deepEqual(echoLines(note,1),[]);
    assert.deepEqual(echoActions(note,0),[]);
    deny(note,1,'sealNote');
    deny(note,1,'say:pSmile');
    deny(note,1,'wish-pFor');
    const draft = play(note,1,['wish-pAdventure','wish-pRemember']);
    assert.equal(draft.wish,'pRemember');
    deny(draft,0,'sealNote');
    deny(draft,1,'sealNote',{...start,today:tomorrow,tomorrow:later});
    deny(draft,1,'sealNote',{...start,paper:due.paper});
    const paused = {...draft,hand:true,covered:true};
    assert.deepEqual(echoActions(paused,1),['take']);
    deny(paused,1,'sealNote');
    const retry = play(paused,1,['take','refold']);
    assert.equal(retry.wish,null);
    assert.equal(retry.draft,null);
    const cancelled = act(retry,1,'stopNote');
    assert.equal(cancelled.phase,'noteDesk');
    assert.deepEqual(cancelled.mail,[null,null]);
    assert.equal(cancelled.wish,undefined);
    assert.equal(cancelled.draft,undefined);
    assert.deepEqual(start.paper,readPaper());
});

test('both writers may send once, to opposite slots, and neither can read early or seal a second time',()=>{
    const desk = act(saved,0,'checkNotes');
    assert.equal(desk.phase,'noteDesk');
    const first = seal(desk,0,kite,start);
    assert.deepEqual(first.paper,{bag:[],notes:[null,kite]});
    assert.deepEqual(first.desk.mail,mailbox(first.paper,today));
    assert.equal(first.desk.draft,undefined);
    assert.equal(first.desk.wish,undefined);
    const opts = {...start,paper:first.paper};
    const announced = say(say(first.desk,0,'pSecret',opts),0,'pTomorrow',opts);
    deny(announced,0,'writeNote',opts);
    deny(announced,0,'sealNote',opts);
    deny(announced,1,'findNote',opts);
    const second = seal(announced,1,crown,opts);
    assert.deepEqual(second.paper,due.paper);
    assert.deepEqual(first.paper.notes,[null,kite]);
    const early = {...start,paper:second.paper};
    assert.equal(letterReady(invite(early)),false);
    deny(invite(early),0,'checkNotes',early);
    for (const i of [0,1]) {
        deny(second.desk,i,'writeNote',early);
        deny(second.desk,i,'findNote',early);
        deny(second.desk,i,'say:pMe',early);
    }
});

test('either recipient may open first, with help from the other seat but no advance peek at the dedication',()=>{
    for (const first of [0,1]) {
        const startVisit = invite(due);
        assert.equal(letterReady(startVisit),true);
        deny(startVisit,0,'checkNotes',{...due,dual:true});
        deny(startVisit,0,'checkNotes',{...due,near:false});
        deny(startVisit,1,'checkNotes',due);
        let s = act(startVisit,0,'checkNotes',due), opts = due;
        for (const i of [first,1-first]) {
            const helper = 1-i, note = opts.paper.notes[i];
            const asked = s.phase==='noteDesk' ? say(s,i,'pMe',opts) : s;
            const p = act(asked,i,'findNote',opts);
            assert.ok(paperGuess(p));
            assert.equal(p.pocket.owner,i);
            assert.equal(echoTarget(p),note.place);
            assert.notEqual(echoJob(p,i),echoJob(p,helper));
            deny(p,i,'peekPaper',{...opts,near:false});
            deny(p,i,'try-'+note.item,opts);
            deny(p,helper,'say:'+note.wish,opts);
            for (const j of [0,1]) deny(p,j,'say:'+p.pocket.clues[j],opts);
            const both = revealClues(say(say(p,helper,'pShow',opts),i,'pHint',opts),opts);
            const clue = say(both,helper,both.pocket.clues[helper],opts);
            deny(clue,i,'say:'+clue.pocket.clues[helper],opts);
            deny(clue,helper,'try-'+note.item,opts);
            deny(clue,i,'tearPaper',opts);
            const wrongToy = clue.pocket.choices.find(id=>id!==note.item);
            const wrong = act(clue,i,'try-'+wrongToy,opts);
            assert.ok(echoLines(wrong,i).includes(word(wrongToy)));
            deny(wrong,i,'say:'+word(note.item),opts);
            const guess = act(say(wrong,helper,'pYou',opts),i,'try-'+note.item,opts);
            assert.deepEqual(guess.pocket.guesses[i],note.item);
            assert.equal(guess.pocket.guesses[helper],null);
            deny(guess,i,'say:'+word(note.item,true),opts);
            deny(guess,helper,'say:'+note.wish,opts);
            deny(guess,helper,'tearPaper',opts);
            deny(guess,i,'tearPaper',{...opts,near:false});
            const open = act(guess,i,'tearPaper',opts);
            assert.equal(echoBeat(open),'noteOpen');
            assert.equal(open.mail[i],null);
            say(open,i,'pMine',opts);
            say(open,i,'pThanks',opts);
            say(open,helper,note.wish,opts);
            say(open,helper,'pFor',opts);
            deny(open,i,'say:'+note.wish,opts);
            deny(open,i,'tearPaper',opts);
            deny(open,i,'replay',{...opts,ready:false});
            const update = afterPaper(opts.paper,guess,open);
            assert.equal(update.notes[i],null);
            assert.deepEqual(update.notes[helper],opts.paper.notes[helper]);
            assert.deepEqual(update.bag,[]);
            opts = {...opts,paper:readPaper(JSON.parse(JSON.stringify(update)))};
            deny(guess,i,'tearPaper',opts);
            deny(open,i,'findNote',opts);
            s = act(open,i,'replay',opts);
            assert.equal(s.phase,'noteOpen');
        }
        assert.deepEqual(opts.paper,readPaper());
        deny(invite(opts),0,'checkNotes',opts);
        assert.equal(act(s,1-first,'finish',opts),null);
    }
});

test('a different stored note or rolled-back calendar invalidates the old reveal',()=>{
    const desk = act(invite(due),0,'checkNotes',due);
    const early = {...due,today};
    deny(desk,1,'findNote',early);
    deny(desk,1,'findNote',start);
    const late = {...due,today:'2028-03-06',tomorrow:'2028-03-07'};
    const shown = revealClues(act(desk,1,'findNote',late),late);
    const chosen = act(shown,1,'try-kite',late);
    deny(chosen,1,'tearPaper',early);
    for (const replacement of [{item:'boat'},{wish:'pBrave'},{place:'fireflies'},{day:later}]) {
        const changed = readPaper({notes:[crown,{...kite,...replacement}]});
        deny(chosen,1,'tearPaper',{...late,paper:changed});
    }
    const opened = act(chosen,1,'tearPaper',late);
    assert.equal(opened.pocket.wish,kite.wish);
});

test('a meeting can lead to a note and then to the same guest’s waiting gift',()=>{
    const returning = {...invite(due),...meetingChoice(null,promise,tomorrow)};
    const meet = act(returning,0,'meet',due);
    const lights = play(meet,1,['attend','cool'],due);
    const bridge = play(lights,0,['warm','link'],due);
    // The controller attaches the pending trail only after storing a completed link.
    const pendingTrail = leaveTrail(null,bridge.promise).waiting;
    const lit = {...bridge,pendingTrail};
    deny(lit,0,'checkNotes',due);
    const note = play(lit,1,['checkNotes','findNote'],due);
    const shown = revealClues(note,due);
    const guess = act(shown,1,'try-kite',due);
    const open = act(guess,1,'tearPaper',due);
    const next = {...due,paper:afterPaper(due.paper,guess,open)};
    deny(open,1,'giftPath',next);
    const offer = act(open,0,'giftPath',next);
    assert.equal(offer.phase,'trailOffer');
    assert.deepEqual(offer.source,pendingTrail);
    assert.equal(offer.pocket,undefined);
    assert.equal(offer.returning,true);
    assert.deepEqual(next.paper.notes,[crown,null]);
});

test('each of eight puzzles has one shared answer and a different plausible alternative for each clue',()=>{
    for (const item of items) for (let seed=0; seed<40; seed++) {
        const p = paperPuzzle(item,seed%2,'bells',seed);
        assert.deepEqual(p,paperPuzzle(item,seed%2,'bells',seed));
        assert.deepEqual(new Set(p.clues),new Set(toys[item]));
        assert.equal(p.choices.length,3);
        assert.equal(new Set(p.choices).size,3);
        assert.ok(p.choices.includes(item));
        assert.ok(echoPhrase(word(item)) && echoPhrase(word(item,true)));
        const matches = p.choices.filter(id=>p.clues.every(c=>toys[id].includes(c)));
        assert.deepEqual(matches,[item]);
        for (const clue of p.clues) {
            assert.ok(echoPhrase(clue));
            assert.equal(p.choices.filter(id=>toys[id].includes(clue)).length,2);
        }
    }
});

function bloom(opener) {
    const pendingTrail = leaveTrail(null,promise).waiting;
    const offer = act({...invite(start),pendingTrail},0,'giftPath');
    const startPath = act(offer,1,'enterTrail');
    const clues = act(act(startPath,0,'traceSide'),1,'countTrail');
    const aim = play(clues,1,['compareTrail','aimRight']);
    const guessing = act(act(aim,0,'addPower'),1,'testTrail');
    const both = act(act(guessing,opener,'guessFlower'),1-opener,'guessWheel');
    return act(both,opener,'openBud');
}

test('the friend’s paper toy goes to the seat that did not reveal the bud, even after replay',()=>{
    for (const opener of [0,1]) {
        const i = 1-opener;
        const old = bloom(opener);
        assert.equal(old.trail.opener,opener);
        const replay = act(old,1,'replay');
        deny(replay,opener,'followPaper');
        deny(replay,i,'followPaper',{...start,ready:false});
        deny(replay,i,'followPaper',{...start,near:false});
        const s = act(replay,i,'followPaper');
        assert.equal(s.phase,'pocketGuess');
        assert.equal(s.pocket.owner,i);
        assert.equal(echoTarget(s),promise.place);
        const clues = revealClues(s,start);
        const [correct,wrong] = [s.pocket.item,s.pocket.choices.find(k=>k!==s.pocket.item)];
        const one = act(clues,i,'try-'+wrong);
        deny(one,i,'tearPaper');
        const both = act(one,opener,'try-'+correct);
        deny(both,opener,'tearPaper');
        const missed = act(both,i,'tearPaper');
        say(missed,i,'pWow');
        deny(missed,i,'say:pKnew');
        const retry = act(both,i,'try-'+correct);
        const opened = act(say(retry,i,word(correct)),i,'tearPaper');
        assert.equal(opened.phase,'pocketOpen');
        say(opened,i,word(correct,true));
        say(opened,i,'pKnew');
        say(opened,opener,'youKnew');
        deny(opened,i,'tearPaper');
        deny(opened,0,'sowSun',{...start,ready:false});
        const pact = act(opened,0,'sowDrop');
        assert.equal(pact.phase,'trailPact');
        assert.deepEqual(pact.nextGuest,{kind:'owl',gift:'drop'});
        assert.equal(act(opened,1,'another').phase,'tourOffer');
        assert.equal(act(opened,1,'finish'),null);
    }
});

test('both touches must be available before the first contact; a pair cannot reveal or seal',()=>{
    const desk = act(saved,0,'checkNotes');
    assert.equal(stepEchoTouches(desk,['writeNote','writeNote'],start),desk);
    const paper = act(bloom(0),1,'followPaper');
    const action = 'try-'+paper.pocket.item;
    const secondSaw = act(paper,1,'peekPaper');
    assert.deepEqual(echoActions(secondSaw,1),[]);
    assert.equal(stepEchoTouches(secondSaw,['peekPaper',action],start),secondSaw);
    const firstSaw = act(paper,0,'peekPaper');
    assert.equal(stepEchoTouches(firstSaw,[action,'peekPaper'],start),firstSaw);
    for (const opts of [{dual:true},{ready:false},{near:false}])
        assert.equal(stepEchoTouches(paper,['peekPaper','peekPaper'],{...start,...opts}),paper);
    for (const input of [null,{},[],['peekPaper'],[null,'peekPaper'],['peekPaper',42],[{},action]])
        assert.equal(stepEchoTouches(paper,input,start),paper);

    const seen = revealClues(paper,start);
    const guess = stepEchoTouches(seen,[action,action],start);
    assert.deepEqual(guess.pocket.guesses,[paper.pocket.item,paper.pocket.item]);
    for (const input of [[action,'tearPaper'],['tearPaper','tearPaper'],['try-owl',action],[action,'sealNote']])
        assert.equal(stepEchoTouches(guess,input,start),guess);
    const privateNote = play(invite(due),0,['checkNotes','findNote'],due);
    const clues = revealClues(privateNote,due);
    assert.equal(stepEchoTouches(clues,['try-crown','try-crown'],due),clues);
    assert.deepEqual(clues.pocket.guesses,[null,null]);
});

test('eight distinct paper toys per cycle, no immediate repeats and no consumption of sealed mail',()=>{
    const prior = [bloom(1),bloom(0)];
    let paper = due.paper, last;
    for (let cycle=0; cycle<5; cycle++) {
        const found = [];
        for (let i=0; i<items.length; i++) {
            const recipient = i%2;
            const opts = {...due,paper,seed:cycle*100+i};
            const s = act(prior[recipient],recipient,'followPaper',opts);
            const item = s.pocket.item;
            assert.equal(item,nextToy(paper.bag,opts.seed));
            assert.notEqual(item,last);
            const both = revealClues(s,opts);
            const attempts = both.pocket.choices.slice(0,2);
            const guessing = stepEchoTouches(both,attempts.map(k=>'try-'+k),opts);
            assert.deepEqual(guessing.pocket.guesses,attempts);
            deny(guessing,1-recipient,'tearPaper',opts);
            deny(guessing,recipient,'tearPaper',{...opts,near:false});
            const open = act(guessing,recipient,'tearPaper',opts);
            found.push(item);
            last = item;
            const next = afterPaper(paper,guessing,open);
            assert.deepEqual(next.bag,found);
            assert.deepEqual(next.notes,due.paper.notes);
            paper = readPaper(JSON.parse(JSON.stringify(next)));
        }
        assert.deepEqual(new Set(found),new Set(items));
    }
});
