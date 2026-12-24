import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho,echoActions,echoLines,echoBeat,echoTarget,stepEcho,stepEchoTouches} from '../js/echo_spring_core.js';
import {readPaper} from '../js/echo_pocket_core.js';
import {answerMail,afterAnswer} from '../js/echo_answer_core.js';
import {nextSecret} from '../js/echo_detail_core.js';
import {animals,makePuzzle,purposeId,purposeLine,readClueBook} from '../js/echo_clue_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const today='2028-06-02',sign={shape:'star',count:2,complete:true};
const ending={day:'2028-06-01',gift:'kite',token:'shell',word:'aLaugh',place:'bells',sky:'moon'};
const pending={...ending,day:'2028-06-03',gift:'balloon'};
const opts={near:true,today,seed:61};

test('two visits using the same tool or toy rest that whole clue without leaving a giveaway',()=>{
    const labels=['boat','bell','kite'],tools=['parcel','ribbon','tape'];
    for(const tool of tools)for(const object of labels)for(const repeat of ['tool','object']){
        const last={key:'bird',mark:'moon',beats:2,tool,object,finder:1};
        const older={...last,key:'snail',finder:0,...(repeat==='tool'?
            {object:labels[(labels.indexOf(object)+1)%3]}:{tool:tools[(tools.indexOf(tool)+1)%3]})};
        for(const oldTool of tools)for(const oldObject of labels){
            const old={...last,key:'moth',tool:oldTool,object:oldObject};
            for(let seed=1;seed<=12;seed++){
                const p=makePuzzle('moth',[last,older,old],seed);
                assert.ok(p.reasons.every(r=>r[repeat]!==last[repeat]&&purposeId(r)!==purposeId(old)));
                verifyGrid(p.reasons,'tool','object',p);
            }
        }
    }
});
const stamp=row=>row.mark+'-'+row.beats;
const allValues=(list,key)=>new Set(list.map(r=>r[key]));
function verifyGrid(rows,left,right,answer){
    assert.equal(rows.length,4);
    assert.equal(new Set(rows.map(r=>r[left]+'-'+r[right])).size,4);
    for(const key of [left,right]){
        assert.equal(allValues(rows,key).size,2);
        assert.equal(rows.filter(r=>r[key]===answer[key]).length,2);
    }
    const match=rows.filter(r=>r[left]===answer[left]&&r[right]===answer[right]);
    assert.equal(match.length,1);
    return match[0];
}

test('every friend can bring all nine purposes and leave all nine signs, in every answer position',()=>{
    for(const key of animals){
        const signs=new Set(),goals=new Set(),whoPositions=new Set(),whyPositions=new Set();
        for(let seed=0;seed<128;seed++){
            const p=makePuzzle(key,[],seed);
            assert.deepEqual(makePuzzle(key,[],seed),p);
            const who=verifyGrid(p.suspects,'mark','beats',p),why=verifyGrid(p.reasons,'tool','object',p);
            assert.equal(who.key,key);
            assert.equal(allValues(p.suspects,'key').size,4);
            assert.ok(p.suspects.every(r=>animals.includes(r.key)));
            signs.add(stamp(p));goals.add(purposeId(p));
            whoPositions.add(p.suspects.indexOf(who));whyPositions.add(p.reasons.indexOf(why));
            assert.ok(echoPhrase(purposeLine(p))?.en);
        }
        assert.equal(signs.size,9);
        assert.equal(goals.size,9);
        for(const positions of [whoPositions,whyPositions])assert.deepEqual(positions,new Set([0,1,2,3]));
    }
});

test('after six visits neither the original order nor the first visitor predicts who is next',()=>{
    for(let n=0;n<animals.length;n++){
        const past=[...animals.slice(n),...animals.slice(0,n)];
        const possible=new Set();
        for(let seed=0;seed<64;seed++){
            const secret=nextSecret(ending,past,seed);
            assert.deepEqual(secret,nextSecret(ending,past,seed));
            possible.add(secret.key);
        }
        assert.deepEqual(possible,new Set(past.slice(0,-1)));
    }
});

