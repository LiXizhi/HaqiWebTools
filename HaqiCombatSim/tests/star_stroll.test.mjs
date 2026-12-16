import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {TRAIL_LANGUAGES} from '../js/star_trail_core.js';
import {trailBadge,REQUEST_CARD,RESPONSE_CARD,CHAT_CARD,CARD_LIMIT} from '../js/star_trail_pair_core.js';
import {answeredStrollRequest,currentDelivery,matchesStrollReply,nearbyPartner,strollBubbles,strollLine,strollMeetingPoint,
    strollFocus,strollRequest,suggestStrollReplies,withinReach} from '../js/star_stroll_core.js';
import {createStrollDelivery} from '../js/social/stroll_delivery.js';
import {distance,walkable} from '../js/adventure_world_core.js';

const data=JSON.parse(readFileSync(new URL('../data/adventure/star-trail.json',import.meta.url)));
const badge={v:1,key:'cafebabe8822',language:'zh',phase:'open',route:0,say:3,seq:1};

test('the same 80 cards have complete lines on both ends of every language pair',()=>{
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
    for (const value of [null,-1,CARD_LIMIT,'1',3.5]) assert.equal(strollLine(data,value,'en'),null);
});

test('suggested conversations stay within the shared phrases and never impersonate an item response',()=>{
    const remote={...badge,chat:1,card:9};
    assert.deepEqual(suggestStrollReplies(data,remote),[10,64,65]);
    assert.deepEqual(suggestStrollReplies(data,{...remote,chat:undefined}),[10]);
    assert.deepEqual(suggestStrollReplies(data,{...remote,seq:0}),[]);
    assert.deepEqual(suggestStrollReplies(data,{...remote,card:16}),[]);
    assert.deepEqual(suggestStrollReplies(data,{...remote,card:40}),[6,5,15]);
    assert.deepEqual(suggestStrollReplies(data,null),[]);
    assert.equal(data.conversation.length,CARD_LIMIT-CHAT_CARD);
    const reachable=new Set();
    for (const [from,choices] of Object.entries(data.suggest)) {
        assert.ok(strollLine(data,Number(from),'en'));
        assert.ok(choices.length>=2 && choices.length<=3 && new Set(choices).size===choices.length);
        for (const card of choices) {
            assert.ok(card<REQUEST_CARD || card>=CHAT_CARD);
            assert.ok(strollLine(data,card,'zh'));
            assert.ok(data.suggest[card]);
            reachable.add(card);
        }
    }
    for (let card=CHAT_CARD;card<CARD_LIMIT;card++) {
        assert.ok(reachable.has(card));
        assert.deepEqual(trailBadge({...remote,card,reply:'unused',typed:'local'}),{...remote,card});
        assert.equal(trailBadge({...badge,card}),null);
    }
    assert.equal(trailBadge({...remote,card:CARD_LIMIT}),null);
});

