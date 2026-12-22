import test from 'node:test';
import assert from 'node:assert/strict';
import {createPartnerMail} from '../js/social/partner_mail.js';

const seed='a1'.repeat(32),otherSeed='b2'.repeat(32);
const note=text=>({kind:'note',text});
const error=status=>Object.assign(Error('fixture'),{status});
const last=client=>client.model.messages.at(-1);
const homeState={day:20800,seat:1,days:2,done:3,art:[0,20799,20800],decor:[-1,2,1,-1],revision:8};

// The fixture only sees the same opaque envelopes as the private game
// endpoint. Both clients exercise the production WebCrypto and polling code.
function gateway() {
    const calls=[],channels=new Map();
    function server(who) {
        return {async partnerMail(request) {
            const {action,channel,id,box,through}=request;
            calls.push({...request});
            if (!channels.has(channel)) channels.set(channel,[]);
            const rows=channels.get(channel);
            if (!rows) throw error(410);
            if (action==='home') return {messages:[],home:{...homeState,seat:who+1}};
            if (action==='unlink') {
                channels.set(channel,null);
                return {messages:[]};
            }
            if (action==='post' && !rows.some(row=>row.id===id)) {
                rows.push({id,box,who,seq:rows.length+1,at:Date.now(),read:false});
            }
            if (action==='read') {
                for (const row of rows) if (row.who!==who && row.seq<=through) row.read=true;
            }
            return {messages:rows.slice(-30).map(({who:sender,...row})=>({...row,mine:sender===who}))};
        }};
    }
    const a=server(0),b=server(1);
    return {calls,channels,a,b};
}

async function connect(server,shared=seed) {
    const client=createPartnerMail();
    assert.ok(await client.tick(server,shared,0));
    assert.equal(client.model.status,'ready');
    return client;
}

function pause(server,action) {
    let start,resume;
    const started=new Promise(resolve=>{start=resolve;});
    const waiting=new Promise(resolve=>{resume=resolve;});
    const original=server.partnerMail;
    server.partnerMail=async request=>{
        if (request.action===action) {
            server.partnerMail=original;
            start();
            await waiting;
        }
        return original(request);
    };
    return {started,resume};
}

test('异步投递给离线搭档，轮询不代读，只有显式打开后双方才看到已读',async()=>{
    const g=gateway(),a=await connect(g.a);
    const message='明天一起打第二关吧！';
    assert.ok(await a.send(note(message)));
    assert.equal(last(a).mine,true);
    assert.equal(last(a).read,false);
    assert.equal(a.model.unread,0);
    const b=await connect(g.b);
    assert.equal(b.model.unread,1);
    assert.equal(last(b).text,message);
    assert.equal(last(b).mine,false);
    assert.equal(last(b).id,last(a).id);
    assert.equal(g.channels.size,1);
    for (const request of g.calls) {
        assert.ok(/^[A-Za-z0-9_-]{43}$/.test(request.channel));
        assert.ok(!JSON.stringify(request).includes(message));
        assert.ok(!JSON.stringify(request).includes(seed));
        if (request.action==='post') {
            assert.ok(/^[a-f0-9]{32}$/.test(request.id));
            assert.ok(/^[A-Za-z0-9_-]{40,2048}$/.test(request.box));
            assert.deepEqual(Object.keys(request).sort(),['action','box','channel','id']);
        } else assert.deepEqual(Object.keys(request).sort(),['action','channel']);
    }
    assert.ok(await b.refresh());
    assert.equal(b.model.unread,1);
    assert.equal(g.calls.some(c=>c.action==='read'),false);
    assert.ok(await b.read());
    assert.ok(await b.read());
    assert.equal(b.model.unread,0);
    assert.equal(g.calls.filter(c=>c.action==='read').length,1);
    assert.ok(await a.refresh());
    assert.equal(last(a).read,true);
});

