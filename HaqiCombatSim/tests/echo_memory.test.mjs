import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho, echoActions, echoLines, echoTarget, stepEcho, stepEchoTouches} from '../js/echo_spring_core.js';
import {deedLine, memoryAlbum, momentFrom, readKeepsakes, readMoment, readMoments,
    returningGift, talkAbout, toyKeys, whereLine} from '../js/echo_memory_core.js';
import {afterPaper, mailbox, readPaper, toys} from '../js/echo_pocket_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';
import {memoryButton} from '../js/views/adventure/echo_memory_view.js';

const sign={shape:'star',count:2,complete:true};
const today='2028-02-28',tomorrow='2028-02-29';
const opts={near:true,seed:17,today,tomorrow,paper:readPaper()};
const friend={type:'friend',key:'fox',place:'fireflies',detail:'tap'};
const rescue={type:'rescue',key:'two',place:'spring'};

test('identical presents identify their recipients, and plain guesses describe what we did together',()=>{
    const album=memoryAlbum([friend],[0,1].map(owner=>({moment:friend,gift:'kite',owner})));
    assert.equal(album.length,2);
    assert.match(memoryButton({album},'album-0'),/^一号的风筝/);
    assert.match(memoryButton({album},'album-1'),/^二号的风筝/);
    for(const [first,label] of [['boat','猜得一样'],['plane','猜得不同']]){
        const moments=[{type:'toy',key:'boat',detail:[first,'boat'],place:'bells'}];
        assert.equal(memoryButton({moments},'stamp-0'),'帆船 · '+label);
    }
});
const bloom={type:'bloom',key:'lily',place:'bells',detail:3};
const toy={type:'toy',key:'kite',place:'fireflies',detail:['boat','kite'],changed:0};
const note={day:tomorrow,place:'bells',item:'crown',wish:'pRemember'};
const otherPlace=place=>place==='bells'?'fireflies':'bells';

function act(s,i,action,options=opts){
    const next=stepEcho(s,i,action,options);
    assert.notEqual(next,s,s.phase+' should let seat '+i+' '+action);
    return next;
}
function play(s,i,actions,options=opts){
    return actions.reduce((p,id)=>act(p,i,id,options),s);
}
function deny(s,i,action,options=opts){
    assert.equal(stepEcho(s,i,action,options),s,s.phase+' should prevent seat '+i+' from '+action);
}
function checkSpeech(s,i){
    const lines=echoLines(s,i);
    assert.ok(lines.length);
    for(const id of lines){
        assert.ok(echoPhrase(id)?.en,id);
        assert.deepEqual(act(s,i,'say:'+id),{...s,speaker:i,sent:id});
    }
}
function complete(s,i,action,expected){
    deny(s,1-i,action);
    deny(s,i,action,{...opts,ready:false});
    const next=act(s,i,action);
    assert.deepEqual(momentFrom(s,action),expected);
    assert.equal(momentFrom(s,'replay'),null);
    assert.equal(momentFrom(next,action),null);
    return next;
}

test('a rescue records the flashes at the spring only when the boat reaches home',()=>{
    const start=beginEcho(17);
    const accepted=act(act(start,0,'side'),1,'accept');
    const second=act(accepted,0,'touch');
    const reeds=play(second,1,['touch','explore',start.clue,'search','carry','follow','take','request']);
    const shore=play(reeds,0,[...Array(start.flashes).fill('tap'),'confirm','rescue','light']);
    assert.equal(momentFrom(shore,'home'),null);
    const sail=play(shore,1,['boat','sail']);
    complete(sail,1,'home',{...rescue,key:start.flashes===1?'one':'two'});
});

