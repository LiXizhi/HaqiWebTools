import assert from 'node:assert/strict';
import test from 'node:test';
import {setImmediate as settle} from 'node:timers/promises';
import {createRoam} from '../js/social/roam.js';
import * as rules from '../js/roam_core.js';
import {createRoamRooms} from '../scripts/roam_rooms.mjs';

// Run the real phone controller against the real in-memory service. A small
// DOM stand-in keeps these identity tests independent of painting and assets.
const element=()=>({
    classList:{add(){},toggle(){}},dataset:{},append(){},setAttribute(){},
    addEventListener(){},querySelector(){return null;},replaceChildren(){},
});
function storage(){
    const data=new Map();
    return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
}
const key=(owner,role)=>'haqi.walk.'+JSON.stringify([owner||'guest',role]);
const ctxFor=(owner,role,x)=>({
    stage:'world',roleStore:{owner,catalog:{activeId:role}},
    save:{zone:'camp',position:{x,y:1300},appearance:'boy',headId:'elf-boy'},
});

function setup(t){
    let now=Date.UTC(2026,11,25,13),gate;
    const {dispatch}=createRoamRooms({rules,now:()=>now});
    const requests=[];
    const globals={
        document:{createElement:element,getElementById:element,body:element()},
        localStorage:storage(),sessionStorage:storage(),
        fetch:async(url,options)=>{
            assert.equal(url,'/__roam');
            const body=JSON.parse(options.body);
            requests.push(body);
            let reply;
            try{reply=dispatch(body);}
            catch(e){reply={status:e.status===410?'closed':undefined,reason:e.reason,error:e.message};}
            if(gate&&body.type==='sync')await gate;
            return {json:async()=>structuredClone(reply)};
        },
    };
    for(const [name,value] of Object.entries(globals)){
        const prior=Object.getOwnPropertyDescriptor(globalThis,name);
        Object.defineProperty(globalThis,name,{value,writable:true,configurable:true});
        t.after(()=>{if(prior)Object.defineProperty(globalThis,name,prior);else delete globalThis[name];});
    }
    const ctx=ctxFor('parent','A',1200);
    const controller=()=>createRoam({getContext:()=>ctx,walk(){},openMap(){},close(){},toast(){}});
    const phone=controller();
    function pair(owner,role){
        const pose={zone:'camp',x:1100,y:1300,activity:'rest'};
        const left=dispatch({type:'create',pose});
        const right=dispatch({type:'join',code:left.code,pose});
        const host=dispatch({type:'accept',token:left.token,code:left.code});
        sessionStorage.setItem(key(owner,role),host.token);
        return {host,friend:right,observe:()=>dispatch({type:'sync',token:right.token,pose})};
    }
    const original=pair('parent','A');
    async function tick(hidden=false,ms=1000){
        phone.tick(now+=ms,{hidden});
        await settle();
    }
    function delayResponse(){
        let release;
        gate=new Promise(resolve=>{release=resolve;});
        return ()=>{gate=null;release();};
    }
    return {ctx,phone,controller,tick,pair,original,requests,dispatch,delayResponse};
}

test('the same visitor can open the map and battle, but the title screen stops sharing before another save loads',async t=>{
    const f=setup(t),{ctx,original,phone}=f;
    await f.tick();
    assert.equal(original.observe().peer.x,1200);
    ctx.panel='worldmap';
    await f.tick(true);
    assert.equal(original.observe().peer.activity,'map');
    ctx.panel=null;
    ctx.stage='battle';
    await f.tick(true);
    assert.equal(original.observe().peer.activity,'battle');
    ctx.stage='world';
    await f.tick();
    assert.equal(phone.active,true);
    const count=f.requests.length;
    const other=ctxFor(null,'B',7384);
    other.save.zone='town';
    other.save.appearance='girl';
    other.save.headId='elf-girl';
    Object.assign(ctx,other,{stage:'title'});
    await f.tick(true);
    assert.deepEqual(f.requests.slice(count),[{type:'leave',token:original.host.token}]);
    assert.equal(original.observe().status,'closed');
    assert.equal(sessionStorage.getItem(key('parent','A')),null);
    assert.equal(phone.actor,null);
    ctx.stage='world';
    await f.tick();
    assert.equal(phone.active,false);
    assert.equal(f.requests.length,count+1);
});

test('switching characters directly uses the new role’s session and never sends its coordinates to the old friend',async t=>{
    const f=setup(t);
    await f.tick();
    const other=f.pair('parent','B');
    Object.assign(f.ctx,ctxFor('parent','B',7384));
    await f.tick();
    assert.equal(f.original.observe().status,'closed');
    assert.equal(other.observe().peer.x,7384);
    assert.deepEqual(f.requests.filter(r=>r.pose?.x===7384).map(r=>r.token),[other.host.token]);
    assert.equal(sessionStorage.getItem(key('parent','B')),other.host.token);
});

test('a title change before a queued heartbeat or while awaiting its reply cannot restore the old identity',async t=>{
    const f=setup(t);
    await f.tick();
    const release=f.delayResponse();
    await f.tick();
    assert.equal(f.requests.at(-1).type,'sync');
    f.ctx.stage='title';
    release();
    await settle();
    assert.equal(f.phone.active,false);
    assert.equal(f.original.observe().status,'closed');
    assert.equal(sessionStorage.getItem(key('parent','A')),null);
    const second=f.pair('parent','B');
    Object.assign(f.ctx,ctxFor('parent','B',536));
    const pending=f.tick();
    f.ctx.stage='title';
    await pending;
    assert.equal(second.observe().status,'closed');
    assert.equal(f.requests.some(r=>r.pose?.x===536),false);
});

test('if a second tab removes a pending pass, confirmation still saves the appointment in shared storage',async t=>{
    const f=setup(t),{host,friend}=f.original;
    const stored=()=>JSON.parse(localStorage.getItem(key('parent','A')+'.dates')||'[]');
    await f.tick();
    const offer=f.dispatch({type:'act',token:host.token,seq:1,action:{type:'offer',id:0,slot:'any'}});
    await f.tick(false,900);
    assert.deepEqual(stored(),[host.pass]);
    const firstTab=sessionStorage;
    globalThis.sessionStorage=storage();
    const second=f.controller();
    second.tick(0,{hidden:false});
    await settle();
    assert.deepEqual(stored(),[host.pass]);
    // If another page does lose the cached value, confirmation repairs it.
    localStorage.setItem(key('parent','A')+'.dates','[]');
    globalThis.sessionStorage=firstTab;
    // The partner accepts before the previous pose goes stale.
    f.original.observe();
    const keep=f.dispatch({type:'act',token:friend.token,seq:1,action:{type:'keep',n:offer.game.plan.n}});
    assert.equal(keep.game.plan.yes,true);
    await f.tick(false,300);
    assert.deepEqual(stored(),[host.pass]);
    assert.equal(f.dispatch({type:'peek',pass:stored()[0]}).status,'booked');
});
