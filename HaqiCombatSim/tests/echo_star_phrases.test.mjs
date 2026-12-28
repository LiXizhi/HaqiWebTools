import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {paceLines} from '../js/echo_pace_core.js';
import {starPhrases} from '../js/social/echo_star_phrases.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const counts=[1,2,3,4,5];
const ids=[
    'zAsk',...counts.map(n=>'zBeat'+n),
    ...[2,3,4,5,6,7,8,9,10].map(n=>'zSum'+n),
    'zWho','zRemember','zKnew','zAgain','zFirst','zLeft','zRight',
];

test('the 22 lines about stars, shared counts and memories match their numbered drafts',()=>{
    const draft=readFileSync(new URL('../docs/story/drafts/echo-spring-star-lines.md',import.meta.url),'utf8');
    const rows=draft.split(/\r?\n/).filter(r=>r.startsWith('| D-echo-spring-duo-20-'))
        .map(r=>r.split('|').slice(1,-1).map(v=>v.trim()));
    const lines=starPhrases((...args)=>args);
    assert.deepEqual(Object.keys(lines),ids);
    assert.equal(rows.length,ids.length);
    const icons=new Set();
    for(const [i,id] of ids.entries()){
        const [draft,when,en,zh,ja,ko]=rows[i];
        const number='20-'+String(i+1).padStart(2,'0');
        assert.equal(draft,'D-echo-spring-duo-'+number);
        assert.ok(when);
        assert.equal(rows[i].length,6);
        assert.deepEqual(lines[id].slice(0,5),[number,en,zh,ja,ko]);
        assert.ok(en.length<=32&&en.split(' ').length<=8,id);
        assert.match(zh,/\p{Script=Han}/u);
        assert.match(ja,/\p{Script=Hiragana}/u);
        assert.match(ko,/\p{Script=Hangul}/u);
        const {icon}=echoPhrase(id);
        assert.match(icon,/^<svg .*aria-hidden="true".*<path d="M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+"\/><\/svg>$/);
        assert.ok(!icons.has(icon),id);
        icons.add(icon);
        for(const [locale,text] of Object.entries({'en-US':en,'zh-CN':zh,'ja-JP':ja,'ko-KR':ko})){
            const lang=locale.slice(0,2);
            assert.deepEqual(echoPhrase(id,locale),{id,draft,en,zh,lang,text,icon});
            assert.equal(/[?？]$/.test(text),en.endsWith('?'),id+' '+lang);
        }
        assert.equal(echoPhrase(id,'unlisted').text,en);
    }
    for(const id of ['zBeat0','zBeat6','zSum1','zSum11'])assert.equal(echoPhrase(id),null);
});

test('counts are spoken in the correct language and are only added after both replies',()=>{
    const numbers={
        en:['one','two','three','four','five','six','seven','eight','nine','ten'],
        zh:[...'一两三四五六七八九十'],
        ja:[...'一二三四五六七八九十'],
        ko:['한','두','세','네','다섯','여섯','일곱','여덟','아홉','열'],
    };
    const route=n=>({distance:Math.min(n,3),delay:Math.max(n-3,0),boost:0});
    for(const n of counts)for(const m of counts)for(const starter of [0,1]){
        const cross={pace:[route(n),route(m)],starter};
        const both={hints:[true,true],reports:[true,true],cross};
        const mine='zBeat'+n,peer='zBeat'+m,sum='zSum'+(n+m);
        const question=paceLines(both,0,'zFirst');
        assert.ok(question.includes(starter?'zRight':'zLeft'));
        assert.ok(paceLines(both,0,'zAsk').includes(mine));
        assert.ok(paceLines(both,1,'zAsk').includes(peer));
        assert.ok(!paceLines({...both,reports:[false,true]},0,peer).includes(sum));
        assert.ok(!paceLines({...both,reports:[true,false]},1,mine).includes(sum));
        assert.ok(paceLines(both,0,peer).includes(sum));
        assert.ok(paceLines(both,1,mine).includes(sum));
        for(const [lang,nums] of Object.entries(numbers)){
            const unit={en:' beat',zh:'拍',ja:'拍',ko:' 박자'}[lang];
            const check=(id,value)=>assert.ok(echoPhrase(id,lang).text.includes(nums[value-1]+unit),id+' '+lang);
            check(mine,n);
            check(peer,m);
            check(sum,n+m);
        }
    }
    assert.equal(echoPhrase('zBeat1').text,'I have one beat.');
    assert.equal(echoPhrase('zLeft').text,'The one on the left.');
    assert.equal(echoPhrase('zRight').text,'The one on the right.');
});
