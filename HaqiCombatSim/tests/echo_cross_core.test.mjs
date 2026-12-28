import assert from 'node:assert/strict';
import test from 'node:test';
import {matchLeaf} from './echo_leaf_helper.mjs';
import {stepEcho,stepEchoTouches,echoActions} from '../js/echo_spring_core.js';
import {afterAnswer,answerMail} from '../js/echo_answer_core.js';
import {readPaper} from '../js/echo_pocket_core.js';
import {memoryAlbum} from '../js/echo_memory_core.js';
import {beats,waitScene} from '../js/echo_pace_core.js';
import {crossKeys,crossMenu,readCrosses} from '../js/echo_cross_core.js';
import {crossButton,crossStatus,crossStory,crossPrompt} from '../js/views/adventure/echo_cross_view.js';

const today='2026-12-24';
const roots=['path','kitten','bunny','boat','plant','bird'];
const projects=['snail','moth','frog','seal','bird','hedgehog'].map((key,i)=>({
    key,place:'spring',tool:'parcel',object:'kite',leader:0,power:'glow',target:'egg',
    scene:['fog','fog','rain','rain','heat','heat'][i],first:i%2
}));
const album=['one','two'].map((key,owner)=>({moment:{type:'rescue',place:'spring',key},owner}));
const prior={key:'pathBunny',from:['snail','frog'],first:0,arrives:0,done:true};

// Enter through the actual desk and re-read the serialized paper on each visit.
// The controller supplies a new clock value for every tap, including page changes.
function visit(raw,memories=memoryAlbum([],raw.keepsakes),seed=73){
    let paper=readPaper(JSON.parse(JSON.stringify(raw)));
    let s={phase:'answerDesk',seat:0,paired:true,hand:false,kept:{shape:'star',count:1,complete:true},
        ...answerMail(paper,today)};
    const options=()=>({near:true,ready:true,today,paper,album:memories,seed:seed++});
    function advance(next,label){
        assert.notEqual(next,s,label);
        assert.ok(next,label);
        paper=readPaper(afterAnswer(paper,s,next));
        s=next;
        return s;
    }
    const tap=(i,id)=>advance(stepEcho(s,i,id,options()),id);
    const both=(left,right=left)=>advance(stepEchoTouches(s,[left,right],options()),left+' / '+right);
    const blocked=(i,id)=>assert.equal(stepEcho(s,i,id,options()),s,id);
    return {get state(){return s;},get paper(){return paper;},tap,both,blocked};
}

test('each of 12 meetings supports both arrivals and both agreed priorities across reloads',()=>{
    const branches=new Set();
    for(const key of crossKeys)for(const arrives of [0,1])for(const first of [0,1]){
        const pair=key.split(/(?=[A-Z])/).map(k=>projects[roots.indexOf(k.toLowerCase())]);
        const v=visit({projects:pair},album);
        const start=v.tap(0,'crossStart');
        assert.equal(start.cross.key,key);
        if(start.cross.arrives!==arrives)v.tap(1,'crossThread');
        matchLeaf(v.both('crossPeek'),v.tap);
        const guess=v.both('crossHint');
        assert.equal(guess.cross.arrives,arrives);
        for(const i of [0,1]){
            assert.ok(crossStatus(guess,i).startsWith(crossButton(guess,'crossGuess-'+i,0)));
            assert.ok(crossStatus(guess,i).includes(guess.cross.pace[i].distance+'步'));
        }
        const total=guess.cross.pace.reduce((sum,r)=>sum+beats(r),0);
        assert.equal(arrives,total%2?guess.cross.starter:1-guess.cross.starter);
        v.both('crossGuess-0','crossGuess-1');
        const opened=v.both('crossOpen');
        assert.equal(crossStatus(opened,arrives),'猜中啦');
        assert.equal(crossStatus(opened,1-arrives),'没想到');
        v.tap(first,'crossTalk');
        const checked=v.both('crossCheck');
        const planned=waitScene(checked,1-first);
        assert.ok(checked.scanned.every(Boolean));
        const agreed=v.both('crossPick-'+first);
        const later=crossButton(agreed,'crossPick-'+(1-first),0);
        assert.equal(v.paper.crosses,undefined);
        const won=v.both('crossYes');
        assert.equal(won.stage,'won');
        assert.ok(crossStory(won,true)[1].includes(later));
        const saved={key,care:won.cross.care,first,arrives,wait:checked.cross.outlook[1-first],from:pair.map(p=>p.key),thread:guess.cross.thread,done:false};
        assert.deepEqual(v.paper.crosses,[saved]);
        assert.deepEqual(saved.thread,{moment:album[arrives===start.cross.arrives?0:1].moment});
        const revisit=visit(v.paper);
        revisit.blocked(0,'crossStart');
        const due=revisit.tap(1,'crossReturn');
        assert.ok(crossStory(due,true)[0].includes(later));
        assert.deepEqual(due.cross.thread,saved.thread);
        assert.ok(crossStory(due,true)[1].includes(planned.change));
        assert.deepEqual([0,1].map(i=>crossButton(due,'crossCall',i)),[planned.assist,planned.act]);
        revisit.tap(1,'crossCall');
        revisit.blocked(1,'crossCall');
        assert.deepEqual(revisit.paper.crosses,[saved]);
        const complete=revisit.tap(0,'crossCall');
        assert.equal(complete.stage,'both');
        assert.equal(crossStory(complete,true)[0],planned.ending);
        assert.notEqual(crossStory(complete,true)[0],crossStory(won,true)[0]);
        assert.deepEqual(revisit.paper.crosses,[{...saved,done:true}]);
        assert.deepEqual(crossMenu(revisit.paper),{crossCount:1});
        branches.add([key,arrives,first].join('/'));
    }
    assert.equal(branches.size,48);
});

