import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';
import {wishLines, laterWord} from '../js/echo_wish_core.js';

// Assert that each topic survives the handoff. The question is about
// the partner's proposal, even when both seats want different things.
const pairs = {
    fog: [
        /path|路|道|길/,
        /kitten|小猫|子猫|고양이/,
    ],
    rain: [
        /bunny|兔|うさぎ|토끼/,
        /boat|船|舟|배/,
    ],
    heat: [
        /plant|小苗|苗|새싹/,
        /bird|小鸟|小鳥|새한테/,
    ],
};
const base = (scene, index) => 'w' + scene[0].toUpperCase() + scene.slice(1) + index;
const locales = ['en','zh','ja','ko'];
const sides = [0,1];

test('numbered wishes, two kinds of reason and reunion lines match the four-language story', () => {
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-wishes.md', import.meta.url), 'utf8');
    const prefix = 'D-echo-spring-duo-16-';
    const rows = doc.split(/\r?\n/).filter(line => line.startsWith('| ' + prefix))
        .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
    const ids = [
        'wFirst', 'wYou', 'wOther', 'wOkay',
        ...Object.keys(pairs).flatMap(scene => sides.flatMap(n =>
            ['Pick','Why','A','B'].map(suffix => base(scene, n) + suffix))),
        'wTomorrow', 'wPromise', 'wRemember', 'wNow',
    ];
    assert.equal(rows.length, ids.length);
    const icons = new Set();
    for (const [i,id] of ids.entries()) {
        const [draft, when, ...copy] = rows[i];
        const [en,zh,ja,ko] = copy;
        assert.equal(copy.length, locales.length, id);
        assert.equal(draft, prefix + String(i+1).padStart(2,'0'), id);
        assert.ok(when, id);
        assert.match(zh, /\p{Script=Han}/u);
        assert.match(ja, /\p{Script=Hiragana}/u);
        assert.match(ko, /\p{Script=Hangul}/u);
        const {icon} = echoPhrase(id);
        assert.match(icon, /^<svg .*aria-hidden="true".*<path d="M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+"\/><\/svg>$/);
        assert.ok(!icons.has(icon), id);
        icons.add(icon);
        for (const [j,lang] of locales.entries()) {
            const text = copy[j];
            const locale = ['en-US','zh-CN','ja-JP','ko-KR'][j];
            assert.deepEqual(echoPhrase(id, locale), {id,draft,en,zh,text,lang,icon}, id + ' ' + locale);
            if (en.endsWith('?')) assert.match(text, /[?？]$/);
        }
        assert.equal(echoPhrase(id, 'unlisted').text, en);
    }
});

test('either seat can ask about the actual proposal and hear an observation or a personal reason', () => {
    for (const [weather, topics] of Object.entries(pairs)) {
        for (const speaker of sides) for (const option of sides) {
            const listener = 1-speaker;
            const votes = [];
            votes[speaker] = option;
            votes[listener] = 1-option;
            const id = base(weather,option);
            const s = {weather, votes, readyPair:[false,false]};
            const offer = id + 'Pick';
            assert.ok(wishLines(s,speaker).includes(offer));
            const question = id + 'Why';
            assert.ok(wishLines({...s,sent:offer,speaker},listener).includes(question));
            const answers = wishLines({...s,sent:question,speaker:listener},speaker);
            assert.deepEqual(answers,[id+'A',id+'B']);
            for (const sent of answers) {
                assert.ok(wishLines({...s,sent,speaker},listener).includes('wOkay'));
            }
            for (const lang of locales) {
                for (const key of [offer,question]) {
                    assert.match(echoPhrase(key,lang).text, topics[option]);
                }
                const [fact, feeling] = answers.map(k => echoPhrase(k,lang).text);
                assert.notEqual(fact,feeling);
                if (lang === 'en') assert.match(feeling,/^I /);
            }
        }
    }
});

test('the reunion recalls the task left for later in every language', () => {
    for (const [scene, topics] of Object.entries(pairs)) for (const first of sides) {
        const later = laterWord({scene,first});
        for (const lang of locales) {
            const text = echoPhrase(later, lang).text;
            assert.match(text, topics[1-first]);
            assert.doesNotMatch(text, topics[first]);
        }
    }
});
