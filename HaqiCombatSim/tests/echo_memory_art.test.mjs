import test from 'node:test';
import assert from 'node:assert/strict';
import { drawEchoSpring } from '../js/adventure/renderer/echo_spring_art.js';
import { toyKeys } from '../js/echo_memory_core.js';
import { visitors } from '../js/echo_day_core.js';

const rows = [
    {id:'spring',x:1370,y:1390},
    {id:'bells',x:1390,y:1580},
    {id:'fireflies',x:1260,y:1520}
];
const rescue = {type:'rescue', key:'two', place:'spring'};
const friend = {type:'friend', key:'fox', place:'bells', detail:'tap'};
const bloom = {type:'bloom', key:'sunflower', place:'fireflies', detail:2};
const toy = {type:'toy', key:'kite', place:'bells', detail:['plane','kite'],changed:0};
const moments = [rescue,friend,bloom,toy];
const pocket = Object.freeze({owner:1,item:'boat',place:'fireflies',seen:[true,true]});

function frame(scene, age = 4500, reduced = false, map = rows) {
    const ops = [], stack = [];
    let styles = {globalAlpha:1};
    const context = new Proxy({},{
        set(_, name, value) {
            if (name === 'globalAlpha') assert.ok(value>=0 && value<=1);
            styles[name]=value;
            ops.push([name,value]);
            return true;
        },
        get(_, name) {
            if (Object.hasOwn(styles,name)) return styles[name];
            return (...args) => {
                if (name === 'save') stack.push({...styles});
                if (name === 'restore') styles = stack.pop();
                for (const n of args) if (typeof n === 'number') assert.ok(Number.isFinite(n));
                if (name === 'ellipse') assert.ok(args[2]>0 && args[3]>0);
                ops.push([name,...args]);
                if (name.endsWith('Gradient')) return {addColorStop:(...s)=>ops.push(s)};
            };
        }
    });
    drawEchoSpring(context,map,Object.freeze({since:730,...scene}),730+age,reduced);
    assert.deepEqual(styles,{globalAlpha:1});
    assert.equal(stack.length,0);
    return JSON.stringify(ops);
}
const rise = (moment, fields={}) => ({beat:'memoryRise',memory:Object.freeze({owner:0,weather:'wind',moment,...fields})});
const opened = (moment, talking=false) => ({beat:'noteOpen',pocket:{...pocket,moment},talking});

test('the map only shows a shared moment after its envelope opens, never behind a cover or during a guess',()=>{
    const secret = {...pocket,get moment(){throw Error('read a concealed memory');}};
    const none = frame({beat:'none'});
    assert.equal(frame({beat:'noteGuess',pocket:secret,talking:true}),frame({beat:'noteGuess',pocket}));
    assert.equal(frame({beat:'noteGuess',pocket:{...pocket,lit:true,moment:friend},talking:true}),
        frame({beat:'noteGuess',pocket:{...pocket,lit:true}}));
    assert.equal(frame({beat:'noteOpen',hand:true,pocket:secret,talking:true}),none);
    assert.equal(frame({beat:'noteOpen',pocket:secret,talking:true},1200),frame({beat:'noteOpen',pocket},1200));
    for(const beat of ['noteStamp','noteSign','memoryFind','memorySky','memoryLook','memoryOffer','memoryShelf']){
        assert.equal(frame({beat,memory:{get moment(){throw Error(beat);}}}),none);
    }
    assert.equal(frame({beat:'memoryRise',hand:true,memory:{get moment(){throw Error('read a hidden memory');}}}),none);
    assert.equal(frame(rise({...friend,place:'unknown'})),none);
});

test('the remembered scene sits next to the toy. The optional conversation brings up the two original clues',()=>{
    const basic=frame(opened());
    const seen=new Set();
    for (const moment of moments) {
        const scene=opened(moment),talk=opened(moment,true);
        const still = frame(scene,3600);
        assert.notEqual(basic,still);
        assert.equal(still,frame(scene,20000));
        assert.equal(still,frame(scene,0,true));
        assert.notEqual(frame(scene,1910),frame(scene,2750));
        assert.notEqual(still,frame(talk));
        assert.equal(frame(talk,0,true),frame(talk));
        seen.add(still);
    }
    assert.equal(seen.size,4);
    const other={...toy,detail:['boat','kite']};
    assert.equal(frame(opened(toy)),frame(opened(other)));
    assert.notEqual(frame(opened(toy,true)),frame(opened(other,true)));
    assert.notEqual(frame(opened(bloom,true)),frame(opened({...bloom,detail:3},true)));
    assert.notEqual(frame(opened(friend,true)),frame(opened({...friend,place:'fireflies'},true)));
    assert.equal(new Set(['tap','blow','splash'].map(detail=>frame(opened({...friend,detail},true)))).size,3);
});