test('a changed guess, spoken veto or new priority cancels the other finger’s final tap',()=>{
    const v=visit({projects});
    const before=structuredClone(v.paper);
    v.tap(0,'crossStart');
    v.tap(1,'crossPeek');
    v.blocked(1,'crossPeek');
    v.blocked(0,'crossGuess-1');
    matchLeaf(v.tap(0,'crossPeek'),v.tap);
    v.tap(1,'crossGuess-2');
    v.blocked(1,'crossOpen');
    v.tap(0,'crossGuess-0');
    v.tap(1,'crossOpen');
    v.both('crossOpen','crossGuess-1');
    assert.deepEqual(v.state.guesses,[0,1]);
    assert.deepEqual(v.state.readyPair,[false,false]);
    v.tap(0,'crossOpen');
    v.both('crossWait','crossOpen');
    assert.equal(v.state.stage,'guess');
    assert.deepEqual(v.state.readyPair,[false,false]);
    v.both('crossOpen');
    const initial=v.tap(1,'crossTalk');
    assert.doesNotMatch(crossPrompt(initial),/意见不同/);
    const split=v.both('crossPick-0','crossPick-1');
    assert.match(crossPrompt(split),/不同|不一样/);
    v.blocked(0,'crossYes');
    const same=v.tap(0,'crossPick-1');
    assert.doesNotMatch(crossPrompt(same),/意见不同/);
    assert.notEqual(crossPrompt(initial),crossPrompt(same));
    const nod=v.tap(1,'crossYes');
    assert.notEqual(crossPrompt(nod),crossPrompt(same));
    v.both('crossYes','say:xWait');
    assert.deepEqual(v.state.readyPair,[false,false]);
    v.tap(0,'crossYes');
    v.both('crossPick-0','crossYes');
    assert.deepEqual(v.state.votes,[0,1]);
    assert.deepEqual(v.state.readyPair,[false,false]);
    v.tap(1,'crossPick-0');
    v.tap(1,'crossYes');
    v.both('crossYes','crossWait');
    assert.deepEqual(v.state.readyPair,[false,false]);
    v.tap(0,'crossYes');
    v.tap(0,'crossExit');
    assert.deepEqual(v.paper,before);
});

test('a rematch keeps the same clues after switching both the memory and the pair and back',()=>{
    const source={projects:projects.filter(p=>!p.first),crosses:[prior]};
    const outcomes=new Set();
    for(let seed=1;seed<=64;seed++){
        const v=visit(source,album.slice(0,1),seed);
        v.tap(0,'crossStart');
        // The replay is behind both unplayed pairs.
        v.tap(0,'crossSwap');
        const initial=v.tap(0,'crossSwap');
        assert.equal(initial.cross.key,prior.key);
        outcomes.add(initial.cross.arrives);
        v.tap(0,'crossPeek');
        const blank=v.tap(1,'crossThread');
        assert.deepEqual(blank.seen,[false,false]);
        assert.equal(blank.cross.thread,undefined);
        assert.deepEqual(blank.cross.pace,initial.cross.pace);
        assert.notEqual(blank.cross.starter,initial.cross.starter);
        assert.notEqual(blank.cross.arrives,initial.cross.arrives);
        for(let i=0;i<3;i++)v.tap(0,'crossSwap');
        assert.deepEqual(v.state.cross,blank.cross);
        assert.deepEqual(v.tap(1,'crossThread').cross,initial.cross);
    }
    assert.equal(outcomes.size,2);
});

