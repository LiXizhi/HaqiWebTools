import assert from 'node:assert/strict';
import test from 'node:test';
import {leafBaskets,leafItems,leafStories} from '../js/echo_leaf_stories_core.js';
import {guestReading,guestPlans,guestEnding,guestSurprise} from '../js/echo_guest_stories_core.js';

const friends=['小黄鼠','小兔','小鸟'];

test('even an exact observation and a known basket leave three needs and both possible passes',()=>{
    const counts=friends.map(()=>leafItems.map(()=>0));
    const pairs=new Set(),stories=new Set();
    for(const [story,{clue}] of leafStories.entries()){
        const needs=friends.map((name,friend)=>{
            const {want,why}=guestReading(story,friend);
            assert.ok(leafItems[want]&&why.includes(name)&&why.length<=22,clue+' → '+why);
            counts[friend][want]++;
            stories.add(why);
            return want;
        });
        assert.equal(needs[0],Math.floor(story/3),clue);
        assert.equal(new Set(needs).size,3,clue);
        pairs.add(needs.slice(1).join('/'));
        for(const bag of leafBaskets){
            const passes=needs.map(item=>!bag.includes(item));
            assert.equal(new Set(passes).size,2,clue+' + '+bag.map(i=>leafItems[i]).join('和'));
        }
    }
    assert.equal(stories.size,36);
    assert.equal(pairs.size,12,'the rabbit and bird can ask for every ordered pair of different items');
    for(const list of counts)assert.deepEqual(list,[3,3,3,3]);
});

test('each choice pays off twice, with the same guest, sound, place and a distinct return gift',()=>{
    const gifts=['苹果籽','苹果月亮','水泡','水瓶','星星枕','羽毛','彩虹','小船'];
    const sounds=['叮','咚','沙沙'],spots=['树下','桥边','船上'];
    assert.equal(guestPlans.length,leafItems.length);
    for(const plans of guestPlans){
        assert.equal(plans.length,2);
        assert.notEqual(plans[0],plans[1]);
        assert.ok(plans.every(p=>p.length>0&&p.length<=4));
    }
    const now=new Set(),later=new Set();
    for(const story of leafStories.keys())for(const [friend,name] of friends.entries()){
        const {want}=guestReading(story,friend);
        for(const plan of guestPlans[want].keys())for(const [spot,place] of spots.entries()){
            for(const [sound,noise] of sounds.entries()){
                const care={story,friend,want,plan,spot,sound};
                const ending=guestEnding(care),surprise=guestSurprise(care);
                assert.ok(ending.includes(name)&&ending.length<=19,ending);
                assert.ok([place,noise,name,gifts[want*2+plan]].every(x=>surprise.includes(x)),surprise);
                assert.ok(surprise.length<=19,surprise);
                now.add(ending);
                later.add(surprise);
            }
        }
    }
    assert.equal(now.size,friends.length*gifts.length);
    assert.equal(later.size,now.size*spots.length*sounds.length);
});
