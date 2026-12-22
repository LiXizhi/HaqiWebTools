import test from 'node:test';
import assert from 'node:assert/strict';
import {visitNotice} from '../js/island_visits_core.js';
import {createIslandVisits,visitData,visitFields} from '../js/social/island_visits.js';
import {createPartnerMail,partnerMailFields} from '../js/social/partner_mail.js';
import {validVisit} from '../server/island_visits.mjs';

const latest='c'.repeat(32),older='b'.repeat(32),first='a'.repeat(32);
const names=['小雨','小满','小禾'];
const members=names.map((name,i)=>({
    id:String(i+1).repeat(32),name,owner:i<2,look:{appearance:i===0?'girl':'boy'},
    sent:-1,received:-1,reply:0,arrived:false,
}));
const target=members[1].id,home={days:2,done:1,decor:[0,-1,1,2]};
const base={people:[],inbox:[],away:null,host:null};
const album=id=>({
    total:3,unread:0,due:'',today:20002,reason:'',
    photo:{id,day:20000,theme:1,home,members,me:0,older:id===latest?older:id===older?first:'',
        newer:id===first?older:id===older?latest:'',plan:null,mineOpen:false,bothOpen:false,retired:false,unread:0},
});
const packet=(id=latest)=>({messages:[],visits:{...base,album:album(id)}});
const request=op=>visitFields({name:'小雨',nearby:[],op});
const fail=status=>Object.assign(Error('fixture'),{status});

test('仅发相片公开编号和对应动作，每种请求均可通过网关校验',()=>{
    const photo=older;
    for (const op of [
        ...['readStars','poll','arrive','reunite'].map(kind=>({kind,photo})),
        ...[0,1,2].map(value=>({kind:'gift',photo,target,value})),
        ...[0,1,2].map(value=>({kind:'propose',photo,value})),
        ...[1,2].map(value=>({kind:'rsvp',photo,value})),
    ]) {
        const projected=request({...op,member:target,look:{appearance:'girl'},name:'drop',other:'discard'});
        assert.deepEqual(projected.op,op);
        assert.deepEqual(partnerMailFields(projected),projected);
        assert.ok(validVisit(projected));
    }
    for (const op of [{kind:'readStars'},{kind:'poll',photo:''},{kind:'poll',photo:'bad'},
        {kind:'arrive',photo:photo.toUpperCase()},{kind:'gift',photo,value:1},{kind:'gift',photo,target,value:3},
        {kind:'propose',photo,value:'0'},{kind:'rsvp',photo,value:0},{kind:'rsvp',photo,value:1.5},
        {kind:'reunite',photo:null},{kind:'delete',photo}]) {
        assert.throws(()=>request(op),e=>e.status===400);
    }
});

test('无需相册的旧客户端仍可串门，合影私密字段不进入页面，双重投影不变',()=>{
    assert.deepEqual(visitData(base,[]),base);
    const raw=packet().visits,photo=raw.album.photo;
    const plan=photo.plan={by:target,day:20002,slot:0};
    photo.members=members.map((m,i)=>({...m,account:'discard',look:{...m.look,owner:'discard',
        headId:'photo-personal-boy',bodyId:'PHOTO-test',customHead:{url:'drop'}},received:i===1?0:-1}));
    photo.plan={...plan,channel:'discard'};
    photo.home={...home,secret:'discard'};
    photo.channel='discard';
    photo.unread=raw.album.unread=1;
    raw.album.reason='stars';
    raw.album.due=latest;
    const result=visitData(raw,[]);
    const clean=album(latest);
    clean.unread=clean.photo.unread=1;
    clean.reason='stars';
    clean.due=latest;
    clean.photo.plan=plan;
    clean.photo.members=members.map((m,i)=>({...m,received:i===1?0:-1}));
    assert.deepEqual(result.album,clean);
    assert.deepEqual(visitData(result,[]),result);
    assert.notEqual(result.album.photo.home.decor,home.decor);
    assert.notEqual(result.album.photo.members[0].look,photo.members[0].look);
});

