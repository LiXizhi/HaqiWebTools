import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {installPartnerMailbox} from '../server/partner_mailbox.mjs';
import {createPartnerPost} from '../js/social/partner_post.js';
import {visitData} from '../js/social/island_visits.js';
import {makePartner,partnerDay} from '../js/camp_partner_core.js';

// With HAQI_SERVER_SOURCE set to a HaqiGameServerLite checkout the same
// requests use its real startPresence and createAuthentication. Only the
// external profile lookup is replaced, using disposable local identities.
const source=process.env.HAQI_SERVER_SOURCE;
const origin='http://127.0.0.1:8791', endpoint='/api/partner-mail';
const opaque=n=>randomBytes(n).toString('base64url');
const post=(id=randomBytes(16).toString('hex'),box=opaque(96))=>({action:'post',id,box});
const week=7*86400000;

async function start(auth,origins) {
    if (source) {
        const load=file=>import(pathToFileURL(resolve(source,'src','presence',file)).href);
        const {createAuthentication}=await load('auth.js');
        const {startPresence}=await load('index.js');
        const official=createAuthentication({fetchImpl:auth.profile});
        Object.assign(auth,official);
        return startPresence({host:'127.0.0.1',auth,allowedOrigins:origins,gatewayPort:0,gamePort:0});
    }
    const server=createServer((req,res)=>{
        res.statusCode=req.url==='/api/health'?200:404;
        res.end(JSON.stringify({ok:res.statusCode===200}));
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    return {gateway:{server,url:'http://127.0.0.1:'+server.address().port},close:()=>new Promise(done=>server.close(done))};
}

async function fixture(t,origins=[origin]) {
    const directory=mkdtempSync(join(tmpdir(),'haqi-mail-'));
    const channel=opaque(32);
    const players=Array.from({length:11},()=>({username:'guest_'+randomUUID(),roleId:'hero_'+randomUUID(),
        bearer:'Bearer '+randomUUID()}));
    const auth={
        profile:async(_url,options)=>{
            const row=players.find(p=>p.bearer===options.headers.Authorization);
            return row?Response.json({username:row.username}):Response.json({},{status:401});
        },
        async verify(header,body) {
            const profile=await this.profile(null,{headers:{Authorization:header}});
            if (!profile.ok || (await profile.json()).username!==body.username) throw Error('not authenticated');
            return body;
        },
        consume:identity=>identity,
        openSession:()=>Object.assign(()=>{},{activate(){}}),
    };
    let service,mail,at=1700000000000;
    async function stop() {
        mail?.close();
        await service?.close();
    }
    t.after(async()=>{await stop();rmSync(directory,{recursive:true,force:true});});
    async function restart() {
        await stop();
        service=await start(auth,origins);
        const original=service.gateway.server.listeners('request');
        const {consume,openSession}=auth;
        const extension=installPartnerMailbox({gateway:service.gateway,auth,directory,allowedOrigins:origins,now:()=>at});
        mail={close() {
            extension.close();
            extension.close();
            assert.deepEqual(service.gateway.server.listeners('request'),original);
            assert.equal(auth.consume,consume);
            assert.equal(auth.openSession,openSession);
        }};
    }
    await restart();
    const fetchPath=(path,options)=>fetch(service.gateway.url+path,options);
    async function request(i,fields={},overrides={}) {
        const {username,roleId,bearer}=players[i];
        return fetchPath(endpoint,{method:'POST',headers:{'content-type':'application/json',authorization:bearer,origin},
            body:JSON.stringify({username,roleId,channel,action:'list',...fields}),...overrides});
    }
    async function exchange(i,fields={},status=200) {
        const res=await request(i,fields);
        const data=await res.json();
        assert.equal(res.status,status);
        assert.equal(res.headers.get('cache-control'),'no-store');
        if (status===200 && fields.action==='home') {
            assert.deepEqual(Object.keys(data).sort(),['home','messages']);
            assert.deepEqual(data.messages,[]);
        } else if (status===200 && fields.action==='visit') {
            assert.deepEqual(Object.keys(data).sort(),['messages','visits']);
            assert.deepEqual(data.messages,[]);
            assert.deepEqual(visitData(data.visits,fields.nearby),data.visits);
        } else if (status===200) assert.deepEqual(Object.keys(data),['messages']);
        else assert.deepEqual(Object.keys(data),['error']);
        return data;
    }
    const call=async(...args)=>(await exchange(...args)).messages;
    const home=async(i,op,status)=>(await exchange(i,{action:'home',op},status)).home;
    async function connect(i,beforeWelcome) {
        const {username,roleId,bearer}=players[i];
        const body={username,roleId,project:'haqi',roomId:'haqi:camp',x:0,y:0};
        if (!source) {
            const identity=await auth.verify(bearer,body);
            const playerId='haqi_'+randomBytes(20).toString('hex');
            const release=auth.openSession(auth.consume({...identity,playerId,instanceId:1}));
            await beforeWelcome?.(playerId);
            release.activate();
            return {playerId,leave:release};
        }
        const response=await fetchPath('/api/join',{method:'POST',
            headers:{authorization:bearer,'content-type':'application/json'},body:JSON.stringify(body)});
        assert.equal(response.status,200);
        const {url,ticket,playerId,instanceId}=await response.json();
        await beforeWelcome?.(playerId);
        const socket=new WebSocket(url);
        await new Promise((resolve,reject)=>{
            const timeout=setTimeout(()=>reject(Error('welcome timeout')),6000);
            socket.onopen=()=>socket.send(JSON.stringify({type:'hello',ticket,playerId,instanceId,
                roomId:body.roomId,x:0,y:0,name:'同名',appearance:{name:'同名'}}));
            socket.onerror=()=>{clearTimeout(timeout);reject(Error('socket error'));};
            socket.onmessage=e=>{
                const msg=JSON.parse(e.data);
                if (msg.type==='welcome') {clearTimeout(timeout);resolve();}
                if (msg.type==='reject') {clearTimeout(timeout);reject(Error('world admission rejected'));}
            };
        });
        return {playerId,leave:()=>new Promise(done=>{socket.onclose=done;socket.close();})};
    }
    return {call,home,exchange,request,restart,fetchPath,players,auth,channel,directory,connect,now:()=>at,advance:ms=>at+=ms,
        uninstall:()=>mail.close()};
}

test('错峰两次重启后信箱仍可接力，营地预览只含图案，换回标题清除会话',async t=>{
    const f=await fixture(t);
    f.advance(Date.now()-f.now());
    const seed=randomBytes(32).toString('hex');
    async function visit(index,kind) {
        const {username:owner,roleId:activeId}=f.players[index];
        const campPartner=makePartner({seed,name:index?'星雨':'小满',instanceId:1,day:partnerDay(),slot:'evening'});
        const gameServerSession={connected:true,partnerMail:fields=>f.exchange(index,fields)};
        const ctx={stage:'world',roleStore:{owner,catalog:{activeId}},save:{campPartner},gameServerSession};
        const post=createPartnerPost();
        post.tick(ctx,null,0);
        const client=post.client;
        assert.ok(await client.refresh());
        post.tick(ctx,null,1);
        assert.equal(post.summary.unread,kind?1:0);
        assert.equal(post.summary.kind,kind);
        assert.equal(post.summary.pattern,kind?1:undefined);
        assert.doesNotMatch(JSON.stringify(post.summary),/小满|星雨|等你|收到/);
        const home=await client.home();
        assert.equal(home.seat,index+1);
        assert.equal(client.model.unread,kind?1:0);
        assert.ok(await client.read());
        return {client,leave(){
            ctx.stage='title';
            post.tick(ctx,null,2);
            assert.equal(post.client,null);
            assert.equal(post.summary,null);
            assert.equal(client.model.messages.length,0);
        }};
    }
    const early=await visit(0);
    const day=partnerDay(f.now());
    assert.equal((await early.client.home(help(day))).done,1);
    assert.ok(await early.client.send({kind:'relay',pattern:1,text:'等你'}));
    early.leave();
    await f.restart();
    const partner=await visit(1,'relay');
    const [parent]=partner.client.model.messages;
    assert.equal(parent.text,'等你');
    assert.ok(await partner.client.send({kind:'finish',pattern:1,text:'收到',replyTo:parent.id}));
    assert.deepEqual((await partner.client.home(help(day))).art,[0,day,0]);
    await partner.client.home(place(0,1));
    partner.leave();
    await f.restart();
    const back=await visit(0,'finish');
    assert.equal(back.client.model.messages[0].read,true);
    assert.equal(back.client.model.messages[1].text,'收到');
    const shared=await back.client.home();
    assert.equal(shared.days,1);
    assert.deepEqual(shared.decor,[1,-1,-1,-1]);
    back.leave();
});

test('网关保留原有路由，信箱沿用来源白名单与游戏认证，卸载后恢复监听',async t=>{
    const f=await fixture(t);
    assert.equal((await f.fetchPath('/api/health')).status,200);
    const preflight=await f.fetchPath(endpoint,{method:'OPTIONS',headers:{origin}});
    assert.equal(preflight.status,204);
    assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
    assert.equal(preflight.headers.get('access-control-allow-credentials'),null);
    assert.match(preflight.headers.get('access-control-allow-headers'),/authorization/);
    assert.equal((await f.fetchPath(endpoint,{headers:{origin:'https://elsewhere.invalid'}})).status,403);
    assert.equal((await f.fetchPath(endpoint)).status,405);
    assert.equal((await f.fetchPath(endpoint+'?channel=invalid',{method:'POST'})).status,400);
    assert.equal((await f.request(0,{},{headers:{}})).status,401);
    const player=f.players[0];
    const verify=f.auth.verify.bind(f.auth);
    let checked=false;
    f.auth.verify=async(header,body)=>{
        checked=header===player.bearer;
        assert.deepEqual(body,{username:player.username,roleId:player.roleId,project:'haqi',roomId:'haqi:camp'});
        return verify(header,body);
    };
    assert.deepEqual(await f.call(0),[]);
    assert.ok(checked);
    f.auth.verify=async()=>{throw Object.assign(Error('private upstream failure'),{status:503});};
    const outage=await f.request(0);
    assert.equal(outage.status,503);
    assert.deepEqual(await outage.json(),{error:'auth-unavailable'});
    f.uninstall();
    assert.equal((await f.fetchPath(endpoint,{method:'POST'})).status,404);
    assert.equal((await f.fetchPath('/api/health')).status,200);
});

test('一人先留信，另一人首次上线跨重启收信，磁盘不留原账号、角色、凭据和信箱地址',async t=>{
    const f=await fixture(t,['*']);
    const message=post(),at=f.now();
    const received={id:message.id,box:message.box,mine:false,seq:1,at,read:false};
    assert.deepEqual(await f.call(0,message),[{...received,mine:true}]);
    await f.restart();
    assert.deepEqual(await f.call(1),[received]);
    assert.equal((await f.request(1)).headers.get('access-control-allow-origin'),'*');
    const retry=await f.call(0,post(message.id));
    assert.deepEqual(retry,[{...received,mine:true}]);
    const bytes=Buffer.concat(readdirSync(f.directory).map(name=>readFileSync(join(f.directory,name))));
    assert.ok(bytes.includes(message.box));
    assert.ok(!bytes.includes(f.channel));
    for (const p of f.players) for (const value of Object.values(p)) assert.ok(!bytes.includes(value));
});

test('重试和并发发送按发件人与消息 ID 去重，已读仅作用于对方已送达的指定范围',async t=>{
    const f=await fixture(t);
    const message=post();
    await Promise.all([f.call(0,message),f.call(0,message)]);
    await f.call(1,post(message.id));
    await f.call(0,post());
    await f.call(0,{action:'read',through:1});
    const first=await f.call(1,{action:'read',through:2});
    assert.deepEqual(first.map(m=>[m.seq,m.mine,m.read]),[[1,false,true],[2,true,false],[3,false,false]]);
    await f.call(1,{action:'read',through:0});
    await f.restart();
    const next=await f.call(0,{action:'read',through:3});
    assert.deepEqual(next.map(m=>[m.seq,m.mine,m.read]),[[1,true,true],[2,false,true],[3,true,false]]);
});

test('未绑定角色不能撤销或标已读，两个席位确定后第三人和其他角色均不可访问',async t=>{
    const f=await fixture(t);
    const unlink={action:'unlink'};
    await f.call(2,unlink,403);
    await f.call(0,post());
    await f.call(2,unlink,403);
    await f.call(2,{action:'read',through:99},403);
    await f.call(1);
    await f.call(2,{username:f.players[0].username,roleId:f.players[0].roleId},401);
    for (const action of [{},post(),{action:'read',through:99},unlink]) {
        await f.call(2,action,403);
        await f.call(0,{roleId:'another-role',...action},403);
    }
    const other={...post(),channel:opaque(32)};
    await f.call(2,other);
    assert.equal((await f.call(0))[0].read,false);
    assert.deepEqual(await f.call(1,unlink),[]);
    await f.restart();
    assert.deepEqual(await f.call(1,unlink),[]);
    await f.call(0,{},410);
    await f.call(1,post(),410);
    await f.call(2,{},403);
    assert.equal((await f.call(2,{channel:other.channel}))[0].box,other.box);
});

test('只保留最近三十条密文，淘汰后重试不重复，到七天分别到期且序列继续递增',async t=>{
    const f=await fixture(t);
    const first=post();
    await f.call(0,first);
    for (let i=1;i<=30;i++) { f.advance(1); await f.call(0,post()); }
    const latest=await f.call(0,first);
    assert.equal(latest.length,30);
    assert.equal(latest[0].seq,2);
    assert.equal(latest.at(-1).seq,31);
    await f.call(1);
    f.advance(week-1);
    assert.deepEqual((await f.call(1)).map(m=>m.seq),[31]);
    f.advance(1);
    await f.restart();
    assert.deepEqual(await f.call(0),[]);
    await f.call(2,{},403);
    assert.equal((await f.call(0,post()))[0].seq,32);
});

test('严格校验密文字段、请求体上限和类型，禁止附带自报发件人或明文',async t=>{
    const f=await fixture(t);
    for (const fields of [{action:'unknown'},{username:''},{roleId:'lobby'},{roleId:'bad role'},
        {channel:'short'},{channel:'!'.repeat(43)},{sender:1},{mine:true},{text:'not allowed'},
        {action:'read'},{action:'read',through:-1},{action:'read',through:2**54},{through:0},
        {action:'post'},{...post(),id:'A'.repeat(32)},{...post(),box:'x'.repeat(39)},
        {...post(),box:'x'.repeat(2049)},{...post(),box:' '.repeat(64)}]) await f.call(0,fields,400);
    assert.equal((await f.request(0,{},{body:'{'})).status,400);
    assert.equal((await f.request(0,{},{body:'x'.repeat(4097)})).status,413);
    assert.equal((await f.request(0,{},{headers:{authorization:f.players[0].bearer,'content-type':'text/plain'}})).status,415);
    assert.equal((await f.call(0,post(undefined,opaque(1536))))[0].box.length,2048);
});

test('新留言限频分账号计算，重发不重复消耗发送额度，窗口结束后恢复',async t=>{
    const f=await fixture(t);
    let sent;
    for (let i=0;i<40;i++) await f.call(0,sent=post());
    await f.call(0,post(),429);
    assert.equal((await f.call(0,sent)).at(-1).seq,40);
    assert.equal((await f.call(1,post())).at(-1).seq,41);
    f.advance(60000);
    assert.equal((await f.call(0,post())).at(-1).seq,42);
});

const dayMs=86400000;
const help=day=>({kind:'help',day});
const place=(slot,value,previous=-1)=>({kind:'place',slot,value,previous});
const collect=(source,finish,pattern)=>({kind:'collect',source:source.id,finish:finish.id,pattern});
const keepsake=(source,pattern)=>({...post(),keepsake:{source:source.id,pattern}});

test('家园使用北京时间过日，两人分别贡献才成长，跨日、重试与间隔天不重复也不扣减',async t=>{
    const f=await fixture(t);
    const day=partnerDay(f.now());
    f.advance((day+1)*dayMs-8*3600000-1-f.now());
    const first=await f.home(0);
    assert.deepEqual(first,{day,seat:1,days:0,done:0,art:[0,0,0],decor:[-1,-1,-1,-1],revision:0});
    const one=await f.home(0,help(day));
    assert.deepEqual(one,{...first,done:1,revision:1});
    assert.deepEqual(await f.home(0,help(day)),one);
    f.advance(1);
    await f.home(0,help(day),409);
    const next=await f.home(1);
    assert.deepEqual(next,{...first,day:day+1,seat:2,revision:2});
    assert.equal((await f.home(1,help(day+1))).done,2);
    const twice=await Promise.all([f.home(0,help(day+1)),f.home(0,help(day+1))]);
    assert.deepEqual(twice[0],twice[1]);
    assert.deepEqual(twice[0],{...next,seat:1,days:1,done:3,revision:4});
    await f.restart();
    assert.deepEqual(await f.home(0),twice[0]);
    f.advance(4*dayMs);
    const later=await f.home(0,help(day+5));
    assert.equal(later.days,1);
    assert.equal(later.done,1);
    assert.equal((await f.home(1,help(day+5))).days,2);
});

test('装饰按位置解锁，两个客户端并发只允许一个改动同一旧值，其他位置互不阻塞',async t=>{
    const f=await fixture(t);
    await f.home(0);await f.home(1);
    await f.home(0,place(0,0),403);
    await f.home(0,place(2,0),403);
    await f.home(0,place(3,0),403);
    const competing=await Promise.all([0,1].map(i=>f.request(i,{action:'home',op:place(1,2-i)})));
    assert.deepEqual(competing.map(r=>r.status).sort(),[200,409]);
    const chosen=(await competing.find(r=>r.ok).json()).home;
    assert.deepEqual(chosen.decor,[-1,competing[0].ok?2:1,-1,-1]);
    assert.equal(chosen.revision,1);
    const flower=chosen.decor[1];
    assert.equal((await f.home(1,place(1,flower,flower))).revision,1);
    for (let i=1;i<=3;i++) {
        const op=help(partnerDay(f.now()));
        await f.home(0,op);
        assert.equal((await f.home(1,op)).days,i);
        if (i===1) {
            await Promise.all([f.home(0,place(1,-1,flower)),f.home(1,place(2,2))]);
            assert.deepEqual((await f.home(0)).decor,[-1,-1,2,-1]);
        }
        if (i<3) {
            await f.home(0,place(3,1),403);
            f.advance(dayMs);
        }
    }
    await f.home(1,place(3,0));
    await f.restart();
    assert.deepEqual((await f.home(0)).decor,[-1,-1,2,0]);
});

test('回信与星图同事务保存，错误接力回滚，过期后只保留首次收藏日和摆放结果',async t=>{
    const f=await fixture(t);
    const source=post(),day=partnerDay(f.now());
    await f.call(0,source);
    const finish=keepsake(source,1);
    await f.call(0,finish,409);
    await f.call(1,keepsake(post(),1),409);
    assert.equal((await f.call(0)).length,1);
    assert.deepEqual((await f.home(0)).art,[0,0,0]);
    const sent=await f.call(1,finish);
    assert.equal(sent.length,2);
    assert.equal(sent[1].seq,2);
    assert.equal(sent[1].box,finish.box);
    assert.deepEqual(await f.call(1,finish),sent);
    const saved=await f.home(0);
    assert.deepEqual(saved.art,[0,day,0]);
    assert.equal(saved.revision,1);
    await f.home(1,collect(source,finish,0),409);
    assert.deepEqual(await f.home(0,collect(source,finish,1)),saved);
    await f.home(1,place(0,1));
    f.advance(dayMs);
    const another=post();
    await f.call(1,another);
    await f.call(0,keepsake(another,1));
    f.advance(week);
    await f.restart();
    assert.deepEqual(await f.call(1),[]);
    const house=await f.home(1);
    assert.deepEqual(house.art,[0,day,0]);
    assert.deepEqual(house.decor,[1,-1,-1,-1]);
    await f.home(0,collect(source,finish,1),409);
    const database=readFileSync(join(f.directory,'partner-mail.sqlite'));
    for (const msg of [source,finish,another]) {
        assert.ok(!database.includes(msg.id));
        assert.ok(!database.includes(msg.box));
    }
});

test('旧信箱迁移后能回填仍在的双向接力，按完成信的日期记账，拒绝乱序和同一人自发自收',async t=>{
    const f=await fixture(t);
    const source=post(),more=post(),finish=post();
    await f.call(0,source);await f.call(0,more);
    f.advance(dayMs);
    const day=partnerDay(f.now());
    await f.call(1,finish);
    // Recreate the pre-home schema in this test's private temporary store.
    f.uninstall();
    const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'));
    try { db.exec('DROP TABLE homes; ALTER TABLE mail DROP COLUMN pattern'); }
    finally { db.close(); }
    f.advance(dayMs);
    await f.restart();
    await f.home(1,collect(source,more,0),409);
    await f.home(1,collect(finish,source,0),409);
    assert.deepEqual((await f.home(0,collect(source,finish,2))).art,[0,0,day]);
    assert.deepEqual((await f.home(1,collect(source,finish,2))).art,[0,0,day]);
    assert.equal((await f.call(0)).length,3);
    for (let i=0;i<28;i++) await f.call(1,post());
    await f.home(0,collect(source,finish,2),409);
    await f.call(1,keepsake(source,1),409);
});

test('家园拒绝代填状态和跨角色访问，轮询不增加版本，解绑清空该家园',async t=>{
    const f=await fixture(t);
    const first=await f.home(0);
    await f.home(1);
    for (const op of [null,{},[],{kind:'other'},help(-1),{...help(first.day),seat:2},place(4,1),
        place(1,3),place(0,1,-2),place(2,'1'),collect(post(),post(),3)]) await f.home(1,op,400);
    await f.call(0,{action:'home',days:30},400);
    await f.call(0,{...post(),keepsake:{source:'garbage',pattern:0}},400);
    await f.call(0,{...keepsake(post(),3)},400);
    await f.call(0,{action:'home',roleId:'another-role'},403);
    await f.home(2,help(first.day),403);
    for (let i=0;i<22;i++) {
        assert.deepEqual(await f.home(0),first);
        f.advance(3000);
    }
    await f.home(0,place(1,2));
    const other=opaque(32);
    await f.exchange(2,{channel:other,action:'home',op:place(1,0)});
    await f.call(1,{action:'unlink'});
    await f.restart();
    await f.home(0,undefined,410);
    await f.home(1,place(1,2),410);
    const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'),{readOnly:true});
    try { assert.equal(db.prepare('SELECT count(*) AS n FROM homes').get().n,1); }
    finally { db.close(); }
    const second=await f.exchange(2,{channel:other,action:'home'});
    assert.deepEqual(second.home.decor,[-1,0,-1,-1]);
});

async function islands(t) {
    const f=await fixture(t);
    const connections=[],ids=[];
    const owned=i=>i<2?f.channel:undefined;
    async function visit(i,kind='poll',target,options={}) {
        const nearby=(options.near||[]).map(n=>connections[n].playerId);
        const op={kind,target,value:options.value};
        return (await f.exchange(i,{action:'visit',name:'同名',channel:owned(i),nearby,op,...options.raw},
            options.status??200)).visits;
    }
    async function enter(i) {
        connections[i]=await f.connect(i);
        await visit(i);
    }
    async function arrive() {
        ids.length=0;
        for (const i of [0,1,2]) await enter(i);
        const cards=await visit(0,'poll',undefined,{near:[0,1,2]});
        assert.equal(cards.people.length,2);
        for (const i of [1,2]) {
            const card=cards.people.find(p=>p.playerId===connections[i].playerId);
            assert.equal(card.name,'同名');
            assert.match(card.id,/^[0-9a-f]{32}$/);
            ids[i]=card.id;
        }
        ids[0]=(await visit(2,'poll',undefined,{near:[0]})).people.find(p=>p.near).id;
        assert.equal(new Set(ids).size,3);
    }
    async function open() {
        await visit(0,'open');
        await visit(1,'open');
    }
    async function tour() {
        await visit(0,'invite',ids[2],{near:[2]});
        return visit(2,'accept',ids[0]);
    }
    return {...f,connections,ids,visit,enter,arrive,open,tour};
}

test('只有已入场角色能登记名片，同名不合并，旧连接失效，普通访客不能占用主人席位',async t=>{
    const f=await islands(t);
    await f.visit(2,'poll',undefined,{status:401});
    f.connections[2]=await f.connect(2,async()=>{
        await f.visit(2,'poll',undefined,{status:401});
    });
    await f.visit(2,'poll',undefined,{raw:{channel:f.channel},status:403});
    await f.home(0);
    await f.visit(2,'open',undefined,{raw:{channel:f.channel},status:403});
    assert.equal((await f.home(1)).seat,2);
    await f.visit(2);
    await f.enter(0);
    const before=(await f.visit(0,'poll',undefined,{near:[2]})).people[0];
    assert.ok(before.near);
    await f.visit(2,'poll',undefined,{raw:{username:f.players[0].username},status:401});
    await f.visit(2,'poll',undefined,{raw:{roleId:'not-this-role'},status:401});
    await f.connections[2].leave();
    assert.deepEqual((await f.visit(0,'poll',undefined,{near:[2]})).people,[]);
    await f.visit(2,'poll',undefined,{status:401});
    await f.enter(2);
    const reconnect=(await f.visit(0,'poll',undefined,{near:[2]})).people[0];
    assert.notEqual(reconnect.playerId,before.playerId);
    assert.equal(reconnect.id,before.id);
    await f.visit(2,'poll',undefined,{raw:{nearby:Array(17).fill('bad')},status:400});
    await f.visit(2,'poll',undefined,{raw:{name:'bad\nname'},status:400});
    await f.visit(2,'poll',undefined,{raw:{playerId:before.playerId},status:400});
    await f.visit(2,'poll',undefined,{raw:{op:{kind:'leave',roleId:'other'}},status:400});
});

test('两位主人分开同意，邀请和接受都可拒绝，客人只见装饰快照，关门或超时立即失效',async t=>{
    const f=await islands(t);
    await f.home(0,place(1,2));
    await f.home(1,help(partnerDay(f.now())));
    await f.arrive();
    const [a,b,c]=f.ids;
    const closed={mine:false,other:false,open:false,lights:0,guests:[]};
    assert.deepEqual((await f.visit(0)).host,closed);
    assert.equal((await f.visit(2)).host,null);
    await f.visit(0,'open');
    assert.deepEqual((await f.visit(1)).host,{...closed,other:true});
    await f.visit(0,'invite',c,{near:[2],status:409});
    await f.visit(1,'open');
    await f.visit(0,'invite',b,{near:[1],status:403});
    await f.visit(0,'invite',c,{status:403});
    const invite=await f.visit(0,'invite',c,{near:[2]});
    assert.equal(invite.host.coowner,b);
    assert.ok(invite.people.find(p=>p.id===c).invited);
    assert.deepEqual((await f.visit(2)).inbox,[{id:a,name:'同名'}]);
    await f.visit(2,'accept',b,{status:409});
    await f.visit(2,'decline',a);
    await f.visit(2,'accept',a,{status:409});
    const guest=await f.tour();
    assert.deepEqual(guest.away,{id:a,name:'同名',coowner:b,days:0,done:2,decor:[-1,2,-1,-1],cheer:-1});
    assert.deepEqual(guest.people.map(p=>p.id).sort(),[a,b].sort());
    assert.ok(guest.people.every(p=>p.here));
    assert.ok(guest.people.every(p=>!p.near && p.playerId===''));
    for (const player of f.players) for (const value of Object.values(player))
        assert.ok(!JSON.stringify(guest).includes(value));
    assert.ok(!JSON.stringify(guest).includes(f.channel));
    await f.visit(2,'close',undefined,{raw:{channel:f.channel},status:403});
    await f.visit(2,'cheer',undefined,{value:3,status:400});
    await f.visit(2,'cheer',undefined,{value:1});
    await f.visit(2,'cheer',undefined,{value:2});
    assert.deepEqual((await f.visit(1)).host.guests,[{id:c,name:'同名',cheer:1}]);
    const after=await f.visit(1,'close');
    assert.deepEqual(after.host,{...closed,lights:1});
    assert.equal((await f.visit(2)).away,null);
    await f.visit(2,'cheer',undefined,{value:0,status:409});
    await f.open();await f.tour();
    f.advance(30*60000);
    assert.equal((await f.visit(2)).away,null);
    assert.equal((await f.visit(0)).host.open,false);
    await f.open();
    await f.visit(0,'invite',c,{near:[2]});
    await f.call(1,{action:'unlink'});
    assert.deepEqual((await f.visit(2)).inbox,[]);
    await f.visit(0,'poll',undefined,{status:410});
});

test('同岛来宾与房主互相加岛友再结为冒险搭档，重启保留双向关系，回礼小院独立开放',async t=>{
    const f=await islands(t);
    await f.home(0);await f.home(1);
    await f.arrive();
    const [a,b,c]=f.ids;
    const card=(data,id)=>data.people.find(p=>p.id===id);
    await f.visit(2,'friend',a,{status:403});
    await f.visit(2,'buddy',a,{near:[0],status:403});
    await f.open();await f.tour();
    assert.equal(card(await f.visit(2,'friend',a),a).friend,'sent');
    assert.equal(card(await f.visit(0),c).friend,'received');
    assert.equal(card(await f.visit(0,'friend',c),c).friend,'yes');
    assert.equal(card(await f.visit(2,'buddy',a),a).buddy,'sent');
    assert.equal(card(await f.visit(0),c).buddy,'received');
    assert.equal(card(await f.visit(0,'buddy',c),c).buddy,'yes');
    await f.visit(2,'leave');
    assert.deepEqual((await f.visit(1)).host.guests,[]);
    await f.restart();
    await f.arrive();
    assert.deepEqual(f.ids,[a,b,c]);
    const host=await f.visit(0);
    assert.equal(host.host.open,false);
    assert.deepEqual(card(host,c),{id:c,name:'同名',friend:'yes',buddy:'yes',invited:false,near:false,playerId:''});
    await f.visit(0,'open',undefined,{value:1,raw:{channel:undefined},status:403});
    const yard=await f.visit(2,'open',undefined,{value:2});
    assert.deepEqual(yard.host,{mine:true,other:false,open:true,yard:2,lights:0,guests:[]});
    await f.visit(2,'invite',b,{near:[1],status:403});
    await f.visit(2,'invite',a);
    assert.deepEqual((await f.visit(0,'accept',c)).away,
        {id:c,name:'同名',days:0,done:0,decor:[-1,2,-1,-1],cheer:-1,yard:2});
    await f.visit(0,'cheer',undefined,{value:2});
    assert.equal((await f.visit(2)).host.lights,0);
    await f.visit(2,'close');
    assert.equal((await f.visit(0)).away,null);
    assert.deepEqual((await f.home(0)).decor,[-1,-1,-1,-1]);
    const unpaired=card(await f.visit(2,'unbuddy',a),a);
    assert.equal(unpaired.buddy,'none');
    assert.equal(unpaired.friend,'yes');
    await f.visit(0,'remove',c);
    assert.equal(card(await f.visit(2),a),undefined);
    await f.visit(2,'friend',b,{near:[1]});
    await f.visit(1,'remove',c);
    assert.equal(card(await f.visit(2),b),undefined);
});

test('来访灯按共同家园、来宾及北京日期记一次，跨重启和关门保留，解绑清除',async t=>{
    const f=await islands(t);
    await f.home(0);await f.home(1);
    await f.arrive();await f.open();await f.tour();
    await f.visit(2,'cheer',undefined,{value:2});
    await f.restart();
    await f.arrive();await f.open();await f.tour();
    await f.visit(2,'cheer',undefined,{value:1});
    assert.equal((await f.visit(0)).host.lights,1);
    await f.enter(3);
    const fourth=(await f.visit(1,'poll',undefined,{near:[3]})).people.find(p=>p.near).id;
    await f.visit(1,'invite',fourth,{near:[3]});
    await f.visit(3,'accept',f.ids[1]);
    await f.visit(3,'cheer',undefined,{value:0});
    assert.equal((await f.visit(1)).host.lights,2);
    f.advance(dayMs);
    await f.open();await f.tour();
    await f.visit(2,'cheer',undefined,{value:0});
    assert.equal((await f.visit(1,'close')).host.lights,3);
    await f.call(0,{action:'unlink'});
    const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'),{readOnly:true});
    try {
        assert.equal(db.prepare('SELECT count(*) AS n FROM island_lights').get().n,0);
        assert.equal(db.prepare('SELECT count(*) AS n FROM island_today').get().n,0);
    } finally { db.close(); }
});

test('删除岛友撤销回礼请帖，建立新家园时旧小院自动收回，原家园和其他岛友不受影响',async t=>{
    const f=await islands(t);
    await f.home(0);await f.home(1);
    await f.arrive();
    const [a,b,c]=f.ids;
    await f.visit(2,'friend',a,{near:[0]});
    await f.visit(0,'friend',c);
    await f.visit(2,'friend',b,{near:[1]});
    await f.visit(1,'friend',c);
    await f.visit(2,'open',undefined,{value:0});
    await f.visit(2,'invite',a);
    await f.visit(0,'remove',c);
    await f.visit(0,'accept',c,{status:409});
    await f.visit(2,'invite',b);
    assert.equal((await f.visit(1,'accept',c)).away.yard,0);
    const channel=opaque(32);
    await f.exchange(2,{channel,action:'home'});
    await f.exchange(3,{channel,action:'home'});
    assert.equal((await f.visit(1)).away,null);
    await f.visit(2,'open',undefined,{value:1,status:403});
    assert.equal((await f.visit(1)).people.find(p=>p.id===c).friend,'yes');
    assert.equal((await f.home(0)).seat,1);
    await f.call(2,{action:'unlink',channel});
    assert.equal((await f.visit(2,'open',undefined,{value:1})).host.yard,1);
});

async function festival(t) {
    const f=await islands(t);
    await f.home(0);await f.home(1);
    await f.arrive();
    await f.open();await f.tour();
    async function fourth() {
        await f.enter(3);
        const near=await f.visit(1,'poll',undefined,{near:[3]});
        f.ids[3]=near.people.find(p=>p.near).id;
        await f.visit(1,'invite',f.ids[3],{near:[3]});
        await f.visit(3,'accept',f.ids[1]);
    }
    function act(i,kind,id,more={},status=200) {
        return f.visit(i,kind,undefined,{raw:{op:{kind,party:id,...more}},status});
    }
    function photo(i,kind,photo,more={},status=200) {
        return f.visit(i,kind,undefined,{raw:{op:{kind,photo,...more}},status});
    }
    function squad(i,kind,squad,more={},status=200) {
        return f.visit(i,kind,undefined,{raw:{op:{kind,squad,...more}},status});
    }
    return {...f,act,fourth,photo,squad};
}

async function winParty(f,order,{looks=[],beforeFinal}={}) {
    const {party}=await f.act(order[0],'party',undefined,{look:looks[order[0]]});
    const {id}=party,n=order.length;
    assert.equal(party.phase,'lobby');
    assert.equal(party.me,0);
    assert.equal(party.round,0);
    assert.deepEqual(party.out,[]);
    for (const i of order.slice(1)) await f.act(i,'joinParty',id,{look:looks[i]});
    const started=await f.act(1,'startParty',id);
    assert.deepEqual(started.party.members.map(m=>m.id),order.map(i=>f.ids[i]));
    assert.equal(started.party.members.filter(m=>m.owner).length,2);
    for (const m of started.party.members)
        assert.deepEqual(Object.keys(m).sort(),['id','lit','name','owner','sent','step']);
    for (const round of [1,2]) {
        const outputs=[];
        for (const [index,i] of order.entries()) {
            const view=(await f.visit(i)).party;
            assert.equal(view.phase,'play');
            assert.equal(view.round,round);
            assert.equal(view.me,index);
            assert.equal(view.out.length,round);
            assert.equal(new Set(view.out).size,round);
            assert.ok(view.out.every(x=>[0,1,2].includes(x)));
            assert.deepEqual(view.incoming,[]);
            outputs.push(view.out);
        }
        await f.act(order[0],'pickStar',id,{round,step:0,value:0},409);
        if (round===2) await f.act(order[0],'sendStar',id,{round:1},409);
        for (const i of order) await f.act(i,'sendStar',id,{round});
        await f.act(order[0],'sendStar',id,{round},409);
        for (const [index,i] of order.entries()) {
            const from=(index+n+(round===1?-1:1))%n;
            const code=outputs[from];
            assert.deepEqual((await f.visit(i)).party.incoming,code);
            for (const [step,value] of code.entries()) {
                if (index===0) {
                    await f.act(i,'pickStar',id,{round,step,value:(value+1)%3},409);
                    assert.equal((await f.visit(i)).party.members[index].step,step);
                }
                await f.act(i,'pickStar',id,{round,step,value});
                if (index===0) await f.act(i,'pickStar',id,{round,step,value},409);
            }
        }
    }
    for (const i of order.slice(0,-1)) {
        const view=await f.act(i,'lightStar',id);
        assert.equal(view.party.phase,'light');
        assert.deepEqual(view.party.incoming,[]);
        assert.deepEqual(view.party.out,[]);
        assert.equal(view.record?.wins,started.record?.wins);
    }
    await f.act(order[0],'lightStar',id,{},409);
    await beforeFinal?.(id,order.at(-1));
    const winner=await f.act(order.at(-1),'lightStar',id);
    await f.act(order.at(-1),'lightStar',id,{},409);
    assert.equal(winner.party.phase,'won');
    assert.equal(winner.party.round,2);
    assert.ok(winner.party.members.every(m=>m.lit && m.sent && m.step===2));
    return winner;
}

test('四人庆典按报名顺序正反传递，逐步纠错、全员点亮只记一次，重开自愿重报，三种主题循环',async t=>{
    const f=await festival(t);
    await f.fourth();
    const first=await winParty(f,[1,3,0,2]);
    assert.equal(first.party.theme,0);
    assert.deepEqual(first.record,{wins:1,best:4});
    assert.deepEqual((await f.visit(0)).record,first.record);
    await f.visit(3,'leave');
    assert.equal((await f.visit(0)).party.phase,'won');
    assert.equal((await f.visit(3)).record,undefined);
    const second=await winParty(f,[0,2,1]);
    assert.equal(second.party.theme,1);
    assert.deepEqual(second.record,{wins:2,best:4});
    assert.notEqual(first.party.id,second.party.id);
    const third=await winParty(f,[1,0,2]);
    assert.equal(third.party.theme,2);
    const fourth=(await f.act(1,'party')).party;
    assert.equal(fourth.theme,0);
    assert.equal(fourth.members.length,1);
    await f.act(2,'joinParty',first.party.id,{},409);
    await f.restart();
    await f.arrive();
    const back=await f.visit(0);
    assert.equal(back.party,undefined);
    assert.deepEqual(back.record,{wins:3,best:4});
    await f.call(1,{action:'unlink'});
    const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'),{readOnly:true});
    try { assert.equal(db.prepare('SELECT count(*) AS n FROM island_records').get().n,0); }
    finally { db.close(); }
});

test('两位主人和一位来宾都须主动报名，不能代点、跨场操作、读取他人图案或冒充房主',async t=>{
    const f=await festival(t);
    await f.fourth();
    await f.act(2,'party',undefined,{},403);
    const {id}=(await f.act(0,'party')).party;
    await f.act(0,'joinParty',id,{},409);
    await f.act(1,'joinParty',id);
    await f.act(0,'startParty',id,{},409);
    await f.act(2,'joinParty',id);
    await f.act(2,'startParty',id,{},403);
    await f.act(2,'endParty',id,{},403);
    await f.act(0,'startParty',id);
    const watcher=(await f.visit(3)).party;
    assert.equal(watcher.me,-1);
    assert.deepEqual(watcher.out,[]);
    assert.deepEqual(watcher.incoming,[]);
    await f.act(3,'joinParty',id,{},409);
    await f.act(3,'sendStar',id,{round:1},403);
    await f.act(3,'lightStar',id,{},403);
    await f.act(2,'sendStar',id,{round:1,target:f.ids[0]},400);
    await f.act(2,'pickStar',id,{round:1,step:1,value:1},400);
    await f.act(2,'lightStar',id,{},409);
    await f.act(0,'sendStar',randomBytes(16).toString('hex'),{round:1},409);
    const reset=(await f.act(1,'exitParty',id)).party;
    assert.equal(reset.phase,'lobby');
    assert.notEqual(reset.id,id);
    await f.act(0,'sendStar',id,{round:1},409);
    await f.act(3,'joinParty',reset.id);
    await f.act(0,'startParty',reset.id,{},409);
    await f.act(1,'endParty',reset.id);
    assert.equal((await f.visit(0)).party,undefined);
    const solo=(await f.act(1,'party')).party;
    assert.equal((await f.act(1,'exitParty',solo.id)).party,undefined);
});

test('离岛、断线、主人回访触发重新报名，关门清场，小院不能接管原庆典',async t=>{
    const f=await festival(t);
    await f.visit(2,'friend',f.ids[0]);
    await f.visit(0,'friend',f.ids[2]);
    const {id}=(await f.act(0,'party')).party;
    await f.act(1,'joinParty',id);
    await f.act(2,'joinParty',id);
    await f.act(0,'startParty',id);
    await f.visit(2,'leave');
    const left=(await f.visit(1)).party;
    assert.equal(left.phase,'lobby');
    assert.equal(left.members.length,2);
    await f.tour();
    await f.act(2,'joinParty',left.id);
    await f.act(0,'startParty',left.id);
    await f.connections[2].leave();
    await f.enter(2);
    const lost=(await f.visit(0)).party;
    assert.equal(lost.phase,'lobby');
    assert.notEqual(lost.id,left.id);
    assert.equal(lost.members.length,2);
    await f.visit(2,'leave');
    await f.visit(2,'open',undefined,{value:0});
    await f.act(2,'party',undefined,{},403);
    await f.visit(2,'invite',f.ids[0]);
    assert.equal((await f.visit(0,'accept',f.ids[2])).party,undefined);
    const alone=(await f.visit(1)).party;
    assert.deepEqual(alone.members.map(m=>m.id),[f.ids[1]]);
    await f.act(0,'joinParty',alone.id,{},403);
    await f.visit(1,'close');
    await f.open();
    assert.equal((await f.visit(1)).party,undefined);
});

test('同一账号的不同角色不能在同一庆典占两个位置',async t=>{
    const f=await festival(t);
    f.players[3].username=f.players[2].username;
    f.players[3].bearer=f.players[2].bearer;
    await f.fourth();
    const {id}=(await f.act(0,'party')).party;
    await f.act(2,'joinParty',id);
    await f.act(3,'joinParty',id,{},403);
    const next=(await f.act(2,'exitParty',id)).party;
    const switched=(await f.act(3,'joinParty',next.id)).party;
    assert.deepEqual(switched.members.map(m=>m.id),[f.ids[0],f.ids[3]]);
});

test('两位主人和八位访客可以共同完成十人庆典，未获准入场的人不能报名',async t=>{
    const f=await festival(t);
    for (let i=3;i<=10;i++) {
        await f.enter(i);
        const nearby=await f.visit(0,'poll',undefined,{near:[i]});
        const card=nearby.people.find(p=>p.near);
        await f.visit(0,'invite',card.id,{near:[i],status:i===10?429:200});
        if (i<10) {
            f.ids[i]=card.id;
            await f.visit(i,'accept',f.ids[0]);
        }
    }
    const winner=await winParty(f,[0,2,3,4,1,5,6,7,8,9]);
    assert.deepEqual(winner.record,{wins:1,best:10});
    assert.equal((await f.visit(10)).party,undefined);
    const lobby=(await f.act(0,'party')).party;
    await f.act(10,'joinParty',lobby.id,{},403);
});

test('合影中途写入失败不计胜、不丢最后一次点亮，恢复后可重试且只入册一次',async t=>{
    const f=await festival(t);
    const winner=await winParty(f,[1,0,2],{async beforeFinal(id,last) {
        const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'));
        try {
            db.exec(`CREATE TRIGGER fail_photo BEFORE INSERT ON island_members
                WHEN NEW.position=1 BEGIN SELECT RAISE(ABORT,'test-write-failure'); END`);
            await f.act(last,'lightStar',id,{},503);
            for (const table of ['island_photos','island_members','island_records'])
                assert.equal(db.prepare('SELECT count(*) AS n FROM '+table).get().n,0);
            const view=await f.visit(last);
            assert.equal(view.album,undefined);
            assert.equal(view.record,undefined);
            assert.equal(view.party.phase,'light');
            assert.deepEqual(view.party.members.map(m=>m.lit),[true,true,false]);
            db.exec('DROP TRIGGER fail_photo');
        } finally {db.close();}
    }});
    assert.deepEqual(winner.record,{wins:1,best:3});
    assert.equal(winner.album.total,1);
    assert.equal(winner.album.photo.members.length,3);
});

test('合影只对当场成员开放，按角色存名字与基础形象，旁观者、同账号其他角色无权翻阅',async t=>{
    const f=await festival(t);
    await f.fourth();
    const today=partnerDay(f.now());
    await f.home(0,help(today));await f.home(1,help(today));
    await f.home(0,place(1,2));
    for (const look of [null,{appearance:'kid'},{appearance:'boy',headId:'../head'},
        {appearance:'girl',bodyId:'a'.repeat(49)},{appearance:'boy',url:'private'}])
        await f.act(0,'party',undefined,{look},400);
    const a={appearance:'girl',headId:'head-5',bodyId:'coat_9'};
    const looks=[a,{appearance:'boy',headId:'photo-private',bodyId:'red'}];
    const {album,party}=await winParty(f,[0,2,1],{looks});
    const {photo}=album;
    assert.equal(photo.id,party.id);
    assert.deepEqual([album.total,album.unread,album.due,album.reason,album.today],[1,0,'','',today]);
    assert.deepEqual([photo.day,photo.theme,photo.me,photo.older,photo.newer,photo.retired],[today,0,2,'','',false]);
    assert.deepEqual(photo.home,{days:1,done:3,decor:[-1,2,-1,-1]});
    assert.deepEqual(photo.members.map(m=>m.look),[a,{appearance:'boy'},{appearance:'boy',bodyId:'red'}]);
    assert.ok(photo.members.every(m=>m.reply===0 && !m.arrived && m.sent===-1 && m.received===-1));
    assert.equal((await f.visit(3)).album,undefined);
    f.players[4].username=f.players[2].username;
    f.players[4].bearer=f.players[2].bearer;
    await f.enter(4);
    for (const i of [3,4]) {
        await f.photo(i,'poll',photo.id,{},403);
        await f.photo(i,'gift',photo.id,{target:f.ids[0],value:1},403);
        await f.photo(i,'propose',photo.id,{value:1},403);
        await f.photo(i,'readStars',photo.id,{},403);
    }
    await f.photo(0,'poll','a'.repeat(32),{},403);
    await f.photo(0,'poll',photo.id,{extra:0},400);
    await f.photo(0,'rsvp',photo.id,{value:0},400);
    await f.photo(0,'propose',photo.id,{value:3},400);
    await f.photo(0,'arrive',photo.id,{target:f.ids[1]},400);
    await f.photo(0,'gift',photo.id,{target:f.ids[1],value:1.5},400);
    await f.photo(0,'gift',photo.id,{target:f.ids[0],value:1},403);
    await f.photo(0,'gift',photo.id,{target:f.ids[3],value:1},403);
    await f.home(0,place(1,0,2));
    await f.visit(2,'poll',undefined,{raw:{name:'后来改名'}});
    f.advance(week*52);await f.restart();
    await f.enter(1);
    assert.deepEqual((await f.visit(1)).album.photo,photo);
    const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'),{readOnly:true});
    try {
        const roster=db.prepare('SELECT * FROM island_members').all();
        assert.equal(roster.length,3);
        assert.doesNotMatch(JSON.stringify(roster),/photo-private|connection|account|playerId|roleId|username|code/);
    } finally {db.close();}
});

test('按个人参赛顺序翻页，赠星可回赠但每场每方向一次，只标记当前照片自己的来星',async t=>{
    const f=await festival(t);
    await f.fourth();
    const one=(await winParty(f,[0,1,2,3])).party.id;
    const two=(await winParty(f,[0,1,2])).party.id;
    assert.equal((await f.visit(3)).album.total,1);
    assert.equal((await f.visit(3)).album.photo.newer,'');
    await f.photo(3,'poll',two,{},403);
    const old=(await f.photo(2,'poll',one)).album;
    assert.deepEqual([old.total,old.photo.id,old.photo.older,old.photo.newer],[2,one,'',two]);
    const target=f.ids[0];
    const sent=(await f.photo(2,'gift',one,{target,value:0})).album;
    assert.equal(sent.photo.members[0].sent,0);
    await f.photo(2,'gift',one,{target,value:2},409);
    await f.photo(2,'gift',two,{target,value:1});
    await f.photo(1,'gift',one,{target,value:2});
    const fresh=(await f.visit(0)).album;
    assert.deepEqual([fresh.unread,fresh.reason,fresh.due,fresh.photo.older,fresh.photo.unread],
        [3,'stars',two,one,1]);
    assert.equal(fresh.unreadPhoto,two);
    const response=(await f.photo(0,'gift',one,{target:f.ids[2],value:1})).album;
    assert.equal(response.photo.unread,2);
    assert.equal(response.photo.members[2].received,0);
    assert.equal(response.photo.members[2].sent,1);
    assert.equal(response.photo.members[1].received,2);
    const observer=(await f.visit(3)).album.photo;
    assert.ok(observer.members.every(m=>m.sent===-1 && m.received===-1));
    await f.photo(3,'readStars',one);
    const current=(await f.photo(0,'readStars',two)).album;
    assert.deepEqual([current.unread,current.due,current.photo.unread],[2,one,0]);
    assert.equal(current.unreadPhoto,one);
    await f.restart();await f.arrive();
    assert.equal((await f.visit(2)).album.unread,1);
    const read=(await f.photo(0,'readStars',one)).album;
    assert.deepEqual([read.unread,read.due,read.reason,read.photo.members[1].received],[0,'','',2]);
    assert.equal(Object.hasOwn(read,'unreadPhoto'),false);
    await f.photo(0,'gift',one,{target:f.ids[2],value:1},409);
    assert.equal((await f.photo(2,'readStars',one)).album.unread,0);
});

test('四人跨北京零点重聚，原主人须对同一张照片开门，来宾主动报到入场，再玩一轮',async t=>{
    const f=await festival(t);
    await f.visit(0,'close');
    const tomorrow=partnerDay(f.now())+1;
    f.advance(tomorrow*86400000-8*3600000-f.now()-1000);
    await f.open();await f.tour();await f.fourth();
    const order=[1,3,0,2];
    const first=await winParty(f,order),id=first.party.id;
    await f.photo(0,'rsvp',id,{value:1},409);
    const proposed=(await f.photo(2,'propose',id,{value:0})).album;
    assert.deepEqual(proposed.photo.plan,{by:f.ids[2],day:tomorrow,slot:0});
    assert.equal(proposed.reason,'tomorrow');
    assert.equal((await f.visit(0)).album.reason,'pending');
    await f.photo(1,'propose',id,{value:1},409);
    await f.photo(1,'rsvp',id,{value:1,target:f.ids[0]},400);
    for (const i of [0,1]) await f.photo(i,'rsvp',id,{value:1});
    const declined=(await f.photo(3,'rsvp',id,{value:2})).album;
    assert.equal(declined.reason,'');
    await f.photo(2,'arrive',id,{},409);
    const guest=f.ids[3];
    // Simulate upgrading an existing album database before the agreed day.
    f.uninstall();
    const legacy=new DatabaseSync(join(f.directory,'partner-mail.sqlite'));
    try {legacy.exec('DROP TABLE island_reunions');} finally {legacy.close();}
    f.advance(1000);await f.restart();await f.arrive();await f.enter(3);
    f.ids[3]=guest;
    assert.equal((await f.visit(2)).album.today,tomorrow);
    assert.equal((await f.visit(2)).album.reason,'today');
    await f.photo(2,'reunite',id,{},409);
    await f.photo(3,'arrive',id,{},409);
    await f.photo(3,'rsvp',id,{value:1});
    for (const i of order) await f.photo(i,'arrive',id);
    await f.visit(0,'poll',undefined,{raw:{channel:undefined,op:{kind:'reunite',photo:id}},status:403});
    await f.open();
    await f.photo(2,'reunite',id,{},409);
    const half=await f.photo(0,'reunite',id);
    assert.equal(half.album.photo.mineOpen,true);
    assert.equal(half.album.photo.bothOpen,false);
    await f.photo(2,'reunite',id,{},409);
    assert.equal((await f.photo(1,'reunite',id)).album.photo.bothOpen,true);
    const withdrawn=(await f.photo(1,'rsvp',id,{value:2})).album.photo;
    assert.equal(withdrawn.members[withdrawn.me].arrived,false);
    assert.equal(withdrawn.mineOpen,false);
    assert.equal(withdrawn.bothOpen,false);
    await f.photo(1,'reunite',id,{},409);
    await f.photo(2,'reunite',id,{},409);
    await f.photo(1,'rsvp',id,{value:1});
    await f.photo(1,'reunite',id,{},409);
    await f.photo(1,'arrive',id);
    await f.photo(2,'reunite',id,{},409);
    assert.equal((await f.photo(1,'reunite',id)).album.photo.bothOpen,true);
    const back=await f.photo(2,'reunite',id);
    assert.equal(back.away.id,f.ids[0]);
    assert.equal(back.album.photo.mineOpen,false);
    assert.ok(back.album.photo.members.every(m=>m.arrived));
    await f.photo(2,'reunite',id);
    await f.photo(3,'reunite',id);
    assert.equal((await f.visit(1)).host.guests.length,2);
    const second=await winParty(f,[0,2,3,1]);
    assert.deepEqual(second.record,{wins:2,best:4});
    assert.equal(second.album.photo.older,id);
    assert.equal(second.album.photo.day,tomorrow);
    assert.equal(second.album.photo.reunion,true);
    assert.equal(second.album.photo.fulfilled,undefined);
    assert.equal(second.album.due,'');
    assert.equal(second.album.reason,'');
    for (const i of order) {
        const review=await f.photo(i,'poll',id);
        assert.equal(review.album.photo.fulfilled,true);
        assert.equal(review.album.photo.reunion,undefined);
        assert.deepEqual(review.album.photo.plan,proposed.photo.plan);
        assert.equal(review.album.photo.mineOpen,false);
        assert.equal(review.album.photo.bothOpen,false);
        assert.equal(review.album.due,'');
        if (i<2) assert.equal(review.host.guests.length,2);
        else assert.ok(review.away);
        await f.photo(i,'reunite',id,{},409);
    }
    await f.photo(1,'rsvp',id,{value:2},409);
    await f.photo(3,'arrive',id,{},409);
    await f.photo(0,'propose',id,{value:2},409);
    await f.visit(1,'close');
    assert.equal((await f.visit(3)).away,null);
    assert.equal((await f.photo(0,'poll',id)).album.photo.mineOpen,false);
    await f.open();
    await f.photo(3,'reunite',id,{},409);
    await f.restart();await f.arrive();
    assert.equal((await f.visit(2)).album.photo.reunion,true);
    assert.equal((await f.photo(2,'poll',id)).album.photo.fulfilled,true);
    f.advance(86400000);
    const next=(await f.photo(1,'propose',id,{value:2})).album;
    assert.equal(next.photo.fulfilled,undefined);
    assert.equal(next.photo.plan.day,tomorrow+2);
    assert.equal(next.reason,'tomorrow');
    assert.equal((await f.visit(0)).album.photo.reunion,true);
});

test('重聚至少三人报到并共同获胜，新面孔不能顶替缺席者，成功后再玩不重复奖励',async t=>{
    const f=await festival(t);
    const first=await winParty(f,[0,1,2]),id=first.party.id;
    assert.equal(first.album.photo.reunion,undefined);
    await f.photo(0,'propose',id,{value:1});
    for (const i of [1,2]) await f.photo(i,'rsvp',id,{value:1});
    f.advance(86400000);
    for (const i of [0,1]) {
        await f.photo(i,'arrive',id);
        await f.photo(i,'reunite',id);
    }
    await f.tour();
    const twoArrived=await winParty(f,[1,2,0]);
    assert.equal(twoArrived.album.photo.reunion,undefined);
    assert.equal(twoArrived.album.due,id);
    await f.photo(2,'arrive',id);
    await f.fourth();
    const missing=await winParty(f,[1,3,0]);
    assert.equal(missing.album.photo.reunion,undefined);
    assert.equal(missing.album.due,id);
    assert.equal((await f.photo(2,'poll',id)).album.photo.fulfilled,undefined);
    f.advance(60000);
    const together=await winParty(f,[0,2,1,3],{async beforeFinal(party,last) {
        const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'));
        try {
            db.exec(`CREATE TRIGGER fail_award BEFORE INSERT ON island_reunions
                BEGIN SELECT RAISE(ABORT,'test-award-failure'); END`);
            await f.act(last,'lightStar',party,{},503);
            const waiting=await f.photo(0,'poll',id);
            assert.equal(waiting.album.photo.fulfilled,undefined);
            assert.equal(waiting.album.photo.bothOpen,true);
            assert.equal(waiting.album.due,id);
            assert.equal(waiting.album.total,3);
            assert.equal(waiting.record.wins,3);
            db.exec('DROP TRIGGER fail_award');
        } finally {db.close();}
    }});
    assert.equal(together.album.photo.reunion,true);
    assert.equal((await f.photo(0,'poll',id)).album.photo.fulfilled,true);
    assert.equal((await f.visit(1)).album.due,'');
    const extra=await winParty(f,[0,2,1]);
    assert.equal(extra.album.photo.reunion,undefined);
    assert.equal((await f.photo(0,'poll',together.party.id)).album.photo.reunion,true);
});

test('不同合影不能拼凑接待授权，重启、超时、过期与解绑后禁止重入，收藏与互赠仍保留',async t=>{
    const f=await festival(t);
    const a=(await winParty(f,[1,2,0])).party.id;
    const b=(await winParty(f,[0,1,2])).party.id;
    for (const id of [a,b]) {
        await f.photo(0,'propose',id,{value:2});
        await f.photo(1,'rsvp',id,{value:1});
    }
    await f.photo(2,'rsvp',a,{value:1});
    assert.equal((await f.visit(2)).album.reason,'pending');
    await f.photo(0,'gift',b,{target:f.ids[2],value:1});
    assert.equal((await f.visit(2)).album.reason,'stars');
    f.advance(86400000);
    const both=(await f.photo(2,'poll',a)).album;
    assert.deepEqual([both.reason,both.due,both.unreadPhoto,both.photo.unread],['today',a,b,0]);
    const stars=(await f.photo(2,'poll',both.unreadPhoto)).album;
    assert.deepEqual([stars.photo.id,stars.photo.unread,stars.reason,stars.due],[b,1,'today',a]);
    await f.photo(2,'arrive',a);
    for (const i of [0,1]) for (const id of [a,b]) await f.photo(i,'arrive',id);
    await f.photo(0,'reunite',a);await f.photo(1,'reunite',b);
    await f.photo(2,'reunite',a,{},409);
    await f.photo(1,'reunite',a);
    await f.restart();await f.arrive();
    await f.photo(2,'reunite',a,{},409);
    await f.photo(0,'reunite',a);await f.photo(1,'reunite',a);
    await f.connections[1].leave();await f.enter(1);
    await f.photo(2,'reunite',a,{},409);
    await f.photo(1,'reunite',a);
    assert.ok((await f.photo(2,'reunite',a)).away);
    f.advance(30*60000);
    assert.equal((await f.visit(2)).away,null);
    await f.photo(2,'reunite',a,{},409);
    f.advance(86400000);
    await f.photo(2,'rsvp',a,{value:1},409);
    const renewed=(await f.photo(2,'propose',a,{value:0})).album.photo;
    assert.ok(renewed.members.every(m=>!m.arrived && m.reply===(m.id===f.ids[2]?1:0)));
    await f.call(0,{action:'unlink'});
    const after=(await f.photo(2,'poll',a)).album;
    assert.equal(after.photo.retired,true);
    assert.equal(after.reason,'stars');
    assert.equal(after.due,b);
    await f.photo(2,'reunite',a,{},403);
    await f.photo(2,'propose',b,{value:1},403);
    await f.photo(2,'gift',a,{target:f.ids[0],value:0});
    const owner=await f.visit(0,'poll',undefined,{raw:{channel:undefined,op:{kind:'poll',photo:a}}});
    assert.equal(owner.album.unread,1);
    assert.equal(owner.album.total,2);
    assert.deepEqual(owner.album.photo.home,renewed.home);
});

test('固定小队只可邀请合影成员，邀请按顺序回应、补邀限四人、过期释放名额',async t=>{
    const f=await festival(t);
    await f.fourth();
    const a=(await winParty(f,[0,2,1])).party.id;
    const b=(await winParty(f,[1,3,0,2])).party.id;
    const [c0,c1,c2,c3]=f.ids;
    const form=(i,photo,targets,status=200)=>f.photo(i,'formSquad',photo,{targets,value:2},status);
    for (const targets of [[c1],[c1,c1],[c1,c2,c3,c0],[c1,'not-a-card']])
        await form(0,a,targets,400);
    await form(0,a,[c1,c3],403);
    await form(0,a,[c0,c1],403);
    await form(3,a,[c1,c2],403);
    assert.equal((await f.visit(1)).squad,undefined);
    const first=(await form(0,a,[c1,c2])).squad;
    assert.match(first.id,/^[a-f0-9]{32}$/);
    assert.equal(first.photo,a);
    assert.deepEqual(first.members.map(m=>m.joined),[true,false,false]);
    assert.equal((await f.visit(3)).squad,undefined);
    await f.squad(3,'joinSquad',first.id,{},403);
    await form(0,b,[c1,c2],409);
    await f.squad(1,'joinSquad',first.id,{target:c2},400);
    await f.squad(1,'leaveSquad',first.id,{},409);
    await f.squad(0,'declineSquad',first.id,{},409);
    const second=(await form(3,b,[c1,c2])).squad;
    assert.equal((await f.visit(1)).squad.id,first.id);
    assert.equal((await f.squad(1,'declineSquad',first.id)).squad.id,second.id);
    assert.equal((await f.visit(0)).squad,undefined);
    for (const i of [1,2]) await f.squad(i,'joinSquad',second.id);
    await form(0,a,[c1,c2],409);
    await f.squad(3,'inviteSquad',second.id,{photo:a,target:c0},403);
    const invite=await f.squad(1,'inviteSquad',second.id,{photo:a,target:c0});
    assert.equal(invite.album.photo.id,a);
    assert.equal(invite.squad.members.length,4);
    assert.equal((await f.visit(0)).squad.photo,a);
    await f.squad(1,'inviteSquad',second.id,{photo:a,target:c0},409);
    f.advance(week-1);await f.restart();await f.arrive();
    assert.equal((await f.visit(0)).squad.id,second.id);
    f.advance(1);
    assert.equal((await f.visit(0)).squad,undefined);
    await f.squad(0,'joinSquad',second.id,{},403);
    assert.equal((await f.visit(1)).squad.members.length,3);
    await f.squad(2,'inviteSquad',second.id,{photo:a,target:c0});
    await f.squad(0,'joinSquad',second.id);
    await f.squad(0,'leaveSquad',second.id);
    await f.squad(1,'leaveSquad',second.id);
    assert.equal((await f.visit(2)).squad.members.length,2);
    await f.squad(2,'leaveSquad',second.id);
    await f.enter(3);
    assert.equal((await f.visit(3)).squad,undefined);
});

async function fixedSquad(t) {
    const f=await festival(t);
    await f.fourth();
    const photo=(await winParty(f,[1,3,0,2])).party.id;
    const {squad}=await f.photo(0,'formSquad',photo,{targets:f.ids.slice(1),value:0});
    const {id}=squad;
    const post=(i,value,status=200,day=partnerDay(f.now()))=>f.squad(i,'wishSquad',id,{day,value},status);
    const answer=(i,to,value,status=200)=>f.squad(i,'answerSquad',id,{day:partnerDay(f.now()),target:f.ids[to],value},status);
    async function light() {
        await post(0,0);
        await answer(1,0,0);await answer(2,0,0);
        await post(1,24);await post(2,7);
        return (await answer(0,1,24)).squad;
    }
    return {...f,id,sourcePhoto:photo,post,answer,light};
}

test('心愿异步接力允许先答后发，受邀者看不到任务；三人点亮后第四人可补，退队重进不重复获益',async t=>{
    const f=await fixedSquad(t);
    const {id}=f,day=partnerDay(f.now());
    await f.post(0,0,409);
    await f.squad(1,'joinSquad',id);
    await f.post(1,0,409);
    await f.squad(2,'joinSquad',id);
    await f.post(0,25,400);
    await f.post(0,0,409,day-1);
    await f.post(3,0,403);
    await f.answer(2,2,0,403);
    await f.answer(2,3,0,403);
    await f.answer(2,1,0,409);
    const results=await Promise.all([0,0].map(()=>f.request(0,{action:'visit',name:'同名',nearby:[],
        op:{kind:'wishSquad',day,value:0,squad:id}})));
    assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
    await Promise.all(results.map(r=>r.json()));
    await f.connections[0].leave();
    await f.answer(1,0,1,409);
    await f.answer(1,0,0);
    await f.answer(1,0,0,409);
    await f.post(1,24);
    const hidden=(await f.visit(3)).squad;
    assert.ok(hidden.members.every(m=>m.wish===-1 && !m.answered));
    assert.equal(hidden.members[hidden.me].joined,false);
    await f.restart();
    await f.enter(2);
    const waiting=(await f.visit(2)).squad;
    assert.equal(waiting.xp,3);
    assert.equal(waiting.members[0].wish,0);
    assert.equal(waiting.members[1].answered,f.ids[0]);
    await f.answer(2,0,0);
    assert.equal((await f.post(2,7)).squad.days,0);
    await f.enter(0);
    const lit=(await f.answer(0,1,24)).squad;
    assert.equal(lit.days,1<<(day-lit.week));
    assert.equal(lit.xp,6);
    await f.enter(3);
    await f.squad(3,'joinSquad',id);
    await f.post(3,13);
    const fourth=(await f.answer(3,0,0)).squad;
    assert.equal(fourth.xp,8);
    assert.equal(fourth.days,lit.days);
    assert.equal((await f.squad(3,'leaveSquad',id)).squad,undefined);
    assert.equal((await f.visit(2)).squad.xp,8);
    await f.squad(0,'inviteSquad',id,{target:f.ids[3],photo:f.sourcePhoto});
    assert.ok((await f.visit(3)).squad.members.every(m=>m.wish===-1 && !m.answered));
    const rejoined=(await f.squad(3,'joinSquad',id)).squad;
    assert.equal(Object.hasOwn(rejoined,'used'),false);
    assert.equal(rejoined.members[rejoined.me].wish,13);
    assert.equal(rejoined.members[rejoined.me].answered,f.ids[0]);
    await f.post(3,13,409);await f.answer(3,1,24,409);
    assert.equal((await f.visit(3)).squad.xp,8);
});

test('小队挑战以北京周一换图，非连续三天领一次徽章，跨多周和重启保留累计成长',async t=>{
    const f=await fixedSquad(t),day=86400000;
    for (const i of [1,2]) await f.squad(i,'joinSquad',f.id);
    const today=partnerDay(f.now()),monday=today-(today+3)%7+7;
    f.advance(monday*day-8*3600000-f.now()-1);
    assert.equal((await f.light()).days,64);
    f.advance(1);
    const fresh=(await f.visit(0)).squad;
    assert.deepEqual([fresh.week,fresh.today,fresh.days,fresh.xp],[monday,monday,0,6]);
    assert.ok(fresh.members.every(m=>m.wish===-1 && !m.answered));
    await f.post(0,7,409,monday-1);
    assert.equal((await f.light()).days,1);
    f.advance(2*day);
    assert.deepEqual((await f.light()).awards,[0,0,0]);
    f.advance(3*day);
    const awards=[0,0,0],theme=((monday+3)/7)%3;
    awards[theme]++;
    const awarded=await f.light();
    assert.deepEqual(awarded.awards,awards);
    assert.equal(awarded.days,37);
    f.advance(day);
    const fourth=await f.light();
    assert.equal(fourth.days,101);
    assert.deepEqual(fourth.awards,awards);
    f.advance(22*day);await f.restart();await f.arrive();
    const returned=(await f.visit(1)).squad;
    assert.deepEqual([returned.week,returned.days,returned.xp],[monday+28,0,30]);
    assert.deepEqual(returned.awards,awards);
    await f.light();f.advance(day);await f.light();f.advance(day);
    awards[(theme+1)%3]++;
    const next=await f.light();
    assert.deepEqual(next.awards,awards);
    assert.equal(next.xp,48);
});

test('补邀不能由同账号的两个角色占席，换队换角色不能重复获取当天心愿成长值',async t=>{
    const f=await fixedSquad(t);
    await f.squad(3,'declineSquad',f.id);
    for (const i of [1,2]) await f.squad(i,'joinSquad',f.id);
    await f.post(2,11);
    await f.answer(1,2,11);
    f.players[4].username=f.players[2].username;
    f.players[4].bearer=f.players[2].bearer;
    await f.enter(4);
    const near=await f.visit(0,'poll',undefined,{near:[4]});
    f.ids[4]=near.people.find(p=>p.near).id;
    await f.visit(0,'invite',f.ids[4],{near:[4]});
    await f.visit(4,'accept',f.ids[0]);
    const photo=(await winParty(f,[0,1,4])).party.id;
    await f.squad(0,'inviteSquad',f.id,{photo,target:f.ids[4]});
    await f.squad(4,'joinSquad',f.id,{},409);
    assert.equal((await f.visit(4)).squad.members.filter(m=>m.joined).length,3);
    await f.squad(4,'declineSquad',f.id);
    for (const i of [2,1,0]) await f.squad(i,'leaveSquad',f.id);
    const other=(await f.photo(4,'formSquad',photo,{targets:[f.ids[0],f.ids[1]],value:1})).squad;
    assert.equal(other.used,1);
    assert.equal(Object.hasOwn((await f.visit(1)).squad,'used'),false);
    for (const i of [0,1]) await f.squad(i,'joinSquad',other.id);
    await f.squad(4,'wishSquad',other.id,{day:other.today,value:19},409);
    assert.equal((await f.visit(4)).squad.xp,0);
    assert.equal(Object.hasOwn((await f.visit(0)).squad,'used'),false);
    assert.equal((await f.visit(1)).squad.used,2);
    const {today:day}=other;
    await f.squad(1,'answerSquad',other.id,{day,target:f.ids[0],value:10},409);
    await f.squad(0,'wishSquad',other.id,{day,value:10});
    const sent=(await f.squad(1,'wishSquad',other.id,{day,value:5})).squad;
    assert.equal(sent.used,2);
    const answered=(await f.squad(4,'answerSquad',other.id,{day,target:f.ids[0],value:10})).squad;
    assert.equal(answered.used,1);
    assert.equal(answered.members[answered.me].answered,f.ids[0]);
    assert.equal(answered.xp,3);
    assert.equal(answered.days,0);
    for (const i of [0,1,4]) await f.squad(i,'leaveSquad',other.id);
    const last=(await f.photo(4,'formSquad',photo,{targets:[f.ids[0],f.ids[1]],value:2})).squad;
    assert.equal(last.used,3);
    for (const i of [0,1]) await f.squad(i,'joinSquad',last.id);
    await f.restart();await f.enter(4);
    assert.equal((await f.visit(4)).squad.used,3);
    f.advance(86400000);
    const next=await f.squad(4,'wishSquad',last.id,{day:day+1,value:19});
    assert.equal(Object.hasOwn(next.squad,'used'),false);
    assert.equal(next.squad.xp,1);
});

test('只有已入队成员能撤回本队待确认邀请，不能移除已答应或离线的队员',async t=>{
    const f=await fixedSquad(t);
    const release=(i,to,status=200)=>f.squad(i,'releaseSquad',f.id,{target:f.ids[to]},status);
    await f.squad(0,'releaseSquad',f.id,{},400);
    await f.squad(0,'releaseSquad',f.id,{target:f.ids[1],value:0},400);
    await release(0,0,403);
    await release(1,2,403);
    assert.equal((await release(0,3)).squad.members.length,3);
    assert.equal((await f.visit(3)).squad,undefined);
    await release(3,2,403);
    await f.squad(1,'joinSquad',f.id);
    await release(0,1,409);
    const two=await release(1,2);
    assert.deepEqual(two.squad.members.map(m=>m.id),f.ids.slice(0,2));
    await release(1,2,409);
    await f.squad(2,'joinSquad',f.id,{},403);
    await f.squad(0,'inviteSquad',f.id,{photo:f.sourcePhoto,target:f.ids[3]});
    await f.squad(3,'joinSquad',f.id);
    await f.connections[3].leave();
    await release(1,3,409);
    await f.enter(3);
    assert.ok((await f.visit(3)).squad.members.every(m=>m.joined));
    for (const i of [3,1]) await f.squad(i,'leaveSquad',f.id);
    const draft=(await f.photo(0,'formSquad',f.sourcePhoto,{targets:f.ids.slice(1,3),value:1})).squad;
    assert.equal((await f.squad(0,'releaseSquad',draft.id,{target:f.ids[2]})).squad,undefined);
    assert.equal((await f.visit(1)).squad,undefined);
});

test('有成长的小队只剩最后一人仍保留，原队重进恢复输入，撤回和过期不解散',async t=>{
    const f=await fixedSquad(t);
    for (const i of [1,2]) await f.squad(i,'joinSquad',f.id);
    const lit=await f.light();
    for (const i of [0,2]) await f.squad(i,'leaveSquad',f.id);
    const only=(await f.squad(1,'releaseSquad',f.id,{target:f.ids[3]})).squad;
    assert.deepEqual([only.members.length,only.xp,only.days,only.me],[1,6,lit.days,0]);
    await f.restart();await f.arrive();
    const invite=i=>f.squad(1,'inviteSquad',f.id,{photo:f.sourcePhoto,target:f.ids[i]});
    await invite(0);
    const back=(await f.squad(0,'joinSquad',f.id)).squad;
    assert.deepEqual([back.members[back.me].wish,back.members[back.me].answered],[0,f.ids[1]]);
    assert.equal(Object.hasOwn(back,'used'),false);
    await f.squad(0,'leaveSquad',f.id);
    await invite(2);
    f.advance(week);
    const kept=(await f.visit(1)).squad;
    assert.deepEqual([kept.members.length,kept.xp,kept.days],[1,6,0]);
    assert.equal((await f.squad(1,'leaveSquad',f.id)).squad,undefined);
    const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'),{readOnly:true});
    try {assert.equal(db.prepare('SELECT 1 FROM island_squads WHERE id=?').get(f.id),undefined);}
    finally {db.close();}
});

test('隔夜心愿在北京零点可补，四端并发只收一封，离线回谢和已读仅双方可见，不占今日贡献',async t=>{
    const f=await fixedSquad(t);
    const {id,ids}=f,day=partnerDay(f.now()),target=ids[3];
    for (const i of [1,2,3]) await f.squad(i,'joinSquad',id);
    await f.light();
    await f.post(3,13);
    const initial=(await f.answer(3,2,7)).squad;
    assert.equal(initial.xp,8);
    assert.equal(initial.letters,undefined);
    const fields={day,target,value:13,tone:0};
    f.advance((day+1)*86400000-8*3600000-f.now()-1);
    await f.squad(0,'letterSquad',id,fields,409);
    await f.connections[3].leave();
    f.advance(1);
    await f.restart();await f.arrive();
    const waiting={day,owner:target,wish:13,writer:'',tone:-1,thanks:-1};
    const next=(await f.visit(1)).squad;
    assert.deepEqual(next.letters,[waiting]);
    assert.ok(next.members.every(m=>m.wish===-1 && !m.answered));
    for (const extra of [{day:1.2},{target:0},{tone:-1},{tone:3},{value:25},{value:'13'},{writer:ids[0]}])
        await f.squad(0,'letterSquad',id,{...fields,...extra},400);
    await f.squad(0,'letterSquad',id,{...fields,value:12},409);
    await f.squad(0,'letterSquad',id,{...fields,target:ids[2],value:7},409);
    const responses=await Promise.all([0,1].map(i=>f.request(i,{action:'visit',name:'同名',nearby:[],
        op:{kind:'letterSquad',squad:id,...fields,tone:i}})));
    const codes=responses.map(r=>r.status);
    assert.deepEqual([...codes].sort(),[200,409]);
    await Promise.all(responses.map(r=>r.json()));
    const writer=codes.indexOf(200),other=1-writer;
    const sent={...waiting,writer:ids[writer],tone:writer};
    const pending=(await f.visit(writer)).squad;
    assert.deepEqual(pending.letters,[sent]);
    assert.equal(pending.xp,next.xp);
    assert.equal(pending.days,next.days);
    assert.deepEqual(pending.awards,next.awards);
    assert.equal((await f.visit(other)).squad.letters,undefined);
    assert.equal((await f.visit(2)).squad.letters,undefined);
    await f.squad(writer,'letterSquad',id,fields,409);
    await f.squad(writer,'readSquad',id,{target,day},409);
    await f.squad(other,'thankSquad',id,{day,target:ids[writer],value:1},409);
    await f.restart();await f.enter(3);
    assert.deepEqual((await f.visit(3)).squad.letters,[sent]);
    const reply={day,target:ids[writer],value:2};
    await f.squad(3,'thankSquad',id,{...reply,value:3},400);
    await f.squad(3,'thankSquad',id,{...reply,target:ids[other]},409);
    const thanked={...sent,thanks:2};
    assert.deepEqual((await f.squad(3,'thankSquad',id,reply)).squad.letters,[thanked]);
    await f.squad(3,'thankSquad',id,{...reply,value:0},409);
    await f.restart();await f.arrive();await f.enter(3);
    assert.deepEqual((await f.visit(writer)).squad.letters,[thanked]);
    await f.squad(other,'readSquad',id,{day,target},409);
    await f.squad(writer,'readSquad',id,{day,target,value:0},400);
    const seen={...thanked,read:true};
    assert.deepEqual((await f.squad(writer,'readSquad',id,{day,target})).squad.letters,[seen]);
    assert.deepEqual((await f.visit(3)).squad.letters,[thanked]);
    assert.deepEqual((await f.visit(writer)).squad.letters,[seen]);
    assert.equal((await f.light()).xp,14);
    await f.post(3,0);
    assert.equal((await f.answer(3,2,7)).squad.xp,16);
});

test('隔夜心愿只对原队友开放，退出、旁观、待确认、今日加入和同账号换角都不能代写',async t=>{
    const f=await fixedSquad(t),{id,ids}=f;
    for (const i of [1,2]) await f.squad(i,'joinSquad',id);
    await f.post(0,0);
    await f.post(2,24);
    await f.answer(1,2,24);
    await f.squad(1,'leaveSquad',id);
    const fields={day:partnerDay(f.now()),target:ids[0],value:0,tone:2};
    f.advance(86400000);
    assert.deepEqual((await f.visit(2)).squad.letters.map(m=>m.owner),[ids[0]]);
    assert.equal((await f.visit(3)).squad.letters,undefined);
    await f.squad(3,'letterSquad',id,fields,403);
    await f.squad(1,'letterSquad',id,fields,403);
    await f.squad(0,'letterSquad',id,fields,403);
    await f.squad(2,'letterSquad',id,{...fields,target:ids[1]},403);
    await f.squad(2,'letterSquad','9'.repeat(32),fields,403);
    f.players[4].username=f.players[2].username;
    f.players[4].bearer=f.players[2].bearer;
    await f.enter(4);
    await f.squad(4,'letterSquad',id,fields,403);
    assert.equal((await f.squad(3,'joinSquad',id)).squad.letters,undefined);
    await f.squad(3,'letterSquad',id,fields,403);
    await f.squad(2,'letterSquad',id,fields);
    const original=(await f.visit(0)).squad.letters;
    assert.equal(original[0].writer,ids[2]);
    await f.squad(2,'leaveSquad',id);
    assert.equal((await f.visit(0)).squad.letters,undefined);
    await f.squad(0,'thankSquad',id,{day:fields.day,target:ids[2],value:1},403);
    await f.squad(0,'inviteSquad',id,{target:ids[2],photo:f.sourcePhoto});
    assert.equal((await f.visit(2)).squad.letters,undefined);
    assert.deepEqual((await f.squad(2,'joinSquad',id)).squad.letters,original);
    assert.deepEqual((await f.visit(0)).squad.letters,original);
});

test('隔夜心愿兼容旧库，待回信限次日，逐封收谢，许愿后第七天仍在、第八天清除',async t=>{
    const f=await fixedSquad(t),{id}=f,ids=[...f.ids],day=partnerDay(f.now());
    for (const i of [1,2,3]) await f.squad(i,'joinSquad',id);
    for (const i of [1,2,3]) await f.post(i,i);
    const path=join(f.directory,'partner-mail.sqlite');
    const old=new DatabaseSync(path);
    try {
        old.exec('DROP TABLE squad_letters;ALTER TABLE squad_seats DROP COLUMN joined_day');
    } finally {old.close();}
    f.advance(86400000);await f.restart();await f.arrive();await f.enter(3);
    assert.equal((await f.visit(0)).squad.letters.length,3);
    const write=(i,status)=>f.squad(0,'letterSquad',id,{day,target:ids[i],value:i,tone:0},status);
    for (const i of [1,2]) await write(i);
    f.advance(86400000);
    await write(3,409);
    assert.equal((await f.visit(3)).squad.letters,undefined);
    f.advance(5*86400000);await f.restart();await f.arrive();
    for (const i of [1,2]) await f.squad(i,'thankSquad',id,{day,target:ids[0],value:0});
    await f.squad(0,'readSquad',id,{day,target:ids[1]});
    const saved=(await f.visit(0)).squad;
    assert.equal(saved.letters.length,2);
    assert.equal(saved.letters.find(m=>m.owner===ids[1]).read,true);
    assert.equal(saved.letters.find(m=>m.owner===ids[2]).read,undefined);
    assert.equal(saved.xp,3);
    f.advance(86400000);
    assert.equal((await f.visit(0)).squad.letters,undefined);
    await f.squad(0,'readSquad',id,{day,target:ids[2]},409);
    const db=new DatabaseSync(path,{readOnly:true});
    try {
        assert.equal(db.prepare('SELECT 1 FROM squad_letters LIMIT 1').get(),undefined);
        assert.equal(db.prepare('SELECT 1 FROM squad_tasks LIMIT 1').get(),undefined);
    } finally {db.close();}
});

async function voyagers(t,joinFourth=true) {
    const f=await fixedSquad(t);
    for (const i of joinFourth?[1,2,3]:[1,2]) await f.squad(i,'joinSquad',f.id);
    const day=86400000,today=partnerDay(f.now());
    const monday=today-(today+3)%7+7;
    const go=(days,hours=0,ms=0)=>f.advance((monday+days)*day+(hours-8)*3600000+ms-f.now());
    go(0);
    const view=async i=>(await f.visit(i)).squad.voyage;
    const command=async(i,kind,fields={},status=200)=>{
        const date=partnerDay(f.now());
        const result=await f.squad(i,kind,f.id,{week:date-(date+3)%7,...fields},status);
        return result?.squad.voyage;
    };
    const ready=(i,value=1,status)=>command(i,'readySquad',{value},status);
    async function chargeXP() {
        await f.light();
        f.advance(day);
        assert.equal((await f.light()).xp,12);
    }
    return {...f,go,monday,view,command,ready,chargeXP};
}

test('周末远征可提前相约并撤回，改期要重新同意，重启保留，离队移除确认',async t=>{
    const f=await voyagers(t,false);
    const book=(i,value,status)=>f.command(i,'planSquad',{value},status);
    const vote=(i,slot,value=1,status)=>f.command(i,'rsvpSquad',{slot,value},status);
    const [a,b,c]=f.ids;
    assert.equal(await f.view(3),undefined);
    await book(3,0,403);
    await f.command(0,'planSquad',{week:f.monday+1,value:1},400);
    await f.command(0,'planSquad',{week:f.monday-7,value:1},409);
    await f.command(0,'planSquad',{target:c,value:1},400);
    await book(0,4,400);
    const original=await book(0,0);
    assert.deepEqual([original.host,original.slot,original.yes],[a,0,[a]]);
    await vote(0,0,0,403);
    await vote(3,0,1,403);
    await book(1,1,403);
    await book(1,-1,403);
    await vote(1,0);
    await vote(2,0);
    await f.restart();await f.arrive();
    assert.deepEqual((await f.view(2)).yes.sort(),[a,b,c].sort());
    assert.deepEqual((await vote(1,0,0)).yes.sort(),[a,c].sort());
    assert.deepEqual((await book(0,1)).yes,[a]);
    await vote(1,0,1,409);
    await vote(1,1,2,400);
    assert.deepEqual((await book(0,-1)).yes,[]);
    await book(1,0);
    await vote(0,0);
    await vote(2,0);
    await f.squad(2,'leaveSquad',f.id);
    assert.deepEqual((await f.view(0)).yes.sort(),[a,b].sort());
    await f.squad(1,'leaveSquad',f.id);
    // A squad without any growth disbands when left below quorum.
    assert.equal((await f.visit(0)).squad,undefined);
});

test('周末远征按北京周末与 12 点星光开船，半小时后约定过期，候船随连接、日期、退队更新',async t=>{
    const f=await voyagers(t);
    const book=(i,value,status)=>f.command(i,'planSquad',{value},status);
    await f.light();
    await book(0,0);
    f.go(5,15,-1);
    await f.ready(0,1,409);
    await f.light();
    f.advance(1);
    await book(0,0,409);
    await f.ready(1);
    await f.ready(1,0);
    assert.deepEqual((await f.view(0)).ready,[]);
    f.go(5,15,1800000-1);
    assert.equal((await f.view(3)).slot,0);
    await book(1,1,403);
    f.advance(1);
    assert.equal((await f.view(3)).slot,-1);
    await book(1,0,409);
    await book(1,1);
    await f.squad(1,'leaveSquad',f.id);
    assert.equal((await f.view(2)).host,'');
    await f.squad(0,'inviteSquad',f.id,{target:f.ids[1],photo:f.sourcePhoto});
    await f.squad(1,'joinSquad',f.id);
    for (const i of [0,1,2]) await f.ready(i);
    await f.connections[2].leave();
    await f.command(0,'startSquad',{},409);
    await f.enter(2);
    assert.deepEqual((await f.view(2)).ready,[f.ids[0],f.ids[1]]);
    await f.ready(2);
    await f.squad(1,'leaveSquad',f.id);
    assert.deepEqual((await f.view(2)).ready,[f.ids[0],f.ids[2]]);
    f.go(6);
    assert.deepEqual((await f.view(0)).ready,[]);
    for (const i of [3,2,0]) await f.ready(i);
    const run=await f.command(0,'startSquad');
    assert.deepEqual(run.crew,[f.ids[0],f.ids[2],f.ids[3]]);
    f.go(7);
    assert.equal((await f.view(0)).phase,'port');
    await f.ready(0,1,409);
    await f.command(0,'beaconSquad',{run:run.run,week:f.monday},409);
});

// Use the same private per-actor signals as the UI, not a lookup in storage.
async function voyageToCharge(f,players,probe=false) {
    const {ids,command,view}=f;
    const {route}=(await view(players[0])).ship;
    for (const i of [...players].reverse()) await command(i,'readySquad',{value:1,route});
    if (probe && players.length===3) await command(3,'startSquad',{},403);
    const {run,crew}=await command(players[1],'startSquad');
    assert.deepEqual(crew,players.map(i=>ids[i]));
    const relay=await Promise.all(players.map(view));
    const clues=relay.map(m=>m.clue);
    assert.equal(new Set(clues).size,players.length);
    assert.ok(relay.every(m=>m.run===run && !m.sent && m.signal===-1 && m.wind===-1));
    if (probe) {
        if (players.length===3) {
            const spectator=await view(3);
            assert.equal(spectator.clue,-1);
            await command(3,'beaconSquad',{run},403);
            await command(3,'leaveVoyageSquad',{run},403);
        }
        await command(0,'beaconSquad',{run,target:ids[1]},400);
        await command(0,'beaconSquad',{run:'0'},400);
        await command(0,'matchSquad',{run,value:clues.at(-1)},409);
        await command(0,'igniteSquad',{run},409);
        await command(0,'startSquad',{},409);
    }
    for (const [i,from] of players.entries()) {
        const next=players[(i+1)%players.length];
        await command(from,'beaconSquad',{run});
        const target=await view(next);
        assert.equal(target.signal,clues[i]);
        if (probe && !i) {
            await command(from,'beaconSquad',{run},409);
            await command(next,'matchSquad',{run,value:5},400);
            await command(next,'matchSquad',{run,value:(target.signal+1)%5},409);
        }
        await command(next,'matchSquad',{run,value:target.signal});
    }
    const winds=new Set();
    for (const [index,i] of players.entries()) {
        const current=await view(i);
        assert.equal(current.phase,'storm');
        assert.deepEqual(current.done,crew.slice(0,index));
        assert.equal(current.signal,-1);
        assert.equal(current.clue,-1);
        winds.add(current.wind);
        if (probe && !index) {
            assert.equal((await view(1)).wind,-1);
            await command(1,'steerSquad',{run,value:0},409);
            await command(i,'steerSquad',{run,value:current.wind},409);
            await command(i,'steerSquad',{run,value:4},400);
        }
        const offset=[2,0,1][current.ship.route];
        if (!index && offset!==2) await command(i,'steerSquad',{run,value:(current.wind+2)%4},409);
        await command(i,'steerSquad',{run,value:(current.wind+offset)%4});
    }
    assert.equal(winds.size,players.length);
    assert.equal((await view(0)).phase,'charge');
    return {run};
}

test('周末远征三人传灯、逆风接舵、限时合力，超时只重试尾关，四人重玩、重启跨周不重复记奖',async t=>{
    const f=await voyagers(t);
    await f.chargeXP();
    f.go(5,0,-1);
    await f.ready(0,1,409);
    f.advance(1);
    const first=await voyageToCharge(f,[0,1,2],true);
    const fire=(i,round=first,status)=>f.command(i,'igniteSquad',round,status);
    assert.equal((await fire(2)).until,f.now()+10000);
    await fire(2,first,409);
    f.advance(9999);
    await fire(0);
    assert.equal((await f.view(1)).done.length,2);
    f.advance(1);
    const reset=await f.view(2);
    assert.equal(reset.phase,'charge');
    assert.deepEqual(reset.done,[]);
    assert.equal(reset.until,0);
    await fire(1);await fire(2);
    await f.connections[1].leave();
    await fire(0,first,409);
    await f.enter(1);
    const replies=await Promise.all([0,0].map(()=>f.request(0,{action:'visit',nearby:[],name:'同名',
        op:{kind:'igniteSquad',squad:f.id,week:f.monday,...first}})));
    assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
    await Promise.all(replies.map(r=>r.json()));
    const won=await f.view(2);
    assert.deepEqual([won.won,won.phase,won.wins,won.done],[true,'won',1,f.ids.slice(0,3)]);
    assert.equal((await f.visit(0)).squad.xp,12);
    const second=await voyageToCharge(f,[0,1,2,3],true);
    assert.notEqual(second.run,first.run);
    await fire(1,first,409);
    for (const i of [0,1,2]) await fire(i,second);
    assert.equal((await f.view(3)).phase,'charge');
    assert.equal((await fire(3,second)).wins,1);
    await f.restart();await f.arrive();
    const back=await f.view(0);
    assert.deepEqual([back.phase,back.won,back.wins],['port',true,1]);
    f.go(7);
    assert.equal((await f.view(1)).won,false);
    f.go(12);
    const next=await voyageToCharge(f,[0,1,2]);
    for (const i of [1,0]) await fire(i,next);
    assert.equal((await fire(2,next)).wins,2);
});

test('周末远征返航或离队不串局，超时回港，累计 24 和 48 星光延长全员点亮时间',async t=>{
    const f=await voyagers(t);
    await f.chargeXP();
    for (const d of [2,3]) {f.go(d);await f.light();}
    f.go(5);
    const first=await voyageToCharge(f,[0,1,2,3]);
    const lit=await f.command(1,'igniteSquad',first);
    assert.deepEqual([lit.boost,lit.until],[1,f.now()+13000]);
    await f.command(2,'leaveVoyageSquad',first);
    assert.equal((await f.view(0)).phase,'port');
    for (const i of [0,1,2,3]) await f.ready(i);
    const second=await f.command(1,'startSquad');
    await f.command(2,'leaveVoyageSquad',first,409);
    await f.connections[1].leave();
    await f.enter(1);
    assert.equal((await f.view(1)).run,second.run);
    await f.squad(2,'leaveSquad',f.id);
    assert.equal((await f.view(3)).phase,'port');
    await f.squad(0,'inviteSquad',f.id,{target:f.ids[2],photo:f.sourcePhoto});
    await f.squad(2,'joinSquad',f.id);
    for (const i of [0,1,2]) await f.ready(i);
    await f.command(0,'startSquad');
    f.advance(5*60000);
    assert.equal((await f.view(2)).phase,'port');
    for (const d of [7,8,9,10]) {f.go(d);await f.light();}
    f.go(12);
    const third=await voyageToCharge(f,[0,1,2]);
    const last=await f.command(2,'igniteSquad',third);
    assert.deepEqual([last.boost,last.until],[2,f.now()+16000]);
});

test('周末远征记奖失败时最后一盏灯也回滚，原队员可重试，重启后只有奖章和相约保留',async t=>{
    const f=await voyagers(t);
    await f.chargeXP();
    f.go(5);
    await f.command(0,'planSquad',{value:1});
    const run=await voyageToCharge(f,[0,1,2]);
    await f.command(0,'igniteSquad',run);
    await f.command(1,'igniteSquad',run);
    const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'));
    try {
        db.exec("CREATE TRIGGER fail_voyage BEFORE INSERT ON voyage_records BEGIN SELECT RAISE(ABORT,'test'); END");
        await f.command(2,'igniteSquad',run,503);
        const waiting=await f.view(2);
        assert.deepEqual([waiting.phase,waiting.done,waiting.wins],['charge',f.ids.slice(0,2),0]);
        db.exec('DROP TRIGGER fail_voyage');
    } finally {db.close();}
    assert.equal((await f.command(2,'igniteSquad',run)).wins,1);
    for (const i of [0,1,2]) await f.ready(i);
    const another=await f.command(2,'startSquad');
    await f.restart();await f.arrive();
    const back=await f.view(2);
    assert.deepEqual([back.phase,back.clue,back.wins,back.slot,back.ready],['port',-1,1,1,[]]);
    await f.command(2,'beaconSquad',{run:another.run},409);
});

async function shipHaul(f,players) {
    const run=await voyageToCharge(f,players);
    for (const i of players.slice(0,-1)) await f.command(i,'igniteSquad',run);
    return f.command(players.at(-1),'igniteSquad',run);
}

test('星舟三人各带回一件，重玩优先缺件，推荐航线每周独立翻倍，收藏与最近六次归航跨周保留',async t=>{
    const f=await voyagers(t);
    await f.chargeXP();
    const players=[0,1,2],crew=f.ids.slice(0,3);
    const saturday=5+7*((3-((f.monday+3)/7)%3)%3);
    f.go(saturday);
    const first=await shipHaul(f,players);
    const day=partnerDay(f.now());
    assert.deepEqual(first.ship.history,[{day,route:0,bonus:true,crew,items:[0,1,2]}]);
    assert.deepEqual(first.ship.counts.slice(0,4),[2,2,2,0]);
    assert.equal(first.ship.bonusTaken,true);
    await f.command(2,'igniteSquad',{run:first.run},409);
    assert.deepEqual((await f.view(3)).ship,first.ship);
    const replay=await shipHaul(f,players);
    assert.equal(replay.wins,1);
    assert.deepEqual(replay.ship.history[0],{day,route:0,bonus:false,crew,items:[3,0,1]});
    assert.deepEqual(replay.ship.counts.slice(0,4),[3,3,2,1]);
    const fourth=f.ids[3];
    await f.restart();await f.arrive();
    assert.deepEqual((await f.view(2)).ship,replay.ship);
    for (let i=0;i<5;i++) {
        f.advance(61000);
        await shipHaul(f,players);
    }
    const full=(await f.view(1)).ship;
    assert.deepEqual(full.clears,[7,0,0]);
    assert.deepEqual(full.counts.slice(0,4),[6,6,6,6]);
    assert.equal(full.history.length,6);
    assert.equal(full.history.some(entry=>entry.bonus),false);
    assert.equal(full.bonusTaken,true);
    f.go(saturday+7);
    assert.equal((await f.view(1)).ship.bonusTaken,false);
    const normal=await shipHaul(f,players);
    assert.equal(normal.wins,2);
    assert.equal(normal.ship.bonusTaken,false);
    await f.enter(3);
    f.ids[3]=fourth;
    await f.command(1,'routeSquad',{value:1,previous:0});
    const featured=await shipHaul(f,[0,1,2,3]);
    assert.equal(featured.wins,2);
    assert.equal(featured.ship.bonusTaken,true);
    assert.deepEqual(featured.ship.counts.slice(4,8),[2,2,2,2]);
    assert.deepEqual(featured.ship.history[0].crew,f.ids.slice(0,4));
    assert.deepEqual(featured.ship.history[0].items,[4,5,6,7]);
    assert.deepEqual(featured.ship.clears,[8,1,0]);
    assert.equal(featured.ship.history.length,6);
});

test('星舟同槽并发只能成功一次，异槽可同时装扮，退队隐去署名并保留队伍收藏',async t=>{
    const f=await voyagers(t,false);
    await f.chargeXP();
    f.go(5);
    const fit=(i,slot,value,revision=0,status)=>f.command(i,'fitSquad',{slot,value,revision},status);
    await fit(0,0,0,0,409);
    await fit(0,0,1,0,400);
    await fit(1,4,4,0,400);
    await fit(2,2,2,-1,400);
    const first=await shipHaul(f,[0,1,2]);
    await f.squad(0,'inviteSquad',f.id,{target:f.ids[3],photo:f.sourcePhoto});
    await fit(3,0,0,0,403);
    assert.equal(await f.view(3),undefined);
    await fit(0,3,3,0,409);
    await f.command(1,'fitSquad',{slot:0,value:0,revision:0,maker:f.ids[0]},400);
    await f.command(1,'fitSquad',{slot:0,value:0,revision:0,week:f.monday+7},409);
    const results=await Promise.all([0,1].map(i=>f.request(i,{action:'visit',nearby:[],name:'同名',
        op:{kind:'fitSquad',week:f.monday,squad:f.id,slot:0,value:0,revision:0}})));
    assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
    await Promise.all(results.map(r=>r.json()));
    const winner=f.ids[results.findIndex(r=>r.status===200)];
    await Promise.all([fit(1,1,1),fit(2,2,2)]);
    const decorated=await f.view(0);
    assert.equal(decorated.phase,'won');
    assert.deepEqual(decorated.ship.history,first.ship.history);
    assert.deepEqual(decorated.ship.gear,[0,1,2,-1]);
    assert.deepEqual(decorated.ship.makers,[winner,f.ids[1],f.ids[2],'']);
    assert.deepEqual(decorated.ship.edits,[1,1,1,0]);
    await f.restart();await f.arrive();
    f.go(7);
    assert.deepEqual((await f.view(1)).ship.gear,decorated.ship.gear);
    assert.deepEqual((await fit(1,0,0,1)).ship.makers,decorated.ship.makers);
    const bare=await fit(1,0,-1,1);
    assert.deepEqual(bare.ship.gear,[-1,1,2,-1]);
    assert.deepEqual(bare.ship.edits,[2,1,1,0]);
    await fit(0,0,0,0,409);
    await f.squad(2,'leaveSquad',f.id);
    const kept=(await f.view(0)).ship;
    assert.deepEqual(kept.history[0].crew,[f.ids[0],f.ids[1],'']);
    assert.equal(kept.makers[2],'');
    assert.equal(kept.gear[2],2);
    assert.deepEqual(kept.counts,first.ship.counts);
});

test('航线按顺序开放，换线回港，候船与航行中禁止改船，三种风向各自校验',async t=>{
    const f=await voyagers(t);
    const route=(value,previous=0,status)=>f.command(0,'routeSquad',{value,previous},status);
    const fit=()=>f.command(0,'fitSquad',{slot:2,value:2,revision:0},409);
    await f.chargeXP();
    f.go(5);
    await route(3,0,400);
    await route(1,0,409);
    await route(2,0,409);
    await f.command(0,'readySquad',{value:1,route:3},400);
    await f.command(0,'readySquad',{value:0,route:0},400);
    await f.command(0,'readySquad',{value:1,route:1},409);
    assert.deepEqual((await f.ready(0)).ready,[f.ids[0]]);
    await f.ready(0,0);
    const crew=[0,1,2,3];
    const first=await shipHaul(f,crew);
    assert.equal((await route(0)).run,first.run);
    await route(2,0,409);
    assert.equal((await route(1)).phase,'port');
    await route(0,0,409);
    await f.ready(0,1,409);
    await f.command(0,'readySquad',{value:1,route:0},409);
    assert.deepEqual((await f.view(0)).ready,[]);
    await f.command(0,'readySquad',{value:1,route:1});
    await route(0,1,409);
    await fit();
    await f.ready(0,0);
    const second=await voyageToCharge(f,crew);
    await route(0,1,409);
    await fit();
    for (const i of crew) await f.command(i,'igniteSquad',second);
    assert.equal((await route(2,1)).ship.route,2);
    await f.command(1,'readySquad',{value:1,route:1},409);
    const third=await shipHaul(f,crew);
    assert.deepEqual(third.ship.clears,[1,1,1]);
    assert.equal(third.wins,1);
    assert.deepEqual(third.ship.history.map(entry=>entry.route),[2,1,0]);
    assert.equal(third.ship.history.filter(entry=>entry.bonus).length,1);
    assert.ok(third.ship.counts.every(n=>n>=1));
    for (const i of crew) await f.command(i,'fitSquad',{slot:i,value:[0,5,10,11][i],revision:0});
    const outfit=(await f.view(3)).ship;
    assert.deepEqual(outfit.gear,[0,5,10,11]);
    await f.restart();await f.arrive();
    assert.deepEqual((await f.view(1)).ship,outfit);
});

test('下周预约和本周互不覆盖，周一接续并保留确认，长时间不上线不重现旧约定',async t=>{
    const f=await voyagers(t);
    const [a,b,c]=f.ids;
    const book=(i,value,status)=>f.command(i,'planNextSquad',{value},status);
    const vote=(i,slot,value=1,status)=>f.command(i,'rsvpNextSquad',{slot,value},status);
    await f.command(0,'planSquad',{value:0});
    await f.command(1,'rsvpSquad',{slot:0,value:1});
    await book(1,4,400);
    await book(1,2);
    await book(0,-1,403);
    await vote(2,2);
    await vote(2,2,0);
    assert.deepEqual((await vote(2,2)).ship.nextPlan.yes.sort(),[b,c].sort());
    assert.deepEqual((await book(1,3)).ship.nextPlan,{slot:3,host:b,yes:[b]});
    await vote(2,2,1,409);
    await vote(2,3);
    await vote(3,3);
    await f.squad(3,'leaveSquad',f.id);
    await f.restart();await f.arrive();
    const back=await f.view(0);
    assert.deepEqual([back.host,back.slot,back.yes.sort()],[a,0,[a,b].sort()]);
    assert.deepEqual(back.ship.nextPlan.yes.sort(),[b,c].sort());
    f.go(7,0,-1);
    assert.equal((await f.view(1)).ship.nextPlan.slot,3);
    f.advance(1);
    await f.restart();await f.arrive();
    const promoted=await f.view(0);
    assert.deepEqual([promoted.host,promoted.slot,promoted.yes.sort()],[b,3,[b,c].sort()]);
    assert.equal(promoted.ship.nextPlan,null);
    await book(0,2);
    await f.command(0,'planNextSquad',{value:3,week:f.monday},409);
    assert.equal((await book(0,-1)).ship.nextPlan,null);
    await book(2,0);
    await f.squad(2,'leaveSquad',f.id);
    assert.equal((await f.view(1)).ship.nextPlan,null);
    await book(1,2);
    f.go(28);
    const stale=await f.view(0);
    assert.equal(stale.slot,-1);
    assert.equal(stale.ship.nextPlan,null);
});

test('星舟奖励写入失败时，最后一盏灯、首通勋章和掉落同事务回滚',async t=>{
    const f=await voyagers(t);
    await f.chargeXP();f.go(5);
    const run=await voyageToCharge(f,[0,1,2]);
    for (const i of [0,1]) await f.command(i,'igniteSquad',run);
    const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'));
    try {
        db.exec("CREATE TRIGGER fail_ship BEFORE INSERT ON voyage_ships BEGIN SELECT RAISE(ABORT,'test'); END");
        await f.command(2,'igniteSquad',run,503);
        const failed=await f.view(0);
        assert.deepEqual([failed.wins,failed.ship.history.length,failed.phase,failed.done.length],[0,0,'charge',2]);
        db.exec('DROP TRIGGER fail_ship');
    } finally {db.close();}
    const won=await f.command(2,'igniteSquad',run);
    assert.deepEqual([won.wins,won.ship.history.length,won.ship.clears],[1,1,[1,0,0]]);
});

async function twoShips(t,sharedAccount=false) {
    const f=await festival(t);
    await f.fourth();
    const photoA=(await winParty(f,[0,1,2,3])).party.id;
    if (sharedAccount) {
        f.players[7].username=f.players[3].username;
        f.players[7].bearer=f.players[3].bearer;
    }
    for (const i of [4,5,6,7]) {
        await f.enter(i);
        f.ids[i]=(await f.visit(0,'poll',undefined,{near:[i]})).people.find(p=>p.near).id;
        await f.visit(0,'invite',f.ids[i],{near:[i]});
        await f.visit(i,'accept',f.ids[0]);
    }
    const photoB=(await winParty(f,[0,1,4,5,6,7])).party.id;
    async function assemble(start,photo,value) {
        const targets=f.ids.slice(start+1,start+4);
        const {squad}=await f.photo(start,'formSquad',photo,{targets,value});
        for (const i of [1,2,3]) await f.squad(start+i,'joinSquad',squad.id);
        return squad.id;
    }
    const a=await assemble(0,photoA,2),b=await assemble(4,photoB,1);
    f.advance(61000);
    const view=async i=>(await f.visit(i)).squad.harbor;
    const cmd=async(i,kind,fields={},status=200)=>{
        const result=await f.squad(i,kind,i<4?a:b,fields,status);
        return result?.squad.harbor;
    };
    async function dock() {
        await cmd(0,'showHarbor',{value:1});
        await cmd(4,'showHarbor',{value:1});
        await cmd(0,'visitHarbor',{target:b});
    }
    return {...f,a,b,cmd,view,dock};
}

test('星港自愿展示，双向登船互赠每日各一次，停展和重启后仍保留藏品与伙伴',async t=>{
    const {cmd,view,a,b,ids,...f}=await twoShips(t);
    const none={open:false,guests:0,visiting:'',gifts:[0,0,0],wins:0,ships:[],book:[],raid:null};
    assert.deepEqual(await view(3),none);
    await cmd(2,'showHarbor',{value:2},400);
    await cmd(4,'showHarbor',{value:1,squad:a},403);
    await cmd(0,'showHarbor',{value:1});
    const own=(await view(4)).ships;
    assert.deepEqual(own,[{id:a,name:2,gear:[-1,-1,-1,-1],shine:[0,0,0,0],sent:-1,received:-1,
        friends:false,busy:false,guests:0,visitors:0}]);
    await cmd(0,'visitHarbor',{target:b},409);
    await cmd(4,'visitHarbor',{target:a},409);
    await cmd(5,'showHarbor',{value:1});
    await cmd(0,'visitHarbor',{target:a},403);
    await cmd(1,'giftHarbor',{target:b,value:0},403);
    await cmd(1,'inviteHarbor',{target:b},403);
    for (const i of [0,1,2,3]) await cmd(i,'visitHarbor',{target:b});
    const guests=await view(5);
    assert.equal(guests.guests,4);
    assert.equal(guests.ships[0].visitors,4);
    assert.equal((await view(1)).ships[0].guests,4);
    await cmd(1,'giftHarbor',{target:b,value:3},400);
    await cmd(1,'giftHarbor',{target:b,value:0,member:ids[2]},400);
    const pair=await Promise.all([0,1].map(i=>f.request(i,{action:'visit',name:'同名',nearby:[],
        op:{kind:'giftHarbor',squad:a,target:b,value:2}})));
    assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]);
    await Promise.all(pair.map(r=>r.json()));
    assert.deepEqual((await view(4)).gifts,[0,0,1]);
    assert.equal((await view(4)).ships[0].received,2);
    assert.equal((await view(3)).ships[0].sent,2);
    await cmd(2,'giftHarbor',{target:b,value:1},409);
    await cmd(2,'homeHarbor');
    assert.equal((await view(4)).guests,3);
    await f.connections[0].leave();
    assert.equal((await view(4)).guests,2);
    await f.enter(0);
    assert.equal((await view(0)).visiting,'');
    await cmd(4,'visitHarbor',{target:a});
    const mates=await cmd(4,'giftHarbor',{target:a,value:1});
    assert.equal(mates.ships[0].friends,true);
    assert.deepEqual(mates.book,[{id:a,name:2,wins:0}]);
    const visitors=await view(1);
    assert.deepEqual(visitors.book,[{id:b,name:1,wins:0}]);
    assert.deepEqual(visitors.gifts,[0,1,0]);
    for (const id of ids) assert.equal(JSON.stringify(visitors).includes(id),false);
    await cmd(1,'showHarbor',{value:0});
    assert.equal((await view(4)).visiting,'');
    assert.equal((await view(4)).guests,0);
    assert.deepEqual((await view(4)).ships,[]);
    await f.restart();await f.enter(0);await f.enter(4);
    assert.deepEqual(await view(4),{...none,gifts:mates.gifts,book:mates.book});
    await f.dock();
    await cmd(0,'giftHarbor',{target:b,value:1},409);
    f.advance(30*60000);
    assert.equal((await view(4)).open,false);
    f.advance(86400000);
    await f.dock();
    assert.equal((await view(4)).ships[0].received,-1);
    await cmd(0,'giftHarbor',{target:b,value:1});
    assert.deepEqual((await view(4)).gifts,[0,1,1]);
});

