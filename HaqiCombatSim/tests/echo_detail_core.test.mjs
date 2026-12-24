import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho,echoActions,echoBeat,echoLines,echoTarget,stepEcho,stepEchoTouches} from '../js/echo_spring_core.js';
import {afterAnswer,answerMail,readAnswer} from '../js/echo_answer_core.js';
import {animals,detailWords,nextSecret,readTracks,recordTrack} from '../js/echo_detail_core.js';
import {toyKeys} from '../js/echo_memory_core.js';
import {readPaper} from '../js/echo_pocket_core.js';
import {meetingChoice,springMemory} from '../js/echo_day_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const sign={shape:'moon',count:3,complete:true};
const today='2028-02-28',tomorrow='2028-02-29';
const toy={type:'toy',place:'bells',key:'kite',detail:['boat','kite'],changed:0};
const pin={part:0,why:2};
const letter={day:today,place:'bells',gift:'kite',word:'aBest',token:'feather',moment:toy,pin};
const opts={near:true,seed:37,today,tomorrow,day:tomorrow,paper:readPaper()};
const roundTrip=paper=>readPaper(JSON.parse(JSON.stringify(paper)));

function act(s,seat,id,options=opts){
    const next=stepEcho(s,seat,id,options);
    assert.notEqual(next,s,s.phase+' must allow '+seat+' to '+id);
    return next;
}
function play(s,seat,ids,options){
    return ids.reduce((state,id)=>act(state,seat,id,options),s);
}
function block(s,seat,id,options=opts){
    assert.equal(stepEcho(s,seat,id,options),s,s.phase+' must reject '+id+' by '+seat);
}
function desk(options){
    const invite={...beginEcho(37,0,null,sign),...answerMail(options.paper,options.today)};
    return act(invite,0,'answers',options);
}
function open(recipient=0,answer=letter){
    const paper=readPaper({answers:recipient?[null,answer]:[answer,null]});
    const options={...opts,paper};
    return act(desk(options),recipient,'readAnswer',options);
}
function draft(author,moment){
    const source={phase:'noteOpen',paired:true,seat:author,kept:sign,place:'bells',
        pocket:{owner:author,item:'kite',place:'bells',moment}};
    return play(source,author,['writeAnswer','take','ink-aBest','feather']);
}
function seal(state,action='sendAnswer',options=opts){
    const sent=act(state,state.seat,action,options);
    assert.equal(sent.phase,'answerSent');
    return roundTrip(afterAnswer(options.paper,state,sent));
}
function checkSpeech(s){
    for(const i of [0,1]){
        const ids=echoLines(s,i);
        assert.ok(ids.length&&ids.length<=2);
        for(const id of ids){
            assert.ok(echoPhrase(id)?.en,id);
            const spoken=act(s,i,'say:'+id);
            assert.deepEqual(spoken,{...s,speaker:i,sent:id});
        }
    }
}

test('details refer to two real events in the gift, including an abandoned guess and a detour',()=>{
    for(const [moment,words] of [
        [toy,['pBoat','pFoundKite']],
        [{...toy,detail:['kite','plane'],changed:1},['pPlane','pFoundKite']],
        [{...toy,detail:['kite','kite'],changed:undefined},['mSame','pFoundKite']],
        [{type:'friend',place:'fireflies',key:'fox',detail:'tap'},['mTap','mFox']],
        [{type:'friend',place:'bells',key:'owl',detail:'blow',miss:true},['mMiss','mOwl']],
        [{type:'bloom',place:'bells',key:'waterwheel',detail:2},['mWater2','waterwheel']],
        [{type:'bloom',place:'fireflies',key:'sunflower',detail:3},['mLight3','sunflower']],
        [{type:'rescue',place:'spring',key:'one'},['mOne','dBoth']],
        [{type:'rescue',place:'spring',key:'two'},['mTwo','dBoth']]
    ]){
        const stored=readAnswer({...letter,moment});
        assert.deepEqual(detailWords(stored.moment),words);
        for(const part of [0,1]){
            const ask=act(open(0,{...stored,pin:{part,why:2}}),0,'tellMe');
            const recall=act(ask,1,'revealDetail');
            assert.deepEqual(echoLines(recall,1),[words[part],'dCare']);
            checkSpeech(recall);
        }
    }
});

