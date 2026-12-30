import test from 'node:test';
import assert from 'node:assert/strict';
import {whaleCard,lanternCard,lanternChoices,lanternScene,lanternName,whaleWords,newRoam,stepRoam,roamView} from '../js/roam_core.js';
import {roamPlaces as places} from '../js/roam_places_core.js';
import {createRoamRooms} from '../scripts/roam_rooms.mjs';

const at=id=>({...places[id],activity:'walk'});
const local={id:9,kind:'bird',sky:'gust',variant:1,source:'water',depth:2,origin:4,day:347,lead:3};

test('the diver can share just a landmark, boat and creature without sharing their diary',()=>{
    const card=lanternCard(local);
    assert.deepEqual(card,{id:9,lantern:{kind:'bird',sky:'gust',variant:1,source:'water',depth:2}});
    assert.deepEqual(whaleCard(card),card);
    assert.equal(lanternCard(),null);
    for(const patch of [{source:'miss'},{variant:4},{id:21},{depth:0},{sky:'__proto__'},{kind:'toString'}]){
        assert.equal(lanternCard({...local,...patch}),null);
    }
});

test('the same visible view has just one invitation even when the light moves away',()=>{
    const latest={...local,sail:'foam'};
    const book={lantern:latest,keepsake:{...latest,day:100,lead:4,depart:{day:103,care:'nest'}}};
    const card=lanternCard(latest);
    assert.deepEqual(lanternChoices(book),{lantern:null,keepsake:card});
    assert.deepEqual(lanternChoices({lantern:latest}),{lantern:card,keepsake:null});
    assert.deepEqual(lanternChoices(),{lantern:null,keepsake:null});
    for(const kept of [local,{...latest,id:2},{...latest,sail:'hush'},{...latest,variant:0}]){
        assert.deepEqual(lanternChoices({lantern:latest,keepsake:kept}),{lantern:card,keepsake:lanternCard(kept)});
        assert.deepEqual(lanternChoices({lantern:kept,keepsake:latest}),{lantern:lanternCard(kept),keepsake:card});
    }
});

test('only three star ray looks are public and a saved invitation carries no private field',()=>{
    const card=lanternCard({...local,sail:'call'});
    assert.deepEqual(card,{id:9,lantern:{...lanternCard(local).lantern,sail:'call'}});
    const attempt=a=>stepRoam(newRoam(5),0,{type:'whale',...a},[at(9),at(1)],100);
    for(const sail of [null,undefined,0,['call'],'brook','constructor','__proto__']){
        assert.equal(lanternCard({...local,sail}),null);
        assert.equal(attempt({card:{id:9,lantern:{...card.lantern,sail}}}),null);
    }
    for(const saved of ['true',1,false,{},local])assert.equal(attempt({card,saved}),null);
    assert.equal(attempt({card:{id:9,seed:4,sky:'gust',bond:1},saved:true}),null);
    assert.equal(attempt({card:{id:9,lantern:{...card.lantern,keepsake:true}}}),null);
    const regular=attempt({card}),saved=attempt({card,saved:true});
    assert.match(regular.messages[0].en,/Want to see a star ray/);
    assert.match(saved.messages[0].en,/I saved this view for you!/);
    assert.match(saved.messages[0].zh,/星帆鳐和星河水母/);
    assert.deepEqual(saved.calls,regular.calls);
    assert.deepEqual(saved.calls[0].whale,card);
    assert.deepEqual(card,whaleCard(card));
});