async function harborLights({cmd,view,b},crew) {
    const {run}=(await cmd(0,'inviteHarbor',{target:b})).raid;
    const play=(i,kind,value,status)=>cmd(i,kind,{run,...(value===undefined?{}:{value})},status);
    for (const i of crew.slice(1,-1)) await play(i,'joinHarbor');
    await play(0,'joinHarbor',undefined,409);
    await play(crew.at(-1),'joinHarbor');
    const started=await play(1,'startHarbor');
    assert.equal(started.raid.phase,'signal');
    await play(1,'lightHarbor',undefined,409);
    await play(1,'sendHarbor',5,400);
    const icon=i=>i===7?4:i%5;
    for (const i of crew) {
        const reply=await play(i,'sendHarbor',icon(i));
        assert.equal(reply.raid.out,icon(i));
        if (i!==crew.at(-1)) assert.equal(reply.raid.incoming,-1);
    }
    await play(0,'sendHarbor',1,409);
    const snapshot=await view(4);
    assert.equal(snapshot.raid.phase,'match');
    await play(4,'matchHarbor',1,409);
    assert.equal((await view(4)).raid.mine[0].step,1);
    const missing=[0,1,2,3,4,5,6,7].find(i=>!crew.includes(i));
    if (missing!==undefined) {
        const {me,out,from,incoming}=(await view(missing)).raid;
        assert.deepEqual([me,out,from,incoming],[-1,-1,-1,-1]);
        await play(missing,'joinHarbor',undefined,409);
        await play(missing,'matchHarbor',0,403);
        await play(missing,'cancelHarbor',undefined,403);
    }
    for (const i of crew) {
        const {raid}=await view(i);
        const source=crew.filter(n=>(n<4)!==(i<4));
        assert.equal(raid.from,raid.me%source.length);
        assert.equal(raid.incoming,icon(source[raid.from]));
        const answer={run,value:raid.incoming,from:raid.from};
        const result=await cmd(i,'matchHarbor',answer);
        if (raid.me===0 && source.length>raid.mine.length) {
            assert.equal(result.raid.from,3);
            assert.equal(result.raid.mine[0].step,1);
            assert.equal(result.raid.incoming,icon(source[3]));
            await cmd(i,'matchHarbor',answer,409);
            await play(i,'matchHarbor',raid.incoming,409);
            await cmd(i,'matchHarbor',{run,value:result.raid.incoming,from:3});
        }
    }
    assert.equal((await view(2)).raid.phase,'light');
    if (missing!==undefined) await play(missing,'lightHarbor',undefined,403);
    for (const i of crew.slice(0,-1)) await play(i,'lightHarbor');
    await play(1,'lightHarbor',undefined,409);
    return run;
}

