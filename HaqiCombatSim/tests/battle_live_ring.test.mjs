import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assistOptions,liveRingBadge,liveRoundResult,projectLiveBattle} from '../js/live_ring_core.js';
import {lookup,parseLocaleFile} from '../js/locale_core.js';
import {setTranslator} from '../js/locale_runtime.js';
import {createLiveRing} from '../js/social/live_ring.js';
import {createPveBattle,playPveRound} from '../js/combat_pve_core.js';
import {presetDeck} from '../js/combat_presets_core.js';
import {ringPartnerOpening} from '../js/open_ring_cards_core.js';

const read=p=>JSON.parse(readFileSync(new URL('../data/'+p,import.meta.url)));
const dataset={...read('adventure/combat.json'),cards:read('kids/cards.json')};
const content=read('adventure/chapter.json');
const anchor={x:1740,y:1965,encounterId:'fire-scout'};
const monster=content.monsters[anchor.encounterId];
function fight(){
    const hero={id:'hero',name:'星雨',school:'fire',level:5,slot:0,deck:presetDeck(dataset,'fire',{maxLevel:5,maxCards:12}),stats:{}};
    const ally={id:'ally',name:'小葵',school:'life',slot:1,level:5,stats:{},arenaProfile:{id:'comp:1',name:'小葵',appearance:'girl'},
        deck:presetDeck(dataset,'life',{maxLevel:5,maxCards:12}),fixedCards:ringPartnerOpening('life',dataset.cards)};
    return createPveBattle({dataset,player:hero,party:[hero,ally],monsters:[monster],seed:27,openRingAnchor:anchor});
}
const shield=a=>assistOptions(a,1).find(o=>o.key==='Ice_GlobalShield'&&o.targetId==='hero');
const pass={pass:true,aiVersion:1};

test('助战只能使用阵主的可用牌和合法目标，离线重播无需同伴的身份',()=>{
    const a=fight(),pick=shield(a);
    assert.ok(pick);
    assert.deepEqual(assistOptions(a,0),[]);
    playPveRound(a,pass,{id:'ally',turn:1,pick});
    assert.deepEqual(a.lastDecision.aiPicks.ally,pick);
    const replay=fight();
    replay.replaying=true;
    playPveRound(replay,a.lastDecision);
    assert.deepEqual(replay.lastDecision,a.lastDecision);
    assert.deepEqual(replay.events,a.events);
    assert.deepEqual(replay.sides.near.map(u=>[u.hp,u.deckMap]),a.sides.near.map(u=>[u.hp,u.deckMap]));
});
test('过期、伪造序号、目标错误或越席的输入全部回退到原本的 AI 行动',()=>{
    const baseline=fight(),pick=shield(baseline);
    playPveRound(baseline,pass);
    for(const patch of [{turn:0},{id:'hero'},{pick:{...pick,seq:999}},{pick:{...pick,targetId:'missing'}}]){
        const a=fight();
        playPveRound(a,pass,{turn:1,id:'ally',pick,...patch});
        assert.deepEqual(a.lastDecision,baseline.lastDecision);
    }
});
test('公开快照舍弃额外字段，过滤非法生命值、重复席位、超长选项与越界施法',()=>{
    const a=fight(),b=projectLiveBattle(a,null,'key');
    assert.ok(b.choices.length);
    assert.deepEqual(liveRingBadge({...b,deck:'secret',fx:['test',123,0,1]}),b);
    for(const patch of [{foe:[11,10]},{near:[b.near[0],b.near[0]]},{near:[null]},
        {choices:Array(7).fill(['spell',1])},{choices:[['spell',3]]},{key:'x'.repeat(81)},{seat:2}]){
        assert.equal(liveRingBadge({...b,...patch}),null);
    }
    const fx=projectLiveBattle(a,{index:0,turn:1,events:[{type:'cast',card:'Ice_GlobalShield',caster:'ally',target:'hero'}]},'key');
    assert.equal(fx.phase,'play');
    assert.deepEqual(fx.fx,['Ice_GlobalShield',1,0,0]);
    assert.deepEqual(fx.choices,[]);
});

