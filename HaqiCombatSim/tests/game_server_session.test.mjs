import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameServerSession} from '../js/adventure_game_server.js';

const settle = () => new Promise(resolve => setImmediate(resolve));
function fixture(fetchResponse, options = {}) {
    const sockets = [], requests = [], statuses = [], replacements = [];
    let state = {owner: 'alice', roleId: 'role-1', roomId: 'haqi:camp', x: 10, y: 20};
    let credentials = {username: 'alice', token: 'private-test-token'}, at = 0;
    class Socket {
        constructor(url) { this.url = url; this.readyState = 0; this.sent = []; sockets.push(this); }
        send(text) { this.sent.push(JSON.parse(text)); }
        close() { this.readyState = 3; this.onclose?.(); }
        open() { this.readyState = 1; this.onopen(); }
        message(data) { this.onmessage({data: JSON.stringify(data)}); }
    }
    const assignment = {url: 'wss://us1.gameserver.keepwork.com/world/8798', username: 'alice',
        playerId: 'haqi_verified', instanceId: 1, ticket: 'one-time-ticket'};
    const client = createGameServerSession({getState: () => state, getCredentials: () => credentials,
        onReplaced: () => replacements.push(true), onStatus: value => statuses.push(value), now: () => at,
        setTimer: () => 1, clearTimer: () => {}, WebSocketImpl: Socket,
        fetchImpl: async (url, options) => { requests.push({url, options}); return fetchResponse ? fetchResponse() : Response.json(assignment); },
        ...options,
    });
    return {client, sockets, requests, statuses, replacements, assignment, setState: value => state = {...state, ...value},
        setCredentials: value => credentials = value, advance: () => at += 31000};
}
function welcome(f) {
    const socket = f.sockets.at(-1); socket.open();
    socket.message({type: 'welcome', self: {id: f.assignment.playerId}, instanceId: f.assignment.instanceId, roomId: 'haqi:camp'});
    return socket;
}

const mailList={action:'list',channel:'A'.repeat(43)};
function mailFixture(reply=()=>Response.json({messages:[]})) {
    const f=fixture(()=>f.requests.at(-1).url.pathname==='/api/partner-mail'?reply():Response.json(f.assignment),
        {gatewayUrl:'https://test.gameserver.keepwork.com'});
    f.assignment.url='wss://test.gameserver.keepwork.com/world/8798';
    return f;
}

test('搭档信箱只接受已完成握手且仍有有效角色和凭据的会话',async()=>{
    const f=mailFixture();
    try {
        const request=()=>f.client.partnerMail(mailList);
        await assert.rejects(request());
        f.setState({owner:null});
        f.client.start();await settle();
        await assert.rejects(request());
        assert.equal(f.requests.length,0);
        f.setState({owner:'alice'});
        f.client.tick();await settle();
        await assert.rejects(request());
        welcome(f);
        f.setState({roleId:'lobby'});
        await assert.rejects(request());
        f.setState({roleId:'role-1'});
        f.setCredentials(null);
        await assert.rejects(request());
        assert.equal(f.requests.length,1);
    } finally {f.client.stop();}
});

test('凭据用户名已切换时不能沿用旧角色的信箱，即使下一帧还未断开连接',async()=>{
    const f=mailFixture();
    try {
        f.client.start();await settle();welcome(f);
        f.setCredentials({username:'bob',token:f.requests[0].options.headers.Authorization.slice(7)});
        await assert.rejects(f.client.partnerMail(mailList));
        assert.equal(f.requests.length,1);
    } finally {f.client.stop();}
});

test('信箱列表、投递、已读和解绑只发往选中网关，正文只含允许字段',async()=>{
    const f=mailFixture();
    try {
        f.client.start();await settle();
        const socket=welcome(f),sent=socket.sent.length;
        const {channel}=mailList;
        for (const payload of [mailList,{action:'post',channel,id:'a'.repeat(32),box:'B'.repeat(84)},
            {action:'read',channel,through:23},{action:'unlink',channel}]) {
            const request={...payload,username:'other',roleId:'other',owner:'other',seed:'discard',
                text:'discard',profile:{name:'discard'},to:'discard',metadata:{extra:true}};
            const before=f.requests.length;
            assert.deepEqual(await f.client.partnerMail(request),{messages:[]});
            assert.equal(f.requests.length,before+1);
            const {url,options}=f.requests.at(-1);
            assert.equal(url.href,'https://test.gameserver.keepwork.com/api/partner-mail');
            assert.equal(options.method,'POST');
            assert.equal(options.headers['content-type'],'application/json');
            assert.ok(options.headers.Authorization===f.requests[0].options.headers.Authorization);
            assert.equal(options.credentials,'omit');
            assert.equal(options.cache,'no-store');
            assert.equal(options.redirect,'error');
            assert.ok(options.signal instanceof AbortSignal);
            assert.deepEqual(JSON.parse(options.body),{username:'alice',roleId:'role-1',...payload});
        }
        assert.equal(socket.sent.length,sent);
    } finally {f.client.stop();}
});