test('星港两支四人队传信合力，最后一盏灯与两队战绩同事务，断线重进、回滚重试及双击只结算一次',async t=>{
    const f=await twoShips(t);
    const {cmd,view,a,b}=f;
    await f.dock();
    const run=await harborLights(f,[0,1,2,3,4,5,6,7]);
    const waiting=await view(7);
    assert.deepEqual(waiting.raid.mine.map(m=>m.step),[3,3,3,2]);
    assert.deepEqual(waiting.raid.other.map(m=>m.step),[3,3,3,3]);
    for (const id of f.ids) assert.equal(JSON.stringify(waiting).includes(id),false);
    await f.connections[1].leave();
    await cmd(7,'lightHarbor',{run},409);
    await f.enter(1);
    const db=new DatabaseSync(join(f.directory,'partner-mail.sqlite'));
    try {
        db.exec("CREATE TRIGGER fail_fleet BEFORE INSERT ON harbor_bonds BEGIN SELECT RAISE(ABORT,'test'); END");
        await cmd(7,'lightHarbor',{run},503);
        assert.deepEqual(await view(7),waiting);
        assert.equal((await view(0)).wins,0);
    } finally {
        db.exec('DROP TRIGGER fail_fleet');
        db.close();
    }
    const pair=await Promise.all([0,1].map(()=>f.request(7,{action:'visit',name:'同名',channel:undefined,
        nearby:[],op:{kind:'lightHarbor',squad:b,run}})));
    assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]);
    await Promise.all(pair.map(r=>r.json()));
    for (const i of [0,1,2,3,4,5,6,7]) {
        const v=await view(i);
        assert.equal(v.raid.phase,'won');
        assert.equal(v.wins,1);
        assert.deepEqual(v.book,[{name:i<4?1:2,id:i<4?b:a,wins:1}]);
        assert.equal(v.ships[0].friends,true);
        assert.equal(v.ships[0].busy,false);
    }
    const again=(await cmd(7,'inviteHarbor',{target:a})).raid;
    assert.notEqual(again.run,run);
    assert.equal(again.host,true);
    await cmd(7,'lightHarbor',{run},409);
    await cmd(0,'cancelHarbor',{run},409);
    await f.restart();await f.enter(0);await f.enter(4);
    assert.deepEqual((await view(0)).book,[{id:b,name:1,wins:1}]);
    assert.equal((await view(0)).raid,null);
    assert.equal((await view(4)).wins,1);
});

