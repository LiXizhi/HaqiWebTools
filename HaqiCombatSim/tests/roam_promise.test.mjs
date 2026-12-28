import test from 'node:test';
import assert from 'node:assert/strict';
import {newRoam,returnRoam,roamView,stepRoam} from '../js/roam_core.js';
import {dayOf,byBook} from '../js/roam_promise_core.js';
import {roamPlaces} from '../js/roam_places_core.js';
import {echoOf} from '../js/roam_echo_core.js';

// A Beijing midnight across a year boundary, regardless of the test machine's timezone.
const midnight=Date.parse('2026-12-31T16:00:00Z');
const pose=(id,point=roamPlaces[id],activity='rest')=>({zone:roamPlaces[id].zone,x:point.x,y:point.y,activity});
const offer=(id,slot,n)=>({type:'offer',id,slot,n});
const seal=(n,id,text)=>({type:'seal',n,id,text});
const decide=(n,yes=true)=>({type:'decide',n,yes});
const suggest=(id,version)=>({type:'suggest',id,version});
const remember=key=>({type:'remember',key});
const reply=text=>({type:'reply',text});
const open={type:'open'};

function walk(game=newRoam(19),now=midnight-60000){
    const poses=game.reunion?[null,null]:[pose(0),pose(1)];
    function act(seat,action){
        const next=stepRoam(game,seat,action,poses,now);
        assert.ok(next,'rejected '+JSON.stringify(action));
        game=next;
        return game;
    }
    function tick(ms=0){now+=ms;return act(0,null);}
    return {
        act,tick,poses,
        get game(){return game;},
        view:seat=>roamView(game,seat),
        reject(seat,action){
            const before=structuredClone(game);
            assert.equal(stepRoam(game,seat,action,poses,now),null,JSON.stringify(action));
            assert.deepEqual(game,before);
        },
        // The room marks only the seat that used its pass. The game itself
        // must decide whether this player has visited the appointed place.
        arrive(seat,position){
            const arrived=[...game.reunion.arrived];
            arrived[seat]=true;
            game={...game,reunion:{...game.reunion,arrived}};
            poses[seat]=position;
            return act(seat,null);
        },
        help(id,host=0){
            const place=roamPlaces[id];
            poses[host]=pose(id);
            const {n}=act(host,{type:'call',id}).calls[host];
            act(1-host,{type:'answer',n,yes:true});
            poses[0]=pose(id,place.a);
            poses[1]=pose(id,place.b);
            if(tick().job.stage){
                const target=['duck','star'].includes(game.sites[id].kind)?place.b:place;
                poses[0]=poses[1]=pose(id,target);
                tick();
            }
            assert.equal(tick(3000).memories.at(-1).id,id);
        },
    };
}

function yesterday(){
    const w=walk();
    const home=w.game.sites.find(s=>s.kind==='sprout').id;
    const boat=w.game.sites.find(s=>s.kind==='boat').id;
    w.help(home,1);
    w.help(boat);
    const {n}=w.act(0,offer(home,'afternoon')).plan;
    w.act(1,{type:'keep',n});
    return {w,home,boat,n};
}
function visit(plan,previous=null){
    // Only the plan and return story survive a room closing.
    const book=JSON.parse(JSON.stringify({plan,previous}));
    const now=previous?.finish?previous.finish.time+6000:midnight+10000;
    return walk(returnRoam(previous?84:74,book.plan,book.previous),now);
}

test('a counteroffer replaces the old time and place and needs fresh consent from the other seat',()=>{
    const w=walk();
    w.reject(0,offer(-1,'any'));
    w.reject(1,offer(1,'night'));
    const first=w.act(0,offer(0,'morning')).plan;
    w.reject(0,{type:'keep',n:first.n});
    w.reject(0,offer(1,'evening',first.n));
    w.reject(1,offer(1,'evening'));
    w.reject(0,seal(first.n,0,'Too soon'));
    const {n}=w.act(1,offer(1,'evening',first.n)).plan;
    assert.notEqual(n,first.n);
    w.reject(1,{type:'keep',n:first.n});
    w.reject(0,{type:'keep',n:first.n});
    w.reject(0,{type:'drop',n:first.n});
    w.reject(1,{type:'keep',n});
    w.poses[1]=null;
    w.reject(0,{type:'keep',n});
    w.poses[1]=pose(1);
    const plan=w.act(0,{type:'keep',n}).plan;
    assert.deepEqual([plan.yes,plan.from,plan.id,plan.slot,plan.kind],[true,1,1,'evening',null]);
    w.reject(0,offer(2,'any',n));
    w.act(1,{type:'drop',n});
    assert.equal(w.view(0).plan,null);
    w.reject(0,{type:'keep',n});
});

