import test from 'node:test';
import assert from 'node:assert/strict';
import {newTide,stepTide,tideView,tideLines} from '../js/tide_core.js';
import {islands} from '../js/tide_tales_core.js';
import {moments} from '../js/tide_moment_tales_core.js';

const seats=[0,1],places=[0,1,2];
const intent=(s,type,v)=>({stage:s.stage,round:s.round,type,v});
function play(s,i,type,v){
    const p=stepTide(s,i,intent(s,type,v));
    assert.ok(p,[s.round,s.stage,i,type,v].join(' / '));
    return p;
}
function explore(s,share=true){
    for(const i of seats)for(const loc of places){
        s=play(s,i,'visit',loc);
        if(share)s=play(s,i,'say','reason');
    }
    return s;
}
// Solve only from the shared rows visible on one phone. Both shores
// independently identify the same pair in opposite orders.
function pair(g){
    const hits=[];
    for(const a of g.me.found)for(const b of g.peer.shared){
        if(a.sound===b.sound&&a.sign===b.sign)hits.push([a.place,b.place]);
    }
    assert.equal(hits.length,1);
    assert.notEqual(...hits[0]);
    return hits[0];
}
function pick(s,i,[mine,theirs]){
    if(mine!==tideView(s,i).me.mine)s=play(s,i,'mine',mine);
    if(theirs!==tideView(s,i).me.theirs)s=play(s,i,'theirs',theirs);
    return s;
}
const code=([mine,theirs])=>mine*3+theirs;
function help(s){
    for(const i of seats){
        const result=pair(tideView(s,i));
        s=play(pick(s,i,result),i,'lock',code(result));
    }
    assert.equal(s.stage,'plan');
    return s;
}
function agree(s,v){
    for(const i of seats)s=play(s,i,'choose',v);
    for(const i of seats)s=play(s,i,'work',v);
    return s;
}
function write(s,i,place,note){
    return play(play(s,i,'favorite',place),i,'note',note);
}

test('answering an island invitation follows only the active invitation, even across a delayed tap',()=>{
    let s=agree(help(explore(newTide(504))),1);
    for(const i of seats)s=play(write(s,i,i,i),i,'seal');
    for(const i of seats)s=play(s,i,'open',-1);
    const accept=intent(s,'go',5);
    assert.equal(stepTide(s,1,accept),null);
    s=play(s,0,'invite',5);
    s=play(s,1,'say','yes');
    assert.equal(s.stage,'book');
    assert.equal(tideView(s,0).peer.next,null);
    s=play(s,1,'invite',3);
    s=play(s,0,'cancel');
    assert.equal(stepTide(s,1,accept),null);
    assert.equal(tideView(s,1).me.next,3);
    s=play(s,0,'invite',2);
    assert.equal(stepTide(s,1,accept),null);
    assert.equal(stepTide(s,1,intent(s,'go',null)),null);
    s=play(s,1,'go',2);
    assert.equal(s.stage,'hunt');
    assert.deepEqual([s.round,s.island,s.book.length],[2,2,1]);
    assert.equal(stepTide(s,1,intent(s,'go',2)),null);
});
test('the same private finds and phrases allow different answers until the partner shares discoveries',()=>{
    const groups=new Map();
    for(let seed=1;seed<=2048;seed++){
        const s=explore(newTide(seed),false);
        const shared=explore(s);
        for(const i of seats){
            const g=tideView(s,i);
            assert.ok(!Object.hasOwn(g,'goal'));
            for(const key of ['request','out','sent','mine','theirs','found','reported'])assert.ok(!Object.hasOwn(g.peer,key));
            assert.deepEqual(g.peer.shared,[]);
            for(const k of ['sound','sign','clue'])assert.equal(new Set(g.me.found.map(f=>f[k])).size,3);
            const key=JSON.stringify([i,g.me.found]);
            const visible=JSON.stringify([g,tideLines(g)]);
            if(!groups.has(key))groups.set(key,{seat:i,visible,answers:new Set()});
            const group=groups.get(key);
            assert.equal(visible,group.visible);
            const after=tideView(shared,i);
            assert.deepEqual(after.peer.shared,tideView(s,1-i).me.found);
            const [mine,theirs]=pair(after);
            group.answers.add(mine);
            assert.deepEqual(pair(tideView(shared,1-i)),[theirs,mine]);
        }
    }
    for(const i of seats){
        const own=[...groups.values()].filter(group=>group.seat===i);
        assert.ok(own.some(group=>group.answers.size===3));
    }
});

