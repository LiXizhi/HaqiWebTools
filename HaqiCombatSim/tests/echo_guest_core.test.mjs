import test from 'node:test';
import assert from 'node:assert/strict';
import {guestMap,cleanCare} from '../js/echo_guest_core.js';
import {guestReading,guestSurprise,guestEnding} from '../js/echo_guest_stories_core.js';
import {leafBaskets} from '../js/echo_leaf_stories_core.js';
import {readCrosses} from '../js/echo_cross_core.js';
import {echoActions,echoLines,stepEcho,stepEchoTouches} from '../js/echo_spring_core.js';
import {answerMail,afterAnswer} from '../js/echo_answer_core.js';
import {crossStory,crossStatus,crossButton,crossPrompt} from '../js/views/adventure/echo_cross_view.js';
import {lastCatch} from '../js/echo_pace_core.js';

const all=[0,1,2],seats=[0,1];
const paper={projects:['moth','seal'].map((key,i)=>({
    key,place:'spring',tool:'parcel',object:'kite',leader:0,power:'glow',target:'egg',
    scene:i?'rain':'fog',first:1
}))};
function makeRun(seed=1,raw=paper){
    let doc=JSON.parse(JSON.stringify(raw));
    const today='2026-12-26';
    let s={phase:'answerDesk',seat:0,paired:true,hand:false,...answerMail(doc,today)};
    const opts=()=>({near:true,ready:true,seed:seed++,paper:doc,today});
    const move=(next,action)=>{
        assert.ok(next&&next!==s&&!next.hand,(s.stage||s.phase)+' '+action);
        doc=afterAnswer(doc,s,next);
        return s=next;
    };
    const tap=(i,id)=>move(stepEcho(s,i,id,opts()),id);
    const both=(l,r=l)=>move(stepEchoTouches(s,[l,r],opts()),l+' / '+r);
    const block=(i,id)=>assert.equal(stepEcho(s,i,id,opts()),s,id);
    const say=(i,word)=>tap(i,'say:'+word);
    const start=(x=0,y=0)=>{
        tap(0,'crossStart');
        const {scout}=both('crossPeek').cross.leaf;
        both('crossHide-'+(scout?y:x),'crossHide-'+(scout?x:y));
        return scout;
    };
    return {tap,both,say,block,start,get s(){return s;},get doc(){return doc;}};
}
function face(s){
    return JSON.stringify([crossStory(s,true),crossPrompt(s),s.map,...seats.map(i=>[
        crossStatus(s,i),echoLines(s,i),echoActions(s,i).map(id=>[id,crossButton(s,id,i)])
    ])]);
}

test('even knowing the old observation, both basket items and either sign leaves three meanings and both landings',()=>{
    const maps=new Map();
    for(let seed=1;seed<=512;seed++){
        const m=guestMap(seed);
        maps.set(JSON.stringify(m),m);
        assert.deepEqual(guestMap(seed),m);
    }
    assert.equal(maps.size,12);
    let rows=0;
    for(const m of maps.values())for(let story=0;story<12;story++)for(const basket of leafBaskets){
        for(const line of [...m,...all.map(n=>m.map(row=>row[n]))]){
            assert.deepEqual([...line].sort(),all);
            const needs=line.map(j=>guestReading(story,j).want);
            assert.equal(new Set(needs).size,3);
            assert.equal(new Set(needs.map(n=>basket.includes(n))).size,2);
            rows++;
        }
    }
    assert.equal(rows,5184);
});

test('hidden tracks, sounds and first guesses cannot leak through the other seat or a quick reply',()=>{
    for(let seed=0;seed<16;seed++)for(const first of seats){
        const folds=new Set(),guides=new Set(),hunches=new Set(),known=new Map();
        for(const x of all)for(const y of all){
            const v=makeRun(seed),a=v.start(),b=1-a;
            v.tap(1,'crossPaths');
            v.block(1,'crossGuess-0');
            folds.add(face(v.tap(first,'crossTrace-'+x)));
            v.block(first,'crossTrace-'+y);
            v.tap(1-first,'crossTrace-'+y);
            v.block(first,'crossFollow');
            v.block(0,'crossCarry');
            v.block(a,'say:gSpot'+v.s.trail.signs[a]);
            v.block(b,'say:gSound'+v.s.trail.signs[b]);
            v.say(a,'gHear');
            guides.add(face(v.say(b,'gWhere')));
            const told=v.tap(first,'crossReport');
            if(!known.has(x))known.set(x,face(told));
            assert.equal(known.get(x),face(told));
            v.tap(1-first,'crossReport');
            const faces=all.map(n=>face(v.tap(first,'crossFriend-'+n)));
            assert.equal(new Set(faces).size,1);
            // The first seat's status shows only that it guessed. The second still lists its sign.
            hunches.add(faces[0]);
            v.block(first,'crossFollow');
            assert.deepEqual(v.doc,paper);
        }
        assert.deepEqual([folds.size,guides.size,known.size,hunches.size],[1,1,3,3]);
    }
});