test('only one visible volunteer within walking range gets a greeting, and it stays pinned',()=>{
    const peer=(id,x,y,phase='open')=>({id,position:{x,y},profile:{name:id,trail:{...badge,phase}}});
    const a=peer('a',200,360),b=peer('b',260,360);
    const pick=(rows,hidden=[],previous)=>nearbyPartner(rows,{x:195,y:360},p=>p,390,844,new Set(hidden),previous);
    assert.equal(pick([b,a]).id,'a');
    assert.equal(pick([a,b],[],'b').id,'b');
    assert.equal(pick([a,b],['a']).id,'b');
    assert.equal(pick([a,b],['a','b']),null);
    assert.equal(pick([peer('busy',180,355,'duo'),peer('asking',181,362,'ask'),peer('far',195,721),
        peer('offscreen',402,351),peer('underHUD',191,156),{profile:{}}]),null);
    const edge=pick([peer('edge',18,400)]);
    assert.ok(edge.x>=88 && edge.y<400 && edge.arrow<0);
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

test('a delivery stays pinned to a specific peer, request and item',()=>{
    const request=strollRequest(data,{...badge,card:16},'en');
    const peer={id:'p1',profile:{trail:badge}};
    const delivery={peerId:'p1',receipt:request.receipt,item:'apple'};
    assert.ok(currentDelivery(delivery,peer,request));
    const inviter={id:'p2',profile:{trail:{...badge,phase:'ask'}}};
    assert.equal(strollFocus([inviter,peer],null,'p1',delivery),peer);
    assert.equal(strollFocus([inviter,peer],null,'p1',null),inviter);
    assert.equal(strollFocus([inviter],null,'p1',delivery),inviter);
    assert.ok(!currentDelivery(delivery,peer,null));
    assert.ok(!currentDelivery(delivery,null,request));
    assert.ok(!currentDelivery(delivery,{...peer,id:'p2'},request));
    assert.ok(!currentDelivery(delivery,peer,strollRequest(data,{...badge,card:16,seq:2},'en')));
    assert.ok(!currentDelivery(delivery,peer,strollRequest(data,{...badge,card:17},'en')));
    assert.ok(!currentDelivery(delivery,{...peer,profile:{trail:{...badge,phase:'ask'}}},request));
    assert.ok(withinReach({x:100,y:100},{x:100,y:265}));
    assert.ok(!withinReach({x:100,y:100},{x:100,y:266}));
    assert.ok(!withinReach({x:100,y:100},null));
});

test('a real walk is required for the item, and arrival never sends the answer by itself',()=>{
    const request=strollRequest(data,{...badge,card:16},'en');
    const peer={id:'p1',position:{x:1900,y:1800},profile:{trail:badge}};
    const ctx={world:{trees:[],buildings:[]},save:{position:{x:1100,y:1000}},
        renderer:{worldToScreen:p=>({x:640+p.x-ctx.save.position.x,y:400+p.y-ctx.save.position.y})},
        keys:new Set(),joystick:{x:0,y:0},setDestination(){},setTalkApproach(){},setFishingApproach(){},
        setPath(route){ctx.path=route;},clearMovementPath(){ctx.path=[];}};
    let buttons,sites,go,miss=0,answer=0,walk=0,carried,live=true;
    const view={paint:m=>{sites=m.sites;},feedback(){},highlight(){},position(){},prompt(){},dispose(){},
        handoff:(id,line)=>{carried=[id,line];},approachFriend(){}};
    const job=createStrollDelivery({
        canvas:{clientWidth:1280,clientHeight:800,focus(){}},getContext:()=>ctx,requestPath:(_,cb)=>{go=cb;},
        session:{resources:{data},language:'en',native:'zh'},peer,request,partner:()=>peer,
        sound:{play(){}},active:()=>live,watch(){},miss:()=>miss++,walk:()=>walk++,reply:()=>answer++,
        makeView:(canvas,assets,config,cb)=>{buttons=cb;return view;},
    });
    job.start();
    const [a,b]=sites.filter(s=>s.id!=='apple');
    const apple=sites.find(s=>s.id==='apple');
    buttons.give();
    buttons.approach(a.id);
    const stale=go;
    buttons.approach(b.id);
    stale([a.point]);
    assert.equal(ctx.path,undefined);
    go([b.point]);
    ctx.save.position=a.point;
    job.tick(ctx,.1,peer);
    assert.equal(miss,0);
    ctx.save.position=b.point;
    job.tick(ctx,.1,peer);
    job.tick(ctx,.1,peer);
    assert.equal(miss,1);
    assert.deepEqual(ctx.path,[]);
    ctx.save.position=apple.point;
    job.tick(ctx,.1,peer);
    job.tick(ctx,.9,peer);
    assert.deepEqual(carried,['apple',request.answer.text]);
    assert.equal(answer,0);
    buttons.give();
    assert.equal(walk,1);
    peer.position=apple.point;
    job.tick(ctx,.1,peer);
    assert.equal(answer,0);
    peer.position={x:1850,y:1920};
    buttons.give();
    assert.equal(answer,0);
    assert.equal(walk,2);
    peer.position=apple.point;
    job.tick(ctx,.1,peer);
    buttons.give();
    assert.equal(answer,1);
    live=false;
    job.dispose();
    buttons.give();
    assert.equal(answer,1);
});
