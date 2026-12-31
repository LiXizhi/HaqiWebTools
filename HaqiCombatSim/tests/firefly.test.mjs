import test from 'node:test';
import assert from 'node:assert/strict';
import {hashSeed} from '../js/rng_core.js';
import {roamPlaces as places} from '../js/roam_places_core.js';
import {sowStar,starPath,wakeBoard,stepStar} from '../js/starwake_core.js';
import {flowerAt,gatherDew,pathPoint,pollenMap,visitor,traceFlight,steer,validFirefly} from '../js/firefly_core.js';

import {wildVisit,recordWildlife,sighting} from '../js/wildlife_core.js';

const copy=o=>JSON.parse(JSON.stringify(o));
function arrive(s,id){
    const {x,y}=places[id];
    s.position={x,y};
}
function collect(s,day,sky='rain',goal='safe'){
    const id=s.zone==='camp'?0:12;
    sowStar(s.wildlife,{id,lead:id+1,day:day-1,kind:'hare',sky:'gust',sail:'foam',flight:sky},true);
    const a=starPath(s,day);
    function walk(moves){
        const board=wakeBoard(a,moves);
        if(board.status===goal)return {board,moves};
        for(const next of board.open){
            const way=walk(moves.concat(next));
            if(way)return way;
        }
    }
    const {board,moves}=walk([]);
    if(goal==='safe')moves.push('settle');
    arrive(s,a.id);
    for(const m of moves)assert(stepStar(s,day,starPath(s,day),m));
    return board;
}
function start(zone='camp',sky='rain',goal='safe'){
    const s={zone,revision:2,seed:11,wildlife:{sites:{},album:{},buddy:'',weather:{records:{}}}};
    const b=collect(s,55,sky,goal);
    return {s,b};
}
function route(m,flower=0,safe=true){
    for(let a=0;a<5;a++)for(let b=0;b<5;b++){
        const k=[a,m.rows[flower],b];
        if(traceFlight(m,k).ok===safe)return k;
    }
    throw Error('no path');
}
function rest(s,day,flower=0){
    const v=visitor(s,day);
    arrive(s,v.id);
    const knots=route(pollenMap(v),flower);
    assert.deepEqual(steer(s,day,v,'carry',knots),{outcome:'rest'});
    assert(!steer(s,day,v,'carry',knots));
    assert(validFirefly(s.wildlife.firefly));
    s.wildlife=copy(s.wildlife);
    return visitor(s,day);
}

test('only the lamp left behind comes back, on its own island, after a night',()=>{
    for(const zone of ['camp','town'])for(const sky of ['rain','moon']){
        const {s,b}=start(zone,sky);
        const before=copy(s);
        assert(!visitor(s,55));
        assert(!visitor({...s,zone:zone==='camp'?'town':'camp'},56));
        const v=visitor(s,56);
        const gold=b.gems[0]===b.blue;
        assert.equal(v.id,gold?b.goldSite:b.blueSite);
        assert.equal(v.color,gold?'gold':'blue');
        assert.equal(v.origin,s.wildlife.starwake.view.id);
        assert(!v.legacy);
        assert.deepEqual(visitor(s,79),v);
        assert.deepEqual(before,s);
        assert(!visitor(start(zone,sky,'rare').s,57));
    }
});

test('older single landings leave a single inferred trail, even across reloads',()=>{
    const {s}=start();
    delete s.wildlife.firefly;
    const v=visitor(s,57);
    assert(v.legacy);
    assert.deepEqual(v,visitor(copy(s),58));
    assert(!s.wildlife.firefly);
    const a=rest(s,59,1);
    assert.equal(a.picked,1);
    assert.deepEqual(visitor(s,60),a);
    const result=steer(s,60,a,'plant');
    assert.equal(result.outcome,'garden');
    assert.equal(result.view.id,pollenMap(v).targets[1].id);
    assert(!visitor(copy(s),61));
    assert(validFirefly(s.wildlife.firefly));
});