test('matching the same stop three times cannot clear the hunt; both notebooks stay usable',()=>{
    for(let seed=1;seed<=128;seed++){
        let s=explore(newTide(seed),false);
        for(const i of seats)for(const p of places){
            s=play(s,i,'visit',p);
            s=play(s,i,'say','found');
        }
        for(const i of seats){
            const {me,peer}=tideView(s,i);
            const viable=me.found.flatMap(a=>peer.shared.filter(b=>a.place!==b.place&&
                (b.sound===null||b.sound===a.sound)&&(b.sign===null||b.sign===a.sign)));
            assert.ok(viable.length>=2);
        }
        for(const p of places){
            const same=[p,p];
            for(const i of seats)s=play(pick(s,i,same),i,'lock',code(same));
            assert.equal(s.stage,'hunt');
            for(const i of seats){
                const {me,peer}=tideView(s,i);
                assert.equal(me.locked,false);
                assert.equal(me.mine,null);
                assert.equal(peer.shared.length,3);
            }
        }
        for(const i of seats)for(const p of places)s=play(s,i,'say','tellAt'+p);
        assert.equal(help(s).stage,'plan');
    }
});

test('the public suggestion is a snapshot seen from the opposite notebook, never a live selection',()=>{
    for(const sender of seats){
        const receiver=1-sender;
        let s=explore(newTide(598+sender));
        const proposal=()=>tideView(s,receiver).peer.proposal;
        s=pick(s,sender,[0,2]);
        s=pick(s,receiver,[1,1]);
        const words=tideLines(tideView(s,sender)).suggest;
        s=play(s,sender,'text',words.en);
        s=play(s,sender,'say','argue');
        assert.equal(proposal(),null);
        s=play(s,sender,'say','suggest');
        const sent=s;
        assert.deepEqual(proposal(),{mine:2,theirs:0});
        assert.equal(tideView(s,sender).peer.proposal,null);
        s=pick(s,sender,[1,0]);
        // Changing my mind, moving or sending more chat must not expose
        // unspoken changes, even after the chat history evicts the line.
        s=play(s,sender,'visit',2);
        for(let n=0;n<25;n++)s=play(s,sender,'say','wait');
        assert.deepEqual(proposal(),{mine:2,theirs:0});
        assert.deepEqual([s.players[receiver].mine,s.players[receiver].theirs],[1,1]);
        s=play(s,receiver,'say','suggest');
        assert.deepEqual(tideView(s,sender).peer.proposal,{mine:1,theirs:1});
        s=play(s,sender,'say','suggest');
        assert.deepEqual(proposal(),{mine:0,theirs:1});
        assert.deepEqual(tideView(sent,receiver).peer.proposal,{mine:2,theirs:0});
        s=play(s,receiver,'lock',4);
        s=play(s,sender,'lock',3);
        assert.equal(s.miss,'cross');
        for(const i of seats)assert.equal(tideView(s,i).peer.proposal,null);
        s=play(pick(s,sender,[1,1]),sender,'say','suggest');
        s=help(s);
        for(const i of seats)assert.equal(tideView(s,i).peer.proposal,null);
    }
});

test('suggesting a pair or giving a reason follows my selection even if I walked on',()=>{
    for(const i of seats){
        let s=explore(newTide(50));
        const lines=()=>tideLines(tideView(s,i));
        assert.equal(lines().suggest,undefined);
        assert.equal(lines().argue,undefined);
        s=pick(s,i,[0,1]);
        const {island,side,me}=tideView(s,i);
        const [here,other]=islands[island].places;
        assert.equal(me.pos,2);
        assert.equal(lines().suggest.en,'How about '+here.en+' and '+other.en+'?');
        const row=me.found.find(f=>f.place===0),tale=moments[island];
        const fact=side?tale.signs[row.sign]:tale.sounds[row.sound];
        assert.ok(lines().argue.en.includes(fact.en));
        const phrase=lines().argue;
        s=play(s,i,'say','argue');
        assert.equal(tideView(s,1-i).chat.at(-1).en,phrase.en);
        s=play(s,i,'theirs',0);
        assert.equal(lines().suggest.en,'What if we both pick '+here.en+'?');
        assert.equal(tideView(s,1-i).peer.mine,undefined);
    }
});