test('留言按 Unicode 码点限长，非法输入和多余字段均不能进入请求',async()=>{
    const g=gateway(),a=await connect(g.a);
    for (const invalid of [null,[],{},note(''),note('  '),note('x'.repeat(81)),note('𠮷'.repeat(81)),note(1),
        {...note('hi'),extra:1},{...note('hello'),pattern:0},{...note('ok'),replyTo:'0'.repeat(32)},
        {kind:'relay',text:''},{kind:'relay',text:'',pattern:3},{kind:'relay',text:'',pattern:'1'},
        {kind:'reply',text:'hi'},{kind:'reply',text:'',replyTo:'0'.repeat(32)},
        {kind:'finish',pattern:0,text:''},{kind:'other',text:'hello'}]) {
        assert.equal(await a.send(invalid),false);
    }
    assert.equal(g.calls.length,1);
    const text='𠮷'.repeat(80);
    assert.ok(await a.send(note(text)));
    assert.ok(last(a).text===text);
    assert.equal(a.model.sending,false);
});

test('回复必须引用对方，图案接力只允许对方按相同图案完成一次',async()=>{
    const g=gateway(),a=await connect(g.a),b=await connect(g.b);
    assert.ok(await a.send(note('下次试试冰系？')));
    const first=last(a).id;
    const reply={kind:'reply',text:'好呀',replyTo:first};
    assert.equal(await a.send(reply),false);
    assert.equal(await b.send(reply),false);
    await b.refresh();
    assert.equal(await b.send({kind:'finish',replyTo:first,pattern:2,text:''}),false);
    assert.ok(await b.send(reply));
    await a.refresh();
    assert.equal(last(a).replyTo,first);
    assert.ok(await a.send({kind:'relay',text:'',pattern:0}));
    const relay=last(a).id;
    const finish={kind:'finish',replyTo:relay,pattern:0,text:''};
    assert.equal(await a.send(finish),false);
    await b.refresh();
    assert.equal(await b.send({...finish,pattern:1}),false);
    const sending=b.send(finish);
    assert.ok(b.model.sending);
    assert.equal(await b.send(finish),false);
    assert.ok(await sending);
    assert.equal(await b.send(finish),false);
    const again=await connect(g.b);
    assert.equal(await again.send(finish),false);
    assert.ok(await a.refresh());
    assert.equal(last(a).kind,'finish');
    assert.equal(last(a).replyTo,relay);
    assert.equal(last(a).pattern,0);
    assert.equal(a.model.messages.length,4);
});

test('忽略过期接力、无效行及不匹配的消息封装，保留仍在有效期的回信',async()=>{
    const g=gateway(),a=await connect(g.a);
    assert.ok(await a.send({kind:'relay',pattern:2,text:''}));
    const id=last(a).id;
    const b=await connect(g.b);
    assert.ok(await b.send({kind:'finish',pattern:2,text:'完成',replyTo:id}));
    assert.ok(await a.send(note('稍后见')));
    const rows=[...g.channels.values()][0];
    rows[0].at=Date.now()-8*86400000;
    rows.push({...rows[2],seq:4,id:'0'.repeat(32)});
    rows.push({...rows[2],seq:5,box:'X'.repeat(80)});
    rows.push({...rows[2],seq:6,at:-1});
    assert.ok(await b.refresh());
    assert.deepEqual(b.model.messages.map(m=>m.text),['完成','稍后见']);
    assert.equal(await b.send({kind:'reply',text:'好',replyTo:id}),false);
    const outsider=await connect(g.b,otherSeed);
    const unrelated=[...g.channels.values()][1];
    unrelated.push({...rows[2]});
    assert.ok(await outsider.refresh());
    assert.equal(outsider.model.messages.length,0);
});

test('第 31 条消息恰好是给第 1 条的回信，父消息滚出时仍然投递成功',async()=>{
    const g=gateway(),a=await connect(g.a);
    for (let i=0;i<30;i++) assert.ok(await a.send(note('留言'+i)));
    const b=await connect(g.b),replyTo=b.model.messages[0].id;
    assert.ok(await b.send({kind:'reply',replyTo,text:'我来啦！'}));
    assert.ok(await a.refresh());
    assert.equal(last(a).text,'我来啦！');
    assert.equal(a.model.messages.length,30);
    assert.equal(a.model.unread,1);
});

