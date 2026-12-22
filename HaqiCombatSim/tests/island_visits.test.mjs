import test from 'node:test';
import assert from 'node:assert/strict';
import {createIslandVisits,visitFields,visitData} from '../js/social/island_visits.js';
import {createPartnerMail} from '../js/social/partner_mail.js';

const target='a'.repeat(32),actor='verified-2';
const card={id:target,name:'同名伙伴'};
const person={...card,playerId:actor,friend:'none',buddy:'none',near:true,invited:false};
const empty=()=>({people:[],inbox:[],host:null,away:null});
const host={mine:true,other:true,open:true,lights:3,guests:[{...card,cheer:-1}]};
const away={...card,days:3,done:1,decor:[0,1,-1,2],cheer:1};
const row=id=>({id,position:{x:20,y:50},profile:{name:'同名伙伴'}});
const failure=status=>Object.assign(Error('fixture'),{status});

function fixture() {
    const calls=[],office={};
    const room={selfId:'verified-1',instanceId:1,peers:[row(actor)]};
    const server={
        connected:true,
        duetRoom:id=>id==='haqi:camp'?room:null,
        response:()=>({messages:[],visits:{...empty(),people:[person]}}),
        async partnerMail(value) {
            calls.push(structuredClone(value));
            return server.response(value);
        },
    };
    const ctx={gameServerSession:server,roleStore:{owner:'fixture',catalog:{activeId:'hero'}},
        stage:'world',save:{zone:'camp',name:'星愿',position:{x:20,y:20}}};
    const visits=createIslandVisits();
    return {ctx,office,room,server,calls,visits,tick:ms=>visits.tick(ctx,office,ms)};
}

test('报名者从后台回营地立即拉取登船倒计时，重连重新验证，离开报名后恢复普通轮询',async()=>{
    const {tick,server,calls,visits,room}=fixture();
    const id='1'.repeat(32),run='2'.repeat(32),member='3'.repeat(32);
    const next={target,run,mine:'星愿',other:'',yes:true,seconds:0};
    const harbor={open:true,visiting:'',guests:0,gifts:[0,0,0],wins:1,book:[],raid:null,next,
        ships:[{id:target,name:0,gear:[-1,-1,-1,-1],shine:[0,0,0,0],guests:0,visitors:0,
            sent:-1,received:-1,friends:true,busy:false}]};
    const squad={id,name:1,photo:run,today:20806,week:20801,me:0,xp:0,awards:[0,0,0],days:0,
        members:[{name:'星愿',joined:true,id:member,wish:-1,answered:''}],harbor};
    server.response=()=>({visits:{...empty(),squad}});
    await tick(0);
    assert.ok(visits.data.squad.harbor.next.yes);
    tick(300);
    assert.equal(calls.length,1);
    harbor.raid={target,run,host:true,phase:'lobby',me:-1,mine:[],other:[],incoming:-1,out:-1,from:-1};
    next.seconds=45;
    await tick(1350);
    assert.equal(visits.data.squad.harbor.next.seconds,45);
    await tick(2149);
    assert.equal(calls.length,2);
    next.seconds=44;
    await tick(2150);
    assert.equal(visits.data.squad.harbor.next.seconds,44);
    server.connected=false;
    tick(2160);
    assert.equal(visits.data,null);
    server.connected=true;
    room.selfId='reconnected-1';
    next.seconds=17;
    await tick(29160);
    assert.equal(visits.data.squad.harbor.next.seconds,17);
    assert.equal(visits.data.squad.harbor.raid.me,-1);
    delete harbor.next;
    await tick(29960);
    for (let t=30000;t<37960;t+=100) tick(t);
    assert.equal(calls.length,5);
    await tick(37960);
    assert.equal(calls.length,6);
    assert.ok(calls.every(r=>r.op.kind==='poll'));
});