function roomFixture(rematch){
    const badges=new Map();
    const world={width:3000,height:3000,encounters:[{id:anchor.encounterId,monster}]};
    function client(selfId,battle=null){
        const ctx={world,assets:{dataset,content},stage:battle?'battle':'world',save:{name:selfId,position:anchor},battle};
        const room={selfId,instanceId:'camp1'};
        ctx.gameServerSession={
            ringRoom:()=>({...room,peers:[...badges].filter(([id])=>id!==selfId).map(([id,ring])=>({id,profile:{name:id==='host'?'星雨':id,ring},position:anchor}))}),
            wearRing:(_,id,b)=>b?badges.set(id,liveRingBadge(b)):badges.delete(id),
        };
        const live=createLiveRing(()=>ctx,null,rematch);
        return {live,room,ctx,act:action=>live.act(live.guestModel(),action)};
    }
    let now=0;
    const a=client('host',fight()),b=client('guest'),c=client('other');
    function tick(){now+=200;for(const u of [a,b,c])u.live.tick(now);}
    return {a,b,c,tick,badges};
}

test('同一局观战、抢席、确认、撤回与换线清理，观众不能挤走已入阵的队友',()=>{
    const {a,b,c,tick,badges}=roomFixture();
    tick();
    assert.equal(b.live.guestModel(),null);
    a.live.toggle();tick();
    assert.ok(b.live.guestModel().joinable);
    a.ctx.animation={turn:1,index:0,events:[]};
    tick();b.act('join');tick();
    assert.equal(a.live.pilot,null);
    assert.match(b.live.guestModel().hint,/施法结束后/);
    b.act('leave');a.ctx.animation=null;
    a.live.signal(a.ctx.battle,'focus');tick();
    assert.equal(b.live.guestModel().signal,'Hit together!');
    assert.equal(liveRingBadge({...badges.get('host'),signal:'custom text'}).signal,null);
    b.act('join');c.act('join');tick();
    assert.equal(a.live.pilot.profile.name,'guest');
    assert.equal(c.live.guestModel().joined,false);
    assert.equal(c.live.guestModel().joinable,false);
    b.act(1);tick();
    assert.equal(a.live.assist(a.ctx.battle).pick.key,assistOptions(a.ctx.battle,1)[0].key);
    b.act('leave');tick();
    assert.equal(a.live.assist(a.ctx.battle),null);
    assert.equal(a.live.pilot,null);
    c.act('join');tick();
    assert.equal(a.live.pilot.profile.name,'other');
    a.live.toggle();tick();
    assert.equal(c.live.focused,false);
    assert.equal(badges.size,0);
    a.live.toggle();tick();b.act('join');tick();
    a.room.instanceId='camp2';tick();
    assert.equal(badges.size,0);
});

function paired(rematch){
    const room=roomFixture(rematch);
    const {a,b,tick,badges}=room;
    tick();a.live.toggle();tick();b.act('join');tick();
    const battle=a.ctx.battle;
    const choices=badges.get('host').choices;
    const index=(key,target)=>choices.findIndex(([k,i])=>k===key && target===i)+1;
    const attack=index('Life_SingleAttack_Level1',2),guard=index('Ice_GlobalShield',0),self=index('Ice_GlobalShield',1);
    assert.ok(attack && guard && self);
    function resolve(){
        const start=battle.events.length,turn=battle.turn;
        const assist=a.live.assist(battle);
        playPveRound(battle,pass,assist);
        const events=battle.events.slice(start);
        a.ctx.animation={turn,index:0,events};
        a.live.resolved(battle,turn,events,assist);
        return battle.lastDecision.aiPicks.ally;
    }
    return {...room,attack,guard,self,resolve,battle};
}

test('临时换牌在两次画面刷新之间到达，阵主行动时用最新选择，双方和战报一致',()=>{
    const {a,b,tick,attack,guard,resolve,badges,battle}=paired();
    b.act(attack);tick();
    assert.match(b.live.guestModel().hint,/阵主已收到/);
    b.act(guard);
    assert.equal(b.live.guestModel().pending,true);
    assert.match(b.live.guestModel().hint,/换牌待确认/);
    assert.equal(badges.get('guest').choice,undefined);
    const expected=shield(battle);
    assert.deepEqual(resolve(),expected);
    tick();
    const report=badges.get('host').result;
    assert.deepEqual(report.ally,['cast','Ice_GlobalShield',0]);
    assert.deepEqual(report.hero,['pass']);
    assert.equal(report.auto,false);
    assert.equal(report.pick,guard);
    assert.deepEqual(a.live.hostModel().summary,b.live.guestModel().summary);
    assert.equal(b.live.guestModel().summary.notice,'');
    assert.equal(JSON.stringify(battle.lastDecision).includes('guest'),false);
});

