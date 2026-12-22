import test from 'node:test';
import assert from 'node:assert/strict';
import {voyageTime,voyageWindow,voyageWeekend,voyageCost} from '../js/island_voyage_core.js';
import {shipFeature,shipUnlocked,shipSteer,shipShine} from '../js/island_ship_core.js';
import {visitData,visitFields} from '../js/social/island_visits.js';
import {partnerMailFields} from '../js/social/partner_mail.js';
import {validVisit} from '../server/island_visits.mjs';
import {voyageCalendar} from '../js/partner_reminder_core.js';

test('远征日历按北京时间提醒，已开始的活动不再导出',()=>{
    const slot=voyageTime(week,1);
    const ics=voyageCalendar(slot,slot-3600000);
    assert.ok(ics.includes('DTSTART:20261226T120000Z\r\n'));
    assert.ok(ics.includes('TRIGGER:-PT15M\r\n'));
    assert.ok(!ics.includes('ATTENDEE'));
    assert.equal(voyageCalendar(slot,slot),null);
});

const week=Date.UTC(2026,11,21)/86400000;
const [squad,photo,run,a,b,c,d,other]=[...'abc12345'].map(n=>n.repeat(32));
const members=[a,b,c,d].map((id,i)=>({id,name:'队友'+i,joined:true,wish:-1,answered:''}));
const team={id:squad,name:0,photo,today:week+5,week,days:3,xp:12,awards:[0,0,0],me:0,members};
const now=Date.parse('2026-12-26T20:00:00+08:00');
const port={now,slot:-1,host:'',yes:[],ready:[],phase:'port',run:'',crew:[],done:[],
    clue:-1,signal:-1,sent:false,wind:-1,until:0,wins:0,won:false,boost:0};
const sailing={...port,run,phase:'signal',crew:[a,b,c],clue:4};
const storm={...port,run,phase:'storm',crew:[a,b,c,d],wind:3};
const charge={...port,run,phase:'charge',crew:[a,b,c,d]};
const victory={...charge,phase:'won',won:true,wins:1,done:charge.crew};
const project=(voyage,patch)=>visitData({people:[],inbox:[],host:null,away:null,
    squad:{...team,...patch,voyage}},[]).squad;
const fields=op=>visitFields({op,name:'风铃',nearby:[]});
const badOp=op=>assert.throws(()=>fields(op),e=>e.status===400);
const badState=(voyage,patch)=>assert.throws(()=>project(voyage,patch),e=>e.status===502);

test('周末相约以北京时间跨日，周一切换，累计星光解锁并延长合力点火时间',()=>{
    const slots=['26T15','26T20','27T15','27T20'];
    slots.forEach((slot,i)=>assert.equal(voyageTime(week,i),Date.parse('2026-12-'+slot+':00:00+08:00')));
    for (const slot of [-1,4,null,1.5,'0']) assert.equal(voyageTime(week,slot),0);
    for (let i=-1;i<=7;i++) assert.equal(voyageWeekend(week+i,week),i===5 || i===6);
    assert.equal(voyageCost,12);
    assert.deepEqual([0,1,2].map(voyageWindow),[10,13,16]);
});

test('相约、准备、接力、掌舵和点火指令经信箱二次投影；客户端不能指定船员或通关',()=>{
    const cmds=[
        ...[-1,0,1,2,3].map(value=>({kind:'planSquad',value})),
        ...[0,1].flatMap(value=>[{kind:'rsvpSquad',slot:3,value},{kind:'readySquad',value}]),
        {kind:'readySquad',value:1,route:1},{kind:'readySquad',value:1,route:2},
        {kind:'startSquad'},...['beaconSquad','leaveVoyageSquad','igniteSquad'].map(kind=>({kind,run})),
        ...[0,4].map(value=>({kind:'matchSquad',run,value})),
        ...[0,3].map(value=>({kind:'steerSquad',run,value})),
    ];
    for (const cmd of cmds) {
        const op={squad,week,...cmd};
        const req=fields({run,slot:2,value:9,...op,crew:[a,b,c,d],target:b,wins:88,won:true,xp:200});
        assert.deepEqual(req.op,op);
        assert.deepEqual(partnerMailFields(req),req);
        assert.ok(validVisit(req),op.kind);
        for (const patch of [{squad:''},{week:week+1},{week:undefined},{week:0}]) badOp({...op,...patch});
        if (cmd.run) for (const invalid of [undefined,'',null,'bad']) badOp({...op,run:invalid});
        if ('value' in cmd) for (const invalid of [undefined,3.5,'1',null,8,-2]) badOp({...op,value:invalid});
    }
    for (const cmd of [{kind:'rsvpSquad',value:1},{kind:'rsvpSquad',slot:-1,value:1},
        {kind:'rsvpSquad',slot:4,value:0},{kind:'rsvpSquad',slot:0,value:2},
        {kind:'readySquad',value:2},{kind:'planSquad',value:4},
        {kind:'readySquad',value:1,route:3},{kind:'readySquad',value:0,route:0},
        {kind:'matchSquad',run,value:5},{kind:'steerSquad',run,value:4}]) badOp({...cmd,squad,week});
});

