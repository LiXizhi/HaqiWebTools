import test from 'node:test';
import assert from 'node:assert/strict';
import {createCrossArt} from '../js/adventure/renderer/echo_cross_art.js';
import {createPaceArt,relayFrame} from '../js/adventure/renderer/echo_pace_art.js';
import {beats,lastCatch,starBeatMs,starCount} from '../js/echo_pace_core.js';

const gust={distance:3,delay:0,boost:1};
const pause={distance:2,delay:1,boost:0};
const plain={distance:2,delay:0,boost:0};
const routes=[1,2,3].flatMap(distance=>[
    ...[0,1,2].map(delay=>({distance,delay,boost:0})),
    ...(distance===1?[]:[{distance,delay:0,boost:1}])
]);
const cross={key:'pathBunny',roots:['path','bunny'],arrives:0,pace:[gust,pause],outlook:[0,1]};
const both=[true,true];

function paint(stage,fields={},extra={},sec=4,reduced=false) {
    const marks=[],stack=[];
    const record=key=>(_,...args)=>marks.push([key,...args]);
    const tools=Object.fromEntries(['oval','path','glint','glow','stamp','drop','question'].map(k=>[k,record(k)]));
    const c={
        globalAlpha:1,lineWidth:2,
        save(){stack.push([this.globalAlpha,this.lineWidth]);marks.push(['save']);},
        restore(){[this.globalAlpha,this.lineWidth]=stack.pop();marks.push(['restore']);},
        clip(){marks.push(['clip']);},
        fillText(...args){marks.push(['text',...args]);},
        scale(x,y){assert.ok(x*y);marks.push(['scale',x,y]);},
        translate(x,y){marks.push(['translate',x,y]);},
        rotate(r){marks.push(['rotate',r]);}
    };
    createCrossArt(tools)(c,{stage,cross:{...cross,...fields},...extra},sec,reduced);
    assert.equal(stack.length,0);
    assert.equal(c.globalAlpha,1);
    assert.equal(c.lineWidth,2);
    for(const n of marks.flat(2))if(typeof n==='number')assert.ok(Number.isFinite(n));
    return JSON.stringify(marks);
}

test('one hint paints just its own route, with no answer or consequence baked in',()=>{
    for(const i of [0,1]) {
        const hints=[!i,!!i],shown=new Set(),covered=new Set();
        for(const route of routes) {
            const pace=[plain,plain];
            pace[i]=route;
            shown.add(paint('guess',{pace},{hints}));
            covered.add(paint('guess',{pace},{hints:hints.map(v=>!v)}));
        }
        assert.equal(shown.size,routes.length);
        assert.equal(covered.size,1);
    }
    for(const hints of [[false,false],[true,false],[false,true],both]) {
        const a=paint('guess',{},{hints});
        const b=paint('guess',{arrives:1,outlook:[1,0],mark:1},{hints});
        assert.ok(a===b);
    }
    assert.ok(paint('guess',{},{hints:[false,false]})===paint('guess',{pace:undefined}));
    assert.ok(paint('peek',{},{seen:both})===paint('peek',{pace:[pause,gust],arrives:1},{seen:both}));
});

test('both travellers hit every beat, including two rests and the two-stone first stride',()=>{
    const noop=()=>{};
    const {trail}=createPaceArt({oval:noop,path:noop,place:noop});
    const c={save:noop,restore:noop,globalAlpha:1};
    const pose=(d,route,b)=>trail(c,d,route,true,(60+340*b)/1000);
    for(const d of [-1,1]) {
        const finish=pose(d,plain,5).x;
        const stride=pose(d,plain,1).x-finish;
        assert.ok(stride*d>0);
        for(const route of routes) for(let b=0;b<=5;b++) {
            const {distance,delay,boost}=route;
            const left=Math.max(0,distance-(b>delay?b-delay+boost:0));
            const actual=pose(d,route,b);
            assert.equal(actual.x,finish+stride*left);
            assert.equal(actual.arrived,left===0);
        }
        assert.equal(pose(d,pause,.5).x,pose(d,pause,0).x);
        assert.ok(pose(d,gust,.5).y<pose(d,gust,0).y);
    }
});