test('换同一张盾的目标晚到，跳过施法快照也能看出实际目标，旧选择不带到下回合',()=>{
    const {a,b,tick,guard,self,resolve,badges,battle}=paired();
    b.act(self);tick();
    const received=badges.get('guest');
    b.act(guard);
    const late=badges.get('guest');
    badges.set('guest',received);
    assert.equal(resolve().targetId,'ally');
    badges.set('guest',late);
    a.ctx.animation=null;
    tick();
    const guest=b.live.guestModel();
    assert.equal(guest.turn,2);
    assert.equal(guest.pick,0);
    assert.equal(guest.pending,false);
    assert.match(guest.summary.notice,/换牌没赶上.*星雨/);
    assert.equal(a.live.hostModel().summary.notice,guest.summary.notice);
    assert.deepEqual(badges.get('host').result.ally,['cast','Ice_GlobalShield',1]);
    assert.equal(guest.summary.ally,a.live.hostModel().summary.ally);
    tick();
    assert.equal(b.live.guestModel().summary.notice,guest.summary.notice);
    assert.equal(a.live.assist(battle),null);
});

test('首选未到由 AI 接手，选牌晚到不会把 AI 行动署给玩家',()=>{
    const {a,b,tick,guard,resolve,badges}=paired();
    const empty=badges.get('guest');
    b.act(guard);
    const late=badges.get('guest');
    badges.set('guest',empty);
    const pick=resolve();
    badges.set('guest',late);
    tick();
    const result=badges.get('host').result;
    assert.equal(result.pick,0);
    assert.equal(result.auto,true);
    assert.equal(result.ally[1],pick.key);
    assert.match(b.live.guestModel().summary.notice,/选牌没赶上/);
    assert.match(a.live.hostModel().summary.ally,/AI 代选/);
    assert.match(a.live.pilot.profile.name,/AI代选/);
    assert.equal(b.live.ring.units[1].name,a.live.pilot.profile.name);
    assert.equal(b.live.guestModel().summary.ally,a.live.hostModel().summary.ally);
});

test('出手前一刻离阵不沿用旧确认，施法途中离阵仍保留原出牌人',()=>{
    const first=paired();
    first.b.act(first.guard);first.tick();
    first.b.act('leave');
    assert.equal(first.a.live.assist(first.battle),null);
    assert.equal(first.a.live.pilot,null);
    const {a,b,c,tick,resolve,guard}=paired();
    b.act(guard);tick();resolve();tick();
    b.act('leave');tick();
    assert.equal(a.live.pilot.profile.name,'guest');
    assert.match(c.live.guestModel().summary.ally,/guest/);
    c.act('join');tick();
    assert.equal(a.live.pilot.profile.name,'guest');
    a.ctx.animation=null;tick();
    assert.equal(a.live.pilot.profile.name,'other');
    assert.equal(c.live.guestModel().pick,0);
    assert.match(c.live.guestModel().summary.ally,/guest/);
});

test('攻击、盾、再攻击必须等本次确认，旧序号的回音不能点亮最近的选择',()=>{
    const {b,tick,attack,guard,badges}=paired();
    b.act(attack);tick();
    const old=badges.get('host').ackRev;
    b.act(guard);b.act(attack);
    assert.equal(b.live.guestModel().pending,true);
    assert.notEqual(badges.get('guest').rev,old);
    tick();
    assert.equal(b.live.guestModel().pending,false);
    assert.equal(badges.get('host').ackRev,badges.get('guest').rev);
    assert.equal(liveRingBadge({...badges.get('guest'),rev:-1}),null);
});