test('旧服、新船票、三个或四个队员、已通关后重玩都兼容，未加入的受邀者看不到相约',()=>{
    assert.deepEqual(project(undefined),team);
    const plan={...port,host:a,slot:1,yes:[a,b,c]};
    const waiting=members.map(m=>m.id===d?{...m,joined:false}:m);
    assert.ok(!('voyage' in project(plan,{me:3,members:waiting})));
    for (const clean of [port,plan,{...plan,ready:[d,a,c]},sailing,storm,charge,victory,
        {...charge,done:[c],until:now+10000},{...sailing,won:true,wins:2}]) {
        const view=project({...clean,private:'hidden',answers:[1,2,3]});
        assert.deepEqual(view.voyage,clean);
        assert.deepEqual(project(view.voyage),view);
        for (const key of ['yes','crew','ready','done']) assert.notEqual(view.voyage[key],clean[key]);
    }
    const weekday={today:week+1,xp:4};
    assert.equal(project({...plan,now:now-4*86400000},weekday).voyage.slot,1);
});

test('只有参赛者能看自己的灯号，必须轮到本人才能看见风向，旁观数据不带私有线索',()=>{
    const signal={...sailing,signal:0,sent:true,done:[a]};
    assert.deepEqual(project(signal).voyage,signal);
    assert.deepEqual(project(signal,{me:3}).voyage,{...signal,signal:-1,sent:false,clue:-1});
    const next={...storm,done:[a],signal:1,sent:true,clue:3};
    assert.deepEqual(project(next).voyage,{...storm,done:[a],wind:-1});
    assert.deepEqual(project(next,{me:1}).voyage,{...storm,done:[a]});
    for (const patch of [{clue:-1},{clue:5},{signal:-1},{signal:5},{sent:1}]) badState({...signal,...patch});
    badState({...storm,wind:-1});
    badState({...storm,wind:4});
});

test('拒绝跨日、冒名、重复座位、航程错序及与星光不符的倒计时或领奖结果',()=>{
    for (const patch of [{slot:0},{host:a,yes:[a]},{slot:3,host:a,yes:[b,c]},
        {slot:2,host:a,yes:[a,d,d]},{slot:1,host:b,yes:[b,other]},
        {ready:[c,a,c]},{ready:[other]},{ready:Array(2)},{now:now-86400000},
        {run},{crew:[a]},{done:[a]},{wins:1.5},{won:true},{phase:'finish'}]) badState({...port,...patch});
    badState({...port,ready:[a]},{xp:11});
    badState({...sailing,now:now-86400000},{today:week+4});
    for (const patch of [{crew:[a,b]},{crew:[a,b,c,c]},{crew:[a,b,c,other]},{run:''},
        {ready:[b]},{done:[d]},{done:[a,a]},{done:[a,c]}]) badState({...storm,...patch});
    badState({...charge,until:now+1000});
    badState({...victory,done:[a,b,c]});
    badState({...victory,won:false});
    for (const [xp,boost] of [[12,0],[23,0],[24,1],[47,1],[48,2]]) {
        const current={...charge,done:[a,b],boost,until:now+voyageWindow(boost)*1000+999};
        assert.deepEqual(project(current,{xp}).voyage,current);
        for (const until of [0,now,current.until+1]) badState({...current,until},{xp});
        badState({...current,boost:boost+1},{xp});
    }
});

const ship={
    route:1,clears:[1,0,0],counts:[2,2,2,2,0,0,0,0,0,0,0,0],
    gear:[0,1,-1,3],edits:[1,1,0,1],makers:[a,b,'',d],bonusTaken:true,
    history:[{day:week+5,route:0,bonus:true,crew:[a,b,c,d],items:[0,1,2,3]}],
    nextPlan:{slot:3,host:b,yes:[b,c]},
};

test('三条航线按顺序解锁，推荐每周轮换，风向和装饰亮度由对应航线及部件决定',()=>{
    assert.deepEqual([week,week+7,week+14,week+21].map(shipFeature),[0,1,2,0]);
    const routes=[0,1,2];
    assert.deepEqual(routes.map(route=>shipUnlocked({clears:[0,0,0]},route)),[true,false,false]);
    assert.deepEqual(routes.map(route=>shipUnlocked(ship,route)),[true,true,false]);
    assert.equal(shipUnlocked({clears:[1,1,0]},2),true);
    assert.deepEqual(routes.map(r=>[0,1,2,3].map(w=>shipSteer(r,w))),
        [[2,3,0,1],[0,1,2,3],[1,2,3,0]]);
    assert.equal(shipSteer(0,-1),-1);
    assert.deepEqual(shipShine(ship),[1,1,0,1]);
    assert.deepEqual(shipShine({gear:[0,5,10,7],counts:[1,6,1,0,2,4,0,5,3,3,2,1]}),[0,1,1,2]);
});