test('the actual detour, bloom and first guesses survive the three reveals',()=>{
    const scout=act(act(beginEcho(17),0,'roam'),1,'joinTour');
    const route=play(act(scout,0,'readSite'),1,['readTrick','chooseRoute',otherPlace(scout.site)]);
    const retry=play(route,0,[scout.trick+'It','changeRoute']);
    assert.equal(momentFrom(retry,'uncover'),null);
    const rustle=act(act(retry,1,scout.site),0,scout.trick+'It');
    const found=complete(rustle,1,'uncover',{type:'friend',key:scout.kind,place:scout.site,detail:scout.trick,miss:true});
    const offer=act(act(found,1,'drop'),0,'giftPath');
    const trail=act(offer,1,'enterTrail');
    const {side,beats,secret}=trail.trail;
    const aim=play(act(trail,0,'traceSide'),1,['countTrail','compareTrail',side==='left'?'aimLeft':'aimRight']);
    const guess=act(play(aim,0,Array(beats).fill('addPower')),1,'testTrail');
    deny(guess,0,'openBud');
    const both=stepEchoTouches(guess,['guessFlower','guessWheel'],opts);
    const opened=complete(both,0,'openBud',{type:'bloom',key:secret==='wheel'?'waterwheel':'lily',place:scout.site,detail:beats});
    const puzzle=act(opened,1,'followPaper');
    const {item,choices}=puzzle.pocket;
    const wrong=choices.find(k=>k!==item);
    const peek=stepEchoTouches(puzzle,['peekPaper','peekPaper'],opts);
    const first=stepEchoTouches(peek,['try-'+item,'try-'+wrong],opts);
    const revised=act(first,1,'try-'+item);
    complete(revised,1,'tearPaper',{type:'toy',key:item,place:scout.site,detail:[item,wrong],changed:1});
    assert.equal(talkAbout(momentFrom(revised,'tearPaper'),1,0)[0],'mChanged');
    assert.equal(talkAbout(momentFrom(revised,'tearPaper'),0,0)[0],'mGuess');
});

test('only bounded copies of valid discoveries enter a note or album',()=>{
    assert.deepEqual(toyKeys,Object.keys(toys));
    const invalid=[null,42,'fox',{}, {...rescue,key:'three'},{...rescue,place:'bells'},
        {...friend,type:'constructor'},{...friend,key:'__proto__'},{...friend,detail:'sail'},{...friend,place:'spring'},
        {...bloom,key:'flower'},{...bloom,detail:'3'},{...bloom,detail:0},{...bloom,detail:4},
        {...toy,key:'toString'},{...toy,detail:Array(2)},{...toy,detail:['boat']},{...toy,detail:['kite','foo']},
        {...toy,detail:['boat',null]},{...toy,detail:['boat','kite','boat']}];
    for(const bad of invalid){
        assert.equal(readMoment(bad),null);
        assert.deepEqual(readPaper({notes:[{...note,moment:bad}]}).notes,[note,null]);
        assert.deepEqual(readKeepsakes([{moment:bad,gift:'kite',owner:1}]),[]);
    }
    for(const m of [rescue,friend,bloom,toy]){
        const raw={...m,name:'hidden',sent:'hidden',draft:'hidden',guesses:['secret']};
        assert.deepEqual(readMoment(raw),m);
        assert.deepEqual(readPaper({notes:[null,{...note,moment:raw}]}).notes[1],{...note,moment:m});
    }
    const raw={...toy,detail:[...toy.detail],changed:1};
    const copy=readMoment(raw);
    raw.detail[1]='crown';
    assert.deepEqual(copy,{type:'toy',key:'kite',place:'fireflies',detail:['boat','kite']});
    assert.deepEqual(readMoment({...friend,miss:'true'}),friend);
    assert.deepEqual(readMoments([rescue,friend,{...friend,key:'owl'},bloom]),[rescue,friend,bloom]);
    const row={moment:friend,gift:'crown',owner:1};
    assert.deepEqual(readKeepsakes([{...row,owner:'1'},{...row,gift:'constructor'},null,{...row,draft:'secret'}]),[row]);
    assert.equal(readKeepsakes(Array(6).fill(row)).length,4);
    assert.deepEqual(memoryAlbum([friend,toy,rescue],[row]),[row,{moment:toy,owner:0},{moment:rescue,owner:1}]);
    assert.deepEqual(memoryAlbum([{...friend,detail:'blow'}],[row]),[row,{moment:{...friend,detail:'blow'},owner:0}]);
});

