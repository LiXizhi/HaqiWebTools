import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as yieldTurn,setTimeout as delay} from 'node:timers/promises';
import {createCampDuet} from '../js/social/camp_duet.js';
import {duetBadge} from '../js/camp_duet_core.js';
import {partnerBadge} from '../js/partner_badge_core.js';
import {partnerDay} from '../js/camp_partner_core.js';

const today=Date.UTC(2026,11,19,7);
const tomorrow=today+86400000;
let visit=0;

// Fresh controllers, role saves and server-assigned ids on every visit.
// Only the validated, last published appearance is visible to the other side.
// Asynchronous identity and time-slot exchanges use the actual WebCrypto API.
function camp({saves,clock=today,instance=7,distance=30}={}) {
    const ids=['a','b'].map(prefix=>prefix+'-'+(++visit));
    const roles=saves?structuredClone(saves):['小蓝','青藤'].map(name=>({name,zone:'camp'}));
    const writes=[0,0],fail=[false,false],switches=[];
    const stored=roles.map(save=>structuredClone(save.campPartner));
    const out=[{},{}];
    let visible=[{},{}],now=0;
    const clients=roles.map((save,i)=>{
        save.position={x:50+i*distance,y:30};
        function wear(id,player,field,badge,validate) {
            assert.equal(id,'haqi:camp');
            assert.equal(player,ids[i]);
            out[i][field]=validate(badge);
            return !badge || !!out[i][field];
        }
        const server={
            duetRoom(id) {
                assert.equal(id,'haqi:camp');
                const peer=roles[1-i];
                return {selfId:ids[i],instanceId:instance,inputExpired:false,peers:[{
                    id:ids[1-i],position:peer.position,profile:{name:peer.name,...visible[1-i]},
                }]};
            },
            wearDuet:(id,p,badge)=>wear(id,p,'duet',badge,duetBadge),
            wearPartner:(id,p,badge)=>wear(id,p,'bloom',badge,partnerBadge),
            switchInstance:value=>switches.push(value),
        };
        const ctx={stage:'world',save,gameServerSession:server};
        return createCampDuet(()=>ctx,undefined,()=>{
            writes[i]++;
            if (fail[i]) return false;
            stored[i]=structuredClone(save.campPartner);
            return true;
        },()=>clock);
    });
    const [a,b]=clients;
    function step(ms=1100,publish=true) {
        if (publish) visible=structuredClone(out);
        now+=ms;
        for (const c of clients) c.tick(now);
    }
    async function until(predicate,label) {
        for (let i=0;i<180;i++) {
            if (predicate()) return;
            if (i%8===0) await delay(1);
            else await yieldTurn();
            // About one public snapshot per second, even if multiple local decisions are queued.
            step(125,i%8===0);
        }
        assert.fail(label+' ('+clients.map(c=>c.model?.partner?.view||c.model?.phase).join(', ')+')');
    }
    const both=view=>until(()=>clients.every(c=>c.model?.partner?.view===view),view);
    const recognize=()=>until(()=>clients.every((c,i)=>c.model?.partner?.found===ids[1-i]),'recognize');
    function join() {
        assert.ok(a.act('invite',ids[1]));
        step();
        assert.equal(b.model.phase,'invited');
        assert.ok(b.act('accept'));
        step();step();
        assert.ok(clients.every(c=>c.active));
    }
    function next() {
        for (const c of clients) assert.ok(c.act('next'));
        step();
        for (const c of clients) assert.equal(c.model.phase,'play');
    }
    function turn(miss=false) {
        for (const c of clients) assert.ok(c.act('signal'));
        step();
        const {attacker,element,target}=a.model;
        assert.ok(clients[attacker].act('pick',element));
        assert.ok(clients[1-attacker].act('pick',miss?1-target:target));
        step();
        assert.equal(a.model.phase,b.model.phase);
    }
    function win() {
        for (let i=0;i<a.model.goal;i++) {
            turn();
            if (a.model.phase==='round') next();
        }
        for (const c of clients) assert.equal(c.model.phase,'won');
    }
    async function offer(slot='evening') {
        assert.ok(a.act('plan'));
        await until(()=>a.model.partner.canSend,'send');
        assert.ok(a.act('slot',slot));
        await until(()=>b.model.partner.view==='offer','receive');
        assert.equal(b.model.partner.proposal,slot);
    }
    function leave() {
        assert.ok(a.act('leave'));
        step();step();
        assert.ok(clients.every(c=>!c.active));
    }
    function unbound() {
        assert.deepEqual(roles.map(s=>!!s.campPartner),[false,false],'双方内存无残留');
        assert.deepEqual(stored.map(Boolean),[false,false],'双方持久角色无残留');
    }
    step();
    return {a,b,ids,clients,roles,out,writes,stored,fail,switches,step,until,both,recognize,join,next,turn,win,offer,leave,unbound};
}

