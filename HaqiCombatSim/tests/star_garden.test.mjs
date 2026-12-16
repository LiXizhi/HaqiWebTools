import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TRAIL_LANGUAGES} from '../js/star_trail_core.js';
import {gardenPlan,gardenPuzzle,fireflyLayout,touchFirefly,typeGardenWord,gardenVisitor,finishGarden} from '../js/star_garden_core.js';

const file=name=>JSON.parse(readFileSync(new URL('../data/adventure/'+name,import.meta.url),'utf8'));
const data=file('star-trail.json'),picnic=data.trails[0];
const index={aliases:new Map(Object.values(data.items).map(i=>[i.en[0],i.en[0]]))};
const plan=(state,day=100,seed=772)=>gardenPlan(data,picnic,'en',state,index,day,seed);
const solve=entry=>{
    const puzzle=gardenPuzzle(data,entry,'en',77);
    return typeGardenWord(puzzle,puzzle.line.word);
};

test('tracing supports repeated letters and every Chinese, Japanese, Korean and English word on all four routes',()=>{
    for (const language of Object.keys(TRAIL_LANGUAGES)) for(const id of Object.keys(data.items)) {
        let puzzle=gardenPuzzle(data,{id},language,19);
        assert.deepEqual(puzzle,gardenPuzzle(data,{id},language,19));
        assert.ok(puzzle.tiles.length>=5 && puzzle.tiles.length<=10);
        const decoy=puzzle.tiles.findIndex(ch=>!puzzle.letters.includes(ch));
        assert.ok(decoy>=0);
        assert.equal(touchFirefly(puzzle,decoy,true),puzzle);
        assert.equal(touchFirefly(puzzle,-1),puzzle);
        assert.equal(touchFirefly(puzzle,undefined),puzzle);
        puzzle=touchFirefly(puzzle,decoy);
        assert.equal(puzzle.misses,1);
        for (const ch of puzzle.letters) {
            const at=puzzle.tiles.findIndex((tile,i)=>tile===ch && !puzzle.picked.includes(i));
            assert.ok(at>=0);
            puzzle=touchFirefly(puzzle,at,true);
            assert.equal(touchFirefly(puzzle,at),puzzle);
        }
        assert.ok(puzzle.solved);
        assert.ok(!puzzle.typed);
        assert.equal(typeGardenWord(puzzle,puzzle.line.word),puzzle);
        const fresh=gardenPuzzle(data,{id},language,31);
        assert.equal(typeGardenWord(fresh,'   '),fresh);
        assert.equal(typeGardenWord(fresh,'!!'+puzzle.line.word).solved,false);
        assert.ok(typeGardenWord(fresh,puzzle.line.word).typed);
    }
});

test('missed items cross routes, followed by previous WordTree practice, then selected discoveries',()=>{
    const state={starTrails:{school:{review:['pencil','unknown']},party:{stickers:['flower']}},words:{rice:{practiceCount:1}}};
    const before=structuredClone(state);
    const picked=plan(state);
    assert.equal(picked[0].id,'pencil');
    assert.equal(picked[0].missed,true);
    assert.deepEqual(new Set(picked.map(p=>p.id)),new Set(['pencil','flower','rice-bowl']));
    assert.deepEqual(state,before);
    assert.ok(plan({}).every(p=>p.route===picnic.id));
    assert.deepEqual(plan(state),plan(state));
});

test('the garden schedules return visits using real practice and never changes mastery',()=>{
    const state={words:{rice:{practiceCount:1},flower:{practiceCount:2},book:{practiceCount:6}}};
    const picked=plan(state);
    assert.equal(picked.length,3);
    const rounds=picked.map(solve);
    const original=structuredClone(state.words);
    const {id}=rounds[0].entry;
    rounds[0].misses=1;
    assert.equal(finishGarden(state,rounds.slice(1),100,'g0'),false);
    assert.equal(finishGarden(state,[rounds[1],rounds[1],rounds[2]],100,'g0'),false);
    assert.ok(finishGarden(state,rounds,100,'g1'));
    assert.equal(finishGarden(state,rounds,100,'g1'),false);
    assert.deepEqual(state.words,original);
    assert.deepEqual(state.starTrails[rounds[0].entry.route].review,[id]);
    assert.ok(plan(state,100).every(p=>!picked.some(prior=>prior.id===p.id)));
    assert.equal(plan(state,101)[0].id,id);
    assert.equal(plan(state,102).some(p=>p.id==='flower'),false);
    assert.ok(plan(state,103).some(p=>p.id==='flower'));
    assert.equal(plan(state,106).some(p=>p.id==='book'),false);
    assert.ok(plan(state,107).some(p=>p.id==='book'));
    assert.equal(state.starGarden.trips,1);
    assert.equal(state.starGarden.visits,1);
});

test('guests wait across a skipped week and return for same-day replays without duplicate stamps',()=>{
    const state={};
    const guests=data.garden.visitors;
    assert.equal(gardenVisitor(data,null,1).id,guests[0]);
    for (let i=0;i<=guests.length;i++) {
        const day=100+i*8;
        const before=gardenVisitor(data,state.starGarden,day);
        assert.equal(before.id,guests[i%guests.length]);
        assert.equal(before.today,false);
        for (const turn of [1,2]) {
            const rows=plan(state,day,i).map(solve);
            assert.ok(finishGarden(state,rows,day,day+'-'+turn));
            const result=gardenVisitor(data,state.starGarden,day);
            assert.equal(result.id,before.id);
            assert.equal(result.today,true);
            assert.equal(result.found,Math.min(guests.length,i+1));
            assert.equal(result.visits,i+1);
        }
    }
});

test('every visitor and flower uses catalog art and the ten touch targets never overlap',()=>{
    const pets=file('pets.json').pets,catalog=file('home/catalog.json').items;
    for(const id of data.garden.visitors) assert.ok(pets[id].name && pets[id].art.local && pets[id].art.cdn);
    for(const id of data.garden.art) {
        const item=catalog.find(t=>t.id===id);
        assert.ok(item?.art.local && item.art.cdn && item.art.crop);
    }
    for(let count=5;count<=10;count++) {
        const lights=fireflyLayout(count);
        for(const p of lights) for(const q of lights) if (p!==q) assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>21);
    }
});
