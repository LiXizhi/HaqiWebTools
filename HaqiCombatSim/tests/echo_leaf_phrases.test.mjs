import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {leafBaskets,leafItems,leafStories} from '../js/echo_leaf_stories_core.js';
import {leafPhrases} from '../js/social/echo_leaf_phrases.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const lines=leafPhrases((number,en,zh,ja,ko,path)=>({number,en,zh,ja,ko,path}));
const draft=readFileSync(new URL('../docs/story/drafts/echo-spring-leaf-lines.md',import.meta.url),'utf8');
const rows=prefix=>draft.split(/\r?\n/).filter(r=>r.startsWith('| '+prefix))
    .map(r=>r.split('|').slice(1,-1).map(s=>s.trim()));
const items={en:['apple','water','pillow','umbrella'],zh:leafItems,ja:['りんご','水','枕','傘'],ko:['사과','물','베개','우산']};
const key=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+i);

test('leaf clues and follow-up questions match the four-language drafts and live phrase lookup',()=>{
    const ids=['fFind','fWant','fWhy','fInside',...key('fSee',12),...key('fNeed',4),...key('fBag',6),
        'fWhere','fStay','fFly','fAgain','fSure','fTry','fNew'];
    assert.deepEqual(Object.keys(lines),ids);
    const numbered=rows('D-echo-spring-duo-23-');
    assert.equal(numbered.length,ids.length);
    assert.equal(new Set(Object.values(lines).map(l=>l.path)).size,ids.length);
    for(const [i,id] of ids.entries()){
        const {number,en,zh,ja,ko,path}=lines[id];
        const [code,when,...translations]=numbered[i];
        assert.equal(number,'23-'+String(i+1).padStart(2,'0'));
        assert.equal(code,'D-echo-spring-duo-'+number);
        assert.ok(when);
        assert.deepEqual(translations,[en,zh,ja,ko]);
        assert.ok(en.length<=32&&en.split(' ').length<=8,id);
        assert.match(zh,/\p{Script=Han}/u);
        assert.match(ja,/\p{Script=Hiragana}/u);
        assert.match(ko,/\p{Script=Hangul}/u);
        assert.match(path,/^M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+$/);
        const icon=echoPhrase(id).icon;
        assert.ok(icon.includes('<path d="'+path+'"/>'));
        for(const locale of ['en-US','zh-CN','ja-JP','ko-KR']){
            const lang=locale.slice(0,2),text=lines[id][lang];
            assert.deepEqual(echoPhrase(id,locale),{id,draft:code,en,zh,lang,text,icon});
            assert.equal(/[?？]$/.test(text),en.endsWith('?'),id+' '+lang);
        }
        assert.equal(echoPhrase(id,'unlisted').text,en);
    }
});

test('observations never name an item and proposing one does not name its bank',()=>{
    assert.deepEqual(leafItems,['苹果','水','枕头','伞']);
    assert.equal(leafStories.length,12);
    assert.equal(new Set(leafStories.map(s=>s.clue)).size,12);
    assert.equal(new Set(leafStories.map(s=>s.ending)).size,12);
    const scenes=rows('fSee');
    assert.equal(scenes.length,leafStories.length);
    for(const [i,{clue,ending}] of leafStories.entries()){
        const id='fSee'+i,n=Math.floor(i/3);
        assert.ok(clue.length<=13&&ending.length<=14);
        assert.equal(lines[id].zh,clue+'。');
        assert.deepEqual(scenes[i],[id,clue,leafItems[n],ending]);
        for(const [lang,words] of Object.entries(items)){
            assert.ok(!words.some(w=>lines[id][lang].toLowerCase().includes(w)),lang+' '+clue);
            assert.deepEqual(words.filter(w=>lines['fNeed'+n][lang].includes(w)),[words[n]]);
        }
        assert.match(lines['fNeed'+n].en,/^I think it needs /);
        assert.doesNotMatch(lines['fNeed'+n].en,/left|right|pass|stay/i);
    }
});

test('each basket says exactly which two items are inside without disclosing who needs them',()=>{
    assert.deepEqual(leafBaskets,[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]]);
    // The basket may land on either bank. Avoid phrases like "my side".
    assert.equal(echoPhrase('fStay').text,'The basket has it.');
    for(const [lang,word] of Object.entries({en:'basket',zh:'篮子',ja:'かご',ko:'바구니'})){
        for(const id of ['fInside','fStay'])assert.ok(echoPhrase(id,lang).text.includes(word));
    }
    for(const [i,basket] of leafBaskets.entries()){
        for(const [lang,words] of Object.entries(items)){
            const phrase=lines['fBag'+i][lang].toLowerCase();
            assert.deepEqual(words.filter(w=>phrase.includes(w)),basket.map(n=>words[n]),lang+' '+i);
        }
    }
    for(const n of leafItems.keys())assert.equal(leafBaskets.filter(b=>b.includes(n)).length,3);
    for(const id of ['fSee12','fNeed4','fBag6'])assert.equal(echoPhrase(id),null);
});
