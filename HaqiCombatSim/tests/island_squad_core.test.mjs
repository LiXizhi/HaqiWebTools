import test from 'node:test';
import assert from 'node:assert/strict';
import {squadDays,squadLevel,squadTheme,squadThresholds,squadLetters,squadMailNotice} from '../js/island_squad_core.js';
import {createIslandVisits,visitData,visitFields} from '../js/social/island_visits.js';
import {partnerMailFields} from '../js/social/partner_mail.js';
import {visitNotice} from '../js/island_visits_core.js';
import {validVisit} from '../server/island_visits.mjs';

const squad='a'.repeat(32),photo='b'.repeat(32),day=20000,week=day-(day+3)%7;
const [self,target,third,other,departed]=['1','2','3','4','5'].map(s=>s.repeat(32));
const base={people:[],inbox:[],away:null,host:null};
const members=[
    {id:self,name:'风铃',joined:true,wish:0,answered:target},
    {id:target,name:'风铃',joined:true,wish:24,answered:departed},
    {id:third,name:'月亮',joined:true,wish:-1,answered:target},
    {id:other,name:'星星',joined:false,wish:-1,answered:''},
];
const row={id:squad,name:0,photo,today:day,week,days:7,xp:11,awards:[0,1,0],me:0,members};
const fields=op=>visitFields({name:'风铃',nearby:[],op});
const project=value=>visitData({...base,squad:value},[]);

test('周一换一张星图，七天只数点亮过的日子，成长等级按累计经验封顶',()=>{
    assert.deepEqual(squadThresholds,[0,6,12,24,48]);
    for (let n=1;n<=12;n++) {
        const monday=7*n-3;
        assert.equal(squadTheme(monday),n%3);
        for (let i=0;i<7;i++) {
            const today=monday+i;
            assert.equal(project({...row,today,week:monday}).squad.week,monday);
        }
    }
    for (let bits=0;bits<128;bits++)
        assert.equal(squadDays(bits),bits.toString(2).replaceAll('0','').length);
    for (const [xp,level] of [[0,1],[5,1],[6,2],[11,2],[12,3],[23,3],[24,4],[47,4],[48,5],[1000,5]])
        assert.equal(squadLevel(xp),level);
});

test('小队指令投影仅含动作必需的字段，不传经验、外观、姓名或队员名单',()=>{
    for (const op of [
        {kind:'formSquad',photo,targets:[target,third],value:0},
        {kind:'formSquad',photo,targets:[target,third,other],value:2},
        {kind:'inviteSquad',squad,photo,target},
        {kind:'releaseSquad',squad,target:other},
        ...['joinSquad','declineSquad','leaveSquad'].map(kind=>({kind,squad})),
        ...[0,6,17,24].flatMap(value=>[{kind:'wishSquad',squad,day,value},
            {kind:'answerSquad',squad,day,target,value}]),
    ]) {
        const safe=fields({...op,xp:200,awards:[9,9,9],members,look:{appearance:'boy'},name:'discard'});
        assert.deepEqual(safe.op,op);
        assert.ok(validVisit(safe));
        assert.deepEqual(partnerMailFields(safe),safe);
        if (op.targets) assert.notEqual(safe.op.targets,op.targets);
    }
    assert.deepEqual(fields({kind:'joinSquad',squad,photo,day,target,value:2}).op,{kind:'joinSquad',squad});
    assert.deepEqual(fields({kind:'releaseSquad',squad,target:other,day,photo,used:3}).op,
        {kind:'releaseSquad',squad,target:other});
});

test('拒绝重复、过多和缺失的邀请目标，心愿和回应必须带合法日期与两图案编码',()=>{
    const form={kind:'formSquad',photo,value:1,targets:[target,third]};
    const answer={kind:'answerSquad',squad,day,target,value:1};
    for (const bad of [
        ...[[target],[target,target],[target,third,other,departed],[target,'bad'],Array(2)].map(targets=>({...form,targets})),
        {...form,value:3},{...form,photo:null},{kind:'inviteSquad',photo,squad},{kind:'inviteSquad',target,squad},
        {kind:'joinSquad',squad:squad.toUpperCase()},{kind:'declineSquad',squad:''},{kind:'leaveSquad'},
        {kind:'releaseSquad',squad},{kind:'releaseSquad',target},{kind:'releaseSquad',squad,target:'bad'},
        {kind:'wishSquad',squad,value:0},{kind:'wishSquad',squad,value:25,day},{...answer,target:undefined},
        {...answer,value:-1},{...answer,value:'5'},{...answer,day:0},{...answer,day:0.5},{...answer,squad:'bad'},
    ]) assert.throws(()=>fields(bad),e=>e.status===400);
});

