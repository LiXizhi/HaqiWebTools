import test from 'node:test';
import assert from 'node:assert/strict';
import {hashSeed} from '../js/rng_core.js';
import {roamPlaces as places} from '../js/roam_places_core.js';
import {sowStar,starPath,wakeBoard,stepStar,sendStar,starGift,validStarwake} from '../js/starwake_core.js';

function start(sky='rain',zone='camp',lit=true,day=55){
    const base=zone==='camp'?0:12;
    const v={id:base,lead:base+1,day,kind:'hare',sky:'gust',sail:'foam',flight:sky};
    const s={zone,revision:3,wildlife:{sites:{},weather:{records:{}}}};
    sowStar(s.wildlife,v,lit);
    return s;
}
function all(s){
    const out=[];
    function explore(moves){
        const b=wakeBoard(s,moves);
        if(b.status!=='play')out.push({moves,status:b.status,site:b.site,lead:b.lead});
        for(const p of b.open)explore([...moves,p]);
    }
    explore([]);
    return out;
}
function play(s,day,path){
    let result;
    for(const m of path){
        const a=starPath(s,day),{x,y}=places[a.id];
        s.position={x,y};
        result=stepStar(s,day,a,m);
        assert(result);
        s.wildlife=JSON.parse(JSON.stringify(s.wildlife));
        assert(validStarwake(s.wildlife.starwake));
        assert(!stepStar(s,day,a,m));
    }
    return result;
}
test('the first star is a commitment, never a second reward on the whale route',()=>{
    for(const zone of ['camp','town']){
        const s=start('crown',zone);
        assert(!s.wildlife.starwake);
        assert(!starPath(s,66));
        const old=start('moon',zone);
        const a=starPath(old,57);
        assert(!starPath(old,55));
        assert(!starPath({...old,zone:zone==='camp'?'town':'camp'},57));
        const place=places[a.id];
        old.position={x:place.x+87,y:place.y};
        const copy=structuredClone(old);
        assert(!stepStar(old,57,a,a.board.open[0]));
        assert.deepEqual(old,copy);
        old.position=place;
        for(const m of [NaN,-1,8,null,'3','settle',{},[],0,a.board.reef])assert(!stepStar(old,57,a,m));
        assert(!stepStar(old,57,{...a,seed:-2},a.board.open[0]));
        assert(!stepStar(old,57,{...a,moves:[1]},a.board.open[0]));
        const routes=all(a);
        const safe=routes.find(r=>r.status==='safe');
        const r=play(old,57,[...safe.moves,'settle']);
        assert.equal(r.result,'safe');
        assert.equal(old.wildlife.starwake.view.id,safe.site);
        assert.equal(old.wildlife.starwake.view.rare,false);
        assert(!starPath(old,58));
    }
});
test('all ring and tide combinations permit reaching both lights without a bridge',()=>{
    let cases=0,added=0;
    for(const sky of ['rain','moon'])for(const zone of ['camp','town']){
        const base=start(sky,zone,false);
        const a=starPath(base,56);
        for(const kind of ['turtle','fox','bird','hare'])for(const tint of ['glow','gust','flood'])for(let i=1;i<=30;i++){
            const v={...a,kind,tint,seed:hashSeed([sky,zone,kind,tint,'pond',i].join('/'))},b=wakeBoard(v,[]);
            const routes=all(v),better=all({...v,lit:true});
            assert(routes.some(r=>r.status==='safe'));
            assert(routes.some(r=>r.status==='rare'));
            assert.equal(new Set([v.origin,v.id,b.goldSite,b.blueSite,b.goldLead,b.blueLead]).size,6);
            for(const j of [b.goldSite,b.blueSite,b.goldLead,b.blueLead])assert.equal(places[j].zone,zone);
            assert(!wakeBoard(v,[4]));
            assert(!wakeBoard(v,[b.reef]));
            assert(!wakeBoard(v,[b.open[0],b.open[0]]));
            assert(routes.every(r=>r.moves.length<=4));
            const rich=rows=>rows.filter(r=>r.status==='rare').length;
            assert(rich(better)>=rich(routes));
            if(rich(better)>rich(routes))added++;
            cases++;
        }
    }
    assert.equal(cases,1440);
    assert(added>cases/3);
});
test('a saved path resumes after a later harvest, loss preserves both the old landmark and invitation',()=>{
    const s=start();
    const a=starPath(s,56);
    const rare=all(a).find(r=>r.status==='rare');
    play(s,56,rare.moves.slice(0,1));
    const paused=starPath(s,57);
    sowStar(s.wildlife,{id:4,lead:1,day:57,flight:'moon',sky:'glow',kind:'bird',sail:'foam'},true);
    assert.deepEqual(starPath(s,58),paused);
    assert.equal(play(s,58,rare.moves.slice(1)).result,'rare');
    const prior=structuredClone(s.wildlife.starwake.view);
    const second=starPath(s,59);
    assert(second.pair);
    const paths=all(second),both=paths.find(r=>r.status==='rare');
    const copy=structuredClone(s);
    play(copy,59,both.moves);
    assert(copy.wildlife.starwake.view.pair);
    assert.equal(copy.wildlife.starwake.view.lead,both.lead);
    s.wildlife.keepsake={id:3,day:1};
    const miss=paths.find(r=>r.status==='lost');
    assert(miss);
    assert.equal(play(s,59,miss.moves).result,'lost');
    assert.deepEqual(s.wildlife.starwake.view,prior);
    assert.deepEqual(s.wildlife.keepsake,{id:3,day:1});
    assert.equal(starPath(s,60),null);
});
test('yesterday’s animal can relay a discovery exactly once, with different real destinations',()=>{
    for(const sky of ['moon','rain'])for(const zone of ['town','camp']){
        const s=start(sky,zone,true);
        const first=all(starPath(s,56)).find(v=>v.status==='rare');
        play(s,56,first.moves);
        const v=s.wildlife.starwake.view;
        assert(!starGift(s.wildlife,v.lead,56));
        assert(!starGift(s.wildlife,v.id,57));
        assert(starGift(s.wildlife,v.lead,57));
        const id=['nest','food'].map(care=>{
            const next=structuredClone(s);
            const q=sendStar(next.wildlife,v.lead,57,care);
            assert(q.lit&&q.echo);
            assert(!sendStar(next.wildlife,v.lead,57,care));
            assert(!starPath(next,57));
            assert.equal(starPath(next,68).id,q.id);
            const path=all(starPath(next,68)).find(x=>x.status==='rare');
            play(next,68,path.moves);
            assert(!sendStar(next.wildlife,path.lead,69,care));
            return q.id;
        });
        assert.notEqual(id[0],id[1]);
    }
});
test('leaving a pool to visit the other island preserves both sets of stepping stones',()=>{
    const s=start();
    sowStar(s.wildlife,{id:12,lead:13,day:55,kind:'bird',sky:'glow',sail:'foam',flight:'moon'},false);
    const day=56,first=all(starPath(s,day)).find(r=>r.status==='rare').moves;
    play(s,day,first.slice(0,1));
    s.zone='town';
    const other=all(starPath(s,day)).find(r=>r.status==='rare').moves;
    play(s,day,other.slice(0,1));
    const state=s.wildlife.starwake;
    assert(!validStarwake({...state,paused:state.active}));
    s.zone='camp';
    assert.deepEqual(starPath(s,57).moves,first.slice(0,1));
    assert.equal(play(s,57,first.slice(1)).result,'rare');
    assert(!starPath(s,58));
    s.zone='town';
    assert.deepEqual(starPath(s,58).moves,other.slice(0,1));
    assert.equal(play(s,58,other.slice(1)).result,'rare');
    assert.equal(s.wildlife.starwake.view.pair,false);
    assert(!starPath(s,59));
});
test('both the animal and a fresh star keep their promises in either order',()=>{
    for(const animalFirst of [true,false]){
        const s=start();
        play(s,56,all(starPath(s,56)).find(r=>r.status==='rare').moves);
        const {lead}=s.wildlife.starwake.view;
        const land=()=>sowStar(s.wildlife,{id:0,lead:2,day:57,kind:'bird',sky:'glow',sail:'foam',flight:'rain'},false);
        if(!animalFirst)land();
        const sent=sendStar(s.wildlife,lead,57,'food');
        assert(sent);
        if(animalFirst)land();
        assert(!sendStar(s.wildlife,lead,57,'nest'));
        assert(s.wildlife.starwake.waiting.includes(sent));
        assert(validStarwake(s.wildlife.starwake));
        for(const echo of [animalFirst,!animalFirst]){
            const a=starPath(s,58);
            assert.equal(a.echo,echo);
            play(s,58,all(a).find(r=>r.status==='rare').moves);
        }
        assert(!starPath(s,59));
    }
});
test('strict bounded saves and one-time recognition of a legacy landing',()=>{
    const s=start('rain');
    delete s.wildlife.starwake;
    s.wildlife.lantern={day:54,id:2,lead:4,kind:'fox',sky:'gust',sail:'foam',flight:'rain'};
    const plan=starPath(s,55);
    assert(!s.wildlife.starwake);
    const moves=all(plan).find(r=>r.status==='rare').moves;
    play(s,55,moves.slice(0,1));
    const state=s.wildlife.starwake;
    for(const change of [b=>b.active.moves.push(0),b=>b.active.source.seed=-1,b=>b.active.source.id=12,
        b=>b.active.moves=moves,b=>b.active.source.lit=1,b=>b.active.source.extra='x',
        b=>b.waiting.push(b.active.source,b.active.source),b=>b.waiting=null,b=>b.active.moves=[],b=>b.extra=1]){
        const bad=structuredClone(state);change(bad);assert(!validStarwake(bad));
    }
    play(s,55,moves.slice(1));
    assert(!starPath(s,56));
    const {view}=s.wildlife.starwake;
    for(const patch of [{pair:true,rare:false},{id:view.lead},{day:-1},{kind:'cat'},{tint:'fake'},{lead:99},{sky:'crown'}]){
        assert(!validStarwake({...s.wildlife.starwake,view:{...view,...patch}}));
    }
});

