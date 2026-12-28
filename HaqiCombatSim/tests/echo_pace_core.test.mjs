import assert from 'node:assert/strict';
import test from 'node:test';
import {matchLeaf} from './echo_leaf_helper.mjs';
import {echoJob,echoLines,stepEcho,stepEchoTouches} from '../js/echo_spring_core.js';
import {answerMail,afterAnswer} from '../js/echo_answer_core.js';
import {readPaper} from '../js/echo_pocket_core.js';
import {crossActions,crossChoice,crossKeys,crossMenu} from '../js/echo_cross_core.js';
import {approachPair,lastCatch,beats,waitWord} from '../js/echo_pace_core.js';
import {waiting} from '../js/echo_wait_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';
import {crossButton,crossObservation,crossPrompt,crossStatus,crossStory} from '../js/views/adventure/echo_cross_view.js';

const seats=[0,1];
const roots=['path','kitten','bunny','boat','plant','bird'];
const projects=['snail','moth','frog','seal','bird','hedgehog'].map((key,i)=>({
    key,place:'spring',tool:'parcel',object:'kite',leader:0,power:'glow',target:'egg',
    scene:['fog','fog','rain','rain','heat','heat'][i],first:i%2
}));
const journal=key=>({projects:key.split(/(?=[A-Z])/).map(k=>projects[roots.indexOf(k.toLowerCase())])});

// Every visit starts at the shared desk with just a serialized paper. Only
// the game's own transitions may record a choice or complete a promise.
function visit(raw,seed=1,today='2026-12-24'){
    let paper=readPaper(JSON.parse(JSON.stringify(raw)));
    let s={phase:'answerDesk',paired:true,hand:false,seat:0,...answerMail(paper,today)};
    const options=()=>({near:true,ready:true,paper,today,seed:seed++});
    function advance(next,action){
        assert.ok(next&&next!==s,[s.stage,action].join(' '));
        paper=afterAnswer(paper,s,next);
        s=next;
        return s;
    }
    const tap=(i,id)=>advance(stepEcho(s,i,id,options()),id);
    const both=(a,b=a)=>advance(stepEchoTouches(s,[a,b],options()),a+' / '+b);
    const blocked=(i,id)=>assert.equal(stepEcho(s,i,id,options()),s,id);
    const say=(i,id)=>tap(i,'say:'+id);
    function discuss(){
        matchLeaf(both('crossPeek'),tap);
        both('crossGuess-2');
        both('crossOpen');
        return tap(1,'crossTalk');
    }
    return {tap,both,blocked,say,discuss,get state(){return s;},get paper(){return paper;}};
}

test('48 distinct waits fit the two panels and register a forecast and request in all four languages',()=>{
    assert.deepEqual(Object.keys(waiting),crossKeys);
    const rows=Object.values(waiting).flat(2);
    assert.equal(rows.length,48);
    for(const [field,max] of Object.entries({clue:8,forecast:16,change:16,assist:6,act:6,ending:18})){
        for(const r of rows){
            assert.match(r[field],/\p{Script=Han}/u);
            assert.ok(r[field].length>=2&&r[field].length<=max,[field,r[field]].join(' '));
        }
    }
    for(const field of ['clue','forecast','change','ending']){
        assert.equal(new Set(rows.map(r=>r[field])).size,48,field);
    }
    let number=51;
    for(const key of crossKeys)for(const i of seats)for(const n of [0,1]){
        const r=waiting[key][i][n];
        assert.notEqual(r.assist,r.act);
        for(const ask of [false,true]){
            const id=waitWord(key,i,n,ask);
            const words=ask?{en:r.ask,zh:'能帮我'+r.assist+'吗？',ja:r.askJa,ko:r.askKo}:
                {en:r.en,zh:r.forecast,ja:r.ja,ko:r.ko};
            assert.match(words.en,/[a-z]/i);
            assert.match(words.ja,/\p{Script=Hiragana}/u);
            assert.match(words.ko,/\p{Script=Hangul}/u);
            for(const [lang,text] of Object.entries(words)){
                const phrase=echoPhrase(id,lang);
                assert.equal(phrase.text,text,id);
                assert.equal(phrase.draft,'D-echo-spring-duo-19-'+number,id);
                assert.equal(/[?？]$/.test(text),ask,id);
            }
            number++;
        }
    }
});