async function paired() {
    const game=camp();
    const {a,b,roles,out,writes}=game;
    game.join();
    assert.equal(a.act('plan'),false);
    game.win();
    await game.offer();
    assert.deepEqual(writes,[0,0]);
    assert.equal(a.act('next'),false);
    assert.equal(b.act('next'),false);
    assert.ok(b.act('agree'));
    assert.equal(b.act('agree'),false);
    await game.both('done');
    assert.deepEqual(writes,[1,1]);
    for (const [i,save] of roles.entries()) {
        const r=save.campPartner;
        assert.equal(r.name,roles[1-i].name);
        assert.equal(r.instanceId,7);
        assert.equal(r.days,1);
        assert.equal(r.meetDay,partnerDay(tomorrow));
        assert.equal(r.slot,'evening');
        assert.ok(r.seed===roles[1-i].campPartner.seed);
        assert.equal(JSON.stringify(out).includes(r.seed),false);
        assert.equal(JSON.stringify(out).includes('evening'),false);
    }
    game.leave();
    return game;
}

test('双方同意后约好明晚，换连接跨日重认，异地邀约，胜利成长且同日不重复',async()=>{
    const first=await paired();
    const game=camp({saves:first.roles,clock:tomorrow,distance:900});
    const {a,b,clients,roles,writes}=game;
    await game.recognize();
    for (const [i,c] of clients.entries()) {
        assert.notEqual(first.ids[i],game.ids[i]);
        assert.equal(c.model.partner.due,true);
        assert.equal(c.model.partner.today,false);
        assert.equal(c.model.partner.slot,'evening');
        assert.equal(c.model.candidates[0].id,game.ids[1-i]);
    }
    game.join();
    for (const c of clients) {
        assert.ok(c.model.partner.together);
        assert.ok(c.model.reunion && c.model.ward);
    }
    game.turn(true);
    for (const c of clients) {
        assert.equal(c.model.last.protectedHit,true);
        assert.equal(c.model.hearts,2);
        assert.equal(c.model.ward,false);
    }
    assert.deepEqual(writes,[0,0]);
    game.next();
    game.win();
    for (const c of clients) {
        assert.equal(c.model.partner.days,2);
        assert.ok(c.model.partner.grown && c.model.partner.together && c.model.partner.today);
    }
    assert.deepEqual(writes,[1,1]);
    game.next();
    game.win();
    assert.deepEqual(writes,[1,1]);
    assert.equal(a.model.partner.grown,false);
    await game.offer('noon');
    assert.ok(b.act('agree'));
    await game.both('done');
    for (const [i,save] of roles.entries()) {
        assert.equal(save.campPartner.days,2);
        assert.equal(save.campPartner.meetDay,partnerDay(tomorrow)+1);
        assert.equal(save.campPartner.slot,'noon');
        assert.ok(save.campPartner.seed===first.roles[i].campPartner.seed);
    }
    assert.deepEqual(writes,[2,2]);
});

test('约定当天在其他岛可自主返回，离线不冒充搭档在线，清除仅修改本人档案',async()=>{
    const [save,other]=(await paired()).roles;
    save.zone='town';
    let trips=0;
    const ctx={stage:'world',save,gameServerSession:{state:{connected:false}}};
    const c=createCampDuet(()=>ctx,undefined,()=>true,()=>tomorrow,()=>{trips++;});
    c.tick(1000);
    assert.ok(c.model.partner.away);
    assert.equal(trips,0);
    assert.ok(c.act('camp'));
    assert.equal(trips,1);
    save.zone='camp';
    c.tick(2200);
    assert.ok(c.model.partner.offline);
    assert.equal(c.model.partner.found,null);
    assert.ok(c.act('forget'));
    assert.equal(save.campPartner,undefined);
    assert.ok(other.campPartner);
});

