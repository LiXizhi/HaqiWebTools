import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldSkills,wildVisit,habitats,focusPose,sighting,recordWildlife} from '../js/wildlife_core.js';
import {postcardNotes} from '../js/wildlife_notes_core.js';
import {validateWildlife} from '../js/wildlife_save_core.js';
import {whaleTrail,settleWhale} from '../js/skywhale_core.js';
import {changeSong,songFrame} from '../js/whalesong_core.js';
import {nextTrip,finishTrip,forkInRoad,guidedRoute,stake} from '../js/weather_trails_core.js';
import {forecast,currents,parcel} from '../js/weather_relay_core.js';
import {beginRelay,relayMove,relaySteps} from '../js/relay_run_core.js';

function arrive(s,id){
    const {x,y}=habitats[id];s.position={x,y};
}
function photo(s,id,day,care){
    arrive(s,id);
    const v=wildVisit(s,id,day);
    const pose=focusPose(sighting(v,0,true),v.lane,false);
    assert.equal(pose,2);
    assert(recordWildlife(s,v,pose,care,day));
}
function guest(seed,full=false){
    const s={seed,zone:'camp',revision:0};
    if(full){
        for(let day=98;day<=100;day++)for(let i=0;i<4;i++)photo(s,i,day,day===100?'food':'nest');
        assert.equal(fieldSkills(s).colors,12);
    }else{
        photo(s,0,100,'nest');photo(s,3,100,'food');
    }
    const trip=forkInRoad(s,100,2,0);
    arrive(s,trip.id);
    const first=finishTrip(s,trip,1,100);
    assert(first);
    const home=whaleTrail(s,100).start;
    assert.equal(home.id,trip.id);
    assert(settleWhale(s,home,100));
    validateWildlife(s.wildlife);
    return s;
}
function answer(start,phase){
    const s=structuredClone(start);
    const {last,song}=s.wildlife.wake;
    const act=(key,hit=false)=>assert(changeSong(s,last,100,key,hit));
    if(phase==='safe')act('hush');
    else{
        arrive(s,song.to);
        const snap=hit=>{
            let ms=0;
            while(ms<7000&&songFrame(song,ms).hit!==hit)ms+=50;
            act('snap',songFrame(song,ms).hit);
        };
        snap(true);
        if(phase==='duet')act('pair');
        else{
            act('risk');
            snap(phase!=='miss');
        }
    }
    assert.equal(song.phase,phase);
    validateWildlife(s.wildlife);
    return s;
}

// Walk a valid path through the star, paying the live board costs at each tap.
function throughStar(trip){
    const {seed,type,relay}=trip;
    const board=beginRelay({...relay,seed,type});
    const queue=[board],seen=new Set();
    for(const state of queue){
        const key=[state.pos,state.energy,state.star].join('/');
        if(seen.has(key))continue;
        seen.add(key);
        for(const i of relaySteps(state)){
            const next=relayMove(state,i);
            if(next.result?.won&&next.result.star)return next.result;
            if(!next.result)queue.push(next);
        }
    }
    assert.fail('no path to the star and then the flag');
}

test('choosing a duet instead of risking it changes the next fork and unlocks a local guide before 12 colors',()=>{
    const start=guest(1),pair=answer(start,'duet'),lost=answer(start,'miss');
    const {song}=pair.wildlife.wake;
    assert.equal(fieldSkills(pair).colors,2);
    assert.deepEqual(pair.position,lost.position);
    assert.deepEqual(pair.wildlife.weather,lost.wildlife.weather);
    assert.equal(nextTrip(pair,song.to,100,0).song,undefined);
    const fork=s=>forkInRoad(s,101,2,0);
    const detour=fork(pair),usual=fork(lost);
    assert.equal(detour.id,song.to);
    assert.notEqual(usual.id,detour.id);
    assert.equal(detour.kind,song.kind);
    assert.equal(detour.variant,song.variant);
    assert.notEqual(detour.kind,wildVisit(pair,detour.id,101).kind);
    assert.equal(guidedRoute(lost,usual),null);
    assert.equal(guidedRoute(pair,nextTrip(pair,song.from,101,0)),null);
    const route=guidedRoute(pair,detour);
    assert.equal(route.gain,stake(detour,2)-1);
    assert.equal(route.bonus,true);
    const snapshot=structuredClone(lost);
    assert.equal(finishTrip(lost,detour,2,101,true),false);
    assert.deepEqual(lost,snapshot);
    arrive(pair,detour.id);
    const delivery=forecast(pair,detour,'guide');
    const reward=finishTrip(pair,detour,2,101,true);
    assert.equal(reward.gain,route.gain);
    assert.equal(reward.record.stage,2);
    assert.equal(reward.to,delivery.id);
    assert.equal(parcel(currents(pair)[reward.to]),delivery.cargo);
    assert.equal(finishTrip(pair,detour,2,101,true),false);
    validateWildlife(pair.wildlife);
});