test('星港跨队拒绝后有冷却，三对四保留观战席，离队、取消和两类超时释放双方',async t=>{
    const f=await twoShips(t);
    const {cmd,view,b}=f;
    await f.dock();
    const ask=async()=>(await cmd(0,'inviteHarbor',{target:b})).raid;
    const first=await ask();
    await cmd(1,'showHarbor',{value:0},409);
    await cmd(4,'cancelHarbor',{run:first.run});
    await cmd(1,'inviteHarbor',{target:b},403);
    await cmd(0,'inviteHarbor',{target:b},409);
    f.advance(60000);
    const {run}=await ask();
    for (const i of [1,2,4,5]) await cmd(i,'joinHarbor',{run});
    await cmd(0,'startHarbor',{run},409);
    await cmd(6,'joinHarbor',{run});
    await cmd(4,'leaveHarbor',{run});
    await cmd(3,'startHarbor',{run},403);
    await cmd(1,'startHarbor',{run},409);
    await cmd(6,'cancelHarbor',{run});
    f.advance(60000);
    const trio=await harborLights(f,[0,1,2,4,5,6,7]);
    const won=await cmd(7,'lightHarbor',{run:trio});
    assert.equal(won.wins,1);
    assert.equal((await view(3)).raid.me,-1);
    const later=await ask();
    f.advance(300000);
    assert.equal((await view(1)).raid,null);
    await cmd(4,'joinHarbor',{run:later.run},409);
    const next=await ask();
    for (const i of [1,2,4,5,6]) await cmd(i,'joinHarbor',{run:next.run});
    await cmd(5,'startHarbor',{run:next.run});
    await cmd(1,'leaveHarbor',{run:next.run});
    assert.equal((await view(5)).raid,null);
    const final=await ask();
    await cmd(6,'joinHarbor',{run:final.run});
    await f.squad(6,'leaveSquad',b);
    assert.equal((await view(1)).raid,null);
    f.advance(22*60000);
    await ask();
    f.advance(60000);
    assert.equal((await view(2)).raid,null);
    assert.equal((await view(2)).open,false);
    assert.equal((await view(5)).open,false);
    assert.equal((await view(5)).wins,1);
});

