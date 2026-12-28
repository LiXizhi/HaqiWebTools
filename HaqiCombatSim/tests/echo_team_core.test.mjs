import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho,echoActions,echoBeat,echoJob,echoLines,echoTarget,stepEcho,stepEchoTouches} from '../js/echo_spring_core.js';
import {answerMail,afterAnswer} from '../js/echo_answer_core.js';
import {readPaper} from '../js/echo_pocket_core.js';
import {animals,purposeId} from '../js/echo_clue_core.js';
import {nextSecret} from '../js/echo_detail_core.js';
import {childOf,readProjects} from '../js/echo_team_core.js';
import {meetingChoice,springMemory} from '../js/echo_day_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const today='2028-05-22',tomorrow='2028-05-23',sign={shape:'moon',count:3,complete:true};
const opts={near:true,today,day:tomorrow,seed:38};
const ending={day:today,gift:'kite',word:'aBest',place:'bells',token:'feather',sky:'star'};
const mail=readPaper({endings:[ending,null],answers:[null,{...ending,day:tomorrow,gift:'boat'}],
    notes:[{day:tomorrow,place:'bells',item:'crown',wish:'pSmile'},null],bag:['lantern','kite']});
const visits=[
    ['glow','egg','firefly','hFirefly','hLantern'],
    ['wind','egg','chick','hChick','hFeather'],
    ['glow','bud','star','hStar','hRain'],
    ['wind','bud','puff','hPuff','hSeeds'],
];
const seats=[0,1];
const pair=(finder,power,target)=>finder?[target,power]:[power,target];
const reload=paper=>readPaper(JSON.parse(JSON.stringify(paper)));

function act(s,i,id,extra){
    const next=stepEcho(s,i,id,{...opts,...extra});
    assert.notEqual(next,s,s.phase+' should accept '+i+' '+id);
    return next;
}
function blocked(s,i,id,extra){
    assert.equal(stepEcho(s,i,id,{...opts,...extra}),s,s.phase+' should reject '+i+' '+id);
}
function say(s,i,id){
    assert.ok(echoPhrase(id)?.en,id);
    const next=act(s,i,'say:'+id);
    assert.equal(next.sent,id);
    assert.equal(next.speaker,i);
    assert.equal(next.phase,s.phase);
    assert.deepEqual(next.project,s.project);
    return next;
}
function together(s,actions){
    for(const denied of [{near:false},{ready:false},{dual:true}]){
        assert.equal(stepEchoTouches(s,actions,{...opts,...denied}),s);
    }
    const next=stepEchoTouches(s,actions,opts);
    assert.notEqual(next,s,s.phase+' should accept '+actions);
    assert.equal(next.hand,false);
    assert.equal(next.sent,null);
    return next;
}
function agreeOnOrder(chosen){
    const order=act(chosen,0,'discussWish');
    return together(order,['prefer-0','prefer-0']);
}
function desk(paper,kept=sign,day=today){
    const invite={...beginEcho(4,0,null,kept),...answerMail(paper,day)};
    return act(invite,0,'answers',{paper,today:day});
}

// Play from a finished letter. Consent to a visit and guesses are separate from helping.
function reveal(paper,seed=opts.seed){
    const invite=act(desk(paper),0,'chaseAgain',{paper,seed});
    const a=invite.finder,b=1-a,{place,key,move}=invite.secret;
    const walk=act(invite,1,'followTracks');
    const nest=act(walk,a,'seek-'+place);
    const lit=act(nest,b,'shine');
    const who=act(move==='knock'?act(lit,a,move):lit,a,move);
    const marks=together(who,pair(a,'seeMark','countRipples'));
    const why=act(act(marks,b,'predict-'+key),a,'checkWho');
    const items=together(why,pair(a,'lookTool','lookObject'));
    const solved=act(act(items,a,'purpose-'+purposeId(items.puzzle)),b,'checkWhy');
    const found=act(solved,a,'unveil');
    const next=reload(afterAnswer(paper,solved,found));
    assert.deepEqual(next.projects,paper.projects);
    assert.equal(next.clueBook[0].key,key);
    return {found,paper:next};
}

