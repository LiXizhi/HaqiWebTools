import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {parseLocaleFile} from '../js/locale_core.js';
import {islands} from '../js/tide_tales_core.js';
import {moments} from '../js/tide_moment_tales_core.js';
import {newTide,stepTide,tideView,tideNames} from '../js/tide_core.js';

test('both shores can distinguish all locations, marks, choices and jobs in every UI language',async()=>{
    for(const locale of ['en','ja','ko']){
        const file=new URL('../data/adventure/locale/'+locale+'.txt',import.meta.url);
        const table=parseLocaleFile(await readFile(file,'utf8'));
        function label(key){
            const value=table[key];
            assert.ok(value?.trim(),locale+' missing '+key);
            const slots=s=>(s.match(/\{\w+\}/g)||[]).sort();
            assert.deepEqual(slots(value),slots(key),locale+' placeholders in '+key);
            return value;
        }
        function distinct(keys){
            const values=keys.map(label);
            assert.equal(new Set(values).size,values.length,locale+' ambiguous '+keys);
        }
        distinct(tideNames);
        distinct(islands.map(i=>i.name));
        distinct(['暂离，回星愿地图','结束这次同行','接着玩','确认结束同行']);
        distinct(['开一间双人邮局','加入','取消加入','这次先不了','一起出发']);
        for(const key of ['先和朋友核对房码　{code}','我 {n} · 同伴 {m}','回话 · {place}',
            '已问{place}，等同伴回话。','同伴提过','同伴已经完成了{job}。','同伴来{job}。',
            '我圈了{pair}','同伴约你去{island}。','我提议去{island}。','同伴注意到　{line}'])label(key);
        for(const [id,island] of islands.entries()){
            label(island.guest);
            label(island.intro);
            distinct(island.places.map(p=>p.zh));
            distinct(island.clues.flat().map(c=>c.title));
            for(const c of island.clues.flat())label(c.extra);
            distinct(island.plans.map(p=>p.title));
            for(const plan of island.plans){
                label(plan.end);label(plan.again);label(plan.why.zh);
            }
            for(const jobs of island.jobs)distinct(jobs);
            for(const group of Object.values(moments[id]))distinct(group.map(entry=>entry.zh));
        }
    }
});

const anchors=[
    ['bubbles','ribbon','water','song','tail','gulls'],
    ['footprints','envelope','hoots','mailbox','bread','window'],
    ['paper','tail','string','grass','feather','chimes'],
    ['pearl','stone','grass','drum','fish','horn'],
    ['ticket','suitcase','whistle','ice','mittens','snowball'],
    ['ink','stamp','names','moonlight','star','dove'],
];

test('the two explorers can each match one request just by reading their own shore',()=>{
    assert.equal(islands.length,6);
    const titles=new Set();
    for(const [id,island] of islands.entries()){
        assert.equal(island.clues.length,2);
        for(const [side,shore] of island.clues.entries()){
            assert.equal(shore.length,3);
            for(const [i,clue] of shore.entries()){
                const keyword=anchors[id][3*side+i];
                const has=line=>line.en.toLowerCase().split(/[^a-z]+/).includes(keyword);
                assert.ok(has(clue.ask),clue.ask.en);
                assert.match(clue.ask.en,/\?$/);
                assert.match(clue.ask.zh,/？$/);
                assert.deepEqual(shore.filter(c=>has(c.see)),[clue],keyword);
                assert.match(clue.title,/^\p{Script=Han}{2,5}$/u);
                titles.add(clue.title);
                assert.ok(clue.extra.length<=26&&clue.extra.length>0);
            }
        }
    }
    assert.equal(titles.size,36);
});

test('every stop offers two jobs per plan and two distinct reunions and memories',()=>{
    const returns=new Set(),endings=new Set(),places=new Set();
    for(const island of islands){
        assert.ok(island.intro.includes(island.guest),island.intro);
        assert.ok(island.intro.length<=26);
        assert.match(island.nameEn,/^[A-Z][A-Za-z ]+$/);
        assert.match(island.guestEn,/^[a-z ]+$/);
        assert.equal(island.places.length,3);
        for(const loc of island.places){
            assert.match(loc.zh,/^\p{Script=Han}{2,4}$/u);
            assert.match(loc.en,/^[A-Z][a-z]+(?: [A-Z][a-z]+)*$/);
            places.add(loc.en);
        }
        assert.equal(island.plans.length,2);
        assert.equal(island.jobs.length,2);
        assert.equal(island.notes.length,2);
        for(const [i,plan] of island.plans.entries()){
            assert.ok(plan.title.length<=5&&plan.title.length>0);
            assert.equal(island.jobs[i].length,2);
            assert.equal(new Set(island.jobs[i]).size,2);
            for(const task of island.jobs[i])assert.ok(task.length>0&&task.length<=8);
            assert.ok(plan.end.length>0&&plan.end.length<=26);
            assert.ok(plan.again.length>0&&plan.again.length<=26);
            endings.add(plan.end);
            returns.add(plan.again);
        }
    }
    assert.equal(places.size,18);
    assert.equal(endings.size,12);
    assert.equal(returns.size,12);
});

