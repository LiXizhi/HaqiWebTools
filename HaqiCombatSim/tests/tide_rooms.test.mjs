import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createTideRooms,tideMiddleware,tideRoomsPlugin} from '../scripts/tide_rooms.mjs';
import {tideRequest} from '../js/social/tide_transport.js';

// A tiny private-hand game makes leaks and duplicate deliveries observable
// without tying the transport tests to a particular story's dialogue.
const rules={
    newTide:seed=>({seed,private:['bluebell','foxglove'],moves:[]}),
    tideView:(s,seat)=>({clue:s.private[seat],moves:s.moves}),
    stepTide:(s,seat,action)=>action.type==='wave'?{...s,moves:[...s.moves,seat]}:null,
};
const id=()=>randomBytes(16).toString('hex');
const poll=token=>({op:'poll',token});
const wave=token=>({op:'act',token,action:{type:'wave'}});
const consent=({token,rev},op='accept')=>({op,token,rev});
const error=code=>e=>e.code===code&&/[\u4e00-\u9fff]/.test(e.message);

function fixture(limit){
    let time=10000;
    const rooms=createTideRooms({rules,now:()=>time,limit});
    const send=body=>rooms.dispatch({id:id(),...body},'local');
    const start=()=>{
        const host=send({op:'create'});
        const guest=send({op:'join',code:host.code});
        return {host:send(poll(host.token)),guest};
    };
    return {send,start,advance:n=>time+=n,rooms};
}

test('host consent binds to one waiting guest; refusing rotates the invitation and seals the old seat',()=>{
    const {send,start}=fixture();
    const {host,guest}=start();
    assert.match(host.code,/^[1-9]\d{5}$/);
    assert.equal(host.status,'confirm');
    assert.equal(guest.status,'confirm');
    assert.ok(!host.game&&!guest.game&&host.online&&guest.online);
    assert.throws(()=>send(consent(guest)),error('stale'));
    assert.throws(()=>send(wave(host.token)),error('stale'));
    const fresh=send(consent(host,'decline'));
    assert.equal(fresh.status,'waiting');
    assert.notEqual(fresh.code,host.code);
    assert.equal(send(poll(guest.token)).status,'ended');
    assert.throws(()=>send({op:'join',code:guest.code}),error('room'));
    const other=send({op:'join',code:fresh.code});
    assert.throws(()=>send(consent(host)),error('stale'));
    const accepted=send(consent(send(poll(host.token))));
    assert.equal(accepted.status,'playing');
    assert.equal(send(poll(other.token)).status,'playing');
    assert.equal(send(wave(guest.token)).game,undefined);
});

test('only the issuing seat can confirm an operation on a poll, without replaying it',()=>{
    const {send,start}=fixture();
    const {host,guest}=start();
    send(consent(host));
    const check=id();
    assert.equal(send({...poll(host.token),check}).applied,false);
    const first=send({...wave(host.token),id:check});
    const receipt=send({...poll(host.token),check});
    assert.equal(receipt.applied,true);
    assert.equal(receipt.rev,first.rev);
    assert.deepEqual(receipt.game.moves,[0]);
    assert.ok(!JSON.stringify(receipt).includes(check));
    assert.equal(send({...poll(guest.token),check}).applied,false);
    assert.ok(!Object.hasOwn(send(poll(host.token)),'applied'));
    assert.equal(send({...poll(host.token),check:id()}).applied,false);
});

test('guest may withdraw before accepting; absence in a lobby frees the spot and rooms have bounded capacity',()=>{
    const {send,start,advance}=fixture(1);
    const {host,guest}=start();
    assert.throws(()=>send({op:'create'}),error('room'));
    assert.equal(send({op:'leave',token:guest.token}).status,'ended');
    const next=send(poll(host.token));
    assert.equal(next.status,'waiting');
    const candidate=send({op:'join',code:next.code});
    advance(15000);
    assert.throws(()=>send(consent(send(poll(host.token)))),error('room'));
    advance(46000);
    const again=send(poll(host.token));
    assert.equal(again.status,'waiting');
    assert.notEqual(next.code,again.code);
    assert.equal(send(poll(candidate.token)).status,'ended');
    advance(20*60000);
    assert.equal(send(poll(host.token)).status,'ended');
    assert.equal(send({op:'create'}).status,'waiting');
});

test('a sleeping phone can resume by its own token; leaving or both going idle clears the game',()=>{
    const {send,start,advance}=fixture();
    const {host,guest}=start();
    send(consent(host));
    send(wave(host.token));
    advance(61000);
    const paused=send(poll(host.token));
    assert.equal(paused.online,false);
    assert.equal(paused.status,'playing');
    assert.deepEqual(send(poll(guest.token)).game,{clue:'foxglove',moves:[0]});
    assert.equal(send(poll(host.token)).online,true);
    send({op:'leave',token:host.token});
    const last=send(poll(guest.token));
    assert.equal(last.status,'ended');
    assert.ok(!last.game);
    assert.ok(last.rev>paused.rev);
    advance(120000);
    assert.throws(()=>send(poll(guest.token)),error('expired'));
    const pair=start();
    send(consent(pair.host));
    advance(20*60000);
    for(const {token} of [pair.host,pair.guest])assert.equal(send(poll(token)).status,'ended');
});