test('回应丢失后重试使用相同消息编号和密文，重复点击不会重复投递',async()=>{
    const g=gateway(),a=await connect(g.a);
    const post=g.a.partnerMail;
    let drop=true;
    g.a.partnerMail=async request=>{
        const reply=await post(request);
        if (request.action==='post' && drop) {drop=false;throw error(503);}
        return reply;
    };
    const item=note('等你来！');
    const pending=a.send(item);
    assert.equal(await a.send(item),false);
    assert.equal(await pending,false);
    assert.equal(a.model.status,'error');
    assert.equal(a.model.sending,false);
    assert.equal(a.model.messages.length,0);
    assert.ok(await a.send(item));
    const posts=g.calls.filter(c=>c.action==='post');
    assert.equal(posts.length,2);
    assert.ok(posts[0].id===posts[1].id && posts[0].box===posts[1].box);
    assert.equal(a.model.status,'ready');
    const b=await connect(g.b);
    assert.equal(b.model.messages.length,1);
    assert.equal(b.model.unread,1);
});

test('响应不含自己的已投递消息时不能报成功，刷新确认后再试不多发一封',async()=>{
    const g=gateway(),a=await connect(g.a);
    const original=g.a.partnerMail;
    g.a.partnerMail=async request=>{
        const reply=await original(request);
        return request.action==='post'?{messages:[]}:reply;
    };
    const item=note('我准备好了');
    assert.equal(await a.send(item),false);
    assert.equal(a.model.status,'error');
    assert.ok(await a.refresh());
    assert.ok(await a.send(item));
    assert.equal(g.calls.filter(c=>c.action==='post').length,1);
    assert.equal(a.model.messages.length,1);
});

test('显式已读仅到点击时看到的最后一条，刷新中新到的留言仍为未读',async()=>{
    const g=gateway(),a=await connect(g.a);
    await a.send(note('第一封'));
    const b=await connect(g.b);
    await a.send(note('第二封'));
    const wait=pause(g.b,'list');
    const refresh=b.refresh();
    await wait.started;
    const read=b.read();
    wait.resume();
    assert.ok(await refresh);
    assert.ok(await read);
    assert.equal(g.calls.find(c=>c.action==='read').through,1);
    assert.equal(b.model.unread,1);
    assert.deepEqual(b.model.messages.map(m=>m.read),[true,false]);
});

test('同一连接不逐帧拉取，刷新合并；临时故障可恢复，缺失接口不反复请求',async()=>{
    const g=gateway(),client=createPartnerMail();
    const first=client.tick(g.a,seed,0);
    assert.equal(client.model.status,'loading');
    assert.ok((await Promise.all([first,client.refresh(),client.refresh()])).every(Boolean));
    for (let i=1;i<30000;i+=16) client.tick(g.a,seed,i);
    assert.equal(g.calls.length,1);
    await client.tick(g.a,seed,60000);
    assert.equal(g.calls.length,2);
    const original=g.a.partnerMail;
    for (const status of [401,503,404,405,501]) {
        let attempts=0;
        g.a.partnerMail=async()=>{attempts++;throw error(status);};
        assert.equal(await client.refresh(),false);
        const missing=[404,405,501].includes(status);
        assert.equal(client.model.status,missing?'unavailable':'error');
        if (missing) {
            await client.tick(g.a,seed,180000+status*1000);
            assert.equal(attempts,1);
        }
        g.a.partnerMail=original;
        assert.ok(await client.refresh());
        assert.equal(client.model.status,'ready');
    }
});

test('换搭档、换服务器或离线后，旧响应和排队的写入不会污染新角色',async()=>{
    const g=gateway(),a=await connect(g.a);
    const wait=pause(g.a,'list');
    const old=a.refresh();
    await wait.started;
    const queued=a.send(note('旧角色'));
    assert.ok(await a.tick(g.a,otherSeed,200));
    assert.equal(a.model.sending,false);
    wait.resume();
    assert.equal(await old,false);
    assert.equal(await queued,false);
    assert.equal(g.calls.some(c=>c.action==='post'),false);
    assert.ok(await a.send(note('当前角色')));
    const delayed=pause(g.a,'post');
    const writing=a.send(note('换人前'));
    await delayed.started;
    assert.ok(await a.tick(g.b,seed,400));
    delayed.resume();
    assert.equal(await writing,false);
    assert.equal(a.model.messages.length,0);
    a.tick(null,seed,500);
    assert.equal(a.model.status,'unavailable');
    assert.equal(await a.send(note('离线')),false);
    assert.equal(await a.read(),false);
    assert.equal(await a.unlink(),false);
    assert.equal(await a.refresh(),false);
});

