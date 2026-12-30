import test from 'node:test';
import assert from 'node:assert/strict';
import {habitats,wildVisit,recordWildlife,sighting} from '../js/wildlife_core.js';
import {postcardNotes} from '../js/wildlife_notes_core.js';
import {validateWildlife} from '../js/wildlife_save_core.js';
import {whaleTrail,whaleWays,settleWhale} from '../js/skywhale_core.js';
import {changeSong,songAt} from '../js/whalesong_core.js';
import {nextTrip,finishTrip,guidedRoute} from '../js/weather_trails_core.js';
import {currents,forecast} from '../js/weather_relay_core.js';
import {currentBank,launchBoat,crossing,landing,ferryAction,riverAt} from '../js/brook_core.js';
import {brookBoard,brookResult} from '../js/brook_board_core.js';

function arrive(s,id){
    const {x,y}=habitats[id];s.position={x,y};
}
function guest(seed=18,zone='camp',care='nest'){
    const s={seed,zone,revision:0};
    const i=zone==='camp'?0:12;
    for(const id of [i,i+1]){
        const d=80+id-i;
        arrive(s,id);
        assert(recordWildlife(s,wildVisit(s,id,d),2,care,d));
    }
    arrive(s,i+2);
    assert(finishTrip(s,nextTrip(s,i+2,81,0),1,81));
    validateWildlife(s.wildlife);
    return s;
}
// Search only the currently reachable leaf of each column. The save never
// needs a stored solution, even after suspending a crossing in the fog.
function turns(b,exit){
    const board=brookBoard(b.seed,exit==='c',b.sky);
    function walk(m,col){
        const {path,tiles,exit:at}=brookResult(board,m);
        if(at===exit)return m;
        if(col===5||path.length<=col)return;
        const i=path[col];
        if(tiles[i]===null)return;
        for(let n=0;n<(i<5||i>=15?2:3);n++){
            const way=walk(m.concat(Array(n).fill(i)),col+1);
            if(way)return way;
        }
    }
    const path=walk([],0);
    assert(path?.length);
    return path;
}
function release(s,exit='a',day=82){
    const trip=whaleTrail(s,day),b=crossing(s,trip);
    arrive(s,b.from);
    assert(launchBoat(s,trip,b,turns(b,exit)));
    assert(!settleWhale(s,trip.start,day));
    validateWildlife(s.wildlife);
    return b;
}
function act(s,action,moves=null,day=82){
    const {start}=whaleTrail(s,day);
    const live=currentBank(s,day);
    arrive(s,landing(live));
    assert(ferryAction(s,start,live,action,moves,settleWhale));
    validateWildlife(s.wildlife);
}
test('real shelter or peel and its occupant change the drift, preview is stable and free',()=>{
    const waters=new Set();
    for(const care of ['nest','food']){
        const s=guest(71,'camp',care),old=structuredClone(s);
        const trip=whaleTrail(s,82),b=crossing(s,trip);
        assert.deepEqual(b,crossing(s,trip));
        assert.equal(b.care,care);assert.equal(b.trace,1);
        assert.equal(b.kind,s.wildlife.sites[1].kind);waters.add(b.seed);
        assert(!launchBoat(s,trip,{...b,trace:4},turns(b,'a')));
        assert(!launchBoat(s,trip,b,[]));
        assert(!launchBoat(s,trip,b,[555]));
        arrive(s,b.c);
        assert(!launchBoat(s,trip,b,turns(b,'b')));
        arrive(s,b.from);
        assert.deepEqual(s,old);
    }
    assert.equal(waters.size,2);
});
test('two departures, two different promises, both keep the home boat and yesterday’s album',()=>{
    let guidedHome=0;
    for(const zone of ['camp','town'])for(let seed=1;seed<=12;seed++)for(const exit of ['a','b']){
        const s=guest(seed,zone);
        const prior=structuredClone(s.wildlife),b=release(s,exit);
        const key=exit==='a'?'water':'seed',other=exit==='a'?b.b:b.a;
        act(s,'moor');
        const {wake,album,weather}=s.wildlife;
        assert.deepEqual(album,prior.album);
        assert.deepEqual(weather,prior.weather);
        assert.equal(wake.brook.reward,key);
        assert(!currentBank(s,82));
        assert(!whaleTrail(s,82));
        const home=b[exit];
        assert.equal(wake.last.id,home);
        assert(!riverAt(wake,home,82));
        assert.equal(wildVisit(s,home,83).river.gift,'harbor');
        const visit=wildVisit(s,other,83);
        assert.equal(visit.river.gift,key);
        assert.match(postcardNotes(visit)[1][1],/boat/);
        if(key==='seed')assert.equal(visit.lane,1);
        else{
            const period={bird:3950,fox:4600,hare:5100,turtle:6150}[visit.kind];
            assert.equal(sighting(visit,.81*period).pose,2);
        }
        const trip=whaleTrail(s,89);
        assert.equal(whaleWays(s,trip,trip.start)[exit==='a'?0:1].id,other);
        const site=nextTrip(s,home,83,1);
        assert(guidedRoute(s,site));
        if(home!==b.trace&&!currents(s)[b.trace]){
            assert.equal(forecast(s,site,'guide').id,b.trace);
            guidedHome++;
        }
    }
    assert(guidedHome>0);
});
test('one committed attempt: reload at each stage, no shortcut to the other island or repeated payout',()=>{
    let s=guest();
    const b=release(s,'b');
    const trip=whaleTrail(s,82);
    assert(!launchBoat(s,trip,b,turns(b,'a')));
    assert(!ferryAction(s,trip.start,s.wildlife.ferry,'rapid',null,settleWhale));
    assert(!whaleTrail({...s,zone:'town'},82));
    assert(!currentBank(s,83));
    const refresh=()=>{
        s=JSON.parse(JSON.stringify(s));
        const resumed=whaleTrail(s,82);
        assert.deepEqual(crossing(s,resumed),s.wildlife.ferry);
        assert.equal(resumed.start.id,b.from);
    };
    refresh();
    act(s,'rapid');refresh();
    const rapid=structuredClone(s.wildlife.ferry);
    assert(!ferryAction(s,trip.start,rapid,'moor',null,settleWhale));
    assert(!ferryAction(s,trip.start,rapid,'sail',[-1],settleWhale));
    act(s,'sail',turns(b,'c'));refresh();
    assert(!ferryAction(s,trip.start,rapid,'sail',[],settleWhale));
    act(s,'finish');
    assert.equal(s.wildlife.wake.last.id,b.c);
    assert.equal(s.wildlife.wake.last.via,b.b);
    assert.equal(s.wildlife.wake.brook.reward,'both');
    assert(!riverAt(s.wildlife.wake,b.c,83));
    const next=whaleTrail(s,83);
    assert.deepEqual(whaleWays(s,next,next.start).map(w=>w.id),[b.b,b.a]);
    assert(!ferryAction(s,trip.start,rapid,'sail',[],settleWhale));
    arrive(s,b.c);
    assert(settleWhale(s,next.start,83));
    assert.equal(riverAt(s.wildlife.wake,b.b,83).gift,'water');
    assert.equal(riverAt(s.wildlife.wake,b.a,83).gift,'seed');
    assert(!riverAt(s.wildlife.wake,b.a,84));
    validateWildlife(s.wildlife);
});
test('a real miss loses the new discovery but leaves the whale at the first bank',()=>{
    const s=guest(),b=release(s);
    act(s,'rapid');act(s,'sail',[]);
    const {wake}=s.wildlife;
    assert.equal(wake.brook.reward,'miss');
    assert.equal(wake.last.id,b.a);
    assert(!s.wildlife.ferry);
    assert(!whaleTrail(s,82));
    assert.equal(whaleTrail(s,83).start.id,b.a);
    for(const id of [b.a,b.b,b.c])assert(!riverAt(wake,id,83));
});
test('yesterday’s duet still leads to a bank and is audible after settling today',()=>{
    const s=guest(),t=whaleTrail(s,82);
    assert(settleWhale(s,t.start,82));
    const {song,last}=s.wildlife.wake;
    arrive(s,song.to);
    assert(changeSong(s,last,82,'snap',true));
    assert(changeSong(s,last,82,'pair'));
    const b=release(s,'a',83);
    assert.equal(b.b,song.to);
    act(s,'moor',null,83);
    assert.equal(songAt(s.wildlife.wake,song.to,83).phase,'duet');
    assert.equal(riverAt(s.wildlife.wake,song.to,84).gift,'water');
    assert(!songAt(s.wildlife.wake,song.to,84));
});
test('reject orphaned or contradictory crossing records, preserve valid old saves',()=>{
    const s=guest(),b=release(s),record=s.wildlife;
    for(const patch of [{trace:12},{stage:'paid'},{bank:'c'},{a:b.b},{sky:'mist'},{kind:'whale'},{seed:-1},{extra:0}]){
        assert.throws(()=>validateWildlife({...record,ferry:{...record.ferry,...patch}}));
    }
    const ferry=record.ferry;
    act(s,'moor');
    assert.throws(()=>validateWildlife({...record,ferry}));
    for(const patch of [{day:1},{reward:'seed'},{bank:'b'},{reward:'both'},{from:b.a}]){
        assert.throws(()=>validateWildlife({...record,wake:{...record.wake,brook:{...record.wake.brook,...patch}}}));
    }
    const legacy=structuredClone(record);
    // A pre-brook save could not have had a later mooring either.
    const orphan=structuredClone(record);
    delete orphan.wake.brook;
    assert.throws(()=>validateWildlife(orphan));
    delete legacy.mooring;
    validateWildlife(legacy);
    delete legacy.wake.brook;
    validateWildlife(legacy);
});