test('切换账号、角色或关闭连接后，等待 HTTP 响应或解析中的信件均不能交给新会话',async()=>{
    for (const stage of ['fetch','json']) {
        for (const change of ['account','role','close','stop']) {
            let complete;
            const wait=new Promise(resolve=>{complete=resolve;});
            const f=mailFixture(()=>stage==='fetch'?wait:{ok:true,json:()=>wait});
            try {
                f.client.start();await settle();
                const socket=welcome(f);
                const pending=f.client.partnerMail(mailList);
                await settle();
                assert.equal(f.requests.length,2);
                if (change==='account') f.setCredentials({username:'bob',token:f.requests[0].options.headers.Authorization.slice(7)});
                if (change==='role') f.setState({roleId:'role-2'});
                if (change==='close') socket.close();
                if (change==='stop') f.client.stop();
                const body={messages:[]};
                complete(stage==='fetch'?Response.json(body):body);
                await assert.rejects(pending);
            } finally {f.client.stop();}
        }
    }
});

test('搭档信箱保留网关错误状态，拒绝缺少列表或超过 30 条的响应',async()=>{
    let reply;
    const f=mailFixture(()=>reply);
    try {
        f.client.start();await settle();welcome(f);
        for (const status of [401,404,405,410,501]) {
            reply=new Response('untrusted gateway body',{status});
            await assert.rejects(f.client.partnerMail(mailList),
                err=>err.status===status && !err.message.includes('untrusted'));
        }
        for (const body of [{},{messages:{}},{messages:Array(31).fill({})}]) {
            reply=Response.json(body);
            await assert.rejects(f.client.partnerMail(mailList));
        }
        assert.ok(f.client.connected);
    } finally {f.client.stop();}
});

test('搭档家园与接力纪念只向当前网关投递对应操作的白名单字段',async()=>{
    const home={day:20800,seat:1,days:0,done:0,art:[0,0,0],decor:[-1,-1,-1,-1],revision:0};
    const f=mailFixture(()=>Response.json({messages:[],home}));
    const {channel}=mailList;
    const source='a'.repeat(32),finish='b'.repeat(32),pattern=2;
    const homeRequest={action:'home',channel};
    const post={action:'post',channel,id:finish,box:'Z'.repeat(84)};
    try {
        f.client.start();await settle();
        const socket=welcome(f),before=socket.sent.length;
        const operations=[{kind:'help',day:home.day},{kind:'place',slot:3,value:2,previous:-1},
            {kind:'collect',source,finish,pattern}];
        const extras={username:'other',roleId:'other',text:'ignore',seed:'ignore',revision:999};
        for (const op of [undefined,...operations]) {
            const result=await f.client.partnerMail({...post,...homeRequest,...extras,
                op:op && {...op,...extras},through:5,keepsake:{source,pattern}});
            assert.deepEqual(result.home,home);
            const {url,options}=f.requests.at(-1);
            assert.equal(url.href,'https://test.gameserver.keepwork.com/api/partner-mail');
            assert.deepEqual(JSON.parse(options.body),{username:'alice',roleId:'role-1',...homeRequest,...(op?{op}:{})});
        }
        await f.client.partnerMail({...post,op:operations[0],...extras,keepsake:{source,pattern,...extras}});
        assert.deepEqual(JSON.parse(f.requests.at(-1).options.body),{username:'alice',roleId:'role-1',...post,keepsake:{source,pattern}});
        await f.client.partnerMail({...mailList,keepsake:{source,pattern},op:operations[2],id:finish,box:post.box});
        assert.deepEqual(JSON.parse(f.requests.at(-1).options.body),{username:'alice',roleId:'role-1',...mailList});
        const sent=f.requests.length;
        for (const bad of [{...homeRequest,op:{kind:'reset'}},{...homeRequest,op:{kind:'place',slot:0,value:1}},
            {...post,keepsake:{source,pattern:3}},{...post,keepsake:{source:'bad',pattern}}]) {
            await assert.rejects(f.client.partnerMail(bad),err=>err.status===400);
        }
        assert.equal(f.requests.length,sent);
        assert.equal(socket.sent.length,before);
    } finally {f.client.stop();}
});

test('家园保留冲突和解绑状态，切换角色后丢弃等待中的家园状态',async()=>{
    let response;
    const f=mailFixture(()=>response);
    const payload={action:'home',channel:mailList.channel,op:{kind:'help',day:20800}};
    try {
        f.client.start();await settle();welcome(f);
        for (const status of [409,410]) {
            response=new Response('',{status});
            await assert.rejects(f.client.partnerMail(payload),err=>err.status===status);
        }
        let resolve;
        response=new Promise(done=>{resolve=done;});
        const pending=f.client.partnerMail(payload);
        f.setState({roleId:'role-2'});
        resolve(Response.json({messages:[],home:{seat:1}}));
        await assert.rejects(pending);
    } finally {f.client.stop();}
});

