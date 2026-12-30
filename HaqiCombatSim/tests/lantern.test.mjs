import test from 'node:test';
import assert from 'node:assert/strict';
import {habitats,wildVisit,recordWildlife,sighting} from '../js/wildlife_core.js';
import {postcardNotes} from '../js/wildlife_notes_core.js';
import {validateWildlife} from '../js/wildlife_save_core.js';
import {whaleTrail,settleWhale} from '../js/skywhale_core.js';
import {nextTrip,finishTrip,guidedRoute} from '../js/weather_trails_core.js';
import {currentBank,launchBoat,crossing,landing,ferryAction} from '../js/brook_core.js';
import {brookBoard,brookResult} from '../js/brook_board_core.js';
import {diveState} from '../js/lantern_dive_core.js';
import {starChart,catchStar} from '../js/starflight_core.js';
import {starPath,wakeBoard,stepStar} from '../js/starwake_core.js';
import {sounding,takeSounding,lanternAt,glowAt,keepScene,placeKept} from '../js/lantern_core.js';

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
function dock(exit='a',seed=71,zone='camp',care='nest'){
    const s=guest(seed,zone,care);
    release(s,exit);act(s,'moor');
    return s;
}
function spin(s,day,move){
    const trip=sounding(s,day);
    assert(trip);
    arrive(s,trip.id);
    const r=takeSounding(s,day,trip,move);
    assert(r);
    s.wildlife=JSON.parse(JSON.stringify(s.wildlife));
    validateWildlife(s.wildlife);
    return r.outcome;
}
function accompany(s,day){
    const trip=sounding(s,day);
    const read=()=>diveState(trip.seed,s.wildlife.mooring.moves);
    spin(s,day,'pick');spin(s,day,'dive');
    if(read().sail==='call')spin(s,day,'scan');
    if(!read().options.some(x=>x.action==='ride'))spin(s,day,String(read().bubble));
    const old=sounding(s,day);
    spin(s,day,'ride');
    assert.equal(takeSounding(s,day,old,'ride'),false);
    const escort=read();
    const pair=[0,1,2].filter(i=>i!==escort.bubble).sort((a,b)=>escort.caves[a].cost-escort.caves[b].cost);
    spin(s,day,'r'+pair[Number(escort.ripple==='far')]);
    assert.equal(read().phase,'glide');
    return trip;
}
function track(seed,moves,goal){
    const state=diveState(seed,moves);
    if(state.outcome)return state.reason===goal?moves:null;
    for(const o of state.options){
        const path=track(seed,[...moves,o.action],goal);
        if(path)return path;
    }
}
function returnTrip(zone='camp'){
    const s=dock('a',71,zone),t=accompany(s,83);
    const {moves}=s.wildlife.mooring;
    for(const m of track(t.seed,moves,'shallow').slice(moves.length))spin(s,83,m);
    assert(keepScene(s,s.wildlife.lantern));
    release(s,'b',83);act(s,'moor',null,83);
    return s;
}
function shot(trip,name,lit=false){
    const chart=starChart(trip.seed,trip.friend,trip.star?.name);
    for(let i=0;i<=100;i++)if(catchStar(chart,i)?.name===name)return (lit?'g':'s')+i;
    assert.fail('unreachable '+name);
}
test('a rescue, a saved view and a new crossing can meet without moving the old postcard',()=>{
    for(const zone of ['camp','town'])for(const target of ['rain','moon']){
        const s=returnTrip(zone);
        const pin=structuredClone(s.wildlife.keepsake),start=sounding(s,84);
        assert.equal(start.friend.sail,pin.sail);
        assert.equal(start.friend.mirror,pin.id);
        const first=shot(start,target);
        assert.equal(spin(s,84,first),null);
        const pause=sounding(s,85);
        assert.equal(pause.star.name,target);
        assert.notEqual(pause.id,start.id);
        assert.equal(pause.id,pause.star.id);
        assert.notEqual(pause.id,pin.id);
        assert(!takeSounding(s,85,pause,'land'));
        assert(!takeSounding(s,85,start,first));
        const bad=structuredClone(s.wildlife);
        bad.mooring.flight.mirror=zone==='camp'?12:1;
        assert.throws(()=>validateWildlife(bad));
        for(const choice of ['land','miss','crown']){
            const game=structuredClone(s),old=game.wildlife.lantern;
            const outcome=spin(game,85,choice==='land'?'land':shot(pause,choice==='miss'?undefined:'crown',true));
            const book=game.wildlife;
            assert.deepEqual(book.keepsake,pin);
            assert(!starPath(game,85));
            if(choice==='land'){
                const trail=starPath(game,86);
                assert.equal(trail.sky,target);
                assert.equal(trail.origin,pause.id);
                assert.equal(trail.lit,false);
            }else assert(!starPath(game,86));
            assert(!sounding(game,86));
            if(choice==='miss'){
                assert.equal(outcome,'miss');
                assert.deepEqual(book.lantern,old);
            }else{
                assert.equal(outcome,'flight');
                assert.equal(book.lantern.flight,choice==='land'?target:'crown');
                assert.equal(book.lantern.lead,choice==='land'?pause.star.lead:pause.id);
                assert.equal(wildVisit(game,book.lantern.lead,86).light,book.lantern);
                assert(keepScene(game,book.lantern,pin.day));
                validateWildlife(book);
            }
        }
    }
});
test('the first glide, a real pool and a photo leave two independent places for friends',()=>{
    for(const zone of ['town','camp'])for(const target of ['moon','rain']){
        const s=returnTrip(zone),pinned=structuredClone(s.wildlife.keepsake);
        const trip=sounding(s,84);
        spin(s,84,shot(trip,target,true));
        spin(s,84,'land');
        const a=starPath(s,85);
        assert(a.lit);
        arrive(s,a.id);
        function solve(m){
            const b=wakeBoard(a,m);
            if(b.status==='rare')return m;
            for(const k of b.open){
                const q=solve([...m,k]);
                if(q)return q;
            }
        }
        for(const p of solve([])){
            assert(stepStar(s,85,starPath(s,85),p));
            validateWildlife(s.wildlife);
        }
        const v=s.wildlife.starwake.view;
        arrive(s,v.lead);
        const visit=wildVisit(s,v.lead,86);
        assert.equal(visit.gift,v);
        const sent=recordWildlife(s,visit,2,'food',86).sprout;
        assert(sent.echo&&sent.lit);
        assert(!wildVisit(s,v.lead,86).gift);
        assert(recordWildlife(s,wildVisit(s,v.lead,86),2,'nest',86));
        assert.equal(starPath(s,87).id,sent.id);
        assert.deepEqual(s.wildlife.keepsake,pinned);
        validateWildlife(s.wildlife);
    }
});
test('an unpinned ray in a pre-flight echo is remembered before the last trace is replaced',()=>{
    const s=returnTrip();
    const original=s.wildlife.lantern;
    delete s.wildlife.keepsake;
    spin(s,84,'pick');spin(s,84,'bank');
    release(s,'a',84);act(s,'moor',null,84);
    delete s.wildlife.rayHomes;
    assert.equal(s.wildlife.lanternEcho.sail,original.sail);
    validateWildlife(s.wildlife);
    assert.equal(sounding(s,85).friend.sail,original.sail);
    dive(s,85);
    assert.equal(s.wildlife.lanternEcho.sail,undefined);
    assert.equal(sounding(s,86).friend.sail,original.sail);
});
test('replacing the only surviving invitation in an older save remembers its ray first',()=>{
    const s=returnTrip(),w=s.wildlife;
    spin(s,84,'pick');spin(s,84,'bank');
    const b=s.wildlife;
    delete b.rayHomes;
    delete b.lanternEcho;
    validateWildlife(b);
    assert(keepScene(s,b.lantern,w.keepsake.day));
    assert.equal(b.rayHomes[0].sail,w.keepsake.sail);
    validateWildlife(b);
});
test('the second launch cannot borrow the same light twice, normal dives still work and legacy rays return',()=>{
    const s=returnTrip();
    delete s.wildlife.rayHomes;
    const trip=sounding(s,84);
    assert(trip.friend.lit);
    const ordinary=structuredClone(s);
    assert.equal(dive(ordinary,84),'deep');
    assert(ordinary.wildlife.rayHomes.length);
    const dark=structuredClone(s);
    delete dark.wildlife.keepsake;
    const t=sounding(dark,84);
    assert(t.friend&&!t.friend.lit);
    arrive(dark,t.id);
    assert(!takeSounding(dark,84,trip,shot(trip,'rain',true)));
    assert(!takeSounding(dark,84,t,shot(t,'moon',true)));
    assert.equal(spin(s,84,shot(trip,'moon',true)),null);
    const next=sounding(s,84);
    assert(!next.lit);
    arrive(s,next.id);
    for(const key of ['g50','s-1','s101','s00','s0.1','pick','bank','scan','ride','f0']){
        assert(!takeSounding(s,84,next,key));
    }
    release(s,'a',84);act(s,'moor',null,84);
    assert.equal(sounding(s,85).id,next.id);
    assert.equal(spin(s,85,'land'),'flight');
    assert(!sounding(s,85));
    assert(sounding(s,86).friend);
});
test('a real current has two different home shores, costs the last voyage and survives re-entry',()=>{
    for(const zone of ['camp','town'])for(const bank of ['a','b'])for(const care of ['nest','food']){
        const s=dock(bank,93,zone,care),trip=accompany(s,83);
        assert.equal(new Set([trip.id,trip.deep,trip.origin,...trip.coves]).size,5);
        const {moves}=s.wildlife.mooring;
        for(const [index,goal] of ['shallow','deep'].entries()){
            const local=structuredClone(s);
            const steps=track(trip.seed,moves,goal).slice(moves.length);
            assert.equal(steps.length,5);
            const paused=sounding(local,83);
            arrive(local,trip.coves[index]);
            assert.equal(takeSounding(local,83,paused,steps[0]),false);
            for(const [j,step] of steps.entries())spin(local,j<2?83:84,step);
            const v=local.wildlife.lantern;
            assert.equal(v.id,trip.coves[index]);
            assert.equal(v.sail,diveState(trip.seed).sail);
            assert.equal(v.depth,index+1);
            assert.equal(v.lead,index?trip.id:trip.origin);
            assert.equal(lanternAt(local.wildlife,v.lead,85),v);
            assert(!sounding(local,86));
            const w=structuredClone(local.wildlife);
            delete w.lantern.sail;
            assert.throws(()=>validateWildlife(w));
        }
    }
});
test('a saved invitation is a single private snapshot, never a second glow or a stale replacement',()=>{
    const s=dock('a');
    spin(s,83,'pick');spin(s,83,'bank');
    const book=s.wildlife,first=book.lantern;
    assert(keepScene(s,first));
    assert.equal(keepScene(s,first),false);
    assert(placeKept(book,first));
    const pinned=structuredClone(first);
    const old=s.wildlife.keepsake;
    arrive(s,first.lead);
    recordWildlife(s,wildVisit(s,first.lead,84),2,'nest',84);
    assert(first.depart);
    assert.deepEqual(old,pinned);
    const t=accompany(s,84),{moves}=s.wildlife.mooring;
    for(const move of track(t.seed,moves,'deep').slice(moves.length))spin(s,84,move);
    const next=s.wildlife.lantern;
    assert.deepEqual(s.wildlife.keepsake,pinned);
    assert(!placeKept(s.wildlife,next));
    assert(!keepScene(s,next));
    assert(!keepScene(s,first,83));
    assert(!keepScene({...s,zone:'town'},next,83));
    assert(keepScene(s,next,83));
    assert.deepEqual(s.wildlife.keepsake,next);
    validateWildlife(s.wildlife);
    for(const mutate of [v=>v.day++,v=>v.sail='unknown',v=>v.depth=1,v=>v.secret='test',v=>v.id=17,v=>delete v.sail]){
        const w=structuredClone(s.wildlife);mutate(w.keepsake);
        assert.throws(()=>validateWildlife(w));
    }
});
function dive(s,day,fail=false){
    const {seed}=sounding(s,day);
    spin(s,day,'pick');spin(s,day,'dive');spin(s,day,'scan');
    const d=diveState(seed,['pick','dive','scan']);
    const prize=d.caves.findIndex((_,i)=>d.clues.every(c=>c.exclude!==i));
    if(fail)return spin(s,day,String(d.clues.find(c=>c.exclude!==d.bubble).exclude));
    if(d.caves[prize].cost>=d.air)spin(s,day,String(d.bubble));
    return spin(s,day,String(prize));
}

