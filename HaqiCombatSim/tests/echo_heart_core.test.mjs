import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {echoActions,echoLines,stepEcho,stepEchoTouches} from '../js/echo_spring_core.js';
import {heartEntry,heartActions,heartOptions,heartLines,heartResult,heartStep} from '../js/echo_heart_core.js';
import {crossKeys,crossChoice,readCrosses,reasonWord} from '../js/echo_cross_core.js';
import {afterAnswer,answerMail} from '../js/echo_answer_core.js';
import {waitWord} from '../js/echo_pace_core.js';
import {heartButton,heartNote,heartStatus} from '../js/views/adventure/echo_heart_view.js';
import {crossNote,crossStory,crossButton} from '../js/views/adventure/echo_cross_view.js';
import {heartPhrases} from '../js/social/echo_heart_phrases.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const prior={key:'kittenBoat',first:1,arrives:0,from:['moth','seal'],done:false,wait:0};
const pair=[{pick:0,kind:'A'},{pick:1,kind:'risk'}];
const sides=[0,1];
const prepare=(why=pair)=>{
    let paper={crosses:readCrosses([{...prior,why}])};
    let state={phase:'answerDesk',seat:0,paired:true,hand:false,...answerMail(paper,'2026-12-24')};
    let seed=5;
    const settings=()=>({ready:true,near:true,paper,seed:++seed});
    const advance=(next,action)=>{
        assert.notEqual(next,state,action);
        paper=afterAnswer(paper,state,next);
        state=next;
        return next;
    };
    const tap=(i,id)=>advance(stepEcho(state,i,id,settings()),id);
    tap(1,'crossReturn');
    return {
        tap,both:(a,b=a)=>advance(stepEchoTouches(state,[a,b],settings()),a+' / '+b),
        blocked:(i,id)=>assert.equal(stepEcho(state,i,id,settings()),state,id),
        get state(){return state;},get record(){return paper.crosses[0];}
    };
};

test('same proposal, believable alternatives and either button for all valid remembered motives',()=>{
    const covered=new Set();
    for(const key of crossKeys)for(const first of sides)for(const pick of sides)
    for(const kind of ['A','B','risk','chance'])for(const owner of sides)for(const wait of sides){
        const i=1-owner,why=[null,null];
        why[owner]={pick,kind};
        const [cross]=readCrosses([{...prior,key,first,why,wait}]);
        if(!cross.why)continue;
        const s={stage:'return',cross,seen:[false,false],readyPair:[false,false]};
        assert.deepEqual(heartEntry(s,owner),[]);
        const answer=reasonWord(s,owner);
        const positions=new Set(),pairs=new Set();
        const candidates=['A','B'].map(k=>crossChoice(s,pick,k));
        const sign=Number(pick!==owner);
        if(owner===first||sign===wait)candidates.push(waitWord(key,owner,sign));
        for(let seed=0;seed<32;seed++){
            const h=heartStep(s,i,'crossHeart',{seed});
            const options=heartOptions(h,i);
            assert.equal(new Set(options).size,2);
            assert.ok(options.includes(answer));
            assert.ok(options.every(word=>candidates.includes(word)));
            assert.deepEqual(heartOptions(h,owner),[]);
            for(const seat of sides){
                assert.ok(heartLines(h,seat).every(line=>!candidates.includes(line)));
                assert.ok(!heartNote(h,seat));
                assert.equal(heartResult(h,seat),null);
            }
            pairs.add(options.slice().sort().join('/'));
            positions.add(options.indexOf(answer));
            if(seed)continue;
            const names=sides.map(n=>heartButton(h,'crossMind-'+n,i));
            assert.ok(names.every(a=>a&&a.length<=20));
            assert.notEqual(names[0],names[1]);
            for(const n of sides){
                const choice=heartStep(h,i,'crossMind-'+n);
                assert.equal(heartResult(choice,i),null);
                assert.ok(!heartActions(choice,i).includes('crossTell'));
                assert.ok(!heartActions(choice,i).some(id=>id.startsWith('crossMind-')));
                const shown=heartStep(choice,owner,'crossTell');
                assert.deepEqual(heartResult(shown,i),{guess:options[n],answer,matched:answer===options[n]});
                assert.equal(heartNote(shown,i).word,answer);
                assert.ok(!heartActions(shown,i).includes('crossHeartEdit'));
            }
        }
        assert.equal(positions.size,2);
        assert.equal(pairs.size,1);
        covered.add([key,pick,kind].join('/'));
    }
    assert.equal(covered.size,96);
});