test('无搭档也能在营地收到好友申请，展示名相同时用本分线连接号定位对方',async()=>{
    const {tick,room,server,calls,visits}=fixture();
    room.peers=[];
    server.response=()=>({messages:[],visits:{...empty(),people:[{...person,friend:'received',private:'discard'}]}});
    await tick(0);
    assert.deepEqual(calls,[{action:'visit',name:'星愿',nearby:[],op:{kind:'poll'}}]);
    assert.equal(visits.status,'ready');
    assert.deepEqual(visits.data.people,[{...person,friend:'received',near:false,playerId:''}]);
    room.peers=[row(actor),row('same-name')];
    await tick(500);
    assert.equal(visits.data.people[0].playerId,actor);
    assert.equal(visits.data.people[0].near,true);
    room.peers=[row('same-name')];
    await tick(1000);
    assert.equal(visits.data.people[0].playerId,'');
    assert.equal(visits.data.people[0].near,false);
    room.peers=[row(actor)];
    room.instanceId++;
    await tick(1300);
    assert.ok(visits.data.people[0].near);
});

test('接受中关闭弹窗会在入岛回包后离开，不会替新角色执行退出',async()=>{
    for (const switchRole of [false,true]) {
        const {tick,server,visits,calls,ctx}=fixture();
        await tick(0);
        let finish;
        server.response=({op})=>op.kind==='accept'?new Promise(resolve=>{finish=resolve;})
            :{messages:[],visits:empty()};
        const result=visits.change({kind:'accept',target});
        visits.dismiss();
        if (switchRole) {ctx.roleStore.catalog.activeId='new';await tick(100);}
        finish({messages:[],visits:{...empty(),away}});
        assert.equal(await result,switchRole?'stale':'saved');
        assert.equal(calls.at(-1).op.kind,switchRole?'poll':'leave');
        assert.equal(visits.data.away,null);
    }
});

test('隐藏和可见两种节奏独立于帧频，数据相同则保留渲染引用，最近只发送 16 人',async()=>{
    const {tick,room,calls,visits}=fixture();
    room.peers=Array.from({length:24},(_,i)=>({id:'peer-'+i,position:{x:20+i,y:20}}));
    room.peers.push(row(room.selfId),row('bad id'));
    await tick(0);
    const first=visits.data;
    assert.equal(calls[0].nearby.length,16);
    assert.ok(calls[0].nearby.includes('peer-0') && !calls[0].nearby.includes('peer-23'));
    for (let i=10;i<8000;i+=10) tick(i);
    assert.equal(calls.length,1);
    await tick(8000);
    assert.equal(calls.length,2);
    assert.equal(visits.data,first);
    visits.setVisible(true);
    await tick(8100);
    await tick(10599);
    assert.equal(calls.length,3);
    await tick(10600);
    assert.equal(calls.length,4);
    assert.equal(visits.data,first);
});

test('未登录、标题、非营地和失去连接时不发请求，并清除上一个角色的信息',async()=>{
    for (const stop of [
        f=>f.ctx.roleStore.owner=null,
        f=>f.ctx.roleStore.catalog.activeId='lobby',
        f=>f.ctx.stage='title',
        f=>f.ctx.save.zone='forest',
        f=>f.server.connected=false,
        f=>f.server.duetRoom=()=>null,
    ]) {
        const f=fixture();
        await f.tick(0);
        assert.ok(f.visits.data);
        stop(f);
        f.tick(9000);
        await f.visits.refresh();
        assert.equal(f.visits.status,'idle');
        assert.equal(f.visits.data,null);
        assert.equal(await f.visits.change({kind:'leave'}),'stale');
        assert.equal(f.calls.length,1);
    }
});

test('用户点击至下一帧之间角色或分线已切换，旧操作不发往新会话',async()=>{
    for (const change of [f=>f.ctx.roleStore.owner='other',f=>f.ctx.roleStore.catalog.activeId='new-role',
        f=>f.room.instanceId++,f=>f.room.selfId='new-connection']) {
        const f=fixture();
        await f.tick(0);
        change(f);
        assert.equal(await f.visits.change({kind:'remove',target}),'stale');
        assert.equal(f.calls.length,1);
    }
});