function setup(a){
    const last={key:animals.at(-1),mark:'moon',beats:1,tool:'tape',object:'bell',finder:1-a};
    const {found,paper}=reveal(readPaper({...mail,clueBook:[last],tracks:animals}));
    assert.equal(found.finder,a);
    const build=act(found,1-a,'welcome');
    assert.equal(echoBeat(build),'answerBuild');
    assert.equal(echoTarget(build),found.secret.place);
    assert.equal(build.hand,false);
    assert.deepEqual(build.project,{power:null,target:null});
    assert.deepEqual(build.readyPair,[false,false]);
    return {build,paper};
}

test('both seats can suggest the other choice, but only the owner can change it',()=>{
    for(const a of seats){
        const {build}=setup(a),b=1-a;
        assert.equal(echoJob(build,a),'借什么');
        assert.equal(echoJob(build,b),'帮谁');
        const asked=say(say(build,a,'hWho'),b,'hHow');
        const invited=say(asked,b,'hChoose');
        for(const i of seats){
            for(const id of ['commitHelp','waitHelp','visitChild','lookAgain','plan','tracks','say:hTogether'])blocked(invited,i,id);
            for(const id of i===a?['tend-egg','tend-bud']:['lend-glow','lend-wind'])blocked(invited,i,id);
        }
        for(const first of seats){
            const choice=first===a?'lend-glow':'tend-egg';
            const half=act(invited,first,choice);
            assert.deepEqual(half.project,{power:first===a?'glow':null,target:first===b?'egg':null});
            for(const i of seats)blocked(half,i,'commitHelp');
            const proposed=say(half,first,first===a?'hLight':'hEgg');
            const liked=say(proposed,1-first,'hLike');
            const both=act(liked,1-first,first===a?'tend-egg':'lend-glow');
            assert.deepEqual(both.project,{power:'glow',target:'egg'});
            const other=say(say(both,a,'hBud'),b,'hWind');
            assert.deepEqual(other.readyPair,[false,false]);
            const changed=act(act(other,a,'lend-wind'),b,'tend-bud');
            assert.deepEqual(changed.project,{power:'wind',target:'bud'});
            assert.ok(echoLines(changed,a).includes('hWind'));
            assert.ok(echoLines(changed,b).includes('hBud'));
            const power=say(changed,a,'hWind');
            blocked(power,a,'say:hLike');
            const approval=say(power,b,'hLike');
            const request=say(approval,a,'hReady');
            const answer=say(request,b,'hTogether');
            assert.deepEqual(answer.readyPair,[false,false]);
            assert.equal(answer.phase,'answerBuild');
            assert.deepEqual(both.project,{power:'glow',target:'egg'});
        }
    }
});

test('waiting, proposing another idea or revising either half revokes earlier consent',()=>{
    for(const a of seats)for(const first of seats){
        const {build,paper}=setup(a);
        const chosen=agreeOnOrder(together(build,pair(a,'lend-wind','tend-bud')));
        const ready=act(chosen,first,'commitHelp');
        assert.deepEqual(ready.readyPair,seats.map(i=>i===first));
        assert.equal(ready.phase,'answerBuild');
        blocked(ready,first,'commitHelp');
        blocked(ready,1-first,'waitHelp');
        blocked(ready,first,'say:hInstead');
        blocked(ready,1-first,'say:hWait');
        const asked=say(ready,first,'hReady');
        const willing=say(asked,1-first,'hTogether');
        assert.deepEqual(willing.readyPair,ready.readyPair);
        const veto=say(willing,1-first,'hInstead');
        assert.ok(echoLines(veto,first).includes('hChange'));
        const revisions=[veto,say(veto,first,'hChange'),say(willing,first,'hWait'),act(willing,first,'waitHelp'),
            agreeOnOrder(act(act(willing,a,'reviseHelp'),a,'lend-glow')),agreeOnOrder(act(act(willing,1-a,'reviseHelp'),1-a,'tend-egg'))];
        for(const s of revisions){
            assert.deepEqual(s.readyPair,[false,false]);
            const single=act(s,1-first,'commitHelp');
            assert.equal(single.phase,'answerBuild');
            assert.equal(single.readyPair[first],false);
            assert.deepEqual(afterAnswer(paper,s,single),paper);
        }
        for(const i of seats){
            const back=act(act(willing,i,'reviseHelp'),i,'cancelHelp');
            assert.equal(back.phase,'answerFind');
            assert.equal(back.project,undefined);
            assert.equal(back.readyPair,undefined);
            assert.deepEqual(back.puzzle,build.puzzle);
            assert.deepEqual(afterAnswer(paper,willing,back),paper);
            blocked(back,i,'commitHelp');
            assert.deepEqual(act(back,1-a,'welcome').project,build.project);
        }
    }
});