const old={key:'snail',mark:'heart',beats:2,tool:'tape',object:'bell',finder:1};
test('even a player who remembers all six old cards cannot exclude a decoy by its last sign or purpose',()=>{
    // Exercise adjacent and diagonal forbidden cells, and six identical old signs.
    for(const tool of ['tape','ribbon','parcel'])for(const object of ['bell','kite','boat']){
        for(let seed=1;seed<=64;seed++){
            const book=animals.map((key,i)=>({...old,key,finder:i%2,...(i===1?{tool,object}:{}),
                ...(seed%2?{beats:1+i%3,mark:['heart','moon','star'][i%3]}:{})}));
            const p=makePuzzle(book[1].key,book,seed);
            const who=verifyGrid(p.suspects,'mark','beats',p);
            assert.equal(who.key,book[1].key);
            verifyGrid(p.reasons,'tool','object',p);
            assert.equal(allValues(p.suspects,'key').size,4);
            for(const r of p.suspects){
                assert.notEqual(r.key,book[0].key);
                assert.notEqual(stamp(r),stamp(book.find(item=>item.key===r.key)));
            }
            for(const r of p.reasons){
                assert.notEqual(purposeId(r),purposeId(book[0]));
                assert.notEqual(purposeId(r),purposeId(book[1]));
            }
        }
    }
});

test('only bounded public opening records survive a reload, including malformed or pre-clue saves',()=>{
    const mail={endings:[ending,null],tracks:animals,answers:[pending,null]};
    for(const bad of [null,{},'snail',undefined,[{...old,key:'constructor'}],[{...old,mark:'moon!'}],[{...old,beats:'2'}],
        [{...old,beats:0}],[{...old,finder:true}],[{...old,tool:'flower'}],[{...old,object:'plane'}]]){
        assert.deepEqual(readPaper({...mail,clueBook:bad}),readPaper(mail));
    }
    const dirty=[{...old,private:'secret',mismatch:'tool',prediction:'moth'},{...old,finder:0},null,0,{},[],{...old,key:'bird'}];
    assert.deepEqual(readClueBook(dirty),[old]);
    assert.deepEqual(readPaper({...mail,clueBook:dirty}),{...readPaper(mail),clueBook:[old]});
});

function act(s,seat,id,options=opts){
    const next=stepEcho(s,seat,id,options);
    assert.notEqual(next,s,s.phase+' must allow '+seat+' to '+id);
    return next;
}
function blocked(s,seat,id,options=opts){
    assert.equal(stepEcho(s,seat,id,options),s,s.phase+' must reject '+seat+' doing '+id);
}
function desk(options){
    const start={...beginEcho(23,0,null,sign),...answerMail(options.paper,today)};
    return act(start,0,'answers',options);
}
function enterCase(finder,reader=1-finder,prior=[],seed=opts.seed){
    const slots=item=>reader?[null,item]:[item,null];
    const latest={...old,finder:1-finder,key:animals.at(-1)};
    const paper=readPaper({endings:slots(ending),answers:slots(pending),tracks:animals,clueBook:[latest,...prior]});
    const options={...opts,paper,seed},start=desk(options);
    blocked(start,reader,'readAnswer',options);
    blocked(start,1-reader,'chaseAgain',options);
    blocked(start,reader,'chaseAgain',{...options,paper:readPaper()});
    const invite=act(start,reader,'chaseAgain',options);
    assert.equal(invite.finder,finder);
    assert.deepEqual(invite.answer,ending);
    assert.equal(invite.again,true);
    blocked(invite,reader,'followTracks');
    const walk=act(invite,1-reader,'followTracks');
    const nest=act(walk,finder,'seek-'+walk.secret.place);
    for(const seat of [0,1])assert.ok(echoLines(nest,seat).every(id=>!id.startsWith('dAsk')));
    let lit=act(nest,1-finder,'shine');
    if(nest.secret.move==='knock')lit=act(lit,finder,'knock');
    const who=act(lit,finder,nest.secret.move);
    return {who,options};
}