test('a legacy mooring can wait for a late return, survives a detour and pays once',()=>{
    const s=dock('b',18);
    delete s.wildlife.mooring;
    validateWildlife(s.wildlife);
    const original=structuredClone(s);
    assert(!sounding(s,82));
    const trip=sounding(s,83);
    assert.equal(trip.id,trip.boat.trace);
    assert.deepEqual(sounding(s,131),trip);
    assert.deepEqual(s,original);
    for(const other of [{zone:'town'},{position:{x:0,y:0}}])
        assert(!takeSounding({...s,...other},83,trip,'pick'));
    arrive(s,trip.id);
    assert(!takeSounding(s,83,trip,'bank'));
    spin(s,83,'pick');
    assert(!takeSounding(s,83,trip,'pick'));
    assert.deepEqual(sounding(s,84).moves,['pick']);
    assert.equal(spin(s,84,'bank'),'safe');
    assert(!sounding(s,84));
    assert.deepEqual(s.wildlife.album,original.wildlife.album);
    assert.deepEqual(s.wildlife.weather,original.wildlife.weather);
    assert.deepEqual(s.wildlife.wake,original.wildlife.wake);
});

test('water and seed lead to different scenes on both islands, with actual next-day field effects',()=>{
    for(const zone of ['camp','town'])for(const exit of ['a','b'])for(const care of ['nest','food']){
        const s=dock(exit,118,zone,care);
        const t=sounding(s,83);
        assert.equal(t.source,exit==='a'?'water':'seed');
        assert.equal(t.boat.care,care);
        assert.equal(habitats[t.id].zone,s.zone);
        const alone=structuredClone(s);
        assert.equal(dive(alone,83),'deep');
        assert(!sounding(alone,84));
        assert(!lanternAt(alone.wildlife,t.deep,83));
        const v=wildVisit(alone,t.deep,84);
        assert.equal(v.light.depth,2);
        assert.equal(v.light.kind,t.kind);
        const period={bird:3950,fox:4600,hare:5100,turtle:6150}[v.kind];
        assert.equal(sighting(v,.81*period).pose,2);
        assert.match(postcardNotes(v)[0][1],/glow/);
        assert(guidedRoute(alone,nextTrip(alone,t.deep,84,0)));
        spin(s,83,'pick');spin(s,83,'bank');
        const next=sounding(s,84);
        assert.equal(next.pass,2);
        assert.notEqual(next.seed,t.seed);
        assert.notEqual(next.id,t.id);
        const first=wildVisit(s,t.origin,84);
        assert.equal(first.light.depth,1);
        assert.equal(first.lane,1);
        assert.match(postcardNotes(first)[0][1],/shell/);
        assert.equal(dive(s,84),'deep');
        assert(!sounding(s,85));
        assert.deepEqual(lanternAt(s.wildlife,t.origin,84),first.light);
        assert.equal(lanternAt(s.wildlife,next.deep,85).depth,2);
        assert(!lanternAt(s.wildlife,t.origin,85));
    }
});