test('a longer path can win and the first star only appears on landing',()=>{
    const star=frame=>JSON.parse(frame).some(([kind,name])=>kind==='stamp'&&name==='star');
    for(const arrives of [0,1]) {
        const fields={arrives,pace:arrives?[pause,gust]:[gust,pause]};
        const show=(sec,reduced)=>paint('open',fields,{},sec,reduced);
        assert.equal(star(show(.73)),false);
        assert.equal(star(show(.74)),true);
        assert.ok(show(.74)!==show(1.08));
        assert.ok(show(2.1)===show(0,true));
        assert.ok(show(2.1)===show(8));
        assert.ok(show(2.1)===paint('open',fields,{hints:both,scanned:both},2.1));
    }
});

test('the moving star counts both paths in order, including ties, rests and gusts',()=>{
    for(const starter of [0,1])for(const a of routes)for(const b of routes) {
        const pace=[a,b],total=starCount(pace);
        const story={pace,starter,arrives:lastCatch(pace,starter)};
        const at=ms=>relayFrame(story,ms/1000,false);
        assert.equal(at(0).count,0);
        for(let beat=1;beat<=total;beat++) {
            const frame=at(50+starBeatMs*beat);
            assert.equal(frame.count,beat);
            assert.equal(frame.to,(starter+beat-1)%2);
            assert.deepEqual(frame.ticks,[Math.min(beat,beats(a)),Math.max(0,beat-beats(a))]);
        }
        const end=at(360+starBeatMs*total);
        assert.equal(end.to,story.arrives);
        assert.deepEqual(end,relayFrame(story,0,true));
    }
});

test('one visible route gives the same picture for both catches, even with a known starter',()=>{
    for(const starter of [0,1])for(const i of [0,1]) {
        const hints=[!i,!!i];
        const drawings=[plain,pause].map(r=>{
            const pace=i?[r,gust]:[gust,r];
            const story={pace,starter,arrives:lastCatch(pace,starter)};
            const open=ms=>paint('open',story,{},ms/1000);
            const end=open(360+starBeatMs*starCount(pace));
            assert.equal(end,paint('open',story,{},0,true));
            assert.ok(JSON.parse(end).some(([k,v])=>k==='text'&&v===String(starCount(pace))));
            assert.ok(open(450)!==end);
            return {hidden:paint('guess',story,{hints}),end};
        });
        assert.ok(drawings[0].hidden===drawings[1].hidden);
        assert.ok(drawings[0].end!==drawings[1].end);
    }
});

test('each reason travels from the original choice to the speaking side on reunion',()=>{
    const extra={first:1},kinds=[null,'A','B','chance','risk'];
    const gifts=new Set();
    for(const left of kinds)for(const right of kinds) {
        const why=[left&&{pick:1,kind:left},right&&{pick:0,kind:right}];
        const only=stage=>paint(stage,{why},extra);
        for(const stage of ['peek','help','won','return'])assert.ok(only(stage)===paint(stage,{},extra));
        const end=only('both');
        gifts.add(end);
        assert.ok(end===paint('both',{why},extra,0,true));
        if(left) {
            const switched=[{...why[0],pick:0},why[1]];
            const mid=v=>paint('both',{why:v},extra,.55);
            assert.ok(mid(switched)!==mid(why));
        }
    }
    assert.equal(gifts.size,25);
});

test('each scan reveals only its own future, then only the deferred future persists',()=>{
    const signs=[[0,0],[0,1],[1,0],[1,1]];
    const count=scanned=>new Set(signs.map(outlook=>paint('help',{outlook},{scanned}))).size;
    assert.equal(count([false,false]),1);
    assert.equal(count([true,false]),2);
    assert.equal(count([false,true]),2);
    assert.equal(count(both),4);
    for(const first of [0,1]) for(const stage of ['won','return','both']) {
        const frames=signs.map(outlook=>paint(stage,{outlook},{first}));
        assert.equal(new Set(frames).size,2);
        for(const [i,outlook] of signs.entries()) {
            const deferred=[...outlook];
            deferred[first]=null;
            const recall=(sec,reduced)=>paint(stage,{pace:undefined,outlook:deferred},{first},sec,reduced);
            assert.ok(frames[i]===recall(0,true));
            assert.ok(frames[i]===recall(1.65));
            if(stage==='both')assert.ok(recall(.5)!==frames[i]);
        }
    }
});

test('the missing hand on a return is visible for either partner, including legacy visits',()=>{
    for(const outlook of [undefined,[null,0],[null,1]]) {
        const frames=[[false,false],[true,false],[false,true],both].map(readyPair=>
            paint('return',{outlook,pace:undefined},{first:0,readyPair}));
        assert.equal(new Set(frames).size,4);
    }
});