test('a singing guide leaves the arriving parcel and valley intact, then passes its star to a new egg',()=>{
    // Here the reply and the seed carried by the water wheel meet at the west tent.
    const start=guest(19),s=answer(start,'duet'),other=answer(start,'miss');
    const t=forkInRoad(s,101,2,0),plain=forkInRoad(other,101,2,0);
    assert.equal(t.id,s.wildlife.wake.song.to);
    assert.equal(t.relay.mode,'bank');
    assert.equal(t.relay.from,s.wildlife.wake.song.from);
    assert.equal(t.id,plain.id);
    assert.equal(t.seed,plain.seed);
    assert.equal(t.type,plain.type);
    assert.deepEqual(t.relay,plain.relay);
    assert.notEqual(t.kind,plain.kind);
    assert.equal(guidedRoute(other,plain),null);
    const result=throughStar(t);
    const prediction=forecast(s,t,'guide');
    arrive(s,t.id);
    const reward=finishTrip(s,t,2,101,true,result.star);
    assert.equal(reward.to,prediction.id);
    assert.equal(reward.gain,stake(t,2)+2-1);
    assert.equal(reward.record.relay.star,true);
    assert.equal(currents(s)[t.id],undefined);
    assert.equal(nextTrip(s,reward.to,101,1).relay,null);
    const onward=nextTrip(s,reward.to,102,1);
    assert.equal(onward.relay.mode,'guide');
    assert.equal(onward.relay.bright,true);
    assert.equal(onward.relay.hops,2);
    assert.equal(onward.relay.root,t.relay.from);
    assert.equal(onward.relay.fromType,t.type);
    assert.equal(parcel(onward.relay),prediction.cargo);
    const v=wildVisit(s,t.id,101);
    assert.equal(v.echo,t.relay.fromType);
    assert.equal(v.landmark,t.type);
    assert.equal(v.song.kind,t.kind);
    validateWildlife(s.wildlife);
});

test('with all coats found the same guided fork carries the egg away from fruit, keeping the two other forecasts',()=>{
    const start=guest(4,true),duet=answer(start,'duet'),lost=answer(start,'miss');
    const a=forkInRoad(duet,101,2,0),b=forkInRoad(lost,101,2,0);
    assert.equal(a.id,b.id);
    assert.equal(a.seed,b.seed);
    for(const mode of ['bank','deep'])assert.deepEqual(forecast(duet,a,mode),forecast(lost,b,mode));
    const target=forecast(duet,a,'guide'),prior=forecast(lost,b,'guide');
    assert.equal(lost.wildlife.sites[prior.id].care,'food');
    assert.notEqual(duet.wildlife.sites[target.id]?.care,'food');
    for(const [s,t,f] of [[duet,a,target],[lost,b,prior]]){
        assert(guidedRoute(s,t));
        arrive(s,t.id);
        assert.equal(finishTrip(s,t,2,101,true).to,f.id);
        assert.equal(parcel(nextTrip(s,f.id,102,1).relay),f.cargo);
        validateWildlife(s.wildlife);
    }
});

test('song affects the local photo without replacing the animal, even after a new whale settles that day',()=>{
    for(const seed of [1,4,6,13]){
        const original=guest(seed),s=answer(original,'chorus'),quiet=answer(original,'miss');
        const {song}=s.wildlife.wake;
        const next=whaleTrail(s,101).start;
        arrive(s,next.id);
        assert(settleWhale(s,next,101));
        const v=wildVisit(s,song.to,101),plain=wildVisit(quiet,song.to,101);
        assert.deepEqual(v.song,song);
        assert.equal(v.kind,plain.kind);
        assert.equal(v.variant,plain.variant);
        assert.equal(v.landmark,undefined);
        assert.equal(v.echo,undefined);
        assert.equal(plain.song,undefined);
        assert.match(postcardNotes(v)[0][1],/trio/);
        assert.match(postcardNotes(v)[1][1],/singing/);
        if(seed===1||seed===13){
            // A windmill or a singing hare brings the visitor to the center.
            assert.notEqual(plain.lane,1);
            assert.equal(v.lane,1);
        }else{
            // A singing turtle or a water wheel extends the close-up by 1.4 s.
            const lens=(x,t)=>focusPose(sighting(x,t),x.lane,false);
            const end=x=>{for(let t=3000;t<8000;t++)if(lens(x,t)===2&&lens(x,t+1)!==2)return t;};
            const last=end(plain);
            assert.equal(end(v),last+1400);
            assert.notEqual(lens(plain,last+1),2);
            assert.equal(lens(v,last+1),2);
        }
        photo(s,song.to,101,'food');
        assert.equal(s.wildlife.sites[song.to].kind,plain.kind);
        assert.equal(wildVisit(s,song.to,102).song,undefined);
        validateWildlife(s.wildlife);
    }
});