test('星港同一账号的两名角色不能同时参加两艘星舟的挑战',async t=>{
    const {cmd,b,dock}=await twoShips(t,true);
    await dock();
    const {run}=(await cmd(0,'inviteHarbor',{target:b})).raid;
    await cmd(7,'joinHarbor',{run});
    await cmd(3,'joinHarbor',{run},403);
    await cmd(7,'leaveHarbor',{run});
    await cmd(3,'joinHarbor',{run});
    await cmd(7,'joinHarbor',{run},403);
});

async function portFriends(t,shared=false) {
    const f=await twoShips(t,shared);
    const {a,b,cmd}=f;
    await cmd(0,'allyHarbor',{target:b},403);
    await f.dock();
    await cmd(0,'giftHarbor',{target:b,value:1});
    await cmd(4,'visitHarbor',{target:a});
    await cmd(4,'giftHarbor',{target:a,value:0});
    await cmd(0,'showHarbor',{value:0});
    await cmd(4,'showHarbor',{value:0});
    const today=partnerDay(f.now());
    const monday=today-(today+3)%7;
    const go=(day,hour=0)=>f.advance((monday+day)*86400000+(hour-8)*3600000-f.now());
    const agree=(i,run,status)=>cmd(i,'replyHarbor',{run,value:1},status);
    const plan=(i,slot,run='',status,week=monday)=>cmd(i,'planHarbor',{target:i<4?b:a,run,week,slot},status);
    return {...f,monday,go,agree,plan};
}

