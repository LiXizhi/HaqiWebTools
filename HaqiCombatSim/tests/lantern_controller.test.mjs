import test from 'node:test';
import assert from 'node:assert/strict';
import {createLantern} from '../js/adventure/lantern_controller.js';
import {createSkywhale} from '../js/adventure/skywhale_controller.js';
import {whaleTrail,settleWhale} from '../js/skywhale_core.js';
import {habitats} from '../js/wildlife_core.js';
import {diveState} from '../js/lantern_dive_core.js';
import {sounding} from '../js/lantern_core.js';
import {starChart,catchStar} from '../js/starflight_core.js';
import {pollenMap,traceFlight,visitor} from '../js/firefly_core.js';

// Mount the real banner callbacks. No canvas frames or browser clock are needed.
function banners(t){
    const nodes=[];
    class Element {
        dataset={};
        classList={toggle(){}};
        childNodes=[];
        constructor(){nodes.push(this);}
        append(...children){this.childNodes.push(...children);}
        replaceChildren(...children){this.childNodes=children;}
        getContext(){return {scale(){}};}
    }
    for(const [key,value] of Object.entries({
        Node:Element,document:{createElement:()=>new Element(),createTextNode:textContent=>({nodeType:3,textContent})}
    })){
        const prior=Object.getOwnPropertyDescriptor(globalThis,key);
        globalThis[key]=value;
        t.after(()=>{if(prior)Object.defineProperty(globalThis,key,prior);else delete globalThis[key];});
    }
    function button(group,key){
        return nodes.filter(n=>!n.hidden&&n.className?.includes('wake-bar'))
            .flatMap(n=>n.childNodes).find(n=>n.dataset?.[group]===key);
    }
    function tap(group,key){
        const item=button(group,key);
        assert.ok(item,group+' '+key);
        item.onclick();
    }
    return {button,tap};
}

function journey(t,moored=true){
    const {button,tap}=banners(t);
    const brook={day:1,from:6,kind:'fox',variant:0,trace:2,care:'food',seed:7,sky:'glow',
        a:5,b:10,c:3,bank:'a',reward:moored?'water':'both'};
    const last={day:1,id:moored?5:3,via:5,origin:6,seed:9,sky:'glow',trait:'food',
        streak:1,bond:moored?2:3,style:moored?'calm':'wild'};
    const wake={last,brook};
    const save={zone:'camp',seed:17,position:{x:860,y:920},revision:0,wildlife:{wake,sites:{},weather:{records:{}}}};
    const c={save,roleEpoch:1,destination:{kind:'wildlife',id:11}};
    const bindings={
        getContext:()=>c,valid:()=>true,write:f=>f(save),resetField(){},
        show(page){c.page=page;},close(){c.page=null;},
        seek(id){c.destination={kind:'wildlife',id};},walk(target){c.destination=target;}
    };
    const whale=createSkywhale(bindings),lamp=createLantern({...bindings,whale});
    lamp.reset(2);whale.reset(2);
    function move(steps){
        for(let i=0;i<steps;i++){
            save.position.x+=30;
            const taken=lamp.tick(c,null,whale.idle());
            whale.tick(c,taken,null,true);
        }
    }
    function arrive(){
        const target=c.destination;
        c.destination=null;
        save.position={x:target.x,y:target.y};
        (target.wake?whale:lamp).arrive(target);
    }
    return {lamp,whale,c,save,button,tap,move,arrive};
}

for(const moored of [true,false]){
    test(moored?'switching from the boat to the whale keeps the original walk':
        'the whale can still appear after the falls without a boat invitation',t=>{
        const {c,save,whale,tap,button,move,arrive}=journey(t,moored);
        const before=structuredClone(save.wildlife);
        move(8);
        if(moored){
            assert.ok(!button('wake','follow'));
            tap('lamp','whale');
            move(1);
        }
        assert.ok(!button('lamp','follow'));
        tap('wake','follow');
        assert.ok(c.destination.wake);
        arrive();
        assert.equal(c.page.step,'perch');
        whale.act(c.page,'resume');
        assert.deepEqual(c.destination,{kind:'wildlife',id:11});
        assert.deepEqual(save.wildlife,before);
    });
}

