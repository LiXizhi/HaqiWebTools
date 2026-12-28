import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {crossLines} from '../js/echo_cross_core.js';
import {guestLines} from '../js/echo_guest_core.js';
import {guestPlans} from '../js/echo_guest_stories_core.js';
import {guestPhrases} from '../js/social/echo_guest_phrases.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';

const lines=guestPhrases((code,en,zh,ja,ko,path)=>({code,en,zh,ja,ko,path}));
const ids=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+i);
const order=['gWhere','gHear',...ids('gSpot',3),...ids('gSound',3),'gWho',...ids('gFor',3),
    'gWhy','gBoth','gHelp',...ids('gWay',8),...ids('gReason',8),'gTry','gBack','gRemember','gAgain',
    ...ids('gPair',9),...ids('gDid',8),...ids('gThought',4)];
const draft=readFileSync(new URL('../docs/story/drafts/echo-spring-guest.md',import.meta.url),'utf8');
const rows=draft.split(/\r?\n/).filter(r=>r.startsWith('| D-echo-spring-duo-24-'))
    .map(r=>r.split('|').slice(1,-1).map(s=>s.trim()));

test('every guest question, answer and invitation has a unique icon and a short four-language source',()=>{
    assert.deepEqual(Object.keys(lines),order);
    assert.equal(rows.length,order.length);
    assert.equal(new Set(Object.values(lines).map(l=>l.path)).size,order.length);
    for(const [i,id] of order.entries()){
        const {code,en,zh,ja,ko,path}=lines[id];
        const [label,when,...translations]=rows[i];
        assert.equal(code,'24-'+String(i+1).padStart(2,'0'));
        assert.equal(label,'D-echo-spring-duo-'+code);
        assert.ok(when);
        assert.deepEqual(translations,[en,zh,ja,ko]);
        assert.ok(en.length<=32&&en.split(' ').length<=8,id);
        assert.match(zh,/\p{Script=Han}/u);
        assert.match(ja,/[\p{Script=Hiragana}\p{Script=Katakana}]/u);
        assert.match(ko,/\p{Script=Hangul}/u);
        assert.match(path,/^M[MmLlHhVvAaQqTtCcSsZz0-9 .,-]+$/);
        const icon=echoPhrase(id).icon;
        assert.ok(icon.includes('<path d="'+path+'"/>'));
        for(const locale of ['en-US','zh-CN','ja-JP','ko-KR']){
            const lang=locale.slice(0,2),text=lines[id][lang];
            assert.deepEqual(echoPhrase(id,locale),{id,draft:label,en,zh,lang,text,icon});
            assert.equal(/[?？]$/.test(text),en.endsWith('?'),id+' '+lang);
        }
        assert.equal(echoPhrase(id,'unknown').text,en);
    }
    for(const id of ['gPair9','gSpot3','gSound3','gFor3','gWay8','gReason8','gDid8','gThought4'])assert.equal(echoPhrase(id),null);
});

test('reasons combine the actual place and sound only after both players volunteer them',()=>{
    const words={
        en:[['under the tree','by the bridge','on the boat'],['bell','thump','rustle']],
        zh:[['树下','桥边','船上'],['叮','咚','沙沙']],
        ja:[['木の下','橋のそば','船の上'],['チリン','ドン','カサカサ']],
        ko:[['나무 아래','다리 옆','배 위'],['딸랑','쿵','바스락']],
    };
    for(const [lang,[spots,sounds]] of Object.entries(words)){
        for(const [x,place] of spots.entries())for(const [y,sound] of sounds.entries()){
            const id='gPair'+(x*3+y);
            const matches=key=>[...spots,...sounds].filter(w=>lines[key][lang].includes(w));
            assert.deepEqual(matches('gSpot'+x),[place]);
            assert.deepEqual(matches('gSound'+y),[sound]);
            assert.deepEqual(matches(id),[place,sound]);
            assert.doesNotMatch(lines[id].en,/mouse|rabbit|bird|apple|water|pillow|umbrella/);
            for(const scout of [0,1])for(const speaker of [0,1]){
                const signs=scout?[y,x]:[x,y];
                for(const told of [[false,false],[false,true],[true,false],[true,true]]){
                    const s={stage:'listen',sent:'gWhy',speaker,cross:{leaf:{scout}},trail:{signs,told,ideas:[2,1]}};
                    const replies=guestLines(s,1-speaker);
                    assert.deepEqual(replies.filter(k=>k.startsWith('gPair')),told.every(Boolean)?[id]:[]);
                }
            }
        }
    }
});

test('asking why follows the speaker’s own plan when the friends disagree',()=>{
    assert.deepEqual(guestPlans.flat(),['整颗带走','切成片','喝一口','装满水瓶','垫脑袋','围成窝','一起撑','送它带走']);
    for(const [want,plans] of guestPlans.entries())for(const plan of plans.keys()){
        const n=want*2+plan;
        for(const speaker of [0,1]){
            const ways=speaker?[plan,1-plan]:[1-plan,plan];
            const s={stage:'care',cross:{care:{want}},trail:{ways},speaker,sent:'gWhy'};
            const replies=guestLines(s,1-speaker);
            assert.ok(replies.includes('gReason'+n));
            assert.ok(!replies.includes('gReason'+(n^1)));
            assert.ok(guestLines({...s,speaker:1-speaker,sent:'gReason'+n},speaker).includes('gTry'));
        }
    }
    for(const lang of ['en','zh','ja','ko'])for(const group of ['gWay','gReason','gDid']){
        assert.equal(new Set(ids(group,8).map(id=>echoPhrase(id,lang).text)).size,8);
    }
});

test('memories describe what we did, with one concrete outcome per joint decision',()=>{
    const detail=['whole apple','sliced','sip of water','filled','under its head','nest','shared','keep the umbrella'];
    for(const [n,hint] of detail.entries()){
        const care={want:Math.floor(n/2),plan:n%2};
        for(const speaker of [0,1]){
            const s={stage:'both',cross:{care},sent:'gRemember',speaker,readyPair:[false,false]};
            assert.ok(crossLines(s,1-speaker).includes('gDid'+n));
        }
        const reply=echoPhrase('gDid'+n).text;
        assert.match(reply,/^We (gave|sliced|filled|put|made|shared|let) /);
        assert.ok(reply.includes(hint));
        for(const lang of ['en','zh','ja','ko']){
            assert.notEqual(echoPhrase('gDid'+n,lang).text,echoPhrase('gWay'+n,lang).text);
        }
    }
});

test('a changed hunch points back to the item originally proposed in all four languages',()=>{
    const items={en:['apple','water','pillow','umbrella'],zh:['苹果','水','枕头','伞'],
        ja:['りんご','水','枕','傘'],ko:['사과','물','베개','우산']};
    for(const [lang,words] of Object.entries(items))for(const [n,word] of words.entries()){
        const before=echoPhrase('fNeed'+n,lang).text;
        const after=echoPhrase('gThought'+n,lang).text;
        assert.ok(before.includes(word));
        assert.deepEqual(words.filter(w=>after.includes(w)),[word]);
        assert.notEqual(after,before);
        if(lang==='en')assert.match(after,/^I thought it wanted /);
    }
});
