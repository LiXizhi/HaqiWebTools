import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const toys = {
    Kite:'A kite', Boat:'A sailboat', Lantern:'A lantern', Umbrella:'An umbrella',
    Balloon:'A balloon', Plane:'A paper airplane', Crown:'A crown', Pinwheel:'A paper pinwheel',
};
const words = {
    pSky: 'It flies.',
    pWater: 'It floats on water.',
    pHead: 'You wear it on your head.',
    pStick: 'It has a handle.',
    pGlow: 'It lights up.',
    pSpin: 'It spins.',
    pString: 'It has a string.',
    pFold: "It's folded.",
    pShow: 'What did you find?',
    pHint: 'Can I have a hint?',
    pYou: 'You open it this time!',
    pMe: 'Can I open it?',
    pMine: 'Did you make this?',
    pFor: 'For you!',
    pSecret: 'I made you something.',
    pTomorrow: 'No peeking until tomorrow!',
    pThanks: 'I love it!',
    pTogether: 'What could it be?',
    pKnew: 'I knew it!',
    pWow: 'What a surprise!',
    pRound: "It's round.",
    pPoints: 'It has pointy tips.',
    pAbove: 'It goes above your head.',
    pSmile: 'You make me smile.',
    pBrave: "You're so brave!",
    pAdventure: "Let's go on another adventure!",
    pRemember: 'I remembered what you like.',
    pTail: 'It has a tail.',
    pDry: 'It keeps you dry.',
    pPop: 'It can pop!',
    pWings: 'It has wings.',
};
const phrases = [
    ...Object.entries(toys).map(([id,name])=>['p'+id, name+'?']),
    ...Object.entries(toys).map(([id,name])=>['pFound'+id, name+'!']),
    ...Object.entries(words),
];

test('paper toys, clues, dialogue and folded messages match stable story numbers in all four languages', () => {
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-pockets.md', import.meta.url), 'utf8');
    const rows = doc.split(/\r?\n/).filter(line=>line.startsWith('| D-echo-spring-duo-10-'))
        .map(line=>line.split('|').slice(1,-1).map(cell=>cell.trim()));
    assert.equal(rows.length, phrases.length);
    for (const [i,[id,english]] of phrases.entries()) {
        const draft = 'D-echo-spring-duo-10-' + String(i+1).padStart(2,'0');
        const match = rows.find(([number])=>number===draft);
        assert.ok(match, id);
        const [,occasion,en,zh,ja,ko] = match;
        assert.ok(occasion);
        assert.equal(en, english, id);
        assert.match(zh, /\p{Script=Han}/u);
        assert.match(ja, /[\p{Script=Hiragana}\p{Script=Katakana}]/u);
        assert.match(ko, /\p{Script=Hangul}/u);
        const {icon} = echoPhrase(id);
        for (const [locale,lang,text] of [
            ['en-US','en',en], ['zh-CN','zh',zh], ['ja-JP','ja',ja], ['ko-KR','ko',ko], ['unknown','en',en],
        ]) {
            assert.deepEqual(echoPhrase(id,locale), {id,draft,en,zh,text,lang,icon});
        }
    }
});

test('guesses and reveals use distinct local icons and punctuation without changing the earlier pinwheel', () => {
    const icons = phrases.map(([id])=>echoPhrase(id).icon);
    assert.equal(new Set(icons).size, icons.length);
    for (const icon of icons) assert.match(icon, /^<svg .*aria-hidden="true".*<path d="M[0-9a-zA-Z .,-]+"\/><\/svg>$/);
    for (const suffix of Object.keys(toys)) {
        for (const lang of ['en','zh','ja','ko']) {
            assert.match(echoPhrase('p'+suffix,lang).text, /[?？]$/);
            assert.match(echoPhrase('pFound'+suffix,lang).text, /[!！]$/);
        }
    }
    assert.equal(echoPhrase('pinwheel').en, 'A pinwheel!');
    assert.equal(echoPhrase('pinwheel').draft, 'D-echo-spring-duo-09-23');
    assert.notEqual(echoPhrase('pFoundPinwheel').icon, echoPhrase('pinwheel').icon);
});

test('each toy has one optional hint, keeping the four earlier hint numbers', () => {
    const extra = [
        ['风筝','pTail',44], ['帆船','pWater',18], ['灯笼','pGlow',21], ['雨伞','pDry',45],
        ['气球','pPop',46], ['纸飞机','pWings',47], ['王冠','pHead',19], ['纸风车','pSpin',22],
    ];
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-pockets.md', import.meta.url), 'utf8');
    const rows = doc.split(/\r?\n/).map(line => line.split('|').map(cell=>cell.trim()));
    for (const [name, id, number] of extra) {
        const hint = echoPhrase(id);
        assert.equal(hint.draft, 'D-echo-spring-duo-10-' + number);
        assert.equal(rows.find(cells=>cells[1]===name)?.[4], hint.en);
    }
});

test('the shared clues, extra hints and the four optional notes never name the hidden toy', () => {
    for (const id of Object.keys(words)) {
        const phrase = echoPhrase(id);
        assert.doesNotMatch(phrase.en,/kite|sailboat|lantern|umbrella|balloon|airplane|crown|pinwheel/i);
        assert.doesNotMatch(phrase.zh,/风筝|帆船|灯笼|雨伞|气球|纸飞机|王冠|纸风车/);
        assert.doesNotMatch(echoPhrase(id,'ja').text,/凧|ヨット|ちょうちん|傘|風船|紙飛行機|王冠|かざぐるま/);
        assert.doesNotMatch(echoPhrase(id,'ko').text,/연|돛단배|종이등|우산|풍선|종이비행기|왕관|바람개비/);
    }
});
