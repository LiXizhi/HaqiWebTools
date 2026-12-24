import test from 'node:test';
import assert from 'node:assert/strict';
import {echoPhrase, createEchoVoice} from '../js/social/echo_spring_phrases.js';
import {speakBrowserText, cancelBrowserSpeech} from '../js/learning/browser_speech.js';
import {audioActivityActive} from '../js/audio/audio_activity.js';

test('two people can pass the same intent in either language without passing private clues', () => {
    const ids = ['come','where','tree','bell','wait','one','two','again','ready','turn'];
    const lines = ids.map(id => echoPhrase(id));
    assert.deepEqual(lines.map(row => row.text), [
        'Come and see!', 'Where is it?', 'By the tree.', 'By the bell.', 'Wait!',
        'One flash, please.', 'Two flashes, please.', 'Again, please.', "I'm ready.", 'Your turn!',
    ]);
    assert.equal(new Set(lines.map(row => row.draft)).size, 8);
    assert.equal(new Set(lines.map(row => row.icon)).size, ids.length);
    for (const {id, draft, en, zh, icon} of lines) {
        assert.match(draft, /^D-echo-spring-duo-0[1-5]-0[1-3]$/);
        assert.match(icon, /^<svg .*aria-hidden="true".*<path d="[^"]+"\/><\/svg>$/);
        for (const [target, lang] of [['zh-CN','zh'], ['en-US','en'], ['jp','ja'], ['ja-JP','ja'], ['ko','ko'], ['other','en']]) {
            const p = echoPhrase(id, target);
            assert.equal(p.lang, lang);
            assert.equal(p.id, id);
            assert.equal(p.draft, draft);
            assert.equal(p.icon, icon);
            if (lang === 'zh') assert.equal(p.text, zh);
            if (lang === 'en') assert.equal(p.text, en);
            if (lang === 'ja') assert.match(p.text, /\p{Script=Hiragana}/u);
            if (lang === 'ko') assert.match(p.text, /\p{Script=Hangul}/u);
        }
    }
    for (const invalid of ['constructor','__proto__','elsewhere',null]) assert.equal(echoPhrase(invalid), null);
});

test('firefly leaf mail keeps the same directions, invitations and replies in all four languages', () => {
    assertTranslations('06', [
        ['mail', '01', 'I have a surprise!', '我有个惊喜！', 'サプライズがあるよ！', '깜짝 선물이 있어!'],
        ['which', '02', 'Which side?', '哪一边？', 'どっち？', '어느 쪽이야?'],
        ['left', '03', 'On the left.', '在左边。', '左だよ。', '왼쪽이야.'],
        ['right', '03', 'On the right.', '在右边。', '右だよ。', '오른쪽이야.'],
        ['patient', '04', 'Thanks for waiting.', '谢谢你等我。', '待っててくれてありがとう。', '기다려 줘서 고마워.'],
        ['fun', '05', 'I had fun!', '我玩得很开心！', '楽しかった！', '정말 재밌었어!'],
        ['nextTime', '06', "Let's play again!", '下次再一起玩吧！', 'また遊ぼうね！', '다음에 또 같이 놀자!'],
        ['found', '07', 'I found it!', '我找到啦！', '見つけた！', '찾았다!'],
        ['welcome', '08', "You're welcome!", '不客气！', 'どういたしまして！', '천만에!'],
        ['tomorrow', '09', 'See you soon!', '回头见！', 'またね！', '또 보자!'],
        ['together', '10', 'Me too!', '我也是！', '私も！', '나도!'],
    ]);
});

test('partners can ask for help, make a plan, counter or decline and greet each other in four languages', () => {
    assertTranslations('07', [
        ['see', '01', 'What do you see?', '你看见什么了？', '何が見える？', '뭐가 보여?'],
        ['spots', '02', 'Two sets of footprints!', '两串脚印！', '足あとが二列あるよ！', '발자국이 두 줄이야!'],
        ['howMany', '03', 'How many flashes?', '要闪几下？', '何回光らせる？', '몇 번 깜빡이면 돼?'],
        ['need', '04', 'Can you help me?', '能帮帮我吗？', '手伝ってくれる？', '나 좀 도와줄래?'],
        ['got', '05', "I've got it!", '交给我吧！', '任せて！', '내가 할게!'],
        ['go', '06', 'Ready?', '准备好了吗？', '準備できた？', '준비됐어?'],
        ['togetherNow', '07', "Let's go!", '出发吧！', '行こう！', '가자!'],
        ['meetTree', '08', 'Meet by the tree?', '在树旁碰头，好吗？', '木のそばで会おうか？', '나무 옆에서 만날까?'],
        ['meetBell', '09', 'Meet by the bell?', '在铃铛旁碰头，好吗？', '鈴のそばで会おうか？', '방울 옆에서 만날까?'],
        ['seeYou', '10', 'See you there!', '那儿见！', 'そこで会おうね！', '거기서 보자!'],
        ['later', '11', 'Maybe later.', '晚点再说吧。', 'またあとでね。', '이따가 하자.'],
        ['otherTree', '12', 'How about the tree?', '换到树旁怎么样？', '木のそばはどう？', '나무 옆은 어때?'],
        ['otherBell', '13', 'How about the bell?', '换到铃铛旁怎么样？', '鈴のそばはどう？', '방울 옆은 어때?'],
        ['here', '14', 'Over here!', '我在这儿！', 'こっちだよ！', '여기야!'],
        ['foundYou', '15', 'There you are!', '原来你在这儿！', 'ここにいたんだ！', '여기 있었구나!'],
        ['lookUp', '16', 'Look up!', '抬头看！', '上を見て！', '위를 봐!'],
        ['beautiful', '17', "It's beautiful!", '真美啊！', 'きれいだね！', '정말 예쁘다!'],
    ]);
});

