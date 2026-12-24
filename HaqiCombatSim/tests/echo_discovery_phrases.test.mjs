import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const ids = [
    'meetTomorrow', 'tomorrowYes', 'welcomeBack', 'missedYou', 'exploreNext', 'leadWay',
    'whereNext', 'tryWhat', 'tapIt', 'blowIt', 'splashIt', 'giveSun', 'giveDrop', 'yesPlease',
    'tryAgain', 'guessWhat', 'showMe', 'whale', 'fox', 'owl', 'bunny', 'kitten', 'turtle',
    'favorite', 'oneMore', 'maybeNext', 'ourGift', 'remembers',
];

test('each discovery intent matches its four spoken lines under a stable story number', () => {
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-discovery.md', import.meta.url), 'utf8');
    const rows = doc.split(/\r?\n/).filter(line => line.startsWith('| D-echo-spring-duo-'))
        .map(line => line.split('|').slice(1,-1).map(cell => cell.trim()));
    for (const [i,id] of [...ids,'together'].entries()) {
        const number = id === 'together' ? '06-10' : '08-' + String(i+1).padStart(2, '0');
        const draft = 'D-echo-spring-duo-' + number;
        const matches = rows.filter(([key]) => key === draft);
        assert.equal(matches.length, 1, draft);
        const [,occasion,en,zh,ja,ko] = matches[0];
        assert.ok(occasion);
        assert.match(en, /^[A-Za-z ,'.?!]+$/);
        assert.match(zh, /\p{Script=Han}/u);
        assert.match(ja, /[\p{Script=Hiragana}\p{Script=Katakana}]/u);
        assert.match(ko, /\p{Script=Hangul}/u);
        const {icon} = echoPhrase(id);
        for (const [locale,lang,text] of [
            ['en-US','en',en], ['zh-CN','zh',zh], ['ja-JP','ja',ja], ['ko-KR','ko',ko], ['unknown','en',en],
        ]) {
            assert.deepEqual(echoPhrase(id, locale), {id,draft,en,zh,text,lang,icon});
        }
    }
});

test('an invitation for tomorrow and a polite refusal keep earlier letter replies intact', () => {
    const text = id => echoPhrase(id).text;
    assert.equal(text('tomorrow'), 'See you soon!');
    assert.equal(text('meetTomorrow'), 'Meet here tomorrow?');
    assert.equal(text('tomorrowYes'), 'See you tomorrow!');
    assert.equal(text('nextTime'), "Let's play again!");
    assert.equal(text('later'), 'Maybe later.');
    assert.equal(text('maybeNext'), 'Maybe next time.');
    assert.equal(text('which'), 'Which side?');
    assert.equal(text('whereNext'), 'Which way?');
    assert.equal(text('together'), 'Me too!');
});

test('discovery prompts use distinct inline pictures for the actions, gifts and animals', () => {
    const icons = ids.map(id => echoPhrase(id).icon);
    assert.equal(new Set(icons).size, ids.length);
    for (const icon of icons) {
        assert.match(icon, /^<svg .*aria-hidden="true".*<path d="M[0-9a-zA-Z .,-]+"\/><\/svg>$/);
    }
});