test('同名新角色不会被当作搭档，胜利不覆盖旧约',async()=>{
    const first=await paired();
    const stranger={zone:'camp',name:first.roles[1].name};
    const game=camp({saves:[first.roles[0],stranger],clock:tomorrow});
    const {a,b,roles}=game;
    await game.until(()=>!!game.out[0].bloom?.proof,'present');
    game.step();
    assert.equal(a.model.partner.found,null);
    game.join();
    assert.equal(a.model.reunion,false);
    assert.equal(b.model.ward,false);
    game.win();
    assert.equal(a.model.partner.view,'other');
    assert.equal(a.act('plan'),false);
    assert.equal(roles[0].campPartner.days,1);
    assert.equal(roles[1].campPartner,undefined);
    assert.deepEqual(game.writes,[0,0]);
});

test('约定分线可主动前往，解绑后双方失去重认，彼此的角色仍各自独立',async()=>{
    const first=await paired();
    const game=camp({saves:first.roles,instance:11,clock:tomorrow});
    const {a,b,roles,switches}=game;
    await game.recognize();
    assert.equal(a.model.partner.elsewhere,true);
    assert.ok(a.act('meet'));
    assert.deepEqual(switches,[7]);
    assert.ok(a.act('forget'));
    assert.equal(roles[0].campPartner,undefined);
    assert.equal(a.act('forget'),false);
    game.step();game.step();
    assert.equal(b.model.partner.found,null);
    assert.equal(roles[1].campPartner.days,1);
    assert.ok(b.act('forget'));
    assert.equal(roles[1].campPartner,undefined);
    game.join();
    assert.equal(a.model.ward,false);
    assert.equal(b.model.reunion,false);
});

test('返回、拒绝、撤销、放弃邀请和超时都不会创建搭档',async()=>{
    for (const reason of ['reject','cancel','leave','timeout']) {
        const game=camp();
        const {a,b,writes}=game;
        game.join();game.win();
        assert.ok(a.act('plan'));
        assert.ok(a.act('back'));
        assert.equal(a.act('slot','any'),false);
        assert.equal(b.act('agree'),false);
        await game.offer('any');
        if (reason==='leave') game.leave();
        else if (reason==='timeout') {
            game.step(36000);
            assert.equal(b.act('agree'),false);
            assert.equal(a.model.partner.view,'expired');
        } else {
            assert.ok((reason==='reject'?b:a).act('pass'));
            await game.both('pass');
            assert.equal(b.act('agree'),false);
            game.next();
        }
        assert.deepEqual(writes,[0,0]);
        game.unbound();
    }
});

test('双方同时选时间只保留队长提议，即使同一时段也必须再次明确同意',async()=>{
    for (const slot of ['evening','noon']) {
        const game=camp();
        const {a,b,clients,roles}=game;
        game.join();game.win();
        for (const c of clients) assert.ok(c.act('plan'));
        await game.until(()=>clients.every(c=>c.model.partner.canSend),'both ready');
        assert.ok(a.act('slot','noon'));
        assert.ok(b.act('slot',slot));
        await game.until(()=>b.model.partner.view==='offer','crossed offers');
        assert.equal(b.model.partner.proposal,'noon');
        assert.equal(a.model.partner.view,'ask');
        assert.equal(a.act('agree'),false);
        assert.deepEqual(game.writes,[0,0]);
        assert.ok(b.act('agree'));
        await game.both('done');
        assert.ok(roles.every(save=>save.campPartner.slot==='noon'));
        assert.deepEqual(game.writes,[1,1]);
    }
});

test('发起方撤回与受邀方同意发生在同一轮广播，撤回生效，双方无残留',async()=>{
    const game=camp();
    game.join();game.win();
    await game.offer();
    assert.ok(game.b.act('agree'));
    assert.ok(game.a.act('pass'));
    await game.both('pass');
    game.unbound();
});