// Count the visible moves independently, including the one-beat gust.
function arrival({distance,delay,boost}){
    assert.ok([1,2,3].includes(distance)&&[0,1,2].includes(delay));
    assert.ok(boost===0||boost===1&&distance>1&&delay===0);
    let turn=0;
    while(distance>0){
        turn++;
        if(turn>delay)distance-=turn===1&&boost?2:1;
    }
    return turn;
}

test('every pair of roads can meet, and each clue with its first catcher permits either ending',()=>{
    const routes=[];
    for(const distance of [1,2,3]){
        for(const delay of [0,1,2])routes.push({distance,delay,boost:0});
        if(distance>1)routes.push({distance,delay:0,boost:1});
    }
    const outcomes=new Map(),pairs=new Set();
    for(let seed=1;seed<=8192;seed++){
        const pace=approachPair(seed);
        assert.deepEqual(approachPair(seed),pace);
        for(const r of pace)assert.equal(beats(r),arrival(r));
        pairs.add(JSON.stringify(pace));
    }
    assert.equal(pairs.size,121);
    for(const a of routes)for(const b of routes)for(const starter of seats){
        const pace=[a,b],count=arrival(a)+arrival(b);
        assert.ok(pairs.has(JSON.stringify(pace)));
        let side=starter;
        for(let n=1;n<count;n++)side=1-side;
        assert.equal(lastCatch(pace,starter),side);
        for(const i of seats){
            const key=JSON.stringify([i,starter,pace[i]]);
            if(!outcomes.has(key))outcomes.set(key,new Set());
            outcomes.get(key).add(side);
        }
    }
    assert.equal(outcomes.size,44);
    for(const options of outcomes.values())assert.equal(options.size,2);
});

test('each player can ask about distance and timing, but cannot quote an unseen route',()=>{
    const motions=new Set();
    for(let seed=1;seed<=32;seed++){
        const v=visit(journal('pathBoat'),seed);
        const {pace,arrives}=v.tap(0,'crossStart').cross;
        matchLeaf(v.both('crossPeek'),v.tap);
        const i=seed%2,j=1-i;
        const r=pace[j],steps='pSteps'+r.distance;
        const move=r.boost?'pWind':r.delay?'pRest'+r.delay:'pGoNow';
        if(seed%3===1)v.tap(j,'crossGuess-1');
        const hint=v.tap(i,'crossHint');
        assert.doesNotMatch(crossStatus(hint,j)||'',/步/);
        v.say(i,'pFar');
        v.blocked(j,'say:'+steps);
        v.say(j,'xWait');
        v.say(i,'pStay');
        v.tap(j,'crossHint');
        v.say(i,'pFar');
        v.say(j,steps);
        v.say(i,'pMove');
        v.say(j,move);
        motions.add(move);
        assert.ok(crossStatus(v.state,j).includes(r.distance+'步'));
        assert.ok(crossStatus(v.state,j).includes(r.boost?'顺风':r.delay?'等'+r.delay+'拍':'直接走'));
        v.both('crossGuess-0','crossGuess-1');
        const opened=v.both('crossOpen');
        assert.equal(crossStatus(opened,arrives),'猜中啦');
        for(const k of seats){
            const name=crossButton(opened,'crossGuess-'+k,k);
            assert.ok(crossPrompt(opened).includes(name+arrival(pace[k])+'拍'));
        }
        assert.equal(v.paper.crosses,undefined);
    }
    assert.deepEqual(motions,new Set(['pGoNow','pWind','pRest1','pRest2']));
});

// Use live draws with opposite forecasts. Saving the already helped side
// by mistake would otherwise be invisible whenever the two variants agree.
function draws(key){
    const cases=new Map();
    for(let seed=1;seed<=128&&cases.size<4;seed++){
        const v=visit(journal(key),seed);
        const {arrives,outlook}=v.tap(0,'crossStart').cross;
        if(outlook[0]!==outlook[1])cases.set(arrives+'/'+outlook[0],seed);
    }
    assert.equal(cases.size,4,key);
    return cases.values();
}

