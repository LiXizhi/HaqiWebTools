import test from 'node:test';
import assert from 'node:assert/strict';
import {roamPlaces as places} from '../js/roam_places_core.js';
import {validWhale,whaleTrail,whaleWays,settleWhale,afterFlight,startFlight,steer,fly} from '../js/skywhale_core.js';
import {validateWildlife} from '../js/wildlife_save_core.js';

function world(seed=1,id=0){
    const p=places[id],record={day:99,type:'gust',rare:true,kind:'hare',variant:1,seed:12,stage:3,depth:2};
    return {seed,zone:p.zone,position:{x:p.x,y:p.y},revision:8,
        wildlife:{buddy:'',album:{},sites:{},weather:{miles:410,records:{[id]:record}}}};
}
function finish(way,takeFish){
    let flight=startFlight(way);
    for(let i=0;i<way.gates.length;i++){
        const g=flight.way.gates[i];
        assert.equal(flight.done,false);
        flight=steer(flight,takeFish&&g.fish!=null?g.fish:g.lane);
        while(!flight.done&&flight.step===i)flight=fly(flight,83);
    }
    assert.equal(flight.misses,0);
    return flight;
}
test('no quota or additional collection, same-day second photo lets a young journal meet a whale',()=>{
    const save=world();
    assert.equal(whaleTrail(save,99),null);
    save.wildlife.sites={0:{day:99,kind:'hare',variant:1,pose:2,care:'nest'},
        2:{day:99,kind:'fox',variant:0,pose:2,care:'food'}};
    save.wildlife.album={'hare-1':{day:99,id:0,pose:2},'fox-0':{day:99,id:2,pose:2}};
    assert.equal(whaleTrail(save,99).start.trait,'nest');
    const before=structuredClone(save.wildlife.weather);
    const first=whaleTrail(save,100);
    assert.equal(settleWhale(save,first.start,100),true);
    assert.deepEqual(save.wildlife.weather,before);
    assert.equal(whaleTrail(save,100),null);
    assert.equal(settleWhale(save,first.start,100),false);
    assert.equal(save.revision,9);
    const later=whaleTrail(save,148);
    assert.equal(later.old.id,first.start.id);
    assert.equal(later.start.streak,2);
});
test('same full landmark, food and shelter have separate advantages',()=>{
    const a=world(),b=world();
    a.wildlife.sites[0]={care:'nest'};b.wildlife.sites[0]={care:'food'};
    const x=whaleTrail(a,100),y=whaleTrail(b,100);
    const choices=whaleWays(a,x,x.start),other=whaleWays(b,y,y.start);
    assert.deepEqual(choices,whaleWays(a,whaleTrail(a,100),x.start));
    assert.equal(choices[1].shield,other[1].shield+1);
    assert.ok(other.every(r=>r.preview));
    assert.ok(!choices.some(r=>r.preview));
    assert.notEqual(x.start.seed,y.start.seed);
});
test('a gold gate goes somewhere unadvertised, even a second blue crossing preserves that memory',()=>{
    const s=world(),t=whaleTrail(s,102);
    const [calm,wild]=whaleWays(s,t,t.start);
    const at2=afterFlight(s,t,t.start,finish(calm,true));
    assert.equal(at2.id,calm.fish);
    assert.notEqual(at2.id,wild.id);
    assert.equal(at2.bond,2);
    const second=whaleWays(s,t,at2)[1];
    const at3=afterFlight(s,t,at2,finish(second,false));
    assert.equal(at3.fish,true);assert.equal(at3.via,at2.id);
    assert.equal(at3.bond,3);
    assert.deepEqual(whaleWays(s,t,at3),[]);
    assert.equal(settleWhale(s,at3,102),false);
    s.position=places[at3.id];
    assert.equal(settleWhale(s,at3,101),false);
    assert.equal(settleWhale(s,at3,102),true);
    const saved=JSON.parse(JSON.stringify(s));
    validateWildlife(saved.wildlife);
    const next=whaleTrail(saved,103);
    assert.equal(next.start.id,at3.id);
    assert.equal(next.start.sky,at3.sky);
    assert.ok(whaleWays(saved,next,next.start).every(r=>r.preview));
});
test('a loss on leg two returns to the original address and leaves no false fish claim',()=>{
    const s=world(),t=whaleTrail(s,100);
    const w=whaleWays(s,t,t.start)[0],r=afterFlight(s,t,t.start,finish(w,true));
    const second=whaleWays(s,t,r)[1];
    const failed=afterFlight(s,t,r,fly(startFlight(second),30000));
    assert.deepEqual(failed,{...t.start,style:'lost'});
    assert.equal(settleWhale(s,failed,100),true);
    const next=whaleTrail(s,101);
    assert.equal(whaleWays(s,next,next.start)[1].shield,1);
});
test('two islands, blue and gold routes are reachable but no auto-clear while the player looks away',()=>{
    for(const id of [0,12])for(let seed=1;seed<=128;seed++){
        const s=world(seed,id);
        s.wildlife.sites[id]={care:'nest'};
        const trail=whaleTrail(s,100);
        trail.old={...trail.start,day:99};
        let r=trail.start;
        for(let k=0;k<2;k++){
            const ways=whaleWays(s,trail,r);
            assert.equal(new Set([r.id,ways[0].id,ways[1].id,ways[0].fish]).size,4);
            for(const w of ways){
                assert.ok(w.gates.some((g,i)=>g.fish!==null&&i!==0&&i<w.gates.length-1&&g.lane!==g.fish));
                for(let lane=0;lane<3;lane++){
                    let held=startFlight(w);
                    while(!held.done){
                        held=steer(held,lane);
                        held=fly(held,(held.way.gates[held.step].at-held.ms)/(held.fish?1.2:1)+1);
                    }
                    assert.equal(afterFlight(s,trail,r,held).style,'lost');
                }
                const auto=fly(startFlight(w),30000);
                assert.equal(afterFlight(s,trail,r,auto).style,'lost');
                assert.equal(afterFlight(s,trail,r,startFlight(w)),null);
                for(const fish of [false,true]){
                    const result=afterFlight(s,trail,r,finish(w,fish));
                    assert(validWhale(result));assert.equal(result.id,fish?w.fish:w.id);
                    assert.equal(places[result.id].zone,s.zone);
                }
            }
            r=afterFlight(s,trail,r,finish(ways[0],true));
        }
    }
});
test('steering is deliberate, lift takes time and momentum does not select a new ring',()=>{
    const s=world(),p=whaleTrail(s,100),w=whaleWays(s,p,p.start)[0];
    const first=startFlight(w);
    assert.equal(steer(first,-1),first);assert.equal(steer(first,NaN),first);
    const late=steer(fly(first,w.gates[0].at-90),w.gates[0].lane);
    assert.equal(fly(late,120).misses,1);
    const good=fly(steer(first,w.gates[0].lane),w.gates[0].at);
    assert.equal(good.misses,0);
    assert.equal(good.armed,false);
    assert.equal(fly(good,w.interval).misses,1);
});
test('on import reject ungrounded, cross-island or impossible routes and unknown payloads',()=>{
    const save=world();
    const r=whaleTrail(save,100).start;
    assert(settleWhale(save,r,100));validateWildlife(save.wildlife);
    for(const patch of [{id:12},{origin:8,via:8,id:8},{bond:3},{fish:1},{fish:true},{seed:-1},{style:'wild'},
        {via:17},{seed:NaN},{sky:'blizzard'},{url:'a'},{streak:0},{day:-1}]){
        assert.throws(()=>validateWildlife({...save.wildlife,wake:{last:{...r,...patch}}}),/云鲸/);
    }
    const {weather,...rest}=save.wildlife;
    assert.throws(()=>validateWildlife(rest),/云鲸/);
    assert.throws(()=>validateWildlife({...save.wildlife,wake:{last:r,extra:1}}),/云鲸/);
    assert.equal(weather.miles,410);
});

