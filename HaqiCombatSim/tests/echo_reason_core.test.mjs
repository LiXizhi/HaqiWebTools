import test from 'node:test';
import assert from 'node:assert/strict';
import {crossKeys,crossChoice,readCrosses,reasonWord} from '../js/echo_cross_core.js';
import {waitWord} from '../js/echo_pace_core.js';
import {echoPhrase} from '../js/social/echo_spring_phrases.js';
import {reasonGift} from '../js/echo_reason_core.js';
import {crossNote} from '../js/views/adventure/echo_cross_view.js';

test('every remembered explanation has its own short reply, even if the final choice changed',()=>{
    const replies=new Set();
    for(const key of crossKeys)for(const pick of [0,1])for(const kind of ['A','B','risk','chance']){
        const cause=kind==='risk'?waitWord(key,pick,0):kind==='chance'?waitWord(key,1-pick,1):
            crossChoice({cross:{key}},pick,kind);
        assert.ok(echoPhrase(cause)?.en,cause);
        const reply=reasonGift(key,pick,kind);
        assert.match(reply,/^[\p{Script=Han}，]{1,13}[。！]$/u,cause+' '+reply);
        assert.ok(!replies.has(reply),cause+' '+reply);
        replies.add(reply);
        // A forecast is only visible to its observer. A personal reason
        // can come from either seat, regardless of which side they chose.
        const speakers=kind==='risk'?[pick]:kind==='chance'?[1-pick]:[0,1];
        for(const i of speakers)for(const first of [pick,1-pick]){
            const why=[null,null];
            why[i]={pick,kind};
            const [cross]=readCrosses([{key,why,first,wait:Number(kind==='chance'),
                from:['moth','frog'],done:true,arrives:0}]);
            assert.equal(reasonWord({cross},i),cause);
            assert.equal(reasonWord({cross},1-i),null);
            const remembered=cross.why[i];
            assert.equal(reasonGift(key,remembered.pick,remembered.kind),reply);
        }
    }
    assert.equal(replies.size,96);
});

test('risk recalls danger to the proposed rescue, chance recalls a discovery on the opposite side',()=>{
    assert.match(reasonGift('kittenBoat',0,'risk'),/沙/);
    assert.match(reasonGift('kittenBoat',0,'chance'),/花瓣/);
    assert.match(reasonGift('kittenBoat',1,'risk'),/游泳圈/);
    assert.match(reasonGift('kittenBoat',1,'chance'),/鱼群/);
    assert.match(reasonGift('kittenBoat',1,'B'),/牵手/);
    assert.match(reasonGift('kittenPlant',0,'B'),/喊/);
    assert.match(reasonGift('kittenPlant',1,'chance'),/猫妈妈/);
    assert.match(reasonGift('boatBird',1,'B'),/回信/);
});

test('my partner opens my old reason, then I receive its reply after we both help',()=>{
    const [cross]=readCrosses([{key:'kittenBoat',first:0,from:['moth','frog'],done:false,arrives:1,wait:1,
        why:[{pick:1,kind:'A'},{pick:1,kind:'B'}]}]);
    const s={phase:'answerCross',stage:'return',cross,seen:[false,false]};
    for(const i of [0,1]){
        const other=1-i;
        const word=reasonWord(s,i);
        const label=reasonGift(cross.key,1,cross.why[i].kind);
        assert.equal(crossNote(s,other),undefined);
        const opened=crossNote({...s,seen:[i===1,i===0]},other);
        assert.equal(opened.word,word);
        assert.match(opened.label,/补好纸船/);
        assert.notEqual(opened.label,label);
        assert.deepEqual(crossNote({...s,stage:'both'},i),{word,label});
    }
});

test('legacy or malformed reasons cannot unlock a reply',()=>{
    for(const invalid of [null,undefined,'__proto__','constructor','toString',{},[],true,2,1.1]){
        assert.equal(reasonGift(invalid,0,'A'),'');
        assert.equal(reasonGift('pathBoat',invalid,'A'),'');
        assert.equal(reasonGift('pathBoat',0,invalid),'');
    }
    assert.equal(reasonGift(['pathBoat'],0,'A'),'');
    assert.equal(reasonGift('pathBoat','0','A'),'');
    assert.equal(reasonGift('pathBoat',0,['A']),'');
});