function draft(writer,moments){
    const saved={phase:'savedDay',paired:true,hand:false,seat:0,day:tomorrow,place:note.place,kept:sign};
    const desk=act(saved,0,'checkNotes');
    const covered=act(desk,writer,'writeNote',{...opts,moments});
    deny(covered,writer,'addMemory');
    deny(covered,1-writer,'take');
    return play(covered,writer,['take','fold-'+note.item,'wish-'+note.wish]);
}
function seal(signing,writer){
    const next=act(signing,writer,'sealNote');
    const paper=afterPaper(opts.paper,signing,next);
    assert.equal(paper.notes[writer],null);
    assert.equal(paper.keepsakes,undefined);
    assert.equal(next.stamp,undefined);
    assert.equal(next.moments,undefined);
    assert.deepEqual(next.mail,mailbox(paper,today));
    assert.deepEqual(next.mail[1-writer],{day:tomorrow,place:note.place,due:false});
    deny(next,writer,'writeNote',{...opts,paper});
    deny(next,1-writer,'findNote',{...opts,paper});
    return readPaper(JSON.parse(JSON.stringify(paper)));
}
function open(paper,recipient){
    const due={...opts,paper,today:tomorrow,tomorrow:'2028-03-01'};
    const invite={...beginEcho(17,0,null,sign),mail:mailbox(paper,tomorrow)};
    const desk=act(invite,0,'checkNotes',due);
    deny(desk,1-recipient,'findNote',due);
    deny(desk,recipient,'findNote',{...opts,paper});
    const guess=act(desk,recipient,'findNote',due);
    assert.equal(echoTarget(guess),note.place);
    const both=stepEchoTouches(guess,['peekPaper','peekPaper'],due);
    const chosen=act(both,recipient,'try-'+note.item,due);
    for(const s of [guess,both,chosen]){
        assert.equal(s.pocket.moment,undefined);
        for(const i of [0,1])for(const action of ['seeMemory','recallGift','say:mRemember'])deny(s,i,action,due);
    }
    deny(chosen,recipient,'tearPaper',{...due,paper:readPaper()});
    deny(chosen,1-recipient,'tearPaper',due);
    const opened=act(chosen,recipient,'tearPaper',due);
    assert.equal(momentFrom(chosen,'tearPaper'),null);
    const saved=afterPaper(paper,chosen,opened);
    assert.deepEqual(saved.notes,[null,null]);
    assert.deepEqual(saved.bag,[]);
    return {opened,saved};
}

test('a cancelled stamp or an older plain gift keeps the normal note and leaves no keepsake',()=>{
    const plain=draft(0,[]);
    deny(plain,0,'addMemory');
    const stamp=act(draft(0,[friend]),0,'addMemory');
    deny(stamp,1,'stamp-0');
    deny(stamp,0,'stamp-1');
    deny(stamp,0,'sealNote');
    const signed=act(stamp,0,'stamp-0');
    assert.equal(act(signed,0,'stopNote').stamp,undefined);
    for(const s of [plain,act(stamp,0,'backStamp'),play(signed,0,['addMemory','noStamp'])]){
        const paper=seal(s,0);
        assert.deepEqual(paper.notes,[null,note]);
        const {opened,saved}=open(paper,1);
        deny(opened,1,'seeMemory');
        deny(opened,1,'recallGift');
        assert.deepEqual(echoLines(opened,0),['pFor',note.wish]);
        assert.deepEqual(saved,readPaper());
    }
});