test('two shallow stops exhaust one boat, a lost dive does not erase the last scene',()=>{
    for(const miss of [true,false]){
        const s=dock('b');
        spin(s,83,'pick');spin(s,83,'bank');
        const first=s.wildlife.lantern;
        if(miss){
            assert.equal(dive(s,84,true),'miss');
            assert.deepEqual(s.wildlife.lantern,first);
        }else{
            spin(s,84,'pick');assert.equal(spin(s,84,'bank'),'safe');
            assert.equal(s.wildlife.lantern.day,84);
        }
        assert(!sounding(s,84));
        assert(!sounding(s,85));
        assert(!sounding(s,190));
    }
});

test('moving the whale between dives preserves the pending boat and forbids a second payout today',()=>{
    const s=dock();
    const first=sounding(s,83);
    spin(s,83,'pick');spin(s,83,'bank');
    release(s,'b',83);act(s,'moor',null,83);
    assert(!sounding(s,83));
    assert.deepEqual(sounding(s,84).boat,first.boat);
    spin(s,84,'pick');
    release(s,'a',84);act(s,'moor',null,84);
    assert.deepEqual(sounding(s,84).moves,['pick']);
    spin(s,84,'bank');
    assert(!sounding(s,84));
    assert.equal(sounding(s,85).boat.day,84);
    assert.equal(dive(s,85),'deep');
    release(s,'b',85);act(s,'moor',null,85);
    assert(!sounding(s,85));
    assert.equal(sounding(s,86).source,'seed');
});

