import test from 'node:test';
import assert from 'node:assert/strict';
import {habitats,wildlife,wildVisit,sighting} from '../js/wildlife_core.js';
import {validateWildlife} from '../js/wildlife_save_core.js';
import {trailRank,finishTrip,forkInRoad,nextTrip,trailName,guidedRoute,fronts,stake} from '../js/weather_trails_core.js';
const guest=()=>({revision:0,seed:7341,zone:'camp',position:{x:1777,y:1666}});
const walk=(save,id)=>{const {x,y}=habitats[id];save.position={x,y};};
const book=()=>({album:Object.fromEntries(Object.keys(wildlife).flatMap(k=>[0,1,2].map(v=>[k+'-'+v,{day:9,id:0,pose:2}]))),sites:{},buddy:''});

test('a detour is repeatable, skips the destination, and never sends a visitor to a locked area or a different island',()=>{
    for(const zone of ['camp','town']){
        const save={...guest(),zone};
        for(let i=0;i<100;i++){
            const target=zone==='camp'?2:13;
            const a=forkInRoad(save,400,target,i);
            assert.deepEqual(a,forkInRoad(save,400,target,i));
            assert.notEqual(a.id,target);
            assert.equal(habitats[a.id].zone,zone);
            assert.ok(a.id<18);
            const other=forkInRoad(save,400,target,i+1,a.id);
            assert.notEqual(a.id,other.id);
            assert.notEqual(other.id,target);
        }
        assert.equal(save.wildlife,undefined);
    }
});
test('a delivered find belongs to the correct place, date and visitor and can only pay once',()=>{
    const s=guest(),t=nextTrip(s,4,400,1);
    assert.equal(finishTrip(s,t,1,400),false);
    walk(s,4);
    for(const spoof of [{type:'impossible'},{seed:t.seed+1},{stage:2},{id:12},{day:399}]){
        assert.equal(finishTrip(s,{...t,...spoof},2,400),false);
    }
    assert.equal(finishTrip(s,t,1,401),false);
    assert.equal(finishTrip(s,t,0,400),false);
    assert.equal(finishTrip(s,t,2,400,true),false);
    assert.equal(s.revision,0);
    const earned=finishTrip(s,t,2,400);
    assert.equal(earned.gain,5);
    assert.equal(earned.upgraded,true);
    assert.equal(earned.record.stage,1);
    assert.equal(earned.record.rare,false);
    assert.equal(finishTrip(s,t,2,400),false);
    assert.equal(nextTrip(s,4,399,4),null);
    assert.equal(nextTrip(s,4,400,1),null);
    assert.equal(trailRank(s).miles,5);
    validateWildlife(s.wildlife);
});
test('three skies bring different landscape effects and rare stories on a later return, even after an absence',()=>{
    for(let i=0;i<3;i++){
        const s=guest();walk(s,5);
        const visit=nextTrip(s,5,470,i);
        finishTrip(s,visit,1,470);
        const active=wildVisit(s,5,470);
        assert.equal(active.landmark,visit.type);
        if(active.landmark==='gust')assert.equal(active.lane,1);
        if(active.landmark==='flood')assert.equal(sighting(active,4600).pose,sighting({...active,landmark:undefined,slow:true},4600).pose);
        const again=nextTrip(s,5,482,i+12);
        assert.equal(again.rare,true);assert.equal(again.type,visit.type);
        assert.equal(again.stage,1);assert.equal(again.kind,visit.kind);
        assert.equal(trailName(again),fronts[visit.type].secret);
        const ret=finishTrip(s,again,2,482);
        assert.equal(ret.gain,7);
        assert.equal(ret.record.stage,2);
        const third=nextTrip(s,5,490,i);
        assert.equal(finishTrip(s,third,1,490).record.stage,3);
        assert.equal(trailRank(s).completed,1);
        validateWildlife(s.wildlife);
    }
});
test('all twelve photographs open a meaningful second route, building faster at the cost of one potential mile',()=>{
    const s={...guest(),wildlife:book()};
    walk(s,4);
    const v=nextTrip(s,4,600,0);
    const original=structuredClone(s.wildlife.album);
    const eleven=structuredClone(s);
    delete eleven.wildlife.album['fox-0'];
    assert.equal(guidedRoute(eleven,v),null);
    assert.equal(finishTrip(eleven,v,2,600,true),false);
    assert.deepEqual(guidedRoute(s,v),{bonus:true,gain:4});
    assert.equal(finishTrip(s,v,1,600,true),false);
    const guided=finishTrip(s,v,2,600,true);
    assert.equal(guided.gain,4);
    assert.equal(guided.record.stage,2);
    assert.deepEqual(s.wildlife.album,original);
    const end=nextTrip(s,4,601,1);
    assert.deepEqual(guidedRoute(s,end),{bonus:false,gain:7});
    assert.equal(finishTrip(s,end,2,601,true).gain,7);
    assert.equal(trailRank(s).completed,1);
    validateWildlife(s.wildlife);
});
test('records saturate at three stages and occupy one slot per place across many trips',()=>{
    const s={...guest(),wildlife:book()};
    for(let i=0;i<45;i++){
        const trip=forkInRoad(s,611+i,null,i);
        walk(s,trip.id);
        assert.equal(finishTrip(s,trip,2,611+i).gain,stake(trip,2));
        validateWildlife(s.wildlife);
    }
    assert.equal(trailRank(s).level,4);
    assert.ok(Object.keys(s.wildlife.weather.records).length<=12);
    assert.ok(Object.values(s.wildlife.weather.records).every(row=>row.stage<=3));
});
test('an already explored island offers rest until the next calendar day',()=>{
    const s={...guest(),zone:'town'};
    for(let i=0;i<6;i++){
        const trip=forkInRoad(s,333,null,i);
        walk(s,trip.id);
        assert.ok(finishTrip(s,trip,1,333));
    }
    assert.equal(forkInRoad(s,333,null,7),null);
    assert.ok(forkInRoad(s,334,null,7).rare);
});