test('今天的约定和未读星可指向不同合影，旧服务端可以省略未读照片编号',()=>{
    const raw=packet().visits;
    Object.assign(raw.album,{unread:1,unreadPhoto:older,due:latest,reason:'today'});
    const view=visitData(visitData(raw,[]),[]);
    assert.equal(view.album.unreadPhoto,older);
    assert.equal(view.album.due,latest);
    assert.equal(visitNotice(view),'今天重聚');
    for (const unreadPhoto of ['',null,'bad',older.toUpperCase()]) {
        raw.album.unreadPhoto=unreadPhoto;
        assert.throws(()=>visitData(raw,[]),e=>e.status===502);
    }
    delete raw.album.unreadPhoto;
    assert.deepEqual(visitData(raw,[]),raw);
    raw.album.unread=0;
    assert.ok(!('unreadPhoto' in visitData(raw,[]).album));
    raw.album.unreadPhoto=older;
    assert.throws(()=>visitData(raw,[]),e=>e.status===502);
});

test('新合影的重聚标记和旧约已兑现标记经两次投影后仍可独立识别',()=>{
    for (const flags of [{reunion:true},{fulfilled:true},{reunion:true,fulfilled:true}]) {
        const raw=packet().visits;
        Object.assign(raw.album.photo,flags);
        const view=visitData(visitData(raw,[]),[]);
        assert.deepEqual(view,raw);
    }
});

test('旧照已达成时不再提示旧约，仍会提示新星和另一张合影的约会',()=>{
    const view=packet().visits,a=view.album;
    a.photo.fulfilled=true;
    a.photo.plan={by:target,day:a.today,slot:0};
    a.photo.members=members.map((m,i)=>i===0?{...m,reply:1,arrived:true}:m);
    assert.equal(visitNotice(view),'');
    a.due=latest;
    delete a.reason;
    assert.equal(visitNotice(view),'');
    a.reason='today';
    assert.equal(visitNotice(view),'');
    a.reason='stars';a.unread=1;
    assert.equal(visitNotice(view),'收到纪念星');
    a.due=older;a.reason='today';
    assert.equal(visitNotice(view),'今天重聚');
    a.reason='pending';a.unread=0;
    assert.equal(visitNotice(view),'庆典之约');
});

test('照片成员、星星、日程、装扮、索引和外观字段必须有效',()=>{
    const good=album(latest);
    const project=a=>visitData({...base,album:a},[]);
    for (const bad of [{total:0},{today:-1},{unread:-1},{due:'bad'},{reason:'other'},{photo:null}])
        assert.throws(()=>project({...good,...bad}),e=>e.status===502);
    const invalidMember=patch=>({members:[{...members[0],...patch},...members.slice(1)]});
    for (const bad of [{id:'invalid'},{theme:3},{day:0},{older:latest},{newer:older},{me:3},{me:-1},
        {home:{...home,decor:[0,1,2,3]}},{plan:{by:target,day:19999,slot:0}},
        {plan:{by:latest,day:20001,slot:0}},{plan:{by:target,day:20001,slot:3}},
        {members:members.slice(0,2)},{mineOpen:0},{retired:'false'},{unread:1},{reunion:'true'},{fulfilled:1},
        ...[{id:target},{look:{appearance:'girl',headId:'../../bad'}},{name:'invalid\nname'},
            {sent:3},{received:-2},{reply:3},{arrived:0},{owner:false}].map(invalidMember)])
        assert.throws(()=>project({...good,photo:{...good.photo,...bad}}),e=>e.status===502);
});

