import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho,echoActions,echoBeat,echoLines,echoTarget,stepEcho,stepEchoTouches} from '../js/echo_spring_core.js';
import {afterPaper,mailbox,readPaper} from '../js/echo_pocket_core.js';
import {afterAnswer,answerMail,endingLine,readAnswer} from '../js/echo_answer_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const sign={shape:'moon',count:2,complete:true};
const today='2028-02-28',tomorrow='2028-02-29';
const opts={near:true,seed:37,today,tomorrow,paper:readPaper()};
const remembered={type:'friend',key:'owl',place:'fireflies',detail:'blow',miss:true};

function act(s,i,action,options=opts){
    const t=stepEcho(s,i,action,options);
    assert.notEqual(t,s,s.phase+' should let seat '+i+' '+action);
    return t;
}
function play(s,i,actions,options=opts){
    return actions.reduce((p,id)=>act(p,i,id,options),s);
}
function deny(s,i,action,options=opts){
    assert.equal(stepEcho(s,i,action,options),s,s.phase+' must prevent seat '+i+' from '+action);
}
function checkLines(s,i,options){
    const ids=echoLines(s,i);
    assert.ok(ids.length>0&&ids.length<=2);
    for(const id of ids){
        assert.ok(echoPhrase(id)?.en,id);
        assert.deepEqual(act(s,i,'say:'+id,options),{...s,speaker:i,sent:id});
    }
}

function unwrap(recipient,gift='kite',moment=remembered,base=opts){
    const note={day:today,place:'bells',item:gift,wish:'pRemember',moment};
    const notes=[0,1].map(i=>i===recipient?note:base.paper.notes[i]);
    const paper=readPaper({...base.paper,notes}),options={...base,paper};
    const invite={...beginEcho(37,0,null,sign),mail:mailbox(paper,today)};
    const desk=act(invite,0,'checkNotes',options);
    const parcel=act(desk,recipient,'findNote',options);
    const both=stepEchoTouches(parcel,['peekPaper','peekPaper'],options);
    const guessed=act(both,recipient,'try-'+gift,options);
    for(const i of [0,1])deny(guessed,i,'writeAnswer',options);
    const opened=act(guessed,recipient,'tearPaper',options);
    return {opened,options:{...options,paper:readPaper(afterPaper(paper,guessed,opened))}};
}

function unwrappedToy(i){
    const pendingTrail={kind:'bunny',place:'bells',gift:'sun',shape:'moon',count:2};
    const invite={...beginEcho(opts.seed),pendingTrail};
    const look=act(act(invite,0,'giftPath'),1,'enterTrail');
    const pair=stepEchoTouches(look,['traceSide','countTrail'],opts);
    const aim=play(pair,1,['compareTrail',look.trail.side==='left'?'aimLeft':'aimRight']);
    const powered=play(aim,0,Array(look.trail.beats).fill('addPower'));
    const first=act(act(powered,1,'testTrail'),1-i,'guessFlower');
    const bud=act(act(first,i,'guessWheel'),1-i,'openBud');
    const clues=stepEchoTouches(act(bud,i,'followPaper'),['peekPaper','peekPaper'],opts);
    const {item,choices}=clues.pocket;
    const one=act(clues,1-i,'try-'+item);
    const revised=play(one,i,['try-'+choices.find(k=>k!==item),'try-'+item]);
    const opened=act(revised,i,'tearPaper');
    return {opened,options:{...opts,paper:afterPaper(opts.paper,revised,opened)}};
}

function send({opened,options},author,token='feather',delayed=false){
    const draft=play(opened,author,['writeAnswer','take','ink-aNext',token],options);
    const sent=act(draft,author,delayed?'delayAnswer':'sendAnswer',options);
    assert.equal(sent.phase,'answerSent');
    const paper=readPaper(JSON.parse(JSON.stringify(afterAnswer(options.paper,draft,sent))));
    assert.ok(paper.answers?.[1-author]);
    assert.equal(paper.answers[1-author].day,delayed?options.tomorrow:options.today);
    assert.equal(paper.answers[1-author].token,token);
    assert.equal(paper.answers[1-author].word,'aNext');
    assert.equal(act(sent,author,'backGift',{...options,paper}).phase,opened.phase);
    return {...options,paper};
}
function visit(options){
    const invite={...beginEcho(37,0,null,sign),...answerMail(options.paper,options.today)};
    deny(invite,0,'answers',{...options,dual:true});
    deny(invite,0,'answers',{...options,near:false});
    return act(invite,0,'answers',options);
}