test('信箱首轮列表尚未确认时为访客，确认后主人可开门，操作不改信箱状态',async()=>{
    const {tick,server,calls,visits,office}=fixture();
    let release;
    const pending=new Promise(resolve=>{release=resolve;});
    server.response=req=>req.action==='list'?pending:
        {messages:[],visits:{...empty(),host:{...host,extra:'discard'},inbox:[card],channel:'discard'}};
    const client=office.client=createPartnerMail();
    const listing=client.tick(server,'a1'.repeat(32),0);
    await tick(0);
    const guest=calls.find(c=>c.action==='visit');
    assert.equal('channel' in guest,false);
    await assert.rejects(client.visit({name:'星愿',nearby:[],op:{kind:'poll'}}));
    release({messages:[]});
    assert.ok(await listing);
    const before=client.model;
    await tick(100);
    const channel=calls.find(c=>c.action==='list').channel;
    assert.ok(calls.at(-1).channel===channel);
    assert.equal(await visits.change({kind:'open',note:'discard'}),'saved');
    assert.deepEqual(calls.at(-1).op,{kind:'open'});
    assert.ok(calls.at(-1).channel===channel);
    assert.equal(client.model,before);
    assert.deepEqual(visits.data.host,host);
    assert.ok(!('channel' in visits.data) && !('yard' in visits.data.host));
});

test('回礼小院传花卉编号，邀请与互加仅传公开名片编号，赞美只传枚举',async()=>{
    const {tick,server,calls,visits}=fixture();
    const yard={mine:true,other:false,open:true,lights:0,guests:[],yard:0};
    server.response=()=>({messages:[],visits:{...empty(),host:yard,away:{...away,yard:2}}});
    await tick(0);
    assert.deepEqual(visits.data.host,yard);
    assert.deepEqual(visits.data.away,{...away,yard:2});
    for (const op of [{kind:'open',value:0},{kind:'close'},{kind:'leave'},{kind:'cheer',value:2},
        ...['invite','accept','decline','friend','remove','buddy','unbuddy'].map(kind=>({kind,target}))]) {
        assert.equal(await visits.change({...op,secret:'discard'}),'saved');
        assert.deepEqual(calls.at(-1),{action:'visit',name:'星愿',nearby:[actor],op});
    }
    const count=calls.length;
    for (const op of [{kind:'open'},{kind:'open',value:3},{kind:'cheer',value:-1},
        {kind:'friend',target:actor},{kind:'message',text:'no'},{kind:'poll'}]) {
        assert.equal(await visits.change(op),'error');
    }
    assert.equal(calls.length,count);
});

test('旧查询不能覆盖新动作，换角色和换分线时忽略延迟返回',async()=>{
    const f=fixture();
    let release;
    const pending=new Promise(resolve=>{release=resolve;});
    f.server.response=({op})=>op.kind==='poll'?pending:{messages:[],visits:{...empty(),host}};
    const old=f.tick(0);
    assert.equal(f.visits.status,'loading');
    assert.equal(await f.visits.change({kind:'friend',target}),'saved');
    release({messages:[],visits:empty()});
    await old;
    assert.deepEqual(f.visits.data.host,host);
    for (const switchTo of [()=>f.ctx.roleStore.catalog.activeId='hero-2',()=>f.room.instanceId++]) {
        f.server.response=()=>new Promise(resolve=>{release=resolve;});
        const change=f.visits.change({kind:'remove',target});
        assert.ok(f.visits.busy);
        assert.equal(await f.visits.change({kind:'friend',target}),'error');
        switchTo();
        f.server.response=()=>({messages:[],visits:empty()});
        await f.tick(f.room.instanceId*1000);
        release({messages:[],visits:{...empty(),inbox:[card]}});
        assert.equal(await change,'stale');
        assert.equal(f.visits.busy,false);
        assert.deepEqual(f.visits.data,empty());
    }
});