test('通知支持跨页的约会和未读星提示，优先显示请帖或正在进行的庆典',()=>{
    const view={...base,album:album(latest)},a=view.album;
    a.due=older;
    a.reason='tomorrow';
    assert.equal(visitNotice(view),'');
    a.reason='pending';
    assert.equal(visitNotice(view),'庆典之约');
    a.reason='today';a.unread=2;
    assert.equal(visitNotice(view),'今天重聚');
    a.reason='stars';a.unread=2;
    assert.equal(visitNotice(view),'收到纪念星');
    assert.equal(visitNotice({...view,inbox:[members[0]]}),'收到请帖');
    assert.equal(visitNotice({...view,party:{phase:'play',me:1}}),'星空庆典');
    assert.equal(visitNotice({...view,party:{phase:'won',me:1}}),'收到纪念星');
    // Earlier servers can omit the reason when the selected photo is due.
    delete a.reason;
    a.unread=0;a.due=latest;
    a.photo.plan={by:target,day:a.today,slot:1};
    assert.equal(visitNotice(view),'庆典之约');
    a.photo.members=members.map((m,i)=>i===0?{...m,reply:1}:m);
    assert.equal(visitNotice(view),'今天重聚');
    a.photo.retired=true;
    assert.equal(visitNotice(view),'');
});

async function fixture(owner=false) {
    const roleStore={owner:'local',catalog:{activeId:'hero'}};
    const visits=createIslandVisits(),office={},calls=[];
    const room={selfId:'local-1',instanceId:1,peers:[]};
    const server={
        connected:true,duetRoom:()=>room,
        reply:op=>packet(op.photo),
        async partnerMail(req) {
            calls.push(req);
            if (req.action==='list') return {messages:[]};
            return server.reply(req.op);
        },
    };
    if (owner) {
        office.client=createPartnerMail();
        assert.ok(await office.client.tick(server,'a1'.repeat(32),0));
    }
    const save={zone:'camp',name:'小雨',appearance:'girl',headId:'elf-girl',bodyId:'female3',
        customHead:{url:'discard'},languageLearning:{native:'discard'}};
    const ctx={stage:'world',gameServerSession:server,save,roleStore};
    const tick=ms=>visits.tick(ctx,office,ms);
    visits.setVisible(true);
    await tick(0);
    return {visits,calls,tick,server,save,roleStore,office};
}

test('开局与报名时仅携带本人基础装扮，投递和重聚沿用各自的主人或普通来宾身份',async()=>{
    for (const owner of [true,false]) {
        const {save,visits,calls,tick,office}=await fixture(owner);
        const op=owner?{kind:'party'}:{kind:'joinParty',party:latest};
        const model=office.client?.model;
        assert.equal(await visits.change({...op,look:{appearance:'boy'}}),'saved');
        assert.deepEqual(calls.at(-1).op,{...op,look:{appearance:'girl',headId:'elf-girl',bodyId:'female3'}});
        save.headId='photo-private-girl';save.bodyId='invalid/asset';
        await tick(300);
        await visits.change(op);
        assert.deepEqual(calls.at(-1).op,{...op,look:{appearance:'girl'}});
        for (const action of [{kind:'gift',photo:latest,target,value:2},{kind:'reunite',photo:latest}]) {
            assert.equal(await visits.change(action),'saved');
            assert.deepEqual(calls.at(-1).op,action);
        }
        for (const req of calls.filter(c=>c.action==='visit')) {
            assert.equal('channel' in req,owner);
            assert.ok(validVisit(req));
            if (owner) assert.ok(req.channel===calls[0].channel);
        }
        assert.equal(office.client?.model,model);
    }
});

test('选中旧合影后保留页面，不会自动标为已读，关闭面板或返回最新才恢复默认',async()=>{
    const {visits,tick,calls}=await fixture(true);
    assert.equal(visits.data.album.photo.id,latest);
    assert.equal(await visits.selectPhoto(older),'saved');
    const old=visits.data;
    await tick(2500);
    assert.deepEqual(calls.at(-1).op,{kind:'poll',photo:older});
    assert.equal(visits.data,old);
    assert.equal(await visits.change({kind:'friend',target}),'saved');
    assert.equal(visits.data.album.photo.id,older);
    await visits.refresh();
    assert.equal(visits.data.album.photo.id,older);
    assert.ok(!calls.some(c=>c.op?.kind==='readStars'));
    assert.equal(await visits.change({kind:'readStars',photo:older}),'saved');
    assert.deepEqual(calls.at(-1).op,{kind:'readStars',photo:older});
    assert.equal(await visits.selectPhoto(''),'saved');
    assert.deepEqual(calls.at(-1).op,{kind:'poll'});
    assert.equal(visits.data.album.photo.id,latest);
    await visits.selectPhoto(first);
    visits.setVisible(false);
    await tick(2510);
    assert.deepEqual(calls.at(-1).op,{kind:'poll'});
    assert.equal(visits.data.album.photo.id,latest);
});