test('只发送装扮版本、原航线和目标值，下周相约仍绑定本周，不能提交掉落和队友身份',()=>{
    const commands=[
        {kind:'fitSquad',slot:0,value:8,revision:0},{kind:'fitSquad',slot:3,value:-1,revision:1},
        {kind:'routeSquad',value:2,previous:0},{kind:'routeSquad',value:0,previous:0},
        {kind:'planNextSquad',value:3},{kind:'planNextSquad',value:-1},
        ...[0,1].map(value=>({kind:'rsvpNextSquad',slot:1,value})),
    ];
    for (const cmd of commands) {
        const op={squad,week,...cmd};
        const req=fields({...op,crew:[d],items:[3],maker:b,host:d,xp:100,ship});
        assert.deepEqual(req.op,op);
        assert.deepEqual(partnerMailFields(req),req);
        assert.ok(validVisit(req),op.kind);
        badOp({...op,week:week+1});
        badOp({...op,squad:''});
    }
    for (const cmd of [
        {kind:'fitSquad',slot:0,value:5,revision:0},{kind:'fitSquad',slot:0,value:12,revision:0},
        {kind:'fitSquad',slot:4,value:-1,revision:0},{kind:'fitSquad',slot:1,value:1},
        {kind:'fitSquad',slot:1,value:1,revision:-1},{kind:'fitSquad',slot:2,value:6,revision:1.5},
        {kind:'routeSquad',value:1},{kind:'routeSquad',value:3,previous:0},
        {kind:'routeSquad',value:2,previous:-1},{kind:'planNextSquad',value:4},
        {kind:'rsvpNextSquad',slot:4,value:1},{kind:'rsvpNextSquad',slot:2,value:2},
    ]) badOp({squad,week,...cmd});
});

test('仅已入队成员可看星舟，曾经离队者匿名保留对应藏品，不保留原始身份或未投影字段',()=>{
    const full={...port,ship};
    const view=project({...full,ship:{...ship,admin:'ignored',nextPlan:{...ship.nextPlan,private:true},
        history:[{...ship.history[0],names:['ignore'],account:a}]}});
    assert.deepEqual(view.voyage,full);
    assert.deepEqual(project(view.voyage),view);
    const anonymous={...ship,makers:['',b,'',''],history:[{...ship.history[0],crew:['',b,c,'']}]};
    assert.deepEqual(project({...port,ship:anonymous}).voyage.ship,anonymous);
    const waiting=members.map(m=>m.id===d?{...m,joined:false}:m);
    assert.ok(!('voyage' in project(full,{me:3,members:waiting})));
    view.voyage.ship.history[0].items.reverse();
    view.voyage.ship.gear[0]=-1;
    view.voyage.ship.nextPlan.yes.pop();
    assert.deepEqual(ship.history[0].items,[0,1,2,3]);
    assert.equal(ship.gear[0],0);
    assert.deepEqual(ship.nextPlan.yes,[b,c]);
    const noPlan={...ship,nextPlan:null};
    assert.deepEqual(project({...port,ship:noPlan}).voyage.ship,noPlan);
});

test('拒绝错槽、未持有的装备、锁定航线、错误掉落归属、超长航海记录和冒名预约',()=>{
    const e=ship.history[0],bad=patch=>badState({...port,ship:{...ship,...patch}});
    for (const patch of [
        {route:2},{route:'0'},{clears:[0,1,0]},{clears:[1,0]},{clears:[1,0,1]},
        {gear:[1,0,-1,3]},{gear:[4,1,-1,3]},{counts:Array(12)},{counts:[2,2,2,2]},
        {makers:[a,b,'',other]},{edits:[1,2,-1,0]},{bonusTaken:1},{history:Array(7).fill(e)},
        {nextPlan:{host:a,slot:0,yes:[b]}},{nextPlan:{host:c,slot:4,yes:[c]}},
        {nextPlan:{host:c,slot:1,yes:[c,c]}},{nextPlan:{host:c,slot:1,yes:[c,other]}},
    ]) bad(patch);
    for (const patch of [
        {day:week+6},{day:week+2},{crew:[a,b]},{crew:[a,a,b,d]},{crew:[a,b,c,other]},
        {items:[0,0,2,3]},{items:[0,1,2]},{items:[0,1,2,7]},{route:1},{bonus:1},
    ]) bad({history:[{...e,...patch}]});
    bad({history:[{...e,day:week-1},e]});
});