test('simultaneous touches require two valid actions for one unchanged proposal',()=>{
    for(const a of seats){
        const {build}=setup(a);
        const picks=pair(a,'lend-glow','tend-bud');
        const both=['commitHelp','commitHelp'];
        const chosen=together(build,picks);
        const changed=together(chosen,pair(a,'lend-wind','tend-egg'));
        assert.deepEqual(changed.project,{power:'wind',target:'egg'});
        const approved=act(agreeOnOrder(chosen),a,'commitHelp');
        for(const s of [chosen,act(approved,a,'reviseHelp')]){
            assert.equal(stepEchoTouches(s,picks,opts),s);
            for(const [power,target] of [['wind','bud'],['glow','egg']]){
                const revised=together(s,pair(a,'lend-'+power,'tend-'+target));
                assert.deepEqual(revised.project,{power,target});
                assert.deepEqual(revised.readyPair,[false,false]);
            }
        }
        for(const s of [build,chosen,approved]){
            for(const denied of [[],['commitHelp'],[...both,'commitHelp'],[...picks].reverse(),
                pair(a,'lend-wind','commitHelp'),pair(a,'commitHelp','tend-egg'),
                ['callChild','callChild']]){
                assert.equal(stepEchoTouches(s,denied,opts),s);
            }
        }
        for(const s of [build,approved])assert.equal(stepEchoTouches(s,both,opts),s);
        for(const i of seats)for(const denied of [{ready:false},{near:false}]){
            blocked(chosen,i,'commitHelp',denied);
            blocked(chosen,i,i===a?'lend-wind':'tend-egg',denied);
        }
        const helped=together(agreeOnOrder(changed),both);
        assert.equal(helped.phase,'answerHelped');
        assert.deepEqual(helped.readyPair,[true,true]);
        assert.equal(stepEchoTouches(helped,both,opts),helped);
        assert.equal(stepEchoTouches(helped,picks,opts),helped);
    }
});

test('a simultaneous stop wins over the final approval, even if the approving finger is on the left',()=>{
    const both=['commitHelp','commitHelp'];
    for(const a of seats)for(const first of seats){
        const {build,paper}=setup(a);
        const picks=pair(a,'lend-wind','tend-egg');
        const chosen=agreeOnOrder(together(build,picks));
        const ready=act(chosen,first,'commitHelp');
        for(const veto of ['waitHelp','reviseHelp','say:hWait']){
            const chord=pair(first,veto,'commitHelp');
            for(const invalid of [{ready:false},{near:false},{dual:true}]){
                assert.equal(stepEchoTouches(ready,chord,{...opts,...invalid}),ready);
            }
            assert.equal(stepEchoTouches(ready,[...chord].reverse(),opts),ready);
            const stopped=stepEchoTouches(ready,chord,opts);
            assert.deepEqual(stopped,act(ready,first,veto));
            assert.deepEqual(afterAnswer(paper,ready,stopped),paper);
            let retry=stopped;
            if(veto==='reviseHelp'){
                assert.equal(stopped.phase,'answerBuild');
                assert.equal(stopped.votes,undefined);
                retry=agreeOnOrder(stopped);
            }
            assert.equal(retry.phase,'answerBuild');
            assert.deepEqual(retry.readyPair,[false,false]);
            assert.deepEqual(retry.project,chosen.project);
            if(veto==='say:hWait'){
                assert.equal(retry.sent,'hWait');
                assert.equal(retry.speaker,first);
            }
            for(const i of seats)assert.equal(act(retry,i,'commitHelp').phase,'answerBuild');
            assert.equal(together(retry,both).phase,'answerHelped');
        }
    }
});

function finishTogether(build,paper,power,target){
    const a=build.finder;
    const chosen=agreeOnOrder(together(build,pair(a,'lend-'+power,'tend-'+target)));
    const helped=together(chosen,['commitHelp','commitHelp']);
    const {key,place}=build.secret,{tool,object}=build.puzzle;
    const entry={key,place,power,target,tool,object,leader:a,scene:chosen.weather,first:0,
        ...(build.echo?{echo:build.echo,from:build.from}:{})};
    const rest=(paper.projects||[]).filter(p=>p.key!==key);
    const older=paper.projects?.find(p=>p.key===key);
    const expected={...paper,projects:[entry,...rest],...(older?{earlier:[older]}:{})};
    const result=reload(afterAnswer(paper,chosen,helped));
    assert.deepEqual(result,expected);
    assert.deepEqual(reload(afterAnswer(result,chosen,helped)),expected);
    assert.equal(echoTarget(helped),place);
    assert.equal(echoBeat(helped),'answerHelped');
    return {helped,paper:result};
}