test('the kitten and kite conversation can change a plan, but only the two taps can seal it',()=>{
    const key='kittenPlant';
    const v=[...draws(key)].map(seed=>visit(journal(key),seed))
        .find(game=>game.tap(0,'crossStart').cross.outlook[0]===1);
    v.discuss();
    v.tap(0,'crossCheck');
    v.say(1,'pSee');
    v.tap(1,'crossCheck');
    v.tap(0,'crossPick-0');
    v.say(1,'pRisk');
    v.say(0,waitWord(key,0,1));
    v.say(1,'pChange');
    assert.deepEqual(v.state.votes,[0,null]);
    v.tap(1,'crossPick-1');
    v.say(0,'xKittenPlant1Why');
    assert.ok(echoLines(v.state,1).includes('xKittenPlant1B'));
    v.say(1,waitWord(key,1,0));
    v.say(0,'pChange');
    assert.deepEqual(v.state.votes,[0,1]);
    v.blocked(0,'crossYes');
    v.tap(0,'crossPick-1');
    v.say(1,'xKittenPlant1Why');
    v.say(0,waitWord(key,0,1));
    v.say(1,'pChange');
    v.say(0,'pRisk');
    v.say(1,waitWord(key,1,0));
    assert.deepEqual(v.state.votes,[1,1]);
    assert.deepEqual(v.state.readyPair,[false,false]);
    assert.equal(v.paper.crosses,undefined);
    v.both('crossYes');
    const back=visit(v.paper);
    const due=back.tap(1,'crossReturn');
    assert.equal(crossStory(due,true)[1],waiting.kittenPlant[0][1].change);
});

test('Why offers a forecast only if the speaker saw it and it supports their own vote',()=>{
    const key='boatPlant';
    for(const seed of draws(key))for(const i of seats)for(const vote of seats)for(const scan of [true,false]){
        const v=visit(journal(key),seed);
        const {outlook}=v.tap(0,'crossStart').cross;
        v.discuss();
        v.tap(1-i,'crossCheck');
        if(scan)v.tap(i,'crossCheck');
        v.tap(i,'crossPick-'+vote);
        v.tap(1-i,'crossPick-'+(1-vote));
        const line=end=>crossChoice(v.state,vote,end);
        v.say(1-i,line('Why'));
        const report=waitWord(key,i,outlook[i]);
        const supports=outlook[i]===0?vote===i:vote!==i;
        const expected=scan&&supports?report:line('A');
        assert.deepEqual(echoLines(v.state,i),[expected,line('B')]);
        if(expected!==report)v.blocked(i,'say:'+report);
        v.say(i,expected);
        v.say(1-i,expected===report?'pChange':'wOkay');
        assert.equal(v.state.votes[i],vote);
        assert.equal(v.paper.crosses,undefined);
    }
});