test('岛友互访仅使用营地当前分线在场连接，不发送角色私有字段或转发多余响应',async()=>{
    const person={id:'a'.repeat(32),name:'小蓝',playerId:'visible',near:true,invited:false,friend:'yes',buddy:'yes'};
    const visits={people:[{...person,private:'discard'}],inbox:[],host:null,away:null,private:'discard'};
    const f=mailFixture(()=>Response.json({messages:[{private:'discard'}],visits,private:'discard'}));
    try {
        f.client.start();await settle();
        const socket=welcome(f);
        socket.message({type:'roster',roomId:'haqi:camp',players:[{id:'visible',name:'小蓝',x:10,y:15}]});
        const guest={action:'visit',nearby:['visible','gone',f.assignment.playerId],name:'小溪',
            op:{kind:'friend',target:person.id,private:'discard'},seed:'discard',username:'other'};
        const result=await f.client.partnerMail(guest);
        assert.deepEqual(result,{messages:[],visits:{people:[person],inbox:[],host:null,away:null}});
        assert.deepEqual(JSON.parse(f.requests.at(-1).options.body),{
            username:'alice',roleId:'role-1',action:'visit',name:'小溪',nearby:['visible'],op:{kind:'friend',target:person.id},
        });
        const owner={...guest,channel:mailList.channel,op:{kind:'open'}};
        socket.message({type:'left',roomId:'haqi:camp',id:'visible'});
        const after=await f.client.partnerMail(owner);
        assert.equal(after.visits.people[0].near,false);
        assert.equal(after.visits.people[0].playerId,'');
        const request=JSON.parse(f.requests.at(-1).options.body);
        assert.ok(request.channel===mailList.channel);
        assert.deepEqual(request.nearby,[]);
        f.setState({roomId:'haqi:forest'});
        await assert.rejects(f.client.partnerMail(guest));
        assert.equal(f.requests.length,3);
    } finally {f.client.stop();}
});

test('岛友名单响应未返回时离开营地或迁移分线，不复用旧的邀请地址',async()=>{
    for (const migrate of [false,true]) {
        let release;
        const f=mailFixture(()=>new Promise(resolve=>{release=resolve;}));
        try {
            f.client.start();await settle();
            const socket=welcome(f);
            const response=f.client.partnerMail({action:'visit',name:'访客',nearby:[],op:{kind:'poll'}});
            if (migrate) socket.message({type:'migrate',instanceId:2});
            else f.setState({roomId:'haqi:town'});
            release(Response.json({messages:[],visits:{people:[],inbox:[],host:null,away:null}}));
            await assert.rejects(response);
        } finally {f.client.stop();}
    }
});

test('guest never sends credentials; welcome is required before online and movement', async () => {
    const f = fixture();
    try {
        f.setState({owner: null}); f.client.start(); await settle(); assert.equal(f.requests.length, 0);
        f.setState({owner: 'alice'}); f.client.tick(); await settle();
        assert.equal(f.requests[0].options.headers.Authorization, 'Bearer private-test-token');
        assert.equal(f.requests[0].options.body.includes('private-test-token'), false);
        assert.equal(f.client.connected, false);
        const socket = welcome(f); assert.equal(f.client.connected, true);
        assert.equal(socket.sent[0].ticket, 'one-time-ticket');
        assert.equal(socket.url.includes('ticket'), false);
        f.client.tick(); assert.equal(socket.sent.at(-1).type, 'move');
        f.setState({roomId: 'haqi:ice'}); f.client.tick(); assert.equal(socket.sent.at(-1).type, 'enterRoom');
        f.setState({owner: null}); f.client.tick(); assert.equal(socket.readyState, 3); assert.equal(f.client.connected, false);
    } finally { f.client.stop(); }
});

test('disconnect retries with fresh ticket and role switch closes old socket', async () => {
    const f = fixture();
    try {
        f.client.start(); await settle(); const first = welcome(f);
        first.close(); assert.equal(f.client.connected, false);
        f.client.tick(); assert.equal(f.requests.length, 1);
        f.advance(); f.client.tick(); await settle(); welcome(f); assert.equal(f.requests.length, 2);
        f.setState({roleId: 'role-2'}); f.client.tick(); await settle();
        assert.equal(f.sockets[1].readyState, 3); assert.equal(f.requests.length, 3);
    } finally { f.client.stop(); }
});

test('invalid token never opens socket and reports safe error', async () => {
    const f = fixture(() => new Response('', {status: 401}));
    try {
        f.client.start(); await settle(); assert.equal(f.sockets.length, 0);
        assert.match(f.statuses.at(-1), /身份验证失败/);
        assert.equal(JSON.stringify(f.statuses).includes('private-test-token'), false);
    } finally { f.client.stop(); }
});

test('late login response cannot connect a previous account or role', async () => {
    let resolve;
    const f = fixture(() => new Promise(done => { resolve = done; }));
    try {
        f.client.start(); f.setState({owner: 'bob'});
        resolve(Response.json(f.assignment)); await settle();
        assert.equal(f.sockets.length, 0); assert.equal(f.client.connected, false);
    } finally { f.client.stop(); }
});

test('reject insecure gateway and a foreign socket destination', async () => {
    assert.throws(() => createGameServerSession({gatewayUrl: 'http://example.com'}), /安全连接/);
    const f = fixture(() => Response.json({...f.assignment, url: 'wss://other.example/world'}));
    try { f.client.start(); await settle(); assert.equal(f.sockets.length, 0); }
    finally { f.client.stop(); }
});


test('replaced session does not fight another tab; manual reconnect obtains a fresh ticket', async () => {
    const f = fixture();
    try {
        f.client.start(); await settle(); const first = welcome(f);
        first.message({type: 'reject', reason: 'replaced'});
        assert.equal(f.replacements.length, 1);
        f.advance(); f.client.tick(); f.client.resume(); await settle();
        assert.equal(f.requests.length, 1); assert.match(f.client.state.message, /其他页面/);
        f.client.reconnect(); await settle(); welcome(f);
        assert.equal(f.requests.length, 2); assert.equal(f.client.connected, true);
    } finally { f.client.stop(); }
});