test('damaged details and unrelated private fields are discarded without dropping valid old mail',()=>{
    const plain={...letter};
    delete plain.pin;
    for(const bad of [null,{},'0',[],{part:1},{part:true,why:1},{part:'0',why:0},{part:-1,why:0},
        {part:2,why:1},{part:0,why:3},{part:0,why:1.5},{part:0,why:'constructor'}]){
        assert.deepEqual(readAnswer({...letter,pin:bad}),plain);
    }
    for(const moment of [null,{}, {...toy,key:'toString'}]){
        const old=readAnswer({...letter,moment});
        assert.equal(old.pin,undefined);
        assert.equal(open(1,old).phase,'answerRead');
    }
    assert.equal(open(0,plain).phase,'answerRead');
    block(draft(0,null),0,'pinDetail');
    const dirty={...letter,pin:{...pin,message:'raw'},guessPart:1,guessWhy:1,speaker:1,asked:true};
    const paper=roundTrip({answers:[dirty,null],endings:[null,{...dirty,sky:'moon'}],
        tracks:['snail','snail','owl','moth',null,{},'bird']});
    assert.deepEqual(paper.answers,[letter,null]);
    assert.deepEqual(paper.endings,[null,{...letter,sky:'moon'}]);
    assert.deepEqual(paper.tracks,['snail','moth']);
    assert.deepEqual(readTracks('snail'),[]);
    assert.deepEqual(readPaper({tracks:['constructor']}),readPaper());
});

test('only the author sees the pin editor, can revise it or clear it, and may seal a plain reply',()=>{
    for(const i of [0,1]){
        const other=1-i,start=draft(i,toy);
        const editor=act(start,i,'pinDetail');
        block(editor,i,'keepPin');
        block(editor,i,'part-2');
        block(editor,i,'why-3');
        const first=act(editor,i,'part-0');
        block(first,i,'keepPin');
        const chosen=act(first,i,'why-2');
        for(const s of [editor,first,chosen]){
            assert.equal(s.phase,'answerPin');
            assert.equal(echoBeat(s),'idle');
            assert.equal(echoTarget(s),null);
            assert.deepEqual(echoActions(s,other),[]);
            for(const seat of [i,other]){
                assert.deepEqual(echoLines(s,seat),[]);
                block(s,seat,'sendAnswer');
                block(s,seat,'say:dCare');
            }
            for(const id of ['part-1','why-1','keepPin','cancelPin'])block(s,other,id);
        }
        const paused={...chosen,hand:true,covered:true};
        assert.deepEqual(echoActions(paused,i),['take']);
        block(paused,other,'take');
        const kept=play(paused,i,['take','keepPin']);
        assert.deepEqual(kept.pin,pin);
        assert.equal(kept.draft,undefined);
        const revisit=play(kept,i,['pinDetail','why-1','part-1']);
        assert.deepEqual(act(revisit,i,'cancelPin').pin,pin);
        assert.deepEqual(seal(act(revisit,i,'keepPin')).answers[other].pin,{part:1,why:1});
        assert.equal(seal(act(revisit,i,'clearPin')).answers[other].pin,undefined);
        assert.equal(act(kept,i,'cancelAnswer').phase,'noteOpen');
        block(kept,i,'sendAnswer',{...opts,today:tomorrow});
        const sealed=act(kept,i,'delayAnswer');
        assert.doesNotMatch(JSON.stringify(sealed),/"pin"|"why"|"draft"/);
        const paper=seal(kept,'delayAnswer');
        assert.deepEqual(paper.answers[other],{...letter,day:tomorrow});
        const waiting=desk({...opts,paper});
        assert.doesNotMatch(JSON.stringify(waiting),/pin|kite|boat|feather/);
        block(waiting,other,'readAnswer',{...opts,paper});
        const returned={...opts,paper,today:tomorrow};
        const due=desk(returned);
        block(due,i,'readAnswer',returned);
        assert.equal(act(due,other,'readAnswer',returned).phase,'answerGuess');
    }
});

