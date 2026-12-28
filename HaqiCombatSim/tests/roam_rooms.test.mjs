import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createRoamRooms,roamMiddleware,roamRoomsPlugin} from '../scripts/roam_rooms.mjs';

const pose=(x=100,zone='camp')=>({zone,x,y:345,facing:3,moving:true,activity:'walk',
    profile:{appearance:'girl',school:'life',headId:'elf-girl',bodyId:'female'}});
const send=(p,type,extra)=>({type,token:p.token,code:p.code,...extra});
const requestId=()=>randomBytes(16).toString('hex');
const wave=(p,seq)=>send(p,'act',{seq,action:{type:'wave'}});
const failure=reason=>e=>e.reason===reason&&/[\u4e00-\u9fff]/.test(e.message);
// Observe only the contract between transport and world rules. The visitors
// need not be on the same island to have a conversation.
const rules={
    newRoam:seed=>({seed,private:['bird','kite'],waves:[]}),
    roamView:(s,seat)=>({sight:s.private[seat],waves:s.waves,last:s.last}),
    stepRoam:(s,seat,action,poses,now)=>{
        if(action&&action.type!=='wave')return null;
        const waves=action?[...s.waves,seat]:s.waves;
        return {...s,waves,last:{seat,poses,now}};
    },
};
function fixture(limit){
    let now=100000;
    const rooms=createRoamRooms({rules,limit,now:()=>now});
    const ask=(body,ip='a')=>rooms.dispatch(body,ip);
    const pair=()=>{
        const a=ask({type:'create',pose:pose(100)});
        const b=ask({type:'join',pose:pose(200),code:a.code});
        return [a,b];
    };
    return {ask,pair,rooms,wait:ms=>now+=ms};
}

test('a meeting code allows knocking only; consent, withdrawal and old-code rejection stay private',()=>{
    const {ask,pair}=fixture();
    const [host,guest]=pair();
    assert.match(host.code,/^[1-9]\d{5}$/);
    assert.equal(host.status,'waiting');
    for(const v of [guest,ask(send(host,'sync'))]){
        assert.equal(v.status,'confirm');
        assert.equal(v.game,null);
        assert.equal(v.peer,null);
    }
    assert.throws(()=>ask({type:'sync',code:host.code}),failure('expired'));
    assert.throws(()=>ask({type:'join',code:host.code}),failure('unavailable'));
    assert.equal(ask(send(guest,'accept')).reason,'stale');
    assert.equal(ask(wave(host,1)).reason,'waiting');
    const next=ask(send(host,'decline'));
    assert.equal(next.status,'waiting');
    assert.notEqual(next.code,host.code);
    assert.equal(ask(send(host,'sync')).code,next.code);
    assert.equal(ask(send(guest,'sync')).reason,'declined');
    assert.throws(()=>ask({type:'join',code:host.code}),failure('unavailable'));
    const b=ask({type:'join',code:next.code});
    assert.equal(ask(send(host,'accept')).reason,'stale');
    assert.equal(ask(send(b,'leave')).status,'closed');
    assert.equal(ask(send(next,'sync')).status,'closed');
});

test('private views, independent movement, fishing, and temporary absence survive heartbeats',()=>{
    const {ask,pair,wait}=fixture();
    const [a,b]=pair();
    wait(6000);
    assert.equal(ask(send(a,'accept')).reason,'offline');
    ask(send(b,'sync',{pose:{...pose(455),activity:'fish'}}));
    const together=ask(send(a,'accept'));
    assert.equal(together.status,'active');
    assert.deepEqual(ask(send(a,'accept')),together);
    assert.equal(together.game.sight,'bird');
    assert.equal(together.peer.activity,'fish');
    assert.equal(together.peer.x,455);
    assert.ok(!JSON.stringify(together).includes('kite'));
    assert.ok(!JSON.stringify(together).includes(b.token));
    const away=ask(send(b,'sync',{pose:pose(20,'haqi')}));
    assert.equal(away.game.sight,'kite');
    assert.deepEqual(away.game.last,{seat:1,poses:[pose(100),pose(20,'haqi')],now:106000});
    assert.equal(ask(send(a,'sync')).peer.zone,'haqi');
    wait(5999);
    assert.equal(ask(send(a,'sync')).online,true);
    wait(1);
    const paused=ask(send(a,'sync'));
    assert.equal(paused.online,false);
    assert.equal(paused.peer,null);
    assert.equal(paused.game.last.poses[1],null);
    const back=ask(send(b,'sync',{pose:pose(40)}));
    assert.equal(back.peer.x,100);
    assert.equal(ask(send(a,'sync')).peer.x,40);
    const bad=send(a,'sync',{pose:{...pose(),x:Infinity}});
    assert.throws(()=>ask(bad),failure('position'));
    ask(send(a,'sync',{pose:{...pose(),name:'not shared',password:1,moving:1,activity:'secret',facing:32,
        profile:{...pose().profile,name:'do not send',headId:'https://invalid',bodyId:'__proto__',roleId:'123'}}}));
    assert.deepEqual(ask(send(b,'sync')).peer,{zone:'camp',x:100,y:345,facing:0,moving:false,activity:'walk',
        profile:{appearance:'girl',school:'life'}});
    ask(send(a,'sync',{pose:{...pose(),profile:{headId:'photo-confidential-boy',bodyId:'fake'}}}));
    assert.deepEqual(ask(send(b,'sync')).peer.profile,{});
    ask(send(a,'leave'));
    const closed=ask(send(b,'sync'));
    assert.equal(closed.status,'closed');
    assert.equal(closed.game,null);
    assert.equal(closed.peer,null);
});

