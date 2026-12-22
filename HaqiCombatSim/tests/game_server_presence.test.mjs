import test from 'node:test';
import assert from 'node:assert/strict';
import {createRemotePresence, presenceAppearance} from '../js/adventure_presence_core.js';

test('remote roster includes existing avatars, interpolates movement, and removes departures',()=>{
    const remote=createRemotePresence();remote.reset('haqi:camp','self');
    remote.receive({type:'entered',roomId:'haqi:camp'},0);
    remote.receive({type:'roster',roomId:'haqi:camp',players:[{id:'self',x:0,y:0},{id:'peer',name:'同伴',x:10,y:20,appearance:{appearance:'girl',bodyId:'dress',name:'同伴'}}]},0);
    assert.equal(remote.actors('haqi:camp',0).length,1);
    assert.equal(remote.actors('haqi:camp',0)[0].profile.bodyId,'dress');
    remote.receive({type:'relay',players:[{id:'peer',x:110,y:20,facing:2}]},1000);
    assert.equal(remote.actors('haqi:camp',1500)[0].position.x,60);
    assert.equal(remote.actors('haqi:camp',1500)[0].moving,true);
    assert.equal(remote.actors('haqi:camp',2000)[0].moving,false);
    remote.receive({type:'left',roomId:'haqi:camp',id:'peer'},2000);
    assert.deepEqual(remote.actors('haqi:camp',2000),[]);
});

test('room transitions discard stale messages and do not invent positions or resurrect peers',()=>{
    const remote=createRemotePresence();remote.reset('haqi:ice','self');
    remote.receive({type:'roster',roomId:'haqi:camp',players:[{id:'old',x:1,y:2}]},0);
    remote.receive({type:'relay',players:[{id:'old',x:1,y:2}]},0);
    remote.receive({type:'entered',roomId:'haqi:ice'},0);
    remote.receive({type:'roster',roomId:'haqi:ice',players:[{id:'new',name:'同伴'}]},0);
    assert.deepEqual(remote.actors('haqi:ice',0),[]);
    remote.receive({type:'relay',players:[{id:'new',x:3,y:4},{id:'old',x:1,y:2}]},0);
    assert.equal(remote.actors('haqi:ice',0).length,1);
    assert.deepEqual(remote.actors('haqi:camp',0),[]);
    remote.reset();assert.deepEqual(remote.actors('haqi:ice',0),[]);
});

test('appearance sends only built-in visual descriptors, never saves or credentials',()=>{
    const appearance=presenceAppearance({name:'同伴',headId:'elf-boy',token:'secret',inventory:{},customHead:{url:'https://external.invalid'},level:5});
    assert.deepEqual(appearance,{name:'同伴',headId:'elf-boy',level:5});
});

test('营地搭档的邀请和行动只来自有效外观，移动保留、撤销清空，不能由存档转发',()=>{
    const remote=createRemotePresence(), roomId='haqi:camp', id='peer';
    const ask={v:1,key:'0123456789abcdef',to:'haqi_'+'a'.repeat(40),phase:'ask'};
    const play={...ask,phase:'play',game:1,turn:1,sent:true,pick:0,ready:false};
    const profile=()=>remote.actors(roomId,1000)[0].profile;
    const appear=appearance=>remote.receive({type:'appear',id,appearance},1000);
    remote.reset(roomId,ask.to);
    remote.receive({type:'welcome',roomId},0);
    remote.receive({type:'roster',roomId,players:[{id,x:5,y:7,appearance:{name:'小满',duet:{...ask,wins:99}}}]},0);
    assert.deepEqual(profile().duet,ask);
    appear({duet:{...play,choices:[0,'fire']}});
    remote.receive({type:'relay',players:[{id,x:6,y:8}]},1000);
    assert.deepEqual(profile().duet,play);
    assert.equal(presenceAppearance(profile()).duet,undefined);
    appear({duet:{...play,pick:99}});
    assert.equal(profile().duet,undefined);
    appear({duet:ask});
    appear({name:'小满'});
    assert.equal(profile().duet,undefined);
});
