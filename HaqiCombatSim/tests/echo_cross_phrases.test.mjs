import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {crossKeys,crossChoice,crossLines} from '../js/echo_cross_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const topics = {
    pathBunny:[/lantern|灯笼|ランタン|등불/, /bunny|兔|うさぎ|토끼/],
    pathBoat:[/duckling|小鸭|子ガモ|오리/, /boat|船|舟|배/],
    kittenBunny:[/bunny|兔|うさぎ|토끼/, /kitten|小猫|子猫|고양이/],
    kittenBoat:[/fish|鱼|魚|물고기/, /boat|船|舟|배/],
    pathPlant:[/squirrel|松鼠|リス|다람쥐/, /ladder|梯子|はしご|사다리/],
    pathBird:[/boot|靴|ブーツ|장화/, /hedgehog|刺猬|ハリネズミ|고슴도치/],
    kittenPlant:[/kitten|小猫|子猫|고양이/, /kite|风筝|凧|연/],
    kittenBird:[/wings|翅膀|羽|날개/, /yarn|线球|毛糸玉|털실/],
    bunnyPlant:[/cup|杯|カップ|컵/, /fruit|果子|実|열매/],
    bunnyBird:[/feather|羽毛|羽根|깃털/, /bunny|兔|うさぎ|토끼/],
    boatPlant:[/sail|船帆|帆|돛/, /snail|蜗牛|カタツムリ|달팽이/],
    boatBird:[/bird|小鸟|小鳥|새/, /letter|信|手紙|편지/],
};
const sides = [0,1];
const locales = ['en-US','zh-CN','ja-JP','ko-KR'];
const suffixes = ['Guess','Pick','Why','A','B'];
const ids = [
    'xWhat','xLink','xThink','xGo','xRight','xElse','xOwe','xBack',
    'xPromise','xBoth','xNext','xDifferent','xSame','xWatch','xTry','xWait',
    ...Object.keys(topics).flatMap(key => sides.flatMap(n => suffixes.map(end => crossChoice({cross:{key}},n,end)))),
    'xColor','xGold','xBlue','xMatch','xRemember','xHow',
];

test('the 12 meetings match their numbered lines in all four languages', () => {
    assert.deepEqual(crossKeys, Object.keys(topics));
    const story = readFileSync(new URL('../docs/story/drafts/echo-spring-cross-lines.md',import.meta.url),'utf8');
    const prefix = 'D-echo-spring-duo-18-';
    const rows = story.split(/\r?\n/).filter(r => r.startsWith('| '+prefix))
        .map(r => r.split('|').slice(1,-1).map(s => s.trim()));
    const icons = new Set();
    assert.equal(rows.length,ids.length);
    for (const [index,id] of ids.entries()) {
        const [draft,when,...copy] = rows[index];
        const [en,zh,ja,ko] = copy;
        assert.equal(draft,prefix+String(index+1).padStart(2,'0'),id);
        assert.ok(when,id);
        assert.equal(copy.length,4,id);
        assert.match(zh,/\p{Script=Han}/u);
        assert.match(ja,/\p{Script=Hiragana}/u);
        assert.match(ko,/\p{Script=Hangul}/u);
        assert.ok(en.length<=32 && en.split(' ').length<=8,id);
        const {icon} = echoPhrase(id);
        assert.match(icon,/^<svg .*aria-hidden="true".*<path d="M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+"\/><\/svg>$/);
        assert.ok(!icons.has(icon),id);
        icons.add(icon);
        for (const [j,locale] of locales.entries()) {
            const lang=locale.slice(0,2), text=copy[j];
            assert.deepEqual(echoPhrase(id,locale),{id,draft,en,zh,lang,text,icon},id+' '+locale);
            assert.equal(/[?？]$/.test(text),en.endsWith('?'),id+' '+locale);
        }
        assert.equal(echoPhrase(id,'unlisted').text,en);
    }
    for (const id of ['xBoatBird2Guess','xPathKitten0Pick','xBunnyPath0Why','xColor0']) {
        assert.equal(echoPhrase(id),null);
    }
});