test('an unaccepted whale offer uses the care recorded before departure',t=>{
    const {c,save,tap,move,arrive}=journey(t,false);
    move(8);
    const site={kind:'bird',variant:2,pose:2,care:'nest',day:2};
    save.wildlife={...save.wildlife,sites:{2:site}};
    c.destination={kind:'wildlife',id:1};
    move(1);
    tap('wake','brook');
    arrive();
    assert.equal(c.page.brook.trace,2);
    assert.equal(c.page.brook.kind,'bird');
    assert.equal(c.page.brook.care,'nest');
    assert.equal(c.page.original,1);
});

test('a lingering whale invitation returns to the new journal target even if the walk already ended',t=>{
    const {whale,c,move,tap,arrive}=journey(t,false);
    move(8);
    whale.rememberRoad(1);
    c.destination=null;
    tap('wake','brook');
    arrive();
    assert.equal(c.page.original,1);
    whale.act(c.page,'resume');
    assert.equal(c.destination.id,1);
});

for(const goal of ['rain','miss']){
    test('closing during a '+goal+' launch cannot undo the shot or teleport the player',t=>{
        const {lamp,c,save,move,tap,arrive}=journey(t);
        save.wildlife.rayHomes=[{id:2,day:1,source:'seed',depth:2,sail:'call'}];
        move(5);
        tap('lamp','follow');arrive();
        c.panel='wildlife';
        lamp.act(c.page,'sky');
        const first=c.page.trip;
        const board=starChart(first.seed,first.friend);
        const aim=Array.from({length:101},(_,i)=>i).find(i=>(catchStar(board,i)?.name||'miss')===goal);
        let end;
        lamp.act(c.page,'soar',{shot:'s'+aim,animate(done){
            assert.deepEqual(save.wildlife.mooring.moves,['s'+aim]);
            end=done;
        }});
        c.panel=null;
        c.page=null;
        end();
        assert.equal(c.destination,null);
        assert.equal(c.page,null);
        save.wildlife=structuredClone(save.wildlife);
        lamp.act({mode:'journal'},'sounding');
        if(goal==='miss'){
            assert.equal(c.destination,null);
            assert.equal(sounding(save,3),null);
        }else{
            assert.equal(c.destination.id,board.targets[0].id);
            arrive();
            assert.equal(c.page.step,'star');
            assert.equal(c.page.trip.star.name,'rain');
        }
    });
}
test('passing the boat keeps the road clear and the journal can still take the trip',t=>{
    const {lamp,c,save,move,arrive,button,tap}=journey(t);
    const trip=sounding(save,2);
    move(5);
    tap('lamp','skip');
    move(55);
    assert.ok(!button('lamp','follow')&&!button('wake','follow'));
    assert.deepEqual(c.destination,{kind:'wildlife',id:11});
    assert.deepEqual(sounding(save,2),trip);
    lamp.act({mode:'journal'},'sounding');
    assert.ok(c.destination.lantern);
    assert.equal(c.destination.id,trip.id);
    arrive();
    assert.equal(c.page.step,'dive');
    lamp.act(c.page,'dive','pick');
    lamp.act(c.page,'dive','bank');
    assert.equal(c.page.step,'result');
    assert.equal(c.page.again,true);
    assert.equal(sounding(save,2),null);
    assert.equal(sounding(save,3).pass,2);
    lamp.act(c.page,'resume');
    assert.equal(c.page,null);
    const journal={mode:'journal'};
    lamp.act(journal,'lantern');
    assert.equal(c.page.step,'memory');
    assert.equal(c.page.trip.id,trip.id);
    lamp.act(c.page,'resume');
    assert.equal(c.page,journal);
    lamp.act(journal,'lantern');
    lamp.act(c.page,'visit');
    arrive();
    assert.equal(c.page.onSite,true);
    assert.equal(c.page.trip.id,trip.id);
});