test('a silent pair can reach all four outcomes, reload and call each friend back for a different gift',()=>{
    for(const a of seats)for(const [power,target,child,birth,gift] of visits){
        const b=1-a,{build,paper:before}=setup(a);
        const {helped,paper}=finishTogether(build,before,power,target);
        assert.equal(childOf(helped.project),child);
        assert.deepEqual(echoLines(helped,a),[birth,'hSee']);
        const revisit=say(helped,a,'hSee');
        say(revisit,b,'hTomorrow');
        const home=desk(paper,sign,tomorrow);
        assert.ok(home.answerDue);
        blocked(home,0,'visitChild');
        const reunion=act(home,1,'visitChild');
        assert.equal(echoBeat(reunion),'answerReunion');
        assert.equal(echoTarget(reunion),build.secret.place);
        assert.deepEqual(reunion.previous,paper.projects[0]);
        assert.equal(reunion.finder,a);
        assert.deepEqual(echoLines(reunion,a),['hWhich',power==='wind'?'hUsedWind':'hUsedLight']);
        assert.deepEqual(echoLines(reunion,b),['hPower',target==='egg'?'hSavedEgg':'hSavedBud']);
        for(const first of seats){
            const spoken=say(reunion,first,echoLines(reunion,first)[0]);
            const remembered=say(spoken,1-first,echoLines(spoken,1-first)[1]);
            assert.deepEqual(remembered.calls,[false,false]);
            blocked(remembered,first,'olderChild');
            const once=act(remembered,first,'callChild');
            assert.deepEqual(once.calls,seats.map(i=>i===first));
            blocked(once,first,'callChild');
            blocked(once,1-first,'bringChild');
            assert.equal(stepEchoTouches(once,['callChild','callChild'],opts),once);
            const replied=say(say(once,first,'hCall'),1-first,'hHere');
            assert.equal(replied.phase,'answerReunion');
            assert.equal(act(replied,1-first,'callChild').phase,'answerThanks');
            const back=act(once,first,'backVisit',{paper,today:tomorrow});
            assert.deepEqual(back.inbox,home.inbox);
            assert.deepEqual(act(back,1,'visitChild').calls,[false,false]);
        }
        const thanks=together(reunion,['callChild','callChild']);
        assert.equal(echoBeat(thanks),'answerThanks');
        assert.equal(echoTarget(thanks),build.secret.place);
        assert.deepEqual(echoLines(thanks,a),[gift,'hSee']);
        assert.deepEqual(echoLines(thanks,b),['wNow','hTomorrow']);
        assert.deepEqual(thanks.calls,[true,true]);
        blocked(thanks,a,'callChild');
        blocked(thanks,b,'bringChild');
        const replay=act(thanks,a,'replayThanks');
        assert.deepEqual(echoLines(replay,a),echoLines(thanks,a));
        const back=act(replay,a,'backVisit',{paper,today:tomorrow});
        assert.equal(back.phase,'answerDesk');
        assert.equal(act(back,1,'readAnswer',{paper,today:tomorrow}).answer.gift,'boat');
        assert.deepEqual(paper.answers,mail.answers);
        assert.deepEqual(paper.notes,mail.notes);
    }
});

test('returning to the desk after midnight unlocks a due letter even if the reunion began yesterday',()=>{
    const {build,paper:before}=setup(0);
    const {paper}=finishTogether(build,before,'glow','bud');
    const home=desk(paper);
    assert.equal(home.inbox[1].waiting,true);
    blocked(home,1,'readAnswer',{paper});
    const reunion=act(home,1,'visitChild');
    const once=act(reunion,0,'callChild');
    const thanks=act(once,1,'callChild');
    for(const s of [reunion,once,thanks]){
        const sameDay=act(s,0,'backVisit',{paper,today});
        assert.deepEqual(sameDay.inbox,home.inbox);
        const back=act(s,0,'backVisit',{paper,today:tomorrow});
        assert.equal(back.answerDue,true);
        assert.equal(back.inbox[1].waiting,false);
        assert.deepEqual(back.projects,paper.projects);
        const letter=act(back,1,'readAnswer',{paper,today:tomorrow});
        assert.equal(letter.answer.gift,'boat');
        assert.deepEqual(paper.answers,mail.answers);
    }
});