test('each guess names a star catcher and each proposal names what that catcher needs', () => {
    const catchers = {
        kittenBird:[/bird|小鸟|小鳥|새/,topics.kittenBird[1]],
        bunnyPlant:[topics.bunnyPlant[0],/bunny|兔|うさぎ|토끼/],
        boatBird:[/blue bird|青鸟|青い小鳥|파란 새/,topics.boatBird[1]],
    };
    for (const [key,subjects] of Object.entries(topics)) for (const i of sides) {
        const id = suffix => crossChoice({cross:{key}},i,suffix);
        for (const locale of locales) {
            const [guess,pick,why,observation,feeling] = suffixes.map(s => echoPhrase(id(s),locale).text);
            assert.match(guess,(catchers[key]??subjects)[i],key+' '+locale);
            for (const text of [pick,why]) assert.match(text,subjects[i],key+' '+locale);
            assert.equal(new Set([guess,pick,why,observation,feeling]).size,5);
            assert.match(guess,/[?？]$/);
            assert.match(why,/[?？]$/);
            if (locale==='en-US') {
                assert.match(guess,/^(Is|Are|Could) /);
                assert.match(pick,/^Let's /);
                assert.match(why,/^Why /);
                assert.doesNotMatch(observation,/^I /);
                assert.match(feeling,/^I /);
            }
        }
    }
});

function scene(key) {
    const roots=key.split(/(?=[A-Z])/).map(s => s.toLowerCase());
    return {cross:{key,roots},stage:'guess',readyPair:[false,false],hints:[false,false],
        guesses:[null,null],votes:[null,null]};
}

test('each side can report only its own pace after looking', () => {
    for (const key of crossKeys) for (const mark of sides) for (const arrives of sides) {
        const s = scene(key);
        Object.assign(s.cross,{pace:[{distance:1,delay:mark,boost:0},{distance:3,delay:0,boost:1}],arrives});
        const heard = (i,sent) => crossLines({...s,speaker:1-i,sent},i);
        assert.ok(!heard(1,'pFar').includes('pSteps3'));
        s.hints[0]=true;
        assert.ok(crossLines(s,0).includes('pFar'));
        assert.ok(!heard(1,'pMove').includes('pWind'));
        s.hints[1]=true;
        assert.ok(heard(1,'pFar').includes('pSteps3'));
        assert.ok(heard(1,'pMove').includes('pWind'));
        assert.ok(heard(0,'pMove').includes(mark?'pRest1':'pGoNow'));
        assert.ok(!crossLines(s,0).includes('pWind'));
        for (const i of sides) {
            const guesses=sides.map(n=>crossChoice(s,n,'Guess'));
            assert.deepEqual(heard(i,'xThink'),guesses);
            assert.deepEqual(heard(i,'xMatch'),guesses);
        }
    }
});

test('partners can compare guesses, while a skipped guess never counts as agreement', () => {
    for (const key of crossKeys) for (const speaker of sides) for (const guess of sides) {
        const s=scene(key), partner=1-speaker;
        s.guesses[speaker]=guess;
        const sent=crossChoice(s,guess,'Guess');
        for (const other of sides) {
            s.guesses[partner]=other;
            const reply=crossLines({...s,speaker,sent},partner);
            assert.ok(reply.includes(guess===other?'xSame':'xDifferent'));
            assert.ok(reply.includes(crossChoice(s,other,'Guess')));
        }
        s.guesses[partner]=2;
        const skip=crossLines({...s,speaker,sent},partner);
        assert.equal(new Set(skip).size,2);
        assert.ok(skip.includes('xTry') && skip.includes('xGo'));
        assert.equal(skip.some(id=>id==='xSame'||id==='xDifferent'),false);
    }
});

test('both partners can ask about a different priority and save the remaining one for a return', () => {
    for (const key of crossKeys) for (const i of sides) for (const first of sides) {
        const s=scene(key);
        const id=(n,end)=>crossChoice(s,n,end);
        s.stage='help';
        s.votes[i]=first;
        s.votes[1-i]=1-first;
        const heard=(speaker,sent)=>crossLines({...s,speaker,sent},1-speaker);
        assert.ok(crossLines(s,i).includes(id(first,'Pick')));
        assert.ok(heard(i,id(first,'Pick')).includes(id(first,'Why')));
        const reasons=heard(1-i,id(first,'Why'));
        assert.deepEqual(reasons,[id(first,'A'),id(first,'B')]);
        for (const reason of reasons) assert.ok(heard(i,reason).includes('wOkay'));
        s.stage='won';
        s.first=first;
        assert.ok(heard(i,'xOwe').includes(id(1-first,'Pick')));
        assert.ok(heard(i,'xBack').includes('xPromise'));
        s.stage='return';
        assert.ok(heard(i,'wRemember').includes(id(1-first,'Pick')));
    }
});