test('a first report shares just the shore’s own feature; explaining adds the other without duplicate rows',()=>{
    for(const i of seats){
        const hidden=i===0?'sign':'sound',visible=i===0?'sound':'sign';
        const byReport=new Map();
        for(let seed=1;seed<=128;seed++){
            let s=play(newTide(seed),i,'visit',1);
            const row=tideView(s,i).me.found[0];
            s=play(s,i,'say','found');
            const masked={...row,[hidden]:null},remote=tideView(s,1-i);
            assert.deepEqual(remote.peer.shared,[masked]);
            const key=[row.clue,row[visible]].join('-');
            if(!byReport.has(key))byReport.set(key,{remote,alternatives:new Set()});
            const sample=byReport.get(key);
            assert.deepEqual(remote,sample.remote);
            sample.alternatives.add(row[hidden]);
            s=play(s,i,'say','reason');
            assert.deepEqual(tideView(s,1-i).peer.shared,[row]);
            s=play(s,i,'say','found');
            assert.deepEqual(tideView(s,1-i).peer.shared,[row]);
        }
        assert.ok([...byReport.values()].some(v=>v.alternatives.size===3));
    }
});

test('follow-ups stay with the requested landmarks until each one has been explained, on either shore',()=>{
    for(const i of seats){
        const other=1-i;
        let s=newTide(91);
        const mine=()=>tideView(s,i),theirs=()=>tideView(s,other);
        for(const k of [1,0,2]){
            assert.equal(stepTide(s,other,intent(s,'say','askAt'+k)),null);
            s=play(play(s,i,'visit',k),i,'say','found');
            s=play(s,other,'say','askAt'+k);
            assert.equal(stepTide(s,other,intent(s,'say','askAt'+k)),null);
        }
        assert.deepEqual(mine().peer.questions,[1,0,2]);
        assert.deepEqual(theirs().me.questions,[1,0,2]);
        assert.equal(mine().peer.question,2);
        assert.equal(theirs().me.theirs,null,'asking does not circle a card');
        // Polling, moving, a typed answer and eviction from the transient chat
        // history cannot acknowledge a structured follow-up on someone's behalf.
        s=play(s,i,'visit',0);
        const answer=tideLines(mine()).tellAt1;
        s=play(s,i,'text',answer.en);
        for(let n=0;n<25;n++)s=play(s,n%2,'say','thanks');
        assert.equal(s.chat.length,24);
        assert.deepEqual(mine().peer.questions,[1,0,2]);
        for(const item of theirs().peer.shared)assert.equal(i?item.sound:item.sign,null);
        const earlier=s;
        s=play(s,i,'say','tellAt2');
        assert.deepEqual(tideView(earlier,i).peer.questions,[1,0,2]);
        assert.deepEqual(mine().peer.questions,[1,0]);
        assert.equal(mine().peer.question,0);
        assert.equal(mine().me.pos,0);
        assert.deepEqual(theirs().me.questions,[1,0]);
        s=play(s,i,'say','reason');
        assert.deepEqual(mine().peer.questions,[1]);
        s=play(s,i,'say','tellAt1');
        assert.equal(s.chat.at(-1).en,answer.en);
        assert.equal(mine().me.reported,1);
        assert.deepEqual(mine().peer.questions,[]);
        assert.equal(mine().peer.question,null);
        assert.deepEqual(theirs().me.questions,[]);
        assert.equal(tideLines(theirs()).askAt1,undefined);
    }
});