test('both guesses fold before the speakers open them, with no automatic rescue or new date',()=>{
    const v=prepare();
    const original=structuredClone(v.record);
    for(const i of sides)assert.ok(echoActions(v.state,i).includes('crossHeart'));
    const opened=v.both('crossHeart');
    assert.match(crossStory(opened,true)[0],/记得/);
    for(const i of sides){
        assert.match(heartStatus(opened,i,['放开小鱼','补好纸船']),i?/放开小鱼/:/补好纸船/);
        for(const id of ['crossEcho','crossCall','crossTell','crossSwitch','say:zRemember','say:'+reasonWord(opened,i)])v.blocked(i,id);
        assert.ok(crossButton(opened,'crossMind-0',i));
    }
    const [a,b]=sides.map(i=>heartOptions(opened,i).indexOf(reasonWord(opened,1-i)));
    v.tap(0,'say:jGuess');
    v.tap(1,'say:jTry');
    v.both('crossMind-'+a,'crossMind-'+b);
    v.both('crossTell','crossHeartEdit');
    assert.deepEqual(v.state.seen,[false,false]);
    assert.deepEqual(v.state.heart.picks,[a,null]);
    v.blocked(0,'crossTell');
    v.tap(1,'crossMind-'+(1-b));
    v.tap(0,'say:jClose');
    v.tap(1,'say:jWhy');
    v.tap(0,'say:jRecall');
    v.tap(1,'crossTell');
    assert.equal(heartResult(v.state,0).matched,true);
    assert.ok(!heartResult(v.state,1));
    assert.ok(!crossNote(v.state,1));
    v.blocked(1,'crossTell');
    v.tap(0,'crossTell');
    assert.equal(heartResult(v.state,1).matched,false);
    assert.match(crossNote(v.state,1).label,/我猜/);
    v.tap(0,'say:'+reasonWord(v.state,0));
    v.tap(1,'say:jStill');
    v.tap(0,'say:jMaybe');
    v.tap(1,'say:jAgain');
    v.tap(0,'say:kMeet');
    assert.deepEqual(v.record,original);
    assert.deepEqual(v.state.readyPair,[false,false]);
    v.tap(1,'crossHeartBack');
    for(const i of sides){
        v.blocked(i,'crossHeart');
        assert.equal(crossNote(v.state,i).word,reasonWord(v.state,1-i));
    }
    v.both('crossCall');
    assert.deepEqual(v.record,{...original,done:true});
});

test('saying the old words first, taking a job or opening a slip first cannot generate a solved quiz',()=>{
    const v=prepare();
    v.tap(0,'say:zRemember');
    assert.ok(echoLines(v.state,1).includes(reasonWord(v.state,1)));
    v.blocked(0,'crossHeart');
    v.tap(1,'crossHeart');
    assert.equal(heartOptions(v.state,0).length,0);
    v.tap(0,'crossHeartBack');
    v.tap(1,'crossEcho');
    v.blocked(1,'crossHeart');
    v.both('crossCall');
    const priorOnly=prepare([]);
    for(const i of sides)priorOnly.blocked(i,'crossHeart');
    const solo=prepare([pair[0],null]);
    solo.blocked(0,'crossHeart');
    solo.tap(1,'crossHeart');
    solo.blocked(0,'crossMind-1');
    solo.tap(1,'crossMind-0');
    solo.both('crossTell','crossHeartBack');
    assert.deepEqual(solo.state.seen,[false,false]);
    assert.equal(solo.record.done,false);
    solo.tap(0,'crossCall');
    solo.blocked(1,'crossHeart');
    solo.tap(1,'crossCall');
    assert.equal(solo.record.done,true);
});

test('either seat guesses and opens simultaneously and all new optional lines match the draft',()=>{
    const v=prepare();
    const cards=v.tap(1,'crossHeart');
    assert.ok(cards.heart);
    v.both('crossMind-0','crossMind-1');
    v.both('crossTell');
    for(const i of sides)assert.ok(heartResult(v.state,i));
    const doc=readFileSync(new URL('../docs/story/drafts/echo-spring-heart.md',import.meta.url),'utf8');
    const defs=heartPhrases((...args)=>args);
    const rows=doc.split(/\r?\n/).filter(l=>l.startsWith('| D-echo-spring-duo-22-'));
    assert.equal(rows.length,Object.keys(defs).length);
    for(const [n,[id,[number,en,zh,ja,ko]]] of Object.entries(defs).entries()){
        const [draft,when,...words]=rows[n].split('|').slice(1,-1).map(v=>v.trim());
        assert.ok(when);
        assert.equal(draft,'D-echo-spring-duo-'+number);
        assert.deepEqual(words,[en,zh,ja,ko]);
        for(const [lang,text] of Object.entries({en,zh,ja,ko})){
            const phrase=echoPhrase(id,lang);
            assert.equal(phrase.text,text);
            assert.equal(phrase.draft,draft);
            assert.ok(phrase.icon.includes('<svg '));
        }
    }
});