test('从旧合影组队后仍停在该页，发心愿后轮询同步队员且不影响相册或信箱',async()=>{
    for (const owner of [false,true]) {
        const {visits,calls,tick,server,office}=await fixture(owner);
        const mail=office.client?.model,squad='d'.repeat(32),day=20002;
        const team={id:squad,name:2,photo:older,today:day,week:day-(day+3)%7,days:0,xp:0,awards:[0,0,0],me:0,
            members:members.map(({id,name},i)=>({id,name,joined:i===0,wish:-1,answered:''}))};
        await visits.selectPhoto(older);
        server.reply=op=>{
            const response=packet(op.photo);
            if (op.kind==='wishSquad') {team.members[0].wish=op.value;team.xp++;}
            response.visits.squad=team;
            return response;
        };
        const targets=members.slice(1).map(m=>m.id);
        assert.equal(await visits.change({kind:'formSquad',photo:older,targets,value:2}),'saved');
        assert.equal(visits.data.album.photo.id,older);
        assert.equal(visits.data.squad.members[1].joined,false);
        team.members[1].joined=team.members[2].joined=true;
        const count=calls.length;
        await tick(1249);
        assert.equal(calls.length,count);
        await tick(1250);
        assert.equal(calls.length,count+1);
        assert.deepEqual(calls.at(-1).op,{kind:'poll',photo:older});
        assert.equal(visits.data.squad.members[1].joined,true);
        const wish={kind:'wishSquad',squad,day,value:12};
        assert.equal(await visits.change(wish),'saved');
        assert.deepEqual(calls.at(-1).op,wish);
        assert.equal(visits.data.album.photo.id,older);
        assert.equal(visits.data.squad.xp,1);
        await visits.refresh();
        assert.deepEqual(calls.at(-1).op,{kind:'poll',photo:older});
        assert.equal(visits.data.squad.members[0].wish,12);
        assert.ok(calls.every(req=>('channel' in req)===owner));
        assert.equal(office.client?.model,mail);
    }
});

test('有合影时即使独自在营地，隐藏的纪念册也会在八秒内刷新新星提醒',async()=>{
    const {visits,calls,tick,server}=await fixture();
    visits.setVisible(false);
    server.reply=()=>{
        const response=packet();
        Object.assign(response.visits.album,{unread:1,due:older,reason:'stars'});
        return response;
    };
    await tick(7999);
    assert.equal(calls.length,1);
    await tick(8000);
    assert.equal(calls.length,2);
    assert.equal(visitNotice(visits.data),'收到纪念星');
});

test('翻页或关面板、换角色时淘汰晚到的旧照片，错误编号不发送，失效的照片回退最新',async()=>{
    for (const mode of ['next','close','role']) {
        const {server,roleStore,visits,tick}=await fixture();
        let release;
        server.reply=op=>op.photo===older?new Promise(resolve=>{release=resolve;}):packet(op.photo);
        const pending=visits.selectPhoto(older);
        if (mode==='next') await visits.selectPhoto(first);
        else if (mode==='close') visits.setVisible(false);
        else roleStore.catalog.activeId='other';
        await tick(100);
        release(packet(older));
        assert.equal(await pending,'stale');
        assert.equal(visits.data.album.photo.id,mode==='next'?first:latest);
    }
    const {calls,visits,server}=await fixture();
    server.reply=op=>{if (op.photo) throw fail(403);return packet();};
    assert.equal(await visits.selectPhoto('../'),'error');
    assert.equal(calls.length,1);
    assert.equal(await visits.selectPhoto(older),'conflict');
    assert.equal(visits.status,'ready');
    assert.equal(visits.data.album.photo.id,latest);
    assert.deepEqual(calls.slice(1).map(c=>c.op),[{kind:'poll',photo:older},{kind:'poll'}]);
});