test('silent socket and throwing sends recover without crashing the game loop', async () => {
    const f = fixture();
    try {
        f.client.start(); await settle(); const first = welcome(f);
        f.advance(); f.client.resume();
        assert.equal(first.readyState, 3); assert.match(f.client.state.message, /响应超时/);
        f.client.resume(); await settle(); const second = welcome(f);
        second.send = () => { throw Error('closed'); };
        assert.doesNotThrow(() => f.client.tick());
        assert.equal(f.client.connected, false); assert.match(f.client.state.message, /发送失败/);
    } finally { f.client.stop(); }
});

test('server switch cancels old requests and ignores stale events; invalid destination keeps connection', async () => {
    const f = fixture();
    try {
        f.client.start(); await settle(); const first = welcome(f);
        assert.throws(() => f.client.switchServer('https://example.com'));
        assert.equal(f.client.connected, true);
        f.assignment.url = 'wss://test.gameserver.keepwork.com/world/8798';
        f.client.switchServer('https://test.gameserver.keepwork.com'); await settle();
        assert.equal(first.readyState, 3);
        assert.equal(f.requests[1].url.origin, 'https://test.gameserver.keepwork.com');
        first.message({type: 'reject', reason: 'replaced'});
        assert.equal(f.replacements.length, 0); welcome(f);
        assert.equal(f.client.connected, true);
        assert.equal(f.client.state.gatewayUrl, 'https://test.gameserver.keepwork.com');
        assert.equal(f.requests[1].options.redirect, 'error');
        assert.equal(JSON.stringify(f.client.state).includes('private-test-token'), false);
    } finally { f.client.stop(); }
});

test('switch during pending join aborts and cannot resurrect old gateway', async () => {
    const resolves=[];
    const f = fixture(() => new Promise(resolve => resolves.push(resolve)));
    try {
        f.client.start();
        f.client.switchServer('https://test.gameserver.keepwork.com');
        assert.equal(f.requests[0].options.signal.aborted, true);
        resolves[0](Response.json(f.assignment)); await settle(); assert.equal(f.sockets.length, 0);
        resolves[1](Response.json({...f.assignment, url: 'wss://test.gameserver.keepwork.com/world/8798'}));
        await settle(); welcome(f); assert.equal(f.client.connected, true);
    } finally { f.client.stop(); }
});

test('gateway service error is distinct from rejected credentials and resumes immediately', async () => {
    const f = fixture(() => new Response('', {status: 503}));
    try {
        f.client.start(); await settle(); assert.match(f.client.state.message, /503/);
        assert.doesNotMatch(f.client.state.message, /身份验证失败/);
        f.client.resume(); await settle(); assert.equal(f.requests.length, 2);
        f.client.stop(); f.client.resume(); await settle(); assert.equal(f.requests.length, 2);
    } finally { f.client.stop(); }
});


test('account connection limit is reported without a false token error and retries after backoff', async () => {
    const f = fixture();
    try {
        f.client.start(); await settle(); const socket = f.sockets[0]; socket.open();
        socket.message({type: 'reject', reason: 'account-connection-limit'});
        assert.equal(f.client.connected, false);
        assert.match(f.client.state.message, /最多同时连接10个客户端/);
        assert.doesNotMatch(f.client.state.message, /身份验证失败/);
        f.client.tick(); assert.equal(f.requests.length, 1);
        f.advance(); f.client.tick(); await settle(); welcome(f);
        assert.equal(f.requests.length, 2); assert.equal(f.client.connected, true);
    } finally { f.client.stop(); }
});


test('instance selection waits for welcome, ignores old events and follows server migration', async () => {
    const f = fixture(() => Response.json(f.assignment));
    try {
        f.client.start(); await settle(); const first = welcome(f);
        assert.equal(f.client.state.instanceId, 1);
        f.assignment.instanceId = 2345; f.client.switchInstance(2345);
        assert.equal(f.client.state.instanceId, null); await settle();
        assert.equal(JSON.parse(f.requests.at(-1).options.body).instanceId, 2345);
        first.message({type: 'migrate', instanceId: 88}); assert.equal(f.client.state.instanceId, null);
        const next = welcome(f); assert.equal(f.client.state.instanceId, 2345);
        next.message({type: 'migrate', instanceId: 2346}); assert.equal(f.client.state.instanceId, 2346);
        f.client.stop(); assert.equal(f.client.state.instanceId, null);
    } finally { f.client.stop(); }
});

test('selected unavailable instance does not silently join another or retry forever', async () => {
    const f = fixture(() => Response.json({error: 'instance-unavailable'}, {status: 400}));
    try {
        f.client.start(); await settle(); f.client.switchInstance(9999); await settle();
        assert.match(f.client.state.message, /所选服务器/);
        const count = f.requests.length; f.advance(); f.client.tick(); assert.equal(f.requests.length, count);
        assert.equal(f.client.state.instanceId, null);
    } finally { f.client.stop(); }
});