test('a blocked preview, malformed thread, stale choice or wrong position never costs a turn',()=>{
    const {s}=start();
    const v=visitor(s,56),m=pollenMap(v),k=route(m);
    arrive(s,v.id);
    s.position.x+=87;
    assert(!steer(s,56,v,'carry',k));
    arrive(s,v.id);
    const before=copy(s);
    for(const bad of [[],[0,2],[0,1,4,1],['1',2,3],[0,1,-1],[3.5,1,1],[NaN,2,2],[3,5,1],null,{},new Array(3)]){
        assert.equal(traceFlight(m,bad),null);
        assert(!steer(s,56,v,'carry',bad));
    }
    for(const patch of [{id:-1},{guard:true},{seed:-1},{picked:1}])assert(!steer(s,56,{...v,...patch},'carry',k));
    for(const act of ['plant','gust','try',''])assert(!steer(s,56,v,act,k));
    assert(!steer(s,56,v,'carry',route(m,1,false)));
    assert.deepEqual(before,s);
});
test('shelter grants one photo reward tomorrow, an exposed sea spreads to two places',()=>{
    const {s}=start();
    const a=rest(s,56);
    const island=copy(s);
    const {view}=steer(s,56,a,'plant');
    assert(!flowerAt(s.wildlife,view.lead,56));
    assert(!flowerAt(s.wildlife,view.id,57));
    assert(!gatherDew(s.wildlife,view.lead,56));
    assert.equal(flowerAt(s.wildlife,view.lead,57).bloom,view.bloom);
    for(const i of [0,1]){
        const other=copy(island);
        const map=pollenMap(a,true);
        const r=steer(other,57,a,'gust',route(map,i));
        assert.equal(r.outcome,'sea');
        assert.equal(r.view.id,map.targets[i].id);
        assert.equal(r.view.deep,true);
        for(const id of [r.view.id,r.view.lead]){
            assert.equal(flowerAt(other.wildlife,id,58).bloom,r.view.bloom);
            assert(!gatherDew(other.wildlife,id,58));
        }
        assert(validFirefly(other.wildlife.firefly));
        assert(!steer(other,57,a,'plant'));
    }
    assert(gatherDew(s.wildlife,view.lead,57));
    assert(!gatherDew(s.wildlife,view.lead,58));
});
test('a real miss spends the trail once, preserves the old postcard or uses a single local drop',()=>{
    const {s}=start();
    const r=steer(s,56,rest(s,56),'plant');
    s.wildlife.keepsake={day:32,id:2};
    collect(s,58,'moon');
    const before=copy(s);
    const a=rest(s,59,1),knots=route(pollenMap(a,true),0,false);
    assert.equal(steer(s,59,a,'gust',knots).outcome,'lost');
    assert.deepEqual(s.wildlife.firefly.view,r.view);
    assert.deepEqual(s.wildlife.keepsake,before.wildlife.keepsake);
    assert(!visitor(s,71));
    assert(gatherDew(before.wildlife,r.view.lead,59));
    const b=rest(before,59,1);
    assert(b.guard);
    assert(!steer(before,59,a,'gust',knots));
    const rescued=steer(before,59,b,'gust',knots);
    assert.equal(rescued.outcome,'saved');
    assert.equal(rescued.view.id,pollenMap(b).targets[1].id);
    assert(!rescued.view.deep);
    assert.deepEqual(before.wildlife.firefly.dew,[]);
    assert(!steer(before,59,b,'plant'));
    assert(validFirefly(before.wildlife.firefly));
});
test('a half-finished journey survives other islands and later landings, without unlimited stockpiling',()=>{
    const {s}=start();
    const a=rest(s,56);
    s.zone='town';
    collect(s,57);
    const other=rest(s,58);
    for(let i=0;i<8;i++){
        s.zone=i%2?'town':'camp';
        collect(s,59+i,i%3?'moon':'rain');
        assert(validFirefly(s.wildlife.firefly));
        assert.deepEqual(visitor(s,71),s.zone==='town'?other:a);
    }
    const waiting=s.wildlife.firefly.trails;
    assert(waiting.length<=6);
    for(const v of [a,other]){
        const same=waiting.find(t=>t.color===v.color&&places[t.id].zone===places[v.id].zone&&t.picked===null);
        assert(same&&same.seed!==v.seed);
        const bad=copy(s.wildlife.firefly);
        bad.trails[waiting.indexOf(same)].picked=1;
        assert(!validFirefly(bad));
    }
    for(const v of [a,other]){
        s.zone=places[v.id].zone;
        arrive(s,v.id);
        assert(steer(s,72,v,'plant'));
        assert(validFirefly(s.wildlife.firefly));
    }
    const f=s.wildlife.firefly;
    for(const edit of [z=>z.view.lead=z.view.id,z=>z.view.day++,z=>z.view.sky='crown',z=>z.dew.push('camp','camp'),
        z=>z.extra=5,z=>z.flowers[99]={bloom:'bell',day:1,taken:false},z=>z.flowers[z.view.lead].taken=1,
        z=>z.trails.push(null),z=>z.view.bloom='fake',z=>z.view.deep=1]){
        const bad=copy(f);edit(bad);
        assert(!validFirefly(bad));
    }
});
test('both blooms are reachable and the displayed path fits the chosen knots on both islands',()=>{
    for(const zone of ['town','camp'])for(const color of ['gold','blue']){
        const {s}=start(zone);
        for(let i=0;i<50;i++){
            const v={...visitor(s,56),seed:hashSeed([zone,color,i].join('/')),color,
                kind:['bird','hare','turtle','fox'][i%4],tint:['gust','flood','glow'][i%3]};
            for(const picked of [null,0,1]){
                const m=pollenMap({...v,picked},picked!==null);
                assert.equal(new Set([v.origin,v.id,...m.targets.flatMap(t=>[t.id,t.lead])]).size,6);
                for(const [j,t] of m.targets.entries()){
                    assert.equal(places[t.id].zone,zone);
                    assert.equal(places[t.lead].zone,zone);
                    const k=route(m,j);
                    assert.deepEqual(pathPoint(m,k,2),{x:160,y:27+42*t.row});
                    assert.deepEqual(traceFlight(m,k),{picked:j,hit:null,ok:true});
                }
            }
        }
    }
});

test('photo and care gather the dew, a full flask leaves it intact and a second visit can claim it',()=>{
    const {s}=start();
    const {view}=steer(s,56,rest(s,56),'plant');
    const id=view.lead,b=s.wildlife;
    b.firefly.dew.push(s.zone);
    const first=wildVisit(s,id,57);
    assert(first.full);
    assert(!recordWildlife(s,first,1,'nest',57).dew);
    assert(!flowerAt(b,id,57).taken);
    b.firefly.dew=[];
    const second=wildVisit(s,id,58);
    assert(recordWildlife(s,second,1,'food',58).dew);
    assert(!recordWildlife(s,second,2,'food',58).dew);
    assert.deepEqual(b.firefly.dew,['camp']);
    assert(flowerAt(b,id,58).taken);
    assert(validFirefly(b.firefly));
    const flower=b.firefly.flowers[id];
    flower.bloom='fan';
    assert.equal(wildVisit(s,id,59).lane,1);
    const bird={kind:'bird',flip:0,lane:1};
    assert.equal(sighting(bird,3470).pose,1);
    assert.equal(sighting({...bird,flower:{bloom:'bell'}},3470).pose,2);
});