test('simultaneous requests for the same place remain independent and do not follow a pair into the next task',()=>{
    let s=newTide(3);
    for(const i of seats)for(const k of places)s=play(play(s,i,'visit',k),i,'say','found');
    for(const i of seats)s=play(s,i,'say','askAt2');
    s=play(s,0,'say','tellAt2');
    assert.deepEqual(tideView(s,0).peer.questions,[]);
    assert.deepEqual(tideView(s,1).peer.questions,[2]);
    const [x,y]=pair({...tideView(s,0),peer:{shared:tideView(s,1).me.found}});
    s=play(pick(s,0,[x,y]),0,'lock',code([x,y]));
    s=play(pick(s,1,[y,x]),1,'lock',code([y,x]));
    assert.equal(s.stage,'plan');
    for(const i of seats){
        const g=tideView(s,i);
        assert.deepEqual(g.me.questions,[]);
        assert.deepEqual(g.peer.questions,[]);
        assert.equal(g.peer.question,null);
        assert.equal(tideLines(g).tellAt2,undefined);
    }
});

test('where follows the reported find across moves and updates after another send on either shore',()=>{
    for(const i of seats){
        let s=play(newTide(312),i,'visit',2);
        s=play(s,i,'say','reason');
        s=play(s,i,'visit',1);
        s=play(s,1-i,'say','where');
        const loc=islands[0].places;
        assert.equal(tideLines(tideView(s,i)).here.en,'By the wooden pier!');
        s=play(s,i,'say','here');
        assert.ok(tideView(s,1-i).chat.at(-1).zh.includes(loc[2].zh));
        s=play(s,i,'say','found');
        s=play(s,i,'visit',0);
        assert.equal(tideLines(tideView(s,i)).here.en,'By the red sailboat!');
        s=play(s,i,'say','found');
        assert.equal(tideLines(tideView(s,i)).here.en,'At Shell Beach!');
        assert.equal(tideView(s,1-i).peer.reported,undefined);
    }
});

test('parcel probes are gone and each half of a guess requires an actual report from its own shore',()=>{
    for(const i of seats){
        const j=1-i;
        let s=explore(newTide(311),false);
        for(const type of ['offer','recall','receive','mine','theirs','lock']){
            for(const v of places)assert.equal(stepTide(s,i,intent(s,type,v)),null);
        }
        s=play(s,i,'say','found');
        assert.deepEqual(tideView(s,j).peer.shared.map(f=>f.place),[2]);
        assert.equal(stepTide(s,i,intent(s,'mine',1)),null);
        assert.equal(stepTide(s,i,intent(s,'theirs',2)),null);
        s=play(s,i,'mine',2);
        assert.equal(stepTide(s,i,intent(s,'lock',6)),null);
        s=play(play(s,j,'visit',0),j,'say','found');
        assert.equal(stepTide(s,i,intent(s,'theirs',1)),null);
        s=play(s,i,'theirs',0);
        for(const type of ['offer','recall','receive'])assert.equal(stepTide(s,i,intent(s,type,2)),null);
        assert.equal(tideView(play(s,i,'lock',6),j).peer.locked,true);
    }
});

test('partners can finish by typing the missing details without disclosing the rest of either notebook',()=>{
    let s=newTide(874);
    for(const i of seats)for(const place of places){
        s=play(play(s,i,'visit',place),i,'say','found');
        const detail=tideLines(tideView(s,i)).reason.en;
        s=play(s,i,'text',detail);
    }
    for(const i of seats){
        const g=tideView(s,i);
        const words=g.chat.filter(m=>m.from!==i&&m.kind==='text').map(m=>m.en);
        const candidates=[];
        for(const mine of places){
            s=play(s,i,'visit',mine);
            const theirs=words.indexOf(tideLines(tideView(s,i)).reason.en);
            if(theirs!==-1)candidates.push([mine,theirs]);
        }
        assert.equal(candidates.length,1);
        assert.ok(g.peer.shared.every(r=>r.sign===null||r.sound===null));
        const [choice]=candidates;
        s=play(pick(s,i,choice),i,'lock',code(choice));
    }
    assert.equal(s.stage,'plan');
});

