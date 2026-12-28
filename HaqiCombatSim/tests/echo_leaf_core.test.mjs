import assert from 'node:assert/strict';
import test from 'node:test';
import {echoActions,echoJob,echoLines,stepEcho,stepEchoTouches} from '../js/echo_spring_core.js';
import {afterAnswer,answerMail} from '../js/echo_answer_core.js';
import {readPaper} from '../js/echo_pocket_core.js';
import {crossKeys} from '../js/echo_cross_core.js';
import {guestEnding} from '../js/echo_guest_stories_core.js';
import {leafBaskets,leafItems,leafStories} from '../js/echo_leaf_stories_core.js';
import {crossButton,crossNote,crossObservation,crossPrompt,crossStatus,crossStory} from '../js/views/adventure/echo_cross_view.js';
import {guestGlyph} from '../js/views/adventure/echo_guest_view.js';
import {leafGlyph} from '../js/views/adventure/echo_leaf_view.js';
import {followMouse} from './echo_leaf_helper.mjs';

const seats=[0,1];
const roots=['path','kitten','bunny','boat','plant','bird'];
const projects=['snail','moth','frog','seal','bird','hedgehog'].map((key,i)=>({
    key,place:'spring',tool:'parcel',object:'kite',leader:0,power:'glow',target:'egg',
    scene:['fog','fog','rain','rain','heat','heat'][i],first:i%2,
}));
const paperFor=key=>({projects:key.split(/(?=[A-Z])/).map(k=>projects[roots.indexOf(k.toLowerCase())])});
const today='2026-12-25';
const hide=n=>'crossHide-'+n;
const offer=n=>'crossOffer-'+n;
const bagName=n=>leafBaskets[n].map(i=>leafItems[i]).join('和');

function visit(seed,raw=paperFor('pathBunny')){
    let paper=readPaper(JSON.parse(JSON.stringify(raw)));
    let s={phase:'answerDesk',seat:0,paired:true,hand:false,...answerMail(paper,today)};
    const options=()=>({near:true,ready:true,seed:seed++,paper,today});
    const advance=(next,label)=>{
        assert.ok(next&&next!==s,s.stage+' '+label);
        assert.equal(next.hand,false,'no handoff for '+label);
        paper=afterAnswer(paper,s,next);
        return s=next;
    };
    const tap=(i,id)=>advance(stepEcho(s,i,id,options()),i+' '+id);
    const both=(a,b=a)=>advance(stepEchoTouches(s,[a,b],options()),a+' / '+b);
    const say=(i,id)=>tap(i,'say:'+id);
    const blocked=(i,id)=>assert.equal(stepEcho(s,i,id,options()),s,id);
    const cards=()=>{
        tap(0,'crossStart');
        const leaf=both('crossPeek');
        assert.equal(leaf.stage,'leaf');
        return leaf;
    };
    return {tap,both,say,blocked,cards,get state(){return s;},get paper(){return paper;}};
}

// Read the choices from the visible buttons. The slot number isn't the story
// or basket number, and the scout can be on either side of the phone.
function pick(v,observation,basket){
    const s=v.cards(),a=s.cross.leaf.scout,b=1-a;
    const story=leafStories.findIndex(x=>x.clue===crossButton(s,hide(observation),a));
    const bag=leafBaskets.findIndex((_,n)=>bagName(n)===crossButton(s,hide(basket),b));
    assert.ok(story>=0&&bag>=0);
    assert.equal(leafGlyph(s,a,hide(observation)),'fSee'+story);
    assert.equal(leafGlyph(s,b,hide(basket)),'fBag'+bag);
    const chosen=seats.map(i=>hide(i===a?observation:basket));
    const exchange=v.both(...chosen);
    assert.equal(exchange.stage,'exchange');
    assert.deepEqual(exchange.cross.leaf,{scout:a,story,bag});
    assert.equal(exchange.deal,null);
    return {a,b,story,bag,item:Math.floor(story/3)};
}

// Include both lanes and all quick reply IDs (hence also the words, glosses
// and icons available in each language). Never inspect hidden state here.
function screen(s){
    return JSON.stringify([s.sent,s.speaker,crossStory(s,true),crossPrompt(s),s.stage==='listen'&&s.map,...seats.map(i=>[
        echoJob(s,i),crossStatus(s,i),crossNote(s,i),crossObservation(s,i),echoLines(s,i),
        echoActions(s,i).map(id=>[id,crossButton(s,id,i),leafGlyph(s,i,id)||guestGlyph(s,i,id)]),
    ])]);
}

// Independently walk both visible roads, then inspect the two objects.
function solve({pace,starter},item,bag){
    let carrier=1-starter;
    for(const path of pace){
        for(let i=0;i<path.delay;i++)carrier=1-carrier;
        for(let step=0;step<path.distance;step+=step===0&&path.boost?2:1)carrier=1-carrier;
    }
    const pass=!leafBaskets[bag].includes(item);
    return {carrier,pass,winner:pass?1-carrier:carrier};
}