test('the chosen ray guides both players and lets the guest ask how it came along',()=>{
    for(const [sail,answer] of [['hush',/quietly/],['call',/second call/],['foam',/bubbles/]]){
        const poses=[at(4),at(9)],card=lanternCard({...local,sail});
        assert.equal(lanternScene(card.lantern).name,'星河水母');
        assert.equal(lanternName(card.lantern),'星帆鳐和星河水母');
        const invite=stepRoam(newRoam(10),1,{type:'whale',card,saved:true},poses,1000);
        const {n}=invite.calls[1];
        assert.equal(stepRoam(invite,0,{type:'answer',n,yes:false},poses,1001).whale,undefined);
        const accepted=stepRoam(invite,0,{type:'answer',n,yes:true},poses,1001);
        const watch={type:'watch',n};
        assert.equal(stepRoam(accepted,0,watch,poses,1002),null);
        poses[0]=at(9);
        const heard=stepRoam(accepted,0,watch,poses,1003);
        for(const i of [0,1])assert.deepEqual(whaleCard(roamView(heard,i).whale),card);
        assert.match(heard.messages.at(-1).en,/star ray/);
        const told=stepRoam(heard,1,watch,poses,1004);
        assert.match(told.messages.at(-1).en,answer);
        assert.equal(stepRoam(told,1,watch,poses,1005),null);
        assert.deepEqual(told.memories,[]);
    }
});

test('the room rejects mixed scenery, secrets, incomplete and malformed dive cards',()=>{
    const card=lanternCard(local),{lantern}=card;
    const blocked=patch=>assert.equal(stepRoam(newRoam(5),0,{type:'whale',card:{...card,...patch}},[at(9),at(1)],100),null);
    for(const patch of [{id:12},{day:347},{lead:3},{seed:10},{bond:1},{song:{}},{brook:{}},{style:'calm'}])blocked(patch);
    for(const value of [null,[],local,'water',{},false,{...lantern,depth:'2'},{...lantern,variant:3},
        {...lantern,source:'both'},{...lantern,sky:'__proto__'},{...lantern,kind:['bird']},
        {...lantern,lead:4},{...lantern,moves:['pick','bank']},{...lantern,id:9}]){
        blocked({lantern:value});
    }
});

test('a host and guest see the same discovery only at its destination and can still go whale watching',()=>{
    const names=['月贝灯','星河水母','睡莲秋千','飞树花园'];
    for(const source of ['water','seed'])for(const depth of [1,2]){
        const api=createRoamRooms({rules:{stepRoam,newRoam,roamView},now:()=>9000});
        const send=(side,type,extra={})=>api.dispatch({type,token:side.token,...extra});
        const host=api.dispatch({type:'create',pose:at(9)});
        const other=api.dispatch({type:'join',code:host.code,pose:at(2)});
        send(host,'accept',{code:host.code});
        const act=(s,seq,action)=>send(s,'act',{action,seq});
        const card=lanternCard({...local,source,depth});
        const name=names.shift();
        assert.equal(lanternScene(card.lantern).name,name);
        const pending=act(host,1,{type:'whale',card}).game;
        const {n}=pending.calls[0];
        assert.match(pending.messages.at(-1).en,/Want to see/);
        const seen=act(other,1,{type:'answer',n,yes:true}).game;
        assert.deepEqual(seen.whale.near,[true,false]);
        assert.equal(stepRoam({...newRoam(1),whale:seen.whale},0,{type:'watch',n},[at(9),at(2)],9010),null);
        const both=send(other,'sync',{pose:at(9)}).game;
        assert(both.whale.near.every(Boolean));
        assert.deepEqual(both.whale,send(host,'sync').game.whale);
        assert.deepEqual(whaleCard(both.whale),card);
        for(const [i,actor] of [other,host].entries()){
            const question=act(actor,2,{type:'watch',n}).game;
            const words=whaleWords(card,!!i);
            assert.equal(question.messages.at(-1).en,words[0]);
            assert(words[1]);
            assert.deepEqual(question.memories,[]);
        }
        assert.equal(act(other,3,{type:'stop',n}).game.whale,undefined);
        const whale={id:2,seed:99,sky:'glow',bond:1};
        const retry=act(host,3,{type:'whale',card:whale}).game;
        assert.deepEqual(retry.calls[0].whale,whale);
    }
});