test('the first lock hides both guesses, can only be withdrawn by its owner, and cannot replay after an edit',()=>{
    for(const i of seats){
        const start=explore(newTide(73)),j=1-i;
        const before=tideView(start,j),result=pair(tideView(start,i));
        const lockedViews=new Set();
        for(const mine of places)for(const theirs of places){
            if(mine===theirs)continue;
            const selection=[mine,theirs],chosen=pick(start,i,selection);
            assert.deepEqual(tideView(chosen,j),before);
            const {me}=tideView(chosen,i);
            assert.deepEqual([me.mine,me.theirs],selection);
            const old=intent(chosen,'lock',code(selection)),locked=stepTide(chosen,i,old);
            assert.equal(locked.stage,'hunt');
            assert.equal(tideView(locked,j).peer.locked,true);
            lockedViews.add(JSON.stringify(tideView(locked,j)));
            assert.equal(stepTide(locked,j,intent(locked,'unlock',0)),null);
            assert.equal(stepTide(locked,i,old),null);
            const next=places.find(p=>p!==mine&&p!==theirs);
            assert.equal(stepTide(locked,i,intent(locked,'mine',next)),null);
            const edited=play(play(locked,i,'unlock',0),i,'mine',next);
            assert.equal(tideView(edited,j).peer.locked,false);
            assert.equal(stepTide(edited,i,old),null);
        }
        assert.equal(lockedViews.size,1);
        const first=play(pick(start,i,result),i,'lock',code(result));
        const other=pair(tideView(first,j));
        const done=play(pick(first,j,other),j,'lock',code(other));
        assert.equal(done.stage,'plan');
        assert.equal(stepTide(done,i,intent(first,'unlock',0)),null);
    }
});

test('disagreement, sound alone and sign alone all reopen both guesses, without marking either person right',()=>{
    for(const i of seats){
        const j=1-i,start=explore(newTide(721)),view=tideView(start,i);
        const correct=pair(view),wrong=[];
        for(const x of view.me.found)for(const y of view.peer.shared){
            if(x.sound===y.sound&&x.sign===y.sign)continue;
            const miss=x.sound===y.sound?'sign':x.sign===y.sign?'sound':'both';
            wrong.push({guess:[x.place,y.place],miss});
        }
        assert.deepEqual(new Set(wrong.map(e=>e.miss)),new Set(['sound','sign','both']));
        for(const {guess,miss} of wrong)for(const mode of ['both','first','second']){
            const a=mode==='first'?correct:guess;
            const b=(mode==='second'?correct:guess).slice().reverse();
            const first=play(pick(start,i,a),i,'lock',code(a));
            const retry=play(pick(first,j,b),j,'lock',code(b));
            for(const k of seats){
                const g=tideView(retry,k);
                assert.equal(g.stage,'hunt');
                assert.equal(g.me.locked,false);
                assert.equal(g.peer.locked,false);
                assert.equal(g.me.mine,null);
                assert.equal(g.me.theirs,null);
                assert.equal(g.miss,mode==='both'?miss:'cross');
            }
            assert.equal(tideView(help(retry),i).miss,null);
        }
    }
});

test('when one person changes plans, the other must act again and delayed work cannot confirm the new plan',()=>{
    for(const i of seats){
        const j=1-i;
        let s=help(explore(newTide(19)));
        for(const k of seats)s=play(s,k,'choose',0);
        const old=intent(s,'work',0);
        const one=play(s,i,'work',0);
        s=play(one,j,'choose',1);
        assert.equal(tideView(s,i).me.worked,false);
        assert.equal(tideView(one,i).me.worked,true);
        assert.equal(stepTide(s,j,old),null);
        s=play(s,i,'choose',1);
        assert.equal(stepTide(s,i,old),null);
        s=play(s,j,'work',1);
        assert.equal(s.stage,'plan');
        assert.equal(play(s,i,'work',1).stage,'post');
    }
});

test('an observation is private until sent; only the explanation for the final plan travels with the postcard',()=>{
    for(const i of seats){
        const j=1-i;
        let s=help(explore(newTide(2)));
        const {beat}=tideView(s,i).me;
        assert.ok(places.includes(beat));
        assert.equal(tideView(s,j).peer.beat,null);
        s=play(s,i,'say','noticed');
        assert.equal(tideView(s,j).peer.beat,beat);
        s=play(play(s,i,'choose',0),i,'say','because');
        s=play(s,i,'choose',1);
        s=play(play(s,j,'choose',1),j,'say','because');
        for(const k of seats)s=play(s,k,'work',1);
        for(const k of seats)s=play(write(s,k,0,1),k,'seal');
        for(const k of seats)s=play(s,k,'open',-1);
        const {gifts}=tideView(s,i).card;
        assert.deepEqual([gifts[i].beat,gifts[i].explained],[beat,false]);
        assert.deepEqual([gifts[j].beat,gifts[j].explained],[null,true]);
    }
});