test('邀请失效后重新拉取，旧游戏服与异常响应均不冒充已保存',async()=>{
    const {tick,server,visits,calls}=fixture();
    await tick(0);
    server.response=()=>{throw failure(409);};
    assert.equal(await visits.change({kind:'accept',target}),'conflict');
    server.response=()=>({messages:[],visits:empty()});
    await tick(1);
    assert.deepEqual(visits.data,empty());
    server.response=()=>({messages:[],visits:{...empty(),people:[{...person,buddy:'fake'}]}});
    assert.equal(await visits.change({kind:'buddy',target}),'error');
    assert.equal(visits.status,'error');
    server.response=()=>{throw failure(400);};
    await visits.refresh();
    assert.equal(visits.status,'unavailable');
    const count=calls.length;
    await tick(100000);
    assert.equal(calls.length,count);
});

test('互访请求和结果都按字段与数量校验，不泄漏信箱地址或额外资料',()=>{
    const valid={name:'访客',nearby:[actor],op:{kind:'poll'}};
    for (const bad of [{channel:null},{name:'A\nB'},{name:'你'.repeat(25)},
        {nearby:Array(17).fill(actor)},{nearby:['bad id']},{op:{kind:'invite',target:target.toUpperCase()}}]) {
        assert.throws(()=>visitFields({...valid,...bad}),err=>err.status===400);
    }
    for (const bad of [{people:Array(65).fill(person)},{people:[person,person]},
        {people:[{...person,near:'true'}]},{inbox:Array(9).fill(card)},{inbox:[{...card,id:'invalid'}]},
        {host:{...host,guests:Array(9).fill(card)}},{host:{...host,lights:-1}},{host:{...host,other:0}},
        {host:{...host,yard:3}},{away:{...away,days:0.5}},{away:{...away,decor:[1,2,3,4]}},
        {away:{...away,done:4}},{away:{...away,cheer:3}},{host:{...host,coowner:'wrong'}},
        {people:[{...person,here:'false'}]},{away:{...away,coowner:card.id}},{away:{...away,coowner:'wrong'}}]) {
        assert.throws(()=>visitData({...empty(),...bad},[actor]),err=>err.status===502);
    }
});

const partyId='d'.repeat(32);
function celebration(phase,me=0) {
    const round=phase==='lobby'?0:phase==='play'?1:2;
    const members=['北星','南星','流星'].map((name,i)=>({
        id:String(i+1).repeat(32),name,owner:i<2,sent:round>0,step:round===2?2:0,lit:phase==='won',
    }));
    const playing=phase==='play' && me>=0;
    return {id:partyId,phase,round,theme:1,me,members,out:playing?[0]:[],incoming:playing?[2]:[]};
}

async function partyFixture(phase,me=0,guest=false) {
    const f=fixture();
    if (!guest) {
        f.office.client=createPartnerMail();
        await f.office.client.tick(f.server,'a1'.repeat(32),0);
    }
    const state={...empty(),...(guest?{away}:{host}),party:celebration(phase,me)};
    f.server.response=({op})=>({messages:[],visits:op.kind==='poll'?state:empty()});
    f.visits.setVisible(true);
    await f.tick(0);
    assert.equal(f.visits.data.party.phase,phase);
    return {...f,state};
}

test('庆典可见时每秒轮询一次，频繁路过不增加请求，隐藏后慢轮询，断线清除',async()=>{
    const {tick,room,calls,server,visits}=await partyFixture('play',2,true);
    const first=visits.data;
    for (let i=1;i<=240;i++) {
        room.peers=[row('peer-'+i)];
        await tick(i*250);
    }
    assert.equal(calls.length,61);
    assert.equal(visits.data,first);
    visits.setVisible(false);
    await tick(67999);
    assert.equal(calls.length,61);
    await tick(68000);
    assert.equal(calls.length,62);
    server.connected=false;
    await tick(68001);
    assert.equal(visits.data,null);
    assert.equal(visits.status,'idle');
    await visits.dismiss();
    assert.equal(calls.length,62);
});

