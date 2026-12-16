import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canonicalWord,buildWordIndex,parseWordLexicon} from '../js/word_lexicon_core.js';
import {TRAIL_LANGUAGES} from '../js/star_trail_core.js';
import {COMPASS,POND_STEPS,startPond,pondRound,hopPond,pondAnswer,finishPond,directionWalk} from '../js/star_pond_core.js';
import {createGardenCompanion} from '../js/learning/garden_companion.js';

const file=name=>readFileSync(new URL('../data/adventure/'+name,import.meta.url),'utf8');
const {pond}=JSON.parse(file('star-trail.json'));
const compass=Object.keys(COMPASS);

test('each path visits all four directions in each role and keeps every possible jump on the pond',()=>{
    for(let seed=1;seed<=512;seed++) {
        let run=startPond(seed);
        assert.deepEqual(run,startPond(seed));
        assert.deepEqual(new Set(run.path.slice(0,4)),new Set(compass));
        assert.deepEqual(new Set(run.path.slice(4)),new Set(compass));
        assert.notEqual(run.path[0],run.path[4]);
        assert.equal(hopPond(run,run.path[0],true),run);
        for (let i=0;i<POND_STEPS;i++) {
            const {target,pads,words,phase}=pondRound(run);
            assert.equal(phase,i<4?'jump':'tell');
            assert.deepEqual(new Set(words),new Set(compass));
            assert.equal(pads.length,4);
            for(const p of pads) {
                assert.ok(p.x>=0 && p.y>=0 && p.x<5 && p.y<5);
                assert.equal(Math.abs(p.x-run.x)+Math.abs(p.y-run.y),1);
            }
            assert.equal(hopPond(run,'invalid'),run);
            assert.equal(finishPond({},run,'early'),false);
            run=hopPond(run,target,i>=4);
            assert.equal(run.step,i+1);
        }
        assert.equal(pondRound(run).phase,'won');
        assert.deepEqual([run.x,run.y,run.clean,run.spells],[2,2,7,4]);
        assert.equal(hopPond(run,'north'),run);
    }
});

test('the four words resolve to distinct existing entries for each language, with no guess credit',()=>{
    for (const lang of Object.keys(TRAIL_LANGUAGES)) {
        const lexicon=buildWordIndex(parseWordLexicon(file('locale/word_'+lang+'.txt'),lang));
        let run=startPond(33);
        const keys=new Set();
        assert.ok(pond.ask[lang] && pond.end[lang]);
        for (const direction of run.path) {
            const [word,command,description]=pond[direction][lang];
            const key=canonicalWord(lexicon,word);
            assert.ok(key,lang+' '+word);
            keys.add(key);
            assert.ok(command.toLowerCase().includes(word));
            assert.ok(description.toLowerCase().includes(word));
            const answer=t=>pondAnswer(pond,run,lang,t);
            if (run.step<4) assert.equal(answer(word),null);
            else {
                assert.equal(answer('  '),null);
                assert.equal(answer(word),direction);
                assert.equal(answer(command),direction);
                assert.equal(answer(pond[compass.find(d=>d!==direction)][lang][0]),'miss');
                assert.equal(answer(word+' x'), 'miss');
            }
            run=hopPond(run,direction);
        }
        assert.equal(keys.size,4);
        assert.equal(pondAnswer(pond,run,lang,'north'),null);
    }
});

test('a second miss gives a hint, never moves the visitor or inflates the score',()=>{
    let run=startPond(216);
    run=hopPond(run,run.path[0]);
    const wrong=compass.find(id=>id!==run.path[1]);
    const old=run;
    run=hopPond(hopPond(run,wrong),wrong);
    assert.deepEqual([run.step,run.x,run.y],[old.step,old.x,old.y]);
    assert.ok(run.help);
    while(run.step<POND_STEPS) run=hopPond(run,run.path[run.step]);
    const book={};
    assert.equal(finishPond(book,run,'trip'),true);
    assert.equal(finishPond(book,run,'trip'),false);
    assert.deepEqual(book.starPond,{id:'trip',best:6,trips:1});
    assert.equal(run.spells,0);
});

test('a local guest speaks about actual movement, pauses under panels, and leaves on role change',()=>{
    const origin={x:0,y:0};
    assert.equal(directionWalk(origin,{x:-75,y:10}),'west');
    assert.equal(directionWalk(origin,{x:2,y:60}),'south');
    assert.equal(directionWalk(origin,{x:6,y:-80}),'north');
    assert.equal(directionWalk(origin,{x:39,y:0}),null);
    assert.equal(directionWalk(origin,{x:80,y:80}),'reset');
    assert.equal(directionWalk(origin,{x:272,y:0}),'reset');
    const ctx={world:{},roleEpoch:1,stage:'world',save:{position:{...origin}},renderer:{worldToScreen:p=>p}};
    const spoken=[],events=[];
    const view={place(){},speak:text=>spoken.push(text),visible:on=>events.push(on),quiet(){},dispose:()=>events.push('left')};
    const follower=createGardenCompanion({canvas:{},getContext:()=>ctx,makeView:()=>view});
    const advance=(x,y)=>{ctx.save.position={x,y};follower.tick(ctx,.1,true);};
    follower.start({visitor:'pet',pond,language:'en',native:'zh'});
    advance(49,2);
    advance(100,2);
    ctx.panel='inventory';
    advance(100,67);
    ctx.panel=null;
    advance(100,67);
    advance(100,1);
    ctx.roleEpoch++;
    advance(100,51);
    assert.deepEqual(spoken,[pond.end.en,pond.east.en[2],pond.north.en[2]]);
    assert.deepEqual(events,[false,true,'left']);
    assert.deepEqual(Object.keys(ctx.save),['position']);
});