test('each meeting has 24 hidden choices for the same roads, first catcher and history',()=>{
    for(const [k,key] of crossKeys.entries()){
        const pictures=new Set(),stories=new Map(),scout=new Map(),basket=new Map(),total=[0,0];
        function count(map,id,winner){
            if(!map.has(id))map.set(id,[0,0]);
            map.get(id)[winner]++;
        }
        for(let m=0;m<4;m++)for(let n=0;n<6;n++){
            const v=visit(k+1,paperFor(key));
            const {a,b,story,bag,item}=pick(v,m,n);
            const {pace,starter,arrives}=v.state.cross;
            assert.equal(v.state.cross.key,key);
            assert.equal(arrives,solve(v.state.cross,item,bag).winner);
            const faces=[screen(v.state)];
            // Asking without reporting never exposes a suggested answer.
            for(const [i,id] of [[b,'fFind'],[b,'fWant'],[a,'fInside'],[a,'fWhere']]){
                faces.push(screen(v.say(i,id)));
                for(const seat of seats){
                    assert.ok(!echoLines(v.state,seat).some(l=>/^f(See|Need|Bag)/.test(l)));
                    assert.equal(crossStatus(v.state,seat),'还没说');
                }
            }
            // The shared reveal names the guest and explains the observation.
            // None of its three successive panels should expose the basket.
            const care=[];
            followMouse(v.tap(a,'crossPaths'),v.tap,s=>(s.stage==='care'?care:faces).push(screen(s)));
            assert.equal(care.length,3);
            if(!stories.has(story))stories.set(story,care);
            assert.deepEqual(care,stories.get(story));
            faces.push(screen(v.both('crossHint')));
            faces.push(screen(v.both('crossGuess-0','crossGuess-1')));
            faces.push(screen(v.tap(a,'crossOpen')));
            assert.equal(v.state.stage,'guess');
            pictures.add(JSON.stringify([pace,starter,a,faces]));
            count(scout,story,arrives);
            count(basket,bag,arrives);
            total[arrives]++;
        }
        assert.equal(pictures.size,1,key+' revealed an unspoken choice');
        assert.deepEqual(total,[12,12]);
        assert.equal(scout.size,4);
        assert.equal(basket.size,6);
        // With both routes known, each fixed observation still admits three
        // baskets per outcome, and each basket two observations per outcome.
        for(const counts of scout.values())assert.deepEqual(counts,[3,3]);
        for(const counts of basket.values())assert.deepEqual(counts,[2,2]);
    }
});

test('all four hunches can be wrong without giving away a clue or changing the outcome',()=>{
    const scouts=new Set();
    for(let seed=1;seed<=8;seed++){
        const menus=new Set();
        for(const guess of leafItems.keys()){
            const screens=new Set(),wins=[0,0];
            let right=0;
            for(let m=0;m<4;m++)for(let n=0;n<6;n++){
                const v=visit(seed);
                const {a,b,item,bag}=pick(v,m,n);
                scouts.add(a);
                const {winner}=solve(v.state.cross,item,bag);
                v.say(b,'fWant');
                v.blocked(a,offer(guess));
                const menu=v.tap(a,'crossThink');
                menus.add(screen(menu));
                assert.ok(!menu.sent?.startsWith('fNeed'));
                assert.deepEqual(echoActions(menu,a).filter(x=>x.startsWith('crossOffer-')),leafItems.map((_,i)=>offer(i)));
                assert.deepEqual(leafItems.map((_,i)=>crossButton(menu,offer(i),a)),leafItems);
                v.blocked(a,offer(4));
                v.blocked(b,offer(guess));
                const spoken=v.tap(a,offer(guess));
                assert.equal(spoken.sent,'fNeed'+guess);
                assert.equal(spoken.speaker,a);
                assert.deepEqual(spoken.shared,[false,false]);
                assert.deepEqual(spoken.guesses,[null,null]);
                v.blocked(a,offer(guess));
                const why=v.say(b,'fWhy');
                assert.deepEqual(why.shared,[false,false]);
                // Even with both paths visible, the same spoken hunch has
                // the same feedback for a match and for any mismatch.
                const paths=followMouse(v.tap(a,'crossPaths'),v.tap);
                const hints=v.both('crossHint');
                v.both('crossGuess-0','crossGuess-1');
                const ready=v.tap(a,'crossOpen');
                screens.add(JSON.stringify([spoken,why,paths,hints,ready].map(screen)));
                const opened=v.tap(b,'crossOpen');
                assert.equal(opened.stage,'open');
                assert.equal(opened.cross.arrives,winner);
                assert.ok(crossStory(opened,true)[1].includes('要'+leafItems[item]));
                assert.ok(crossPrompt(opened).includes(guestEnding(opened.cross.care)));
                wins[winner]++;
                if(guess===item)right++;
            }
            assert.equal(right,6);
            assert.deepEqual(wins,[12,12]);
            assert.equal(screens.size,1,'the same hunch must not reveal the basket before both players open');
        }
        assert.equal(menus.size,1,'the item picker must not suggest a particular item');
    }
    assert.deepEqual([...scouts].sort(),seats);
});