test('周末约航不公开船，拒绝和改期使旧约失效，重启只保留意向，实到按当前连接计算',async t=>{
    const {cmd,view,plan,agree,go,restart,enter,connections,monday,b}=await portFriends(t);
    const first=(await plan(0,0)).meeting;
    assert.equal(first.mine,1);
    assert.equal((await view(4)).alliance,undefined);
    await cmd(4,'declineHarbor',{run:first.run});
    await agree(5,first.run,409);
    await plan(0,2,'',409,monday+14);
    const old=(await plan(1,1)).meeting;
    await agree(2,old.run);
    await agree(4,old.run);
    const {run}=(await plan(4,2,old.run)).meeting;
    await agree(0,old.run,409);
    await plan(0,1,old.run,409);
    const changed=(await view(1)).meeting;
    assert.deepEqual([changed.yes,changed.mine,changed.other,changed.slot],[false,0,1,2]);
    await agree(0,run);
    await cmd(0,'declineHarbor',{run},409);
    await cmd(5,'declineHarbor',{run},409);
    await cmd(0,'arriveHarbor',{run,value:1},409);
    go(6,14.75);
    await cmd(0,'arriveHarbor',{run,value:1});
    await plan(4,3,run,409);
    assert.equal((await view(4)).meeting.across,1);
    await connections[0].leave();
    assert.equal((await view(4)).meeting.across,0);
    await restart();
    for (const i of [0,4,5]) await enter(i);
    const saved=await view(0);
    assert.equal(saved.open,false);
    assert.deepEqual([saved.meeting.mine,saved.meeting.other,saved.meeting.arrived,saved.meeting.across],[1,1,0,0]);
    await cmd(5,'arriveHarbor',{run,value:1},403);
    await cmd(0,'arriveHarbor',{run,value:1});
    await cmd(0,'rallyHarbor',{run},409);
    await cmd(4,'arriveHarbor',{run,value:1});
    await cmd(0,'rallyHarbor',{run},409);
    for (const i of [4,0]) await cmd(i,'showHarbor',{value:1});
    const start=(await cmd(0,'rallyHarbor',{run})).raid;
    assert.equal(start.scheduled,true);
    assert.deepEqual([start.target,start.mine.length,start.other.length],[b,1,0]);
    await cmd(0,'startHarbor',{run:start.run},409);
    await cmd(4,'cancelHarbor',{run:start.run});
    go(6,16);
    assert.equal((await view(0)).meeting,undefined);
    await cmd(0,'rallyHarbor',{run},409);
    await plan(4,2,'',409);
    await plan(4,0,'',200,monday+7);
});