test('只显示本回合实际施法，失误和没轮到出牌分开，快照不接收越界或跨回合总结',()=>{
    const {battle}=paired();
    const helper={id:'guest',profile:{name:'小满'}};
    const events=[{type:'cast',sourceType:'reflection',caster:'ally',card:'ignored',target:'hero'},
        {type:'fizzle',caster:'hero',card:'Fire_Test',target:battle.sides.far[0].id}];
    const result=liveRoundResult(battle,1,events,helper,1,null);
    assert.deepEqual(result.hero,['fizzle','Fire_Test',2]);
    assert.deepEqual(result.ally,['idle']);
    const badge=projectLiveBattle(battle,{turn:1,events,index:1},'ring','guest',0,null,{result});
    assert.deepEqual(badge.result,result);
    for (const invalid of [{turn:2},{seat:0},{pick:7},{hero:['cast','Fire_Test',3]},{ally:['anything']},{helper:'?'}]){
        assert.equal(liveRingBadge({...badge,result:{...result,...invalid}}).result,null);
    }
    assert.deepEqual(liveRingBadge({...badge,result:{...result,private:'extra'}}).result,result);
});

test('阵主先行动，晚到的盾又改回攻击，以最大序号为准清除双方旧提示',()=>{
    const {a,b,tick,attack,guard,resolve,badges}=paired();
    const foe=a.ctx.battle.sides.far[0];
    foe.maxHp*=10; // Keep the target alive to check the following turn.
    foe.hp=foe.maxHp;
    b.act(attack);tick();
    const received=badges.get('guest');
    b.act(guard);
    const lateShield=badges.get('guest');
    const shieldName=b.live.guestModel().options[guard-1];
    b.act(attack);
    const latest=badges.get('guest');
    badges.set('guest',received);
    resolve();
    badges.set('guest',lateShield);tick();
    assert.equal(a.live.hostModel().summary.notice,'换牌没赶上 · '+shieldName);
    badges.set('guest',latest);tick();
    assert.equal(a.live.hostModel().summary.notice,'');
    assert.deepEqual(a.live.hostModel().summary,b.live.guestModel().summary);
    badges.set('guest',lateShield);
    a.ctx.animation=null;tick();
    assert.equal(a.live.hostModel().summary.notice,'');
    assert.equal(b.live.guestModel().turn,2);
    assert.deepEqual(a.live.hostModel().summary,b.live.guestModel().summary);
});

function collected({fail=false,away=false}={}) {
    const started=[];
    const room=paired({
        planNext:()=>'ice-scout',
        startNext:(prev,id)=>{
            started.push(id);
            if (fail) return null;
            const battle=fight();
            battle.openWorldRing.encounterId=id;
            Object.assign(a.ctx,{battle,stage:'battle'});
            return battle;
        },
    });
    const {a,b,tick,badges,battle,attack,resolve}=room;
    a.ctx.world.encounters.push({id:'ice-scout',monster:content.monsters['ice-scout']});
    battle.sides.far[0].hp=1;
    b.act(attack);tick();resolve();
    assert.equal(battle.winner,'near');
    if (away) badges.set('guest',liveRingBadge({...badges.get('guest'),away:true}));
    // Collect immediately without giving either client a victory tick.
    Object.assign(a.ctx,{battle:null,animation:null,stage:'world'});
    tick();
    return {...room,started};
}

test('收奖快过画面刷新，短暂挂起的队友也可核对结算，旁人不会收到再约',()=>{
    const {a,b,c,tick,badges,started}=collected({away:true});
    const recap=a.live.guestModel();
    assert.equal(recap.recap,true);
    assert.match(recap.hint,/寒冰侦察兵/);
    assert.deepEqual(recap.summary,b.live.guestModel().summary);
    assert.deepEqual(badges.get('host').result.ally,['cast','Life_SingleAttack_Level1',2]);
    assert.equal(c.live.guestModel(),null);
    assert.equal(b.live.ring,null);
    assert.equal(a.live.pilot,null);
    b.act('again');tick();
    assert.equal(a.live.guestModel().again,'接受邀请');
    assert.equal(badges.get('guest').pick,0);
    assert.deepEqual(started,[]);
    a.act('leave');tick();
    assert.equal(b.live.guestModel().again,'');
    assert.equal(b.live.guestModel().leave,'回到岛上');
    assert.equal(badges.get('guest').again,undefined);
    b.act('leave');tick();
    assert.equal(badges.size,0);
    assert.deepEqual(started,[]);
});