test('删除只作用于当前搭档信箱，另一端收到 410 后清空并停止轮询',async()=>{
    const g=gateway(),a=await connect(g.a),b=await connect(g.b),other=await connect(g.b,otherSeed);
    await other.send(note('另一对伙伴的进度'));
    await a.send(note('约好了'));
    await b.refresh();
    assert.equal(b.model.unread,1);
    assert.ok(await a.unlink());
    assert.equal(a.model.status,'revoked');
    assert.equal(a.model.messages.length,0);
    assert.equal(await b.refresh(),false);
    assert.equal(b.model.status,'revoked');
    assert.equal(b.model.unread,0);
    const before=g.calls.length;
    await b.tick(g.b,seed,90000);
    assert.equal(await b.send(note('已解除')),false);
    assert.equal(g.calls.length,before);
    assert.ok(await other.refresh());
    assert.equal(other.model.messages.length,1);
});

test('接力完成时只为家园附带起始留言编号与图案，不附带正文或其他信件',async()=>{
    const g=gateway(),a=await connect(g.a);
    await a.send({kind:'relay',text:'来接力',pattern:1});
    const source=last(a).id;
    const b=await connect(g.b);
    await b.send({kind:'reply',text:'收到',replyTo:source});
    const text='我们一起点亮了！';
    assert.ok(await b.send({kind:'finish',text,replyTo:source,pattern:1}));
    const posts=g.calls.filter(c=>c.action==='post');
    assert.equal(posts.length,3);
    assert.ok(posts.slice(0,2).every(c=>!Object.hasOwn(c,'keepsake')));
    assert.deepEqual(posts[2].keepsake,{source,pattern:1});
    assert.ok(!JSON.stringify(posts).includes(text));
    assert.ok(await a.refresh());
    assert.equal(last(a).text,text);
    assert.equal(last(a).kind,'finish');
});

test('旧网关拒收纪念字段时仅降级一次，原编号与密文不变，其他错误不触发降级',async()=>{
    const g=gateway(),a=await connect(g.a);
    await a.send({kind:'relay',text:'',pattern:2});
    const b=await connect(g.b);
    const finish={kind:'finish',text:'',replyTo:last(a).id,pattern:2};
    const attempts=[],original=g.b.partnerMail;
    let status=409;
    g.b.partnerMail=async request=>{
        if (request.action==='post') {
            attempts.push(structuredClone(request));
            if (request.keepsake) throw error(status);
        }
        return original(request);
    };
    assert.equal(await b.send(finish),false);
    assert.equal(attempts.length,1);
    status=400;
    assert.ok(await b.send(finish));
    assert.equal(attempts.length,3);
    assert.ok(attempts[0].keepsake && attempts[1].keepsake && !Object.hasOwn(attempts[2],'keepsake'));
    assert.ok(attempts.every(row=>row.id===attempts[0].id && row.box===attempts[0].box));
    assert.ok(await a.refresh());
    assert.equal(a.model.messages.filter(row=>row.kind==='finish').length,1);
});

test('家园共用搭档频道，只发送有效操作，不更改信箱列表、已读或轮询时间',async()=>{
    const g=gateway(),a=await connect(g.a);
    await a.send(note('还没读'));
    const b=await connect(g.b);
    const before=b.model;
    const channel=g.calls[0].channel;
    assert.equal(before.unread,1);
    await b.tick(g.b,seed,30000);
    assert.deepEqual(await b.home(),{...homeState,seat:2});
    assert.deepEqual(g.calls.at(-1),{action:'home',channel});
    for (const op of [{kind:'help',day:20800},{kind:'place',slot:0,value:-1,previous:2},
        {kind:'collect',source:'a'.repeat(32),finish:'b'.repeat(32),pattern:0}]) {
        assert.deepEqual(await b.home({...op,text:'ignore',seed:'ignore',revision:1}),{...homeState,seat:2});
        assert.deepEqual(g.calls.at(-1),{action:'home',channel,op});
    }
    assert.equal(b.model,before);
    assert.equal(b.model.unread,1);
    assert.equal(g.calls.some(c=>c.action==='read'),false);
    await b.tick(g.b,seed,45000);
    assert.equal(g.calls.at(-1).action,'list');
    assert.equal(b.model.unread,1);
});

