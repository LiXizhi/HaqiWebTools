import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';
import {reminisce} from '../js/echo_keepsake_core.js';
import {laterWord, wishLines} from '../js/echo_wish_core.js';

const locales = ['en-US','zh-CN','ja-JP','ko-KR'];
const branches = {
    Path:   ['path','bridge', /turtle|小龟|カメ|거북이/, /ducks|小鸭|子ガモ|오리/],
    Kitten: ['kitten','yarn', /scarf|围巾|マフラー|목도리/, /ball|线球|毛糸玉|털실 공/],
    Bunny:  ['bunny','leaf', /letter|信|手紙|편지/, /mouse|小鼠|ネズミ|쥐/],
    Boat:   ['boat','back', /ant\b|蚂蚁|アリ|개미/, /strawberry|草莓|イチゴ|딸기/],
    Plant:  ['plant','tree', /swing|秋千|ブランコ|그네/, /nest|鸟窝|巣|둥지/],
    Bird:   ['bird','spring', /pool|水池|池|연못/, /flowers|花|꽃/],
};
const ids = ['kWhat','kWhy','kAgain','kShow','kNext','kMeet'];
for (const branch of Object.keys(branches)) {
    for (const suffix of ['Ask','Then','A','B','Now']) ids.push('k'+branch+suffix);
    for (const n of [0,1]) for (const suffix of ['Pick','Why','A','B']) ids.push('w'+branch+n+suffix);
}

test('all numbered keepsake lines, four translations and distinct cues match the reviewed script', () => {
    const doc = readFileSync(new URL('../docs/story/drafts/echo-spring-keepsake-lines.md', import.meta.url),'utf8');
    const prefix = 'D-echo-spring-duo-17-';
    const rows = doc.split(/\r?\n/).filter(row => row.startsWith('| '+prefix))
        .map(row => row.split('|').slice(1,-1).map(col => col.trim()));
    const icons = new Set();
    assert.equal(rows.length, ids.length);
    for (const [i,id] of ids.entries()) {
        const [draft,when,...copy] = rows[i];
        const [en,zh,ja,ko] = copy;
        assert.equal(draft, prefix + String(i+1).padStart(2,'0'), id);
        assert.equal(copy.length, locales.length, id);
        assert.ok(when, id);
        assert.match(zh, /\p{Script=Han}/u);
        assert.match(ja, /\p{Script=Hiragana}/u);
        assert.match(ko, /\p{Script=Hangul}/u);
        assert.ok(en.length<=32 && en.split(' ').length<=8, id);
        const {icon} = echoPhrase(id);
        assert.match(icon, /^<svg .*aria-hidden="true".*<path d="M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+"\/><\/svg>$/);
        assert.ok(!icons.has(icon), id);
        icons.add(icon);
        for (const [j,target] of locales.entries()) {
            const lang = target.slice(0,2), text = copy[j];
            assert.deepEqual(echoPhrase(id,target),{id,draft,en,zh,lang,text,icon}, id+' '+target);
            assert.equal(/[?？]$/.test(text), en.endsWith('?'), id+' '+target);
        }
        assert.equal(echoPhrase(id,'unlisted').text,en);
    }
    assert.equal(echoPhrase('wBoat2Pick'),null);
    assert.equal(echoPhrase('kConstructorThen'),null);
});

test('an old choice can be recalled before the new discovery, without inventing a shared reason', () => {
    for (const [branch,[old,now]] of Object.entries(branches)) {
        const line = suffix => echoPhrase('k'+branch+suffix).text;
        assert.ok(line('Ask').includes(old) && line('Ask').endsWith('?'),branch);
        assert.ok(line('Then').includes(old) && line('Then').startsWith('We '),branch);
        assert.match(line('Then'), /^We (lit|found|kept|sailed|watered|gave) /);
        assert.ok(!line('Ask').includes(now) && !line('Then').includes(now),branch);
        assert.ok(line('Now').includes(now),branch);
        assert.notEqual(line('A'),line('B'));
        assert.match(line('B'),/^I (was|hated|wanted) /);
        assert.doesNotMatch(line('A')+' '+line('B'),/\b(you|we|yesterday|today)\b/i);
    }
});

test('both new offers can be questioned in either order, with distinct observations and feelings', () => {
    for (const [branch,[,,left,right]] of Object.entries(branches)) {
        for (const n of [0,1]) {
            const id = 'w'+branch+n;
            for (const lang of locales) {
                const line = suffix => echoPhrase(id+suffix,lang).text;
                for (const suffix of ['Pick','Why']) {
                    assert.match(line(suffix), n ? right : left, id+' '+lang);
                    assert.doesNotMatch(line(suffix), n ? left : right, id+' '+lang);
                }
                assert.notEqual(line('A'),line('B'));
                if (lang==='en-US') {
                    assert.match(line('Pick'),/^Let's /);
                    assert.match(line('Why'),/^Why .+\?$/);
                    assert.match(line('B'),/^I /);
                }
            }
        }
    }
});

test('either player can ask about a past choice and hear the other player connect it to today', () => {
    for (const branch of Object.keys(branches)) for (const asker of [0,1]) {
        const base = {echo:branch.toLowerCase(), finder:0, seenThen:true, seenNow:true, project:{power:null,target:null}};
        assert.deepEqual(reminisce({...base,seenThen:false,seenNow:false},asker),['kWhat','kShow']);
        const ask = 'k'+branch+'Ask', then = 'k'+branch+'Then', now = 'k'+branch+'Now';
        const replies = (speaker,sent) => reminisce({...base,speaker,sent},1-speaker);
        assert.ok(reminisce(base,asker).includes(ask));
        for (const question of [ask,'kWhat']) assert.ok(replies(asker,question).includes(then));
        assert.ok(replies(1-asker,then).includes('kWhy'));
        const choices = replies(asker,'kWhy');
        assert.deepEqual(choices,['k'+branch+'A','k'+branch+'B']);
        for (const reason of choices) assert.ok(replies(1-asker,reason).includes(now));
        assert.ok(replies(asker,now).includes('kShow'));
        assert.ok(replies(1-asker,'kShow').includes(now));
    }
});

test('a familiar forecast never replaces a new offer, explanation or return plan with an old one', () => {
    const branchesByWeather = {fog:['Path','Kitten'], rain:['Bunny','Boat'], heat:['Plant','Bird']};
    for (const [weather,names] of Object.entries(branchesByWeather)) for (const branch of names) {
        const echo = branch.toLowerCase();
        for (const speaker of [0,1]) for (const first of [0,1]) {
            const votes = [];
            votes[speaker] = first;
            votes[1-speaker] = 1-first;
            const s = {weather,echo,votes,readyPair:[false,false]};
            const id = 'w'+branch+first;
            assert.ok(wishLines(s,speaker).includes(id+'Pick'));
            assert.ok(wishLines({...s,speaker,sent:id+'Pick'},1-speaker).includes(id+'Why'));
            const answers = wishLines({...s,speaker:1-speaker,sent:id+'Why'},speaker);
            assert.deepEqual(answers,[id+'A',id+'B']);
            for (const sent of answers) assert.ok(wishLines({...s,speaker,sent},1-speaker).includes('wOkay'));
            assert.equal(laterWord({scene:weather,echo,first}),'w'+branch+(1-first)+'Pick');
        }
    }
});