test('战斗受邀者也能主动约明天，另一方确认后才保存',async()=>{
    const game=camp();
    const {a,b}=game;
    game.join();game.win();
    assert.ok(b.act('plan'));
    await game.until(()=>b.model.partner.canSend,'guest can send');
    assert.ok(b.act('slot','any'));
    await game.until(()=>a.model.partner.view==='offer','host receives');
    assert.equal(a.model.partner.proposal,'any');
    game.unbound();
    assert.ok(a.act('agree'));
    await game.both('done');
    game.leave();
    assert.deepEqual(game.stored.map(r=>r.slot),['any','any']);
});

for (const seat of [0,1]) {
    const who=seat===0?'发起方':'接受方';
    test(who+'首次落盘失败，双方都不能留下一份单边搭档记录',async()=>{
        const game=camp();
        game.join();game.win();
        await game.offer();
        game.fail[seat]=true;
        assert.ok(game.b.act('agree'));
        await game.until(()=>game.clients[seat].model.partner.view==='error','write failed');
        game.step();game.step();
        assert.ok(game.clients.every(c=>c.model.partner.view!=='done'));
        game.unbound();
    });

    test(who+'在首端写入、另端确认前退出，双方持久角色回滚',async()=>{
        const game=await pendingAgreement();
        assert.ok(game.clients[seat].act('leave'));
        game.step();game.step();
        assert.ok(game.clients.every(c=>!c.active));
        game.unbound();
    });

    test(who+'在双方刚写入、尚未广播确认时退出，不能只留下一个搭档',async()=>{
        const game=await pendingAgreement();
        game.step();
        assert.ok(game.clients.every(c=>c.model.partner.view==='saving'));
        assert.ok(game.clients[seat].act('leave'));
        game.step();game.step();
        game.unbound();
    });
}

async function pendingAgreement() {
    const game=camp();
    game.join();game.win();
    await game.offer();
    assert.ok(game.b.act('agree'));
    await game.until(()=>game.a.model.partner.view==='saving' && game.b.model.partner.view==='yes','waiting for confirmation');
    return game;
}

test('确认中断线重置，双方不保留尚未确认的搭档',async()=>{
    const game=await pendingAgreement();
    game.a.reset();
    game.step();game.step();
    game.unbound();
});

test('确认消息超时，不能将尚未完成的约定留到下一次登录',async()=>{
    const game=await pendingAgreement();
    game.step(36000,false);
    game.step();
    game.unbound();
});

test('接受方刚看到约定成功就退出，最后确认与离开合并时双方都保留约定',async()=>{
    const game=await pendingAgreement();
    await game.until(()=>game.b.model.partner.view==='done','recipient confirmed');
    assert.equal(game.a.model.partner.view,'saving');
    // No additional presence delivery before the first available exit tap.
    assert.ok(game.b.act('leave'));
    game.step();game.step();
    assert.ok(game.clients.every(c=>!c.active));
    assert.deepEqual(game.stored.map(r=>r?.slot),['evening','evening']);
    assert.deepEqual(game.roles.map(s=>s.campPartner?.days),[1,1]);
    assert.ok(game.stored[0].seed===game.stored[1].seed);
});

test('续约落盘失败只撤销新约，保留此前约定以及今天的共赢天数',async()=>{
    const first=await paired();
    const game=camp({saves:first.roles,clock:tomorrow});
    await game.recognize();
    game.join();game.win();
    assert.deepEqual(game.writes,[1,1]);
    await game.offer('noon');
    game.fail[1]=true;
    assert.ok(game.b.act('agree'));
    await game.until(()=>game.b.model.partner.view==='error','rebook failed');
    game.step();game.step();
    for (const record of [...game.roles.map(s=>s.campPartner),...game.stored]) {
        assert.equal(record.days,2);
        assert.equal(record.lastDay,partnerDay(tomorrow));
        assert.equal(record.slot,'evening');
        assert.equal(record.meetDay,partnerDay(tomorrow));
    }
});