test('the reader may guess, change their mind, request help or just ask; the author opens the secret',()=>{
    for(const i of [0,1]){
        const other=1-i,start=open(i);
        assert.equal(echoBeat(start),'answerGuess');
        assert.equal(echoTarget(start),'bells');
        const alternative=open(i,{...letter,pin:{part:1,why:1}});
        for(const seat of [i,other]){
            assert.deepEqual(echoLines(start,seat),echoLines(alternative,seat));
            assert.deepEqual(echoActions(start,seat),echoActions(alternative,seat));
            for(const id of ['revealDetail','readOn','starPath','say:dCare','say:pBoat'])block(start,seat,id);
        }
        block(start,other,'tryDetail-0');
        block(start,i,'tryWhy-2');
        block(start,i,'giveHint');
        const hint=act(act(start,i,'say:dClue'),other,'giveHint');
        assert.ok(echoLines(hint,other).includes('dFirst'));
        assert.ok(echoLines(act(alternative,other,'giveHint'),other).includes('dLast'));
        const part=act(hint,i,'tryDetail-1');
        assert.ok(echoLines(part,i).includes('dWhy'));
        block(part,other,'tryWhy-0');
        const why=act(part,i,'tryWhy-1');
        block(why,i,'revealDetail');
        block(why,other,'revealDetail',{...opts,near:false});
        const retry=act(why,i,'guessAgain');
        assert.equal(retry.guessPart,undefined);
        assert.equal(retry.guessWhy,undefined);
        assert.equal(retry.hint,undefined);
        const recall=act(why,other,'revealDetail');
        assert.equal(echoBeat(recall),'answerRecall');
        assert.deepEqual(echoLines(recall,other),['pBoat','dCare']);
        block(recall,other,'readOn');
        block(recall,i,'flipMemory');
        const swapped=act(recall,other,'flipMemory');
        assert.deepEqual(echoLines(swapped,other),['dWhich','dWhy']);
        assert.equal(echoLines(swapped,i)[0],detailWords(recall.answer.moment)[1-recall.answer.pin.part]);
        assert.equal(act(swapped,other,'flipMemory').flipped,false);
        const direct=act(act(start,i,'tellMe'),other,'revealDetail');
        const right=act(play(retry,i,['tryDetail-0','tryWhy-2']),other,'revealDetail');
        for(const scene of [start,hint,part,why,recall,direct,right])checkSpeech(scene);
        for(const scene of [recall,direct,right]){
            const read=act(scene,i,'readOn');
            assert.equal(read.phase,'answerRead');
            assert.deepEqual(read.answer,letter);
            assert.equal(read.guessWhy,undefined);
            assert.equal(act(read,other,'decline'),null);
        }
    }
});

function ending(reader,again=false){
    const slots=row=>reader?[null,row]:[row,null];
    const options={...opts,paper:readPaper({
        answers:slots(again?{...letter,day:tomorrow}:letter),
        endings:again?slots({...letter,sky:'star'}):undefined,
        notes:[null,{day:tomorrow,place:'bells',item:'boat',wish:'pSmile'}],
        keepsakes:[{gift:'kite',owner:reader,moment:toy}]
    })};
    const author=1-reader;
    const ask=play(desk(options),reader,[again?'againAnswer':'readAnswer','tellMe'],options);
    const recall=act(ask,author,'revealDetail',options);
    const read=act(recall,reader,'readOn',options);
    const route=act(again?read:act(read,reader,'starPath',options),author,'joinAnswer',options);
    const prepared=play(route,reader,['go-bells','untie'],options);
    const held=act(prepared,author,'steady',options);
    const rise=act(held,author,'launchAnswer',options);
    const paper=roundTrip(afterAnswer(options.paper,held,rise));
    assert.deepEqual(paper.endings[reader],{...letter,sky:'star'});
    if(again)assert.deepEqual(paper,options.paper);
    else assert.equal(paper.answers,undefined);
    return {rise,options:{...options,paper}};
}

test('a reply to a reply can choose its own detail without silently copying the old one',()=>{
    for(const reader of [0,1]){
        const {rise,options}=ending(reader);
        block(rise,1-reader,'writeAnswer',options);
        const reply=play(rise,reader,['writeAnswer','take','shell','ink-aLaugh'],options);
        assert.equal(reply.pin,undefined);
        const plain=seal(reply,'sendAnswer',options);
        assert.equal(plain.answers[1-reader].pin,undefined);
        assert.deepEqual(plain.answers[1-reader].moment,toy);
        const fresh=play(reply,reader,['pinDetail','part-1','why-1','keepPin'],options);
        const delayed=seal(fresh,'delayAnswer',options);
        assert.deepEqual(delayed.answers[1-reader],{...letter,token:'shell',word:'aLaugh',day:tomorrow,pin:{part:1,why:1}});
        assert.deepEqual(delayed.endings,options.paper.endings);
        assert.equal(act(rise,1-reader,'otherEnding').phase,'answerRead');
    }
});