test('共同星岛跨日接力，灯芯可先做好，双击只亮一次，换周调换工序，退盟后藏品仍在',async t=>{
    const f=await portFriends(t);
    const {cmd,view,plan,agree,monday,b,go,enter,restart}=f;
    const time=(await plan(0,1)).meeting;
    await agree(4,time.run);
    const {run}=(await cmd(0,'allyHarbor',{target:b})).alliance;
    await agree(1,run);
    await agree(4,run);
    const work={week:monday,run,value:1};
    await cmd(0,'buildHarbor',work,409);
    await agree(5,run);
    await cmd(4,'declineHarbor',{run},409);
    await cmd(2,'buildHarbor',work,403);
    const half=await cmd(4,'buildHarbor',work);
    assert.equal(half.alliance.island.part,1);
    assert.equal(half.lights,undefined);
    await cmd(4,'buildHarbor',work,409);
    go(3,8);
    await restart();await enter(0);
    const waiting=await view(0);
    assert.deepEqual(waiting.alliance.island.other,[{name:'同名',note:1}]);
    assert.equal(waiting.meeting.run,time.run);
    assert.equal(waiting.open,false);
    const pair=await Promise.all([0,1].map(()=>f.request(0,{action:'visit',name:'同名',channel:undefined,
        nearby:[],op:{kind:'buildHarbor',squad:f.a,...work}})));
    assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]);
    await Promise.all(pair.map(r=>r.json()));
    await enter(1);await enter(4);
    const full=await cmd(1,'buildHarbor',{...work,value:2});
    assert.equal(full.alliance.island.mine.length,2);
    assert.equal(full.lights,1);
    assert.equal((await view(4)).lights,1);
    assert.equal(JSON.stringify(full).includes(f.ids[4]),false);
    go(7);
    const next=await view(4);
    assert.equal(next.alliance.island.part,0);
    assert.deepEqual(next.alliance.island.mine,[]);
    assert.deepEqual(next.alliance.island.past,{lights:1,escorts:0});
    assert.equal(next.lights,1);
    await cmd(4,'buildHarbor',work,409);
    await cmd(4,'buildHarbor',{...work,week:monday+7});
    const left=await cmd(1,'quitHarbor',{run});
    assert.equal(left.alliance,undefined);
    assert.equal(left.lights,1);
    assert.deepEqual(left.gifts,[1,0,0]);
    assert.equal(left.book[0].id,b);
    await cmd(0,'buildHarbor',{...work,week:monday+7},409);
});

test('联盟拒绝、撤回、过期和退队撤销权限，同账号跨队不能凑签名',async t=>{
    const {cmd,view,agree,advance,b,...f}=await portFriends(t,true);
    const ask=async()=>(await cmd(0,'allyHarbor',{target:b})).alliance.run;
    const first=await ask();
    await cmd(4,'declineHarbor',{run:first});
    await agree(1,first,409);
    await cmd(0,'replyHarbor',{run:await ask(),value:0});
    assert.equal((await view(4)).alliance,undefined);
    const expired=await ask();
    advance(week);
    await agree(4,expired,409);
    const run=await ask();
    await agree(3,run);
    await agree(7,run,409);
    await agree(4,run);await agree(5,run);
    assert.ok((await view(0)).alliance.island);
    await f.squad(3,'leaveSquad',f.a);
    assert.equal((await view(0)).alliance,undefined);
    await cmd(3,'allyHarbor',{target:b},403);
});

test('候船时可独自引鲸或错峰接力，误触、重复提交、掉线和迟到信号互不占座',async t=>{
    const {plan,agree,view,go,cmd,restart,enter,advance}=await portFriends(t);
    const {run}=(await plan(0,1)).meeting;
    await agree(1,run);
    await agree(4,run);
    go(5,19.76);
    const arrive=i=>cmd(i,'arriveHarbor',{run,value:1});
    const later=()=>cmd(4,'delayHarbor',{run,value:1});
    assert.equal((await later()).meeting.later,5);
    const a=await arrive(0);
    assert.equal(a.meeting.wait,5);
    assert.equal(a.open,false);
    assert.equal(a.raid,null);
    const {turn,code}=a.meeting.trail;
    const play=(i,turn,value,status)=>cmd(i,'trailHarbor',{run,turn,value},status);
    await play(1,turn,code,403);
    await play(0,turn,(code+1)%25,409);
    await arrive(1);
    const second=(await play(0,turn,code)).meeting.trail;
    await play(1,turn,code,409);
    assert.equal(second.mine,1);
    advance(300001);
    assert.equal((await view(0)).meeting.wait,undefined);
    await later();
    await arrive(4);
    assert.equal((await view(0)).meeting.wait,undefined);
    await cmd(4,'delayHarbor',{run,value:1},409);
    const third=(await play(4,1,second.code)).meeting.trail;
    assert.deepEqual([third.mine,third.other,third.turn],[1,1,2]);
    await restart();
    await enter(0);
    assert.equal((await view(0)).meeting.arrived,0);
    await play(0,2,third.code,403);
    await arrive(0);
    assert.deepEqual((await play(0,2,third.code)).meeting.trail,{mine:2,other:1,turn:3,code:-1});
    const reset=(await play(0,3,-1)).meeting.trail;
    assert.deepEqual([reset.mine,reset.other,reset.turn],[0,0,4]);
    await play(0,3,-1,409);
});

