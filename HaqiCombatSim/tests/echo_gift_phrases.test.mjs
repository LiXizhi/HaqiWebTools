import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const gifts = {
    followGift: "Let's follow it!",
    whatLeft: 'What did we give it?',
    gaveSun: 'We gave it sunshine!',
    gaveDrop: 'We gave it water!',
    whichBud: 'Which one?',
    howManyDrops: 'How many drops?',
    howManyLights: 'How many lights?',
    dropOne: 'One drop.',
    dropTwo: 'Two drops.',
    dropThree: 'Three drops.',
    rayOne: 'One light.',
    rayTwo: 'Two lights.',
    rayThree: 'Three lights.',
    moreLight: 'More light?',
    moreWater: 'More water?',
    myFlower: "I think it's a flower.",
    myWheel: "I think it's a wheel.",
    yourGuess: 'What do you think?',
    petal: 'Look, a petal!',
    spinning: "It's spinning!",
    sunflower: 'A sunflower!',
    lily: 'A water lily!',
    pinwheel: 'A pinwheel!',
    waterwheel: 'A water wheel!',
    growAgain: 'Can we come back?',
    sameGuess: 'We both got it!',
    youKnew: 'You were right!',
};

test('each gift phrase matches one numbered exchange in the four-language story', () => {
    const draft = readFileSync(new URL('../docs/story/drafts/echo-spring-gifts.md', import.meta.url), 'utf8');
    const rows = draft.split(/\r?\n/).filter(line => line.startsWith('| D-echo-spring-duo-09-'))
        .map(line => line.split('|').slice(1,-1).map(cell => cell.trim()));
    assert.equal(rows.length, Object.keys(gifts).length);
    for (const [i,[id, english]] of Object.entries(gifts).entries()) {
        const number = 'D-echo-spring-duo-09-' + String(i+1).padStart(2, '0');
        const [,occasion,en,zh,ja,ko] = rows.find(([key]) => key === number);
        assert.ok(occasion);
        assert.equal(en, english, id);
        assert.match(zh, /\p{Script=Han}/u);
        assert.match(ja, /[\p{Script=Hiragana}\p{Script=Katakana}]/u);
        assert.match(ko, /\p{Script=Hangul}/u);
        const {icon} = echoPhrase(id);
        for (const [locale, lang, text] of [
            ['en-US','en',en], ['zh-CN','zh',zh], ['ja-JP','ja',ja], ['ko-KR','ko',ko], ['unknown','en',en],
        ]) {
            assert.deepEqual(echoPhrase(id, locale), {id, draft:number, en, zh, text, lang, icon});
        }
    }
});

test('gift pictures distinguish clues, counts, guesses and their four reveals', () => {
    const icons = Object.keys(gifts).map(id => echoPhrase(id).icon);
    assert.equal(new Set(icons).size, icons.length);
    for (const icon of icons) {
        assert.match(icon, /^<svg .*aria-hidden="true".*<path d="M[0-9a-zA-Z .,-]+"\/><\/svg>$/);
    }
    for (const [i,n] of ['One','Two','Three'].entries()) {
        const drops = echoPhrase('drop'+n).icon;
        const rays = echoPhrase('ray'+n).icon;
        assert.equal(drops.match(/Z/g).length, i+1);
        assert.equal(rays.match(/Z/g).length, i+1);
    }
});

test('counting lights and drops preserves flash requests and existing shared responses', () => {
    for (const [id, text] of Object.entries({
        one:'One flash, please.', two:'Two flashes, please.', howMany:'How many flashes?',
        which:'Which side?', left:'On the left.', right:'On the right.',
        wait:'Wait!', ready:"I'm ready.", again:'Again, please.',
        giveSun:'A little sunshine?', giveDrop:'A drop of water?', meetTomorrow:'Meet here tomorrow?',
    })) {
        const prior = echoPhrase(id);
        assert.equal(prior.en, text);
        assert.ok(!Object.values(gifts).includes(text));
        assert.ok(!prior.draft.includes('-09-'));
    }
});