test('both arrival orders and both priorities lead to the promised scene after a new day in all 96 cases',()=>{
    const paths=new Set();
    for(const key of crossKeys)for(const seed of draws(key))for(const first of seats){
        const v=visit(journal(key),seed);
        const {arrives,outlook,from}=v.tap(0,'crossStart').cross;
        const later=1-first,wait=outlook[later],scene=waiting[key][later][wait];
        const report=i=>waitWord(key,i,outlook[i]);
        v.discuss();
        for(const i of seats){
            assert.equal(crossObservation(v.state,i),undefined);
            v.blocked(i,'say:'+report(i));
        }
        const peek=v.tap(first,'crossCheck');
        assert.equal(crossObservation(peek,later),undefined);
        v.say(first,'pRisk');
        v.blocked(later,'say:'+report(later));
        v.say(later,'xWait');
        v.say(first,'pStay');
        const both=v.tap(later,'crossCheck');
        for(const i of seats){
            const {clue,forecast}=waiting[key][i][outlook[i]];
            const subject=crossButton(both,'crossGuess-'+i,i);
            assert.deepEqual(crossObservation(both,i),{subject,clue,forecast});
        }
        v.say(first,'pRisk');
        v.say(later,report(later));
        v.say(first,report(first));
        v.say(later,'wFirst');
        assert.deepEqual(v.state.votes,[null,null]);
        v.both('crossPick-0','crossPick-1');
        v.blocked(first,'crossYes');
        v.tap(later,'crossPick-'+first);
        const task=crossButton(v.state,'crossPick-'+later,later);
        assert.equal(v.paper.crosses,undefined);
        const won=v.both('crossYes');
        assert.equal(won.stage,'won');
        assert.equal(crossObservation(won,later),undefined);
        assert.ok(crossStory(won,true)[1].includes(task));
        assert.ok(crossStory(won,true)[1].includes(scene.forecast));
        const saved={key,care:won.cross.care,from,arrives,first,wait,done:false};
        assert.deepEqual(v.paper.crosses,[saved]);

        const back=visit(v.paper,seed+1000,'2026-12-25');
        back.blocked(0,'crossStart');
        const due=back.tap(1,'crossReturn');
        assert.equal(due.cross.outlook[first],null);
        assert.equal(due.cross.outlook[later],wait);
        assert.ok(crossStory(due,true)[0].includes(task));
        assert.equal(crossStory(due,true)[1],scene.change);
        assert.deepEqual(seats.map(i=>crossButton(due,'crossCall',i)),[scene.assist,scene.act]);
        assert.deepEqual(seats.map(i=>echoJob(due,i)),['我来搭手','我来帮它']);
        back.say(0,'pHelp');
        back.say(1,waitWord(key,later,wait,true));
        back.say(0,'pDo');
        assert.deepEqual(back.state.readyPair,[false,false]);
        back.tap(first,'crossCall');
        back.blocked(first,'crossCall');
        assert.deepEqual(back.paper.crosses,[saved]);
        const done=back.tap(later,'crossCall');
        assert.equal(done.stage,'both');
        assert.equal(crossStory(done,true)[0],scene.ending);
        back.say(1,'gAgain');
        assert.ok(echoLines(back.state,0).includes('maybeNext'));
        assert.equal(back.state.stage,'both');
        assert.deepEqual(back.paper.crosses,[{...saved,done:true}]);
        assert.deepEqual(crossMenu(back.paper),{crossCount:1});
        paths.add([key,arrives,first,wait].join('/'));
    }
    assert.equal(paths.size,96);
});

test('same two projects and the same seed offer a new sequel even after choosing the same priority again',()=>{
    for(const key of crossKeys)for(const first of seats){
        let raw=journal(key);
        const chapters=[];
        for(let round=0;round<2;round++){
            const v=visit(raw,27);
            v.tap(0,'crossStart');
            v.discuss();
            const look=v.tap(1-first,'crossCheck');
            const clue=crossObservation(look,1-first).clue;
            v.both('crossPick-'+first);
            v.both('crossYes');
            const back=visit(v.paper);
            const due=back.tap(1,'crossReturn');
            const actions=seats.map(i=>crossButton(due,'crossCall',i));
            const ending=crossStory(back.both('crossCall'),true)[0];
            raw=back.paper;
            assert.equal(raw.crosses.length,1);
            chapters.push({clue,actions,ending,wait:raw.crosses[0].wait});
        }
        for(const field of ['clue','actions','ending','wait']){
            assert.notDeepEqual(chapters[0][field],chapters[1][field],key+' '+field);
        }
    }
});

test('one vote or one helping hand cannot survive leaving, reloading, or a spoken wait',()=>{
    const raw=journal('boatBird');
    const v=visit(raw);
    v.tap(0,'crossStart');
    v.discuss();
    v.both('crossPick-0');
    v.tap(1,'crossYes');
    v.blocked(0,'crossCheck');
    v.tap(0,'crossExit');
    assert.deepEqual(v.paper,readPaper(raw));
    const again=visit(v.paper,9);
    again.tap(0,'crossStart');
    const help=again.discuss();
    assert.deepEqual(help.readyPair,[false,false]);
    assert.deepEqual(help.votes,[null,null]);
    again.both('crossPick-1');
    again.tap(0,'crossYes');
    assert.equal(again.paper.crosses,undefined);
    // Neither player has scanned a clue. Their plan still has a consequence.
    const won=again.tap(1,'crossYes');
    const scene=waiting.boatBird[0][won.cross.outlook[0]];
    again.tap(0,'crossExit');
    again.tap(1,'crossReturn');
    again.tap(0,'crossCall');
    again.both('say:xWait','crossCall');
    assert.deepEqual(again.state.readyPair,[false,false]);
    again.tap(1,'crossCall');
    const unfinished=structuredClone(again.paper);
    assert.equal(unfinished.crosses[0].done,false);
    again.tap(0,'crossExit');
    assert.deepEqual(again.tap(1,'crossReturn').readyPair,[false,false]);
    again.tap(0,'crossCall');
    assert.deepEqual(again.paper,unfinished);
    const back=visit(again.paper,42);
    const due=back.tap(1,'crossReturn');
    assert.equal(crossStory(due,true)[1],scene.change);
    assert.deepEqual(due.readyPair,[false,false]);
    assert.equal(back.tap(1,'crossCall').stage,'return');
    assert.equal(crossStory(back.tap(0,'crossCall'),true)[0],scene.ending);
});

