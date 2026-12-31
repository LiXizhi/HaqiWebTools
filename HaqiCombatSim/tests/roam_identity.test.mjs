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

// Collect only the rendered input and buttons. Use the same controller,
// request queue and server as a visit so that a lost receipt really holds a seat.
function visitorForm(f) {
    const nodes=[];
    document.createElement=tag=>{
        const node=Object.assign(new EventTarget(),element(),{tag});
        node.addEventListener=EventTarget.prototype.addEventListener;
        nodes.push(node);
        return node;
    };
    f.ctx.panel='chat';
    const who=role=>{f.ctx.roleStore.catalog.activeId=role;};
    who('B');
    const phone=f.controller();
    const mount=()=>phone.mount(element());
    mount();
    const input=()=>nodes.findLast(n=>n.tag==='input');
    const button=name=>nodes.findLast(n=>n.dataset.roam===name);
    const enter=code=>{
        input().value=code;
        input().dispatchEvent(new Event('input'));
        return button('join').onclick();
    };
    return {phone,mount,who,input,button,enter};
}

test('retrying a lost knock recovers the same seat and never opens a competing room',async t=>{
    const f=setup(t),form=visitorForm(f);
    const host=f.dispatch({type:'create',pose:{zone:'camp',x:1090,y:1300,activity:'rest'}});
    const real=globalThis.fetch;
    let drop=true;
    globalThis.fetch=async(...args)=>{
        const reply=await real(...args);
        if(drop){drop=false;throw new Error('lost receipt');}
        return reply;
    };
    const pending=form.enter(host.code);
    await form.button('create').onclick();
    await pending;
    assert.deepEqual(f.requests.map(b=>b.type),['join']);
    assert.equal(f.dispatch({type:'sync',token:host.token}).status,'confirm');
    assert.equal(form.input().value,host.code);
    form.mount();
    assert.equal(form.input().value,host.code);
    await form.button('join').onclick();
    assert.equal(f.requests[0].id,f.requests[1].id);
    const token=sessionStorage.getItem(key('parent','B'));
    assert.ok(token);
    assert.equal(f.dispatch({type:'sync',token}).status,'confirm');
    f.dispatch({type:'accept',token:host.token,code:host.code});
    form.phone.tick(10000,{hidden:false});
    await settle();
    assert.equal(form.phone.active,true);
});

test('unconfirmed room codes and knock IDs do not follow another code or a new character',async t=>{
    const f=setup(t),form=visitorForm(f);
    const ids=[];
    globalThis.fetch=async(_url,{body})=>{
        ids.push(JSON.parse(body).id);
        throw new Error('signal lost');
    };
    await form.enter('123456');
    await form.enter('654321');
    assert.notEqual(ids[0],ids[1]);
    assert.equal(form.input().value,'654321');
    form.who('C');
    form.mount();
    assert.equal(form.input().value,'');
    await form.enter('654321');
    assert.equal(new Set(ids).size,3);
    assert.equal(sessionStorage.getItem(key('parent','B')),null);
    assert.equal(sessionStorage.getItem(key('parent','C')),null);
});

test('an invite without its first reply can be recovered until the visitor cancels it',async t=>{
    const f=setup(t),form=visitorForm(f);
    const real=globalThis.fetch;
    let lost;
    globalThis.fetch=async(...args)=>{
        const reply=await real(...args);
        if(!lost){lost=await reply.json();throw new Error('lost receipt');}
        return reply;
    };
    await form.button('create').onclick();
    await form.button('create').onclick();
    assert.equal(f.requests[0].id,f.requests[1].id);
    assert.equal(sessionStorage.getItem(key('parent','B')),lost.token);
    await form.button('cancel').onclick();
    assert.equal(f.dispatch({type:'sync',token:lost.token}).status,'closed');
    await form.button('create').onclick();
    assert.notEqual(f.requests.at(-1).id,f.requests[0].id);
    assert.notEqual(sessionStorage.getItem(key('parent','B')),lost.token);
});

test('a new role cannot redisplay the previous visitor’s bubble within its original lifetime',async t=>{
    const f=setup(t);
    const nodes=[];
    document.createElement=tag=>{
        const node=Object.assign(element(),{
            tag,children:[],
            append(...items){this.children.push(...items);},
            replaceChildren(...items){this.children=items;},
        });
        nodes.push(node);
        return node;
    };
    const phone=f.controller(), now=Date.UTC(2026,11,25,13);
    const bubble=nodes.find(node=>node.className==='roam-bubble');
    const tick=async delta=>{phone.tick(now+delta,{hidden:false});await settle();};
    const line='Only the last walk should see this.';
    await tick(0);
    f.dispatch({type:'act',token:f.original.friend.token,seq:1,action:{type:'text',text:line}});
    // The first connection polls at 800 ms until it receives an active room.
    await tick(900);
    assert.ok(bubble.children[0].children.some(text=>typeof text==='string'&&text.trim()===line));
    assert.equal(bubble.hidden,false);
    f.pair('parent','B');
    f.ctx.roleStore.catalog.activeId='B';
    await tick(1450);
    await tick(2400);
    assert.ok(phone.active);
    assert.equal(bubble.hidden,true);
    assert.deepEqual(bubble.children,[]);
});

async function returnVisitor(t){
    const f=setup(t);
    const {host,friend}=f.pair('parent','B');
    const offer=f.dispatch({type:'act',token:host.token,seq:1,action:{type:'offer',id:0,slot:'any'}});
    const accepted=f.dispatch({type:'act',token:friend.token,seq:1,action:{type:'keep',n:offer.game.plan.n}});
    assert.ok(accepted.game.plan.yes);
    f.dispatch({type:'leave',token:host.token});
    const store=key('parent','B');
    sessionStorage.removeItem(store);
    localStorage.setItem(store+'.dates',JSON.stringify([host.pass]));
    await f.tick(false,86400000);
    const ui=visitorForm(f);
    await settle();
    assert.ok(ui.button('arrive'));
    f.requests.length=0;
    return {f,ui,store};
}

test('an accidental invite while arriving cannot replace the agreed walk',async t=>{
    const {f,ui,store}=await returnVisitor(t);
    const real=globalThis.fetch;
    let release;
    const wait=new Promise(resolve=>{release=resolve;});
    globalThis.fetch=async(...args)=>{
        const reply=await real(...args);
        if(JSON.parse(args[1].body).type==='arrive')await wait;
        return reply;
    };
    const arrival=ui.button('arrive').onclick();
    await settle();
    const invite=ui.button('create').onclick();
    release();
    await Promise.all([arrival,invite]);
    assert.deepEqual(f.requests.map(q=>q.type),['arrive']);
    assert.ok(ui.phone.active);
    const token=sessionStorage.getItem(store);
    assert.ok(f.dispatch({type:'sync',token}).game.reunion);
});

test('a lost arrival receipt leaves the appointment available to retry',async t=>{
    const {f,ui}=await returnVisitor(t);
    const real=globalThis.fetch;
    let drop=true;
    globalThis.fetch=async(...args)=>{
        const reply=await real(...args);
        if(drop){drop=false;throw new Error('lost receipt');}
        return reply;
    };
    await ui.button('arrive').onclick();
    assert.equal(ui.phone.active,false);
    await ui.button('arrive').onclick();
    assert.ok(ui.phone.active);
    assert.deepEqual(f.requests.map(q=>q.type),['arrive','arrive']);
    assert.equal(f.requests[0].pass,f.requests[1].pass);
});
