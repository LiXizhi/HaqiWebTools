import assert from 'node:assert/strict';
import test from 'node:test';
import {leafFrame} from '../js/adventure/renderer/echo_leaf_art.js';
import {relayFrame} from '../js/adventure/renderer/echo_pace_art.js';
import {leafBaskets,leafStories} from '../js/echo_leaf_stories_core.js';
import {starCount,starBeatMs} from '../js/echo_pace_core.js';

const gust={distance:2,delay:0,boost:1};
const nap={distance:3,delay:2,boost:0};
const plain={distance:2,delay:0,boost:0};
const seats=[0,1];

test('the last ordinary catcher opens the named basket and the mouse gets its own item on either bank',()=>{
    let stop=0,fly=0;
    for(const pace of [[nap,nap],[gust,gust],[gust,plain]])
        for(const starter of seats)for(const scout of seats)
            for(const story of leafStories.keys())for(const bag of leafBaskets.keys()){
                const count=starCount(pace);
                const last=count%2?starter:1-starter;
                const need=Math.floor(story/3),contents=leafBaskets[bag];
                const arrives=contents.includes(need)?last:1-last;
                const cross={pace,starter,arrives,leaf:{scout,story,bag}};
                const age=(360+starBeatMs*count)/1000;
                const at=(sec,reduced=false)=>leafFrame(cross,relayFrame(cross,sec,reduced),sec,reduced);
                assert.equal(at(age-.31),undefined);
                const ending=at(age+1.6);
                assert.deepEqual(ending,at(0,true));
                assert.deepEqual(ending,at(20));
                assert.equal(ending.arrives,arrives);
                assert.equal(ending.need,need);
                assert.deepEqual(ending.items[last],contents);
                assert.deepEqual(ending.items.flat().sort(),[0,1,2,3]);
                assert.ok(ending.items[arrives].includes(need));
                assert.equal(ending.again,last!==arrives);
                if(ending.again)fly++;else stop++;
            }
    assert.equal(fly,432);
    assert.equal(stop,432);
});

test('the baskets appear before the extra flight and the gift leaves only after landing',()=>{
    const cross={pace:[gust,plain],starter:1,arrives:0,leaf:{story:10,bag:0,scout:0}};
    const pass=relayFrame(cross,0,true),at=n=>leafFrame(cross,pass,pass.end+n);
    assert.equal(at(0),undefined);
    assert.ok(at(.15).appear>0&&at(.15).appear<1);
    assert.equal(at(.37).appear,1);
    assert.equal(at(.37).move,0);
    assert.ok(at(.69).move>0&&at(.69).move<1);
    assert.equal(at(.69).take,0);
    assert.equal(at(1.2).move,1);
    assert.ok(at(1.2).take>0&&at(1.2).take<1);
    assert.equal(at(1.61).settle,1);
    for(const leaf of [undefined,{}, {story:2},{story:-1,bag:2},{story:10,bag:6},{story:10,bag:5}])
        assert.equal(leafFrame({...cross,leaf},pass,4),undefined);
});