test('why can recall an unshared first impression only after the guest arrives and the observation is public',()=>{
    for(const speak of [false,true])for(const seed of [3,9,13]){
        const v=makeRun(seed),a=v.start(),b=1-a;
        const {story}=v.s.cross.leaf,n=Math.floor(story/3);
        v.tap(a,'crossThink');v.tap(a,'crossOffer-'+n);
        if(speak)v.tap(a,'crossShare');
        v.tap(a,'crossPaths');
        const sound=v.s.map[0].indexOf(2);
        v.tap(b,'crossTrace-'+sound);v.tap(a,'crossTrace-0');
        v.both('crossReport');
        v.both('crossFriend-2','crossFriend-1');
        v.say(0,'gFor2');v.say(1,'gWhy');v.say(0,'gPair'+sound);
        v.block(a,'say:gThought'+n);
        v.tap(b,'crossFollow');
        v.say(a,'gThought'+n);v.say(b,'gWhy');v.say(a,'fSee'+story);
        v.both('crossCare-1','crossCare-0');
        v.block(b,'crossCarry');
        for(const i of seats){
            const id=2*v.s.cross.care.want+1-i;
            v.say(i,'gWay'+id);v.say(1-i,'gWhy');v.say(i,'gReason'+id);
        }
        v.tap(1,'crossCare-1');
        v.both('crossCare-0','crossCarry');
        assert.deepEqual(v.s.trail.ways,[0,1]);
        v.block(b,'crossCarry');
        v.tap(0,'crossExit');
        assert.deepEqual(v.doc,paper);
    }
});

test('two hands can take the quiet route, correct both guesses and meet the actual beneficiary on a later visit',()=>{
    const gifts=new Set(),pairs=new Set(),scouts=new Set();
    for(let seed=1;seed<=8;seed++)for(let x=0;x<4;x++)for(const y of all)for(const z of all)for(const plan of seats){
        const v=makeRun(seed),a=v.start(x,seed%6);
        scouts.add(a);
        const {pace,starter,leaf}=v.tap(0,'crossPaths').cross;
        const spot=a?z:y,sound=a?y:z,friend=v.s.map[spot][sound];
        v.both('crossTrace-'+y,'crossTrace-'+z);
        v.both('crossFriend-'+((friend+1)%3));
        v.both('crossFriend-0','crossFriend-2');
        v.tap(a,'crossFollow');
        const {want,why}=guestReading(leaf.story,friend);
        const care={friend,spot,sound,story:leaf.story,want,plan};
        assert.equal(crossStory(v.s,true)[1],why);
        v.both('crossCare-'+plan);
        v.tap(1,'crossCarry');
        const arrives=lastCatch(pace,starter)^Number(!leafBaskets[leaf.bag].includes(want));
        assert.equal(v.s.cross.arrives,arrives);
        assert.deepEqual(v.s.cross.care,care);
        v.tap(1,'crossChat');
        v.block(a,'crossThink');v.block(a,'crossTrace-0');
        v.tap(0,'crossPaths');
        assert.deepEqual(v.s.cross.care,care);
        v.both('crossGuess-2');
        v.both('crossOpen');
        assert.ok(crossPrompt(v.s).includes(guestEnding(care)));
        v.tap(0,'crossTalk');v.both('crossPick-1');
        v.tap(0,'crossYes');
        assert.deepEqual(v.doc,paper);
        v.tap(1,'crossYes');
        assert.deepEqual(v.doc.crosses[0].care,care);
        const r=makeRun(99,v.doc);
        r.tap(1,'crossReturn');
        const surprise=guestSurprise(care);
        assert.ok(!face(r.s).includes(surprise));
        r.tap(0,'crossCall');
        assert.equal(r.doc.crosses[0].done,false);
        r.tap(1,'crossCall');
        assert.equal(r.doc.crosses[0].done,true);
        assert.ok(crossStory(r.s,true)[1].includes(surprise));
        r.say(0,'gRemember');r.say(1,'gDid'+(2*want+plan));
        r.say(0,'gAgain');r.say(1,'kMeet');
        pairs.add(friend+'/'+want+'/'+plan);gifts.add(want*2+plan);
    }
    assert.deepEqual([scouts.size,pairs.size,gifts.size],[2,24,8]);
});

test('a malformed guest never spoils a legacy or pending promise',()=>{
    const old={key:'kittenBoat',from:['moth','seal'],first:0,arrives:1,done:false};
    const care={friend:0,story:3,want:1,plan:1,spot:2,sound:0};
    assert.deepEqual(readCrosses([old]),[old]);
    assert.deepEqual(cleanCare({...care,notes:'text'}),{care});
    for(const bad of [{story:'3'},{friend:-1},{plan:null},{spot:1.5},{sound:3},{want:2}]){
        assert.deepEqual(readCrosses([{...old,care:{...care,...bad}}]),[old]);
    }
});