test('upstream authentication outage retries the selected instance and recovers on welcome', async () => {
    let unavailable = true;
    const f = fixture(() => unavailable ? Response.json({error: 'auth-unavailable'}, {status: 503}) : Response.json(f.assignment));
    try {
        f.client.start(); await settle(); f.client.switchInstance(1); await settle();
        assert.match(f.client.state.message, /Keepwork 身份验证服务/);
        assert.equal(f.sockets.length, 0);
        unavailable = false; f.advance(); f.client.tick(); await settle();
        assert.equal(JSON.parse(f.requests.at(-1).options.body).instanceId, 1);
        welcome(f); assert.equal(f.client.connected, true);
    } finally { f.client.stop(); }
});

test('instance listing uses a paged public read without credentials', async () => {
    const f = fixture(() => Response.json({page: 2, pages: 3, instances: [{id: 21}]}));
    const result = await f.client.listInstances(2);
    assert.equal(result.instances[0].id, 21);
    assert.equal(f.requests[0].url.pathname, '/api/instances');
    assert.equal(f.requests[0].url.searchParams.get('page'), '2');
    assert.equal(f.requests[0].options.headers, undefined);
});

test('instance listing reports network and undeployed gateway failures in Chinese and can retry', async () => {
    let attempt = 0;
    const f = fixture(() => {
        if (++attempt === 1) throw new TypeError('Failed to fetch');
        if (attempt === 2) return new Response('', {status: 403});
        if (attempt === 3) return new Response('', {status: 404});
        return Response.json({page: 1, pages: 1, instances: []});
    });
    await assert.rejects(f.client.listInstances(), /无法连接服务器列表服务/);
    await assert.rejects(f.client.listInstances(), /服务器列表服务暂未开放/);
    await assert.rejects(f.client.listInstances(), /服务器列表服务暂未开放/);
    assert.deepEqual((await f.client.listInstances()).instances, []);
});

test('instance listing distinguishes timeout, cancellation and invalid responses', async () => {
    const timed = fixture(() => { throw new DOMException('timeout', 'TimeoutError'); });
    await assert.rejects(timed.client.listInstances(), /读取服务器列表超时/);
    const controller = new AbortController(); controller.abort();
    const canceled = fixture(() => { throw controller.signal.reason; });
    await assert.rejects(canceled.client.listInstances(1, {signal: controller.signal}), {name: 'AbortError'});
    const html = fixture(() => new Response('<html>Gateway error</html>'));
    await assert.rejects(html.client.listInstances(), /服务器列表响应异常/);
    const empty = fixture(() => Response.json(null));
    await assert.rejects(empty.client.listInstances(), /服务器列表格式错误/);
});


test('role entry waits for server welcome and rejects a takeover instead of entering offline', async () => {
    const f = fixture();
    try {
        f.client.start(); await settle(); welcome(f);
        f.setState({roleId: 'role-2'});
        let entered = false;
        const entering = f.client.waitUntilConnected().then(() => { entered = true; });
        await settle(); assert.equal(entered, false);
        welcome(f); await entering; assert.equal(entered, true);
        f.setState({roleId: 'role-3'});
        const rejected = assert.rejects(f.client.waitUntilConnected(), /踢下线/);
        await settle(); f.sockets.at(-1).message({type: 'reject', reason: 'replaced'});
        await rejected;
    } finally { f.client.stop(); }
});

test('session receives room avatars, advertises appearance, and clears them on travel and disconnect', async()=>{
    const f=fixture();
    try{
        f.setState({appearance:{name:'Alice',bodyId:'blue',token:'never-send'},facing:2});
        f.client.start();await settle();const socket=welcome(f);
        assert.deepEqual(socket.sent[0].appearance,{name:'Alice',bodyId:'blue',level:1});
        socket.message({type:'roster',roomId:'haqi:camp',players:[{id:'peer',name:'Bob',x:25,y:30,appearance:{bodyId:'red'}}]});
        assert.equal(f.client.remoteActors('haqi:camp')[0].profile.bodyId,'red');
        f.setState({roomId:'haqi:ice'});f.client.tick();
        assert.deepEqual(f.client.remoteActors('haqi:camp'),[]);
        socket.message({type:'relay',players:[{id:'peer',x:50,y:60}]});
        assert.deepEqual(f.client.remoteActors('haqi:ice'),[]);
        socket.message({type:'entered',roomId:'haqi:ice'});
        socket.message({type:'joined',roomId:'haqi:ice',id:'new',name:'Ice',x:3,y:4});
        assert.equal(f.client.remoteActors('haqi:ice').length,1);
        socket.close();assert.deepEqual(f.client.remoteActors('haqi:ice'),[]);
    }finally{f.client.stop();}
});

test('project defaults to haqi and consumers may select their own project prefix', async () => {
    const haqi = fixture();
    try {
        haqi.client.start(); await settle();
        assert.equal(JSON.parse(haqi.requests[0].options.body).project, 'haqi');
    } finally { haqi.client.stop(); }
    const awc = fixture(undefined, {project: 'awc'});
    try {
        awc.setState({roomId: 'awc:city'}); awc.client.start(); await settle();
        const body = JSON.parse(awc.requests[0].options.body);
        assert.equal(body.project, 'awc'); assert.equal(body.roomId, 'awc:city');
    } finally { awc.client.stop(); }
});

