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

function setup(t,page={}){
    let now=Date.UTC(2026,11,25,13),gate;
    const {dispatch}=createRoamRooms({rules,now:()=>now});
    const requests=[];
    const globals={
        ...page,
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
    const controller=openInvite=>createRoam({getContext:()=>ctx,walk(){},openMap(){},close(){},toast(){},openInvite});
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
    return {ctx,phone,controller,tick,pair,original,requests,dispatch,delayResponse,advance(ms){now+=ms;}};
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
function visitorForm(f,openInvite) {
    const nodes=[];
    const issue=()=>nodes.findLast(n=>n.className==='roam-issue');
    const input=()=>nodes.findLast(n=>n.tag==='input');
    const notes=()=>nodes.filter(n=>n.tag==='small'&&!n.className).map(n=>n.textContent);
    document.createElement=tag=>{
        const node=Object.assign(new EventTarget(),element(),{tag});
        node.addEventListener=EventTarget.prototype.addEventListener;
        node.querySelector=selector=>selector==='.roam-issue'?issue():selector==='.roam-number'?input():null;
        node.append=(...kids)=>{node.textContent=kids.filter(s=>typeof s==='string').join('');};
        node.isConnected=true;
        nodes.push(node);
        return node;
    };
    f.ctx.panel='chat';
    const who=role=>{f.ctx.roleStore.catalog.activeId=role;};
    who('B');
    const phone=f.controller(openInvite);
    const mount=()=>phone.mount(element());
    mount();
    const button=name=>nodes.findLast(n=>n.dataset.roam===name);
    const enter=code=>{
        input().value=code;
        input().dispatchEvent(new Event('input'));
        return button('join').onclick();
    };
    return {phone,mount,who,input,button,enter,issue,notes};
}

test('while the host is away sending a link, the guest can withdraw and sees the host return',async t=>{
    const f=setup(t),ui=visitorForm(f);
    const host=f.dispatch({type:'create',pose:{zone:'camp',x:1090,y:1300,activity:'rest'}});
    f.advance(6100);
    await ui.enter(host.code);
    const away='朋友暂时离线，请提醒对方回到游戏。';
    assert.equal(ui.notes().at(-1),away);
    assert.ok(ui.button('cancel'));
    const reply=f.dispatch({type:'sync',token:host.token});
    assert.equal(reply.status,'confirm');
    ui.phone.tick(2500,{hidden:true});
    await settle();
    assert.equal(ui.notes().at(-1),'同意后，你是薄荷，朋友是橘子。');
    f.advance(6100);
    ui.phone.tick(8600,{hidden:true});
    await settle();
    assert.equal(ui.notes().at(-1),away);
    await ui.button('cancel').onclick();
    assert.equal(f.dispatch({type:'sync',token:host.token}).status,'closed');
});

test('a loopback host warns about device scope and can still copy manually if clipboard access is denied',async t=>{
    const location=new URL('http://127.0.0.1:8211/Haqi.html?auth=private#extra');
    const navigator={clipboard:{writeText:async()=>{throw new Error('denied');}}};
    const f=setup(t,{location,navigator}),ui=visitorForm(f);
    await ui.button('create').onclick();
    assert.ok(ui.notes().includes('这是本机链接，只能在这台设备上打开。'));
    const box=ui.input();
    assert.ok(box.readOnly&&box.hidden);
    assert.match(box.value,/^http:\/\/127\.0\.0\.1:8211\/Haqi\.html#roam=\d{6}$/);
    let range;
    Object.assign(box,{focus(){},select(){},setSelectionRange(start,end){range=[start,end];}});
    await ui.button('copy-link').onclick();
    assert.equal(box.hidden,false);
    assert.deepEqual(range,[0,box.value.length]);
    assert.ok(ui.notes().includes('请长按复制链接，或发给朋友六位码。'));
    assert.deepEqual(f.requests.map(r=>r.type),['create']);
});

test('opening a link only pre-fills a code after entering the world; both visitors still choose to meet',async t=>{
    const location=new URL('https://haqi.example/Haqi.html');
    const f=setup(t,{location,history:{replaceState(_state,_title,href){location.href=href;}}});
    const host=f.dispatch({type:'create',pose:{zone:'camp',x:1090,y:1300,activity:'rest'}});
    let opened=0;
    const ui=visitorForm(f,()=>{opened++;f.ctx.panel='chat';ui.mount();});
    f.ctx.panel='worldmap';
    location.hash='#roam='+host.code;
    ui.phone.tick(0,{hidden:true});
    assert.equal(opened,0);
    assert.equal(ui.input().value,'');
    f.ctx.panel=null;
    ui.phone.tick(5,{hidden:true,canOpenInvite:true});
    assert.equal(location.hash,'');
    assert.equal(opened,1);
    assert.equal(ui.input().value,host.code);
    assert.equal(ui.button('join').disabled,false);
    assert.deepEqual(f.requests,[]);
    await ui.button('join').onclick();
    assert.equal(f.dispatch({type:'sync',token:host.token}).status,'confirm');
    assert.equal(ui.phone.active,false);
    f.ctx.panel=null;
    location.hash='#roam=999999';
    ui.phone.tick(9000,{hidden:false});
    await settle();
    assert.equal(opened,1);
    assert.deepEqual(f.requests.filter(r=>r.type==='join').map(r=>r.code),[host.code]);
    f.dispatch({type:'accept',token:host.token,code:host.code});
    ui.phone.tick(18000,{hidden:false});
    await settle();
    assert.equal(ui.phone.active,true);
});

test('an open Friends form can take a second link without stealing focus or overwriting a manual code',t=>{
    const location=new URL('https://haqi.example/Haqi.html#roam=123456');
    const f=setup(t,{location,history:{replaceState(_state,_title,href){location.href=href;}}});
    const ui=visitorForm(f,()=>assert.fail('do not reopen an existing modal'));
    const frame=()=>ui.phone.tick(10,{hidden:true,canOpenInvite:false});
    frame();
    assert.equal(ui.input().value,'123456');
    location.hash='#roam=654321';
    document.activeElement=ui.input();
    frame();
    assert.equal(ui.input().value,'123456');
    document.activeElement=null;
    ui.input().value='09';
    frame();
    assert.equal(ui.input().value,'09');
    ui.input().value='';
    frame();
    assert.equal(ui.input().value,'654321');
    assert.deepEqual(f.requests,[]);
    ui.who('C');
    ui.mount();
    assert.equal(ui.input().value,'');
});

test('a static host cannot open a room; preserve the code and distinguish a real room error',async t=>{
    const f=setup(t),ui=visitorForm(f);
    const notice='这里尚未开启双人房间，请和同伴进入同一个联机服务。';
    for(const status of [404,405,501]){
        globalThis.fetch=async()=>new Response('<p>No route</p>',{status,headers:{'content-type':'text/html'}});
        await ui.button('create').onclick();
        assert.equal(ui.issue().hidden,false);
        assert.equal(ui.issue().textContent,notice);
        await ui.enter('123456');
        assert.equal(ui.input().value,'123456');
        assert.equal(ui.issue().hidden,false);
        assert.equal(ui.issue().textContent,notice);
    }
    globalThis.fetch=async()=>Response.json({reason:'unknown',error:'找不到会合码。'},{status:404});
    await ui.enter('123456');
    assert.equal(ui.issue().textContent,'找不到会合码。');
    globalThis.fetch=async()=>Response.json({status:'closed',reason:'expired',error:'会合已结束，请重新邀请同伴。'},{status:410});
    await ui.enter('123456');
    assert.equal(ui.issue().textContent,'会合已结束，请重新邀请同伴。');
    globalThis.fetch=async()=>{throw new TypeError('offline');};
    await ui.enter('123456');
    assert.equal(ui.issue().hidden,true);
    assert.equal(ui.input().value,'123456');
});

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

test('JSON gateway errors and malformed successes cannot lose a reserved seat or replace its ticket',async t=>{
    const f=setup(t),ui=visitorForm(f);
    const host=f.dispatch({type:'create',pose:{zone:'camp',x:1090,y:1300,activity:'rest'}});
    const real=globalThis.fetch;
    let reserved;
    const broken=[
        Response.json({error:'bad gateway'},{status:502}),
        Response.json({reason:'unavailable',error:'not a room reply'},{status:503}),
        Response.json({}),Response.json(null),Response.json({token:'invalid',status:'active'}),
    ];
    globalThis.fetch=async(...args)=>{
        const ok=await real(...args);
        reserved??=(await ok.json()).token;
        return broken.shift()||ok;
    };
    const retries=broken.length;
    await ui.enter(host.code);
    for(let attempt=0;attempt<retries;attempt++){
        assert.equal(ui.input().value,host.code);
        assert.equal(sessionStorage.getItem(key('parent','B')),null);
        await ui.button('join').onclick();
    }
    assert.equal(f.requests.length,retries+1);
    assert.equal(new Set(f.requests.map(r=>r.id)).size,1);
    assert.equal(sessionStorage.getItem(key('parent','B')),reserved);
    assert.equal(f.dispatch({type:'sync',token:host.token}).status,'confirm');
});

test('without a native signal timeout, stalled response bodies time out and creation retries the same ID',async t=>{
    let alarm;
    const f=setup(t,{AbortSignal:undefined,setTimeout(fn,ms){alarm={fn,ms};return alarm;},clearTimeout(id){
        if(alarm===id)alarm=null;
    }});
    const ui=visitorForm(f),real=globalThis.fetch;
    let signal;
    globalThis.fetch=async(...args)=>{
        await real(...args);
        signal=args[1].signal;
        return {json:()=>new Promise(()=>{})};
    };
    const first=ui.button('create').onclick();
    await settle();
    assert.equal(alarm.ms,5000);
    alarm.fn();
    await first;
    assert.equal(signal.aborted,true);
    assert.equal(alarm,null);
    globalThis.fetch=real;
    await ui.button('create').onclick();
    assert.equal(f.requests[0].id,f.requests[1].id);
    assert.ok(sessionStorage.getItem(key('parent','B')));
    assert.equal(alarm,null);
});

test('a queued withdrawal after a lost invitation receipt uses the next confirmed action number',async t=>{
    const f=setup(t),{host}=f.pair('parent','B'),ui=visitorForm(f);
    f.ctx.panel=null;
    ui.phone.tick(0,{hidden:false});
    await settle();
    const invite=ui.button('invite')||ui.button('call'),stop=ui.button('stop');
    f.requests.length=0;
    const real=globalThis.fetch;
    globalThis.fetch=async(...args)=>{
        const reply=await real(...args);
        if(f.requests.length===1)return Response.json({error:'lost'},{status:502});
        return reply;
    };
    await Promise.all([invite.onclick(),stop.onclick()]);
    assert.deepEqual(f.requests.map(r=>[r.type,r.seq]),[['act',1],['sync',undefined],['act',2]]);
    const after=f.dispatch({type:'sync',token:host.token});
    assert.equal(after.seq,2);
    assert.equal(after.game.calls[0],null);
});

test('a failed resync never posts a guessed action and a normal heartbeat unlocks the original sequence',async t=>{
    const f=setup(t),{host}=f.pair('parent','B'),ui=visitorForm(f);
    f.ctx.panel=null;
    ui.phone.tick(0,{hidden:false});
    await settle();
    const invite=ui.button('invite')||ui.button('call'),stop=ui.button('stop');
    const real=globalThis.fetch,lost=[];
    globalThis.fetch=async(_url,{body})=>{
        lost.push(JSON.parse(body).type);
        throw new Error('no network');
    };
    await Promise.all([invite.onclick(),stop.onclick()]);
    assert.deepEqual(lost,['act','sync']);
    assert.equal(f.dispatch({type:'sync',token:host.token}).seq,0);
    globalThis.fetch=real;
    f.requests.length=0;
    ui.phone.tick(performance.now()+5000,{hidden:false});
    await settle();
    await (ui.button('invite')||ui.button('call')).onclick();
    assert.deepEqual(f.requests.map(r=>[r.type,r.seq]),[['sync',undefined],['act',1]]);
    assert.equal(f.dispatch({type:'sync',token:host.token}).seq,1);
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

async function returnVisitor(t,page){
    const f=setup(t,page);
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

test('legacy phones without abort APIs can still list and accept appointments',async t=>{
    const {ui}=await returnVisitor(t,{AbortSignal:undefined,AbortController:undefined});
    await ui.button('arrive').onclick();
    assert.ok(ui.phone.active);
});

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