test('legacy saves cannot create an invitation and project history strips guesses, lines and partial choices',()=>{
    const row={key:'moth',place:'bells',power:'glow',target:'egg',tool:'ribbon',object:'kite',leader:1};
    for(const projects of [undefined,null,{},'moth',[null,false,{},[]],...[{key:'constructor'},{place:'bell'},
        {power:null},{target:'flower'},{leader:'1'},{leader:false},{object:'plane'},{tool:'string'}].map(v=>[{...row,...v}])]){
        assert.deepEqual(readPaper({...mail,projects}),mail);
        blocked(desk(readPaper({...mail,projects})),1,'visitChild');
    }
    const dirty={...row,sent:'private',readyPair:[true,true],prediction:'snail',mismatch:'tool',answer:ending};
    assert.deepEqual(readProjects([dirty,{...row,power:'wind'},null,{},false,0,{...row,key:'seal'}]),[row]);
    const only=reload({projects:[dirty]});
    assert.deepEqual(only.projects,[row]);
    const home=desk(only,null);
    assert.deepEqual(echoActions(home,1),['visitChild']);
    const reunion=act(home,1,'visitChild');
    const thanks=together(reunion,['callChild','callChild']);
    blocked(thanks,0,'plan');
    assert.equal(act(thanks,0,'makeSign').phase,'shape');
});

test('six visits keep each visitor’s latest decision on top and switching friends clears both calls',()=>{
    let paper=mail;
    for(let n=0;n<animals.length;n++){
        const current=reveal(paper,n+1);
        const {found}=current;
        assert.equal(found.previous,undefined);
        blocked(found,found.finder,'visitChild');
        const build=act(found,1-found.finder,'welcome');
        const [power,target]=visits[n%4];
        paper=finishTogether(build,current.paper,power,target).paper;
    }
    assert.deepEqual(new Set(paper.projects.map(p=>p.key)),new Set(animals));
    const home=desk(paper);
    let reunion=act(home,1,'visitChild');
    for(const row of paper.projects){
        assert.deepEqual(reunion.previous,row);
        assert.deepEqual(reunion.calls,[false,false]);
        assert.equal(reunion.finder,row.leader);
        assert.equal(echoTarget(reunion),row.place);
        assert.equal(purposeId(reunion.puzzle),purposeId(row));
        blocked(reunion,1-row.leader,'olderChild');
        reunion=act(act(reunion,1-row.leader,'callChild'),row.leader,'olderChild');
    }
    assert.deepEqual(reunion.previous,paper.projects[0]);
    assert.deepEqual(reunion.calls,[false,false]);
    assert.deepEqual(act(reunion,0,'backVisit',{paper}).projects,paper.projects);
});

