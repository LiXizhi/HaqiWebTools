import test from 'node:test';
import assert from 'node:assert/strict';
import {whaleCard,whaleWords,brookScene,newRoam,stepRoam,roamView} from '../js/roam_core.js';
import {roamPlaces as places} from '../js/roam_places_core.js';
import {createRoamRooms} from '../scripts/roam_rooms.mjs';

function home(reward){
    const far=reward==='both';
    return {id:9,sky:'glow',bond:far?3:2,style:far?'wild':'calm',seed:2468};
}
const picture=reward=>({reward,kind:'fox',variant:1,sky:'gust'});
const at=id=>({...places[id],activity:'walk'});

test('the shared landscape omits unchosen banks, animal care, trace, route and day',()=>{
    for(const reward of ['water','seed','both','miss']){
        const local={...picture(reward),day:20843,bank:'a',a:9,b:3,c:5,from:6,trace:1,care:'nest',seed:1357};
        const card=whaleCard(home(reward),undefined,local);
        assert.deepEqual(card,{...home(reward),brook:picture(reward)});
        assert.deepEqual(whaleCard(card),card);
    }
});
test('the room rejects mixed pictures, extra properties, unfinished rides and invalid rewards',()=>{
    const p=picture('water'),g=newRoam(5);
    const field={...home('water'),brook:p};
    const blocked=patch=>assert.equal(stepRoam(g,0,{type:'whale',card:{...field,...patch}},[at(2),at(5)],100),null);
    for(const patch of [{fish:true},{bond:1,style:'rest'},{style:'wild'},{style:undefined},
        {song:{kind:'bird',variant:1,sky:'glow',phase:'ready'}}])blocked(patch);
    for(const brook of [null,[],{},true,{...p,care:'food'},{...p,kind:'whale'},{...p,variant:3},
        {...p,reward:'both'},{...p,sky:'toString'},{...p,kind:'constructor'},{...p,reward:['water']},
        {...p,stage:'rapid'},{...p,reward:'__proto__'},{...p,reward:'never'}])blocked({brook});
});
test('both visitors must arrive to discuss the shared scene and may leave on their own',()=>{
    const actual={
        water:['倒流瀑布',/flow up/,/leaves/],seed:['云上花岛',/grow/,/seed/],
        both:['彩虹花瀑',/How did/,/both seeds/],miss:['一叶小舟',/What happened/,/way/],
    };
    for(const [reward,[name,q,a]] of Object.entries(actual)){
        const api=createRoamRooms({rules:{stepRoam,newRoam,roamView},now:()=>9000});
        const send=(side,type,extra={})=>api.dispatch({type,token:side.token,...extra});
        const host=api.dispatch({type:'create',pose:at(9)});
        const other=api.dispatch({type:'join',code:host.code,pose:at(2)});
        send(host,'accept',{code:host.code});
        const act=(s,seq,action)=>send(s,'act',{action,seq});
        const card=whaleCard(home(reward),undefined,picture(reward));
        const {n}=act(host,1,{type:'whale',card}).game.calls[0];
        assert.equal(brookScene(card).name,name);
        const seen=act(other,1,{type:'answer',n,yes:true}).game;
        assert(!seen.whale.near.every(Boolean));
        assert.equal(stepRoam({...newRoam(1),whale:seen.whale},0,{type:'watch',n},[at(9),at(2)],9010),null);
        const both=send(other,'sync',{pose:at(9)}).game;
        assert(both.whale.near.every(Boolean));
        assert.deepEqual(both.whale,send(host,'sync').game.whale);
        assert.deepEqual(both.whale.brook,picture(reward));
        assert.match(whaleWords(card,false)[0],q);
        const question=act(other,2,{type:'watch',n}).game;
        assert.match(question.messages.at(-1).en,q);
        const answer=act(host,2,{type:'watch',n}).game;
        assert.match(answer.messages.at(-1).en,a);
        assert.deepEqual(answer.memories,[]);
        assert.equal(act(other,3,{type:'stop',n}).game.whale,undefined);
    }
});