test('no light after the falls, impossible histories and wrong scene coordinates rejected',()=>{
    const s=guest(),b=release(s);
    act(s,'rapid');act(s,'sail',turns(b,'c'));act(s,'finish');
    assert(!sounding(s,84));
    const save=dock('b');
    dive(save,83);
    for(const mutate of [
        w=>w.mooring.moves.push('pick'),w=>w.mooring.day=82,w=>w.mooring.pass=4,
        w=>w.lantern.depth=1,w=>w.lantern.lead=w.lantern.id,w=>w.lantern.id=15,
        w=>w.lantern.kind='shark',w=>w.lanternEcho=w.lantern,w=>delete w.mooring
    ]){
        const book=structuredClone(save.wildlife);
        mutate(book);
        assert.throws(()=>validateWildlife(book));
    }
});

test('care at the lit shore can send the light away without moving the invitation',()=>{
    for(const zone of ['camp','town']){
        const s=dock('a',18,zone);
        spin(s,83,'pick');spin(s,83,'bank');
        const scene=s.wildlife.lantern;
        const {lead,id}=scene;
        assert.equal(glowAt(scene,100),lead);
        arrive(s,lead);
        const route=care=>{
            assert(recordWildlife(s,wildVisit(s,lead,100),1,care,100));
            validateWildlife(s.wildlife);
            assert.equal(glowAt(scene,100),lead);
            const locations=Array.from({length:zone==='camp'?10:4},(_,n)=>glowAt(scene,101+n));
            assert.equal(new Set(locations).size,locations.length);
            for(const point of locations){
                assert.equal(habitats[point].zone,zone);
                assert.notEqual(point,id);
                assert.notEqual(point,lead);
            }
            assert.equal(s.wildlife.lantern.id,id);
            return locations;
        };
        const close=route('nest');
        const far=route('food');
        assert.deepEqual(far,close.reverse());
        const [x]=far;
        assert.equal(wildVisit(s,x,101).light,scene);
        dive(s,101);
        assert.deepEqual(wildVisit(s,x,101).light,scene);
        assert.notEqual(wildVisit(s,x,102).light?.day,scene.day);
        const w=structuredClone(s.wildlife);
        w.lanternEcho.depart.care='fake';
        assert.throws(()=>validateWildlife(w));
    }
});

test('tomorrow’s light survives replacing the scene either side of care and again on the promised day',()=>{
    for(const replaceFirst of [false,true]){
        const s=dock('b');
        spin(s,83,'pick');spin(s,83,'bank');
        release(s,'a',83);act(s,'moor',null,83);
        const first=s.wildlife.lantern;
        if(replaceFirst)dive(s,84);
        arrive(s,first.lead);
        assert(recordWildlife(s,wildVisit(s,first.lead,84),2,'food',84));
        if(!replaceFirst)dive(s,84);
        const promised=glowAt(s.wildlife.lanternEcho,85);
        assert.notEqual(promised,first.lead);
        assert(lanternAt(s.wildlife,promised,85));
        dive(s,85);
        assert(lanternAt(s.wildlife,promised,85));
        const w=structuredClone(s.wildlife);
        assert(w.lanternRipple);
        w.lanternRipple.depart.day++;
        assert.throws(()=>validateWildlife(w));
    }
});