function inspect(s,who){
    const a=s.finder,b=1-a;
    assert.equal(echoBeat(s),who?'answerWho':'answerWhy');
    assert.equal(echoTarget(s),s.secret.place);
    const clueA=who?'seeMark':'lookTool',clueB=who?'countRipples':'lookObject';
    const pair=a?[clueB,clueA]:[clueA,clueB];
    const {mark,beats,tool,object}=s.puzzle;
    const replyA=who?{star:'cStar',moon:'cMoon',heart:'cHeart'}[mark]:{tape:'cTape',ribbon:'cRibbon',parcel:'cParcel'}[tool];
    const replyB=who?['cOne','cTwo','cThree'][beats-1]:{boat:'cBoat',kite:'pFoundKite',bell:'cBell'}[object];
    assert.deepEqual(s.inspected,[false,false]);
    assert.equal(echoLines(s,a)[0],who?'cCount':'cFor');
    assert.equal(echoLines(s,b)[0],who?'cMark':'cCarrying');
    for(const seat of [a,b]){
        const earlier=echoLines(s,seat);
        const first=act(s,seat,pair[seat]);
        assert.equal(first.inspected[seat],true);
        assert.equal(first.inspected[1-seat],false);
        assert.deepEqual(echoLines(first,1-seat),echoLines(s,1-seat));
        const reply=echoLines(first,seat)[1];
        assert.notEqual(reply,earlier[1]);
        assert.equal(reply,seat===a?replyA:replyB);
        assert.ok(echoPhrase(reply)?.en);
        blocked(s,seat,'say:'+reply);
        blocked(first,1-seat,'say:'+reply);
        assert.deepEqual(act(first,seat,'say:'+reply),{...first,speaker:seat,sent:reply});
        blocked(first,seat,pair[seat]);
        blocked(s,seat,pair[1-seat]);
        for(const id of ['unveil','skipWho','skipWhy','checkWho','checkWhy','predict-'+s.secret.key,'purpose-'+purposeId(s.puzzle)])blocked(first,seat,id);
        assert.deepEqual(act(first,1-seat,pair[1-seat]).inspected,[true,true]);
    }
    for(const deny of [{dual:true},{near:false},{ready:false}])assert.equal(stepEchoTouches(s,pair,{...opts,...deny}),s);
    assert.equal(stepEchoTouches(s,[...pair].reverse(),opts),s);
    const board=stepEchoTouches(s,pair,opts);
    assert.deepEqual(board.inspected,[true,true]);
    assert.equal(stepEchoTouches(board,pair,opts),board);
    return board;
}

function agree(board,who){
    const voter=who?1-board.finder:board.finder,checker=1-voter;
    const check=who?'checkWho':'checkWhy',prefix=who?'predict-':'purpose-';
    const p=board.puzzle,choices=echoActions(board,voter).filter(id=>id.startsWith(prefix));
    assert.equal(choices.length,4);
    blocked(board,checker,check);
    blocked(board,voter,prefix+'constructor');
    const rows=who?p.suspects:p.reasons;
    const action=r=>prefix+(who?r.key:purposeId(r));
    assert.deepEqual(choices,rows.map(action));
    const correct=prefix+(who?board.secret.key:purposeId(p));
    const wrongFields=new Set();
    for(const r of rows.filter(r=>action(r)!==correct)){
        blocked(board,checker,action(r));
        const picked=act(board,voter,action(r));
        blocked(picked,voter,check);
        assert.equal(stepEchoTouches(board,voter?[check,action(r)]:[action(r),check],opts),board);
        const miss=act(picked,checker,check);
        const field=(who?['mark','beats']:['tool','object']).find(k=>r[k]!==p[k]);
        assert.equal(miss.mismatch,field);
        wrongFields.add(field);
        assert.equal(miss.phase,board.phase);
        assert.deepEqual(miss.puzzle,p);
        assert.deepEqual(miss.inspected,[true,true]);
        blocked(miss,board.finder,'unveil');
        for(const seat of [0,1])assert.ok(echoLines(miss,seat).includes('cAgain'));
        board=miss;
    }
    assert.equal(wrongFields.size,2);
    const repaired=act(board,voter,correct);
    assert.ok(!repaired.mismatch);
    return act(repaired,checker,check);
}

