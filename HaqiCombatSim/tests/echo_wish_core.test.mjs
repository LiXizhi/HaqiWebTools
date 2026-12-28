import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho,echoActions,echoLines,echoScope,echoTarget,stepEcho,stepEchoTouches} from '../js/echo_spring_core.js';
import {openSides,sideEntry} from '../js/echo_side_core.js';
import {afterAnswer,answerMail} from '../js/echo_answer_core.js';
import {readPaper} from '../js/echo_pocket_core.js';
import {childOf} from '../js/echo_team_core.js';
import {meetingChoice,springMemory,validPromise} from '../js/echo_day_core.js';

import {answerStory} from '../js/views/adventure/echo_answer_view.js';

test('the desk invites a visit without claiming an outstanding favor after a reunion or on a legacy save',()=>{
    const old={key:'frog',place:'spring',object:'kite',tool:'parcel',leader:0,power:'glow',target:'egg'};
    for(const project of [old,{...old,scene:'heat',first:1}]){
        const desk={...enter(reload({...empty,projects:[project]})),phase:'answerDesk'};
        assert.equal(desk.projects.length,1);
        assert.equal(answerStory(desk)[0],'我们帮过的伙伴');
    }
});

const today='2028-05-22';
const opts={near:true,seed:17,today};
const seats=[0,1];
const pair=(a,left,right)=>a?[right,left]:[left,right];
const reload=paper=>readPaper(JSON.parse(JSON.stringify(paper)));
const empty=readPaper();
const enter=paper=>({...beginEcho(23),...answerMail(paper,today)});
const words={fog:'wFog',rain:'wRain',heat:'wHeat'};

function act(s,i,id,options){
    const next=stepEcho(s,i,id,{...opts,...options});
    assert.notEqual(next,s,s.phase+' should accept '+i+' '+id);
    return next;
}
function blocked(s,i,id,options){
    assert.equal(stepEcho(s,i,id,{...opts,...options}),s,s.phase+' should reject '+i+' '+id);
}
function touch(s,actions){
    const next=stepEchoTouches(s,actions,opts);
    assert.notEqual(next,s,s.phase+' should accept '+actions);
    return next;
}
function say(s,i,line){
    assert.ok(echoLines(s,i).includes(line),s.phase+' should offer '+i+' '+line);
    const next=act(s,i,'say:'+line);
    assert.equal(next.speaker,i);
    assert.equal(next.sent,line);
    for(const field of ['phase','votes','project','readyPair','calls'])assert.deepEqual(next[field],s[field]);
    return next;
}
function join(offer,paper,seed){
    const who=act(offer,1-offer.inviter,'joinHelp',{paper,seed});
    assert.equal(who.phase,'answerWho');
    assert.equal(echoTarget(who),'spring');
    assert.ok(openSides(who));
    return who;
}
function reveal(paper=empty,seed=opts.seed,offer=act(enter(paper),0,'quickHelp')){
    const who=join(offer,paper,seed),a=who.finder,b=1-a;
    const p=who.puzzle;
    const both=touch(who,pair(a,'seeMark','countRipples'));
    const visitor=p.suspects.find(x=>x.mark===p.mark&&x.beats===p.beats);
    const why=act(act(both,b,'predict-'+visitor.key),a,'checkWho');
    const seen=touch(why,pair(a,'lookTool','lookObject'));
    const solved=act(act(seen,a,'purpose-'+p.tool+'-'+p.object),b,'checkWhy');
    blocked(solved,b,'unveil');
    const found=act(solved,a,'unveil');
    assert.equal(found.phase,'answerFind');
    assert.equal(found.secret.key,visitor.key);
    assert.equal(found.hand,false);
    assert.equal(found.answer,undefined);
    const saved=reload(afterAnswer(paper,solved,found));
    assert.deepEqual(saved.projects,paper.projects);
    assert.deepEqual(saved.answers,paper.answers);
    assert.deepEqual(saved.endings,paper.endings);
    return {found,saved};
}
function discuss(found,power='glow',target='egg'){
    const a=found.finder,b=1-a;
    const build=act(found,b,'welcome');
    const picked=touch(build,pair(a,'lend-'+power,'tend-'+target));
    for(const i of seats)blocked(picked,i,'commitHelp');
    const opened=act(picked,b,'discussWish');
    assert.deepEqual(opened.votes,[null,null]);
    assert.deepEqual(opened.project,{power,target,scene:found.weather,first:null,
        ...(found.echo?{echo:found.echo,from:found.from}:{})});
    return opened;
}
function bothChoose(s,first){
    const result=touch(s,seats.map(()=>'prefer-'+first));
    assert.equal(result.project.first,first);
    assert.deepEqual(result.readyPair,[false,false]);
    return result;
}
function rejoin(paper){
    const desk=act(enter(paper),0,'answers',{paper});
    return act(desk,1,'visitChild');
}