test('rooms outside the selected project are never joined and invalid projects are rejected', async () => {
    const f = fixture(undefined, {project: 'awc'});
    try {
        f.client.start(); await settle();
        assert.equal(f.requests.length, 0);
        assert.equal(f.statuses.at(-1), '游戏服房间不属于当前项目');
    } finally { f.client.stop(); }
    for (const project of ['', 'AWC', 'a:b', 'x'.repeat(17), 7]) {
        assert.throws(() => createGameServerSession({getState: () => null, getCredentials: () => null, project}));
    }
});

test('public trail emblems retry after a rate drop, expire on room change, and never enter a new session', async()=>{
    const f=fixture(), badge={v:1,key:'abcdef123456',phase:'open',language:'en',route:1,seq:0,say:0};
    const room='haqi:camp',id=f.assignment.playerId;
    try {
        f.client.start();await settle();
        assert.equal(f.client.wearTrail(room,id,badge),false);
        const socket=welcome(f);
        assert.equal(f.client.wearTrail(room,'other',badge),false);
        assert.equal(f.client.wearTrail(room,id,{...badge,text:'unsent'}),true);
        f.client.tick();
        const first=socket.sent.at(-1);
        assert.deepEqual(first.appearance.trail,badge);
        socket.message({type:'appearDropped'});
        f.client.tick();assert.deepEqual(socket.sent.at(-1),first);
        socket.message({type:'joined',roomId:room,id:'friend',x:4,y:3,appearance:{trail:badge}});
        assert.equal(f.client.trailRoom(room).peers.length,1);
        socket.message({type:'appear',id:'friend',appearance:{}});
        assert.equal(f.client.trailRoom(room).peers.length,0);
        f.setState({roomId:'haqi:town'});f.client.tick();
        assert.equal(f.client.trailRoom(room),null);
        assert.equal(socket.sent.at(-1).appearance.trail,undefined);
        assert.equal(f.client.wearTrail(room,id,badge),false);
        socket.close();
        assert.equal(f.client.trailRoom('haqi:town'),null);
    } finally {f.client.stop();}
});

test('营地搭档重认与出牌可同时发布，时段和存档不进入公开资料，换岛失效',async()=>{
    let at=0;
    const f=fixture(undefined,{now:()=>at}),room='haqi:camp',id=f.assignment.playerId;
    const bloom={v:1,proof:'A'.repeat(43)};
    const duet={v:1,key:'0123456789abcdef',to:'peer',phase:'ask',reunion:true};
    try {
        f.setState({appearance:{name:'雪团',campPartner:{slot:'noon'},bloom}});
        f.client.start();await settle();
        const socket=welcome(f);
        assert.equal(socket.sent[0].appearance.bloom,undefined);
        assert.equal(socket.sent[0].appearance.campPartner,undefined);
        assert.equal(f.client.wearPartner(room,'another',bloom),false);
        assert.ok(f.client.wearPartner(room,id,{...bloom,slot:'evening',record:{}}));
        assert.ok(f.client.wearDuet(room,id,duet));
        f.client.tick();
        const both=socket.sent.at(-1).appearance;
        assert.deepEqual(both.bloom,bloom);
        assert.deepEqual(both.duet,duet);
        socket.message({type:'joined',roomId:room,id:'other',x:30,y:40,appearance:both});
        assert.deepEqual(f.client.duetRoom(room).peers[0].profile.bloom,bloom);
        socket.message({type:'appear',roomId:room,id:'other',appearance:{}});
        assert.equal(f.client.duetRoom(room).peers[0].profile.bloom,undefined);
        at=20000;f.client.tick();
        assert.equal(socket.sent.at(-1).appearance.bloom,undefined);
        assert.ok(f.client.wearPartner(room,id,bloom));
        f.client.tick();
        socket.message({type:'migrate',instanceId:4});
        f.client.tick();
        assert.equal(socket.sent.at(-1).appearance.bloom,undefined);
    } finally {f.client.stop();}
});

test('营地双人邀请只由本人发布，能发现未组队的玩家，丢包重发且心跳不续期',async()=>{
    let now=0;
    const f=fixture(undefined,{now:()=>now});
    const room='haqi:camp', id=f.assignment.playerId, peer='haqi_'+'b'.repeat(40);
    const ask={v:1,key:'0123456789abcdef',to:peer,phase:'ask'};
    try {
        f.client.start();await settle();
        assert.equal(f.client.duetRoom(room),null);
        assert.equal(f.client.wearDuet(room,id,ask),false);
        const socket=welcome(f);
        socket.message({type:'joined',roomId:room,id:peer,x:30,y:30,appearance:{name:'小满'}});
        const camp=f.client.duetRoom(room);
        assert.equal(camp.selfId,id);
        assert.equal(camp.instanceId,f.assignment.instanceId);
        assert.deepEqual(camp.peers.map(p=>p.id),[peer]);
        socket.message({type:'appear',id:peer,appearance:{duet:{...ask,to:id}}});
        assert.deepEqual(f.client.duetRoom(room).peers[0].profile.duet,{...ask,to:id});
        assert.equal(f.client.wearDuet(room,peer,ask),false);
        assert.equal(f.client.wearDuet(room,id,{...ask,key:'invalid'}),false);
        assert.equal(f.client.wearDuet(room,id,{...ask,wins:8}),true);
        f.client.tick();
        assert.deepEqual(socket.sent.at(-1).appearance.duet,ask);
        socket.message({type:'appearDropped'});
        now=4000;f.client.tick();
        assert.deepEqual(socket.sent.at(-1).appearance.duet,ask);
        assert.equal(f.client.duetRoom(room).inputExpired,false);
        now=4500;f.client.tick();
        assert.equal(f.client.duetRoom(room).inputExpired,true);
        assert.equal(socket.sent.at(-1).appearance.duet,undefined);
        assert.equal(f.client.wearDuet(room,id,null),true);
        assert.equal(f.client.duetRoom(room).inputExpired,false);
        const play={...ask,phase:'play',game:1,turn:1,sent:true,pick:null,ready:false};
        assert.ok(f.client.wearDuet(room,id,play));
        now+=6500;
        assert.equal(f.client.duetRoom(room).inputExpired,false);
        now+=13500;
        assert.equal(f.client.duetRoom(room).inputExpired,true);
    } finally {f.client.stop();}
});