test('双方同意后只创建一个新战斗，为原助战者保留新席位，不继承上局选牌',()=>{
    const {a,b,c,tick,started,badges}=collected();
    const old=a.live.guestModel();
    a.act('again');tick();
    assert.equal(b.live.guestModel().signal,'One more game?');
    b.ctx.save.languageLearning={target:'zh'};
    assert.equal(b.live.guestModel().signal,null);
    assert.equal(b.live.guestModel().again,'接受邀请');
    assert.deepEqual(started,[]);
    b.act('again');tick();
    const newKey=badges.get('host').key;
    assert.notEqual(newKey,old.key);
    assert.equal(badges.get('host').from,old.key);
    assert.equal(c.live.guestModel().joinable,false);
    assert.equal(b.live.guestModel().pick,0);
    assert.equal(b.live.guestModel().summary,null);
    assert.equal(badges.get('guest').key,newKey);
    assert.equal(badges.get('guest').again,undefined);
    a.live.act(old,'again');
    badges.set('other',{key:newKey,host:'host',turn:1,pick:1});
    b.act(2);
    const choice=a.live.assist(a.ctx.battle);
    assert.equal(choice.index,2);
    tick();
    assert.equal(a.live.pilot.peerId,'guest');
    assert.deepEqual(started,['ice-scout']);
    assert.equal(badges.get('host').from,undefined);
});

test('拒绝、取消、超时、换线都释放邀请，过期输入和第三人的应答不能触发续局',()=>{
    for (const action of ['decline','cancel','timeout','switch']) {
        const {a,b,tick,started,badges}=collected();
        const old=a.live.guestModel();
        a.act('again');
        badges.set('other',{...badges.get('guest'),pick:0,again:'ice-scout'});
        badges.set('guest',{...badges.get('guest'),turn:0,pick:0,again:'ice-scout'});
        tick();
        assert.deepEqual(started,[]);
        if (action==='decline') b.act('leave');
        if (action==='cancel') a.act('leave');
        if (action==='switch') a.room.instanceId='camp2';
        if (action==='timeout') a.live.tick(50000);
        tick();
        a.live.act(old,'again');tick();
        assert.equal(a.live.guestModel(),null);
        assert.deepEqual(started,[]);
        assert.equal(a.ctx.stage,'world');
    }
});

test('下一场无法入场时结束邀请，不按帧重试，原战果仍可查',()=>{
    const {a,b,tick,started}=collected({fail:true});
    a.act('again');b.act('again');tick();tick();tick();
    assert.equal(a.live.guestModel().again,'');
    assert.equal(b.live.guestModel().again,'');
    assert.deepEqual(a.live.guestModel().summary,b.live.guestModel().summary);
    assert.deepEqual(started,['ice-scout']);
    assert.equal(a.ctx.stage,'world');
});

test('暂离只传回程所需字段，错误阶段和任意文字不能充当下一战',()=>{
    const {badges}=collected();
    const guest=badges.get('guest'),host=badges.get('host');
    assert.deepEqual(liveRingBadge({...guest,away:true,again:'ice-scout',pick:1,rev:23}),
        {key:guest.key,turn:guest.turn,host:guest.host,pick:0,away:true});
    assert.equal(liveRingBadge({...host,phase:'pick'}).after,undefined);
    assert.equal(liveRingBadge({...host,helper:'other'}).after,undefined);
    assert.deepEqual(liveRingBadge({...host,after:{enc:'bad id',ready:true}}).after,{enc:'',ready:false});
    assert.equal(liveRingBadge({...guest,again:'ice-scout',pick:2}).again,undefined);
});

