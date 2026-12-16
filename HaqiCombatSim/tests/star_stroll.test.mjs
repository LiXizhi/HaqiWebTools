import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TRAIL_LANGUAGES} from '../js/star_trail_core.js';
import {trailBadge,REQUEST_CARD,RESPONSE_CARD,CARD_LIMIT} from '../js/star_trail_pair_core.js';
import {answeredStrollRequest,matchesStrollReply,strollBubbles,strollLine,strollMeetingPoint,strollRequest} from '../js/star_stroll_core.js';
import {distance,walkable} from '../js/adventure_world_core.js';

const data=JSON.parse(readFileSync(new URL('../data/adventure/star-trail.json',import.meta.url)));
const badge={v:1,key:'cafebabe8822',language:'zh',phase:'open',route:0,say:3,seq:1};

test('the same 64 cards read naturally on both ends of every language pair',()=>{
    assert.equal(data.trails.flatMap(t=>t.items).length,RESPONSE_CARD-REQUEST_CARD);
    for(const language of Object.keys(TRAIL_LANGUAGES)) {
        for(let card=0;card<CARD_LIMIT;card++) {
            const item=strollLine(data,card,language);
            assert.ok(item.text?.trim());
            const request=strollRequest(data,{...badge,card},language);
            if (card<REQUEST_CARD || card>=RESPONSE_CARD) {assert.equal(request,null);continue;}
            const {question,answer,choices}=request;
            assert.equal(question.id,answer.id);
            assert.equal(question.word,answer.word);
            assert.equal(new Set(choices).size,3);
            assert.ok(choices.includes(item.id));
            assert.ok(matchesStrollReply(request,answer.text,language));
            assert.ok(matchesStrollReply(request,answer.word,language));
            assert.ok(!matchesStrollReply(request,question.text,language));
            assert.ok(!matchesStrollReply(request,'',language));
            assert.ok(!matchesStrollReply(request,'not '+answer.word,language));
            assert.deepEqual(strollRequest(data,{...badge,card},'en').choices,choices);
        }
    }
    for (const value of [null,-1,64,'1',3.5]) assert.equal(strollLine(data,value,'en'),null);
});

test('an answer must match the request number, temporary key and item',()=>{
    const request=strollRequest(data,{...badge,card:29},'en');
    const response={...badge,key:'beeabeeabeef',card:53,reply:{key:badge.key,seq:1}};
    assert.ok(answeredStrollRequest(request,response));
    assert.ok(!answeredStrollRequest(request,{...response,card:54}));
    assert.ok(!answeredStrollRequest(request,{...response,reply:{key:badge.key,seq:2}}));
    assert.ok(!answeredStrollRequest(request,{...response,reply:{key:response.key,seq:1}}));
    assert.ok(!answeredStrollRequest(null,response));
    assert.deepEqual(trailBadge({...response,draft:'draft',reply:{...response.reply,text:'draft'}}),response);
    for (const card of [1,7,64,1.1,'9',null,NaN]) assert.equal(trailBadge({...badge,card}),null);
    for (const reply of [null,{key:badge.key,seq:0},{key:'text',seq:1},{key:badge.key,seq:-1}]) {
        assert.equal(trailBadge({...response,reply}),null);
    }
    assert.equal(trailBadge({...badge,card:28,seq:0}),null);
    assert.equal(trailBadge({...response,phase:'duo',moves:'',to:'peer',other:badge.key}),null);
    assert.deepEqual(trailBadge({...badge,card:9,reply:'never share this'}),{...badge,card:9});
});

test('bubbles stay on the screen and apart even for two players at the same spawn',()=>{
    for (const [width,height] of [[320,568],[390,844],[640,360],[864,720],[1440,900]]) {
        for (const x of [0,width/2,width]) for (const dx of [-200,-32,0,80,960]) {
            const [a,b]=strollBubbles({x,y:height/2},{x:x+dx,y:height/2},width,height);
            for (const p of [a,b]) {
                assert.ok(p.x-p.size/2>=6 && p.x+p.size/2<=width-6);
                assert.ok(p.y>=130 && p.y<=height-70);
            }
            assert.ok(Math.abs(a.x-b.x)>=a.size+8);
        }
    }
});

test('meeting up leaves room to talk, avoids encounters and respects island obstacles',()=>{
    const world={trees:[],buildings:[],npcs:[],encounters:[{x:775,y:800}]};
    const peer={x:900,y:800};
    for(const origin of [peer,{x:580,y:800},{x:1200,y:900}]) {
        const point=strollMeetingPoint(world,origin,peer);
        assert.ok(walkable(world,point.x,point.y));
        assert.ok(distance(point,peer)>=72);
        assert.ok(distance(point,world.encounters[0])>=125);
    }
    assert.equal(strollMeetingPoint(world,peer,null),null);
    assert.equal(strollMeetingPoint(world,peer,{x:NaN,y:800}),null);
    assert.equal(strollMeetingPoint({...world,movementExclusions:[{...peer,radius:180}]},peer,peer),null);
});