test('settling remembers only distinct homes on the current island and accepts a legacy home',()=>{
    const s=world();
    const r=whaleTrail(s,100).start;
    s.wildlife.wake={last:r};
    validateWildlife(s.wildlife);
    const t=whaleTrail(s,101),way=whaleWays(s,t,t.start)[0];
    const next=afterFlight(s,t,t.start,finish(way,true));
    s.position=places[next.id];
    assert(settleWhale(s,next,101));
    assert.deepEqual(s.wildlife.wake.recent,[r.id,next.id]);
    validateWildlife(s.wildlife);
    for(const recent of [null,{},[],[next.id,next.id],[r.id],[next.id,r.id],[12,next.id],
        [-1,next.id],[0.1,next.id],['0',next.id],[null,next.id],['',next.id]]){
        assert.throws(()=>validateWildlife({...s.wildlife,wake:{...s.wildlife.wake,recent}}),/云鲸/);
    }
    const day=whaleTrail(s,102);
    assert(settleWhale(s,day.start,102));
    assert.deepEqual(s.wildlife.wake.recent,[r.id,next.id]);
    s.zone=places[12].zone;
    s.position=places[12];
    s.wildlife.weather.records[12]={...s.wildlife.weather.records[0]};
    assert(settleWhale(s,whaleTrail(s,103).start,103));
    assert.deepEqual(s.wildlife.wake.recent,[12]);
    validateWildlife(s.wildlife);
});
test('fish leave the feeding ground and can reach a formerly overlooked site even after dozens of visits',()=>{
    for(const id of [0,12])for(const legs of [1,2])for(let seed=1;seed<=24;seed++){
        const s=world(seed,id);
        const island=places.map((p,i)=>p.zone===s.zone?i:null).filter(i=>i!==null);
        const fed=i=>i%2===0;
        for(const i of island)s.wildlife.sites[i]={day:99,kind:'hare',variant:1,pose:2,care:fed(i)?'food':'nest'};
        s.wildlife.album={'hare-1':{day:99,id,pose:2}};
        validateWildlife(s.wildlife);
        const landed=[];
        for(let day=100;day<128;day++){
            const t=whaleTrail(s,day);
            let here=t.start;
            for(let j=0;j<legs;j++){
                const ways=whaleWays(s,t,here);
                const pool=island.filter(i=>i!==t.start.id&&i!==here.id&&!ways.some(w=>w.id===i));
                const fish=ways[0].fish;
                assert(pool.includes(fish));
                if(j===0&&t.old?.bond===3)assert.notEqual(fish,t.old.via);
                const recent=s.wildlife.wake?.recent||[];
                const fresh=pool.filter(i=>!recent.includes(i));
                if(fresh.length&&(j===1||recent.length===0)){
                    assert(fresh.includes(fish));
                    if(fresh.some(i=>fed(i)!==fed(here.id)))assert.notEqual(fed(fish),fed(here.id));
                }
                if(recent.length===island.length){
                    assert.notEqual(fish,recent.at(-2));
                }
                const way=ways[0];
                here=afterFlight(s,t,here,finish(way,true));
            }
            s.position=places[here.id];
            assert(settleWhale(s,here,day));
            landed.push(here.id);
            assert.deepEqual(s.wildlife.wake.recent,[...new Set(landed.slice().reverse())].reverse());
        }
        assert.ok(new Set(landed).size>=island.length-1);
        assert(landed.some(i=>!fed(i)));
    }
});
test('a completed song reserves the first gold route without hiding the two blue alternatives',()=>{
    for(const [id,to] of [[0,1],[2,0],[12,17],[17,12]])for(const phase of ['duet','chorus']){
        const s=world(7,id);
        assert(settleWhale(s,whaleTrail(s,100).start,100));
        const t=whaleTrail(s,140);
        const baseline=whaleWays(s,t,t.start);
        for(const song of [{phase,to:id},{phase,to:id===0?12:18},{phase,to:-1},{phase:'silent',to}]){
            s.wildlife.wake.song=song;
            assert.deepEqual(whaleWays(s,t,t.start),baseline);
        }
        s.wildlife.wake.song={phase,to};
        const ways=whaleWays(s,t,t.start);
        assert.equal(new Set([id,to,...ways.map(w=>w.id)]).size,4);
        for(const way of ways){
            assert.equal(way.fish,to);
            assert(way.preview);
            const arrived=afterFlight(s,t,t.start,finish(way,true));
            assert.equal(arrived.id,to);
        }
        const blue=afterFlight(s,t,t.start,finish(ways[0],false));
        const second=whaleWays(s,t,blue);
        // Taking blue first doesn't let the fish monopolize a new home.
        const standard=whaleWays(s,{...t,old:null},blue);
        assert.deepEqual(second.map(w=>w.id),standard.map(w=>w.id));
        delete s.wildlife.wake.song;
        assert.deepEqual(whaleWays(s,t,blue),second);
    }
});
