import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lanternChoices,starwakeScene,whaleCard,whaleWords,newRoam,stepRoam,roamView} from '../js/roam_core.js';
import {roamPlaces} from '../js/roam_places_core.js';
import {createRoamRooms} from '../scripts/roam_rooms.mjs';

const at=id=>({...roamPlaces[id],activity:'walk'});
const shore={id:7,kind:'fox',variant:1,sky:'glow',source:'seed',depth:1,sail:'hush'};
const star={...shore,flight:'moon'};
const view={id:7,day:16,origin:4,lead:3,sky:'rain',rare:false,pair:false,kind:'bird',tint:'gust'};
const invitation=v=>lanternChoices({starwake:{view:v}}).starwake;

test('a star trail is a third invitation even at the same spot, without revealing the journal',()=>{
    const options=lanternChoices({lantern:star,keepsake:shore,starwake:{view:{...view,private:'local'}}});
    const {starwake,...existing}=options;
    assert.deepEqual(existing,lanternChoices({lantern:star,keepsake:shore}));
    assert.deepEqual(starwake,{id:7,starwake:{sky:'rain',kind:'bird',tint:'gust',rare:false,pair:false}});
    assert.deepEqual(whaleCard(starwake),starwake);
    assert.deepEqual(whaleCard({...starwake,n:5,host:1,near:[false,false]}),starwake);
    assert.equal(invitation(null),undefined);
    assert.equal(invitation({}),undefined);
    const send=(card,details={})=>stepRoam(newRoam(17),0,{type:'whale',card,...details},[at(7),at(3)],220);
    for(const bad of [{sky:'crown'},{sky:['moon']},{tint:'mist'},{kind:'constructor'},{pair:1},{pair:true},{rare:null}]){
        assert.equal(invitation({...view,...bad}),undefined);
        assert.equal(send({id:7,starwake:{...starwake.starwake,...bad}}),null);
    }
    for(const bad of [{id:99},{starwake:null},{starwake:[]},{starwake:view},{lantern:options.lantern.lantern},
        {id:12},{id:'7'},{day:10},{starwake:{...starwake.starwake,origin:3}}]){
        assert.equal(send({...starwake,...bad}),null);
    }
    assert.equal(send(starwake,{saved:true}),null);
    assert.equal(send({...options.keepsake,starwake:starwake.starwake}),null);
});

test('star scenery arrives on both screens, and a voluntary question and answer require both visitors',()=>{
    for(const [sky,rare,pair,name] of [['rain',false,false,'星枝鹿'],['rain',true,false,'流星鹿群'],
        ['moon',false,false,'月光岛'],['moon',true,false,'浮莲群岛'],['moon',true,true,'鹿背月岛'],['rain',true,true,'鹿背月岛']]){
        const v={...view,sky,rare,pair},card=invitation(v),sight=starwakeScene(v);
        assert.equal(sight.name,name);
        assert.equal(whaleWords(card,false)[0],sight.q[0]);
        assert.equal(whaleWords(card,true)[0],sight.a[0]);
        assert.ok(sight.q[0].endsWith('?'));
        const rooms=createRoamRooms({rules:{newRoam,stepRoam,roamView},now:()=>9000});
        const dispatch=(p,type,data={})=>rooms.dispatch({type,token:p.token,...data});
        const a=rooms.dispatch({type:'create',pose:at(7)}),b=rooms.dispatch({type:'join',code:a.code,pose:at(2)});
        dispatch(a,'accept',{code:a.code});
        const act=(p,seq,action)=>dispatch(p,'act',{seq,action}).game;
        const call=act(a,1,{type:'whale',card});
        const n=call.calls[0].n;
        assert.ok(call.messages.at(-1).en.includes(sight.look));
        assert.ok(call.messages.at(-1).zh.includes(name));
        const accepted=act(b,1,{type:'answer',n,yes:true});
        assert.deepEqual(accepted.whale.near,[true,false]);
        assert.equal(stepRoam({...newRoam(8),whale:accepted.whale},1,{type:'watch',n},[at(7),at(2)],9001),null);
        const both=dispatch(b,'sync',{pose:at(7)}).game;
        assert.deepEqual(both.whale.near,[true,true]);
        assert.deepEqual(whaleCard(both.whale),card);
        assert.deepEqual(both.whale,dispatch(a,'sync').game.whale);
        const question=act(b,2,{type:'watch',n});
        assert.equal(question.messages.at(-1).en,sight.q[0]);
        assert.equal(whaleCard(question.whale).id,7);
        const answer=act(a,2,{type:'watch',n});
        assert.equal(answer.messages.at(-1).en,sight.a[0]);
        assert.deepEqual(answer.memories,[]);
        assert.equal(act(b,3,{type:'stop',n}).whale,undefined);
        const second=act(a,3,{type:'whale',card});
        const decline=act(b,4,{type:'answer',n:second.calls[0].n,yes:false});
        assert.equal(decline.whale,undefined);
        assert.deepEqual(decline.calls,[null,null]);
    }
});