test('old or malformed wait values keep the original two calls, without inventing a forecast',()=>{
    for(const first of seats)for(const wait of [undefined,null,-1,2,0.5,false,'1',{},[]]){
        const row={key:'pathBunny',from:['snail','frog'],arrives:1,first,done:false};
        const v=visit({crosses:[{...row,wait}]});
        assert.deepEqual(v.paper.crosses,[row]);
        const due=v.tap(1,'crossReturn');
        assert.equal(due.cross.outlook,undefined);
        assert.match(crossStory(due,true)[1],/上次先/);
        for(const i of seats){
            assert.equal(crossButton(due,'crossCall',i),'我来叫它');
            assert.equal(echoJob(due,i),'一起叫');
            assert.ok(echoLines(due,i).includes('hCall'));
        }
        assert.equal(v.tap(first,'crossCall').stage,'return');
        assert.equal(v.tap(1-first,'crossCall').stage,'both');
        assert.deepEqual(v.paper.crosses,[{...row,done:true}]);
        assert.deepEqual(crossMenu(v.paper),{});
    }
});
test('no running total is offered for a look, a guess or even hearing just one count',()=>{
    for(const i of seats)for(let seed=1;seed<=48;seed++){
        const v=visit(journal('kittenPlant'),seed),j=1-i;
        const {pace,starter}=v.tap(0,'crossStart').cross;
        const line=n=>'zBeat'+arrival(pace[n]);
        const sum='zSum'+(arrival(pace[0])+arrival(pace[1]));
        matchLeaf(v.both('crossPeek'),v.tap);
        v.tap(i,'crossHint');
        v.say(i,'zAsk');
        v.blocked(j,'say:'+line(j));
        v.tap(j,'crossHint');
        assert.ok(echoLines(v.state,j).includes(line(j)));
        v.say(j,line(j));
        v.blocked(i,'say:'+sum);
        v.say(i,'zFirst');
        v.say(j,starter?'zRight':'zLeft');
        v.say(i,line(i));
        v.say(j,sum);
        v.say(i,'zWho');
        v.say(j,crossChoice(v.state,0,'Guess'));
        assert.deepEqual(v.state.guesses,[null,null]);
        assert.ok(v.state.readyPair.every(x=>!x));
        assert.equal(v.paper.crosses,undefined);
    }
});

test('both original explanations survive a compromise and a reload, never a single nod',()=>{
    for(const key of crossKeys)for(const i of seats){
        const v=visit(journal(key)),j=1-i;
        v.tap(0,'crossStart');
        v.discuss();
        v.both('crossPick-1','crossPick-0');
        const ask=k=>crossChoice(v.state,1-k,'Why');
        const answer=k=>crossChoice(v.state,1-k,k?'B':'A');
        v.blocked(i,'say:'+answer(i));
        v.say(j,ask(i));
        v.say(i,answer(i));
        v.tap(i,'crossForget');
        v.blocked(i,'crossForget');
        for(const k of [i,j]){
            v.say(1-k,ask(k));
            v.say(k,answer(k));
        }
        v.tap(i,'crossPick-'+i);
        v.tap(j,'crossYes');
        assert.equal(v.paper.crosses,undefined);
        v.tap(i,'crossYes');
        const [record]=v.paper.crosses;
        assert.equal(record.first,i);
        assert.deepEqual(record.why,[{pick:1,kind:'A'},{pick:0,kind:'B'}]);
        const back=visit(v.paper);
        back.tap(1,'crossReturn');
        back.say(i,'zRemember');
        back.tap(i,'crossEcho');
        back.say(j,answer(j));
        back.say(i,'zKnew');
        back.say(j,'zRemember');
        back.say(i,answer(i));
        assert.deepEqual(back.state.seen,[i===0,i===1]);
        back.tap(j,'crossEcho');
        assert.deepEqual(back.state.seen,[true,true]);
        back.both('crossCall');
        assert.deepEqual(back.paper.crosses,[{...record,done:true}]);
        back.tap(0,'crossExit');
        back.tap(0,'crossStart');
        back.discuss();
        back.both('crossPick-0');
        back.both('crossYes');
        assert.equal(back.paper.crosses[0].why,undefined);
    }
});

