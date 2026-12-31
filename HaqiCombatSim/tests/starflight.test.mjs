import test from 'node:test';
import assert from 'node:assert/strict';
import {hashSeed} from '../js/rng_core.js';
import {sails} from '../js/ray_core.js';
import {roamPlaces} from '../js/roam_places_core.js';
import {starChart,flightPoint,flightState,catchStar,rememberRays,returningRay,validFlight,validHomes} from '../js/starflight_core.js';

const ray={day:43,id:3,sail:'call',depth:1,source:'water'};
const old={lantern:ray};
const sample={id:4,seed:55,moves:[]};
test('old rays may return after other discoveries, but only from an actual rescue on this island',()=>{
    const book=structuredClone(old);
    assert.equal(returningRay(book,sample,43),null);
    assert.equal(returningRay(book,{...sample,id:13},46),null);
    assert.equal(returningRay(book,{...sample,moves:['pick']},44),null);
    const f=returningRay(book,sample,44);
    assert.deepEqual(f,{home:3,mirror:3,sail:'call',depth:1,source:'water',origin:4,lit:false});
    assert(validFlight(f,4));
    assert.deepEqual(old,book);
    for(const bad of [{home:-1},{origin:2},{mirror:1},{lit:1},{sail:'other'},{key:2},{depth:0},{mirror:15,lit:true}]){
        assert(!validFlight({...f,...bad},4));
    }
    rememberRays(book,null);
    assert(validHomes(book.rayHomes));
    delete book.lantern;
    assert.deepEqual(returningRay(book,sample,50),f);
    for(let day=50;day<68;day++)rememberRays(book,{...ray,sail:sails[day%3],day,id:day%12});
    const homes=structuredClone(book.rayHomes);
    assert.equal(homes.length,3);
    assert(validHomes(homes));
    rememberRays(book,{...ray,day:69,flight:'crown'});
    assert.deepEqual(book.rayHomes,homes);
    assert(!validHomes([...homes,ray]));
    assert(!validHomes([ray,ray]));
    assert(!validHomes([{...ray,score:5}]));
    const next={day:70,id:9,source:'seed',depth:2};
    book.keepsake=next;
    assert.equal(returningRay(book,sample,70).lit,false);
    const r=returningRay(book,sample,71);
    assert(r.lit&&r.mirror===9&&r.depth===2&&r.source==='seed');
    assert.equal(returningRay(book,sample,45),null);
});
test('actual winds and landings depend on the saved reflection, with no extra light on an en-route miss',()=>{
    const make=source=>returningRay({...old,keepsake:{day:46,id:2,depth:2,source}},sample,47);
    const sea=starChart(55,make('water')),trees=starChart(55,make('seed'));
    assert(sea.wind<0&&trees.wind>0&&sea.early&&trees.early);
    assert.notDeepEqual(sea.targets,trees.targets);
    for(const key of ['s0.1','s1000','s-44','g-1','s03',undefined,[],{},null,13,'land','g1\n']){
        assert.equal(flightState(55,make('seed'),[key]),null);
    }
    const noLight=returningRay(old,sample,47);
    assert.equal(flightState(55,noLight,['g50']),null);
    const empty=Array.from({length:101},(_,i)=>i).find(i=>!catchStar(sea,i));
    assert.equal(flightState(55,make('water'),['s'+empty]).outcome,'miss');
    assert.equal(flightState(55,make('water'),['s'+empty,'land']),null);
});
test('a kept sky or two successive sky discoveries scatter stars, never in mid-flight',()=>{
    const sky={...ray,day:47,flight:'moon'};
    const book={...old,rayHomes:[ray],keepsake:sky};
    const first=returningRay(book,sample,48);
    assert.equal(first.trail,'moon');
    assert(validFlight(first,4));
    assert(!validFlight({...first,trail:'fog'},4));
    const swells=starChart(77,first);
    assert(swells.early&&swells.wind>0);
    book.keepsake=ray;
    book.lantern=sky;
    assert(!returningRay(book,sample,48).trail);
    book.lanternEcho={...sky,day:46,flight:'rain'};
    assert.equal(returningRay(book,sample,48).trail,'moon');
    book.lantern={...sky,flight:'crown'};
    const whale=returningRay(book,sample,48);
    assert.equal(whale.trail,'crown');
    assert(starChart(77,whale).wind>0&&starChart(77,whale,'moon').wind<0);
    book.lantern={...sky,flight:'rain'};
    assert(starChart(77,returningRay(book,sample,48)).wind<0);
    assert.deepEqual(starChart(77,first),swells);
    let solved=0;
    for(let j=1;j<=300;j++){
        const b=starChart(j,first),[near,far]=b.targets;
        if(catchStar(b,near.y>far.y?20:80)?.name==='rain')solved++;
    }
    assert(solved<240,'the two fixed angles should no longer solve every return');
});
test('every generated destination is touch-reachable, with the shot, bank and follow-up replayable',()=>{
    for(let n=0;n<2880;n++){
        const zone=n%2?'camp':'town',base=zone==='camp'?0:12;
        const v={origin:base,home:base+n%3,mirror:base+n%5,sail:sails[n%3],lit:true,
            depth:1+Math.floor(n/2)%2,source:n%8<4?'water':'seed'};
        if(n>=720)v.trail=['rain','moon','crown'][Math.floor(n/720)-1];
        const seed=hashSeed('drift/'+n);
        const first=starChart(seed,v);
        const angles=(board,key)=>Array.from({length:101},(_,i)=>i).filter(i=>catchStar(board,i)?.name===key);
        const unique=new Set();
        for(const star of first.targets){
            const a=angles(first,star.name);
            assert(a.length>=14);
            unique.add(star.id);
            const aim=a[Math.floor(a.length/2)];
            const firstAction='s'+aim;
            const live=flightState(seed,v,[firstAction]);
            assert.deepEqual(live,{outcome:null,star,lit:true});
            assert.deepEqual(flightState(seed,v,[firstAction,'land']),{outcome:'flight',star,lit:true});
            const board=starChart(seed,v,star.name);
            const end=board.targets[0];
            const b=angles(board,'crown');
            assert(b.length>=14);
            for(const q of [star,end]){
                assert(q.y>=q.radius&&q.y<=190-q.radius,'target inside canvas '+JSON.stringify(q));
                assert.equal(roamPlaces[q.id].zone,zone);
                assert.equal(roamPlaces[q.lead].zone,zone);
                assert(![q.lead,v.home,v.origin,v.mirror].includes(q.id));
            }
            assert.equal(end.lead,star.id);
            assert(!unique.has(end.id));
            const key='g'+b[0];
            assert.equal(flightState(seed,v,['g'+aim,key]),null);
            assert.deepEqual(flightState(seed,v,[firstAction,key]),{outcome:'flight',star:end,lit:false});
            const pt=flightPoint(board,b[0],end.t);
            assert(Math.abs(pt.y-end.y)<=end.radius);
        }
        assert.equal(unique.size,2);
    }
});
