import test from 'node:test';
import assert from 'node:assert/strict';
import { drawEchoSpring } from '../js/adventure/renderer/echo_spring_art.js';
import { animals as visitors } from '../js/echo_detail_core.js';
import { ECHO_TIMES } from '../js/echo_spring_core.js';

const sites = ['spring', 'bells', 'fireflies'].map((id,i) => ({id,x:1260+i*100,y:1390+i*120}));
const beats = ['answerGuess','answerRecall','answerSearch','answerNest','answerWho','answerWhy','answerFind','answerHelped'];
const answer = Object.freeze({place:'bells', token:'feather', gift:'kite'});
const secret = Object.freeze({place:'spring', key:'snail', move:'knock', index:0});

// Exercise the public map entry, including the shared token painter. Disallow
// invalid geometry and leaks of camera transforms into the next map pass.
function frame(scene, age=4600, reduced=false, rows=sites) {
    const ops = [], stack = [];
    let style = {globalAlpha:1};
    const c = new Proxy({}, {
        set(_,k,v) {
            style[k]=v;
            ops.push([k,v]);
            return true;
        },
        get(_,k) {
            if (Object.hasOwn(style,k)) return style[k];
            return (...args) => {
                if (k==='save') stack.push({...style});
                if (k==='restore') style=stack.pop();
                for (const n of args) if (typeof n==='number') assert.ok(Number.isFinite(n),k);
                if (k==='ellipse') assert.ok(args[2]>0 && args[3]>0);
                ops.push([k,...args]);
                if (k.endsWith('Gradient')) return {addColorStop:(...stop)=>ops.push(['color',...stop])};
            };
        }
    });
    const since=15730;
    drawEchoSpring(c,rows,Object.freeze(Object.create(scene,{since:{value:since}})),since+age,reduced);
    assert.deepEqual(style,{globalAlpha:1});
    assert.equal(stack.length,0);
    return JSON.stringify(ops);
}

test('no shared detail is read under a hand or while composing a reply',()=>{
    const blank=frame({beat:'none'});
    const privateData={
        get answer(){throw Error('private letter');},
        get secret(){throw Error('private discovery');}
    };
    for (const beat of [...beats,'answerWrite','answerPin','answerSent','answerDesk','answerRoute']) {
        assert.equal(frame(Object.assign(Object.create(privateData),{beat,hand:beats.includes(beat)})),blank);
    }
    for (const beat of beats) {
        assert.equal(frame({beat}),blank);
        assert.equal(frame({beat,answer:{...answer,place:'unknown'},secret:{...secret,place:'unknown'}}),blank);
    }
});

test('a question reveals only the token, a recollection adds the actual toy, a search reveals only the site',()=>{
    const hidden = new Proxy({}, { get(){throw Error('opened early');} });
    const guess = token=>frame({beat:'answerGuess',answer:{token,place:answer.place,
        get gift(){throw Error('opened gift');}, get moment(){throw Error('opened moment');}},secret:hidden});
    assert.notEqual(guess('shell'),guess('feather'));
    assert.equal(guess('feather'),frame({beat:'answerGuess',answer,secret}));
    const recall = gift=>frame({beat:'answerRecall',answer:{...answer,gift},secret:hidden});
    assert.notEqual(recall('kite'),recall('plane'));
    assert.equal(recall('kite'),frame({beat:'answerRead',answer}));
    const search = frame({beat:'answerSearch',answer,secret:hidden});
    assert.equal(search,frame({beat:'answerSearch',answer,secret}));
    assert.equal(search,frame({beat:'answerSearch',answer,secret:{...secret,place:'bells'}}));
    assert.notEqual(search,frame({beat:'answerSearch',answer:{...answer,place:'spring'},secret}));
});