test('隔夜心愿的三种指令经两次投影，只提交原许愿日、对方和动作要求的图案或寄语',()=>{
    const baseOp={squad,day:day-1,target};
    const letter={...baseOp,kind:'letterSquad',value:24,tone:0};
    const thank={...baseOp,kind:'thankSquad',value:0};
    const read={...baseOp,kind:'readSquad'};
    for (const op of [letter,{...letter,value:0,tone:2},thank,{...thank,value:2},read]) {
        const req=fields({value:8,tone:2,...op,owner:self,writer:third,thanks:1,read:true,role:'drop'});
        assert.deepEqual(req.op,op);
        assert.deepEqual(partnerMailFields(req),req);
        assert.ok(validVisit(req));
        for (const patch of [{day:0},{day:1.5},{target:''},{target:undefined},{squad:'fake'}])
            assert.throws(()=>fields({...op,...patch}),e=>e.status===400);
    }
    for (const tone of [-1,3,1.1,'0',null,undefined]) {
        assert.throws(()=>fields({...letter,tone}),e=>e.status===400);
        assert.throws(()=>fields({...thank,value:tone}),e=>e.status===400);
    }
    for (const value of [-1,25,2.5,null,'0']) assert.throws(()=>fields({...letter,value}),e=>e.status===400);
});

const waiting={day:day-1,owner:target,wish:0,writer:'',tone:-1,thanks:-1};
const mine={...waiting,owner:self,wish:24};
const received={...mine,day:day-7,writer:target,tone:0};
const thanked={...waiting,day:day-2,writer:self,tone:2,thanks:0};

test('营地先提示待回谢的信，再提示未读回谢和待补心愿，排序保留同日顺序且不改原信箱',()=>{
    const otherWish={...waiting,owner:third};
    const recent={...received,day:day-2};
    const read={...thanked,day:day-3,read:true};
    const sent={...thanked,day:day-4,thanks:-1};
    const letters=Object.freeze([mine,read,waiting,thanked,sent,received,otherWish,recent]);
    const team={...row,letters};
    assert.deepEqual(squadLetters(team),[recent,received,thanked,waiting,otherWish,mine,read,sent]);
    assert.notEqual(squadLetters(team),letters);
    assert.equal(squadMailNotice(team),'letter');
    assert.equal(squadMailNotice({...row,letters:[waiting,thanked]}),'thanks');
    assert.equal(squadMailNotice({...row,letters:[mine,read,waiting]}),'waiting');
    assert.equal(squadMailNotice({...row,letters:[mine,read,sent,{...received,thanks:0}]}),'');
    for (const s of [null,row,{...team,me:3}]) {
        assert.equal(squadMailNotice(s),'');
        assert.deepEqual(squadLetters(s),[]);
    }
});

test('回信仅双方可见，回谢已读仅回信人自己看得到，离队与待加入无法读取',()=>{
    const read={...thanked,read:true};
    const letters=[waiting,received,read].map(l=>({...l,private:'hidden',account:'hidden'}));
    const view=project({...row,letters});
    assert.deepEqual(view.squad.letters,[waiting,received,read]);
    assert.deepEqual(visitData(view,[]),view);
    assert.notEqual(view.squad.letters[0],letters[0]);
    assert.deepEqual(project({...row,letters,me:1}).squad.letters,[waiting,received,thanked]);
    assert.deepEqual(project({...row,letters,me:2}).squad.letters,[waiting]);
    assert.ok(!('letters' in project({...row,letters,me:3}).squad));
    for (const l of [{...received,writer:other},{...received,writer:departed},
        {...waiting,owner:other},{...thanked,owner:departed}])
        assert.deepEqual(project({...row,letters:[l]}).squad,row);
});

test('隔夜心愿仅昨天可补，已回信最多留七天，拒绝重复信、非法图案与不完整状态',()=>{
    assert.deepEqual(project({...row,letters:[]}).squad,row);
    const bad=[
        [waiting,waiting],[waiting,{...waiting,writer:self,tone:0}],Array(33),null,{},[null],
        ...[{owner:'bad'},{writer:'bad'},{day:day-2},{day},{wish:25},{wish:-1},{tone:0},{thanks:0}]
            .map(patch=>[{...waiting,...patch}]),
        ...[{day:day-8},{day:day+1},{writer:self},{writer:null},{tone:-1},{tone:3},{thanks:undefined},
            {thanks:3},{read:true}].map(patch=>[{...received,...patch}]),
        [{...thanked,read:1}],
    ];
    for (const letters of bad) assert.throws(()=>project({...row,letters}),e=>e.status===502);
});