test('all twelve promises coexist and can be fulfilled in a different order without losing a turn',()=>{
    let paper=readPaper({projects});
    const waiting=new Map();
    for(let n=0;n<12;n++){
        const v=visit(paper);
        assert.equal(v.state.crossCount,12-n);
        v.tap(0,'crossStart');
        matchLeaf(v.both('crossPeek'),v.tap);
        v.both('crossGuess-2');
        v.both('crossOpen');
        v.tap(1,'crossTalk');
        v.both('crossPick-'+(n%2));
        v.both('crossYes');
        paper=v.paper;
        const row=paper.crosses[0];
        assert.equal(waiting.has(row.key),false);
        waiting.set(row.key,row);
        assert.deepEqual(paper.crosses,[...waiting.values()].reverse());
    }
    assert.deepEqual(crossMenu(paper),{crossPending:12});
    while(waiting.size){
        const v=visit(paper);
        const initial=v.tap(1,'crossReturn');
        v.tap(0,'crossCall');
        if(waiting.size>1){
            const other=v.tap(1,'crossSwitch');
            assert.notEqual(other.cross.key,initial.cross.key);
            assert.deepEqual(other.readyPair,[false,false]);
            v.tap(0,'crossCall');
        }
        const key=v.state.cross.key;
        v.both('say:xWait','crossCall');
        assert.deepEqual(v.state.readyPair,[false,false]);
        assert.deepEqual(v.paper,paper);
        v.both('crossCall');
        paper=v.paper;
        assert.deepEqual(paper.crosses[0],{...waiting.get(key),done:true});
        waiting.delete(key);
        assert.equal(paper.crosses.length,12);
        assert.deepEqual(paper.crosses.filter(r=>!r.done),[...waiting.values()].reverse());
    }
    assert.deepEqual(crossMenu(paper),{crossCount:12});
});

test('old pages can meet one visitor twice without duplicating its name or disclosing sealed notes',()=>{
    const note={day:'2026-12-25',place:'bells',item:'kite',wish:'pSmile',moment:album[1].moment};
    const raw={projects:[projects[0]],earlier:[{...projects[2],key:'snail'}],notes:[null,note]};
    const v=visit(raw);
    assert.deepEqual(v.paper.notes,raw.notes);
    v.tap(0,'crossStart');
    assert.equal(echoActions(v.state,1).includes('crossThread'),false);
    assert.equal(JSON.stringify(v.state).includes('rescue'),false);
    matchLeaf(v.both('crossPeek'),v.tap);
    v.both('crossGuess-2');
    const opened=v.both('crossOpen');
    assert.equal(crossStory(opened,false)[0].match(/蜗牛/g)?.length,1);
    v.tap(0,'crossTalk');
    v.both('crossPick-1');
    v.both('crossYes');
    assert.deepEqual(v.paper.notes,raw.notes);
    assert.equal(v.paper.crosses[0].thread,undefined);
    const plan=v.tap(1,'plan');
    assert.deepEqual(plan.kept,{shape:'star',count:1,complete:true});
    assert.equal(v.tap(1,'bells').phase,'proposal');
    v.blocked(1,'agreeMeet');
    assert.equal(v.tap(0,'agreeMeet').phase,'booked');
    assert.deepEqual(crossMenu(v.paper),{crossPending:1});
});

test('opened gifts can travel with a promise while a different note is still sealed',()=>{
    const keepsake={...album[0],gift:'boat',owner:1};
    const secret={day:'2026-12-25',item:'plane',place:'bells',wish:'pSmile',moment:album[1].moment};
    const v=visit({projects,keepsakes:[keepsake],notes:[secret,null]});
    const peek=v.tap(0,'crossStart');
    assert.equal(peek.threads,1);
    assert.match(crossPrompt(peek),/二号的帆船/);
    assert.deepEqual(peek.cross.thread,keepsake);
    matchLeaf(v.both('crossPeek'),v.tap);
    v.both('crossGuess-2');
    v.both('crossOpen');
    v.tap(1,'crossTalk');
    v.both('crossPick-0');
    v.both('crossYes');
    assert.deepEqual(v.paper.notes,[secret,null]);
    assert.deepEqual(v.paper.keepsakes,[keepsake]);
    const revisit=visit({...v.paper,keepsakes:[],projects:[]});
    const reminder=revisit.tap(1,'crossReturn');
    assert.deepEqual(reminder.cross.thread,peek.cross.thread);
    assert.match(crossPrompt(reminder),/二号的帆船/);
    assert.equal(revisit.both('crossCall').stage,'both');
});

test('a broken record never creates a new promise or overrides a valid one',()=>{
    const bad=[null,undefined,'',{},42,{...prior,key:'pathKitten'},{...prior,arrives:2},{...prior,first:'0'},
        {...prior,from:['unknown','frog']},{...prior,done:'false'},{...prior,done:undefined}];
    assert.deepEqual(readCrosses(bad),[]);
    assert.equal(answerMail(readPaper({crosses:bad}),today).hasAnswers,false);
    assert.deepEqual(crossMenu({projects:[projects[0],{...projects[2],echo:'boat',from:'snail'}]}),{});
    const extra={...prior,guesses:[0,1],votes:[1,1],thread:{moment:{type:'unknown'},gift:'boat'}};
    assert.deepEqual(readCrosses([extra,{...prior,done:false}]),[prior]);
    assert.deepEqual(readPaper({projects}),readPaper({projects,crosses:'invalid'}));
});