test('the hidden detail changes the route and its meaning changes the gesture, across all four endings',()=>{
    for(const token of ['feather','shell'])for(const sky of ['star','moon']){
        const branch=(part,why)=>nextSecret({...letter,token,sky,pin:{part,why}},[]);
        const flash=key=>nextSecret({...letter,token,sky,pin:{part:0,why:2},moment:{type:'rescue',key,place:'spring'}},[]);
        assert.notEqual(flash('one').place,flash('two').place);
        assert.notEqual(branch(0,0).place,branch(1,0).place);
        assert.equal(new Set([0,1,2].map(why=>branch(0,why).move)).size,3);
        assert.deepEqual(new Set([0,1].flatMap(part=>[0,1,2].map(why=>branch(part,why).key))),new Set(animals));
    }
});

test('all 192 routes collect six friends, then keep a rolling history without immediate duplicates',()=>{
    for(const token of ['feather','shell'])for(const sky of ['star','moon'])for(const gift of toyKeys){
        for(const part of [0,1])for(const why of [0,1,2]){
            const answer={...letter,token,sky,gift,pin:{part,why}};
            let tracks=[];
            for(let n=0;n<18;n++){
                const secret=nextSecret(answer,tracks,n+37);
                assert.equal(secret.index,Math.min(n,animals.length));
                assert.notEqual(secret.key,tracks.at(-1));
                if(n<animals.length)assert.ok(!tracks.includes(secret.key));
                tracks=recordTrack(tracks,secret);
                assert.equal(tracks.at(-1),secret.key);
                if(n>=5)assert.deepEqual(new Set(tracks),new Set(animals));
            }
        }
    }
});

function nest(start,inviter,options){
    const invite=act(start,inviter,'tracks',options);
    assert.equal(echoBeat(invite),'answerSearch');
    assert.equal(echoTarget(invite),null);
    block(invite,inviter,'followTracks');
    const back=act(invite,1-inviter,'backEnding',options);
    assert.equal(back.phase,'answerRise');
    const retried=act(back,back.reader,'tracks',{...options,seed:options.seed+99});
    assert.deepEqual(retried.secret,invite.secret);
    assert.deepEqual(retried.puzzle,invite.puzzle);
    assert.equal(retried.finder,invite.finder);
    const search=act(invite,1-inviter,'followTracks',options);
    const {finder,secret}=search,seek='seek-'+secret.place;
    block(search,1-finder,seek);
    const miss=act(search,finder,seek==='seek-bells'?'seek-fireflies':'seek-bells');
    assert.ok(miss.miss);
    assert.equal(echoTarget(miss),null);
    const found=act(miss,finder,seek);
    assert.equal(echoTarget(found),secret.place);
    assert.equal(echoBeat(found),'answerNest');
    for(const s of [invite,search,miss,found])checkSpeech(s);
    return found;
}

function help(found,options){
    const {finder,secret:{move,key}}=found,helper=1-finder;
    block(found,finder,'shine');
    block(found,helper,move);
    block(found,finder,'unveil');
    const lit=act(found,helper,'shine');
    const miss=act(lit,finder,move==='fan'?'water':'fan');
    assert.ok(miss.lit&&miss.miss);
    block(miss,finder,'unveil');
    const gestures=move==='knock'?['knock','knock']:[move];
    const assisted=play(found,finder,gestures);
    block(assisted,finder,'unveil');
    assert.ok(act(assisted,helper,'shine').aided);
    assert.ok(play(miss,finder,gestures).aided);
    const pair=finder?['shine',move]:[move,'shine'];
    for(const denied of [{near:false},{ready:false},{dual:true}]){
        assert.equal(stepEchoTouches(found,pair,{...options,...denied}),found);
    }
    assert.equal(stepEchoTouches(found,[...pair].reverse(),options),found);
    let ready=stepEchoTouches(found,pair,options);
    assert.ok(ready.lit);
    if(move==='knock'){
        assert.ok(ready.knocked&&!ready.aided);
        block(ready,finder,'unveil');
        ready=act(ready,finder,'knock');
    }
    assert.ok(ready.aided);
    assert.equal(ready.phase,'answerWho');
    block(ready,helper,'unveil');
    block(ready,finder,'unveil');
    const marks=act(act(ready,helper,'countRipples'),finder,'seeMark');
    const choices=echoActions(marks,helper).filter(id=>id.startsWith('predict-'));
    assert.equal(new Set(choices).size,4);
    assert.ok(choices.includes('predict-'+key));
    block(marks,finder,choices[0]);
    const wrong=act(marks,helper,choices.find(id=>id!=='predict-'+key));
    assert.notEqual(wrong.prediction,key);
    const right=act(wrong,helper,'predict-'+key);
    assert.equal(right.prediction,key);
    const why=act(right,finder,'checkWho');
    const puzzle=act(act(why,finder,'lookTool'),helper,'lookObject');
    const open=act(puzzle,helper,'skipWhy');
    block(open,finder,'unveil',{...opts,near:false});
    block(open,helper,'unveil');
    for(const state of [ready,marks,why,puzzle,open])checkSpeech(state);
    return open;
}

