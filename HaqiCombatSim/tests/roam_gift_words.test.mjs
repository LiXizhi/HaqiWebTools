import test from 'node:test';
import assert from 'node:assert/strict';
import {giftWords,guestWords} from '../js/roam_gift_words_core.js';
import {gifts,ways,guests,privateSign} from '../js/roam_gift_core.js';
import {readFile} from 'node:fs/promises';
import {loadLocaleFiles,textFor} from '../js/locale.js';
import {roamPlaces} from '../js/roam_places_core.js';
import {wonders} from '../js/roam_core.js';

const dialogue=['detail','question','invite','after'];
const guestNames={duck:'duck',kite:'kite',boat:'boat',firefly:'firefl(?:y|ies)',sprout:'sprout',star:'star'};
function bilingual(pair){
    assert.equal(pair.length,2);
    const [en,zh]=pair;
    assert.match(en,/^[A-Z].*[.?!]$/);
    assert.ok(en.length<=96,en);
    assert.match(zh,/\p{Script=Han}.*[。！？]$/u);
}

test('each gift and reply produces a distinct story in the recipient’s voice',()=>{
    const fields=['clue',...dialogue,'why'];
    const variants=Object.fromEntries(fields.map(key=>[key,new Set()]));
    for(const [gift,[name,en]] of Object.entries(gifts))for(const way of Object.keys(ways)){
        const story=giftWords(gift,way);
        assert.ok(story.clue.includes(name),story.clue);
        assert.match(story.why,/\p{Script=Han}/u);
        for(const field of dialogue)bilingual(story[field]);
        assert.match(story.detail[0],/\byou(r)?\b/i);
        assert.ok(story.detail[0].includes(en),story.detail[0]);
        assert.match(story.question[0],/\?$/);
        assert.match(story.question[1],/？$/);
        assert.match(story.after[0],/tomorrow\?/i);
        assert.ok(story.after[1].includes('明天'));
        for(const field of fields){
            const value=Array.isArray(story[field])?story[field][0]:story[field];
            variants[field].add(value);
        }
    }
    for(const field of fields)assert.equal(variants[field].size,12,field);
});

test('the invitation does not assign a meeting point or identify the visitor',()=>{
    for(const gift of Object.keys(gifts))for(const way of Object.keys(ways)){
        const story=giftWords(gift,way);
        const preview=[story.clue,...story.detail,...story.question,...story.invite].join(' ');
        assert.ok(!roamPlaces.some(p=>preview.includes(p.name)||preview.includes(p.en)),preview);
        for(const [kind,name] of Object.entries(guests)){
            // A star can be the keepsake inside the envelope too.
            if(kind===gift)continue;
            assert.ok(!preview.includes(name),preview);
            assert.doesNotMatch(preview,new RegExp('\\b'+guestNames[kind]+'s?\\b','i'));
        }
    }
});

test('all six on-site reveals name the actual guest and invite an open question about helping',()=>{
    assert.deepEqual(Object.keys(guests).sort(),Object.keys(wonders).sort());
    for(const [kind,name] of Object.entries(guests)){
        const pair=guestWords(kind);
        bilingual(pair);
        assert.ok(pair[1].includes(name),pair[1]);
        assert.match(pair[0],new RegExp('\\b'+guestNames[kind]+'\\b','i'));
        assert.match(pair[0],/[.!] (How|What) .+\?$/);
        assert.match(pair[1],/？$/);
    }
});

test('unknown choices produce no lines, and editing one card cannot affect another visit',()=>{
    for(const bad of [null,undefined,'constructor','__proto__','unknown',['star']]){
        assert.equal(giftWords(bad,'light'),null);
        assert.equal(giftWords('feather',bad),null);
        assert.equal(guestWords(bad),null);
    }
    const original=giftWords('shell','listen'),guest=guestWords('duck');
    const card=giftWords('shell','listen'),visitor=guestWords('duck');
    for(const field of dialogue)card[field][0]='';
    visitor[1]='';
    assert.deepEqual(giftWords('shell','listen'),original);
    assert.deepEqual(guestWords('duck'),guest);
});

test('all routes, guests and shared signs have local explanations and retain the original English prompt',async()=>{
    const locales=['en','ja','ko'];
    await loadLocaleFiles(locales,file=>readFile(new URL('../'+file,import.meta.url),'utf8'));
    function translated(zh,english){
        for(const lang of locales){
            const s=textFor(zh,lang);
            assert.ok(s&&s!==zh,lang+' missing '+zh);
            if(english&&lang==='en')assert.equal(s,english,zh);
        }
    }
    for(const gift of Object.keys(gifts))for(const way of Object.keys(ways)){
        const story=giftWords(gift,way);
        translated(story.clue);
        translated(story.why);
        for(const field of dialogue)translated(story[field][1],story[field][0]);
    }
    for(const guest of Object.keys(guests)){
        const [en,zh]=guestWords(guest);
        translated(zh,en);
    }
    for(let i=0;i<12;i++){
        const {en,zh}=privateSign({signs:[i]},0);
        translated(zh,en);
    }
    for(const key of ['换个约法','取消约定？','藏一封明天的信','给朋友的回应','赴约找信','问 TA','说出线索','去揭晓'])translated(key);
});