test('营地双人行动在换岛、离开营地或参加其他活动后不会恢复',async()=>{
    const f=fixture(),room='haqi:camp',id=f.assignment.playerId;
    const play={v:1,key:'0123456789abcdef',to:'peer',phase:'play',game:1,turn:1,sent:true,pick:'ice',ready:false};
    const wear=()=>f.client.wearDuet(room,id,play);
    try {
        f.client.start();await settle();
        const socket=welcome(f);
        const publish=()=>{
            assert.equal(wear(),true);f.client.tick();
            assert.deepEqual(socket.sent.at(-1).appearance.duet,play);
        };
        publish();
        socket.message({type:'migrate',instanceId:2});f.client.tick();
        assert.equal(f.client.duetRoom(room).instanceId,2);
        assert.equal(socket.sent.at(-1).appearance.duet,undefined);
        publish();
        f.setState({roomId:'haqi:ice'});f.client.tick();
        assert.equal(f.client.duetRoom('haqi:ice'),null);
        assert.equal(f.client.wearDuet('haqi:ice',id,play),false);
        assert.equal(socket.sent.at(-1).appearance.duet,undefined);
        f.setState({roomId:room});f.client.tick();
        for(const [activity,badge] of [
            ['wearRing',{key:'duel',turn:1,host:'peer',pick:1}],
            ['wearTrail',{v:1,key:'abcdef123456',phase:'open',language:'en',route:1,seq:0,say:0}],
        ]){
            publish();
            assert.equal(f.client[activity](room,id,badge),true);f.client.tick();
            assert.equal(f.client.duetRoom(room),null);
            assert.equal(wear(),false);
            assert.equal(f.client[activity](room,id,null),true);f.client.tick();
            assert.equal(socket.sent.at(-1).appearance.duet,undefined);
        }
        publish();socket.close();
        assert.equal(f.client.duetRoom(room),null);
        assert.equal(wear(),false);
        f.assignment.instanceId=2;
        f.advance();f.client.tick();await settle();
        const fresh=welcome(f);f.client.tick();
        assert.notEqual(fresh,socket);
        assert.equal(f.client.connected,true);
        assert.equal(fresh.sent.some(m=>m.appearance?.duet),false);
    } finally {f.client.stop();}
});

test('临时助战申请绑定当前分线和本人，换岛不携带卡牌选择',async()=>{
    const f=fixture();
    try {
        f.client.start();await settle();
        const socket=welcome(f);
        const room='haqi:camp',id=f.assignment.playerId;
        const request={key:'duel',turn:2,host:'peer',pick:3};
        assert.equal(f.client.wearRing(room,'other',request),false);
        assert.equal(f.client.wearRing(room,id,{...request,pick:100}),false);
        assert.equal(f.client.wearRing(room,id,{...request,private:'omit'}),true);
        f.client.tick();
        assert.deepEqual(socket.sent.at(-1).appearance.ring,request);
        socket.message({type:'joined',roomId:room,id:'peer',x:30,y:30,appearance:{ring:request}});
        assert.equal(f.client.ringRoom(room).peers.length,1);
        socket.message({type:'appear',roomId:room,id:'peer',appearance:{name:'甲'}});
        assert.equal(f.client.ringRoom(room).peers.length,0);
        f.setState({roomId:'haqi:ice'});
        f.client.tick();
        assert.equal(f.client.ringRoom(room),null);
        assert.equal(f.client.wearRing(room,id,request),false);
        assert.equal(socket.sent.at(-1).appearance.ring,undefined);
    } finally { f.client.stop(); }
});

test('画面暂停仍发心跳时助战选牌到期，短暂保留回程标识，离阵立即清空',async()=>{
    let now=0;
    const f=fixture(undefined,{now:()=>now});
    try {
        f.client.start();await settle();
        const socket=welcome(f);
        const wear=b=>f.client.wearRing('haqi:camp',f.assignment.playerId,b);
        const input={key:'duel',turn:1,host:'friend',pick:1,rev:2};
        wear(input);f.client.tick();
        now=5000;f.client.tick();
        const away={key:'duel',turn:1,host:'friend',pick:0,away:true};
        assert.deepEqual(socket.sent.at(-1).appearance.ring,away);
        wear(null);f.client.tick();
        assert.equal(socket.sent.at(-1).appearance.ring,undefined);
        wear({...input,pick:0,again:'ice-scout'});f.client.tick();
        now=12000;f.client.tick();
        assert.deepEqual(socket.sent.at(-1).appearance.ring,away);
        now=56000;socket.message({type:'relay',players:[]});f.client.tick();
        assert.equal(socket.sent.at(-1).appearance.ring,undefined);
    } finally {f.client.stop();}
});