test('old notes still work, and saving copies only validated fields for two seats',()=>{
    const original={notes:[{day:today,place:'bells',item:'boat',wish:'pBrave'},null],bag:['crown']};
    assert.deepEqual(readPaper(original),original);
    assert.equal(answerMail(original,today).hasAnswers,false);
    const row={day:tomorrow,gift:'kite',word:'aBest',token:'feather',place:'bells'};
    for(const fields of [{gift:'toString'},{token:'rain'},{day:'2027-02-29'},{word:'aYou'},{place:'unknown'}]){
        assert.equal(readAnswer({...row,...fields}),null);
    }
    assert.equal(readAnswer(row,true),null);
    assert.equal(readAnswer({...row,sky:'constructor'},true),null);
    const bad={...row,sky:'moon',message:'private',guest:'nobody',moment:{type:'friend',key:'fox'}};
    assert.deepEqual(readPaper({...original,answers:[bad,null,row],endings:[null,bad]}),
        {...original,answers:[row,null],endings:[null,{...row,sky:'moon'}]});
    const simple=send(unwrap(0,'crown',null),0);
    assert.equal(simple.paper.answers[1].gift,'crown');
    assert.equal(simple.paper.answers[1].moment,undefined);
    assert.deepEqual(echoLines(act(visit(simple),1,'readAnswer',simple),0),['aLead','aSky']);
});

test('only the actual opener can reply, without exposing a draft to the other hand',()=>{
    for(const author of [0,1]){
        const other=1-author;
        const {opened,options}=unwrap(author);
        deny(opened,other,'writeAnswer',options);
        deny(opened,author,'writeAnswer',{...options,ready:false});
        const cover=act(opened,author,'writeAnswer',options);
        assert.equal(cover.hand,true);
        assert.equal(echoBeat(cover),'idle');
        assert.equal(echoTarget(cover),null);
        assert.deepEqual(echoActions(cover,author),['take']);
        assert.deepEqual(echoActions(cover,other),[]);
        for(const seat of [0,1])assert.deepEqual(echoLines(cover,seat),[]);
        deny(cover,other,'take',options);
        const draft=act(cover,author,'take',options);
        deny(draft,author,'ink-constructor',options);
        deny(draft,author,'say:aBest',options);
        deny(draft,author,'sendAnswer',options);
        const ink=act(draft,author,'ink-aBest',options);
        deny(ink,author,'delayAnswer',options);
        const chosen=act(ink,author,'feather',options);
        for(const action of ['ink-aLaugh','shell','sendAnswer','delayAnswer'])deny(chosen,other,action,options);
        assert.deepEqual(echoLines(chosen,other),[]);
        assert.deepEqual(echoActions(chosen,other),[]);
        assert.equal(echoBeat(chosen),'idle');
        const changed=play(chosen,author,['ink-aLaugh','shell'],options);
        assert.equal(act(changed,author,'cancelAnswer',options).phase,'noteOpen');
        deny(changed,author,'sendAnswer',{...options,today:tomorrow});
        const sent=act(changed,author,'delayAnswer',options);
        const paper=afterAnswer(options.paper,changed,sent);
        assert.equal(paper.answers[other].word,'aLaugh');
        assert.equal(paper.answers[other].token,'shell');
        assert.doesNotMatch(JSON.stringify(sent),/aLaugh|shell/);
        deny(changed,author,'sendAnswer',{...options,paper});
        assert.equal(stepEchoTouches(chosen,['sendAnswer','sendAnswer'],options),chosen);
    }
});

test('a shared paper bag also recalls the original guess, the one who changed it and the companion',()=>{
    for(const i of [0,1]){
        const bag=unwrappedToy(i);
        const {item,first}=bag.opened.pocket;
        deny(bag.opened,1-i,'writeAnswer',bag.options);
        const {paper}=send(bag,i,'shell');
        const reply=paper.answers[1-i];
        assert.equal(reply.guest,'bunny');
        assert.deepEqual(reply.moment,{type:'toy',key:item,detail:first,changed:i,place:'bells'});
        assert.deepEqual(paper.bag,[item]);
        assert.equal(paper.keepsakes,undefined);
    }
});

test('swapping leaders when revisiting a present preserves its recipient and the original visitor',()=>{
    const {opened,options}=unwrap(0);
    const invite=act(opened,0,'recallGift',options);
    const one=play(invite,1,['joinMemory','peekMemory'],options);
    const find=play(one,0,['peekMemory','compareMemory','place-fireflies'],options);
    const sky=play(find,1,['trace-blow','visitMemory'],options);
    const wind=act(sky,0,'wind',options);
    const switchRoles=act(act(wind,1,'launchMemory',options),0,'otherSky',options);
    const rain=act(switchRoles,1,'rain',options);
    const rise=act(rain,0,'launchMemory',options);
    assert.equal(rise.memory.owner,1);
    deny(rise,1,'writeAnswer',options);
    const {paper}=send({opened:rise,options},0);
    assert.equal(paper.answers[1].guest,'owl');
    assert.deepEqual(paper.answers[1].moment,remembered);
    assert.equal(paper.answers[1].place,remembered.place);
});