test('新局等待期间阵主能直接行动，队友可在施法时回来，下一轮再接手',()=>{
    const {a,b,badges}=collected();
    a.act('again');b.act('again');
    const old=badges.get('guest');
    a.live.tick(2000);
    assert.equal(a.live.assist(a.ctx.battle),null);
    a.ctx.animation={turn:1,index:0,events:[]};
    a.live.tick(2200);b.live.tick(2200);
    assert.equal(badges.get('host').from,old.key);
    assert.equal(badges.get('guest').key,badges.get('host').key);
    assert.equal(a.live.pilot,null);
    assert.equal(b.live.guestModel().options.length,0);
    assert.match(b.live.guestModel().hint,/本回合由 AI/);
    assert.equal(b.live.ring.units[1].name,'小葵');
    assert.equal(b.live.ring.mine,false);
    a.ctx.animation=null;a.ctx.battle.turn=2;
    a.live.tick(2400);b.live.tick(2400);
    assert.equal(a.live.pilot.peerId,'guest');
    assert.ok(b.live.guestModel().options.length);
    assert.equal(b.live.ring.units[1].name,'guest');
    assert.equal(b.live.ring.mine,true);
    assert.equal(b.live.guestModel().pick,0);
});

test('新局原队友未能回来，保留期满才对路人重新开放，旧邀请不能选牌',()=>{
    const {a,b,badges}=collected();
    a.act('again');b.act('again');
    a.live.tick(2000);
    const key=badges.get('host').key;
    badges.set('other',{key,host:'host',turn:1,pick:1});
    a.live.tick(12000);
    assert.equal(a.live.pilot,null);
    assert.equal(a.live.assist(a.ctx.battle),null);
    a.live.tick(15000);
    assert.equal(a.live.pilot.peerId,'other');
    assert.equal(badges.get('host').from,undefined);
});

test('助战者暂停刷新不会继续占座，也不能让过期邀请影响新出牌',()=>{
    const {a,b,c,tick,badges}=paired();
    b.act(1);tick();
    const away=liveRingBadge({...badges.get('guest'),away:true});
    badges.set('guest',away);
    assert.equal(a.live.assist(a.ctx.battle),null);
    assert.equal(a.live.pilot,null);
    a.live.tick(3000);c.live.tick(3000);
    assert.ok(c.live.guestModel().joinable);
    c.act('join');a.live.tick(3200);
    assert.equal(a.live.pilot.peerId,'other');
    assert.equal(a.live.assist(a.ctx.battle),null);
});

test('选牌确认后先暂离再获胜，AI 使用自己的牌，原队友能查战果并再约',()=>{
    const {a,b,c,guard,resolve,battle,tick,badges}=paired({planNext:()=>'ice-scout'});
    a.ctx.world.encounters.push({id:'ice-scout',monster:content.monsters['ice-scout']});
    battle.sides.far[0].hp=1;
    b.act(guard);tick();
    assert.equal(badges.get('host').ack,guard);
    badges.set('guest',liveRingBadge({...badges.get('guest'),away:true}));
    a.live.tick(7000);c.live.tick(7000);
    assert.equal(c.live.guestModel().joinable,true);
    assert.equal(a.live.pilot,null);
    assert.equal(badges.get('host').ack,0);
    assert.equal(resolve().key,'Life_SingleAttack_Level1');
    assert.equal(battle.winner,'near');
    a.live.tick(7200);c.live.tick(7200);
    const played=badges.get('host');
    assert.equal(played.helper,'');
    assert.equal(played.result.pick,0);
    assert.equal(played.result.away,true);
    assert.equal(played.result.auto,true);
    assert.equal(a.live.pilot,null);
    assert.equal(c.live.ring.units[1].name,'小葵');
    assert.deepEqual(played.result.ally,['cast','Life_SingleAttack_Level1',2]);
    Object.assign(a.ctx,{battle:null,animation:null,stage:'world'});
    a.live.tick(7400);b.live.tick(7400);c.live.tick(7400);
    const recap=a.live.guestModel();
    assert.equal(recap.again,'再约一局');
    assert.match(recap.summary.ally,/guest暂离.*AI/);
    assert.equal(recap.summary.notice,'');
    assert.deepEqual(b.live.guestModel().summary,recap.summary);
    assert.equal(badges.get('guest').pick,0);
    assert.equal(c.live.guestModel(),null);
    b.act('again');a.live.tick(7600);
    assert.equal(a.live.guestModel().again,'接受邀请');
});

