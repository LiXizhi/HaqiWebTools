import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho,stepEcho,echoActions,echoBeat,echoLines,echoTarget,echoSign,echoJob} from '../js/echo_spring_core.js';
import {letterScene} from '../js/echo_letter_core.js';

const sign={shape:'moon',count:2,complete:true};
const near={near:true};
function play(s,...actions){
    for(const action of actions){
        const next=stepEcho(s,s.seat,action,near);
        assert.notEqual(next,s,'unexpected '+action+' at '+s.phase);
        s=next;
    }
    return s;
}
const offer=()=>play(beginEcho(11,1,null,sign),'post','say:mail','invitePost');
const compose=()=>play(offer(),'take','accept','take');
test('a sign opens an optional activity. Both roles can decline and only the invited reader can accept',()=>{
    for(const kept of [null,{},false,{...sign,complete:false}]){
        const s=beginEcho(15,0,null,kept);
        assert.ok(!echoActions(s).includes('post'));
        assert.equal(stepEcho(s,0,'post',near),s);
    }
    const s=offer();
    assert.equal(s.received,'mail');
    assert.equal(s.seat,1);
    assert.deepEqual(echoLines(s),[]);
    assert.equal(stepEcho(s,0,'take',near),s);
    assert.equal(play(s,'take','decline'),null);
    const ready=play(s,'take');
    assert.equal(stepEcho(ready,1,'accept'),ready);
    const writing=play(ready,'accept');
    assert.ok(writing.hand);
    assert.equal(echoJob(writing),'藏信人');
    assert.equal(echoJob(writing,1),'找信人');
    assert.equal(echoBeat(play(writing,'take')),'post');
});
test('only voluntary hints cross the handoff and the map cannot distinguish any of the four hiding places',()=>{
    const guesses=[];
    for(const place of ['fireflies','bells'])for(const side of ['left','right']){
        const s=play(compose(),'say:patient',place,side);
        assert.equal(echoBeat(s),'hide');
        assert.equal(letterScene(s).side,side);
        const lamp=place==='fireflies'?'tree':'bell';
        assert.deepEqual(echoLines(s),[lamp,side]);
        const back=play(s,'say:'+side,'changeSpot');
        assert.equal(back.packet,null);
        assert.equal(back.sent,'patient');
        const sent=play(s,'say:'+side,'erase','deliver');
        assert.equal(sent.received,null);
        assert.equal(echoTarget(sent),null);
        assert.equal(letterScene(sent).place,undefined);
        assert.equal(echoBeat(sent),'idle');
        const finder=play(sent,'take');
        assert.equal(echoBeat(finder),'find');
        assert.ok(!('packet' in letterScene(finder)));
        assert.ok(!('note' in letterScene(finder)));
        const peek=play(finder,'bells');
        assert.equal(echoTarget(peek),'bells');
        assert.equal(stepEcho(peek,peek.seat,'left'),peek);
        guesses.push([letterScene(finder),letterScene(peek),echoActions(finder),echoActions(peek),echoLines(peek)]);
    }
    for(const g of guesses)assert.deepEqual(g,guesses[0]);
});
test('a direction at the wrong landmark would mislead the reader. Only a shared correction returns them to the map',()=>{
    for(const [place,wrong,word] of [['fireflies','bells','tree'],['bells','fireflies','bell']]){
        const closed=play(compose(),'say:fun',place,'right','deliver','take');
        const ask=play(closed,wrong,'say:which','ask','take');
        assert.deepEqual(echoLines(ask),[word]);
        assert.equal(stepEcho(ask,ask.seat,'say:right',near),ask);
        const stay=play(ask,'say:'+word,'erase','tell','take');
        assert.equal(stay.phase,'peek');
        assert.equal(stay.place,wrong);
        assert.equal(stay.received,null);
        const map=play(ask,'say:'+word,'tell','take');
        assert.equal(map.phase,'find');
        assert.equal(map.received,word);
        assert.equal(map.place,null);
        assert.equal(letterScene(map).side,null);
        const there=play(map,place,'say:which','ask','take');
        assert.deepEqual(echoLines(there),['right',word]);
        assert.equal(play(there,'say:right','tell','take','right').received,'fun');
    }
});
test('the writer can give a different hint after Which side? without disclosing the note',()=>{
    const closed=play(compose(),'say:patient','fireflies','right','say:tree','deliver','take');
    assert.equal(closed.received,'tree');
    const wrong=play(closed,'fireflies','left');
    assert.equal(wrong.phase,'empty');
    assert.equal(wrong.received,'tree');
    assert.equal(wrong.packet.side,'right');
    assert.equal(letterScene(wrong).side,'left');
    const ask=play(wrong,'say:which','ask','take');
    assert.equal(ask.received,'which');
    assert.deepEqual(echoLines(ask),['right','tree']);
    assert.equal(stepEcho(ask,0,'say:left',near),ask);
    const hint=play(ask,'say:right','tell','take');
    assert.equal(hint.received,'right');
    assert.equal(hint.phase,'peek');
    assert.equal(letterScene(hint).side,null);
    const found=play(hint,'right');
    assert.equal(found.received,'patient');
    assert.equal(echoBeat(found),'letter');
    assert.equal(stepEcho(found,1,'replyPost',{near:true,ready:false}),found);
    assert.equal(stepEcho(found,0,'replyPost',near),found);
    const received=play(found,'say:welcome','replyPost');
    assert.equal(received.packet,null);
    assert.equal(received.note,null);
    assert.equal(received.received,'welcome');
    assert.equal(echoBeat(received),'idle');
    const thanks=play(received,'take');
    assert.equal(echoBeat(thanks),'thanks');
    const offer=play(thanks,'say:turn','exchange');
    assert.equal(echoJob(offer),'藏信人');
    assert.equal(offer.seat,1);
    assert.equal(stepEcho(offer,0,'accept',near),offer);
    assert.equal(play(offer,'take','decline'),null);
    const swapped=play(offer,'take','accept','say:fun','bells','left','say:bell','deliver','take');
    assert.equal(swapped.seat,0);
    assert.equal(swapped.received,'bell');
    const again=play(swapped,'bells','left','say:together','replyPost','take');
    assert.equal(again.received,'together');
    assert.equal(again.seat,1);
    assert.deepEqual(echoSign(again.kept),sign);
    assert.equal(echoSign(again),null);
    assert.equal(play(again,'finish'),null);
});
test('readers can play a wordless round, revisit either landmark and get the original pattern back',()=>{
    const s=play(compose(),'say:fun','erase','bells','right','deliver','take','fireflies','right','back','bells','right');
    assert.equal(echoBeat(s),'letter');
    assert.equal(s.received,null);
    assert.equal(s.note,null);
    assert.equal(echoSign(s.kept).count,2);
    const answer=play(s,'replyPost','take','replay');
    assert.equal(answer.received,null);
    assert.equal(play(answer,'finish'),null);
    assert.equal(play(s,'leave'),null);
});
test('a public handoff on the bank lets the new helper act directly, never for the other seat',()=>{
    const s={...beginEcho(15),phase:'shore'};
    const wait=play(s,'say:wait','pass');
    assert.ok(!echoActions(wait).includes('join'));
    const ready=play(s,'pass');
    assert.equal(stepEcho(ready,0,'join',near),ready);
    assert.equal(stepEcho(ready,1,'join'),ready);
    assert.equal(stepEcho(ready,1,'boat',near),ready);
    const helped=play(ready,'join');
    assert.ok(helped.boat&&!helped.light&&!helped.hand);
    assert.equal(stepEcho(helped,1,'sail',near),helped);
    const ask=play(helped,'say:ready','pass');
    assert.equal(ask.received,'ready');
    const lit=play(ask,'join');
    assert.ok(lit.boat&&lit.light);
    assert.ok(!echoActions(play(lit,'pass')).includes('join'));
    assert.ok(!echoActions({...ready,openBank:false}).includes('join'));
    assert.equal(play(lit,'sail').phase,'sail');
});
