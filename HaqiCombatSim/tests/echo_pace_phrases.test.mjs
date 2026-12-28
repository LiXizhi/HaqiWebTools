import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {pacePhrases} from '../js/social/echo_pace_phrases.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';
import {beats,paceLines} from '../js/echo_pace_core.js';

const ids=[
    'pFar','pMove','pGoNow','pRest1','pRest2','pWind','pSteps1','pSteps2','pSteps3',
    'pRun10','pRun11','pRun12','pRun20','pRun21','pRun22','pRun30','pRun31','pRun32','pPush2','pPush3',
    'pRisk','pSee','pOther','pChange','pBack','pHelp','pDo','pDidIt','pAgain','pStay'
];
const lines=pacePhrases((number,en,zh,ja,ko,path)=>({number,en,zh,ja,ko,path}));

test('all 30 pace and invitation lines match their four-language drafts and have distinct icons',()=>{
    const draft=readFileSync(new URL('../docs/story/drafts/echo-spring-pace-lines.md',import.meta.url),'utf8');
    const rows=draft.split(/\r?\n/).filter(r=>r.startsWith('| D-echo-spring-duo-19-'))
        .map(r=>r.split('|').slice(1,-1).map(v=>v.trim()));
    assert.deepEqual(Object.keys(lines),ids);
    assert.equal(rows.length,ids.length);
    const paths=new Set();
    for(const [i,id] of ids.entries()){
        const {number,en,zh,ja,ko,path}=lines[id];
        const [key,when,...words]=rows[i];
        assert.equal(number,'19-'+String(i+1).padStart(2,'0'),id);
        assert.equal(key,'D-echo-spring-duo-'+number);
        assert.ok(when,id);
        assert.deepEqual(words,[en,zh,ja,ko],id);
        assert.ok(en.length<=34&&en.split(' ').length<=8,id);
        assert.match(zh,/\p{Script=Han}/u);
        assert.match(ja,/\p{Script=Hiragana}/u);
        assert.match(ko,/\p{Script=Hangul}/u);
        for(const word of words)assert.equal(/[?？]$/.test(word),en.endsWith('?'),id);
        assert.match(path,/^M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+$/);
        assert.ok(!paths.has(path),id);
        paths.add(path);
        for(const [lang,text] of Object.entries({en,zh,ja,ko})){
            const row=echoPhrase(id,lang);
            assert.equal(row.text,text,id);
            assert.equal(row.draft,key,id);
            assert.ok(row.icon.includes('<path d="'+path+'"/>'),id);
        }
    }
    assert.equal(echoPhrase('pTogether').draft,'D-echo-spring-duo-10-34');
});

test('waiting costs two beats and the wind saves one in a four-beat exchange',()=>{
    const duck={distance:1,delay:2,boost:0},boat={distance:2,delay:0,boost:1};
    assert.equal(beats(boat)+beats(duck),4);
    const s={hints:[true,true],cross:{pace:[duck,boat]}};
    const exchange=['pFar','pSteps1','pMove','pRest2','pPush2'];
    for(const [i,id] of exchange.entries()){
        assert.ok(paceLines(s,1-i%2,exchange[i-1]).includes(id),id);
    }
});

test('each combined clue gives the same distance and timing as the two short answers',()=>{
    const counts={en:['one','two','three'],zh:['一','两','三'],ja:['一','二','三'],ko:['한','두','세']};
    for(const [lang,nums] of Object.entries(counts)){
        const word=(n,unit)=>nums[n-1]+unit[lang];
        const steps=n=>word(n,{en:n===1?' step':' steps',zh:'步',ja:'歩',ko:' 걸음'});
        const beats=n=>word(n,{en:n===1?' beat':' beats',zh:'拍',ja:'拍',ko:' 박자'});
        const now={en:'now',zh:'不用等',ja:'すぐ',ko:'바로'}[lang];
        const wind={en:'wind',zh:'风',ja:'風',ko:'바람'}[lang];
        const contains=(id,fragment)=>assert.ok(lines[id][lang].toLowerCase().includes(fragment),[id,lang,fragment].join(' '));
        for(const n of [1,2,3]){
            contains('pSteps'+n,steps(n));
            for(const delay of [0,1,2]){
                const id='pRun'+n+delay;
                contains(id,steps(n));
                contains(id,delay?beats(delay):now);
                if(delay)contains('pRest'+delay,beats(delay));
            }
            if(n>1){
                contains('pPush'+n,steps(n));
                contains('pPush'+n,wind);
                contains('pWind',wind);
            }
        }
    }
});