test('暂离后有人接手、离场、越界或换局时，旧队友失去再约资格',()=>{
    for (const change of ['replacement','left','far','other-key','never-joined']) {
        const {a,c,resolve,battle,badges}=paired({planNext:()=>'ice-scout'});
        battle.sides.far[0].hp=1;
        const away=liveRingBadge({...badges.get('guest'),away:true});
        badges.set('guest',away);
        a.live.tick(6000);c.live.tick(6000);
        if (change==='replacement') c.act('join');
        if (change==='left') badges.delete('guest');
        if (change==='far') battle.openWorldRing={...anchor,x:9999};
        if (change==='other-key') badges.set('guest',{...away,key:'other'});
        if (change==='never-joined') {
            badges.delete('guest');
            badges.set('other',away);
        }
        a.live.tick(6200);
        resolve();
        Object.assign(a.ctx,{battle:null,animation:null,stage:'world'});
        a.live.tick(6400);
        assert.equal(badges.get('host')?.helper,change==='replacement'?'other':undefined,change);
    }
});

test('受理过的队友在锁牌瞬间暂离，直接收奖仍保留身份，未出手归 AI',()=>{
    const {a,b,badges,battle,guard,tick}=paired();
    b.act(guard);tick();
    badges.set('guest',liveRingBadge({...badges.get('guest'),away:true}));
    assert.equal(a.live.assist(battle),null);
    battle.finished=true;battle.winner='near';
    a.live.resolved(battle,1,[],null);
    Object.assign(a.ctx,{battle:null,animation:null,stage:'world'});
    tick();
    assert.match(a.live.guestModel().summary.ally,/暂离.*AI.*未出手/);
    assert.deepEqual(a.live.guestModel().summary,b.live.guestModel().summary);
});

test('回到同一选牌回合需重新选择，不能自动重发暂离前的护盾',()=>{
    const {a,b,guard,tick,badges,battle}=paired();
    b.act(guard);tick();
    badges.set('guest',liveRingBadge({...badges.get('guest'),away:true}));
    a.live.tick(6000);
    b.room.inputExpired=true;
    b.live.tick(6100);a.live.tick(6300);
    b.room.inputExpired=false;
    b.live.tick(6500);
    assert.equal(badges.get('guest').pick,0);
    assert.equal(a.live.assist(battle),null);
    assert.match(b.live.guestModel().hint,/重新选牌/);
    b.act(guard);a.live.tick(6700);
    assert.equal(a.live.assist(battle).index,guard);
});

test('原队友回来时阵主恰好行动，不丢战果，也不恢复过期选择',()=>{
    const {a,b,guard,tick,badges,battle,resolve}=paired();
    b.act(guard);tick();
    battle.sides.far[0].hp=1;
    badges.set('guest',liveRingBadge({...badges.get('guest'),away:true}));
    a.live.tick(6000);
    b.room.inputExpired=true;
    b.live.tick(6200);
    assert.equal(badges.get('guest').pick,0);
    assert.equal(resolve().key,'Life_SingleAttack_Level1');
    Object.assign(a.ctx,{battle:null,animation:null,stage:'world'});
    a.live.tick(6400);
    assert.equal(a.live.guestModel().recap,true);
    assert.equal(badges.get('host').result.pick,0);
    assert.equal(badges.get('host').result.auto,true);
});

test('末回合开始和奖励出现时立刻更新，等阵主回岛后双方才能再约',()=>{
    const {a,b,c,battle,attack,resolve,tick,badges}=paired({planNext:()=>'ice-scout'});
    a.ctx.world.zone='camp';
    a.ctx.world.encounters.push({id:'ice-scout',monster:content.monsters['ice-scout']});
    battle.sides.far[0].hp=1;
    b.act(attack);tick();resolve();
    assert.equal(badges.get('host').phase,'play');
    assert.deepEqual(badges.get('host').choices,[]);
    assert.equal(badges.get('host').ack,0);
    a.ctx.animation=null;
    a.live.playbackEnded(battle);
    assert.equal(badges.get('host').phase,'won');
    assert.equal(badges.get('host').after,undefined);
    b.live.tick(7000);c.live.tick(7000);
    assert.match(b.live.guestModel().hint,/等星雨收奖/);
    assert.doesNotMatch(c.live.guestModel().hint,/收奖/);
    assert.equal(b.live.guestModel().again,undefined);
    b.act('again');
    assert.equal(badges.get('guest').again,undefined);
    Object.assign(a.ctx,{stage:'world',battle:null});
    a.live.tick(7200);b.live.tick(7200);
    assert.deepEqual(a.live.guestModel().summary,b.live.guestModel().summary);
    assert.equal(b.live.guestModel().again,'再约一局');
    b.act('again');a.live.tick(7400);
    assert.equal(a.live.guestModel().again,'接受邀请');
});

