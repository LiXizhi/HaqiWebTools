import test from 'node:test';
import assert from 'node:assert/strict';
import {createAdventure,parseSave} from '../js/adventure_core.js';
import {splitRoleSave,joinRoleSave} from '../js/adventure_storage_core.js';
import {readFileSync} from 'node:fs';
import {habitats,wildVisit,wildlife} from '../js/wildlife_core.js';
import {validateWildlife} from '../js/wildlife_save_core.js';
import {nextTrip,finishTrip,forkInRoad,trailName,trailWords,stake} from '../js/weather_trails_core.js';
import {currents,forecast,parcel,relayKey,relayQuestion} from '../js/weather_relay_core.js';
const content=JSON.parse(readFileSync(new URL('../data/adventure/chapter.json',import.meta.url)));
const fresh=(seed=164)=>({...createAdventure(content),seed,zone:'camp',wildlife:{sites:{},buddy:'',
    album:Object.fromEntries(Object.keys(wildlife).flatMap(k=>[0,1,2].map(v=>[k+'-'+v,{day:4,id:0,pose:2}])))}});
function walk(s,id){const {x,y}=habitats[id];s.position={x,y};}
function complete(s,t,d=1,guide=false,star=false){
    walk(s,t.id);
    const receipt=finishTrip(s,t,d,t.day,guide,star);
    assert.ok(receipt);
    validateWildlife(s.wildlife);
    return receipt;
}

test('a single choice forecasts three real places, each waits until the next day, even when the sender changes',()=>{
    for(let seed=0;seed<60;seed++){
        const s=fresh(seed),trip=nextTrip(s,1,456,6);
        const paths=new Set();
        for(const mode of ['bank','deep','guide']){
            const prediction=forecast(s,trip,mode),branch=structuredClone(s);
            const {to}=complete(branch,trip,mode==='bank'?1:2,mode==='guide');
            assert.equal(prediction.id,to);assert.notEqual(to,1);assert.ok(to<12);
            assert.equal(nextTrip(branch,to,456,1).relay,null);
            const old=structuredClone(currents(branch)[to]);
            assert.equal(old.mode,mode);assert.equal(prediction.cargo,parcel(old));
            complete(branch,nextTrip(branch,1,457,2),1);
            assert.deepEqual(currents(branch)[to],old);
            const next=nextTrip(branch,to,460,3);
            assert.deepEqual(next.relay,{...old,star:false});
            assert.equal(next.seed,nextTrip(branch,to,460,49).seed);
            assert.equal(next.type,nextTrip(branch,to,460,1).type);
            paths.add(to);
        }
        assert.equal(paths.size,3);assert.equal(s.wildlife.weather,undefined);
    }
});
test('failure, wrong date, replay and distance cannot consume a current, star crosses three days, sources keep their powers',()=>{
    const s=fresh(),first=nextTrip(s,3,822,3),a=complete(s,first,2);
    const second=nextTrip(s,a.to,823,0),before=structuredClone(s);
    assert.equal(finishTrip(s,second,1,823,false,true),false);
    assert.deepEqual(s,before);
    walk(s,second.id);
    assert.equal(finishTrip(s,second,1,822,false,true),false);
    const b=complete(s,second,1,false,true);
    assert.equal(b.gain,stake(second,1)+2);
    assert.equal(finishTrip(s,second,1,823,false,true),false);
    assert.equal(currents(s)[a.to],undefined);
    const third=nextTrip(s,b.to,824,0);
    assert.equal(third.relay.bright,true);
    assert.equal(third.relay.root,3);
    assert.equal(third.relay.hops,2);
    assert.equal(third.relay.from,a.to);
    const c=complete(s,third,2,true);
    assert.equal(currents(s)[c.to].hops,3);
    assert.equal(currents(s)[c.to].mode,'guide');
    assert.equal(wildVisit(s,a.to,825).echo,first.type);
    assert.equal(wildVisit(s,b.to,825).echo,second.type);
    const weather=s.wildlife.weather;
    const kept=weather.keepsakes[relayKey(b.record)];
    assert.equal(kept.id,a.to);assert.equal(kept.relay.star,true);
    const parts=JSON.parse(JSON.stringify(splitRoleSave(s)));
    const merged=joinRoleSave(parts.state,parts,content);
    assert.deepEqual(merged.wildlife,s.wildlife);
    const copy=parseSave(JSON.stringify(s),content);
    assert.deepEqual(copy.wildlife,s.wildlife);
});
test('all 27 illustrated discoveries can be collected without a different island or a second account',()=>{
    const titles=new Set(),keys=new Set();
    for(let seed=1;seed<=140;seed++){
        const s=fresh(seed),r=nextTrip(s,4,450,seed%3);
        const a=complete(s,r,seed%3?2:1,seed%3===2);
        const t=nextTrip(s,a.to,451,4);
        titles.add(trailName(t));keys.add(relayKey(t));
        assert.ok(trailWords(t)[1].length>12);assert.match(relayQuestion(t)[1],/\?$/);
    }
    assert.equal(titles.size,27);assert.equal(keys.size,27);
});
test('legacy saves infer one trip per sender from depth without mutating until a successful handoff',()=>{
    const s=fresh();
    complete(s,nextTrip(s,2,932,4),2);
    delete s.wildlife.weather.streams;
    const old=structuredClone(s),map=currents(s);
    assert.deepEqual(s,old);assert.deepEqual(currents(s),map);
    const id=+Object.keys(map)[0];
    const t=nextTrip(s,id,938,6);
    assert.equal(t.relay.mode,'deep');
    complete(s,t);
    assert.equal(currents(s)[id],undefined);
    assert.equal(nextTrip(s,id,939,6).relay,null);
});
test('bounded history survives revisits, islands stay isolated and completed discoveries stay readable',()=>{
    const s=fresh();
    const known=new Map();
    for(let d=50;d<120;d++){
        s.zone=d%2?'town':'camp';walk(s,d%2?12:3);
        for(let i=0;i<5;i++){
            const trip=forkInRoad(s,d,null,i);
            if(!trip)break;
            if(trip.relay)assert.equal(habitats[trip.relay.from].zone,s.zone);
            const {record,to}=complete(s,trip,i%3===0?1:2,i%3===2,!!trip.relay&&i%2===0);
            if(to!=null)assert.equal(habitats[to].zone,s.zone);
            if(record.relay){
                const k=relayKey(record);
                if(!known.has(k)||record.relay.star&&!known.get(k).relay.star)known.set(k,{...record,id:trip.id});
            }
        }
    }
    assert.ok(known.size>=15);
    assert.deepEqual(s.wildlife.weather.keepsakes,Object.fromEntries(known));
    assert.ok(Object.keys(currents(s)).length<=22);
});
test('invalid paths, foreign zones, fake stars, hidden fields and impossible album keys are rejected',()=>{
    const s=fresh(),r=nextTrip(s,5,350,3);
    walk(s,5);
    assert.equal(finishTrip(s,r,1,350,false,true),false);
    const a=complete(s,r,2);
    const t=nextTrip(s,a.to,351,0);
    const b=complete(s,t,2,true,true);
    const alter=mutate=>{
        const w=structuredClone(s.wildlife);
        mutate(w.weather,w.weather.streams[b.to],w.weather.records[t.id].relay);
        assert.throws(()=>validateWildlife(w),/野外|远方/);
    };
    for(const bad of [{day:360},{root:14},{hops:0},{from:b.to},{star:false},{bright:1},{fromType:'summer'},{mode:'other'}])
        alter((w,row)=>Object.assign(row,bad));
    alter((w,row,r)=>r.star='true');
    alter(w=>w.keepsakes.other=Object.values(w.keepsakes)[0]);
    alter(w=>w.streams['01']={...w.streams[b.to]});
    alter(w=>w.records[t.id].relay.day=t.day);
    alter(w=>{w.streams={};w.records={};});
});

