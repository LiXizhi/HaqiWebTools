import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';
import {answerLines,answerWords} from '../js/echo_answer_core.js';
import {toyKeys} from '../js/echo_memory_core.js';
import {answerButton,answerStory} from '../js/views/adventure/echo_answer_view.js';

const answers = {
    aThanks: 'Thanks for the gift!',
    aBest: 'That was my favorite part!',
    aLaugh: 'That made me laugh!',
    aNext: "Let's try something new!",
    aSend: 'I left you a surprise.',
    aRead: 'Is it for me?',
    aYou: 'Just for you!',
    aFeather: 'A feather!',
    aShell: 'A shell!',
    aSky: "Let's fly!",
    aDive: "Let's dive!",
    aStar: 'Can we find a star?',
    aMoon: 'How about the moon?',
    aLead: 'You choose!',
    aRemember: 'Do you remember?',
    aWhere: 'Where should we go?',
    aLost: "It's stuck!",
    aHelp: 'How can I help?',
    aUntie: 'Untie the string.',
    aLift: 'Lift it up.',
    aPop: 'Pop the bubble.',
    aPush: 'Give it a push.',
    aHold: 'Hold it steady.',
    aWait: 'Wait for me!',
    aNow: 'Now!',
    aFree: 'We set it free!',
    aKite: 'A star kite!',
    aBalloon: 'A moon balloon!',
    aGarden: 'A starfish garden!',
    aWhale: 'A moon whale!',
    aAgain: 'Same time tomorrow?',
    aYes: "I'd love to!",
    aOther: 'What about the other one?',
};

test('every reply, rescue and invitation has a distinct icon and matches the four-language draft', () => {
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-answers.md', import.meta.url), 'utf8');
    const rows = doc.split(/\r?\n/).filter(line=>line.startsWith('| D-echo-spring-duo-12-'))
        .map(line=>line.split('|').slice(1,-1).map(cell=>cell.trim()));
    const icons = new Set();
    assert.equal(rows.length,Object.keys(answers).length);
    for (const [i,[id,expected]] of Object.entries(answers).entries()) {
        const [draft,scene,en,zh,ja,ko] = rows[i];
        assert.equal(draft,'D-echo-spring-duo-12-'+String(i+1).padStart(2,'0'));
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

test('both sides can distinguish return gifts, choices, help cues and outcomes in every language', () => {
    for (const lang of ['en','zh','ja','ko']) {
        for (const ids of [
            ['aThanks','aBest','aLaugh','aNext','together'],
            ['aFeather','aShell'], ['aSky','aDive'], ['aStar','aMoon'],
            ['aUntie','aLift','aPop','aPush','aHold'], ['aWait','aNow'],
            ['aKite','aBalloon','aGarden','aWhale'], ['aAgain','aYes','aOther','maybeNext'],
        ]) {
            const words = ids.map(id=>echoPhrase(id,lang).text);
            assert.equal(new Set(words).size,words.length,ids.join(', ')+' '+lang);
        }
    }
});

test('a sealed message cannot spoil the route, and either seat can ask for the right rescue cue', () => {
    const tokens = ['feather','shell'];
    const outcomes = new Set(['aKite','aBalloon','aGarden','aWhale']);
    const helpers = new Set();
    for (const reader of [0,1]) {
        const sender = 1-reader;
        for (const gift of toyKeys) for (const token of tokens) for (const sky of ['star','moon']) {
            const answer = {gift,token,sky};
            const line = (phase,i)=>answerLines({phase,reader,seat:sender,answer},i);
            for (const phase of ['answerSent','answerRead','answerRoute','answerSeek','answerRise']) {
                for (const i of [reader,sender]) {
                    const ids = line(phase,i);
                    assert.ok(ids.length>0&&ids.length<=2);
                    for (const id of ids) {
                        for (const lang of ['zh','en','ja','ko']) assert.equal(echoPhrase(id,lang)?.lang,lang,id);
                        if (phase!=='answerRise') assert.ok(!outcomes.has(id));
                        if (phase==='answerSent') assert.ok(![...answerWords,'aFeather','aShell','aSky','aDive'].includes(id));
                    }
                }
            }
            const light = ['kite','balloon','lantern','pinwheel'].includes(gift);
            const expected = token==='feather'?(light?'aUntie':'aLift'):(light?'aPop':'aPush');
            helpers.add(expected);
            assert.ok(line('answerSeek',reader).includes('aHelp'));
            assert.ok(line('answerSeek',sender).includes(expected));
            const result = token==='feather'?(sky==='star'?'aKite':'aBalloon'):(sky==='star'?'aGarden':'aWhale');
            assert.ok(line('answerRise',reader).includes(result));
        }
    }
    assert.equal(helpers.size,4);
});

test('the leaf boat and an occupied mailbox keep their own wording',()=>{
    assert.equal(answerButton({phase:'shore'},'lift'),undefined);
    for(const phase of ['answerSeek','answerHelp'])assert.equal(answerButton({phase},'lift'),'托起来');
    const full={phase:'answerSent',blocked:true,seat:0};
    assert.match(answerStory(full)[0],/没寄出/);
    for(const i of [0,1])assert.deepEqual(answerLines(full,i),[]);
});

test('reciprocate a favorite moment and stop asking for help once the rescue is ready',()=>{
    for(const reader of [0,1]){
        const state={reader,answer:{gift:'kite',word:'aBest',token:'feather'}};
        assert.ok(answerLines({...state,phase:'answerRead'},reader).includes('together'));
        const help={...state,phase:'answerHelp',holding:true};
        assert.deepEqual(answerLines({...help,miss:true},1-reader),['aUntie','aLost']);
        const ready={...help,prepared:true};
        assert.deepEqual(answerLines(ready,1-reader),['aNow','ready']);
        assert.ok(!answerLines(ready,reader).includes('aHelp'));
    }
});