test('a new guest can invite a partner at the spring without mail, an appointment or a handoff',()=>{
    const start=beginEcho(12);
    assert.ok(sideEntry(start).includes('quickHelp'));
    assert.ok(!sideEntry(start).includes('answers'));
    blocked(start,1,'quickHelp');
    for(const guard of [{near:false},{ready:false},{dual:true}])blocked(start,0,'quickHelp',guard);
    const offer=act(start,0,'quickHelp');
    assert.equal(offer.phase,'answerOffer');
    assert.ok(openSides(offer));
    assert.equal(offer.secret,undefined);
    blocked(offer,0,'joinHelp');
    for(const i of seats)assert.equal(act(offer,i,'decline'),null);
    const who=join(say(offer,1,'aYes'),empty,12);
    blocked(who,1,'joinHelp');
    assert.equal(act(who,who.finder,'backEnding'),null);
    const {found,saved}=reveal();
    assert.equal(found.kept,null);
    assert.deepEqual(Object.keys(saved).sort(),['bag','clueBook','notes','tracks']);
    assert.equal(act(found,found.finder,'finish'),null);
    const next=act(found,1-found.finder,'tracks',{paper:saved});
    assert.equal(next.phase,'answerOffer');
    assert.equal(next.inviter,1-found.finder);
    blocked(next,next.inviter,'joinHelp');
    const replay=join(next,saved,12);
    assert.equal(replay.finder,1-found.finder);
    assert.notEqual(replay.secret.key,found.secret.key);
});

test('disagreement invites questions in both directions and a spoken yes never changes a vote',()=>{
    const {found}=reveal();
    const s=discuss(found);
    for(const i of seats){
        const other=1-i;
        const one=act(s,i,'prefer-1');
        assert.deepEqual(one.votes,pair(i,1,null));
        for(const seat of seats)blocked(one,seat,'commitHelp');
        const split=act(one,other,'prefer-0');
        assert.equal(split.project.first,null);
        assert.deepEqual(one.votes,pair(i,1,null));
        assert.equal(stepEchoTouches(split,['commitHelp','commitHelp'],opts),split);
        for(const speaker of seats){
            const listener=1-speaker;
            const id=words[s.weather]+split.votes[speaker];
            const pitch=say(split,speaker,id+'Pick');
            blocked(pitch,speaker,'say:'+id+'Why');
            blocked(pitch,speaker,'say:'+id+'A');
            const ask=say(pitch,listener,id+'Why');
            blocked(ask,listener,'say:'+id+'B');
            for(const reply of [id+'A',id+'B']){
                const response=say(ask,speaker,reply);
                const yes=say(response,listener,'wOkay');
                for(const seat of seats)blocked(yes,seat,'commitHelp');
                const changed=act(yes,listener,'prefer-'+split.votes[speaker]);
                assert.equal(changed.sent,null);
                assert.equal(changed.project.first,split.votes[speaker]);
                assert.deepEqual(changed.readyPair,[false,false]);
                assert.equal(act(changed,speaker,'commitHelp').phase,'answerBuild');
            }
        }
    }
});

