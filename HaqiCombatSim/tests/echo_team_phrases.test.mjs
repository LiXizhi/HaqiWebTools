import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const help = {
    hHow: 'How can we help?',
    hWho: 'Who needs us?',
    hLight: 'How about some light?',
    hWind: 'How about a breeze?',
    hEgg: "Let's help the egg!",
    hBud: "Let's help the bud!",
    hInstead: 'Can we try something else?',
    hLike: 'I like your idea!',
    hReady: 'Ready to try it?',
    hTogether: "Let's do it together!",
    hWait: 'Can we wait?',
    hRemember: 'Remember what we did?',
    hWhich: 'Who did we help?',
    hPower: 'What did we use?',
    hUsedLight: 'We used light.',
    hUsedWind: 'We used the wind.',
    hSavedEgg: 'The egg!',
    hSavedBud: 'The bud!',
    hFirefly: 'A baby firefly!',
    hChick: 'A blue chick!',
    hStar: 'A star flower!',
    hPuff: 'A dandelion!',
    hGrown: 'Look how big it is!',
    hSee: 'Can we visit again?',
    hTomorrow: "Let's come back tomorrow.",
    hCall: 'Can you call it?',
    hHere: "I'm here!",
    hLantern: 'It lit the way!',
    hFeather: 'A feather for us!',
    hRain: "It's raining stars!",
    hSeeds: 'The seeds are flying!',
    hSame: 'Shall we do it again?',
    hChange: "Let's try the other one!",
    hChoose: 'Which one would you pick?',
};

test('the shared choices, reunion and invitations use the same numbered lines in all four languages', () => {
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-together.md', import.meta.url), 'utf8');
    const prefix = 'D-echo-spring-duo-15-';
    const rows = doc.split(/\r?\n/).filter(line => line.startsWith('| ' + prefix))
        .map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
    const ids = Object.keys(help);
    assert.equal(rows.length, ids.length);
    const icons = new Set();
    for (const [i, row] of rows.entries()) {
        const id = ids[i];
        const [draft, when, en, zh, ja, ko] = row;
        assert.equal(row.length, 6, id);
        assert.equal(draft, prefix + String(i + 1).padStart(2, '0'), id);
        assert.equal(en, help[id], id);
        assert.ok(when, id);
        assert.match(zh, /\p{Script=Han}/u);
        assert.match(ja, /\p{Script=Hiragana}/u);
        assert.match(ko, /\p{Script=Hangul}/u);
        const {icon} = echoPhrase(id);
        assert.match(icon, /^<svg .*aria-hidden="true".*<path d="M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+"\/><\/svg>$/);
        assert.ok(!icons.has(icon), id);
        icons.add(icon);
        for (const [locale, lang, text] of [
            ['en-US', 'en', en], ['zh-CN', 'zh', zh], ['ja-JP', 'ja', ja], ['ko-KR', 'ko', ko], ['unlisted', 'en', en],
        ]) {
            assert.deepEqual(echoPhrase(id, locale), {id, draft, en, zh, text, lang, icon}, id + ' ' + locale);
            if (en.endsWith('?')) assert.match(text, /[?？]$/);
        }
    }
});

test('questions let partners decide and remember without naming the choice or surprise', () => {
    const outcomes = /firefly|chick|star|dandelion|feather|seeds|萤火虫|小鸟|星|蒲公英|羽毛|种子|ホタル|ひな|星|タンポポ|羽|種|반딧불이|아기 새|별|민들레|깃털|씨앗/i;
    const choices = /light|breeze|wind|egg|bud|光|风|蛋|花苞|風|卵|つぼみ|빛|바람|알|꽃봉오리/i;
    for (const lang of ['en', 'zh', 'ja', 'ko']) {
        for (const id of ['hHow', 'hWho', 'hChoose', 'hInstead', 'hRemember', 'hWhich', 'hPower', 'hCall']) {
            const {text} = echoPhrase(id, lang);
            assert.doesNotMatch(text, choices);
            assert.doesNotMatch(text, outcomes);
        }
        for (const [offer, recall, subject] of [
            ['hLight', 'hUsedLight', /light|光|빛/],
            ['hWind', 'hUsedWind', /breeze|wind|风|風|바람/],
            ['hEgg', 'hSavedEgg', /egg|蛋|卵|알/],
            ['hBud', 'hSavedBud', /bud|花苞|つぼみ|꽃봉오리/],
        ]) {
            const before = echoPhrase(offer, lang).text;
            const after = echoPhrase(recall, lang).text;
            assert.notEqual(before, after);
            for (const text of [before, after]) {
                assert.match(text, subject);
                assert.doesNotMatch(text, outcomes);
            }
        }
    }
});

test('each new friend and the surprise it brings back can be named in all four languages', () => {
    for (const [friend, name, surprise, detail] of [
        ['hFirefly', /firefly|萤火虫|ホタル|반딧불이/, 'hLantern', /way|路|道|길/],
        ['hChick', /chick|小鸟|ひな|아기 새/, 'hFeather', /feather|羽毛|羽|깃털/],
        ['hStar', /star flower|星星花|星の花|별꽃/, 'hRain', /stars|星星|星|별/],
        ['hPuff', /dandelion|蒲公英|タンポポ|민들레/, 'hSeeds', /seeds|种子|種|씨앗/],
    ]) {
        for (const lang of ['en', 'zh', 'ja', 'ko']) {
            assert.match(echoPhrase(friend, lang).text, name);
            assert.match(echoPhrase(surprise, lang).text, detail);
        }
    }
});