function revisit(offer,row,effect){
    const {moment:m,owner}=row,partner=1-owner;
    assert.deepEqual(offer.memory,row);
    assert.equal(echoTarget(offer),null);
    deny(offer,owner,'joinMemory');
    deny(offer,owner,'decline');
    assert.equal(act(offer,partner,'decline'),null);
    const look=act(offer,partner,'joinMemory');
    const trace=String(m.type==='friend'||m.type==='bloom'?m.detail:m.key);
    assert.ok(look.memory.choices.includes(trace));
    assert.ok(!echoLines(look,owner).includes(deedLine(m)));
    assert.ok(!echoLines(look,partner).includes(whereLine(m)));
    const one=act(look,partner,'peekMemory');
    deny(one,owner,'compareMemory');
    deny(one,partner,'peekMemory');
    const both=act(one,owner,'peekMemory');
    assert.ok(echoLines(both,owner).includes(deedLine(m)));
    assert.ok(echoLines(both,partner).includes(whereLine(m)));
    for(const i of [0,1])checkSpeech(both,i);
    deny(both,partner,'compareMemory');
    const find=act(both,owner,'compareMemory');
    assert.equal(echoTarget(find),null);
    deny(find,owner,'trace-'+trace);
    deny(find,partner,'place-'+m.place);
    const wrong=act(find,owner,'place-'+otherPlace(m.place));
    deny(wrong,partner,'visitMemory');
    const mistake=play(wrong,partner,['trace-'+look.memory.choices.find(k=>k!==trace),'visitMemory']);
    assert.equal(mistake.memory.miss,'both');
    const justPlace=play(mistake,partner,['trace-'+trace,'visitMemory']);
    assert.equal(justPlace.memory.miss,'place');
    assert.equal(echoTarget(mistake),null);
    const retry=act(mistake,owner,'repeatMemory');
    assert.deepEqual(retry.memory.seen,[false,false]);
    const again=stepEchoTouches(retry,['peekMemory','peekMemory'],opts);
    const fixed=play(again,owner,['compareMemory','place-'+m.place]);
    const missed=act(fixed,partner,'visitMemory');
    assert.equal(missed.memory.miss,'trace');
    assert.equal(echoTarget(missed),null);
    const correct=act(missed,partner,'trace-'+trace);
    deny(correct,owner,'visitMemory');
    let sky=act(correct,partner,'visitMemory');
    assert.equal(echoTarget(sky),m.place);
    for(const [lead,weather] of [[owner,'wind'],[partner,'rain'],[owner,'rain'],[partner,'wind']]){
        assert.equal(sky.memory.owner,lead);
        assert.equal(sky.memory.weather,null);
        deny(sky,lead,weather,{near:false});
        deny(sky,1-lead,weather);
        deny(sky,1-lead,'launchMemory');
        const ready=act(sky,lead,weather);
        deny(ready,lead,'launchMemory');
        deny(ready,1-lead,'launchMemory',{near:false});
        const rise=act(ready,1-lead,'launchMemory');
        assert.equal(rise.phase,'memoryRise');
        assert.equal(rise.memory.weather,weather);
        assert.equal(rise.memory.visitor,row.visitor);
        assert.equal(echoTarget(rise),m.place);
        assert.deepEqual(echoLines(rise,owner),[effect,row.gift?'mFromYou':'mOurs']);
        assert.deepEqual(echoLines(rise,partner),['mTogether','mAgain']);
        deny(rise,partner,'say:mFromYou');
        checkSpeech(rise,owner);
        assert.deepEqual(act(rise,1-lead,'replay').memory,rise.memory);
        assert.equal(act(rise,lead,'finish'),null);
        sky=act(rise,lead,'otherSky');
    }
}