test('the 144 spoken lines have distinct, short Chinese and English versions',()=>{
    const all=islands.flatMap(island=>[
        ...island.clues.flat().flatMap(c=>[c.ask,c.see,c.reason]),
        ...island.plans.flatMap(p=>[p.say,p.why]),
        ...island.notes,
    ]);
    for(const {zh,en} of all){
        assert.match(zh,/\p{Script=Han}/u);
        assert.ok(zh.length<=18,zh);
        assert.match(en,/^[A-Z][A-Za-z ,'!?-]*[.!?]$/,en);
        assert.ok(en.length<=40&&en.split(' ').length<=8,en);
    }
    for(const key of ['zh','en'])assert.equal(new Set(all.map(line=>line[key])).size,144);
});

test('the illustrated harbor voyage works from a false match to a shared plan, letters and reunion',async()=>{
    const draft=await readFile(new URL('../docs/story/drafts/tide-post.md',import.meta.url),'utf8');
    const lines=draft.split('\n').filter(l=>l.startsWith('| D-tide-post-')).map(l=>l.split('|').slice(1,-1).map(s=>s.trim()));
    assert.equal(new Set(lines.map(row=>row[0])).size,lines.length);
    const script=[];
    let s=newTide(394);
    const view=i=>tideView(s,i);
    const act=(i,type,v)=>{
        const serial=s.serial;
        const next=stepTide(s,i,{type,v,round:s.round,stage:s.stage});
        assert.ok(next,type+' '+v);
        s=next;
        if(s.serial!==serial){
            const {from,en,zh}=view(1-i).chat.at(-1);
            assert.equal(from,i);
            if(type==='text'){
                assert.ok(draft.includes(en));
                assert.deepEqual([en,zh],[v,'']);
            }else script.push([tideNames[view(i).side],en,zh]);
        }
    };
    const say=(i,v)=>act(i,'say',v);
    const lock=(i,mine,theirs)=>{
        act(i,'mine',mine);
        act(i,'theirs',theirs);
        act(i,'lock',mine*3+theirs);
    };
    act(0,'visit',2);
    act(1,'visit',0);
    say(1,'ask');
    say(0,'found');
    say(0,'probe');
    say(1,'found');
    assert.deepEqual(view(1).peer.shared,[{place:2,clue:2,sound:0,sign:null}]);
    assert.deepEqual(view(0).peer.shared,[{place:0,clue:2,sound:null,sign:0}]);
    lock(0,2,0);
    lock(1,0,2);
    assert.equal(s.stage,'hunt');
    assert.equal(view(0).miss,'sign');
    act(1,'visit',1);
    act(0,'theirs',0);
    say(0,'askAt0');
    assert.equal(view(1).peer.question,0);
    say(1,'tellAt0');
    assert.equal(view(1).peer.question,null);
    say(0,'reason');
    for(const i of [0,1])assert.deepEqual(view(i).peer.shared,[view(1-i).me.found[0]]);

    act(0,'visit',0);
    say(1,'help');
    say(0,'found');
    say(0,'help');
    say(1,'found');
    say(0,'probe');
    say(1,'reason');
    say(0,'reason');
    act(0,'visit',1);
    say(1,'where');
    say(0,'here');
    lock(1,1,0);
    lock(0,0,1);
    assert.equal(s.stage,'plan');
    assert.deepEqual([view(0).peer.beat,view(1).peer.beat],[null,null]);
    say(1,'curious');
    say(0,'noticed');
    assert.deepEqual([view(0).peer.beat,view(1).peer.beat],[null,1]);
    say(1,'noticed');
    assert.equal(view(0).peer.beat,0);
    act(0,'choose',0);
    say(1,'why');
    say(0,'because');
    act(1,'choose',1);
    say(1,'because');
    say(0,'pick');
    assert.equal(view(0).me.idea,0);
    act(0,'choose',1);
    act(0,'work',1);
    act(1,'work',1);
    assert.equal(s.stage,'post');
    for(const i of [0,1]){
        act(i,'favorite',i===0?2:1);
        act(i,'note',1-i);
        act(i,'wish',i);
        act(i,'seal');
        assert.ok(!Object.hasOwn(view(1-i).peer,'wish'));
    }
    act(1,'open',0);
    assert.equal(view(0).card,null);
    act(0,'open',-1);
    const {card}=view(1);
    assert.deepEqual(view(0).book,[card]);
    assert.deepEqual(card.moment,{sound:2,sign:2});
    for(const gift of card.gifts){
        const {side,note,wish}=gift;
        for(const {en,zh} of [islands[0].notes[note],moments[0].visits[wish]])script.push([tideNames[side],en,zh]);
    }
    assert.deepEqual(card.gifts.map(g=>[g.beat,g.explained,g.wish]),[[1,false,0],[0,true,1]]);
    say(1,'memory');
    say(0,'kept');
    act(0,'text','Did you see the crab too?');
    say(0,'tomorrow');
    say(1,'yes');
    assert.equal(s.stage,'book');
    act(0,'invite',0);
    const waiting=s;
    act(1,'invite',0);
    assert.equal(view(0).side,1);
    assert.deepEqual(view(0).past,card);
    assert.deepEqual(script,lines.filter(([id])=>id.startsWith('D-tide-post-01-')).map(row=>row.slice(1)));

    // A pre-moment card only knew the two finds, keepsakes, notes and decision.
    const legacy={round:1,island:0,choice:1,gifts:[
        {side:0,place:2,memory:2,note:1,clue:0,where:0},
        {side:1,place:1,memory:0,note:0,clue:0,where:1},
    ]};
    assert.deepEqual(card.gifts.map(({side,place,memory,note,clue,where})=>({side,place,memory,note,clue,where})),legacy.gifts);
    s={...waiting,book:[legacy]};
    act(1,'invite',0);
    assert.deepEqual(view(1).past,legacy);
    assert.equal(s.stage,'hunt');
    assert.ok(draft.includes(islands[0].plans[view(1).past.choice].again));
    const notes=lines.filter(row=>row.length===3);
    assert.equal(notes.length,islands.length-1);
    for(const [i,[id,en,zh]] of notes.entries()){
        assert.ok(islands[i+1].notes.some(note=>note.en===en&&note.zh===zh),id);
    }
});