test('家园请求在发出前校验日期、槽位和接力编号，入站只保留合法的家园字段',async()=>{
    const g=gateway(),a=await connect(g.a);
    const source='a'.repeat(32),finish='b'.repeat(32);
    for (const invalid of [null,{},[],{kind:'help',day:'1'},{kind:'help',day:0},{kind:'help',day:NaN},
        {kind:'place',slot:4,value:2,previous:-1},{kind:'place',slot:0,value:1.5,previous:-1},
        {kind:'place',slot:1,value:-2,previous:2},{kind:'place',slot:3,value:0,previous:'1'},
        {kind:'collect',source,finish:source,pattern:1},{kind:'collect',source,finish,pattern:-1},
        {kind:'collect',source:'invalid',finish,pattern:1},{kind:'collect',source,finish:'',pattern:1}]) {
        await assert.rejects(a.home(invalid),err=>err.status===400);
    }
    assert.equal(g.calls.length,1);
    const original={...homeState,extra:'not public'};
    g.a.partnerMail=async()=>({messages:[],home:original});
    const view=await a.home();
    assert.deepEqual(view,homeState);
    assert.notEqual(view.art,original.art);
    assert.notEqual(view.decor,original.decor);
    for (const invalid of [{day:-1},{seat:3},{days:0.5},{days:-1},{done:4},{done:NaN},
        {revision:Number.MAX_SAFE_INTEGER+1},{art:[0,1]},{art:[0,0,20801]},{art:[null,0,0]},
        {decor:[1,2,3,-1]},{decor:[-1,0,1]},{decor:[0,0,0,1.5]}]) {
        g.a.partnerMail=async()=>({messages:[],home:{...homeState,...invalid}});
        await assert.rejects(a.home(),err=>err.status===502);
    }
    const before=a.model;
    for (const status of [400,409,410,503]) {
        g.a.partnerMail=async()=>{throw error(status);};
        await assert.rejects(a.home(),err=>err instanceof Error && err.status===status);
        assert.equal(a.model,before);
    }
});

test('家园不等待信箱队列，信箱可在家园查询期间刷新，换角色后迟到结果失效',{timeout:3000},async()=>{
    const g=gateway(),a=createPartnerMail();
    await assert.rejects(a.home(),err=>err.status===0);
    const pendingList=pause(g.a,'list');
    const list=a.tick(g.a,seed,0);
    await pendingList.started;
    assert.deepEqual(await a.home(),homeState);
    assert.equal(a.model.status,'loading');
    pendingList.resume();
    assert.ok(await list);
    const pendingHome=pause(g.a,'home');
    const home=a.home({kind:'help',day:20800});
    await pendingHome.started;
    assert.ok(await a.refresh());
    assert.ok(await a.tick(g.a,otherSeed,900));
    const current=a.model;
    pendingHome.resume();
    await assert.rejects(home,err=>err.status===0);
    assert.equal(a.model,current);
    assert.ok(await a.unlink());
    await assert.rejects(a.home(),err=>err.status===410);
});

test('搭档主人互访只透传本信箱已确认的频道，换搭档后迟到结果失效，未读保持不变',async()=>{
    const g=gateway(),a=await connect(g.a);
    await a.send(note('未读留言'));
    const b=await connect(g.b);
    const model=b.model,original=g.b.partnerMail;
    const command={name:'访客',nearby:[],op:{kind:'poll'},channel:'ignore'};
    const visits={people:[],inbox:[],host:null,away:null};
    g.b.partnerMail=async req=>{
        const result=await original(req);
        return req.action==='visit'?{...result,visits:{...visits,extra:'discard'}}:result;
    };
    assert.deepEqual(await b.visit(command),visits);
    assert.ok(g.calls.at(-1).channel===g.calls[0].channel);
    assert.equal(b.model,model);
    assert.equal(b.model.unread,1);
    const wait=pause(g.b,'visit');
    const pending=b.visit(command);
    await wait.started;
    await b.tick(g.b,otherSeed,1);
    wait.resume();
    await assert.rejects(pending,err=>err.status===0);
    assert.equal(b.model.unread,0);
});