function decideTogether(found,paper){
    const a=found.finder,b=1-a;
    const build=act(found,b,'welcome',{...opts,paper});
    assert.equal(echoBeat(build),'answerBuild');
    noComparison(build);
    const chosen=act(act(build,a,'lend-glow'),b,'tend-egg');
    const order=act(chosen,a,'discussWish');
    const agreed=act(act(order,a,'prefer-1'),b,'prefer-1');
    const first=act(agreed,b,'commitHelp');
    noComparison(first);
    const helped=act(first,a,'commitHelp');
    return {helped,paper:readPaper(afterAnswer(paper,first,helped))};
}

test('one player proposes a visitor, the other proposes a purpose, and each partner checks before the reveal',()=>{
    for(const finder of [0,1]){
        const {who,options}=enterCase(finder);
        const why=agree(inspect(who,true),true);
        assert.equal(why.prediction,who.secret.key);
        const solved=agree(inspect(why,false),false);
        assert.equal(solved.purpose,purposeId(solved.puzzle));
        blocked(solved,1-finder,'unveil');
        blocked(solved,finder,'unveil',{...opts,near:false});
        const found=act(solved,finder,'unveil');
        assert.equal(echoBeat(found),'answerFind');
        assert.ok(echoLines(found,finder).includes(purposeLine(found.puzzle)));
        const saved=readPaper(afterAnswer(options.paper,solved,found));
        assert.equal(saved.clueBook[0].key,found.secret.key);
        assert.deepEqual(saved.answers,options.paper.answers);
        assert.deepEqual(saved.endings,options.paper.endings);
        blocked(found,finder,'welcome');
        const {helped,paper}=decideTogether(found,saved);
        assert.equal(echoBeat(helped),'answerHelped');
        assert.equal(echoTarget(helped),found.secret.place);
        assert.ok(echoLines(helped,finder).includes('hSee'));
        assert.deepEqual(paper.clueBook,saved.clueBook);
        assert.equal(paper.projects[0].key,found.secret.key);
        assert.equal(purposeId(paper.projects[0]),solved.purpose);
        blocked(helped,1-finder,'welcome');
        const repeat=act(helped,finder,'lookAgain');
        assert.deepEqual(repeat.puzzle,found.puzzle);
        assert.deepEqual(afterAnswer(paper,helped,repeat),paper);
        assert.deepEqual(act(helped,1-finder,'plan').kept,sign);
        const next=act(helped,1-finder,'tracks',{...opts,paper});
        assert.equal(next.finder,1-finder);
        assert.notEqual(next.secret.key,found.secret.key);
    }
});

test('partners can stop, resume the same mystery or skip guessing without speaking or swapping the phone',()=>{
    for(const finder of [0,1]){
        const {who,options}=enterCase(finder,finder);
        const before=JSON.stringify(options.paper);
        const marks=act(act(who,finder,'seeMark'),1-finder,'countRipples');
        blocked(marks,1-finder,'skipWho');
        const why=act(marks,finder,'skipWho');
        assert.equal(why.prediction,null);
        const clues=act(act(why,1-finder,'lookObject'),finder,'lookTool');
        blocked(clues,finder,'skipWhy');
        const solved=act(clues,1-finder,'skipWhy');
        assert.equal(solved.purpose,null);
        for(const seat of [0,1])assert.ok(!echoLines(solved,seat).includes('cMatch'));
        for(const s of [who,marks,why,clues,solved]){
            assert.equal(s.hand,false);
            assert.equal(s.sent,null);
            const seat=echoActions(s,0).includes('backEnding')?0:1;
            const back=act(s,seat,'backEnding',options);
            const start=act(back,back.reader,'tracks',{...options,seed:1099});
            assert.deepEqual(start.puzzle,who.puzzle);
            assert.equal(start.finder,finder);
            assert.ok(!start.inspected&&!start.solved&&!start.prediction&&!start.purpose);
        }
        const found=act(solved,finder,'unveil');
        assert.equal(found.phase,'answerFind');
        assert.equal(JSON.stringify(options.paper),before);
    }
});