test('resuming a dive from the journal keeps spent air and does not restart the first walk',t=>{
    const {lamp,c,save,move,tap,button,arrive}=journey(t);
    move(5);
    tap('lamp','follow');
    arrive();
    for(const action of ['pick','dive','scan'])lamp.act(c.page,'dive',action);
    lamp.act(c.page,'resume');
    move(35);
    assert.deepEqual(c.destination,{kind:'wildlife',id:11});
    assert.ok(!button('wake','follow'));
    lamp.act({mode:'journal'},'sounding');
    arrive();
    assert.deepEqual(c.page.trip.moves,['pick','dive','scan']);
    assert.equal(diveState(c.page.trip.seed,c.page.trip.moves).air,3);
    assert.equal(c.page.original,null);
    assert.equal(save.revision,3);
});

test('after the whale settles, the waiting boat still offers a dive without an empty whale choice',t=>{
    const {save,c,move,tap,button,arrive}=journey(t);
    const waiting=sounding(save,2);
    const {start}=whaleTrail(save,2);
    const {x,y}=habitats[start.id];
    save.position={x,y};
    assert.ok(settleWhale(save,start,2));
    assert.equal(whaleTrail(save,2),null);
    move(6);
    assert.ok(!button('lamp','whale'));
    assert.ok(button('lamp','skip'));
    tap('lamp','follow');
    arrive();
    assert.equal(c.page.step,'dive');
    assert.equal(c.page.trip.seed,waiting.seed);
    assert.equal(c.page.whale,false);
});

function visitorTrip(t){
    const game=journey(t);
    const v={id:1,origin:0,color:'blue',kind:'bird',sky:'rain',tint:'gust',day:1,seed:100,picked:null,legacy:false};
    game.save.wildlife.firefly={trails:[v],dew:[],flowers:{}};
    game.move(6);
    return game;
}
function thread(v,far=false,success=true){
    const m=pollenMap(v,far);
    for(const y of m.rows)for(let a=0;a<5;a++)for(let b=0;b<5;b++){
        const knots=[a,y,b];
        if(traceFlight(m,knots).ok===success)return knots;
    }
    throw Error('unreachable');
}
test('passing a moth keeps the original walk, boat and journal invitation',t=>{
    const {move,c,save,tap,lamp,arrive,button}=visitorTrip(t);
    const before=structuredClone(save.wildlife);
    assert(button('lamp','flutter'));
    assert(!button('lamp','follow'));
    tap('lamp','skip');
    move(8);
    assert.deepEqual(c.destination,{kind:'wildlife',id:11});
    assert.deepEqual(save.wildlife,before);
    lamp.act({mode:'journal'},'flutter');
    arrive();
    assert.equal(c.page.step,'thread');
    assert(sounding(save,2));
});
test('previewing the gust does not spend pollen, and landing still returns to the first animal',t=>{
    const {c,save,tap,lamp,arrive}=visitorTrip(t);
    tap('lamp','flutter');
    arrive();
    c.panel='wildlife';
    lamp.act(c.page,'carry',{knots:thread(c.page.trip)});
    assert.equal(c.page.step,'petals');
    const before=structuredClone(save.wildlife);
    lamp.act(c.page,'gust');
    assert.equal(c.page.step,'drift');
    lamp.act(c.page,'backPetals');
    assert.deepEqual(save.wildlife,before);
    lamp.act(c.page,'plant');
    assert.equal(c.destination.id,save.wildlife.firefly.view.id);
    arrive();
    assert.equal(c.page.step,'garden');
    lamp.act(c.page,'resume');
    assert.deepEqual(c.destination,{kind:'wildlife',id:11});
    assert(!visitor(save,2));
    assert(sounding(save,2));
});
test('a gust is spent on release, even when the player switches characters in flight',t=>{
    const {c,save,tap,lamp,arrive}=visitorTrip(t);
    tap('lamp','flutter');
    arrive();
    c.panel='wildlife';
    lamp.act(c.page,'carry',{knots:thread(c.page.trip)});
    lamp.act(c.page,'gust');
    let finish;
    const gust=c.page;
    const knots=thread(gust.trip,true,false);
    lamp.act(gust,'carry',{knots,animate:done=>{finish=done;}});
    assert(!visitor(save,2));
    assert(!save.wildlife.firefly.view);
    c.roleEpoch++;
    c.page={mode:'journal'};
    finish();
    assert.deepEqual(c.page,{mode:'journal'});
    assert(!c.destination);
});