test('both recipients can write before either opens a reply, and only the correct seat can read it when due',()=>{
    const second=send(unwrap(1),1,'feather',true);
    const otherNote={day:tomorrow,place:'bells',item:'crown',wish:'pRemember'};
    const posted={...second,paper:readPaper({...second.paper,notes:[null,otherNote]})};
    const first=send(unwrap(0,'boat',null,posted),0,'shell');
    const {paper}=first;
    assert.deepEqual(paper.notes,[null,otherNote]);
    assert.deepEqual(paper.answers[0],second.paper.answers[0]);
    assert.deepEqual(paper.keepsakes,second.paper.keepsakes);
    const desk=visit(first);
    assert.doesNotMatch(JSON.stringify(desk),/aNext|shell|feather|owl|kite|boat/);
    deny(desk,0,'readAnswer',first);
    const read=act(desk,1,'readAnswer',first);
    assert.deepEqual(read.answer,paper.answers[1]);
    assert.equal(act(read,0,'decline',first),null);
    const route=act(act(read,1,'starPath',first),0,'joinAnswer',first);
    const seek=play(route,1,['go-spring','push'],first);
    const ready=act(seek,0,'steady',first);
    const rise=act(ready,0,'launchAnswer',first);
    const done=afterAnswer(paper,ready,rise);
    assert.deepEqual(done.answers,[second.paper.answers[0],null]);
    assert.deepEqual(done.notes,[null,otherNote]);
    assert.deepEqual(done.keepsakes,paper.keepsakes);
    const late={...first,today:'2028-03-04',tomorrow:'2028-03-05'};
    const reopened=visit(late);
    deny(reopened,0,'readAnswer',first);
    deny(reopened,0,'readAnswer',{...late,paper:readPaper()});
    const due=act(reopened,0,'readAnswer',late);
    assert.equal(due.answer.token,'feather');
    assert.equal(due.answer.guest,'owl');
    assert.deepEqual(due.answer.moment,remembered);
    assert.equal(act(due,0,'finish',late),null);
    const {opened,options}=unwrap(1,otherNote.item,null,late);
    const blocked=act(opened,1,'writeAnswer',options);
    assert.ok(blocked.blocked);
    assert.equal(act(blocked,1,'backGift',options).phase,'noteOpen');
    deny(blocked,1,'sendAnswer',options);
});