async function connect(t){
    const {rooms}=fixture();
    const middleware=tideMiddleware(()=>rooms);
    const server=createServer((req,res)=>middleware(req,res,()=>res.writeHead(404).end()));
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    t.after(()=>new Promise(resolve=>server.close(resolve)));
    const url='http://127.0.0.1:'+server.address().port;
    return url;
}

test('HTTP retries preserve seat keys and actions, and only one of two simultaneous guests can join',async t=>{
    const origin=await connect(t);
    const realFetch=globalThis.fetch;
    const lost=new Set(['create','join','accept','act','leave']);
    t.mock.method(globalThis,'fetch',async(path,options)=>{
        assert.equal(path,'/__tide');
        const response=await realFetch(origin+path,options);
        if(response.ok&&lost.delete(JSON.parse(options.body).op)){
            await response.text();
            throw Error('Lost response');
        }
        return response;
    });
    const owner=await tideRequest({op:'create'});
    const join=()=>tideRequest({op:'join',code:owner.code});
    const candidates=await Promise.allSettled([join(),join()]);
    assert.deepEqual(candidates.map(x=>x.status).sort(),['fulfilled','rejected']);
    const guest=candidates.find(x=>x.value).value;
    const host=await tideRequest(poll(owner.token));
    assert.equal(host.seat,0);
    assert.equal(guest.seat,1);
    assert.notEqual(host.token,guest.token);
    await assert.rejects(tideRequest({op:'poll',code:owner.code}),error('expired'));
    const playing=await tideRequest(consent(host));
    assert.equal(playing.game.clue,'bluebell');
    assert.ok(!JSON.stringify(playing).includes(guest.token));
    assert.ok(!JSON.stringify(playing).includes('foxglove'));
    await assert.rejects(join(),error('room'));
    await assert.rejects(tideRequest({...wave(host.token),action:{type:'other'}}),error('stale'));
    const once=await tideRequest({...wave(guest.token),seat:0});
    assert.deepEqual(once.game,{clue:'foxglove',moves:[1]});
    const pair={...wave(host.token),id:id()};
    await Promise.all([tideRequest(pair),tideRequest(pair)]);
    assert.deepEqual((await tideRequest(poll(guest.token))).game.moves,[1,0]);
    await tideRequest({op:'leave',token:guest.token});
    assert.equal((await tideRequest(poll(host.token))).status,'ended');
    assert.equal(lost.size,0);
});

test('room endpoint accepts same-origin bounded JSON only and is never cacheable',async t=>{
    const origin=await connect(t);
    const endpoint=origin+'/__tide',method='POST';
    const headers={'Content-Type':'application/json',Origin:origin};
    const body=JSON.stringify({op:'create',id:id()});
    const ask=async(options,status)=>{
        const res=await fetch(endpoint,options);
        assert.equal(res.status,status);
        assert.equal(res.headers.get('cache-control'),'no-store');
        return res.json();
    };
    await ask({},405);
    await ask({method,body},415);
    await ask({method,body,headers:{...headers,Origin:'https://example.invalid'}},403);
    await ask({method,body:'{',headers},400);
    await ask({method,body:'x'.repeat(5000),headers},413);
    const room=await ask({method,body,headers},200);
    assert.equal(room.status,'waiting');
    assert.equal((await fetch(origin+'/other')).status,404);
});