test('等待收奖时主动离阵不会重新绑定，延迟的旧战斗结束回调不能覆盖新局',()=>{
    const {a,b,battle,attack,resolve,tick,badges}=paired();
    battle.sides.far[0].hp=1;
    b.act(attack);tick();resolve();
    a.ctx.animation=null;tick();
    b.act('leave');
    Object.assign(a.ctx,{stage:'world',battle:null});
    tick();
    assert.equal(a.live.guestModel(),null);
    assert.equal(badges.size,0);
    Object.assign(a.ctx,{stage:'battle',battle:fight()});
    a.live.toggle();tick();
    const current=badges.get('host');
    a.live.playbackEnded(battle);
    assert.equal(badges.get('host'),current);
});


test('阵主在护盾施法中暂停，下一轮同伴仍在且不能沿用上轮选择',()=>{
    const {a,b,guard,resolve,badges,battle,tick}=paired();
    b.act(guard);tick();resolve();
    assert.equal(battle.finished,false);
    assert.equal(badges.get('host').phase,'play');
    assert.equal(badges.get('host').ack,0);
    b.live.tick(7000);
    assert.match(b.live.guestModel().summary.ally,/guest.*星雨/);
    a.ctx.animation=null;
    a.live.tick(7200);b.live.tick(7200);
    assert.equal(b.live.guestModel().turn,2);
    assert.equal(b.live.guestModel().pick,0);
    assert.equal(a.live.assist(battle),null);
    assert.equal(a.live.pilot.peerId,'guest');
});

test('助战等待栏按本机界面语言显示回合、战果和离阵操作，保留角色名',()=>{
    const {a,b,battle,attack,resolve,tick}=paired();
    a.ctx.world.zone='camp';
    battle.sides.far[0].hp=1;
    b.act(attack);tick();resolve();a.ctx.animation=null;tick();
    try {
        for (const lang of ['en','ja','ko']) {
            const table=parseLocaleFile(readFileSync(new URL('../data/adventure/locale/'+lang+'.txt',import.meta.url),'utf8'));
            setTranslator(text=>lookup(text,lang,{[lang]:table}),lang);
            const model=b.live.guestModel();
            assert.match(model.hint,/星雨/);
            assert.doesNotMatch(model.hint,/收奖/);
            assert.doesNotMatch(model.title,/回合|胜利！/);
            assert.doesNotMatch(model.summary.hero,/回合|跳过/);
            assert.doesNotMatch(model.summary.ally,/烈火侦察兵|法术/);
            assert.ok(table['离阵']);
            assert.equal(model.again,undefined);
        }
    } finally { setTranslator(null); }
});

test('公开助战只发口令编号，旁观者各用自己的第二语言看口令和续局邀请',()=>{
    const {a,b,c,tick,badges}=roomFixture();
    b.ctx.save.languageLearning={target:'ja'};
    c.ctx.save.languageLearning={target:'ko'};
    tick();a.live.toggle();tick();
    a.live.signal(a.ctx.battle,'shield');tick();
    assert.equal(badges.get('host').signal,'shield');
    assert.equal(b.live.guestModel().signal,'守って！');
    assert.equal(c.live.guestModel().signal,'지켜 줘!');
    const match=collected();
    match.b.ctx.save.languageLearning={target:'ko-KR'};
    match.a.act('again');match.tick();
    assert.equal(match.b.live.guestModel().signal,'한 판 더 할까?');
    match.b.ctx.save.languageLearning.target='ja';
    assert.equal(match.b.live.guestModel().signal,'もう一回やろう？');
});
