import test from 'node:test';
import assert from 'node:assert/strict';
import {harborOperation,visitHarbor,harborNotice,harborTide,harborHit} from '../js/island_harbor_core.js';
import {visitFields} from '../js/social/island_visits.js';
import {visitSquad} from '../js/island_squad_core.js';

const squad='1'.repeat(32),target='2'.repeat(32),run='3'.repeat(32);
const fields=op=>visitFields({op,name:'小满',nearby:[]}).op;
const ship={id:target,name:0,gear:[0,5,10,3],shine:[2,1,0,0],guests:1,visitors:0,
    sent:-1,received:1,friends:true,busy:false};
const side=['月','星','海'].map(name=>({name,step:1}));
const raid={target,run,host:false,phase:'match',me:0,mine:side,other:side,from:0,out:1,incoming:3};
const harbor={open:true,guests:0,visiting:target,wins:1,gifts:[1,1,0],ships:[ship],
    book:[{id:target,name:0,wins:1}],raid};
const malformed=fn=>assert.throws(fn,e=>e.status===502);
test('星港操作只带所选目标和当前航程，不能替别人赠礼、点亮或领奖',()=>{
    for (const op of [
        {kind:'showHarbor',squad,value:0},{kind:'visitHarbor',squad,target},
        {kind:'homeHarbor',squad},{kind:'giftHarbor',squad,target,value:2},
        {kind:'inviteHarbor',squad,target},{kind:'sendHarbor',squad,run,value:4},
        {kind:'matchHarbor',squad,run,from:3,value:4},
        {kind:'nextHarbor',squad,run,value:1},{kind:'againHarbor',squad,run},{kind:'waitHarbor',squad,run},
        {kind:'cheerHarbor',squad,run,phase:'light'},{kind:'waveHarbor',squad,run,phase:'match'},
        ...['join','leave','cancel','start','light'].map(k=>({kind:k+'Harbor',squad,run})),
    ]) assert.deepEqual(fields({...op,member:'forged',wins:1}),op);
    for (const op of [
        {kind:'visitHarbor',target:squad},{kind:'giftHarbor',target,value:3},
        {kind:'showHarbor',value:-1},{kind:'lightHarbor',run:''},{kind:'sendHarbor',run,value:5},
        {kind:'matchHarbor',run,value:0,from:4},
        {kind:'nextHarbor',run,value:2},{kind:'cheerHarbor',run,phase:'won'},
        {kind:'waveHarbor',run,phase:2},{kind:'againHarbor',run:'old'},{kind:'waitHarbor',run:'old'},
    ]) assert.throws(()=>fields({squad,...op}),e=>e.status===400);
    assert.equal(harborOperation({kind:'poll'}),null);
});
test('未接受邀请不暴露星港，观战只能看进度，旧服仍可打开小队',()=>{
    const raw={id:squad,name:1,photo:run,today:20806,week:20801,me:0,xp:0,awards:[0,0,0],days:0,
        members:[{name:'星雨',joined:false,id:'4'.repeat(32),wish:-1,answered:''}],harbor};
    assert.equal(visitSquad(raw).harbor,undefined);
    assert.equal(visitHarbor(undefined,squad),undefined);
    raw.members[0].joined=true;
    assert.deepEqual(visitSquad(raw).harbor,harbor);
    const result=visitHarbor({...harbor,raid:{...raid,me:-1}},squad);
    assert.deepEqual([result.raid.incoming,result.raid.out,result.raid.from],[-1,-1,-1]);
    assert.equal(harborNotice({harbor:result}),'星港观战');
    assert.equal(harborNotice({harbor:{...harbor,raid:null}}),'星港回礼');
    assert.equal(harborNotice({harbor:{...harbor,raid:{phase:'lobby',host:false}}}),'联航邀请');
});
test('星港展示不带出身份、私信、未装备藏品或其他小队档案',()=>{
    const h=visitHarbor({...harbor,ships:[{...ship,account:'hidden',counts:[99],letters:[1]}]},squad);
    assert.deepEqual(h.ships,[ship]);
    for (const change of [
        {guests:5},{visiting:run},{open:false},{gifts:[1,2]},{book:[...harbor.book,...harbor.book]},
        {ships:[ship,ship]},{ships:[{...ship,gear:[1,2,0,3]}]},{raid:{...raid,mine:side.slice(0,2)}},
        {raid:{...raid,other:side.concat(side)}},{raid:{...raid,from:3}},{raid:{...raid,incoming:-1}},
        {raid:{...raid,target:run}},{raid:{...raid,phase:'won'}},
    ]) malformed(()=>visitHarbor({...harbor,...change},squad));
});
test('岸边助威只投影回应状态，报名与当前航程对应，待登船人数不计入船员',()=>{
    const next={run,target,mine:'阿澈',other:'',yes:true,seconds:0};
    const cheers={sent:true,thanks:false};
    const data={...harbor,raid:{...raid,me:-1,cheers:{...cheers,playerId:'hidden'}},next:{...next,account:'private'}};
    const result=visitHarbor(data,squad);
    assert.deepEqual(result.next,next);
    assert.equal(harborNotice({harbor:result}),'已报名下一局');
    assert.deepEqual(result.raid.cheers,cheers);
    assert.deepEqual([result.raid.mine.length,result.raid.out,result.raid.from,result.raid.incoming],[3,-1,-1,-1]);
    assert.equal(harborNotice({harbor:{...result,raid:null}}),'下一局集合');
    const lobby={...data,raid:{...raid,me:-1,phase:'lobby',mine:[],other:[],from:-1},next:{...next,seconds:45}};
    assert.equal(harborNotice({harbor:visitHarbor(lobby,squad)}),'轮到你上船');
    const away={...lobby.next,other:'南风',otherAway:true,extended:true};
    assert.deepEqual(visitHarbor({...lobby,next:{...away,account:'private',connection:1}},squad).next,away);
    for (const change of [{mine:''},{other:2},{target:squad},{run:target},{seconds:1},{yes:1},
        {mineAway:true},{otherAway:true},{other:'南风',otherAway:1},{extended:true}])
        malformed(()=>visitHarbor({...data,next:{...next,...change}},squad));
    malformed(()=>visitHarbor({...data,raid:{...raid,cheers}},squad));
    malformed(()=>visitHarbor({...lobby,next:{...next,seconds:46}},squad));
    malformed(()=>visitHarbor({...lobby,raid:{...lobby.raid,cheers}},squad));
});
test('灯塔往返，中心金区在去程和回程均可点亮',()=>{
    assert.deepEqual([0,600,1200,1800,2400].map(harborTide),[0,.5,1,.5,0]);
    assert.deepEqual([0,.25,.32,.5,.68,.75,1].map(harborHit),[false,false,true,true,true,false,false]);
});

