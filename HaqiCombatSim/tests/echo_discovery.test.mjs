import test from 'node:test';
import assert from 'node:assert/strict';
import {beginEcho,stepEcho,echoTarget,echoBeat,echoActions,echoLines,echoScope} from '../js/echo_spring_core.js';
import {nextDiscovery,readBook,saveDiscovery,springMemory,visitors,validPromise,localDay,dayLabel,currentOffer,meetingChoice} from '../js/echo_day_core.js';
const sign={shape:'star',count:2,complete:true};
const next=(s,owner,action,extra={})=>stepEcho(s,owner,action,{near:true,seed:47,day:'2028-02-29',...extra});
const play=(s,side,...actions)=>actions.reduce((p,a)=>{const after=next(p,side,a);assert.notEqual(p,after,a);return after;},s);
const begin=()=>beginEcho(133,0,null,sign);
const blocked=(s,owner,action,options)=>assert.equal(next(s,owner,action,options),s,action);
const plan={phase:'plan',paired:true,kept:sign,...sign,seat:0};
const event={day:'2028-02-29',shape:'star',count:2,place:'bells'};

test('tomorrow is a local calendar day, including year rollover, leap days and daylight saving',()=>{
    assert.equal(localDay(new Date(2027,11,31,23,59),1),'2028-01-01');
    assert.equal(localDay(new Date(2028,1,28,22,5),1),'2028-02-29');
    assert.equal(localDay(new Date(2028,1,29),1),'2028-03-01');
    assert.equal(localDay(new Date(2026,2,8,0,1),1),'2026-03-09');
    assert.equal(localDay(new Date(2026,10,1,0,1),1),'2026-11-02');
    assert.equal(dayLabel('2028-02-29'),'2月29日');
    assert.ok(currentOffer('2028-02-29',new Date(2028,1,28,23,59)));
    assert.ok(!currentOffer('2028-02-29',new Date(2028,1,29,0,0)));
});
test('a different meeting today does not displace a due appointment',()=>{
    assert.equal(meetingChoice(null,event,'2028-02-28').date,null);
    const first=meetingChoice('fireflies',event,'2028-03-03');
    assert.equal(first.date,'fireflies');assert.equal(first.waiting,true);assert.equal(first.arrived,false);
    const second=meetingChoice(null,event,'2028-03-03');
    assert.equal(second.date,event.place);assert.ok(second.arrived);
    assert.equal(meetingChoice('bells',event,'2028-02-29').arrived,true);
});
test('a second invitation after agreeing a place requires the other player to agree to tomorrow',()=>{
    const ask=play(plan,0,'fireflies');
    const counter=play(ask,1,'counter');
    const booked=play(counter,0,'agreeMeet');
    assert.equal(booked.date,'bells');assert.equal(booked.day,undefined);
    assert.equal(play(booked,0,'finish'),null);
    blocked(booked,1,'askDay');
    const pending=play(booked,0,'say:meetTomorrow','askDay');
    assert.equal(pending.day,event.day);
    assert.equal(pending.received,'meetTomorrow');
    blocked(pending,0,'keepDay');
    const wait=play(pending,1,'say:maybeNext','noDay');
    assert.equal(wait.phase,'booked');
    const ready=play(pending,1,'say:tomorrowYes');
    assert.equal(ready.phase,'saveDay');
    assert.equal(play(ready,1,'keepDay').phase,'savedDay');
});
test('a late guest can still meet, delay and cancel without forging or overwriting another plan',()=>{
    const open={...begin(),date:event.place,promise:event,arrived:true};
    const incoming=play(open,0,'meet');
    assert.ok(echoLines(incoming).includes('welcomeBack'));
    blocked(incoming,0,'attend');
    assert.equal(play(incoming,1,'decline'),null);
    const meet=play(incoming,1,'attend');
    assert.equal(echoTarget(meet),'bells');
    assert.equal(play(meet,1,'say:missedYou').cool,false);
    const attend=play(play(meet,1,'cool'),0,'warm','link');
    assert.equal(attend.phase,'bridge');assert.deepEqual(attend.promise,event);
    const manage=play(open,0,'manageDay');
    blocked(manage,0,'forget');blocked(manage,1,'cancelDay');
    assert.equal(play(manage,0,'cancelDay','finish'),null);
    blocked({...open,date:null},0,'meet');
    blocked(open,0,'manageDay',{dual:true});
});
test('only a valid device plan and the agreed sign match. No free text or speech survives',()=>{
    for(const bad of [null,{}, {day:'2025-02-29'}, {day:'2028-12-37'}, {day:20},{place:'other'},{count:6},{shape:'moon'}]){
        if(bad==null||!Object.keys(bad).length)assert.equal(validPromise(bad,sign),null);
        else assert.equal(validPromise({...event,...bad},sign),null);
    }
    assert.equal(validPromise(event,null),null);
    assert.deepEqual(validPromise({...event,letter:'secret',who:'parent'},sign),event);
});
test('stale tabs cannot consume or silently replace a different promise and a broken store fails closed',()=>{
    const values=new Map();
    const store={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
    const a=springMemory('haqi.echo-spring.v1.A',()=>store);
    const b=springMemory('haqi.echo-spring.v1.B',()=>store);
    const offline=springMemory('haqi.echo-spring.v1.A',()=>{throw Error('private');});
    assert.equal(offline.change(sign,null,event),false);assert.equal(offline.promise(sign),null);
    assert.equal(a.change(sign,null,{...event,draft:'xyz'}),true);
    assert.equal(values.size,1);
    assert.deepEqual(JSON.parse([...values.values()][0]),event);
    assert.deepEqual(a.promise(sign),event);assert.equal(b.promise(sign),null);
    assert.equal(a.change(sign,null,event),false);
    const replaced={...event,place:'fireflies'};
    assert.equal(a.change(sign,event,replaced),true);
    assert.equal(a.change(sign,event,null),false);
    assert.deepEqual(a.promise(sign),replaced);
    assert.equal(a.change(sign,replaced,null),true);
    assert.equal(values.size,0);
});
test('a returning visitor remembers its previous present and brings the booked one on the bridge',()=>{
    let book=readBook();
    for(let i=0;i<6;i++)book=saveDiscovery(book,{...nextDiscovery(book,i),gift:i%2?'sun':'drop'});
    const guest=book.last,opening={...begin(),date:event.place,promise:validPromise({...event,guest},sign),arrived:true};
    const nextFriend=nextDiscovery(book,45);
    assert.equal(nextFriend.remembered,book.gifts[nextFriend.kind]);
    const invite=play(opening,0,'meet');
    const bridge=play(play(invite,1,'attend','cool'),0,'warm','link');
    assert.deepEqual(bridge.guest,{kind:guest.kind,gift:'sun'});
    assert.ok(echoLines(bridge,0).includes('ourGift'));
    assert.ok(echoLines(bridge,1).includes('remembers'));
    assert.equal(play({...opening,arrived:false},0,'meet').guest,null);
    assert.deepEqual(validPromise({...event,guest:{gift:'phone',kind:'owl'}},sign),event);
});
test('over 100 campaigns each group of six has six guests and all six combinations with fresh gestures',()=>{
    for(let base=0;base<100;base++){
        let book=null,old;
        for(let cycle=0;cycle<4;cycle++){
            const visitorsSeen=new Set(),routes=new Set();
            for(let i=0;i<6;i++){
                const d=nextDiscovery(book,base*131+i*37);
                assert.notEqual(d.kind,old?.kind);assert.notEqual(d.trick,old?.trick);
                assert.equal(d.lead,i%2);
                visitorsSeen.add(d.kind);routes.add(d.site+d.trick);
                const next=saveDiscovery(book,{...d,gift:i%2?'sun':'drop',sent:'patient'});
                assert.ok(!JSON.stringify(next).includes('patient'));
                book=JSON.parse(JSON.stringify(next));old=d;
            }
            assert.deepEqual([...visitorsSeen].sort(),[...visitors].sort());
            assert.equal(routes.size,6);
        }
    }
});
test('two distinct roles are needed to observe, choose a route, try, uncover and give a gift',()=>{
    for(const lead of [0,1]){
        let book=readBook();
        if(lead)book=saveDiscovery(book,{...nextDiscovery(book,0),gift:'sun'});
        const other=1-lead;
        const invite=play(begin(),0,'say:exploreNext','roam');
        assert.equal(invite.received,'exploreNext');
        blocked(invite,0,'joinTour');blocked(begin(),0,'roam',{dual:true});
        assert.equal(play(invite,1,'decline'),null);
        const both=next(invite,1,'joinTour',{book});
        assert.equal(both.lead,lead);
        assert.deepEqual(echoLines(both,other),['whereNext']);
        blocked(both,lead,'readTrick');blocked(both,other,'readSite');
        blocked(both,lead,'say:tree');blocked(both,other,'say:'+both.trick+'It');
        blocked(both,lead,'readSite',{near:false});
        const one=play(both,other,'readTrick');
        blocked(one,other,'chooseRoute');
        const clues=play(one,lead,'readSite');
        blocked(clues,lead,'chooseRoute');
        assert.equal(echoBeat(clues),'scout');
        const route=play(clues,other,'chooseRoute');
        const wrong=both.site==='bells'?'fireflies':'bells';
        const miss=play(play(route,other,wrong),lead,both.trick+'It');
        assert.equal(miss.miss,'place');
        const aim=play(play(miss,lead,'changeRoute'),other,both.site);
        const tip=both.trick+'It';
        blocked(aim,other,tip);blocked(aim,lead,tip,{near:false});
        const retry=play(aim,lead,tip==='tapIt'?'splashIt':'tapIt');
        assert.equal(retry.miss,'trick');
        assert.equal(play(retry,lead,'checkClues').kind,both.kind);
        const rustle=play(retry,lead,tip);
        assert.equal(echoBeat(rustle),'discover');blocked(rustle,lead,'uncover');
        const reveal=play(rustle,other,'uncover');
        blocked(reveal,other,'sun',{ready:false});blocked(reveal,lead,'drop');
        const present=play(reveal,other,'sun');
        assert.equal(echoBeat(present),'surprise');
        assert.deepEqual(echoActions(present,other),['replay','finish']);
        const again=play(present,lead,'another');
        assert.equal(again.seat,other);assert.equal(again.kind,undefined);
        assert.equal(play(again,other,'decline'),null);
    }
});
test('a quiet first discovery may end without saving a sign, or choose one with two deliberate actions',()=>{
    const starter=play(beginEcho(3),0,'roam');
    const both=play(starter,1,'joinTour');
    const clues=play(play(both,0,'readSite'),1,'readTrick','chooseRoute',both.site);
    const found=play(play(clues,0,both.trick+'It'),1,'uncover','drop');
    assert.equal(play(found,1,'finish'),null);
    const preview=play(play(found,0,'makeSign','moon'),1,'2','approve');
    blocked(preview,1,'seal');assert.equal(play(preview,0,'seal').phase,'sign');
    assert.equal(echoScope([]),null);
});