test('Beijing midnight expires unanswered offers and locks yesterday’s letters',()=>{
    assert.equal(dayOf(midnight-1)+1,dayOf(midnight));
    const w=walk(newRoam(74),midnight-1);
    const expired=w.act(0,offer(0,'any')).plan;
    assert.equal(expired.day,dayOf(midnight));
    assert.equal(w.tick(1).plan,null);
    w.reject(1,{type:'keep',n:expired.n});
    assert.equal(w.act(1,offer(1,'morning')).plan.day,expired.day+1);
    const kept=walk(newRoam(74),midnight-1);
    const {n}=kept.act(1,offer(1,'evening')).plan;
    kept.act(0,{type:'keep',n});
    kept.act(0,seal(n,1,'Meet me here.'));
    kept.tick(1);
    kept.reject(1,seal(n,1,'Too late.'));
    kept.reject(0,{type:'unseal',n});
    const early=walk(returnRoam(33,kept.game.plan),midnight-1);
    early.arrive(1,pose(1));
    assert.deepEqual(early.game.reunion.met,[false,false]);
    early.reject(1,open);
    early.reject(1,reply('Is it time?'));
    assert.equal(early.tick(1).reunion.met[1],true);
    const next=visit(kept.game.plan);
    next.arrive(1,pose(1));
    assert.equal(next.act(1,open).messages.at(-1).en,'Meet me here.');
    next.reject(1,remember('detail'));
    next.reject(1,suggest(2,0));
});

test('both can seal a memory or the agreed spot without exposing either message to the recipient',()=>{
    const {w,home,boat,n}=yesterday();
    assert.equal(w.game.plan.kind,'sprout');
    assert.equal(w.game.plan.host,1);
    const texts=['I loved your little boat.','Our flower was the best part.'];
    w.reject(0,seal(n,0,'Not a shared memory'));
    w.reject(0,seal(n,boat,'\n \u202e'));
    w.reject(1,seal(n,home,'x'.repeat(97)));
    w.reject(0,seal(n-1,boat,texts[0]));
    w.act(0,seal(n,boat,'A first draft.'));
    w.reject(1,{type:'unseal',n});
    w.act(0,{type:'unseal',n});
    assert.deepEqual(w.view(1).plan.sealed,[false,false]);
    w.act(0,seal(n,boat,texts[0]));
    w.act(1,seal(n,home,texts[1]));
    const next=visit(w.game.plan);
    for(const seat of [0,1]){
        const view=w.view(seat),returned=next.view(seat);
        assert.deepEqual(view.plan.sealed,[true,true]);
        assert.equal(view.plan.own.text,texts[seat]);
        assert.ok(!JSON.stringify(view).includes(texts[1-seat]));
        assert.equal(returned.reunion.sent,true);
        assert.deepEqual(returned.reunion.letter,{id:seat?boat:home});
        assert.ok(texts.every(text=>!JSON.stringify(returned).includes(text)));
    }
    next.arrive(0,pose(home));
    const step=next.act(0,open);
    assert.deepEqual(step.reunion.opened,[true,false]);
    assert.deepEqual(next.view(0).reunion.letter,{id:home,kind:'sprout',text:texts[1]});
    assert.ok(!JSON.stringify(next.view(1)).includes(texts[0]));
    next.reject(0,open);
    next.arrive(1,pose(boat));
    assert.equal(next.act(1,open).messages.at(-1).from,0);
    assert.deepEqual(next.view(1).reunion.letter,{id:boat,kind:'boat',text:texts[0]});
    assert.deepEqual(step.reunion.opened,[true,false]);
    assert.deepEqual(next.game.reunion.opened,[true,true]);
});

test('one guest can open a letter and leave a reply alone, but only after visiting the right place',()=>{
    const {w,home,boat,n}=yesterday();
    const plan=w.act(0,seal(n,boat,'  How\nfar did we sail?  ')).plan;
    const next=visit(plan);
    next.arrive(1,{...pose(boat),zone:'town'});
    next.reject(1,open);
    next.reject(1,reply('Still on the other island.'));
    next.poses[1]=pose(boat,roamPlaces[boat],'battle');
    next.reject(1,open);
    next.poses[1]={...pose(boat),x:roamPlaces[boat].x+106};
    assert.equal(byBook(next.poses[1],boat),false);
    next.reject(1,open);
    next.poses[1].x--;
    assert.equal(next.act(1,open).messages.at(-1).en,'How far did we sail?');
    assert.deepEqual(next.game.reunion.met,[false,false]);
    const response='All the way to our flower!';
    next.act(1,reply(response));
    next.reject(1,remember('question'));
    next.reject(1,suggest(2,0));
    const later=visit(plan,next.game.reunion);
    later.arrive(0,pose(home));
    assert.equal(later.view(0).reunion.answers[1],response);
    assert.deepEqual(later.game.reunion.met,[true,false]);
    assert.deepEqual(later.game.reunion.opened,[false,true]);
    assert.deepEqual(later.game.messages,[]);
    later.act(0,reply('I just got here!'));
    later.arrive(1,pose(home));
    assert.deepEqual(later.view(1).reunion.answers,['I just got here!',response]);
    later.reject(1,open);
});