test('到港后改约需另一队同意，婉拒、撤回、旧提议和同队代签不能挪走航班，改约释放候船席',async t=>{
    const {plan,agree,view,go,cmd,monday:week}=await portFriends(t);
    const {run}=(await plan(0,1)).meeting;
    await agree(1,run);
    await agree(4,run);
    const suggest=(i,slot,status)=>cmd(i,'offerHarbor',{run,week,slot},status);
    const answer=(i,key,value,status)=>cmd(i,'resolveHarbor',{run,key,value},status);
    await suggest(0,2,409);
    go(5,20.1);
    await suggest(0,1,409);
    await suggest(5,2,403);
    const old=(await suggest(0,2)).meeting.offer;
    await suggest(4,3,409);
    await answer(1,old.key,1,403);
    await answer(1,old.key,0,403);
    await answer(4,old.key,0);
    assert.equal((await view(0)).meeting.run,run);
    const another=(await suggest(1,3)).meeting.offer;
    await answer(1,another.key,0);
    await suggest(1,3);
    await cmd(1,'replyHarbor',{run,value:0});
    assert.equal((await view(4)).meeting.offer,undefined);
    const {key}=(await suggest(0,2)).meeting.offer;
    await answer(4,old.key,1,409);
    for (const i of [0,4]) {
        await cmd(i,'arriveHarbor',{run,value:1});
        await cmd(i,'showHarbor',{value:1});
    }
    const r=(await cmd(0,'rallyHarbor',{run})).raid;
    const {meeting:m,raid}=await answer(5,key,1);
    assert.equal(raid,null);
    assert.notEqual(m.run,run);
    assert.deepEqual([m.mine,m.other,m.yes,m.slot,m.arrived,m.across,m.trail],[1,1,true,2,0,0,undefined]);
    assert.equal((await view(4)).meeting.yes,false);
    await cmd(0,'startHarbor',{run:r.run},409);
    await answer(4,key,1,409);
});

test('旧约过期，离线小队重登后只收到新邀约，没替旧船员确认',async t=>{
    const {plan,agree,go,view,cmd,restart,enter,monday}=await portFriends(t);
    const {run}=(await plan(4,3)).meeting;
    await agree(0,run);
    go(6,20.8);
    await cmd(0,'offerHarbor',{run,week:monday+7,slot:0});
    await restart();
    go(8,17);
    await enter(4);
    const m=(await view(4)).meeting;
    assert.notEqual(m.run,run);
    assert.deepEqual([m.host,m.mine,m.other,m.yes,m.week,m.slot,m.offer],[false,0,1,false,monday+7,0,undefined]);
    await agree(4,m.run);
});

test('赴约上船后掉线自动释放空位，少于三人不得开船，四加三出发阻止旧提议打断航行',async t=>{
    const {plan,agree,go,view,cmd,connections,enter,monday:week,squad,b}=await portFriends(t);
    const {run}=(await plan(0,1)).meeting;
    await agree(4,run);
    go(5,20.2);
    for (const i of [0,4]) {
        await cmd(i,'arriveHarbor',{run,value:1});
        await cmd(i,'showHarbor',{value:1});
    }
    const boarding={run:(await cmd(0,'rallyHarbor',{run})).raid.run};
    await agree(5,run);
    await cmd(5,'delayHarbor',{run,value:1});
    assert.equal((await view(0)).meeting.wait,5);
    for (const i of [1,2,3,4,5,6,7]) await cmd(i,'joinHarbor',boarding);
    assert.equal((await view(0)).meeting.wait,undefined);
    await cmd(5,'delayHarbor',{run,value:1},409);
    const {key}=(await cmd(4,'offerHarbor',{run,week,slot:3})).meeting.offer;
    await connections[7].leave();
    await connections[6].leave();
    assert.equal((await view(0)).raid.other.length,2);
    await enter(7);
    assert.equal((await view(7)).raid.me,-1);
    await squad(7,'leaveSquad',b);
    assert.equal((await view(0)).raid.other.length,2);
    await cmd(0,'startHarbor',boarding,409);
    await enter(6);
    assert.equal((await view(6)).raid.me,-1);
    await cmd(6,'joinHarbor',boarding);
    const {raid,meeting}=await cmd(0,'startHarbor',boarding);
    assert.deepEqual([raid.phase,raid.mine.length,raid.other.length,meeting.offer],['signal',4,3,undefined]);
    await cmd(0,'resolveHarbor',{run,key,value:1},409);
    await cmd(0,'offerHarbor',{run,week,slot:2},409);
});

test('同一对伙伴普通登船不冒充赴约，改约时只收回本次赴约的登船邀请',async t=>{
    const {plan,agree,go,cmd,dock,monday:week,b}=await portFriends(t);
    const {run}=(await plan(0,1)).meeting;
    await agree(4,run);
    go(5,19.9);
    await dock();
    const raid=(await cmd(0,'inviteHarbor',{target:b})).raid;
    assert.equal(raid.scheduled,undefined);
    const {key}=(await cmd(0,'offerHarbor',{run,week,slot:2})).meeting.offer;
    const saved=await cmd(4,'resolveHarbor',{run,key,value:1});
    assert.equal(saved.raid.run,raid.run);
    assert.notEqual(saved.meeting.run,run);
    assert.equal(saved.meeting.slot,2);
});

async function spectators(t,{shared=false,extra=false}={}) {
    const f=await twoShips(t,shared);
    await f.dock();
    const {run}=(await f.cmd(0,'inviteHarbor',{target:f.b})).raid;
    const play=(i,kind,params={},status)=>f.cmd(i,kind,{run,...params},status);
    for (const i of [1,2,4,5,6,...(extra?[3]:[])]) await play(i,'joinHarbor');
    await play(0,'startHarbor');
    return {...f,run,play};
}

test('观战助威与船员回应按阶段去重，不能查答案或替船员操作，观战不延长航程',async t=>{
    const {play,view,advance,run}=await spectators(t);
    const signal={phase:'signal'};
    await play(7,'cheerHarbor',{phase:'won'},400);
    await play(7,'cheerHarbor',{...signal,name:'代发'},400);
    await play(0,'cheerHarbor',signal,403);
    await play(1,'waveHarbor',signal,409);
    await play(7,'sendHarbor',{value:3},403);
    await play(7,'cancelHarbor',{},403);
    await play(7,'nextHarbor',{value:1});
    const first=await play(7,'cheerHarbor',signal);
    assert.deepEqual(first.raid.cheers,{sent:true,thanks:false});
    assert.equal(first.raid.me,-1);
    await play(7,'cheerHarbor',signal,409);
    await play(7,'waveHarbor',signal,403);
    assert.deepEqual((await play(0,'waveHarbor',signal)).raid.cheers,{sent:false,thanks:true});
    await play(2,'waveHarbor',signal,409);
    for (const i of [0,1,2,4,5,6]) await play(i,'sendHarbor',{value:i%5});
    await play(3,'cheerHarbor',signal,409);
    const {raid}=await view(7);
    assert.deepEqual([raid.phase,raid.me,raid.incoming,raid.out,raid.from,raid.cheers],['match',-1,-1,-1,-1,undefined]);
    advance(298000);
    await play(7,'cheerHarbor',{phase:'match'});
    await play(3,'nextHarbor',{value:1});
    advance(2001);
    const ended=await view(7);
    assert.deepEqual([ended.raid,ended.next,ended.wins],[null,undefined,0]);
    await play(7,'againHarbor',{run},409);
});

test('观战者报名、撤回、胜利返港、发起下一局，七人就绪先给报名者留位，登船后八人出航',async t=>{
    const f=await twoShips(t);
    const {cmd,view,b}=f;
    await f.dock();
    const run=await harborLights(f,[0,1,2,3,4,5,6]);
    await cmd(0,'nextHarbor',{run,value:1},403);
    await cmd(7,'nextHarbor',{run,value:1,seat:1},400);
    const registered=(await cmd(7,'nextHarbor',{run,value:1})).next;
    assert.ok(registered.yes && registered.mine);
    assert.equal(registered.seconds,0);
    await cmd(7,'nextHarbor',{run,value:1},409);
    await cmd(7,'nextHarbor',{run,value:0});
    assert.equal((await view(1)).next,undefined);
    await cmd(7,'nextHarbor',{run,value:1});
    await cmd(7,'againHarbor',{run},409);
    const won=await cmd(6,'lightHarbor',{run});
    assert.equal(won.raid.phase,'won');
    assert.equal(won.next.mine,registered.mine);
    assert.equal(won.raid.mine.length,3);
    const port=await cmd(0,'cancelHarbor',{run});
    assert.equal(port.raid,null);
    assert.deepEqual(port.next,{target:b,run,yes:false,mine:'',other:registered.mine,seconds:0});
    const invited=await cmd(1,'againHarbor',{run});
    const second=invited.raid.run;
    assert.notEqual(second,run);
    assert.equal(invited.next.seconds,45);
    assert.equal(invited.raid.mine.length,1);
    await cmd(7,'againHarbor',{run},409);
    await cmd(7,'nextHarbor',{run,value:0},409);
    for (const i of [0,2,3,4,5,6]) await cmd(i,'joinHarbor',{run:second});
    await cmd(0,'startHarbor',{run:second},409);
    const waiting=await view(7);
    assert.equal(waiting.next.yes,true);
    assert.equal(waiting.raid.me,-1);
    assert.equal((await cmd(7,'joinHarbor',{run:second})).next,undefined);
    const start=await cmd(7,'startHarbor',{run:second});
    assert.deepEqual([start.raid.phase,start.raid.mine.length,start.raid.other.length,start.wins],['signal',4,4,1]);
});

test('观战双边报名各自生效，退队释放报名，断线保留到原角色重新确认或撤回',async t=>{
    const {play,cmd,squad,a,run,view,connections,enter}=await spectators(t);
    await play(3,'nextHarbor',{value:1});
    const both=await play(7,'nextHarbor',{value:1});
    assert.ok(both.next.mine && both.next.other && both.next.yes);
    const returned=await play(1,'cancelHarbor');
    assert.equal(returned.wins,0);
    assert.ok(!returned.raid && returned.next);
    const second=await cmd(0,'againHarbor',{run});
    const next={run:second.raid.run};
    for (const i of [1,2,4,5,6]) await cmd(i,'joinHarbor',next);
    await squad(3,'leaveSquad',a);
    assert.equal((await view(0)).next.mine,'');
    await connections[7].leave();
    assert.ok((await view(0)).next.otherAway);
    await cmd(4,'startHarbor',next,409);
    await enter(7);
    const back=await view(7);
    assert.equal(back.raid.me,-1);
    assert.ok(back.next.yes && !back.next.mineAway);
    await cmd(7,'nextHarbor',{...next,value:0});
    assert.equal((await view(0)).next,undefined);
    assert.equal((await cmd(4,'startHarbor',next)).raid.phase,'signal');
});

test('观战报名跨断线、返港和再集合，两个队友各自回来，只有本人能登船',async t=>{
    const {play,cmd,view,connections,enter,advance,run}=await spectators(t);
    const a=(await play(3,'nextHarbor',{value:1})).next.mine;
    const b=(await play(7,'nextHarbor',{value:1})).next.mine;
    await connections[7].leave();
    await connections[3].leave();
    advance(67000);
    const port=await play(1,'cancelHarbor');
    assert.ok(port.next.mineAway && port.next.otherAway);
    assert.deepEqual([port.next.mine,port.next.other],[a,b]);
    const start=await cmd(4,'againHarbor',{run});
    const next={run:start.raid.run};
    for (const i of [0,1,2,5,6]) await cmd(i,'joinHarbor',next);
    await cmd(0,'startHarbor',next,409);
    advance(16000);
    await enter(3);
    const mine=await view(3);
    assert.deepEqual([mine.raid.me,mine.next.yes,mine.next.seconds,mine.next.mineAway,mine.next.otherAway],
        [-1,true,29,undefined,true]);
    await play(3,'nextHarbor',{value:0},409);
    await cmd(3,'cancelHarbor',next,403);
    await cmd(3,'joinHarbor',next);
    await cmd(3,'startHarbor',next,409);
    await enter(7);
    assert.equal((await view(7)).next.yes,true);
    await connections[7].leave();
    advance(26000);
    await enter(7);
    assert.equal((await view(7)).next.seconds,3);
    await cmd(7,'joinHarbor',next);
    const sailing=await cmd(3,'startHarbor',next);
    assert.equal(sailing.next,undefined);
    assert.deepEqual([sailing.raid.mine.length,sailing.raid.other.length],[4,4]);
});

test('观战再集合最后十五秒可由船员多等一次，离线不续时，过期不能复活报名',async t=>{
    const {play,cmd,view,connections,enter,advance,run}=await spectators(t);
    await play(7,'nextHarbor',{value:1});
    await play(3,'nextHarbor',{value:1});
    await connections[7].leave();
    await play(1,'cancelHarbor');
    const next={run:(await cmd(0,'againHarbor',{run})).raid.run};
    for (const i of [1,2,4,5,6]) await cmd(i,'joinHarbor',next);
    advance(29999);
    await cmd(0,'waitHarbor',next,409);
    advance(1);
    await cmd(3,'waitHarbor',next,403);
    const extra=await cmd(4,'waitHarbor',next);
    assert.equal(extra.next.seconds,45);
    assert.equal(extra.next.extended,true);
    await cmd(3,'nextHarbor',{...next,value:0});
    advance(44999);
    await cmd(0,'waitHarbor',next,409);
    await cmd(0,'startHarbor',next,409);
    advance(1);
    await cmd(0,'waitHarbor',next,409);
    assert.equal((await view(0)).next,undefined);
    await enter(7);
    assert.equal((await view(7)).next,undefined);
    assert.equal((await cmd(4,'startHarbor',next)).raid.phase,'signal');
    assert.equal((await view(7)).raid.me,-1);
});

test('观战报名者能自愿发起再战，等待超时不阻碍四加三，重启和收船均不留名单',async t=>{
    const {play,cmd,view,advance,run,connections,restart,enter}=await spectators(t);
    await play(3,'nextHarbor',{value:1});
    await play(7,'nextHarbor',{value:1});
    await play(4,'cancelHarbor');
    const first=await cmd(3,'againHarbor',{run});
    assert.equal(first.raid.me,0);
    assert.ok(!first.next.yes && !first.next.mine && first.next.other);
    const next={run:first.raid.run};
    for (const i of [0,1,2,4,5,6]) await cmd(i,'joinHarbor',next);
    advance(44999);
    await cmd(4,'startHarbor',next,409);
    advance(1);
    assert.equal((await view(0)).next,undefined);
    await cmd(4,'startHarbor',next);
    await cmd(7,'nextHarbor',{...next,value:1});
    await cmd(0,'cancelHarbor',next);
    await cmd(4,'showHarbor',{value:0});
    assert.equal((await view(0)).next,undefined);
    await cmd(4,'showHarbor',{value:1});
    await cmd(0,'visitHarbor',{target:first.raid.target});
    const r={run:(await cmd(0,'inviteHarbor',{target:first.raid.target})).raid.run};
    for (const i of [1,2,4,5,6]) await cmd(i,'joinHarbor',r);
    await cmd(4,'startHarbor',r);
    await cmd(7,'nextHarbor',{...r,value:1});
    await connections[7].leave();
    await restart();
    await enter(7);
    assert.equal((await view(7)).next,undefined);
});

test('观战同账号换角不重复报名或给自己助威',async t=>{
    const {play}=await spectators(t,{shared:true,extra:true});
    await play(7,'nextHarbor',{value:1},403);
    await play(7,'cheerHarbor',{phase:'signal'},403);
});

test('观战名单保护原两队，第三队不能在胜利或返港时抢走下一局，撤回后可正常邀请',async t=>{
    const f=await twoShips(t);
    const {cmd,view,a,b}=f;
    await f.visit(2,'leave');
    await f.visit(3,'leave');
    for (const i of [8,9,10]) {
        await f.enter(i);
        f.ids[i]=(await f.visit(0,'poll',undefined,{near:[i]})).people.find(p=>p.near).id;
        await f.visit(0,'invite',f.ids[i],{near:[i]});
        await f.visit(i,'accept',f.ids[0]);
    }
    const photo=(await winParty(f,[0,1,8,9,10])).party.id;
    const c=(await f.photo(8,'formSquad',photo,{targets:f.ids.slice(9,11),value:0})).squad.id;
    for (const i of [9,10]) await f.squad(i,'joinSquad',c);
    const guest=async(kind,fields,status)=>(await f.squad(8,kind,c,fields,status))?.squad.harbor;
    f.advance(61000);
    await f.dock();
    await guest('showHarbor',{value:1});
    await guest('visitHarbor',{target:b});
    const run=await harborLights(f,[0,1,2,3,4,5,6]);
    await cmd(7,'nextHarbor',{run,value:1});
    await cmd(6,'lightHarbor',{run});
    const blocked=async()=>{
        const port=await view(8);
        assert.equal(port.next,undefined);
        assert.ok([a,b].every(id=>port.ships.find(row=>row.id===id).busy));
        await guest('inviteHarbor',{target:b},409);
        await cmd(4,'visitHarbor',{target:c});
        await cmd(4,'inviteHarbor',{target:c},409);
        await cmd(4,'homeHarbor');
        assert.ok((await view(7)).next.yes);
    };
    await blocked();
    await cmd(1,'cancelHarbor',{run});
    await blocked();
    await cmd(7,'nextHarbor',{run,value:0});
    assert.ok(!(await view(8)).ships.find(row=>row.id===b).busy);
    assert.equal((await guest('inviteHarbor',{target:b})).raid.phase,'lobby');
});
