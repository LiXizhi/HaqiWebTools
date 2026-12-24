import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const details = {
    dWhy: 'Why that part?',
    dWhich: 'Which part?',
    dGuess: 'Can I guess?',
    dClue: 'Can I get a clue?',
    dClose: 'Am I close?',
    dTell: 'Tell me!',
    dShow: 'Let me show you!',
    dRight: 'You got it!',
    dMine: 'I remember that too!',
    dTogether: 'We did it together.',
    dSurprise: "I didn't see that coming!",
    dCare: 'You were there for me.',
    dFirst: 'Think about the start.',
    dLast: 'Think about the end.',
    dSomewhere: 'Think about the place.',
    dWho: 'Who left these tracks?',
    dNew: 'I found something new!',
    dFollow: 'Can we follow them?',
    dKnock: 'Knock twice.',
    dFan: 'Fan the leaves.',
    dWater: 'Water the roots.',
    dGlow: 'Shine your light here.',
    dLit: 'Can you see it now?',
    dSnail: 'A snail with a lantern!',
    dMoth: 'A moon moth!',
    dFrog: 'A frog on a drum!',
    dSeal: 'A seal with a ball!',
    dBird: 'A bird with a letter!',
    dHedgehog: 'A hedgehog with flowers!',
    dMore: 'What else is hiding here?',
    dMeet: 'Same place tomorrow?',
    dTurn: 'Your guess this time!',
    dFound: 'I remember finding it!',
    dBoth: 'The two fireflies!',
    dAskSnail: "Who's carrying that light?",
    dAskMoth: 'Whose wings are those?',
    dAskFrog: "Who's beating that drum?",
    dAskSeal: 'Who dropped this ball?',
    dAskBird: 'Who sent this letter?',
    dAskHedgehog: 'Who picked these flowers?',
};

test('the four-language draft covers every memory prompt, track, discovery and invitation', () => {
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-details.md', import.meta.url), 'utf8');
    const rows = doc.split(/\r?\n/).filter(line=>line.startsWith('| D-echo-spring-duo-13-'))
        .map(line=>line.split('|').slice(1,-1).map(cell=>cell.trim()));
    const ask = echoPhrase('pShow');
    assert.equal(ask.en, 'What did you find?');
    assert.equal(ask.draft, 'D-echo-spring-duo-10-25');
    const guess = echoPhrase('yourGuess');
    assert.equal(guess.en, 'What do you think?');
    assert.equal(guess.draft, 'D-echo-spring-duo-09-18');
    const icons = new Set([ask.icon,guess.icon]);
    assert.equal(rows.length,Object.keys(details).length);
    for (const [i,[id,expected]] of Object.entries(details).entries()) {
        const [draft,scene,en,zh,ja,ko] = rows[i];
        assert.equal(draft,'D-echo-spring-duo-13-'+String(i+1).padStart(2,'0'));
        assert.ok(scene,id);
        assert.equal(en,expected,id);
        assert.match(zh,/\p{Script=Han}/u);
        assert.match(ja,/[\p{Script=Hiragana}\p{Script=Katakana}]/u);
        assert.match(ko,/\p{Script=Hangul}/u);
        const {icon} = echoPhrase(id);
        assert.match(icon,/^<svg .*aria-hidden="true".*<path d="M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+"\/><\/svg>$/);
        assert.ok(!icons.has(icon),id);
        icons.add(icon);
        for (const [locale,lang,text] of [
            ['en-US','en',en], ['zh-CN','zh',zh], ['ja-JP','ja',ja], ['ko-KR','ko',ko], ['unlisted','en',en],
        ]) {
            assert.deepEqual(echoPhrase(id,locale), {id,draft,en,zh,text,lang,icon}, id+' '+locale);
            if (en.endsWith('?')) assert.match(text,/[?？]$/);
        }
    }
});

test('distinguish a hint from a reason, the six visitors and the next invitation from its answers', () => {
    for (const lang of ['en','zh','ja','ko']) {
        for (const choices of [
            ['dWhich','dWhy','dGuess','dClue','dTell','dTurn'],
            ['dFirst','dLast','dSomewhere','dTogether','dSurprise','dCare'],
            ['dKnock','dFan','dWater','dGlow'],
            ['yourGuess','dAskSnail','dAskMoth','dAskFrog','dAskSeal','dAskBird','dAskHedgehog'],
            ['pShow','dSnail','dMoth','dFrog','dSeal','dBird','dHedgehog'],
            ['dMore','dMeet','aAgain','aYes','later'],
        ]) {
            const lines = choices.map(id=>echoPhrase(id,lang).text);
            assert.equal(new Set(lines).size,lines.length,lang+' '+choices.join(', '));
        }
    }
});

test('a shared question describes the clue without giving away the visitor', () => {
    const visitors = /snail|moth|frog|seal|bird|hedgehog|蜗牛|蛾|蛙|海豹|鸟|刺猬|カタツムリ|ガ|カエル|アザラシ|小鳥|ハリネズミ|달팽이|나방|개구리|물범|새|고슴도치/i;
    const ids = Object.keys(details).filter(id=>id.startsWith('dAsk'));
    assert.equal(ids.length,6);
    for (const id of ids) {
        for (const lang of ['en','zh','ja','ko']) {
            assert.doesNotMatch(echoPhrase(id,lang).text,visitors);
            assert.match(echoPhrase(id.replace('dAsk','d'),lang).text,visitors);
        }
    }
});
