import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lanternCard,lanternChoices,lanternScene,lanternName,whaleCard,whaleWords,newRoam,stepRoam,roamView} from '../js/roam_core.js';
import {roamPlaces as places} from '../js/roam_places_core.js';
import {createRoamRooms} from '../scripts/roam_rooms.mjs';

const at=id=>({...places[id],activity:'walk'});
const shore={id:7,kind:'fox',variant:1,sky:'glow',source:'seed',depth:1,sail:'hush'};
const scene={...shore,flight:'rain'};
const flights={rain:'星沙雨',moon:'弯月舟',crown:'天幕鲸'};
const looks={rain:'a shower of stars',moon:'a crescent moon boat',crown:'a whale in the stars'};

test('a flight invitation reveals the scene but not its launch, how the ray returned or the keeper’s diary',()=>{
    const card=lanternCard({...scene,day:10,lead:4,origin:2,wind:[1],aim:19,route:[0,1],keepsake:shore});
    assert.deepEqual(card,{id:7,lantern:{kind:'fox',variant:1,sky:'glow',source:'seed',depth:1,sail:'hush',flight:'rain'}});
    assert.deepEqual(whaleCard(card),card);
    const ask=(lantern,other={})=>stepRoam(newRoam(12),0,{type:'whale',card:{id:7,lantern,...other}},[at(0),at(4)],100);
    for(const flight of ['constructor','__proto__','storm','',null,undefined,{},1,['rain']]){
        assert.equal(lanternCard({...scene,flight}),null);
        assert.equal(ask({...card.lantern,flight}),null);
    }
    const noRay={...card.lantern};
    delete noRay.sail;
    assert.equal(ask(noRay),null);
    for(const bad of [{sail:false},{sail:'red'},{wind:2},{day:10},{aim:11},{keepsake:shore},{depart:{day:1}}]){
        assert.equal(ask({...card.lantern,...bad}),null);
    }
    assert.equal(ask(card.lantern,{flight:'rain'}),null);
    assert.equal(ask(card.lantern,{brook:{}}),null);
});

test('keep two different flights or a flight and its home shore, even at the same spot in either order',()=>{
    const card=lanternCard(scene);
    for(const other of [shore,{...scene,flight:'moon'},{...scene,source:'water'},{...scene,sail:'foam'},{...scene,depth:2}]){
        const kept=lanternCard(other);
        assert.deepEqual(lanternChoices({lantern:scene,keepsake:other}),{keepsake:kept,lantern:card});
        assert.deepEqual(lanternChoices({lantern:other,keepsake:scene}),{keepsake:card,lantern:kept});
    }
    assert.deepEqual(lanternChoices({lantern:scene,keepsake:{...scene,day:30,lead:2}}),{keepsake:card,lantern:null});
    assert.equal(lanternName(shore),'星帆鳐和睡莲秋千');
});

test('the guest can recognize the old reflection under a moon boat',()=>{
    for(const [source,depth,name] of [
        ['water',1,'a moon pearl'],['water',2,'a star jellyfish'],['seed',1,'a lily swing'],['seed',2,'a flying garden'],
    ]){
        const card=lanternCard({...shore,source,depth,flight:'moon'});
        assert.equal(whaleWords(card,false)[0],'Is that '+name+'?');
        assert.match(whaleWords(card,true)[0],/reflection/);
    }
});

test('only the invited pair at the destination can ask about the returning ray and answer',()=>{
    for(const [flight,title] of Object.entries(flights)){
        const card=lanternCard({...shore,flight});
        const api=createRoamRooms({rules:{newRoam,stepRoam,roamView},now:()=>9000});
        const send=(p,type,data={})=>api.dispatch({type,token:p.token,...data});
        const A=api.dispatch({type:'create',pose:at(7)});
        const B=api.dispatch({type:'join',code:A.code,pose:at(2)});
        send(A,'accept',{code:A.code});
        const act=(p,seq,action)=>send(p,'act',{seq,action}).game;
        const call=act(A,1,{type:'whale',card,saved:true});
        assert.equal(lanternName(card.lantern),title);
        assert.equal(lanternScene(card.lantern).name,title);
        assert.ok(call.messages[0].en.includes(looks[flight]));
        assert.ok(call.messages[0].zh.includes(title));
        const n=call.calls[0].n;
        const accepted=act(B,1,{type:'answer',n,yes:true});
        assert.deepEqual(accepted.whale.near,[true,false]);
        assert.equal(stepRoam({...newRoam(11),whale:accepted.whale},1,{type:'watch',n},[at(7),at(2)],9001),null);
        const pair=send(B,'sync',{pose:at(7)}).game;
        assert.deepEqual(pair.whale.near,[true,true]);
        assert.deepEqual(whaleCard(pair.whale),card);
        assert.deepEqual(pair.whale,send(A,'sync').game.whale);
        const question=act(B,2,{type:'watch',n}),reply=act(A,2,{type:'watch',n});
        assert.ok(question.messages.at(-1).en.endsWith('?'));
        assert.deepEqual(question.messages.at(-1).en,whaleWords(card,false)[0]);
        assert.deepEqual(reply.messages.at(-1).en,whaleWords(card,true)[0]);
        assert.match(reply.messages.at(-1).en,({rain:/family/,moon:/reflection/,crown:/flight/})[flight]);
        assert.deepEqual(reply.memories,[]);
        assert.equal(act(B,3,{type:'stop',n}).whale,undefined);
        const extra=act(A,3,{type:'whale',card:lanternCard(shore)});
        assert.equal(whaleCard(extra.calls[0].whale).lantern.flight,undefined);
    }
});