test('a hunch can be withheld or revised after a question without changing either discovery',()=>{
    for(let seed=1;seed<=8;seed++){
        const v=visit(seed);
        const {a,b,story,bag,item}=pick(v,seed%4,seed%6);
        const cross=structuredClone(v.state.cross);
        v.tap(a,'crossThink');
        v.blocked(b,'crossUndo');
        v.blocked(a,'crossShare');
        const cancel=v.tap(a,'crossUndo');
        assert.equal(cancel.sent,null);
        assert.deepEqual(cancel.shared,[false,false]);
        v.blocked(a,offer(item));
        v.tap(a,'crossThink');
        const wrong=(item+1)%4;
        assert.equal(v.tap(a,offer(wrong)).sent,'fNeed'+wrong);
        v.say(b,'fWhy');
        assert.equal(v.tap(a,'crossShare').sent,'fSee'+story);
        v.tap(a,'crossThink');
        assert.equal(v.tap(b,'crossShare').sent,'fBag'+bag);
        const revision=v.tap(a,offer(item));
        assert.equal(revision.sent,'fNeed'+item);
        assert.deepEqual(revision.shared,[true,true]);
        assert.deepEqual(revision.cross,cross);
        assert.equal(crossStatus(revision,a),leafStories[story].clue);
        assert.equal(crossStatus(revision,b),bagName(bag));
        v.tap(a,'crossThink');
        const resolved=structuredClone(followMouse(v.tap(b,'crossPaths'),v.tap));
        v.tap(b,'crossChat');
        v.blocked(a,offer(wrong));
        assert.deepEqual(v.state.cross,resolved.cross);
        assert.deepEqual(v.state.trail,resolved.trail);
    }
});

test('both roles can ask why and compare their discoveries for all 72 stories and baskets',()=>{
    const seen=[new Set(),new Set()];
    const whyFaces=new Map();
    for(let seed=1;seed<=32;seed++)for(let m=0;m<4;m++)for(let n=0;n<6;n++){
        const v=visit(seed);
        const {a,b,story,bag,item}=pick(v,m,n);
        seen[a].add(story+'/'+bag);
        const {pass,winner,carrier}=solve(v.state.cross,item,bag);
        v.say(b,'fFind');
        v.tap(a,'crossThink');
        assert.equal(v.tap(a,offer(item)).sent,'fNeed'+item);
        const why=v.say(b,'fWhy');
        assert.deepEqual(why.shared,[false,false]);
        const key=a+'/'+item;
        if(!whyFaces.has(key))whyFaces.set(key,screen(why));
        assert.equal(screen(why),whyFaces.get(key),'Why must not reveal the observation or the basket');
        v.blocked(b,'crossThink');
        v.blocked(a,'say:fSee'+story);
        v.blocked(b,'say:fBag'+bag);
        assert.equal(v.tap(a,'crossShare').sent,'fSee'+story);
        assert.equal(crossStatus(v.state,a),leafStories[story].clue);
        assert.equal(crossStatus(v.state,b),'还没说');
        v.say(a,'fInside');
        v.blocked(b,'say:fBag'+bag);
        assert.equal(v.tap(b,'crossShare').sent,'fBag'+bag);
        assert.equal(crossStatus(v.state,b),bagName(bag));
        v.say(a,'fWhere');
        assert.deepEqual(echoLines(v.state,b),['fStay','fFly']);
        v.say(b,pass?'fFly':'fStay');
        v.say(a,'fTry');
        assert.deepEqual(v.state.guesses,[null,null]);
        assert.deepEqual(v.state.readyPair,[false,false]);
        followMouse(v.tap(b,'crossPaths'),v.tap);
        v.both('crossGuess-0','crossGuess-1');
        const opened=v.both('crossOpen');
        assert.equal(opened.stage,'open');
        assert.equal(opened.cross.arrives,winner);
        assert.equal(crossStatus(opened,winner),'猜中啦');
        assert.equal(crossStatus(opened,1-winner),'没想到');
        const [title,reveal]=crossStory(opened,true);
        const name=i=>crossButton(opened,'crossGuess-'+i,i);
        assert.ok(title.includes(name(winner)+'接到星'));
        assert.ok(reveal.includes(name(carrier))&&reveal.includes(bagName(bag)));
        assert.ok(reveal.includes('要'+leafItems[item]));
        assert.ok(reveal.includes(pass?'再传一次':'停在这儿'));
        assert.ok(crossPrompt(opened).includes(guestEnding(opened.cross.care)));
        // An older open panel without a guest still uses this exact leaf's ending.
        const legacy={...opened,cross:{...opened.cross,care:undefined,leaf:{scout:a,story,bag}}};
        assert.ok(crossPrompt(legacy).includes(leafStories[story].ending));
        assert.equal(v.paper.crosses,undefined);
    }
    assert.equal(whyFaces.size,8);
    for(const cases of seen)assert.equal(cases.size,12*6);
});