test('both players can rethink the order or the recipe, even as a partner approves',()=>{
    const {found,saved}=reveal();
    const agreed=bothChoose(discuss(found),0);
    for(const i of seats){
        const half=act(agreed,i,'commitHelp');
        assert.deepEqual(afterAnswer(saved,agreed,half),saved);
        const change=act(half,i,'prefer-1');
        assert.deepEqual(change.readyPair,[false,false]);
        assert.deepEqual(change.votes,pair(i,1,0));
        assert.deepEqual(touch(half,pair(i,'prefer-1','commitHelp')),change);
        assert.deepEqual(touch(half,pair(i,'prefer-1','prefer-0')),change);
        for(const seat of seats)blocked(change,seat,'commitHelp');
        const retry=act(change,1-i,'prefer-1');
        assert.deepEqual(retry.readyPair,[false,false]);
        assert.equal(act(retry,1-i,'commitHelp').phase,'answerBuild');
        for(const wait of [act(half,i,'waitHelp'),act(half,i,'say:hWait'),act(half,1-i,'say:hInstead')]){
            assert.deepEqual(wait.votes,[0,0]);
            assert.deepEqual(wait.readyPair,[false,false]);
            assert.equal(wait.weather,agreed.weather);
        }
        const rewind=touch(half,pair(i,'reviseHelp','commitHelp'));
        assert.equal(rewind.votes,undefined);
        assert.deepEqual(rewind.project,{power:'glow',target:'egg'});
        blocked(rewind,1-i,'commitHelp');
        const changed=act(rewind,found.finder,'lend-wind');
        assert.equal(act(changed,i,'discussWish').weather,found.weather);
        const cancelled=act(changed,i,'cancelHelp');
        assert.equal(cancelled.phase,'answerFind');
        assert.deepEqual(afterAnswer(saved,changed,cancelled),saved);
        assert.equal(discuss(cancelled).weather,found.weather);
    }
});

test('stale, malformed, distant and one-sided actions cannot complete a decision',()=>{
    const {found}=reveal();
    const wish=discuss(found);
    const agreed=bothChoose(wish,1);
    for(const s of [wish,agreed]){
        for(const i of seats){
            for(const id of ['lend-wind','tend-bud','discussWish','prefer-2','prefer-null','callChild','joinHelp',null,undefined])blocked(s,i,id);
            for(const guard of [{near:false},{ready:false}])blocked(s,i,'prefer-0',guard);
        }
        const fingers=['prefer-0','prefer-0'];
        for(const guard of [{near:false},{ready:false},{dual:true}])assert.equal(stepEchoTouches(s,fingers,{...opts,...guard}),s);
        for(const bad of [new Array(2),['prefer-0',null],['prefer-0'],['prefer-0','prefer-2'],['prefer-1','joinHelp']]){
            assert.equal(stepEchoTouches(s,bad,opts),s);
        }
    }
    const helped=touch(agreed,['commitHelp','commitHelp']);
    for(const i of seats)for(const id of ['commitHelp','prefer-0','reviseHelp','discussWish'])blocked(helped,i,id);
});