const routes=[
    ['feather','star','bells','untie','lift','aKite'],
    ['feather','moon','fireflies','untie','lift','aBalloon'],
    ['shell','star','spring','pop','push','aGarden'],
    ['shell','moon','bells','pop','push','aWhale']
];
for(const [token,sky,landmark,light,heavy,ending] of routes){
    test(token+' + '+sky+' takes both partners to '+landmark+' and requires aid for the original toy',()=>{
        for(const reader of [0,1]){
            const author=1-reader;
            const gift=reader?'boat':'kite';
            const aid=reader?heavy:light,wrongAid=reader?light:heavy;
            const options=send(unwrap(author,gift),author,token);
            const {paper}=options;
            const desk=visit(options);
            deny(desk,author,'readAnswer',options);
            const read=act(desk,reader,'readAnswer',options);
            assert.equal(echoTarget(read),'bells');
            assert.ok(echoLines(read,author).includes('mOwl'));
            deny(read,author,'joinAnswer',options);
            deny(read,author,sky+'Path',options);
            const choice=play(read,reader,[sky==='moon'?'starPath':'moonPath',sky+'Path'],options);
            assert.equal(choice.answer.sky,sky);
            deny(choice,reader,'joinAnswer',options);
            const together=(mine,theirs)=>reader?[theirs,mine]:[mine,theirs];
            assert.equal(stepEchoTouches(choice,together(sky+'Path','joinAnswer'),options),choice);
            assert.equal(act(choice,author,'decline',options),null);
            const route=act(choice,author,'joinAnswer',options);
            assert.equal(echoTarget(route),null);
            deny(route,author,'go-'+landmark,options);
            const miss=act(route,reader,landmark==='spring'?'go-bells':'go-spring',options);
            assert.ok(miss.miss);
            assert.equal(echoTarget(miss),null);
            assert.equal(act(miss,author,'rethinkAnswer',options).answer.sky,null);
            const seek=act(miss,reader,'go-'+landmark,options);
            assert.equal(echoTarget(seek),landmark);
            assert.deepEqual(seek.answer.ready,[false,false]);
            deny(seek,reader,'steady',options);
            deny(seek,author,aid,options);
            deny(seek,author,'steady',{...options,near:false});
            deny(seek,reader,aid,{...options,ready:false});
            const touch=together(aid,'steady');
            for(const blocked of [{near:false},{ready:false},{dual:true}]){
                assert.equal(stepEchoTouches(seek,touch,{...options,...blocked}),seek);
            }
            assert.equal(stepEchoTouches(seek,together('steady',aid),options),seek);
            const both=stepEchoTouches(seek,touch,options);
            assert.equal(both.phase,'answerHelp');
            assert.deepEqual(both.answer.ready,[true,true]);
            const mistaken=stepEchoTouches(seek,together(wrongAid,'steady'),options);
            assert.ok(mistaken.miss);
            assert.ok(mistaken.answer.ready[author]&&!mistaken.answer.ready[reader]);
            const hold=act(seek,author,'steady',options);
            const wrong=act(hold,reader,wrongAid,options);
            assert.ok(wrong.miss);
            assert.ok(wrong.answer.ready[author]);
            assert.ok(!wrong.answer.ready[reader]);
            deny(wrong,author,'launchAnswer',options);
            const ready=act(wrong,reader,aid,options);
            const paused=act(ready,author,'letGo',options);
            assert.ok(paused.answer.ready[reader]);
            deny(paused,author,'launchAnswer',options);
            assert.deepEqual(stepEchoTouches(paused,touch,options).answer.ready,[true,true]);
            const resume=act(paused,author,'steady',options);
            assert.deepEqual(resume.answer.ready,[true,true]);
            assert.equal(stepEchoTouches(resume,together(aid,'launchAnswer'),options),resume);
            const fromOtherSide=act(act(seek,reader,aid,options),author,'steady',options);
            assert.deepEqual(fromOtherSide.answer.ready,resume.answer.ready);
            for(const s of [read,choice,route,seek,resume])for(const i of [0,1])checkLines(s,i,options);
            deny(resume,reader,'launchAnswer',options);
            deny(resume,author,'launchAnswer',{...options,near:false});
            const rise=act(resume,author,'launchAnswer',options);
            assert.equal(echoBeat(rise),'answerRise');
            assert.equal(endingLine(rise.answer),ending);
            assert.equal(echoLines(rise,reader)[0],ending);
            assert.equal(rise.answer.gift,gift);
            assert.equal(act(rise,author,'plan',options).phase,'plan');
            const noSign={...rise,kept:null};
            deny(noSign,reader,'makeSign',options);
            const firstSign=act(noSign,author,'makeSign',options);
            assert.equal(firstSign.phase,'shape');
            assert.equal(firstSign.seat,0);
            assert.equal(echoTarget(firstSign),'fireflies');
            assert.deepEqual(act(rise,author,'replay',options).answer,rise.answer);
            deny(rise,author,'writeAnswer',options);
            deny(rise,author,'launchAnswer',options);
            const saved=readPaper(afterAnswer(paper,resume,rise));
            assert.equal(saved.answers,undefined);
            assert.equal(saved.endings[reader].sky,sky);
            assert.deepEqual(saved.keepsakes,paper.keepsakes);
            const next={...options,paper:saved};
            const shelf=visit(next);
            deny(shelf,reader,'readAnswer',next);
            deny(shelf,author,'againAnswer',next);
            const again=act(shelf,reader,'againAnswer',next);
            assert.equal(again.answer.sky,sky);
            assert.equal(again.answer.gift,gift);
            const back=send({opened:rise,options:next},reader,token==='shell'?'feather':'shell');
            assert.equal(back.paper.answers[author].gift,gift);
            assert.deepEqual(back.paper.endings,saved.endings);
        }
    });
}

test('reliving either branch of an old ending preserves a newer sealed reply for the same seat',()=>{
    const base=send(unwrap(1),1,'shell');
    const old={...base.paper.answers[0],token:'feather',sky:'star'};
    const paper=readPaper({...base.paper,endings:[old,null]});
    const options={...base,paper};
    const desk=visit(options);
    const again=act(desk,0,'againAnswer',options);
    assert.equal(again.answer.token,'feather');
    function relive(read,place){
        const route=act(read,1,'joinAnswer',options);
        const seek=play(route,0,['go-'+place,'untie'],options);
        const ready=act(seek,1,'steady',options);
        const rise=act(ready,1,'launchAnswer',options);
        const saved=afterAnswer(paper,ready,rise);
        assert.deepEqual(saved.answers,base.paper.answers);
        assert.deepEqual(saved.endings,[old,null]);
        return rise;
    }
    const rise=relive(again,'bells');
    const choose=act(rise,1,'otherEnding',options);
    const different=relive(act(choose,0,'moonPath',options),'fireflies');
    assert.notEqual(endingLine(rise.answer),endingLine(different.answer));
    const fresh=act(visit(options),0,'readAnswer',options);
    assert.equal(fresh.answer.token,'shell');
    assert.equal(fresh.again,false);
});