test('a double share keeps both reports attached to their own seats and permits an optional repeat',()=>{
    for(let seed=1;seed<=12;seed++)for(const first of seats){
        const v=visit(seed);
        const {a,story,bag}=pick(v,seed%4,seed%6);
        const words=seats.map(i=>i===a?'fSee'+story:'fBag'+bag);
        const reported=v.both('crossShare');
        assert.deepEqual(reported.shared,[true,true]);
        for(const i of seats){
            assert.equal(crossStatus(reported,i),i===a?leafStories[story].clue:bagName(bag));
            assert.ok(echoLines(reported,i).includes(words[i]));
            v.blocked(i,'say:'+words[1-i]);
        }
        followMouse(v.tap(first,'crossPaths'),v.tap);
        v.tap(1-first,'crossChat');
        v.say(first,'fAgain');
        assert.ok(echoLines(v.state,1-first).includes(words[1-first]));
        v.say(1-first,'fSure');
        v.say(1-first,words[1-first]);
        assert.deepEqual(v.state.shared,[true,true]);
        assert.deepEqual(v.state.guesses,[null,null]);
    }
});

test('a sealed card stays closed even when a tap repeats, a guess changes or the other seat leaves',()=>{
    for(let seed=1;seed<=8;seed++)for(const first of seats){
        const hidden=new Set();
        const count=visit(seed).cards().cross.leaf.scout===first?4:6;
        for(let index=0;index<count;index++){
            const v=visit(seed),other=1-first;
            const paper=structuredClone(v.paper);
            const cards=v.cards();
            v.blocked(first,hide(count));
            v.blocked(other,'crossGuess-0');
            const half=v.tap(first,hide(index));
            assert.equal(half.stage,'leaf');
            assert.equal(crossStatus(half,first),'藏好啦');
            hidden.add(screen(half));
            for(const id of [hide(index),hide((index+1)%count),'crossPaths','crossChat','crossShare','crossOpen']){
                v.blocked(first,id);
            }
            const paired=seats.map(i=>hide(i===first?index:0));
            assert.equal(stepEchoTouches(half,paired,{near:true,ready:true}),half);
            const exchange=v.tap(other,hide(0));
            assert.equal(exchange.stage,'exchange');
            v.blocked(other,hide(0));
            const resolved=structuredClone(followMouse(v.tap(first,'crossPaths'),v.tap));
            v.blocked(other,'crossShare');
            v.tap(other,'crossGuess-2');
            v.blocked(first,'crossOpen');
            v.tap(first,'crossGuess-0');
            const chat=v.tap(other,'crossChat');
            assert.deepEqual(chat.cross,resolved.cross);
            assert.deepEqual(chat.shared,[false,false]);
            const resumed=v.tap(first,'crossPaths');
            assert.equal(resumed.stage,'guess');
            assert.deepEqual(resumed.map,resolved.map);
            assert.deepEqual(resumed.trail,resolved.trail);
            assert.deepEqual(resumed.cross,resolved.cross);
            assert.deepEqual(resumed.guesses,first?[2,0]:[0,2]);
            v.blocked(first,'crossTrace-1');
            v.blocked(other,'crossCare-1');
            v.tap(first,'crossOpen');
            v.blocked(first,'crossOpen');
            v.blocked(other,'crossChat');
            const correction=v.tap(other,'crossGuess-1');
            assert.deepEqual(correction.readyPair,[false,false]);
            assert.deepEqual(correction.cross,resolved.cross);
            v.tap(other,'crossOpen');
            v.tap(0,'crossExit');
            assert.deepEqual(v.paper,paper);
            const replay=v.cards();
            assert.equal(replay.cross.leaf.story,undefined);
            assert.equal(replay.cross.leaf.bag,undefined);
            assert.deepEqual(replay.guesses,[null,null]);
            assert.deepEqual(replay.readyPair,[false,false]);
            assert.equal(replay.cross.key,cards.cross.key);
        }
        assert.equal(hidden.size,1,'the remaining seat must not see which card was selected');
    }
});
