import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';
import {visitors, moves, spots} from '../js/echo_day_core.js';
import {memoryLines, readMoment, talkAbout, toyKeys} from '../js/echo_memory_core.js';

const spoken = {
    mRemember: 'Remember this?',
    mWhere: 'Where were we?',
    mTree: 'By the tree!',
    mBell: 'By the bell!',
    mSpring: 'At the spring!',
    mWhat: 'What did we do?',
    mOne: 'We made it flash once.',
    mTwo: 'We made it flash twice.',
    mTap: 'We tapped it.',
    mBlow: 'We blew on it.',
    mSplash: 'We splashed it.',
    mLight1: 'We used one light.',
    mLight2: 'We used two lights.',
    mLight3: 'We used three lights.',
    mWater1: 'We used one drop.',
    mWater2: 'We used two drops.',
    mWater3: 'We used three drops.',
    mGuess: 'What did we guess?',
    mChanged: 'I changed my mind!',
    mDifferent: 'We guessed different things!',
    mSame: 'We had the same guess!',
    mRescue: 'We saved them!',
    mBloom: 'Remember what grew?',
    mToy: 'Remember what we opened?',
    mFriend: 'Remember who we found?',
    mWish: "Let's go back!",
    mAgain: 'Show me again!',
    mWind: "What if it's windy?",
    mRain: 'What if it rains?',
    mFly: 'Let it fly!',
    mWet: 'Let it rain!',
    mSwing: 'A swing!',
    mShip: 'A star boat!',
    mParasol: 'A flower umbrella!',
    mTrain: 'A tiny train!',
    mOurs: 'We made that!',
    mFromYou: 'You gave me that!',
    mTogether: 'We did it together!',
    mFox: 'We found a fox!',
    mWhale: 'We found a whale!',
    mOwl: 'We found an owl!',
    mBunny: 'We found a bunny!',
    mKitten: 'We found a kitten!',
    mTurtle: 'We found a turtle!',
    mThanks: 'Thanks for helping me!',
    mYou: 'You helped me!',
    mMiss: 'We took a wrong turn!',
};

test('each memory prompt and response matches its illustrated four-language story line', () => {
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-memories.md', import.meta.url), 'utf8');
    const rows = doc.split(/\r?\n/).filter(line=>line.startsWith('| D-echo-spring-duo-11-'))
        .map(line=>line.split('|').slice(1,-1).map(cell=>cell.trim()));
    const entries = Object.entries(spoken);
    const icons = new Set();
    assert.equal(rows.length, entries.length);
    for (const [i,[id,expected]] of entries.entries()) {
        const draft = 'D-echo-spring-duo-11-' + String(i + 1).padStart(2,'0');
        const matches = rows.filter(row=>row[0]===draft);
        assert.equal(matches.length, 1, draft);
        const [,scene,en,zh,ja,ko] = matches[0];
        assert.ok(scene, draft);
        assert.equal(en, expected, id);
        assert.match(zh, /\p{Script=Han}/u);
        assert.match(ja, /[\p{Script=Hiragana}\p{Script=Katakana}]/u);
        assert.match(ko, /\p{Script=Hangul}/u);
        const {icon} = echoPhrase(id);
        assert.match(icon, /^<svg .*aria-hidden="true".*<path d="M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+"\/><\/svg>$/);
        assert.ok(!icons.has(icon), id);
        icons.add(icon);
        for (const [locale,lang,text] of [
            ['en-US','en',en], ['zh-CN','zh',zh], ['ja-JP','ja',ja], ['ko-KR','ko',ko], ['unlisted','en',en],
        ]) {
            assert.deepEqual(echoPhrase(id,locale), {id,draft,en,zh,text,lang,icon}, id+' '+locale);
            if (en.endsWith('?')) assert.match(text, /[?？]$/);
            assert.doesNotMatch(text, /yesterday|昨天|昨日|어제/i, 'a reopened memory need not be from yesterday');
        }
    }
});

test('past-tense prompts preserve the original discovery, amount and choice clues', () => {
    for (const animal of visitors) {
        const phrase = echoPhrase('m'+animal[0].toUpperCase()+animal.slice(1));
        assert.ok(phrase);
        assert.match(phrase.en, /^We found an? /);
        assert.ok(phrase.en.endsWith(animal+'!'));
        assert.notEqual(phrase.icon, echoPhrase(animal).icon);
    }
    for (const [name,original] of [['Light','ray'],['Water','drop']]) {
        for (const [i,amount] of ['One','Two','Three'].entries()) {
            const clue = echoPhrase(original+amount);
            const retold = echoPhrase('m'+name+(i+1));
            assert.equal(retold.en,'We used '+clue.en.toLowerCase());
            assert.notEqual(retold.icon, clue.icon);
        }
    }
    for (const lang of ['en','zh','ja','ko']) {
        for (const ids of [
            ['mTree','mBell','mSpring'], ['mTap','mBlow','mSplash'], ['mOne','mTwo'],
            ['mLight1','mLight2','mLight3'], ['mWater1','mWater2','mWater3'],
            ['mSame','mDifferent','mChanged'], ['mWind','mRain'], ['mSwing','mShip','mParasol','mTrain'],
        ]) {
            assert.equal(new Set(ids.map(id=>echoPhrase(id,lang).text)).size,ids.length);
        }
    }
});

test('recollections always have speakable lines and only the original recipient thanks the giver', () => {
    const place = spots[0];
    const moments = [
        ...['one','two'].map(key=>({type:'rescue',key,place:'spring'})),
        ...visitors.flatMap(key=>moves.map(detail=>({type:'friend',key,place,detail}))),
        ...['sunflower','pinwheel','lily','waterwheel'].flatMap(key=>
            [1,2,3].map(detail=>({type:'bloom',key,place,detail}))),
        ...toyKeys.map(key=>({type:'toy',key,place,detail:[key,key]})),
        {type:'toy',key:'plane',place,detail:['kite','plane'],changed:0},
        {type:'toy',key:'kite',place,detail:['kite','plane']},
        {type:'friend',key:'owl',place,detail:'tap',miss:true},
    ];
    const ids = new Set();
    function check(lines) {
        assert.ok(lines.length > 0 && lines.length <= 2);
        for (const id of lines) ids.add(id);
    }
    for (const moment of moments) {
        assert.ok(readMoment(moment));
        for (const recipient of [0,1]) for (const i of [0,1]) {
            check(talkAbout(moment,i,recipient));
            const memory = {moment,gift:'boat',recipient,owner:1-recipient,seen:[true,true]};
            for (const phase of ['memoryOffer','memoryLook','memoryFind']) check(memoryLines({phase,memory},i));
            for (const weather of ['wind','rain']) {
                check(memoryLines({phase:'memorySky',memory:{...memory,weather}},i));
            }
            const after = memoryLines({phase:'memoryRise',memory},i);
            assert.equal(after.includes('mFromYou'),i===recipient);
            check(after);
        }
    }
    for (const id of ids) for (const lang of ['en','zh','ja','ko']) {
        const phrase = echoPhrase(id,lang);
        assert.equal(phrase?.lang,lang,id);
        assert.ok(phrase.text.trim(),id);
    }
});