for(const [m,effect] of [[rescue,'mSwing'],[friend,'mShip'],[bloom,'mParasol'],[toy,'mTrain']]){
    test('one '+m.type+' gift opens tomorrow and returns to its own landmark in both weathers',()=>{
        for(const recipient of [0,1]){
            const writer=1-recipient;
            const signed=play(draft(writer,[m]),writer,['addMemory','stamp-0']);
            deny(signed,writer,'sealNote',{...opts,tomorrow:'2028-03-01'});
            const paper=seal(signed,writer);
            assert.deepEqual(paper.notes[recipient],{...note,moment:m});
            const {opened,saved}=open(paper,recipient);
            assert.deepEqual(opened.pocket.moment,m);
            deny(opened,writer,'seeMemory');
            deny(opened,writer,'recallGift');
            const talk=act(opened,recipient,'seeMemory');
            for(const i of [0,1]){
                assert.deepEqual(echoLines(talk,i),talkAbout(m,i,recipient));
                checkSpeech(talk,i);
            }
            assert.deepEqual(echoLines(act(talk,recipient,'closeMemory'),writer),['mRemember',note.wish]);
            const row={moment:m,gift:note.item,owner:recipient};
            assert.deepEqual(readPaper(saved).keepsakes,[row]);
            const offer=act(opened,recipient,'recallGift');
            const album=memoryAlbum([],readPaper(saved).keepsakes);
            const invite={...beginEcho(42),hasAlbum:true};
            const shelf=act(invite,0,'memories',{...opts,album});
            deny(shelf,0,'album-1');
            const fromAlbum=act(shelf,0,'album-0');
            assert.deepEqual(fromAlbum.memory,offer.memory);
            deny(fromAlbum,0,'joinMemory');
            assert.equal(act(fromAlbum,1,'decline'),null);
            assert.equal(act(fromAlbum,1,'joinMemory').memory.owner,recipient);
            revisit(offer,row,effect);
        }
    });
}

test('an ordinary shared memory can be revisited without claiming a gift',()=>{
    const invite=beginEcho(17);
    deny(invite,0,'memories');
    const album=memoryAlbum([rescue],[]);
    const shelf=act({...invite,hasAlbum:true},0,'memories',{...opts,album});
    assert.deepEqual(echoActions(shelf,0),['album-0','finish']);
    revisit(act(shelf,0,'album-0'),album[0],'mSwing');
});

test('on a later discovery only the recipient can bring an opened gift and its new visitor along',()=>{
    const scout=act(act(beginEcho(18),0,'roam'),1,'joinTour');
    const seen=stepEchoTouches(scout,['readSite','readTrick'],opts);
    const route=play(seen,1,['chooseRoute',scout.site]);
    const found=act(act(route,0,scout.trick+'It'),1,'uncover');
    const sealed=seal(play(draft(0,[rescue]),0,['addMemory','stamp-0']),0);
    const {saved}=open(sealed,1);
    const [row]=saved.keepsakes;
    const another={moment:toy,gift:'boat',owner:0};
    assert.equal(returningGift([row],'__proto__'),null);
    assert.deepEqual(returningGift([row,another],'fox',1),{...another,visitor:'fox'});
    assert.deepEqual(returningGift([row,another],'fox',2),{...row,visitor:'fox'});
    for(const action of ['sun','drop']){
        for(const paper of [readPaper(),sealed,readPaper({keepsakes:[{...row,moment:null}]})]){
            const normal=act(found,1,action,{...opts,paper});
            assert.equal(normal.visitingGift,undefined);
            for(const i of [0,1])deny(normal,i,'bringAlong');
        }
        const present=act(found,1,action,{...opts,paper:saved});
        const visiting={...row,visitor:scout.kind};
        assert.deepEqual(present.visitingGift,visiting);
        assert.deepEqual(saved.keepsakes,[row]);
        assert.ok(echoLines(present,1).includes('mFromYou'));
        deny(present,0,'say:mFromYou');
        deny(present,0,'bringAlong');
        revisit(act(present,1,'bringAlong'),visiting,'mSwing');
    }
});
