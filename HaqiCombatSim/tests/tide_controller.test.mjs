import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {openTidePost} from '../js/social/tide_post.js';
import {hasTideSeat,tideStorageKey} from '../js/social/tide_transport.js';
import {createTideRooms} from '../scripts/tide_rooms.mjs';
import * as rules from '../js/tide_core.js';

function storage(){
    const entries=new Map();
    return {getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v),removeItem:k=>entries.delete(k),
        values:()=>Array.from(entries.values(),v=>JSON.parse(v))};
}

// Two tabs share the album, but have independent temporary seat credentials.
// No actual interval or network is needed to deliver replies in a chosen order.
function browser(t){
    const events=new EventTarget(),album=storage(),tabs=[];
    t.after(()=>tabs.forEach(close=>close()));
    function replace(k,v){
        const original=Object.getOwnPropertyDescriptor(globalThis,k);
        Object.defineProperty(globalThis,k,{value:v,writable:true,configurable:true});
        t.after(()=>{if(original)Object.defineProperty(globalThis,k,original);else delete globalThis[k];});
    }
    replace('document',events);
    replace('addEventListener',events.addEventListener.bind(events));
    replace('removeEventListener',events.removeEventListener.bind(events));
    replace('localStorage',album);
    replace('sessionStorage',null);
    replace('setInterval',()=>0);
    function tab(send,{session=storage(),watch,speak,language='en',valid=()=>true}={}){
        const activate=()=>{globalThis.sessionStorage=session;};
        activate();
        let cb,model,done=false;
        const controller=openTidePost({context:{key:'guest'},language,valid,send,watch,speak,toast(){},
            makeView(_,callbacks){
                cb=callbacks;
                return {show:m=>{model=m;},busy(){},dispose(){}};
            }});
        const close=()=>{if(!done)controller.dispose();done=true;};
        tabs.push(close);
        return {close,session,read:cb.read,listen:cb.listen,get model(){return model;},
            play(...args){activate();return cb.play(...args);},call(...args){activate();return cb.call(...args);}};
    }
    return {tab,album};
}
function delay(){
    let release;
    const gate=new Promise(resolve=>{release=resolve;});
    return {gate,release};
}
function service(){
    const rooms=createTideRooms({rules});
    return data=>rooms.dispatch({id:randomBytes(16).toString('hex'),...data},'local');
}

test('the return hint is scoped to this role and tab, and clears with an ended or expired invitation',async t=>{
    const {tab}=browser(t),send=service(),context={key:'guest'};
    const a=tab(send);
    assert.equal(hasTideSeat(context),false);
    await a.call('create');
    assert.equal(hasTideSeat(context),true);
    assert.equal(hasTideSeat({key:'someone-else'}),false);
    assert.equal(hasTideSeat(null),false);
    const b=tab(send);
    assert.equal(hasTideSeat(context),false);
    b.session.setItem(tideStorageKey(context),'not a seat');
    assert.equal(hasTideSeat(context),false);
    b.session.setItem(tideStorageKey(context),JSON.stringify({token:{},id:'bad'}));
    assert.equal(hasTideSeat(context),false);
    await a.call('leave');
    assert.equal(hasTideSeat(context),false);
    const old=tab(send);
    await old.call('create');
    old.close();
    const previous=tab(()=>{throw Object.assign(new Error('expired'),{code:'expired'});},{session:old.session});
    assert.equal(hasTideSeat(context),false);
    assert.equal(previous.model.room,null);
    globalThis.sessionStorage={getItem(){throw new Error('no storage');}};
    assert.equal(hasTideSeat(context),false);
});

test('closing or switching roles before a first reply releases only the new seat, including a just-accepted invitation',async t=>{
    const {tab}=browser(t);
    for(const op of ['create','join','accepted']){
        const send=service(),wait=delay(),owner=op!=='create'&&send({op:'create'});
        const host=()=>send({op:'poll',token:owner.token});
        let valid=true,issued;
        const released=[];
        const client=tab(async message=>{
            const data=send(message);
            if(message.op==='leave')released.push(data.token);
            else{issued=data.token;await wait.gate;}
            return data;
        },{valid:()=>valid});
        const call=owner?client.call('join',{code:owner.code}):client.call('create');
        if(op==='join')valid=false;else client.close();
        if(op==='accepted')send({op:'accept',token:owner.token,rev:host().rev});
        wait.release();
        assert.equal(await call,false);
        assert.deepEqual(client.session.values(),[]);
        assert.deepEqual(released,[issued]);
        assert.equal(send({op:'poll',token:issued}).status,'ended');
        if(op==='join'){
            assert.equal(host().status,'waiting');
            assert.notEqual(host().code,owner.code);
        }
        if(op==='accepted')assert.equal(host().status,'ended');
    }
});

test('a late poll cannot replace a newer consent or release a paused phone, and reentry restores its seat',async t=>{
    const {tab}=browser(t),send=service(),wait=delay();
    let pause=false;
    const transport=async message=>{
        const data=send(message);
        if(message.op==='poll'&&pause)await wait.gate;
        return data;
    };
    const a=tab(transport);
    await a.call('create');
    const guest=send({op:'join',code:a.model.room.code});
    await a.call('poll');
    pause=true;
    const late=a.call('poll');
    await a.call('accept');
    wait.release();
    assert.equal(await late,false);
    assert.equal(a.model.room.status,'playing');
    const pending=a.call('poll');
    a.close();
    assert.equal(await pending,false);
    pause=false;
    const resumed=tab(transport,{session:a.session});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(resumed.model.room.token,a.model.room.token);
    assert.equal(resumed.model.room.status,'playing');
    assert.equal(send({op:'poll',token:guest.token}).status,'playing');
});

