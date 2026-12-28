import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho,echoActions,echoLines,stepEcho,stepEchoTouches,echoTarget} from '../js/echo_spring_core.js';
import {afterAnswer,answerMail} from '../js/echo_answer_core.js';
import {readPaper} from '../js/echo_pocket_core.js';
import {animals} from '../js/echo_clue_core.js';
import {readJournal,keepProject,keepsakeOf,pagesFor,earlierStory} from '../js/echo_keepsake_core.js';
import {detailStory,detailButton,detailStatus} from '../js/views/adventure/echo_detail_view.js';

const today='2026-12-24';
const base={key:'moth',place:'spring',power:'glow',target:'egg',tool:'ribbon',object:'kite',leader:1};
const tales={fog:['path','kitten'],rain:['bunny','boat'],heat:['plant','bird']};
const options={today,near:true,seed:83};
const pair=(lead,a,b)=>lead?[b,a]:[a,b];
const reload=p=>readPaper(JSON.parse(JSON.stringify(p)));
const enter=paper=>({...beginEcho(81),...answerMail(paper,today)});
const cap=x=>x[0].toUpperCase()+x.slice(1);
function act(s,seat,id,paper){
    const next=stepEcho(s,seat,id,{...options,paper});
    assert.notEqual(s,next,s.phase+' '+seat+' '+id);
    return next;
}
function both(s,a,b=a){
    const next=stepEchoTouches(s,[a,b],options);
    assert.notEqual(s,next,[s.phase,a,b].join(' '));
    return next;
}
function call(paper){
    const home=act(enter(paper),0,'answers',paper);
    return act(home,1,'visitChild',paper);
}
function advance(s,first,paper){
    const picked=both(s,...pair(s.finder,'lend-wind','tend-bud'));
    const vote=act(picked,s.finder,'discussWish');
    const agreed=both(vote,'prefer-'+first);
    const single=act(agreed,1,'commitHelp');
    assert.deepEqual(afterAnswer(paper,agreed,single),paper);
    assert.equal(stepEcho(single,1,'commitHelp',options),single);
    const done=act(single,0,'commitHelp');
    const update=reload(afterAnswer(paper,single,done));
    assert.deepEqual(afterAnswer(update,single,done),update);
    return {done,update,vote};
}
test('any original promise opens an optional sequel with two fresh contributions, two orders and a remembered return',()=>{
    for(const [scene,roots] of Object.entries(tales))for(const [first,echo] of roots.entries())for(const leader of [0,1]){
        const old={...base,leader,scene,first},paper=reload({bag:['kite'],projects:[old]});
        const together=call(paper);
        assert.equal(stepEcho(together,leader,'resumeStory',options),together);
        const thanks=both(together,'callChild');
        const s=act(thanks,1-leader,'resumeStory');
        assert.equal(s.finder,1-leader);
        assert.equal(s.weather,scene);
        assert.equal(s.echo,echo);
        assert.equal(s.from,old.key);
        assert.equal(s.previous.key,old.key);
        assert.deepEqual(s.readyPair,[false,false]);
        assert.equal(echoTarget(s),old.place);
        assert.ok(!detailStatus(s,leader));
        assert.ok(!detailStatus(s,1-leader));
        assert.equal(stepEcho(s,leader,'lookBack',options),s);
        assert.equal(stepEcho(s,1-leader,'lookAhead',options),s);
        assert.equal(stepEchoTouches(s,pair(leader,'lookAhead','lookBack'),{near:false}),s);
        const one=act(s,leader,'lookAhead');
        assert.equal(one.seenThen,undefined);
        assert.ok(!detailStatus(one,1-leader));
        const cancel=act(one,1-leader,'cancelHelp');
        assert.equal(cancel.phase,'answerThanks');
        assert.deepEqual(afterAnswer(paper,one,cancel),paper);
        const checked=both(s,...pair(s.finder,'lookBack','lookAhead'));
        assert.ok(checked.seenThen&&checked.seenNow);
        assert.equal(detailStatus(checked,s.finder),detailButton({weather:scene},'prefer-'+first));
        assert.ok(!echoActions(checked,leader).includes('commitHelp'));
        const k='k'+cap(echo);
        let heard=checked;
        for(const [seat,line] of [[leader,k+'Ask'],[1-leader,k+'Then'],[leader,'kWhy'],[1-leader,k+'B'],[leader,k+'Now']]){
            heard=act(heard,seat,'say:'+line);
            assert.equal(heard.sent,line);
            assert.equal(heard.project.target,null);
            assert.equal(heard.project.power,null);
            assert.deepEqual(afterAnswer(paper,checked,heard),paper);
        }
        for(const choice of [0,1]){
            const {update,done,vote}=advance(heard,choice,paper);
            const {update:silent}=advance(s,choice,paper);
            assert.deepEqual(silent,update);
            assert.deepEqual(update.earlier,[old]);
            const p=update.projects[0];
            assert.deepEqual([p.key,p.scene,p.echo,p.first,p.from],[old.key,scene,echo,choice,old.key]);
            assert.ok(!keepsakeOf(p));
            assert.deepEqual(update.bag,['kite']);
            const later=detailButton(vote,'prefer-'+(1-choice));
            assert.match(detailStory(done,true)[1],new RegExp(later));
            const current=call(update);
            assert.deepEqual(current.previous,p);
            const once=act(current,0,'callChild');
            assert.ok(echoLines(once,1).includes('w'+cap(echo)+(1-choice)+'Pick'));
            assert.ok(detailStory(once,true)[1].includes(later));
            const returned=act(once,1,'callChild');
            assert.ok(!echoActions(returned,1-p.leader).includes('resumeStory'));
            assert.ok(echoLines(act(returned,0,'say:kNext'),1).includes('kMeet'));
            const restored=act(once,1-current.finder,'earlierPlan');
            assert.deepEqual(restored.calls,[false,false]);
            assert.deepEqual(restored.previous,old);
            assert.equal(restored.finder,leader);
            const asked=act(restored,leader,'say:'+k+'Ask');
            const replied=act(asked,1-leader,'say:'+k+'Then');
            const why=act(replied,leader,'say:kWhy');
            const reason=act(why,1-leader,'say:'+k+'A');
            assert.deepEqual(reason.calls,[false,false]);
            assert.ok(!echoLines(reason,leader).includes(k+'Now'));
            const fresh=act(restored,1-leader,'earlierPlan');
            assert.deepEqual(fresh.previous,p);
            assert.deepEqual(fresh.calls,[false,false]);
            assert.doesNotMatch(JSON.stringify(update),/sent|speaker|seenThen|seenNow|votes|home|returnTo|kWhy|readyPair/);
        }
    }
});
test('earlier memories survive multiple rounds, an exact repeat and an intervening plan at a different landmark',()=>{
    let paper=readPaper();
    const pinned={};
    for(let i=0;i<20;i++)for(const key of animals){
        const p={...base,key,place:['spring','fireflies','bells'][i%3],leader:i%2,
            power:i%4<2?'wind':'glow',target:i%7<3?'egg':'bud',scene:Object.keys(tales)[i%3],first:i%2};
        pinned[key]??=p;
        const state={secret:p,puzzle:p,finder:p.leader,project:p};
        paper=reload(keepProject(paper,state));
        assert.deepEqual(keepProject(paper,state),paper);
        assert.deepEqual(paper.projects[0],p);
        assert.ok((paper.earlier?.length||0)<=18);
        const reunion=call(paper);
        const pages=pagesFor(reunion.home,key);
        assert.equal(pages.length,Math.min(4,i+1));
        assert.deepEqual(pages.at(-1),pinned[key]);
        let visit=reunion;
        for(const earlier of pages.slice(1)){
            visit=act(visit,1-visit.finder,'earlierPlan');
            assert.deepEqual(visit.previous,earlier);
            assert.equal(echoTarget(visit),earlier.place);
        }
    }
    assert.equal(paper.earlier.length,18);
    assert.deepEqual(paper,reload(paper));
});
test('a memory needs a real matching first deed, including a page older than the visitor’s last visit',()=>{
    for(const [weather,roots] of Object.entries(tales))for(const [first,echo] of roots.entries()){
        const p={...base,scene:weather,first};
        const other={...base,scene:weather==='rain'?'fog':'rain',first:1-first};
        assert.deepEqual(earlierStory([other],[p],weather,p.key),{echo,from:p.key});
        assert.deepEqual(earlierStory([other],[],weather,p.key),{});
        const follow={...p,key:'seal',echo,from:p.key,first:1-first};
        assert.deepEqual(earlierStory([follow,p],[],weather,p.key),{});
        const newFirst={...p,first:1-first};
        assert.deepEqual(earlierStory([follow,p],[newFirst],weather,p.key),{echo:roots[1-first],from:p.key});
    }
});
test('returning to the middle page does not evict another adventure or move the first page',()=>{
    const original={...base,scene:'rain',first:1};
    let paper=reload({projects:[original]});
    for(const [power,target] of [['glow','egg'],['wind','egg'],['wind','bud'],['wind','egg']]){
        let reunion=call(paper);
        while(reunion.page+1<reunion.total)reunion=act(reunion,1-reunion.finder,'earlierPlan');
        assert.deepEqual(reunion.previous,original);
        const s=act(both(reunion,'callChild'),0,'resumeStory');
        const picked=both(s,...pair(s.finder,'lend-'+power,'tend-'+target));
        const agreed=both(act(picked,0,'discussWish'),'prefer-0');
        paper=reload(afterAnswer(paper,agreed,both(agreed,'commitHelp')));
    }
    const pages=pagesFor(call(paper).home,original.key);
    assert.deepEqual(pages.map(p=>[p.power,p.target,p.echo]),[
        ['wind','egg','boat'],['wind','bud','boat'],['glow','egg','boat'],['glow','egg',undefined]
    ]);
    const again=keepProject(paper,{project:original,puzzle:original,secret:original,finder:original.leader});
    const all=pagesFor(call(again).home,original.key);
    assert.deepEqual(all[0],original);
    assert.deepEqual(all.at(-1),original);
});
test('asking to see something does not turn over both clues or reveal a hidden page',()=>{
    const p={...base,scene:'rain',first:1};
    const s=act(both(call(reload({projects:[p]})),'callChild'),0,'resumeStory');
    for(const i of [0,1])for(const id of ['kWhat','kShow']){
        const asked=act(s,i,'say:'+id);
        assert.doesNotMatch(echoLines(asked,1-i).join(' '),/Boat/);
    }
    const then=act(s,s.finder,'lookBack');
    const visible=act(then,s.finder,'say:kBoatAsk');
    const peek=act(visible,1-s.finder,'lookAhead');
    assert.equal(peek.sent,'kBoatAsk');
    assert.equal(peek.speaker,s.finder);
    assert.ok(echoLines(peek,1-s.finder).includes('kBoatThen'));
    const said=act(visible,1-s.finder,'say:kBoatThen');
    assert.ok(!echoLines(said,s.finder).includes('kBoatNow'));
});
test('legacy or malformed records cannot create a fictitious sequel, store a reason or expose another guest’s pages',()=>{
    assert.deepEqual(readJournal({earlier:[base]}),{});
    const plan={...base,scene:'rain',first:1};
    for(const junk of [{echo:'boat'},{echo:'plant',from:'seal'},{echo:'boat',from:'cat'},{echo:'constructor',from:'seal'}]){
        const saved=readJournal({projects:[{...plan,...junk}],earlier:[{...base,key:'frog'}]});
        assert.deepEqual(saved,{projects:[base]});
        assert.ok(!echoActions(both(call(reload(saved)),'callChild'),0).includes('resumeStory'));
    }
    assert.deepEqual(readJournal({projects:[plan],earlier:[null,{},false,{...base,sent:'secret',message:'secret',address:'private'},base]}),
        {projects:[plan],earlier:[base]});
});
