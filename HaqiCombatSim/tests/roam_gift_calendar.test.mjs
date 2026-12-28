import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtempSync,readdirSync,rmdirSync,unlinkSync} from 'node:fs';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRoamCalendar,newPasses,roamDay} from '../scripts/roam_calendar.mjs';
import {createRoamRooms,roamMiddleware} from '../scripts/roam_rooms.mjs';
import * as rules from '../js/roam_core.js';
import {roamPlaces} from '../js/roam_places_core.js';

const letter='Remember where we stopped to watch the sky?';
const reply='I remember! Let’s take a different path.';
const position=(id,side)=>{
    const spot=roamPlaces[id],{x,y}=side?spot[side]:spot;
    return {zone:spot.zone,x,y,activity:'rest'};
};

// Send each visitor's own requests through the public JSON endpoint. Restarts
// discard all live sessions and restore only the isolated appointment files.
async function visit(t,home=0){
    const dir=mkdtempSync(join(tmpdir(),'haqi-gift-'));
    let now=Date.UTC(2026,8,3,12),rooms,passes;
    const restart=()=>{rooms=createRoamRooms({rules,dir,now:()=>now});};
    restart();
    const http=createServer(roamMiddleware(()=>rooms));
    await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve));
    t.after(async()=>{
        await new Promise(resolve=>http.close(resolve));
        for(const file of readdirSync(dir))unlinkSync(join(dir,file));
        rmdirSync(dir);
    });
    const origin='http://127.0.0.1:'+http.address().port;
    async function post(body){
        const res=await fetch(origin+'/__roam',{method:'POST',body:JSON.stringify(body),
            headers:{Origin:origin,'Content-Type':'application/json'}});
        const value=await res.json();
        assert.equal(res.status,200,value.error);
        return value;
    }
    const players=[];
    async function sync(i,pose){
        const next=await post({type:'sync',token:players[i].token,pose});
        assert.equal(next.status,'active');
        players[i]=next;
        return next.game;
    }
    async function act(i,type,data={},reject=false){
        const {token,seq}=players[i];
        const next=await post({type:'act',token,seq:seq+1,action:{type,...data}});
        assert.equal(next.seq,seq+(reject?0:1),type+' '+(next.error||''));
        assert.equal(next.reason,reject?'rejected':undefined,type);
        players[i]=next;
        return next.game;
    }
    async function arrive(i){
        const next=await post({type:'arrive',pass:passes[i],pose:position(home)});
        assert.equal(next.seat,i);
        assert.equal(next.status,'active');
        players[i]=next;
        return next;
    }
    async function leave(i){
        const end=await post({type:'leave',token:players[i].token});
        assert.equal(end.status,'closed');
    }
    async function send(writer,gift,otherGift){
        const pose=position(home);
        const left=await post({type:'create',pose});
        players[1]=await post({type:'join',code:left.code,pose});
        players[0]=await post({type:'accept',code:left.code,token:left.token,pose});
        await sync(1);
        await book(writer,gift,otherGift);
    }
    async function book(writer,gift,otherGift,text=letter){
        passes=players.map(p=>p.pass);
        const {plan}=await act(writer,'offer',{id:home,slot:'evening'});
        assert.equal(plan.kind,null); // This meeting has no previous task to fall back to.
        await act(1-writer,'keep',{n:plan.n});
        await act(writer,'seal',{n:plan.n,id:home,text,gift});
        const other=await sync(1-writer);
        assert.equal(other.plan.sealed[writer],true);
        assert.ok(!JSON.stringify(other).includes(text));
        assert.ok(!JSON.stringify(other.plan).includes('"gift":'));
        if(otherGift){
            await act(1-writer,'seal',{n:plan.n,id:home,text:'Do you remember the rain?',gift:otherGift});
        }
        await leave(writer);
        now+=86400000;
        restart();
    }
    function legacy(){
        // An already visited appointment written before gift and way existed.
        const day=roamDay(now);
        const plan={id:home,kind:null,host:null,n:1,from:0,slot:'any',day,yes:true,
            seals:[{id:home,kind:null,text:letter},null]};
        const reunion={...plan,seed:76,arrived:[true,false],met:[true,false],opened:[false,false],
            answers:[null,null],version:0,request:null,route:null,finish:null};
        passes=newPasses();
        createRoamCalendar(dir).save(null,passes,plan,reunion,day);
        restart();
    }
    async function hold(a,b){
        let game;
        for(let pulse=0;pulse<=3;pulse++){
            if(pulse)now+=1000;
            await sync(0,a);
            game=await sync(1,b);
        }
        return game;
    }
    return {restart,send,book,legacy,arrive,leave,sync,act,hold,peek:i=>post({type:'peek',pass:passes[i]})};
}

