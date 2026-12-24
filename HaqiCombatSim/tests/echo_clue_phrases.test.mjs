import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const clues = {
    cMark: 'What shape did you see?',
    cCount: 'How many ripples?',
    cStar: 'I saw a star!',
    cMoon: 'I saw a moon!',
    cHeart: 'I saw a heart!',
    cOne: 'One ripple!',
    cTwo: 'Two ripples!',
    cThree: 'Three ripples!',
    cWho: 'Who could it be?',
    cWhy: 'Why are they here?',
    cCheck: 'Does that fit?',
    cAgain: "Let's check again.",
    cCarrying: 'What are they carrying?',
    cFor: "What's it for?",
    cTape: 'Some tape!',
    cRibbon: 'A ribbon!',
    cParcel: 'A package!',
    cBoat: 'A leaf boat!',
    cBell: 'A bell!',
    cMend: 'Can we fix it together?',
    cDecorate: "Let's tie it on!",
    cThanks: 'Thanks for bringing it back!',
    cDone: 'Good as new!',
    cPretty: 'It looks great!',
    cTrade: 'Can we switch jobs?',
    cCome: "Who's coming tomorrow?",
    cMatch: 'That matches my clue!',
    cWrong: 'My clue is different.',
    cTapeBoat: "They're here to fix the boat!",
    cTapeKite: "They're here to fix the kite!",
    cTapeBell: "They're here to fix the bell!",
    cRibbonBoat: "They're here to decorate the boat!",
    cRibbonKite: "They're here to decorate the kite!",
    cRibbonBell: "They're here to decorate the bell!",
    cParcelBoat: "They're here to bring the boat back!",
    cParcelKite: "They're here to bring the kite back!",
    cParcelBell: "They're here to bring the bell back!",
    cLast: 'What did they bring last time?',
};

test('the clue draft, all four voices and semantic icons stay in sync', () => {
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-clues.md', import.meta.url), 'utf8');
    const rows = doc.split(/\r?\n/).filter(line=>line.startsWith('| D-echo-spring-duo-14-'))
        .map(line=>line.split('|').slice(1,-1).map(cell=>cell.trim()));
    const ids = Object.keys(clues);
    assert.equal(rows.length, ids.length);
    const icons = new Set([echoPhrase('mBell').icon]);
    for (const [id, number, en] of [['pFoundKite','10-09','A kite!'], ['pMe','10-28','Can I open it?']]) {
        const phrase = echoPhrase(id);
        assert.equal(phrase.draft, 'D-echo-spring-duo-' + number);
        assert.equal(phrase.en, en);
        assert.ok(doc.includes(phrase.draft));
        icons.add(phrase.icon);
    }
    for (const [i, row] of rows.entries()) {
        const id = ids[i];
        assert.equal(row.length, 6, id);
        const [draft, when, en, zh, ja, ko] = row;
        assert.equal(draft, 'D-echo-spring-duo-14-' + String(i+1).padStart(2,'0'));
        assert.equal(en, clues[id]);
        assert.ok(when && /[\u4e00-\u9fff]/.test(zh) && /[ぁ-ヿ]/.test(ja) && /[가-힣]/.test(ko), id);
        const {icon} = echoPhrase(id);
        assert.match(icon, /^<svg .*aria-hidden="true".*<path d="M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+"\/><\/svg>$/);
        assert.ok(!icons.has(icon), id);
        icons.add(icon);
        for (const [locale,lang,text] of [
            ['en-US','en',en], ['zh-CN','zh',zh], ['ja-JP','ja',ja], ['ko-KR','ko',ko], ['unlisted','en',en],
        ]) {
            assert.deepEqual(echoPhrase(id,locale), {id,draft,en,zh,text,lang,icon}, id+' '+locale);
            if (en.endsWith('?')) assert.match(text, /[?？]$/);
        }
    }
});

test('both players can ask without giving away the visitor, their clues or the purpose', () => {
    const answer = /snail|moth|frog|seal|bird|hedgehog|star|moon|heart|tape|ribbon|package|boat|kite|bell|蜗牛|蛾|蛙|海豹|鸟|刺猬|星|月|爱心|胶带|丝带|包裹|船|风筝|铃|カタツムリ|ガ|カエル|アザラシ|小鳥|ハリネズミ|ハート|テープ|リボン|小包|舟|凧|鈴|달팽이|나방|개구리|물범|새|고슴도치|별|달|하트|테이프|리본|소포|배|연|방울/i;
    for (const lang of ['en','zh','ja','ko']) {
        for (const id of ['cMark','cCount','cWho','cWhy','cCarrying','cFor','cCome']) {
            assert.doesNotMatch(echoPhrase(id,lang).text, answer);
        }
        for (const ids of [
            ['cStar','cMoon','cHeart'], ['cOne','cTwo','cThree'], ['cTape','cRibbon','cParcel'],
            ['cBoat','pFoundKite','cBell'], ['cMatch','cWrong','cAgain'], ['cMend','cDecorate','pMe'],
        ]) {
            assert.equal(new Set(ids.map(id=>echoPhrase(id,lang).text)).size, ids.length, lang+' '+ids);
        }
    }
});

test('each reveal describes both the purpose and this particular object in every language', () => {
    const actions = {Tape:/fix|修|直し|고치/, Ribbon:/decorate|打扮|飾り|꾸미/, Parcel:/bring .* back|送回|返し|돌려주/};
    const objects = {Boat:/boat|船|舟|배/, Kite:/kite|风筝|凧|연/, Bell:/bell|铃铛|鈴|방울/};
    for (const [tool,action] of Object.entries(actions)) {
        for (const [item,object] of Object.entries(objects)) {
            for (const lang of ['en','zh','ja','ko']) {
                const {text} = echoPhrase('c'+tool+item,lang);
                assert.match(text, action);
                assert.match(text, object);
            }
        }
    }
});