test('庆典关面板时主人仅退出未结束的已报名场次，访客直接离岛',async()=>{
    for (const phase of ['lobby','play','light','won']) {
        for (const me of [0,-1,2]) {
            const guest=me===2;
            const {visits,calls}=await partyFixture(phase,me,guest);
            const count=calls.length;
            await visits.dismiss();
            const expected=guest?[{kind:'leave'}]:me===0 && phase!=='won'?[{kind:'exitParty',party:partyId}]:[];
            assert.deepEqual(calls.slice(count).map(c=>c.op),expected);
            if (guest) assert.ok(calls.every(c=>!('channel' in c)));
        }
    }
});

test('报名、开新局或传星期间关闭会在回包后退席，换号时不向新会话补发',async()=>{
    for (const op of [{kind:'joinParty',party:partyId},{kind:'party'},{kind:'sendStar',party:partyId,round:1}]) {
        for (const switchRole of [false,true]) {
            const phase=op.kind==='party'?'won':op.kind==='joinParty'?'lobby':'play';
            const {visits,calls,ctx,tick,server}=await partyFixture(phase,phase==='lobby'?-1:0);
            let finish;
            server.response=({op:action})=>action.kind===op.kind?new Promise(resolve=>{finish=resolve;})
                :{messages:[],visits:empty()};
            const result=visits.change(op);
            visits.dismiss();
            if (switchRole) {ctx.roleStore.catalog.activeId='next-role';await tick(100);}
            const party=celebration(phase==='play'?'play':'lobby');
            if (op.kind==='party') party.id='e'.repeat(32);
            finish({messages:[],visits:{...empty(),host,party}});
            assert.equal(await result,switchRole?'stale':'saved');
            assert.deepEqual(calls.at(-1).op,switchRole?{kind:'poll'}:{kind:'exitParty',party:party.id});
            assert.equal(visits.data.party,undefined);
        }
    }
});

test('同时关面板遇到重组，主人只在仍留座的新大厅补退一次',async()=>{
    for (const me of [0,-1]) {
        const {server,visits,calls}=await partyFixture('play');
        const next={...celebration('lobby',me),id:'b'.repeat(32)};
        next.members.pop();
        server.response=({op})=>{
            if (op.kind==='exitParty') throw failure(409);
            return {messages:[],visits:{...empty(),host,party:next}};
        };
        visits.setVisible(false);
        await visits.dismiss();
        assert.deepEqual(calls.filter(c=>c.op?.kind==='exitParty').map(c=>c.op.party),
            me<0?[partyId]:[partyId,next.id]);
    }
});

test('选错图案不推进，冲突后重新获取口令再答，复用已确认信箱且不改变已读状态',async()=>{
    const {server,office,visits,state,calls,tick}=await partyFixture('play');
    const model=office.client.model;
    const pick={kind:'pickStar',party:partyId,step:0,round:1,value:2};
    server.response=({op})=>{
        if (op.kind==='pickStar' && op.value!==2) throw failure(409);
        if (op.kind==='pickStar') state.party.members[0].step=1;
        return {messages:[],visits:{...state,record:{wins:4,best:3}}};
    };
    assert.equal(await visits.change({...pick,value:1}),'conflict');
    assert.equal(visits.data.party.members[0].step,0);
    await tick(1);
    assert.equal(calls.at(-1).op.kind,'poll');
    assert.equal(await visits.change({...pick,code:'drop'}),'saved');
    assert.deepEqual(calls.at(-1).op,pick);
    assert.equal(visits.data.party.members[0].step,1);
    assert.deepEqual(visits.data.record,{wins:4,best:3});
    assert.ok(calls.every(c=>c.channel===calls[0].channel));
    assert.equal(office.client.model,model);
});