for(const mode of ['legacy','text only','gift without a chosen way']){
    test('a personal reply survives restart without a required choice: '+mode,async t=>{
        const f=await visit(t);
        if(mode==='legacy')f.legacy();
        else await f.send(0,mode==='text only'?undefined:'shell');
        const early=await f.arrive(1);
        assert.equal(early.peer,null);
        await f.act(1,'reply',{text:reply,way:'light'},true);
        const {reunion}=await f.act(1,'open');
        assert.equal(reunion.letter.text,letter);
        if(mode!=='gift without a chosen way')await f.act(1,'reply',{text:reply,way:'sail'},true);
        await f.act(1,'reply',{text:reply});
        await f.leave(1);
        f.restart();
        const writer=await f.arrive(0);
        assert.equal(writer.game.reunion.answers[1],reply);
        assert.equal(writer.game.reunion.route,null);
    });
}

function checkRoute(game,expected){
    const route=game.reunion.route;
    for(const [k,v] of Object.entries(expected))assert.equal(route[k],v,k);
    assert.ok(!Object.hasOwn(route,'kind'));
    assert.ok(!Object.hasOwn(route,'signs'));
    assert.equal(game.reunion.visitor,undefined);
    assert.equal(game.sites[route.id].phase,'hidden');
    assert.equal(game.sites[route.id].kind,null);
}

const gifts=['shell','feather','seed','star'];
const destinations={light:undefined,sail:'b',listen:'a'};
for(const [k,gift] of gifts.entries())for(const [way,destination] of Object.entries(destinations)){
    test(gift+' and '+way+' lead to a private discovery and a lasting reunion',async t=>{
        const writer=k%2,reader=1-writer;
        const f=await visit(t,k<2?0:12);
        await f.send(writer,gift);
        const hint=await f.peek(reader);
        const first=await f.arrive(reader);
        assert.equal(first.peer,null);
        assert.equal(first.game.reunion.kind,null);
        for(const state of [hint,first.game.reunion]){
            assert.ok(!JSON.stringify(state).includes(letter));
            assert.ok(!JSON.stringify(state).includes('"'+gift+'"'));
        }
        await f.act(reader,'reply',{text:reply,way},true);
        const opened=await f.act(reader,'open');
        assert.equal(opened.reunion.letter.gift,gift);
        assert.equal(opened.reunion.letter.text,letter);
        await f.act(reader,'reply',{text:reply,way});
        await f.leave(reader);
        f.restart();

        const author=await f.arrive(writer);
        assert.equal(author.peer,null);
        assert.equal(author.game.reunion.answers[reader],reply);
        const back=await f.arrive(reader);
        assert.equal(back.online,true);
        const {paths,version}=back.game.reunion;
        const id=paths[0];
        const {request}=(await f.act(reader,'suggest',{id,version})).reunion;
        assert.equal(request.from,reader);
        await f.act(reader,'decide',{n:request.n,yes:true},true);
        const decision=await f.act(writer,'decide',{n:request.n,yes:true});
        const route={id,from:reader,gift,way};
        checkRoute(decision,route);
        const otherView=await f.sync(reader);
        checkRoute(otherView,route);
        const one=decision.reunion.sign.options,two=otherView.reunion.sign.options;
        assert.equal(one.length,2);
        assert.equal(two.length,2);
        const common=one.filter(x=>two.includes(x));
        assert.equal(common.length,1);
        await f.act(reader,'guess',{kind:two[0]});
        assert.equal((await f.sync(writer)).reunion.guesses[reader],null);
        f.restart();
        checkRoute((await f.arrive(writer)).game,route);
        const resumed=(await f.arrive(reader)).game;
        checkRoute(resumed,route);
        assert.equal(resumed.reunion.guesses[reader],two[0]);
        assert.deepEqual(resumed.reunion.sign,otherView.reunion.sign);
        const center=position(id),a=position(id,'a'),b=position(id,'b');
        const discovered=(await f.sync(reader,center)).sites[id];
        assert.equal(discovered.phase,'found');
        assert.equal(discovered.kind,common[0]);
        assert.ok(Object.hasOwn(rules.wonders,discovered.kind));
        checkRoute(await f.sync(writer),route);

        f.restart();
        checkRoute((await f.arrive(writer)).game,route);
        const foundAgain=(await f.arrive(reader)).game;
        assert.equal(foundAgain.sites[id].phase,'found');
        assert.equal(foundAgain.reunion.visitor,discovered.kind);
        await f.act(reader,'guess',{kind:two[1]},true);
        const again=(await f.sync(writer,center)).sites[id];
        assert.equal(again.phase,'found');
        assert.equal(again.kind,discovered.kind);
        const call=(await f.act(writer,'call',{id})).calls[writer];
        await f.act(reader,'answer',{yes:true,n:call.n});
        const goal=position(id,destination);
        const skipped=await f.hold(goal,goal);
        assert.equal(skipped.job.stage,0);
        assert.equal(skipped.reunion.finish,null);
        await f.sync(writer,a);
        assert.equal((await f.sync(reader,b)).job.stage,1);
        const wrong=way==='light'?a:center;
        const missed=await f.hold(wrong,wrong);
        assert.equal(missed.job.progress,0);
        assert.equal(missed.reunion.finish,null);
        const completed=await f.hold(goal,goal);
        assert.equal(completed.job,null);
        assert.equal(completed.reunion.finish.kind,again.kind);
        await f.leave(writer);
        f.restart();
        for(const seat of [reader,writer]){
            const {game}=await f.arrive(seat);
            assert.equal(game.sites[id].phase,'done');
            assert.equal(game.sites[id].kind,again.kind);
            assert.deepEqual(game.memories.map(m=>[m.id,m.kind,m.gift,m.way]),[[id,again.kind,gift,way]]);
            await f.sync(seat,center);
            await f.act(seat,'call',{id},true);
        }
    });
}