test('twelve visits alternate finders, survive reloads and preserve sealed mail on old endings',()=>{
    const {rise,options}=ending(1,true);
    const history=[],places=new Set(),moves=new Set();
    let current=rise,inviter=rise.reader;
    for(let j=0;j<12;j++){
        options.seed=37+j;
        const scene=nest(current,inviter,options);
        const {finder,secret}=scene;
        assert.equal(finder,j%2);
        assert.notEqual(secret.key,history.at(-1));
        history.push(secret.key);
        places.add(secret.place);
        moves.add(secret.move);
        const ready=help(scene,options);
        const reveal=act(ready,finder,'unveil');
        assert.equal(echoBeat(reveal),'answerFind');
        checkSpeech(reveal);
        const before=options.paper;
        options.paper=roundTrip(afterAnswer(before,ready,reveal));
        const {mark,beats,tool,object}=ready.puzzle;
        const entry={key:secret.key,finder,mark,beats,tool,object};
        assert.deepEqual(options.paper,{...before,tracks:[...new Set([...history].reverse())].reverse(),
            clueBook:[entry,...(before.clueBook||[]).filter(r=>r.key!==secret.key)]});
        const repeat=act(reveal,finder,'lookAgain');
        assert.deepEqual(repeat.secret,secret);
        assert.deepEqual(afterAnswer(options.paper,reveal,repeat),options.paper);
        block(repeat,finder,'unveil');
        block(repeat,1-finder,'lookAgain');
        assert.equal(act(reveal,finder,'finish'),null);
        if(j===3){
            const replay=act(desk(options),1,'againAnswer',options);
            assert.equal(replay.again,true);
            const recall=act(act(replay,1,'tellMe'),0,'revealDetail');
            const route=act(act(recall,1,'readOn'),0,'joinAnswer');
            current=play(play(route,1,['go-bells','untie']),0,['steady','launchAnswer']);
            inviter=current.reader;
        }else{
            current=repeat;
            inviter=1-finder;
        }
    }
    assert.deepEqual(new Set(history.slice(0,6)),new Set(animals));
    assert.equal(options.paper.clueBook.length,animals.length);
    assert.deepEqual(moves,new Set(['water','fan','knock']));
    assert.deepEqual(places,new Set(['spring','bells','fireflies']));
    assert.doesNotMatch(JSON.stringify(options.paper),/prediction|purpose|mismatch|inspected|guessPart|guessWhy|hint|draft/);
});

test('a discovery can start a new sign or a mutually accepted appointment for the following day',()=>{
    const {rise,options}=ending(0);
    const ready=help(nest(rise,0,options),options);
    const found=act(ready,ready.finder,'unveil'),inviter=1-ready.finder;
    assert.equal(act({...found,kept:null},inviter,'makeSign').phase,'shape');
    const plan=act(found,inviter,'plan');
    assert.deepEqual(plan.kept,sign);
    const proposal=act(plan,inviter,'fireflies');
    assert.equal(act(proposal,1-inviter,'decline'),null);
    const counter=act(proposal,1-inviter,'counter');
    const ask=play(counter,inviter,['agreeMeet','askDay']);
    block(ask,inviter,'keepDay');
    assert.equal(act(ask,1-inviter,'noDay').phase,'booked');
    const saved=act(ask,1-inviter,'keepDay');
    const data=new Map();
    const storage=()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)});
    const memory=()=>springMemory('haqi.echo-spring.v1.test',storage);
    const {day,place,shape,count}=saved;
    assert.equal(memory().change(sign,null,{day,place,shape,count}),true);
    const promise=memory().promise(sign);
    assert.equal(meetingChoice(null,promise,today).date,null);
    const home={...beginEcho(37,0,null,sign),...meetingChoice(null,promise,tomorrow)};
    assert.equal(home.date,'bells');
    const returned=act(act(home,0,'meet'),1,'attend');
    assert.equal(echoTarget(returned),'bells');
    const both=stepEchoTouches(returned,['warm','cool'],opts);
    assert.equal(act(both,0,'link').phase,'bridge');
});