test('all island sites revisited daily still offer three genuine destinations for incoming finds',()=>{
    const s=fresh(1);s.zone='town';
    let received=0;
    for(let day=20815;day<20845;day++){
        for(let i=0;i<6;i++){
            const t=nextTrip(s,12+i,day,i);
            if(t.relay){
                const targets=['bank','deep','guide'].map(mode=>forecast(s,t,mode).id);
                assert.equal(new Set(targets).size,3);
                received++;
            }
            complete(s,t);
        }
        assert.equal(Object.keys(currents(s)).length,3);
    }
    assert.equal(received,87);
});

test('only completed landmarks may change form, without changing gifts in transit or prior prints',()=>{
    const s=fresh(),first=nextTrip(s,1,430,0);
    complete(s,first,2,true);
    const second=nextTrip(s,1,431,1);
    const form=first.type==='flood'?'gust':'flood';
    assert.equal(nextTrip(s,1,431,1,form).type,first.type);
    complete(s,second);
    const a=structuredClone(currents(s));
    const third=nextTrip(s,1,432,2,form);
    assert.equal(third.type,form);
    assert.equal(s.wildlife.weather.records[1].type,first.type);
    const b=complete(s,third);
    assert.equal(b.record.stage,3);
    assert.equal(currents(s)[b.to].fromType,form);
    for(const id of Object.keys(a))assert.deepEqual(currents(s)[id],a[id]);
    const old=complete(s,nextTrip(s,+Object.keys(a)[0],433,4));
    assert.equal(old.record.relay.fromType,first.type);
});