test('all postcard drafts and optional wishes look alike to the partner, even after the writer opens first',()=>{
    const initial=agree(help(explore(newTide(10))),0);
    for(const i of seats){
        const partner=1-i,views=new Set(),outcomes=new Set();
        for(const loc of places)for(const note of seats)for(const wish of [-1,0,1]){
            const draft=play(write(initial,i,loc,note),i,'wish',wish);
            const sent=play(draft,i,'seal');
            const other=write(sent,partner,0,1);
            const recall=intent(other,'unseal');
            const unsealed=stepTide(other,i,recall);
            assert.equal(play(unsealed,partner,'seal').stage,'post');
            const peek=play(other,partner,'seal');
            assert.equal(stepTide(peek,i,recall),null);
            const first=play(peek,i,'open',loc);
            const publicStates=[draft,sent,peek,first].map(s=>tideView(s,partner));
            views.add(JSON.stringify(publicStates));
            assert.ok(publicStates.every(v=>!v.card&&!v.book.length));
            assert.equal(stepTide(first,i,intent(first,'open',-1)),null);
            const done=play(first,partner,'open',-1),card=tideView(done,partner).card;
            assert.deepEqual(tideView(done,i).book,[card]);
            assert.deepEqual(tideView(done,partner).book,[card]);
            assert.deepEqual([card.gifts[i].place,card.gifts[i].note],[loc,note]);
            assert.equal(card.gifts[i].wish,wish===-1?null:wish);
            outcomes.add(JSON.stringify(card));
        }
        assert.equal(views.size,1);
        assert.equal(outcomes.size,18);
    }
});

test('rejoining a previous island after changing shores uses its latest postcard, even after the history rolls over',()=>{
    let s=newTide(1);
    const delayed=intent(s,'visit',0);
    const previous=new Map();
    for(let trip=0;trip<30;trip++){
        const island=s.island;
        const past=previous.get(island);
        for(const seat of seats){
            const g=tideView(s,seat);
            assert.equal(g.side,seat^(trip%2));
            assert.deepEqual(g.past,past??null);
            assert.equal(g.me.found.length,0);
            assert.deepEqual(g.peer.shared,[]);
            assert.equal(g.peer.locked,false);
            if(trip)assert.equal(stepTide(s,seat,delayed),null);
        }
        s=play(s,0,'text','Our little secret');
        s=explore(s);
        const targets=seats.map(i=>{
            const g=tideView(s,i),[place]=pair(g);
            const {clue}=g.me.found.find(f=>f.place===place);
            if(past)assert.notEqual(clue,past.gifts.find(gift=>gift.side===g.side).clue);
            return {side:g.side,where:place,clue};
        });
        s=agree(help(s),Math.floor(trip/islands.length)%2);
        for(const i of seats)s=play(write(s,i,(trip+i)%3,i),i,'seal');
        for(const i of seats)s=play(s,i,'open',-1);
        const {card,book}=tideView(s,0);
        assert.deepEqual(card.gifts.map(({side,where,clue})=>({side,where,clue})),targets);
        assert.equal(book.length,Math.min(24,trip+1));
        assert.ok(!JSON.stringify(book).includes('Our little secret'));
        assert.deepEqual(book,tideView(s,1).book);
        previous.set(island,card);
        // Take each island in turn, then stay for one extra night to swap roles.
        const next=trip%(islands.length+1)===islands.length?island:(island+1)%islands.length;
        s=play(s,0,'invite',next);
        s=play(s,0,'cancel');
        s=play(s,1,'invite',next);
        assert.equal(s.stage,'book');
        s=play(s,0,'invite',next);
        assert.equal(s.stage,'hunt');
        assert.equal(s.round,trip+2);
        assert.equal(s.island,next);
    }
});