test('a shared opinion does not imply shared motives, and an erased answer leaves no echo',()=>{
    for(const erase of [false,true]){
        const v=visit(journal('pathBoat'));
        v.tap(0,'crossStart');
        v.discuss();
        v.both('crossPick-0');
        v.say(0,'xPathBoat0Why');
        v.say(1,'xPathBoat0B');
        v.blocked(0,'crossForget');
        if(erase)v.tap(1,'crossForget');
        v.both('crossYes');
        const back=visit(v.paper);
        back.tap(1,'crossReturn');
        back.blocked(1,'crossEcho');
        if(erase)back.blocked(0,'crossEcho');
        else back.tap(0,'crossEcho');
        assert.deepEqual(back.state.seen,[!erase,false]);
    }
});

test('withdrawals beat a simultaneous nod or changed vote, even after the other player nodded',()=>{
    for(const other of ['crossForget','crossYes','crossPick-1'])for(const i of seats){
        const v=visit(journal('pathBoat'));
        v.tap(0,'crossStart');
        v.discuss();
        v.both('crossPick-0');
        for(const j of seats){
            v.say(1-j,'xPathBoat0Why');
            v.say(j,'xPathBoat0B');
        }
        v.tap(i,'crossYes');
        v.both(...seats.map(n=>n===i?'crossForget':other));
        assert.equal(v.state.stage,'help');
        assert.deepEqual(v.state.readyPair,[false,false]);
        assert.deepEqual(v.state.votes,[0,0]);
        assert.equal(v.state.cross.why[i],null);
        assert.equal(Boolean(v.state.cross.why[1-i]),other!=='crossForget');
        assert.equal(v.paper.crosses,undefined);
    }
});

test('in every story the full text and buttons on one side fit either ending until a partner reports',()=>{
    const routes=new Map();
    for(let seed=0;seed<512;seed++){
        for(const r of approachPair(seed))routes.set(JSON.stringify(r),r);
    }
    assert.equal(routes.size,11);
    const faces=new Map();
    for(const key of crossKeys){
        const v=visit(journal(key));
        v.tap(0,'crossStart');
        matchLeaf(v.both('crossPeek'),v.tap);
        const base=v.both('crossHint');
        for(const starter of seats)for(const a of routes.values())for(const b of routes.values()){
            const pace=[a,b],arrives=lastCatch(pace,starter);
            for(const i of seats){
                const s={...base,cross:{...base.cross,pace,starter,arrives}};
                const labels=crossActions(s,i).map(id=>crossButton(s,id,i));
                const questions=[null,'pFar','pMove','zAsk'].map(sent=>echoLines({...s,speaker:1-i,sent},i));
                const face=JSON.stringify([key,starter,i,pace[i],crossStory(s,true),crossPrompt(s),
                    echoJob(s,i),crossStatus(s,i),labels,questions]);
                if(!faces.has(face))faces.set(face,new Set());
                faces.get(face).add(arrives);
            }
        }
    }
    assert.equal(faces.size,12*44);
    for(const [face,endings] of faces)assert.equal(endings.size,2,face);
});

test('only the giver’s valid reason code survives, never injected text, a false prediction or an extra seat',()=>{
    const record={key:'pathBoat',first:0,from:['snail','frog'],arrives:0,wait:1,done:false};
    const cleaned=why=>readPaper({crosses:[{...record,why}]}).crosses[0].why;
    const reason={pick:0,kind:'chance'};
    assert.deepEqual(cleaned([null,{...reason,text:'private',lang:'en'}]),[null,reason]);
    assert.deepEqual(cleaned([{pick:0,kind:'B'},{pick:1,kind:'risk'}]),[{pick:0,kind:'B'},null]);
    for(const bad of [[],[reason],[reason,reason,reason],[reason,null],[null,null],
        [null,{pick:0,kind:'risk'}],[null,{pick:'0',kind:'B'}],[{pick:1,kind:'other'},null]]){
        assert.equal(cleaned(bad),undefined);
    }
});