test('all four familiar pairs lead to three different dilemmas, each with two orders and the opposite reunion',()=>{
    const outcomes=[['glow','egg','firefly'],['wind','egg','chick'],['glow','bud','star'],['wind','bud','puff']];
    for(const [power,target,child] of outcomes){
        let paper=empty;
        const seen=new Set();
        for(let n=0;n<3;n++){
            const {found,saved}=reveal(paper,61+n);
            const wish=discuss(found,power,target);
            const scene=found.weather;
            seen.add(scene);
            for(const first of seats){
                const agreed=bothChoose(wish,first);
                const helped=touch(agreed,['commitHelp','commitHelp']);
                assert.equal(helped.phase,'answerHelped');
                assert.equal(helped.sent,null);
                paper=reload(afterAnswer(saved,agreed,helped));
                const expected={key:found.secret.key,place:'spring',power,target,tool:found.puzzle.tool,
                    object:found.puzzle.object,leader:found.finder,scene,first};
                assert.deepEqual(paper.projects[0],expected);
                assert.equal(childOf(expected),child);
                assert.deepEqual(reload(afterAnswer(paper,agreed,helped)),paper);
                const offered=say(helped,1-found.finder,'wTomorrow');
                const promise=say(offered,found.finder,'wPromise');
                assert.equal(promise.kept,null);
                assert.equal(act(promise,1-found.finder,'makeSign').phase,'shape');
                const reunion=rejoin(paper);
                assert.deepEqual(reunion.previous,expected);
                const called=act(reunion,first,'callChild');
                const remembered=say(called,first,'wRemember');
                blocked(remembered,1-first,'say:'+words[scene]+first+'Pick');
                const later=say(remembered,1-first,words[scene]+(1-first)+'Pick');
                assert.equal(later.phase,'answerReunion');
                const thanks=act(later,1-first,'callChild');
                assert.equal(thanks.phase,'answerThanks');
                assert.deepEqual(thanks.previous,expected);
                say(thanks,1-found.finder,'wNow');
                assert.deepEqual(touch(reunion,['callChild','callChild']).previous,expected);
            }
        }
        assert.deepEqual(seen,new Set(Object.keys(words)));
    }
});

test('even on a repeat visit, the last plan and that particular visitor both get fresh weather',()=>{
    let paper=empty;
    for(let n=0;n<42;n++){
        const seed=1337+n*41;
        const {found,saved}=reveal(paper,seed);
        assert.equal(reveal(paper,seed).found.weather,found.weather);
        assert.notEqual(found.weather,paper.projects?.[0].scene);
        if(n>=6){
            assert.equal(found.previous.key,found.secret.key);
            assert.notEqual(found.weather,found.previous.scene);
        }
        const agreed=bothChoose(discuss(found),n%2);
        const helped=touch(agreed,['commitHelp','commitHelp']);
        paper=reload(afterAnswer(saved,agreed,helped));
        assert.equal(paper.projects.length,Math.min(n+1,6));
        assert.equal(new Set(paper.projects.map(row=>row.key)).size,paper.projects.length);
    }
});

test('old plans remain playable and invalid or partial stories cannot invent a second wish',()=>{
    const legacy={key:'frog',place:'bells',power:'wind',target:'bud',tool:'tape',object:'bell',leader:0};
    for(const bad of [{},{first:1},{scene:'fog'},{scene:'constructor',first:1},{scene:'fog',first:'1'},
        {scene:'fog',first:true},{scene:'heat',first:2},{scene:'rain',first:null}]){
        const paper=reload({projects:[{...legacy,...bad,votes:[0,0],sent:'private'}]});
        assert.deepEqual(paper.projects,[legacy]);
        const reunion=rejoin(paper);
        const first=act(reunion,0,'callChild');
        assert.ok(!echoLines(first,0).includes('wRemember'));
        const thanks=act(first,1,'callChild');
        assert.ok(echoLines(thanks,1).includes('hGrown'));
        assert.ok(!echoLines(thanks,1).includes('wNow'));
    }
});