test('联盟和约航只传所选队伍、邀约版本与本人动作，不可携带署名和奖励',()=>{
    const week=20801;
    for (const op of [
        {kind:'allyHarbor',squad,target},{kind:'planHarbor',squad,target,week,slot:1,run:''},
        {kind:'planHarbor',squad,target,week,slot:2,run},{kind:'buildHarbor',squad,week,run,value:2},
        {kind:'offerHarbor',squad,week,slot:2,run},{kind:'resolveHarbor',squad,run,key:target,value:1},
        {kind:'delayHarbor',squad,run,value:1},{kind:'trailHarbor',squad,run,turn:2,value:124},
        ...['replyHarbor','arriveHarbor'].map(kind=>({kind,squad,run,value:1})),
        ...['declineHarbor','quitHarbor','rallyHarbor'].map(kind=>({kind,squad,run})),
    ]) assert.deepEqual(fields({...op,name:'代签',part:1,lights:3,account:'fake'}),op);
    for (const op of [
        {kind:'allyHarbor',target:squad},{kind:'planHarbor',target,run,slot:4,week},
        {kind:'planHarbor',target,run:'stale',week,slot:1},{kind:'planHarbor',target,run,week:week+1,slot:2},
        {kind:'buildHarbor',run,week,value:3},{kind:'replyHarbor',run,value:2},{kind:'arriveHarbor',run:'',value:1},
        {kind:'offerHarbor',run,week,slot:4},{kind:'resolveHarbor',run,key:'',value:1},
        {kind:'delayHarbor',run,value:2},{kind:'trailHarbor',run,turn:-1,value:124},
    ]) assert.throws(()=>fields({squad,...op}),e=>e.status===400);
});

test('未停靠的同名伙伴仍能收到约航与共建通知，拒收异常确认数、名单与跨周数据',()=>{
    const event={id:target,name:0,run,host:false,mine:2,other:3,yes:true};
    const week=20801;
    const meeting={...event,week,slot:1,due:true,here:false,arrived:1,across:2};
    const island={week,done:false,part:1,sailed:false,mine:[],other:[{name:'星雨',note:1}]};
    const alliance={...event,island};
    const data={...harbor,ships:[],book:[],open:false,visiting:'',raid:null,guests:0,meeting,alliance};
    const h=visitHarbor({...data,meeting:{...meeting,members:['private'],account:'hidden'},
        alliance:{...alliance,island:{...island,other:[{...island.other[0],account:'hidden'}]}}},squad,week);
    assert.deepEqual(h,data);
    assert.equal(harborNotice({harbor:h}),'联航赴约');
    const offer={week,slot:3,key:run,ours:false,own:false};
    const trail={turn:2,code:124,mine:1,other:1};
    const waiting={...meeting,offer,trail,wait:4,later:1};
    const w=visitHarbor({...data,meeting:{...waiting,offer:{...offer,account:'private'},trail:{...trail,seat:1}}},squad,week);
    assert.deepEqual(w.meeting,waiting);
    assert.equal(harborNotice({harbor:w}),'改约提议');
    for (const invalid of [{offer:{...offer,own:true}},{offer:{...offer,slot:1}},{later:0},{here:true},{wait:6},
        {trail:{...trail,turn:3}},{trail:{...trail,code:125}},{trail:{...trail,other:2}}])
        malformed(()=>visitHarbor({...data,meeting:{...waiting,...invalid}},squad,week));
    assert.equal(harborNotice({harbor:{...h,meeting:null}}),'共建灯塔');
    for (const change of [
        {meeting:{...meeting,arrived:3}},{meeting:{...meeting,due:false}},{meeting:{...meeting,week:week+14}},
        {alliance:{...alliance,mine:1}},{alliance:{...alliance,island:{...island,part:2}}},
        {alliance:{...alliance,island:{...island,other:[{name:'星雨',note:3}]}}},
        {lights:1,escorts:2},
    ]) malformed(()=>visitHarbor({...data,...change},squad,week));
});
