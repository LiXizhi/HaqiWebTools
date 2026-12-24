import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho,stepEcho,echoActions,echoBeat,echoLines,echoSign,echoScope,echoTarget} from '../js/echo_spring_core.js';

const near={near:true};
function act(s,...actions) {
    for(const action of actions){
        const next=stepEcho(s,s.seat,action,near);
        assert.notEqual(next,s,action+' did not change '+s.phase);
        s=next;
    }
    return s;
}
const playToQuestion=()=>act(beginEcho(42),'invite','take','accept','take','touch','take','touch');
test('inviting takes consent, and one person cannot make both ripples',()=>{
    const s=beginEcho(42);
    assert.deepEqual(s,beginEcho(42));
    assert.equal(stepEcho(s,0,'invite'),s);
    const offer=act(s,'say:come','invite');
    assert.equal(stepEcho(offer,0,'take',near),offer);
    assert.equal(stepEcho(offer,1,'accept',near),offer);
    const answer=act(offer,'take');
    assert.equal(stepEcho(answer,1,'accept'),answer);
    assert.equal(stepEcho(answer,1,'decline'),null);
    const hand=act(answer,'accept','take','touch');
    assert.equal(echoBeat(hand),'touch');
    assert.equal(stepEcho(hand,0,'touch',near),hand);
    assert.equal(stepEcho(hand,1,'touch',near),hand);
    const third=act(hand,'take','touch');
    assert.equal(echoBeat(third),'third');
    assert.equal(stepEcho(third,1,'look',{near:true,ready:false}),third);
});
test('messaging alone never searches a location. A covered handoff carries only deliberate messages',()=>{
    const third=playToQuestion();
    const watch=act(third,'say:where','look','take');
    assert.equal(watch.received,'where');
    const hide=act(watch,'tell');
    assert.deepEqual(echoLines(hide),[]);
    assert.equal(echoBeat(hide),'seek');
    assert.equal(hide.received,null);
    const line=echoLines(watch)[0];
    const send=act(watch,'say:'+line);
    assert.equal(send.phase,'watch');
    assert.equal(send.seat,watch.seat);
    const seek=act(send,'tell','take');
    assert.equal(seek.received,line);
    assert.equal(echoTarget(seek),null);
    const wrong=act(seek,seek.clue==='bells'?'fireflies':'bells');
    assert.equal(stepEcho(wrong,wrong.seat,'search'),wrong);
    const miss=act(wrong,'search');
    assert.equal(miss.phase,'miss');
    const again=act(miss,'ask','take');
    assert.equal(echoBeat(again),'watch');
    assert.equal(again.clue,watch.clue);
    const leaf=act(again,'tell','take',watch.clue,'search');
    const closeup=act(leaf,'inspect');
    assert.ok(closeup.inspect);
    const both=act(closeup,'say:wait','show','take');
    assert.equal(both.inspect,false);
    assert.equal(both.received,'wait');
    const back=act(both,'say:ready','giveBack','take');
    assert.equal(back.received,'ready');
    assert.equal(act(back,'carry','follow').received,null);
});
function shore(keeper) {
    let s=beginEcho(15,keeper);
    s=act(s,'invite','take','accept');
    if(s.hand)s=act(s,'take');
    s=act(s,'touch','take','touch','explore',s.clue,'search','carry','follow');
    assert.equal(s.seat,1-keeper);
    const hidden=act(s,'request');
    assert.equal(echoBeat(hidden),'reply');
    const reply=act(hidden,'take');
    assert.equal(reply.seat,keeper);
    assert.equal(stepEcho(reply,keeper,'confirm',near),reply);
    const tap=n=>Array(n).fill('tap');
    const edited=act(reply,...tap(3-s.flashes));
    assert.equal(edited.phase,'reply');
    const wrong=act(edited,'confirm');
    assert.equal(wrong.phase,'wrong');
    assert.equal(wrong.place,s.clue);
    const again=act(wrong,'say:again','repeat','take');
    assert.equal(again.received,'again');
    const reveal=act(again,'request','take','tap','clear',...tap(s.flashes),'confirm');
    assert.equal(reveal.phase,'reveal');
    return act(reveal,'rescue');
}
test('either order works. Each helper can stop, withdraw and rejoin without undoing the other',()=>{
    for(const keeper of [0,1]){
        let s=shore(keeper);
        assert.equal(stepEcho(s,keeper,'boat',near),s);
        if(keeper) s=act(s,'light');
        s=act(s,'pass','take','boat','lift');
        assert.equal(s.light,!!keeper);
        assert.ok(!echoActions(s).includes('sail'));
        s=act(s,'boat','pass','take');
        if(!keeper)s=act(s,'light');
        s=act(s,'dark');
        assert.equal(s.boat,true);
        assert.equal(stepEcho(s,keeper,'sail',near),s);
        assert.equal(act(s,'light','sail','home').phase,'home');
    }
});
test('previews are reversible. Both approve before committing, replay is not a second seal',()=>{
    const s=act(shore(0),'light','pass','take','boat','sail','home','sign','take','star','take','3');
    assert.equal(echoSign(s),null);
    assert.equal(act(s,'leave'),null);
    const preview=act(s,'changeCount','2','approve','take','changeShape','moon','take','1');
    assert.equal(stepEcho(preview,0,'seal',near),preview);
    const accepted=act(preview,'approve','take','seal');
    assert.equal(accepted.phase,'sign');
    assert.equal(stepEcho(accepted,0,'seal',near),accepted);
    assert.equal(act(accepted,'replay','finish'),null);
    const next=beginEcho(15,1,accepted);
    assert.notEqual(next.clue,accepted.clue);
    assert.notEqual(next.flashes,accepted.flashes);
});
test('withdrawing or placing help clears outdated messages before the next handoff',()=>{
    const s=shore(0);
    for(const [helper,offer,retract] of [[s,'light','dark'],[act(s,'pass','take'),'boat','lift']]){
        const ready=act(helper,'say:wait',offer);
        assert.equal(act(ready,'pass').received,null);
        assert.equal(act(ready,'say:ready','pass').received,'ready');
        const cancel=act(ready,'say:ready',retract);
        assert.equal(act(cancel,'pass').received,null);
        assert.equal(act(cancel,'say:wait','pass').received,'wait');
    }
});
test('sign is local to a stable pair or one role, strict and contains no journey or chat',()=>{
    const a='a'.repeat(16),b='b'.repeat(16),c='c'.repeat(16);
    assert.equal(echoScope([a,b]),echoScope([b,a]));
    assert.notEqual(echoScope([a,b]),echoScope([a,c]));
    assert.notEqual(echoScope([a]),echoScope([a,b]));
    for(const ids of [[],[null],[a,a],['real name'],[a,b,c]])assert.equal(echoScope(ids),null);
    const sign={shape:'moon',count:2,complete:true};
    assert.deepEqual(echoSign({...sign,received:'wait',seat:0}),sign);
    for(const input of [null,{}, {...sign,complete:1},{...sign,count:'2'},{...sign,count:4},{...sign,shape:'other'}])assert.equal(echoSign(input),null);
});