test('a decision survives a guest reload without consuming mail or saving either reason',()=>{
    const tomorrow='2028-05-23';
    const letter={day:tomorrow,gift:'kite',word:'aBest',place:'bells',token:'feather'};
    const mail=readPaper({answers:[letter,null],endings:[null,{...letter,day:today,sky:'star'}],
        notes:[null,{day:tomorrow,place:'bells',item:'crown',wish:'pSmile'}],bag:['kite']});
    const {found,saved}=reveal(mail);
    const wish=discuss(found);
    const one=act(wish,0,'prefer-0');
    const asked=say(one,1,words[found.weather]+'0Why');
    const replied=say(asked,0,words[found.weather]+'0B');
    const voted=act(replied,1,'prefer-0');
    const yes=act(voted,1,'commitHelp');
    assert.deepEqual(afterAnswer(saved,voted,yes),saved);
    const helped=act(yes,0,'commitHelp');
    const result=afterAnswer(saved,yes,helped);
    for(const k of ['answers','endings','notes','bag'])assert.deepEqual(result[k],mail[k]);
    const data=new Map();
    const memory=id=>springMemory(echoScope([id]),()=>({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}));
    const local='0123456789abcdef';
    assert.ok(memory(local).storePaper(result));
    assert.equal(memory('fedcba9876543210').paper(),null);
    const copy=memory(local).paper();
    assert.deepEqual(copy,result);
    assert.doesNotMatch(JSON.stringify(copy),/votes|readyPair|speaker|sent|Why|prediction/);
    const desk=act(enter(copy),0,'answers',{paper:copy});
    blocked(desk,0,'readAnswer',{paper:copy});
    const reunion=act(desk,1,'visitChild');
    const thanks=touch(reunion,['callChild','callChild']);
    const back=act(thanks,thanks.finder,'backVisit',{paper:copy,today:tomorrow});
    assert.deepEqual(act(back,0,'readAnswer',{paper:copy,today:tomorrow}).answer,letter);
    assert.ok(echoActions(back,1).includes('visitChild'));
});

test('the first two wishes lead to an agreed return date and a reunion without a single letter',()=>{
    const tomorrow='2028-05-23';
    const {found,saved}=reveal();
    const agreed=bothChoose(discuss(found,'wind','bud'),1);
    const helped=touch(agreed,['commitHelp','commitHelp']);
    const paper=reload(afterAnswer(saved,agreed,helped));
    const offered=say(helped,1-found.finder,'wTomorrow');
    const promised=say(offered,found.finder,'wPromise');
    for(const i of seats)blocked(promised,i,'keepDay');
    const shape=act(promised,1-found.finder,'makeSign');
    const preview=act(act(shape,0,'moon'),1,'3');
    blocked(preview,0,'seal');
    const sign=act(act(preview,1,'approve'),0,'seal');
    const plan=act(sign,0,'plan');
    const invite=act(plan,0,'fireflies');
    const counter=act(invite,1,'counter');
    const booked=act(counter,0,'agreeMeet');
    assert.equal(booked.date,'bells');
    const request=act(booked,0,'askDay',{day:tomorrow});
    blocked(request,0,'keepDay');
    assert.equal(act(request,1,'noDay').phase,'booked');
    const accepted=act(request,1,'keepDay');
    const date=validPromise(accepted,plan.kept);
    assert.deepEqual(date,{day:tomorrow,place:'bells',shape:'moon',count:3});
    const next={...beginEcho(31,0,null,plan.kept),...meetingChoice(null,date,tomorrow),...answerMail(paper,tomorrow)};
    assert.equal(next.answerDue,false);
    assert.ok(sideEntry(next).includes('meet'));
    const meet=act(next,0,'meet');
    assert.equal(act(meet,1,'decline'),null);
    const meeting=act(meet,1,'attend');
    const bridge=act(touch(meeting,['warm','cool']),0,'link');
    const desk=act(bridge,0,'answers',{paper,today:tomorrow});
    const child=act(desk,1,'visitChild');
    const recall=say(act(child,0,'callChild'),0,'wRemember');
    const second=say(recall,1,words[found.weather]+'0Pick');
    const complete=act(second,1,'callChild');
    assert.equal(complete.phase,'answerThanks');
    assert.equal(childOf(complete.previous),'puff');
    assert.deepEqual(complete.previous,paper.projects[0]);
    assert.deepEqual(act(complete,1-complete.finder,'plan').kept,plan.kept);
});