test('a repeat visit can bring the earlier friend into a new plan without reusing consent or overwriting it on cancel',()=>{
    const seeds=Array.from({length:64},(_,i)=>i+1);
    for(const a of seats)for(const swap of [false,true]){
        const b=1-a,{build,paper}=setup(a);
        const first=finishTogether(build,paper,'glow','egg').paper;
        const old=first.projects[0];
        // Reveal one or two more visitors without helping. The clue book advances, the last joint decision stays.
        let history=first;
        for(let n=0;n<(swap?2:1);n++){
            const skipped=reveal(history,seeds.find(seed=>nextSecret(ending,history.tracks,seed).key!==old.key));
            assert.equal(act(skipped.found,skipped.found.finder,'finish'),null);
            assert.deepEqual(skipped.paper.projects,[old]);
            history=skipped.paper;
        }
        const seed=seeds.find(n=>nextSecret(ending,history.tracks,n).key===old.key);
        assert.ok(seed);
        const revisit=reveal(history,seed);
        const {found}=revisit,leader=found.finder;
        assert.equal(leader,swap?b:a);
        assert.deepEqual(found.previous,old);
        assert.notEqual(purposeId(found.puzzle),purposeId(old));
        const remembered=say(found,1-leader,'hRemember');
        blocked(remembered,1-leader,'visitChild');
        const reunion=act(remembered,leader,'visitChild');
        assert.equal(reunion.finder,a);
        assert.equal(echoTarget(reunion),old.place);
        assert.equal(purposeId(reunion.puzzle),purposeId(old));
        const thanks=together(reunion,['callChild','callChild']);
        assert.equal(echoLines(thanks,a)[0],'hLantern');
        const back=act(thanks,a,'backVisit');
        assert.equal(back.phase,'answerFind');
        assert.deepEqual(back.puzzle,found.puzzle);
        blocked(thanks,a,'bringChild');
        const brought=act(thanks,b,'bringChild');
        assert.equal(brought.brought,true);
        assert.equal(brought.finder,leader);
        assert.deepEqual(brought.previous,old);
        assert.deepEqual(brought.puzzle,found.puzzle);
        assert.equal(echoTarget(brought),found.secret.place);
        assert.deepEqual(brought.readyPair,[false,false]);
        assert.deepEqual(brought.project,{power:null,target:null});
        for(const i of seats){
            say(brought,i,'hSame');
            blocked(brought,i,'commitHelp');
        }
        const left=act(brought,a,'cancelHelp');
        assert.deepEqual(afterAnswer(revisit.paper,brought,left),revisit.paper);
        assert.deepEqual(act(left,leader,'visitChild').previous,old);
        const next=finishTogether(brought,revisit.paper,'wind','bud');
        assert.equal(next.helped.brought,true);
        assert.deepEqual(echoLines(next.helped,leader),['hPuff','cLast']);
        assert.equal(next.paper.projects.length,1);
        const again=act(desk(next.paper),1,'visitChild');
        assert.equal(childOf(again.previous),'puff');
        assert.equal(purposeId(again.puzzle),purposeId(found.puzzle));
        assert.equal(echoLines(together(again,['callChild','callChild']),leader)[0],'hSeeds');
        assert.equal(childOf(old),'firefly');
    }
});

test('a reunion can lead to a counterproposal and a shared appointment without losing the saved friends',()=>{
    for(const a of seats){
        const b=1-a,{build,paper}=setup(a);
        const saved=finishTogether(build,readPaper({...paper,answers:undefined}),'wind','egg').paper;
        const data=new Map();
        const storage=()=>({getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)});
        const memory=(role='pair')=>springMemory('haqi.echo-spring.v1.'+role,storage);
        assert.ok(memory().storePaper(saved));
        assert.equal(readPaper(memory('other').paper()).projects,undefined);
        const reunion=act(desk(readPaper(memory().paper())),1,'visitChild');
        const thanks=together(reunion,['callChild','callChild']);
        const asked=say(say(thanks,a,'hSee'),b,'hTomorrow');
        blocked(asked,a,'plan');
        const plan=act(asked,b,'plan');
        assert.deepEqual(plan.kept,sign);
        const offer=act(say(plan,b,'meetTree'),b,'fireflies');
        assert.equal(act(offer,a,'decline'),null);
        const counter=act(say(offer,a,'otherBell'),a,'counter');
        assert.equal(counter.received,'otherBell');
        blocked(counter,a,'agreeMeet');
        const booked=act(counter,b,'agreeMeet');
        const request=act(booked,b,'askDay');
        blocked(request,b,'keepDay');
        assert.equal(act(request,a,'noDay').phase,'booked');
        const goal=act(request,a,'keepDay');
        const {place,day,shape,count}=goal;
        assert.equal(place,'bells');
        assert.equal(day,tomorrow);
        assert.ok(memory().change(sign,null,{place,day,shape,count}));
        const date=memory().promise(sign);
        assert.equal(meetingChoice(null,date,today).date,null);
        const start={...beginEcho(1,0,null,sign),...meetingChoice(null,date,tomorrow)};
        const meeting=act(act(start,0,'meet'),1,'attend');
        assert.equal(echoTarget(meeting),place);
        const linked=act(together(meeting,['warm','cool']),0,'link');
        assert.equal(linked.phase,'bridge');
        const paperAgain=readPaper(memory().paper());
        assert.deepEqual(paperAgain,saved);
        // As in the controller, a due bridge receives the current mailbox after linking.
        const bridge={...linked,...answerMail(paperAgain,tomorrow)};
        assert.equal(bridge.answerDue,false);
        assert.ok(echoActions(bridge,0).includes('answers'));
        blocked(bridge,1,'answers',{paper:paperAgain,today:tomorrow});
        const letters=act(bridge,0,'answers',{paper:paperAgain,today:tomorrow});
        assert.equal(letters.phase,'answerDesk');
        const child=act(letters,1,'visitChild');
        assert.equal(childOf(child.previous),'chick');
    }
});
