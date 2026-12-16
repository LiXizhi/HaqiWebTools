import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {startTrail, trailRound, chooseWish, collectWish, finishTrail, matchesSpell, trailLine} from '../js/star_trail_core.js';
import {parseWordLexicon, buildWordIndex, canonicalWord} from '../js/word_lexicon_core.js';
import {assetUrl} from '../js/adventure_media_core.js';
const file = name => readFileSync(new URL('../data/adventure/' + name,import.meta.url),'utf8');
const data = JSON.parse(file('star-trail.json')), trail = data.trails[0];

test('each trail has six distinct WordTree words per language, working artwork and complete lines', () => {
    const catalog = JSON.parse(file('home/catalog.json'));
    const scenery = JSON.parse(file('battle-scenery.json'));
    for(const language of ['zh','en']){
        const index=buildWordIndex(parseWordLexicon(file('locale/word_'+language+'.txt'),language));
        for (const route of data.trails) {
            const seen=new Set();
            for(const id of route.items) {
                const line=trailLine(data,id,language);
                const key=canonicalWord(index,line.word);
                assert.ok(key,id);
                seen.add(key);
                for(const text of [line.request,line.reply]){
                    assert.ok(text.toLowerCase().includes(line.word),text);
                    assert.ok(matchesSpell(text,line,language));
                }
            }
            assert.equal(seen.size,6);
            for (const ref of [scenery.assets[route.scene], ...[route.art,...route.items].map(id=>catalog.items.find(i=>i.id===id).art)]) {
                for(const mode of ['cdn','local']) assert.ok(assetUrl(ref,mode));
            }
        }
    }
});

test('family members choose a real clue each turn, then find all three again with new positions',()=>{
    let run=startTrail(trail,33,'family');
    const album={};
    assert.equal(finishTrail(album,run,'a'),false);
    for(let i=0;i<6;i++) {
        if(i<3) {
            const choose=trailRound(run);
            assert.equal(choose.phase,'choose');
            assert.equal(choose.speaker,i%2);
            assert.equal(choose.choices.length,6-i);
            assert.equal(chooseWish(run,'invalid'),run);
            run=chooseWish(run,choose.choices[0]);
        }
        const {target,choices}=trailRound(run);
        assert.equal(target,run.wishes[i%3]);
        assert.ok(choices.includes(target));
        assert.equal(choices.length,Math.min(6,3+i));
        assert.equal(collectWish(run,'invalid'),run);
        if (i===1) run=collectWish(run,choices.find(id=>id!==target));
        assert.equal(run.step,i);
        run=collectWish(run,target,i===3);
    }
    assert.equal(trailRound(run).phase,'won');
    assert.equal(run.best,5);
    assert.equal(run.spells,1);
    assert.equal(finishTrail(album,run,'a'),true);
    assert.equal(finishTrail(album,run,'a'),false);
    assert.deepEqual(album.picnic.review,[run.wishes[1]]);
    assert.deepEqual(album.picnic.stickers,run.wishes);
    assert.equal(collectWish(run,run.wishes[0]),run);
});

test('solo repeat trips favor new stickers and bring back a missed item without changing the seed',()=>{
    for(let seed=1;seed<50;seed++) {
        const first=startTrail(trail,seed,'solo');
        assert.deepEqual(first,startTrail(trail,seed,'solo'));
        const done=first.order.slice(0,3);
        assert.equal(startTrail(trail,seed,'solo',[],done).order.slice(0,3).some(id=>done.includes(id)),false);
        assert.equal(trailRound(startTrail(trail,seed,'solo',[done[0]],done)).target,done[0]);
    }
});

test('spells accept the named word or complete utterance and reject guesses, negations, and blanks',()=>{
    const line=trailLine(data,'apple','en');
    for(const text of [" APPLE! ","HERE’S AN APPLE.","Can I have an apple?"])assert.ok(matchesSpell(text,line,'en'));
    for(const text of ['','   ','applesauce','apple pear','no apple','I want a pear'])assert.equal(matchesSpell(text,line,'en'),false);
});