test('retrying an unconfirmed draft keeps its request id, but intentional repeats are new messages',async t=>{
    const {tab,album}=browser(t);
    for(const delivered of [false,true]){
        const send=service(),attempts=[];
        let drop=true;
        const a=tab(async data=>{
            if(data.action?.type==='text'){
                attempts.push(data.id);
                if(drop){
                    if(delivered)send(data);
                    throw Object.assign(new Error('no reply'),{code:'offline'});
                }
            }
            return send(data);
        });
        await a.call('create');
        const b=send({op:'join',code:a.model.room.code});
        const received=()=>send({op:'poll',token:b.token}).game.chat.filter(x=>x.kind==='text').length;
        await a.call('poll');await a.call('accept');
        const draft='Wait by the pier.';
        assert.equal(await a.play('text',draft),false);
        assert.equal(a.model.failed,true);
        assert.equal(received(),delivered?1:0);
        drop=false;
        await a.call('poll');
        assert.equal(a.model.failed,false);
        assert.equal(a.model.retryText,delivered?'':draft);
        assert.equal(a.model.receipt,delivered?draft:'');
        assert.equal(received(),delivered?1:0,'reconnection alone must not send a draft');
        if(!delivered){
            assert.equal(await a.play('text',draft),true);
            assert.equal(attempts[0],attempts[1]);
        }
        assert.equal(a.model.retryText,'');
        assert.equal(received(),1);
        assert.match(attempts[0],/^[0-9a-f]{32}$/);
        await a.play('text',draft);
        assert.notEqual(attempts.at(-1),attempts.at(-2));
        assert.equal(received(),2);
        drop=true;
        await a.play('text',draft);
        drop=false;
        await a.play('text','Meet you on the beach.');
        assert.notEqual(attempts.at(-1),attempts.at(-2));
        assert.equal(received(),delivered?4:3);
        drop=true;
        await a.play('text',draft);
        assert.ok(a.model.retryText);
        assert.ok(!JSON.stringify([...album.values(),...a.session.values()]).includes(draft));
        await a.call('leave');
        assert.equal(a.model.retryText,'');
    }
});

test('a second open tab merges rather than overwrites another voyage with the same round number',async t=>{
    const {tab,album}=browser(t);
    function journey(island){
        let rev=0;
        return tab(async()=>{
            const card={round:1,island,choice:0,gifts:[0,1].map(side=>({side,memory:1,clue:0,note:1,place:0,where:1}))};
            const game={seat:0,stage:'book',round:1,card,book:[card],chat:[{kind:'text',en:'private message'}]};
            return {token:'private-'+island,status:'playing',seat:0,game,rev:++rev};
        });
    }
    const a=journey(0),b=journey(1);
    await a.call('join');
    await b.call('join');
    for(const client of [a,b,a,b])await client.call('poll');
    const [saved]=album.values();
    assert.equal(saved.length,2);
    assert.deepEqual(saved.map(c=>c.island).sort(),[0,1]);
    assert.notEqual(saved[0].id,saved[1].id);
    assert.ok(!JSON.stringify(saved).includes('private'));
    for(const c of [a,b])assert.equal(c.model.deck.length,2);
});

test('an unchanged bubble keeps its reading window; free text never counts and a new room may reuse the serial',async t=>{
    const {tab}=browser(t),send=service(),events=[];
    const watch=(_,m)=>{events.push(m.text);return ()=>events.push('stop');};
    const a=tab(async body=>send(body),{watch});
    const node={},line={kind:'ask',n:1,en:'Help?'};
    await a.call('create');
    a.read(node,line);
    a.read(node,{...line});
    assert.deepEqual(events,['Help?']);
    await a.call('leave');
    await a.call('create');
    a.read(node,line);
    a.read(node,{n:2,kind:'text',en:'Do not capture this.'});
    a.read(null,null);
    a.close();
    assert.deepEqual(events,['Help?','stop','Help?','stop']);
    const other=tab(async body=>send(body),{watch,language:'ja'});
    other.read(node,line);
    assert.equal(events.length,4);
});

test('only the visible language of an authored letter is watched and read aloud',t=>{
    const {tab}=browser(t);
    const english={},chinese={},tracked=[],spoken=[];
    const line={kind:'ask',n:1,en:'What did you find?',zh:'你发现了什么？'};
    for(const language of ['zh','en','ja','ko']){
        const watch=(node,m)=>{tracked.push([node===chinese,m.text,m.locale]);return ()=>{};};
        const speak=(value,code)=>{spoken.push([value,code]);return true;};
        const guest=tab(service(),{watch,speak,language});
        guest.read(english,line,chinese);
        guest.read(english,{...line},chinese);
        guest.listen(line);
        guest.read(english,{...line,kind:'text',n:2},chinese);
        guest.read(english,{...line,n:3,zh:''},null);
        guest.close();
    }
    assert.deepEqual(tracked,[[true,line.zh,'zh-CN'],[false,line.en,'en'],[false,line.en,'en']]);
    assert.deepEqual(spoken,[[line.zh,'zh-CN'],[line.en,'en-US'],[line.en,'en-US'],[line.en,'en-US']]);
});