function noComparison(scene){
    for(const seat of [0,1]){
        assert.ok(!echoLines(scene,seat).includes('cLast'));
        assert.ok(!echoActions(scene,seat).includes('compareVisit'));
        blocked(scene,seat,'say:cLast');
        blocked(scene,seat,'compareVisit');
    }
}
function helpVisitor(who,options){
    const a=who.finder,b=1-a;
    const marks=act(act(who,a,'seeMark'),b,'countRipples');
    const why=act(marks,a,'skipWho');
    const items=act(act(why,a,'lookTool'),b,'lookObject');
    const solved=act(items,b,'skipWhy');
    const found=act(solved,a,'unveil');
    for(const state of [who,marks,why,items,solved,found])noComparison(state);
    const paper=readPaper(afterAnswer(options.paper,solved,found));
    return decideTogether(found,paper);
}

test('a first recorded visit cannot borrow another visitor’s memory or cite its own first reveal',()=>{
    for(const finder of [0,1]){
        const {who,options}=enterCase(finder);
        assert.notEqual(who.secret.key,options.paper.clueBook[0].key);
        assert.equal(who.lastVisit,undefined);
        const {helped,paper}=helpVisitor(who,options);
        assert.equal(paper.clueBook[0].key,who.secret.key);
        assert.equal(helped.lastVisit,undefined);
        noComparison(helped);
        const again=act(helped,finder,'lookAgain',{...options,paper});
        noComparison(again);
        assert.equal(again.phase,'answerHelped');
        assert.deepEqual(again.project,helped.project);
        blocked(again,1-finder,'welcome',{...options,paper});
        assert.deepEqual(afterAnswer(paper,helped,again),paper);
    }
});

test('asking or comparing recalls this visitor’s prior object even after the new visit replaced it in storage',()=>{
    const replies={boat:'cBoat',kite:'pFoundKite',bell:'cBell'};
    assert.equal(echoPhrase('cLast').en,'What did they bring last time?');
    for(const finder of [0,1])for(const [object,reply] of Object.entries(replies)){
        const helper=1-finder;
        let distinct=false;
        for(let seed=1;seed<=24;seed++){
            const {key}=nextSecret(ending,animals,seed);
            const prior={...old,key,object,tool:'ribbon',finder};
            const {who,options}=enterCase(finder,helper,[prior],seed);
            if(who.puzzle.object===object)continue;
            distinct=true;
            assert.deepEqual(who.lastVisit,prior);
            const back=act(who,finder,'backEnding',options);
            assert.deepEqual(act(back,back.reader,'tracks',{...options,seed:1099}).lastVisit,prior);
            const {helped,paper}=helpVisitor(who,options);
            assert.deepEqual(helped.lastVisit,prior);
            assert.equal(paper.clueBook[0].object,who.puzzle.object);
            assert.equal(paper.clueBook.filter(row=>row.key===key).length,1);
            blocked(helped,helper,'say:cLast');
            blocked(helped,finder,'compareVisit');
            blocked(helped,helper,'say:'+reply);
            assert.ok(echoLines(helped,finder).includes('cLast'));
            const asked=act(helped,finder,'say:cLast');
            const compared=act(helped,helper,'compareVisit');
            assert.equal(asked.remembering,false);
            assert.equal(compared.remembering,true);
            for(const scene of [asked,compared]){
                assert.equal(echoLines(scene,helper)[0],reply);
                assert.equal(act(scene,helper,'say:'+reply).sent,reply);
                blocked(scene,finder,'say:'+reply);
                assert.deepEqual(scene.puzzle,who.puzzle);
            }
            const returned=act(compared,helper,'compareVisit');
            assert.equal(returned.remembering,false);
            assert.deepEqual(echoLines(returned,helper),echoLines(helped,helper));
            blocked(returned,helper,'say:'+reply);
            break;
        }
        assert.ok(distinct,'exercise a different old and new object for '+object);
    }
});