test('lost responses do not repeat an invitation or action; a refusal does not consume a turn',()=>{
    const {ask}=fixture();
    const create={type:'create',id:requestId()};
    const a=ask(create);
    const join={type:'join',code:a.code,id:requestId()};
    const b=ask(join);
    assert.equal(ask(create).token,a.token);
    assert.equal(ask(join).token,b.token);
    assert.notEqual(a.token,b.token);
    ask(send(a,'accept'));
    for(const seq of [0,-1,2,null,NaN,1.5,'1']){
        assert.equal(ask(wave(a,seq)).reason,'sequence');
    }
    const invalid=ask({...wave(a,1),action:{type:'unknown'}});
    assert.equal(invalid.seq,0);
    assert.equal(invalid.status,'active');
    assert.equal(invalid.reason,'rejected');
    assert.match(invalid.error,/[\u4e00-\u9fff]/);
    const first=ask({...wave(a,1),pose:pose(77)});
    assert.equal(first.seq,1);
    assert.equal(ask(wave(b,1)).seq,1);
    const retry=ask({...wave(a,1),pose:pose(499)});
    assert.deepEqual(retry.game.waves,[0,1]);
    assert.equal(ask(send(b,'sync')).peer.x,77);
    assert.equal(ask(wave(a,2)).seq,2);
    assert.deepEqual(ask(wave(a,1)).game.waves,[0,1,0]);
});

test('idle rooms release capacity, and repeated joining is limited without blocking existing friends',()=>{
    const {ask,wait,pair}=fixture(1);
    const [a,b]=pair();
    ask(send(a,'accept'));
    assert.throws(()=>ask({type:'create'}),failure('capacity'));
    for(let k=0;k<24;k++)assert.throws(()=>ask({type:'join',code:'000000'},'other'),failure('unavailable'));
    assert.throws(()=>ask({type:'join',code:'000000'},'other'),failure('slow'));
    assert.equal(ask(send(a,'sync'),'other').status,'active');
    wait(60000);
    assert.throws(()=>ask({type:'join',code:'000000'},'other'),failure('unavailable'));
    wait(29*60000-1);
    assert.equal(ask(send(a,'sync')).status,'active');
    wait(30*60000);
    assert.equal(ask(send(b,'sync')).status,'closed');
    assert.equal(ask({type:'create'}).status,'waiting');
    wait(60000);
    assert.throws(()=>ask(send(a,'sync')),failure('expired'));
});

async function endpoint(t,install){
    let middleware;
    const httpServer=createServer((req,res)=>middleware(req,res,()=>res.writeHead(404).end()));
    install({config:{root:fileURLToPath(new URL('../',import.meta.url))},httpServer,
        middlewares:{use:fn=>{middleware=fn;}}});
    await new Promise(resolve=>httpServer.listen(0,'127.0.0.1',resolve));
    t.after(()=>new Promise(resolve=>httpServer.close(resolve)));
    const base='http://127.0.0.1:'+httpServer.address().port;
    const post=async(data,status=200,options={})=>{
        const res=await fetch(base+'/__roam',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},
            body:typeof data==='string'?data:JSON.stringify(data),...options});
        assert.equal(res.status,status);
        assert.equal(res.headers.get('cache-control'),'no-store');
        return res.json();
    };
    return {base,post};
}

test('the endpoint accepts only bounded same-origin JSON posts',async t=>{
    const {rooms}=fixture();
    const {base,post}=await endpoint(t,s=>s.middlewares.use(roamMiddleware(()=>rooms)));
    assert.equal((await fetch(base+'/wrong')).status,404);
    await post(undefined,405,{method:'GET'});
    await post({},415,{headers:{'Content-Type':'text/plain'}});
    await post({},403,{headers:{Origin:'https://invalid.example','Content-Type':'application/json'}});
    await post('{',400);
    await post([],400);
    await post('x'.repeat(4500),413);
    assert.equal((await post({type:'sync',token:'expired'},410)).status,'closed');
    assert.equal((await post({type:'create'})).status,'waiting');
});

test('Vite dev and preview both run the real rules and accept only one simultaneous newcomer',async t=>{
    for(const hook of ['configureServer','configurePreviewServer']){
        const {base,post}=await endpoint(t,roamRoomsPlugin()[hook]);
        const a=await post({type:'create',pose:pose()});
        const join=()=>fetch(base+'/__roam',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},
            body:JSON.stringify({type:'join',code:a.code,pose:pose(200)})});
        const results=await Promise.all([join(),join()]);
        assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
        const b=await results.find(r=>r.ok).json();
        assert.equal(b.peer,null);
        const together=await post(send(a,'accept'));
        assert.equal(together.status,'active');
        assert.ok(together.game);
        const say=send(a,'act',{seq:1,action:{type:'text',text:'Hello!'}});
        assert.equal((await post(say)).seq,1);
        assert.equal((await post(say)).seq,1);
        const receiving=await post(send(b,'sync'));
        assert.deepEqual(receiving.peer,pose());
        assert.equal(JSON.stringify(receiving.game).split('Hello!').length,2);
        await post(send(a,'leave'));
        assert.equal((await post(send(b,'sync'))).status,'closed');
    }
});