test('战果广播不受选牌时限影响，更新邀请不续期，换局后恢复短时限',async()=>{
    let now=0;
    const f=fixture(undefined,{now:()=>now});
    try {
        f.client.start();await settle();
        const socket=welcome(f);
        const wear=b=>f.client.wearRing('haqi:camp',f.assignment.playerId,b);
        const result={turn:2,helper:'friend',name:'小满',seat:1,pick:0,auto:true,hero:['pass'],ally:['idle']};
        const final={key:'battle',turn:2,phase:'won',enc:'fire-scout',x:10,y:20,foe:[0,50],
            near:[[10,10,0,'甲','fire'],[10,10,1,'乙','ice']],seat:1,helper:'friend',choices:[],ack:0,
            result,after:{enc:'ice-scout',ready:false}};
        function heartbeat(at) {
            now=at;socket.message({type:'relay',players:[]});f.client.tick();
            return socket.sent.filter(m=>m.type==='appear').at(-1).appearance.ring;
        }
        assert.equal(wear(final),true);
        assert.deepEqual(heartbeat(0).after,final.after);
        assert.deepEqual(heartbeat(6000)?.result,result);
        now=42000;
        wear({...final,after:{...final.after,ready:true}});
        assert.equal(heartbeat(44999).after.ready,true);
        assert.equal(heartbeat(45000),undefined);
        wear({...final,key:'next',phase:'pick',result:null});
        assert.equal(heartbeat(45001).after,undefined);
        assert.equal(heartbeat(50000),undefined);
        wear({key:'next',turn:2,host:'friend',pick:1});
        assert.equal(f.client.ringRoom('haqi:camp').inputExpired,false);
        assert.equal(heartbeat(56000).away,true);
        assert.equal(f.client.ringRoom('haqi:camp').inputExpired,true);
    } finally {f.client.stop();}
});

test('已锁定的施法和收奖前的战果可跨短暂挂起，不能提前再约或延长选牌时限',async()=>{
    let now=0;
    const f=fixture(undefined,{now:()=>now});
    try {
        f.client.start();await settle();
        const socket=welcome(f);
        const wear=badge=>f.client.wearRing('haqi:camp',f.assignment.playerId,badge);
        const result={turn:1,helper:'friend',name:'小满',seat:1,pick:1,auto:false,hero:['pass'],ally:['cast','Ice_GlobalShield',0]};
        const final={key:'duel',turn:1,phase:'won',enc:'fire-scout',x:10,y:20,foe:[0,50],
            near:[[10,10,0,'甲','fire'],[10,10,1,'乙','ice']],seat:1,helper:'friend',choices:[],ack:0,result};
        function heartbeat(at) {
            now=at;socket.message({type:'relay',players:[]});f.client.tick();
            return socket.sent.filter(m=>m.type==='appear').at(-1).appearance.ring;
        }
        const play={...final,phase:'play'};
        for(const badge of [{...play,result:null},{...final,result:null},{...final,phase:'pick',turn:2,choices:[['Ice_GlobalShield',0]],ack:1}]) {
            assert.equal(wear(badge),true);
            assert.ok(heartbeat(now));
            assert.equal(heartbeat(now+4500),undefined);
        }
        const start=now;
        wear(play);
        assert.deepEqual(heartbeat(start+6000)?.result,result);
        wear(final);
        for(const ms of [2000,6000,44000]) {
            const waiting=heartbeat(start+6000+ms);
            assert.deepEqual(waiting?.result,result);
            assert.equal(waiting.after,undefined);
        }
        // Collection starts its own window even after a long read of the reward.
        wear({...final,after:{enc:'ice-scout',ready:false}});
        assert.equal(heartbeat(start+56000)?.after.enc,'ice-scout');
        assert.equal(heartbeat(start+95000),undefined);
        wear({...final,key:'different',phase:'lost',helper:'',result:{...result,pick:0,auto:true,away:true}});
        assert.equal(heartbeat(now+6000)?.result.away,true);
        assert.equal(heartbeat(now+39000),undefined);
    } finally { f.client.stop(); }
});

test('server choice survives the same account returning but does not follow a different player',async()=>{
    const f=fixture(()=>Response.json(f.assignment));
    try{
        f.client.start();await settle();welcome(f);
        f.assignment.instanceId=3;
        f.client.switchInstance(3);await settle();welcome(f);
        f.client.stop();f.client.start();await settle();
        assert.equal(JSON.parse(f.requests.at(-1).options.body).instanceId,3);
        welcome(f);
        f.setState({owner:'bob',roleId:'other'});
        f.setCredentials({username:'bob',token:'other-token'});
        Object.assign(f.assignment,{instanceId:7,username:'bob'});
        f.client.tick();await settle();
        const join=JSON.parse(f.requests.at(-1).options.body);
        assert.equal(join.username,'bob');
        assert.equal(Object.hasOwn(join,'instanceId'),false);
        welcome(f);assert.equal(f.client.state.instanceId,7);
    }finally{f.client.stop();}
});