test('changing one response retires the old proposal, both gifts count and tomorrow remembers their visitor',async t=>{
    const f=await visit(t);
    await f.send(0,'shell','feather');
    await f.arrive(1);
    await f.act(1,'open');
    const direct=await f.act(1,'reply',{text:reply,way:'light'});
    const id=direct.reunion.paths[0];
    const sent=await f.act(1,'suggest',{id,version:direct.reunion.version});
    const pending=sent.reunion.request;
    await f.leave(1);
    f.restart();
    const waiting=await f.arrive(0);
    assert.equal(waiting.game.reunion.request.n,pending.n);
    await f.act(0,'decide',{n:pending.n,yes:true},true);
    const opened=await f.act(0,'open');
    assert.equal(opened.reunion.letter.gift,'feather');
    const edited=await f.act(0,'reply',{text:'What if we follow the wind?',way:'sail'});
    assert.equal(edited.reunion.request,null);
    await f.arrive(1);
    await f.act(0,'decide',{n:pending.n,yes:true},true);
    const fresh=await f.act(1,'suggest',{id,version:edited.reunion.version});
    const accepted=await f.act(0,'decide',{n:fresh.reunion.request.n,yes:true});
    checkRoute(accepted,{id,from:1,gift:'shell',way:'light',cross:'feather',crossWay:'sail'});
    const guest=(await f.sync(1,position(id))).sites[id].kind;
    const call=(await f.act(1,'call',{id})).calls[1];
    await f.act(0,'answer',{yes:true,n:call.n});
    await f.sync(0,position(id,'a'));
    await f.sync(1,position(id,'b'));
    const finished=await f.hold(position(id),position(id));
    assert.equal(finished.reunion.finish.kind,guest);

    // Meet at the original ordinary spot, not the just-completed task.
    await f.book(0,'star',null,'Will another friend be here tomorrow?');
    const next=await f.arrive(1);
    const {kept}=next.game.reunion;
    assert.equal(kept.kind,guest);
    assert.equal(kept.gift,'shell');
    assert.equal(kept.way,'light');
    assert.equal(next.game.reunion.finish,null);
    await f.arrive(0);
    await f.act(1,'open');
    const response=await f.act(1,'reply',{text:'Can we hear it?',way:'listen'});
    const offer=await f.act(1,'suggest',{id,version:response.reunion.version});
    const tomorrow=await f.act(0,'decide',{n:offer.reunion.request.n,yes:true});
    checkRoute(tomorrow,{id,from:1,gift:'star',way:'listen'});
    const another=(await f.sync(0,position(id))).sites[id].kind;
    assert.ok(Object.hasOwn(rules.wonders,another));
    assert.notEqual(another,guest);
});