test('双重投影移除私密字段，允许从一至四人的小队、多人回应同一人以及已离队的目标',()=>{
    for (let length=1;length<=4;length++) {
        const clean={...row,members:members.slice(0,length)};
        const raw={...clean,account:'discard',members:clean.members.map(m=>({...m,channel:'discard',secret:'drop'}))};
        const view=project(raw);
        assert.deepEqual(view.squad,clean);
        assert.deepEqual(visitData(view,[]),view);
        assert.notEqual(view.squad.awards,raw.awards);
        assert.notEqual(view.squad.members[0],raw.members[0]);
        assert.equal(visitNotice(view),'');
    }
    const pending=project({...row,me:3}).squad;
    assert.ok(pending.members.every(m=>m.wish===-1 && m.answered===''));
    assert.equal(members[0].answered,target);
    assert.deepEqual(visitData(base,[]),base);
});

test('跨队或换角色后保留当天已用的次数，不把其他小队的进度记到这里',()=>{
    const current=members.map((m,i)=>i?m:{...m,wish:-1,answered:''});
    for (const used of [1,2,3]) {
        const view=visitData(project({...row,members:current,used}),[]);
        assert.equal(view.squad.used,used);
        assert.equal(view.squad.members[0].wish,-1);
        assert.equal(view.squad.members[0].answered,'');
        if (used===1) {
            const reply={kind:'answerSquad',squad,target,day,value:24};
            assert.deepEqual(fields({...reply,used}).op,reply);
        }
    }
    assert.ok(!('used' in project(row).squad));
    for (const used of [0,4,'1',1.5,null]) assert.throws(()=>project({...row,used}),e=>e.status===502);
});

test('小队公开编号、周起始日、心愿、经验、奖章和身份必须有效',()=>{
    const badMember=patch=>({members:[{...members[0],...patch},...members.slice(1)]});
    for (const bad of [
        {id:'fake'},{name:'0'},{name:3},{photo:''},{today:0},{week:week-7},{week:week+1},
        {days:128},{days:-1},{xp:-1},{xp:1.2},{awards:[0,0]},{awards:[0,1,-1]},{awards:Array(3)},
        {me:-1},{me:4},{members:[]},{members:[...members,{...members[0],id:departed}]},
        ...[{id:target},{name:'bad\nname'},{joined:1},{wish:-2},{wish:25},{answered:'invalid'},{answered:self}].map(badMember),
    ]) assert.throws(()=>project({...row,...bad}),e=>e.status===502);
});

test('独自在营地也刷新队伍消息，错误回应不伪造经验，切号后迟到的回包不得覆盖新角色',async()=>{
    const visits=createIslandVisits(),calls=[];
    const server={
        connected:true,
        duetRoom:()=>({selfId:'local-1',instanceId:1,peers:[]}),
        reply:()=>({visits:{...base,squad:row}}),
        async partnerMail(req) {calls.push(req);return server.reply(req.op);},
    };
    const roleStore={owner:'local',catalog:{activeId:'hero'}};
    const ctx={stage:'world',gameServerSession:server,roleStore,save:{zone:'camp',name:'风铃'}};
    const tick=ms=>visits.tick(ctx,{},ms);
    await tick(0);
    const before=visits.data;
    await tick(7999);
    assert.equal(calls.length,1);
    await tick(8000);
    assert.equal(calls.length,2);
    assert.equal(visits.data,before);
    server.reply=()=>{throw Object.assign(Error('fixture'),{status:409});};
    assert.equal(await visits.change({kind:'answerSquad',squad,target,day,value:7}),'conflict');
    assert.equal(visits.data.squad.xp,11);
    let finish;
    server.reply=()=>new Promise(resolve=>{finish=resolve;});
    const pending=visits.change({kind:'leaveSquad',squad});
    roleStore.catalog.activeId='new';
    server.reply=()=>({visits:base});
    await tick(8100);
    finish({visits:{...base,squad:row}});
    assert.equal(await pending,'stale');
    assert.deepEqual(visits.data,base);
});