test('both Vite hooks run the real voyage; separate HTTP clients see only their hands, then the same signed card',async t=>{
    for(const hook of ['configureServer','configurePreviewServer']){
        const httpServer=createServer();
        const middlewares={use:fn=>httpServer.on('request',fn)};
        tideRoomsPlugin()[hook]({config:{root:fileURLToPath(new URL('../',import.meta.url))},middlewares,httpServer});
        await new Promise(resolve=>httpServer.listen(0,'127.0.0.1',resolve));
        t.after(()=>new Promise(resolve=>httpServer.close(resolve)));
        const origin='http://127.0.0.1:'+httpServer.address().port;
        const post=async(body,expected=200)=>{
            const res=await fetch(origin+'/__tide',{
                method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({id:id(),...body}),
            });
            assert.equal(res.status,expected);
            return res.json();
        };
        const host=await post({op:'create'});
        const guest=await post({op:'join',code:host.code});
        await post(consent(await post(poll(host.token))));
        const phone=({token})=>{
            const read=async()=> (await post(poll(token))).game;
            return {read,action:async(type,v)=>{
                const {round,stage}=await read();
                const intent={op:'act',token,id:id(),action:{round,stage,type,v}};
                const first=await post(intent);
                const retry=await post(intent);
                assert.deepEqual(retry,first);
                return first.game;
            }};
        };
        const a=phone(host),b=phone(guest);
        for(const [i,client] of [a,b].entries()){
            const view=await client.read();
            assert.equal(view.side,i);
            for(const key of ['players','seed','layouts','goals','goal','answer'])assert.ok(!Object.hasOwn(view,key));
            assert.equal(view.me.found.length,0);
            assert.deepEqual(view.peer.shared,[]);
            for(const key of ['found','goal','request','out','sent','mine','theirs','reported'])assert.ok(!Object.hasOwn(view.peer,key));
        }
        const hunt=(token,type,v)=>({op:'act',token,id:id(),action:{type,v,stage:'hunt',round:1}});
        const staleAction=hunt(host.token,'say','where');
        await post(staleAction);
        const during=await b.action('text','Where should we meet?');
        assert.equal(during.chat.length,2);
        const repeated=await post(staleAction);
        assert.equal(repeated.game.chat.length,2);
        assert.equal(repeated.game.chat[1].from,1);
        const places=[0,1,2];
        for(const [finder,reader,seat] of [[a,b,host],[b,a,guest]]){
            for(const place of places)await finder.action('visit',place);
            const remote=await reader.read(),local=await finder.read();
            assert.ok(remote.peer.count===3&&!Object.hasOwn(remote.peer,'found'));
            assert.deepEqual(remote.peer.shared,[]);
            for(const type of ['offer','receive','recall','mine','lock']){
                assert.equal((await post(hunt(seat.token,type,0),409)).code,'stale');
            }
            await finder.action('say','found');
            const hidden=local.side===0?'sign':'sound';
            assert.deepEqual((await reader.read()).peer.shared,[{...local.me.found[2],[hidden]:null}]);
            for(const place of places){
                await finder.action('visit',place);
                await finder.action('say','reason');
            }
            const shared=(await reader.read()).peer.shared.sort((x,y)=>x.place-y.place);
            assert.deepEqual(shared,local.me.found);
        }
        // A phone has only its own finds and the other shore's public rows.
        const solve=async client=>{
            const {me,peer}=await client.read(),pairs=[];
            for(const x of me.found)for(const y of peer.shared){
                if(x.sound===y.sound&&x.sign===y.sign)pairs.push([x.place,y.place]);
            }
            assert.equal(pairs.length,1);
            return pairs[0];
        };
        const [x,y]=await solve(a),[u,v]=await solve(b);
        assert.deepEqual([x,y],[v,u]);
        const wrong=places.find(p=>p!==x&&p!==y),before=await b.read();
        await a.action('mine',wrong);
        await a.action('theirs',y);
        assert.deepEqual(await b.read(),before);
        const first=hunt(host.token,'lock',wrong*3+y);
        await post(first);
        const held=await b.read();
        assert.equal(held.peer.locked,true);
        assert.ok(!Object.hasOwn(held.peer,'mine')&&!Object.hasOwn(held.peer,'theirs'));
        await post(hunt(guest.token,'unlock',0),409);
        await a.action('unlock',0);
        await a.action('mine',x);
        const delayed=(await post(first)).game;
        assert.equal(delayed.me.locked,false);
        assert.equal(delayed.me.mine,x);
        await post({...first,id:id()},409);
        await b.action('mine',u);
        await b.action('theirs',v);
        await b.action('lock',u*3+v);
        const plan=await a.action('lock',x*3+y);
        assert.equal(plan.stage,'plan');
        assert.equal((await b.read()).stage,'plan');
        assert.equal((await post({...staleAction,id:id()},409)).code,'stale');
        await a.action('choose',0);
        await b.action('choose',1);
        await b.action('choose',0);
        await a.action('work',0);
        assert.equal((await b.action('work',0)).stage,'post');
        for(const [i,client] of [a,b].entries()){
            await client.action('favorite',2-i);
            await client.action('note',i);
            await client.action('seal');
            const remote=await (client===a?b:a).read();
            for(const field of ['favorite','note','guess'])assert.ok(!Object.hasOwn(remote.peer,field));
            assert.equal(remote.card,null);
        }
        const opened=await b.action('open',1);
        assert.ok(opened.card);
        const unopened=await a.read();
        assert.equal(unopened.card,null);
        assert.deepEqual(unopened.book,[]);
        const both=await a.action('open',0);
        assert.equal(both.stage,'book');
        assert.deepEqual(both.book,(await b.read()).book);
        assert.equal(both.book.length,1);
        assert.deepEqual(both.book[0].gifts.map(g=>[g.place,g.note]),[[2,0],[1,1]]);
        await a.action('invite',0);
        const next=await b.action('invite',0);
        assert.equal(next.round,2);
        assert.deepEqual(next.past,both.book[0]);
        assert.deepEqual(next.peer.shared,[]);
        assert.equal(next.peer.locked,false);
        assert.equal((await a.read()).side,1);
        assert.equal((await post({...staleAction,id:id()},409)).code,'stale');
        assert.equal((await post({...first,id:id()},409)).code,'stale');
        await post({op:'leave',token:host.token});
        assert.equal((await post(poll(guest.token))).status,'ended');
    }
});