test('a route cannot replace a visited place, another island, the meeting point or a hidden letter',()=>{
    const {w,home,boat,n}=yesterday();
    const next=visit(w.act(0,seal(n,boat,'A little secret')).plan);
    next.arrive(0,pose(home));
    next.arrive(1,pose(0));
    const town=roamPlaces.findIndex(p=>p.zone==='town');
    const {paths}=next.view(0).reunion;
    assert.ok(paths.length>=2);
    for(const id of [home,boat,town,0,-1]){
        assert.ok(!paths.includes(id));
        next.reject(0,suggest(id,0));
    }
    const first=next.act(0,suggest(paths[0],0)).reunion.request;
    next.reject(1,decide(first.n));
    next.poses[1]=pose(paths[0]);
    assert.equal(next.tick().reunion.request,null);
    next.poses[1]=pose(home);
    const version=next.tick().reunion.version;
    next.reject(1,decide(first.n));
    next.reject(0,suggest(paths[0],version));
    const second=next.act(0,suggest(paths[1],version)).reunion.request;
    next.act(1,decide(second.n,false));
    assert.equal(next.game.reunion.route,null);
    next.reject(1,decide(second.n));
});

test('either lead can change today’s story and each completed choice survives a fresh room',()=>{
    const {w,home}=yesterday(),plan=w.game.plan;
    const results=[];
    for(const lead of [0,1]){
        const next=visit(plan);
        next.arrive(0,pose(home));
        next.arrive(1,pose(home));
        // Neither branch should pass just because the seed already put the
        // intended creature at the chosen marker.
        const paths=next.view(0).reunion.paths;
        const first=paths.find(id=>next.game.sites[id].kind!==echoOf(plan.kind,0).next);
        const other=paths.find(id=>id!==first&&next.game.sites[id].kind!==echoOf(plan.kind,1).next);
        const prior=next.game.sites.map(s=>s.kind);
        for(const seat of [0,1]){
            const echo=echoOf(plan.kind,seat);
            for(const key of ['detail','question','invite']){
                const last=next.act(seat,remember(key)).messages.at(-1);
                assert.deepEqual([last.en,last.zh],echo[key]);
            }
            next.reject(seat,remember('after'));
        }
        const original=next.act(0,suggest(first,0)).reunion.request;
        next.reject(0,decide(original.n));
        next.reject(0,suggest(other,original.n));
        next.reject(1,suggest(other,0));
        let chosen=original;
        if(lead){
            chosen=next.act(1,suggest(other,original.n)).reunion.request;
            next.reject(1,decide(original.n));
            next.reject(0,decide(original.n));
        }
        const saved=next.act(1-lead,decide(chosen.n)).reunion;
        const {id,kind,from}=saved.route;
        const echo=echoOf(plan.kind,lead);
        assert.equal(id,lead?other:first);
        assert.equal(from,lead);
        assert.equal(kind,echo.next);
        assert.notEqual(prior[id],kind);
        assert.deepEqual(next.game.sites.filter(s=>s.kind!==prior[s.id]).map(s=>s.id),[id]);
        assert.equal(next.game.sites[id].kind,kind);
        assert.equal(next.view(0).sites[id].kind,null);
        next.reject(lead,suggest(other,saved.version));
        next.reject(1-lead,decide(chosen.n));
        const resume=visit(plan,saved);
        resume.arrive(0,pose(home));
        resume.arrive(1,pose(home));
        assert.deepEqual(resume.view(1).reunion.route,saved.route);
        resume.help(id,lead);
        const finish=resume.game.reunion.finish;
        assert.deepEqual([finish.id,finish.kind,finish.host],[id,kind,lead]);
        const after=resume.act(1-lead,remember('after')).messages.at(-1);
        assert.deepEqual([after.en,after.zh],echo.after);
        const restored=visit(plan,resume.game.reunion);
        const firstFrame=restored.view(lead).sites[id].move;
        assert.ok(firstFrame>=0&&firstFrame<=1);
        restored.arrive(lead,pose(id));
        restored.arrive(1-lead,pose(id));
        assert.deepEqual(restored.view(lead).reunion.finish,finish);
        assert.equal(restored.view(1-lead).sites[id].phase,'done');
        assert.equal(restored.view(lead).sites[id].move,1);
        assert.deepEqual(restored.game.memories.map(m=>[m.id,m.kind]),[[id,kind]]);
        restored.reject(lead,{type:'call',id});
        assert.equal(restored.act(lead,remember('after')).messages.at(-1).en,echo.after[0]);
        const {n}=restored.act(lead,offer(id,'evening')).plan;
        const tomorrow=restored.act(1-lead,{type:'keep',n}).plan;
        assert.equal(tomorrow.kind,kind);
        assert.equal(tomorrow.day,plan.day+1);
        const third=walk(returnRoam(11,tomorrow),midnight+86400000);
        third.arrive(0,pose(id));
        third.arrive(1,pose(id));
        assert.equal(third.view(0).reunion.finish,null);
        assert.equal(third.view(1).reunion.route,null);
        assert.equal(third.act(lead,remember('detail')).messages.at(-1).en,echoOf(kind,lead).detail[0]);
        results.push([id,kind]);
    }
    assert.notEqual(results[0][0],results[1][0]);
    assert.notEqual(results[0][1],results[1][1]);
});