function assertTranslations(group, rows) {
    const icons = new Set();
    for (const [id, number, en, zh, ja, ko] of rows) {
        const {icon} = echoPhrase(id);
        assert.match(icon, /^<svg .*aria-hidden="true".*<path d="[^"]+"\/><\/svg>$/);
        icons.add(icon);
        for (const [target, lang, text] of [
            ['en-US','en',en], ['zh-CN','zh',zh], ['ja-JP','ja',ja], ['ko-KR','ko',ko], ['other','en',en],
        ]) {
            assert.deepEqual(echoPhrase(id, target), {
                id, draft:'D-echo-spring-duo-' + group + '-' + number, en, zh, lang, text, icon,
            });
        }
    }
    assert.equal(icons.size, rows.length);
}

function device(t) {
    const previous = globalThis.speechSynthesis, previousUtterance = globalThis.SpeechSynthesisUtterance;
    const spoken = [], messages = [], sound = {enabled:true, volume:.35};
    let current = true;
    globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    globalThis.speechSynthesis = {
        speak(utterance) { spoken.push(utterance); },
        cancel() { spoken.at(-1)?.onerror({error:'canceled'}); },
    };
    t.after(() => {
        cancelBrowserSpeech();
        if (previous === undefined) delete globalThis.speechSynthesis;
        else globalThis.speechSynthesis = previous;
        if (previousUtterance === undefined) delete globalThis.SpeechSynthesisUtterance;
        else globalThis.SpeechSynthesisUtterance = previousUtterance;
    });
    const voice = createEchoVoice({sound, current:() => current, toast:s => messages.push(s)});
    return {voice, sound, messages, spoken, leave:() => { current = false; }};
}

test('previews honor game volume, target voice, mute and device availability', t => {
    const {voice, sound, messages, spoken} = device(t);
    assert.equal(voice.listen('tree', 'ja-JP'), true);
    assert.equal(spoken[0].text, echoPhrase('tree','ja').text);
    assert.equal(spoken[0].lang, 'ja-JP');
    assert.equal(spoken[0].volume, .35);
    spoken[0].onend();
    assert.equal(audioActivityActive(), false);
    sound.volume = 0;
    assert.equal(voice.listen('ready'), false);
    sound.volume = 1;
    sound.enabled = false;
    assert.equal(voice.listen('come'), false);
    assert.equal(spoken.length, 1);
    assert.equal(messages.length, 2);
    assert.ok(messages.every(s => s.includes('静音')));
    sound.enabled = true;
    globalThis.speechSynthesis.speak = () => { throw Error('unsupported'); };
    assert.equal(voice.listen('bell'), false);
    delete globalThis.speechSynthesis;
    assert.equal(voice.listen('wait'), false);
    assert.equal(messages.length, 4);
    assert.equal(audioActivityActive(), false);
});

test('handoff cancels its own preview and never cancels the next activity', t => {
    const {voice, spoken, messages} = device(t);
    voice.listen('one');
    voice.stop();
    assert.equal(audioActivityActive(), false);
    voice.listen('two');
    spoken[0].onerror();
    assert.equal(audioActivityActive(), true);
    speakBrowserText('欢迎', 'zh-CN');
    voice.stop();
    spoken[1].onerror();
    assert.equal(audioActivityActive(), true);
    spoken[2].onend();
    assert.equal(audioActivityActive(), false);
    assert.deepEqual(messages, []);
});

test('only a current failure shows the fallback, once', t => {
    const {voice, messages, spoken, leave} = device(t);
    voice.listen('wait');
    spoken[0].onerror();
    spoken[0].onerror();
    assert.equal(messages.length, 1);
    assert.match(messages[0], /试听/);
    voice.listen('again');
    leave();
    spoken[1].onerror();
    assert.equal(voice.listen('ready'), false);
    assert.equal(messages.length, 1);
    assert.equal(spoken.length, 2);
    assert.equal(audioActivityActive(), false);
});
