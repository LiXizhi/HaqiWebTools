import assert from 'node:assert/strict';
import test from 'node:test';
import {islands} from '../js/tide_tales_core.js';
import {moments} from '../js/tide_moment_tales_core.js';

test('each pair of shores has nine distinct moments in either language',()=>{
    assert.equal(moments.length,islands.length);
    for(const [i,{sounds,signs}] of moments.entries()){
        const {name,places,clues}=islands[i];
        assert.equal(sounds.length,3,name);
        assert.equal(signs.length,3,name);
        const named=new Set([...places.map(p=>p.zh),...clues.flat().map(c=>c.title)]);
        for(const {zh,en} of [...sounds,...signs]){
            assert.match(zh,/^\p{Script=Han}{2,4}$/u);
            assert.ok(!named.has(zh),name+' '+zh);
            // Only a noun phrase follows "Did you hear ...?" or "I saw ...".
            assert.match(en,/^[a-z]+(?: [a-z]+)*$/);
            assert.doesNotMatch(en,/^(?:i |did |can |do |there |a [aeiou]|an [^aeiou])/);
        }
        for(const lang of ['en','zh']){
            const pairs=sounds.flatMap(sound=>signs.map(sign=>sound[lang]+' / '+sign[lang]));
            assert.equal(new Set(pairs).size,9,name+' '+lang);
        }
    }
});

test('each island gives three different updates and two short invitations about that story',()=>{
    const topics=[
        ['鲸尾港','whales','bubbles'],['萤灯林','owl','fireflies'],
        ['云朵磨坊','planes','kite'],['珊瑚湾','Grandma','pearls'],
        ['雪松站','train','penguin'],['星雨塔','write','water'],
    ];
    assert.equal(moments.length,topics.length);
    for(const [i,{beats,visits}] of moments.entries()){
        const [name,...words]=topics[i];
        assert.equal(islands[i].name,name);
        assert.equal(beats.length,3,name);
        assert.equal(visits.length,2,name);
        for(const {zh,en} of [...beats,...visits]){
            assert.match(zh,/^\p{Script=Han}[\p{Script=Han}，]*[。？]$/u);
            assert.match(en,/^[A-Z][a-zA-Z ',-]*[.?]$/);
            assert.ok(zh.length<=17,zh);
            assert.ok(en.length<=38,en);
        }
        for(const {zh,en} of beats){
            assert.match(zh,/。$/);
            assert.match(en,/\.$/);
        }
        for(const {zh,en} of visits){
            assert.match(zh,/？$/);
            assert.match(en,/\?$/);
        }
        for(const word of words)assert.ok(visits.some(v=>v.en.split(/[ ?]/).includes(word)),word);
        for(const lang of ['en','zh']){
            assert.equal(new Set(beats.map(b=>b[lang])).size,3,name+' '+lang);
            assert.equal(new Set(visits.map(v=>v[lang])).size,2,name+' '+lang);
        }
    }
});