test('all six visitors share a neutral nest with distinct actions and independent hands',()=>{
    const nest = (fields={},state={})=>frame({beat:'answerNest',secret:{...secret,...fields},...state});
    assert.equal(new Set(visitors.map(key=>nest({key}))).size,1);
    assert.equal(new Set(['water','knock','fan'].map(move=>nest({move}))).size,1);
    assert.equal(new Set(['water','knock','fan'].map(move=>nest({move},{lit:true}))).size,3);
    assert.equal(new Set([false,true].flatMap(aided=>[false,true].map(lit=>nest({},{aided,lit})))).size,4);
    assert.equal(new Set([nest(),nest({},{knocked:true}),nest({},{knocked:true,aided:true})]).size,3);
    assert.equal(nest({move:'water'},{finder:0,aided:true}),nest({move:'water'},{finder:1,lit:true}));
    assert.equal(nest({move:'fan',index:1},{aided:true}),nest({move:'fan'},{finder:0,lit:true}));
    assert.equal(nest({key:'__proto__'}),nest());
    assert.equal(frame({beat:'answerFind',secret:{...secret,key:'__proto__'}}),frame({beat:'none'}));
});

const marks = ['star','moon','heart'], beatsPerClue = [1,2,3];
const tools = ['tape','ribbon','parcel'], objects = ['boat','kite','bell'];

test('only each inspected seat can reveal its own clue, never the visitor or the next clue',()=>{
    const hidden = new Proxy({}, { get(_,k){throw Error('read too early: '+String(k));} });
    const visitor = {...secret,get key(){throw Error('identified too early');}};
    const nest = {beat:'answerNest',secret:visitor,puzzle:hidden,inspected:[true,true]};
    assert.equal(frame(nest),frame({...nest,inspected:[false,false]}));
    for (const [beat,first,second,xs,ys] of [
        ['answerWho','mark','beats',marks,beatsPerClue],
        ['answerWhy','tool','object',tools,objects],
    ]) {
        const poses = new Set();
        for (const finder of [0,1]) {
            const draw = (fields,inspected)=>frame({beat,secret:visitor,finder,inspected,
                puzzle:Object.assign(Object.create(hidden),fields)});
            const shut = draw({},[false,false]);
            assert.equal(shut,frame(nest));
            const a = [finder===0,finder===1], b = [!a[0],!a[1]];
            const one = xs.map(x=>draw({[first]:x},a));
            const other = ys.map(y=>draw({[second]:y},b));
            assert.equal(new Set([shut,...one,...other]).size,7);
            for (const x of xs) for (const y of ys) {
                const puzzle = {[first]:x,[second]:y};
                assert.equal(draw(puzzle,a),one[xs.indexOf(x)]);
                assert.equal(draw(puzzle,b),other[ys.indexOf(y)]);
                poses.add(draw(puzzle,[true,true]));
            }
        }
        assert.equal(poses.size,18);
    }
});

test('all nine requests still animate for old scenes and for the longer joint rescue',()=>{
    assert.equal(ECHO_TIMES.answerHelped,6600);
    const scenes = new Set();
    for (const key of visitors) for (const tool of tools) for (const object of objects) {
        const scene = {secret:{...secret,key},puzzle:Object.freeze({tool,object})};
        for (const [beat,limit,project] of [
            ['answerFind',4600],['answerHelped',3400],
            ['answerHelped',ECHO_TIMES.answerHelped,{power:'glow',target:'egg'}]
        ]) {
            const draw = (age,reduced)=>frame({...scene,beat,project},age,reduced);
            const settled = draw(limit);
            assert.equal(settled,draw(180000));
            assert.equal(settled,draw(0,true));
            assert.notEqual(settled,draw(limit-100));
            assert.notEqual(draw(1300),draw(700));
            scenes.add(settled);
        }
    }
    assert.equal(scenes.size,visitors.length*9*3);
});

test('six different creatures animate through 4.6 seconds and settle on the reduced motion frame',()=>{
    assert.equal(ECHO_TIMES.answerFind,4600);
    const poses = new Set();
    for (const key of visitors) {
        const scene={beat:'answerFind',secret:Object.freeze({...secret,key})};
        const frames=[0,200,480,940,1350,2100,3000,3950,4510,4600].map(ms=>frame(scene,ms));
        assert.equal(new Set(frames).size,frames.length,key);
        const still=frames.at(-1);
        assert.equal(still,frame(scene,120000),key);
        assert.equal(still,frame(scene,0,true),key);
        assert.equal(still,frame(scene,2300,true),key);
        assert.notEqual(still,frame({...scene,beat:'answerNest'}),key);
        poses.add(JSON.parse(still).map(op=>op[0]).join('/'));
    }
    assert.equal(poses.size,visitors.length);
});
