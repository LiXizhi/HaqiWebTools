import assert from 'node:assert/strict';
import {leafBaskets} from '../js/echo_leaf_stories_core.js';

// Use the current guide, not a memorized pairing. Following the mouse
// keeps the original meaning of the observation for all six baskets.
export function followMouse(s,tap,observe=()=>{}){
    assert.equal(s.stage,'trail');
    const {leaf}=s.cross,{scout,story}=leaf;
    const spot=0,sound=s.map[spot].indexOf(0),want=Math.floor(story/3);
    assert.ok(sound>=0);
    observe(s);
    observe(tap(scout,'crossTrace-'+spot));
    const listen=tap(1-scout,'crossTrace-'+sound);
    assert.equal(listen.stage,'listen');
    observe(listen);
    observe(tap(scout,'crossFriend-0'));
    observe(tap(1-scout,'crossFriend-0'));
    const care=tap(scout,'crossFollow');
    assert.equal(care.stage,'care');
    observe(care);
    observe(tap(scout,'crossCare-0'));
    observe(tap(1-scout,'crossCare-0'));
    const guess=tap(1-scout,'crossCarry');
    assert.equal(guess.stage,'guess');
    assert.deepEqual(guess.cross,{...s.cross,leaf:{...leaf,want},care:{friend:0,story,want,spot,sound,plan:0}});
    assert.deepEqual(guess.guesses,[null,null]);
    observe(guess);
    return guess;
}

// Keep the original relay's landing for tests of the routes and promises.
// Both seats select a card from the actual shuffled deal, without replacing
// the draw, advancing the stage by hand or changing either player's guess.
export function matchLeaf(s,tap){
    assert.equal(s.stage,'leaf');
    const {scout}=s.cross.leaf;
    const story=s.deal.stories.findIndex(id=>Math.floor(id/3)===0);
    const bag=s.deal.baskets.findIndex(id=>leafBaskets[id].includes(0));
    assert.ok(story>=0&&bag>=0);
    const first=tap(scout,'crossHide-'+story);
    assert.equal(first.stage,'leaf');
    const second=tap(1-scout,'crossHide-'+bag);
    assert.equal(second.stage,'exchange');
    assert.deepEqual(second.cross.leaf,{scout,story:s.deal.stories[story],bag:s.deal.baskets[bag]});
    const guess=followMouse(tap(scout,'crossPaths'),tap);
    assert.equal(guess.cross.arrives,s.cross.arrives);
    return guess;
}