test('each real memory can become a different wind or rain outing at the same original landmark',()=>{
    const endings = new Set();
    for(const m of moments){
        const site = rows.map(row=>row.id===m.place ? {...row,x:row.x+55,y:row.y+77} : row);
        for (const weather of ['rain','wind']) {
            const scene=rise(m,{weather,gift:'lantern'});
            const end=frame(scene);
            assert.equal(end,frame(scene,0,true));
            assert.equal(end,frame(scene,50000));
            assert.notEqual(end,frame(scene,4500,false,site));
            assert.notEqual(end,frame(rise(m,{weather})));
            endings.add(end);
            const movement=[0,280,720,1120,1600,2120,2730,3450,4210,4500];
            assert.equal(new Set(movement.map(age=>frame(scene,age))).size,movement.length);
        }
    }
    assert.equal(endings.size,8);
    assert.notEqual(frame(rise(rescue)),frame(rise({...rescue,key:'one'})));
    assert.equal(new Set(visitors.map(key=>frame(rise({...friend,key})))).size,6);
    assert.equal(new Set(['sunflower','pinwheel','lily','waterwheel'].map(key=>frame(rise({...bloom,key})))).size,4);
    assert.equal(new Set(toyKeys.map(key=>frame(rise({...toy,key})))).size,8);
});

test('the actual gift takes a place in every ending, coming from the recipient even after swapping roles',()=>{
    for (const m of moments) {
        const gifts = toyKeys.map(gift=>frame(rise(m,{gift})));
        assert.equal(new Set(gifts).size,toyKeys.length);
        const gift = 'plane';
        assert.notEqual(frame(rise(m,{gift}),740),frame(rise(m,{gift,owner:1}),740));
        assert.equal(frame(rise(m,{gift}),740),frame(rise(m,{gift,owner:1,recipient:0}),740));
    }
});

test('a visitor brings the old paper toy only in reply to a new gift, never under the handoff cover',()=>{
    const visitingGift = Object.freeze({moment:friend,visitor:'fox',gift:'kite',owner:1});
    const scene = {beat:'surprise',kind:'fox',place:'bells',remembered:'sun'};
    for (const props of [{},{beat:'scout'},{beat:'discover'},{gift:'sun',hand:true},{kind:'unknown',gift:'drop'}]) {
        const before = {...scene,...props};
        assert.equal(frame({...before,visitingGift}),frame(before));
    }
    for (const gift of ['sun','drop']) {
        const plain = {...scene,gift}, returned = {...plain,visitingGift};
        assert.equal(frame(plain,750),frame(returned,750));
        assert.equal(frame(plain),frame({...plain,visitingGift:{...visitingGift,visitor:'owl'}}));
        assert.equal(frame(plain),frame({...plain,visitingGift:{...visitingGift,gift:'toString'}}));
        const done = frame(returned,2200);
        assert.equal(done,frame(returned,0,true));
        assert.equal(done,frame(returned,8700));
        assert.notEqual(done,frame(plain));
        assert.notEqual(done,frame({...returned,remembered:'drop'}));
        assert.notEqual(frame(returned,1260),frame(plain,1260));
        assert.equal(new Set(toyKeys.map(item=>frame({...plain,visitingGift:{...visitingGift,gift:item}}))).size,8);
    }
});

test('all six new companions travel alongside every original memory and its gift',()=>{
    for (const m of moments) {
        const trip = {gift:'lantern',weather:'rain'};
        const unaccompanied = frame(rise(m,trip));
        assert.equal(unaccompanied,frame(rise(m,{...trip,visitor:'toString'})));
        const passengers = new Set();
        for (const visitor of visitors) {
            const scene = rise(m,{...trip,visitor});
            const end = frame(scene);
            assert.equal(end,frame(scene,0,true));
            assert.equal(end,frame(scene,7000));
            assert.notEqual(unaccompanied,end);
            assert.notEqual(end,frame(rise(m,{...trip,visitor,gift:'balloon'})));
            assert.notEqual(end,frame(rise(m,{...trip,visitor,weather:'wind'})));
            passengers.add(end);
        }
        assert.equal(passengers.size,6);
        const scene = rise(m,{...trip,visitor:'fox'});
        assert.equal(new Set([1740,2600,3010,3520,4500].map(age=>frame(scene,age))).size,5);
    }
    const board = {visitor:'turtle',gift:'plane'};
    assert.equal(new Set(visitors.map(key=>frame(rise({...friend,key},board)))).size,6);
});
