import {el} from './primitives.js';
import {hint,line,title,choice,choices,tile} from './view_squad_controls.js';
import {fmt} from './view_ship_collection.js';
import {harborTide,harborHit} from '../../island_harbor_core.js';
import {spectate,support,nextBoarding,afterVoyage} from './view_harbor_watch.js';

const labels=['待传航标','已发','已回应','已点亮'];
const goals={lobby:0,signal:1,match:2,light:3,won:3};
const chapters={lobby:'金鲸海域 · 集合',signal:'传出航标',match:'回应对船',light:'点亮双塔',won:'金鲸回来了！'};
const nameTag=member=>{
    const n=el('bdi','hb-name');
    n.textContent=member.name;
    n.title=member.name;
    return n;
};

function team(crew,me,goal,waiting,away) {
    const seats=el('div','hb-seats');
    for (let i=0;i<4;i++) {
        const sailor=crew[i];
        const cell=el('div','hb-seat');
        if (sailor) {
            cell.append(nameTag(sailor),el('small','',!goal?'已上船':labels[sailor.step]));
            if (i===me) cell.setAttribute('aria-current','true');
            if (sailor.step>=goal) cell.classList.add('lit');
        } else if (waiting && i===3) {
            cell.classList.add('hw-pending');
            if (away) cell.classList.add('hw-away');
            cell.append(nameTag({name:waiting}),el('small','',away?'等重连':goal?'下局报名':'等登船'));
        } else cell.append(el('small','',goal?'—':i===3?'可加入':'等船员'));
        seats.append(cell);
    }
    return seats;
}

function lobby({r,box,act},ctx) {
    const full=r.mine.length>=3 && r.other.length>=3;
    const m=ctx.h.meeting;
    const date=r.scheduled;
    box.append(title(r.host?'邀请另一艘星舟一起救金鲸':'对方邀你们去救金鲸'),
        hint('两队各到 3 人就能出发，最多 8 人。加入后双方可见角色名。'));
    if (ctx.h.next) nextBoarding(ctx);
    else if (!full) box.append(title(fmt('还差 · 我队 {n} 人 · 对方 {m} 人',
        {n:Math.max(0,3-r.mine.length),m:Math.max(0,3-r.other.length)})));
    else if (r.mine.length!==r.other.length) box.append(hint('人已够，三人队的首位船员回应两次。'));
    if (date && m.offer) box.append(hint('出发后改约提议会取消。'));
    if (date && m.wait) box.append(el('strong','hw-delay',fmt('对方有人在路上 · 约 {n} 分钟',{n:m.wait})));
    const actions=line();
    if (r.me<0 && r.mine.length<4) actions.append(choice(ctx.h.next?.yes?'确认上船':'加入联航',
        'fleetJoin',()=>act('joinHarbor'),'gold'));
    if (r.me>=0) {
        actions.append(choice('下船','fleetLeave',()=>act('leaveHarbor'),'quiet'));
        if (full && !ctx.h.next) actions.append(choice('两队出发','fleetStart',()=>act('startHarbor'),'gold'));
    }
    if (date) actions.append(choice(m.offer?'查看改约提议':'引鲸或改约','fleetWait',()=>ctx.navigate('meeting',m),'quiet'));
    box.append(actions);
}

function relay({r,me,box,ui,lang,act,redraw}) {
    const receivers=r.other.filter((m,i)=>i%r.mine.length===r.me || r.me===3 && i===0 && r.other.length===3);
    if (r.phase==='signal') {
        if (me.step) {
            box.append(line(tile(r.out,lang),title('航标已传出')),hint('等大家发完，再回应对船。'));
        } else box.append(title('挑一个图案发给对船'),choices(lang,i=>act('sendHarbor',i)),
            line(hint('对船船员'),receivers.map(nameTag)));
        return;
    }
    if (me.step>=2) {
        box.append(line(tile(r.incoming,lang),title('回应成功，等伙伴跟上！')));
        return;
    }
    const from=r.other[r.from];
    if (!r.me && r.mine.length<r.other.length)
        box.append(title(r.from===3?'已回应一人，再帮最后一位！':'你负责两人 · 第一位'));
    if (ui.from!==r.from) {
        ui.from=r.from;ui.recall=ui.miss=false;
    }
    const image=el('div','sq-slot',tile(r.incoming,lang));
    image.dataset.clue=r.incoming;
    if (!ui.recall) {
        box.append(line(nameTag(from),hint('传来的航标'),image),
            choice('记住了，去回应','fleetRecall',()=>{ui.recall=true;redraw();},'gold'));
        return;
    }
    const pick=i=>{
        if (i!==r.incoming) {ui.miss=true;redraw();return;}
        act('matchHarbor',i);
    };
    box.append(ui.miss?el('b','sq-miss','再试一次，找对方发的图案'):line(nameTag(from),title('发了什么图案？')),
        choices(lang,pick,1+r.me),choice('再看一次','fleetPeek',()=>{ui.recall=ui.miss=false;redraw();},'quiet'));
}

function lighthouse({box,ui,redraw,act,me}) {
    if (me.step===3) {
        box.append(title('我的灯亮了！'),hint('最后一盏亮起时，金鲸就能回家。'));
        return;
    }
    // Preserve the swing across other crew members' updates. When reduced
    // motion is requested, let the player move the light at their own pace.
    ui.manual??=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false;
    ui.start??=performance.now();
    ui.tick??=0;
    const meter=el('div','hb-track',el('b','hb-zone'));
    const pin=el('i','hb-pin');
    meter.append(pin);
    if (ui.manual) pin.style.left=(ui.tick*25)+'%';
    else {
        pin.classList.add('moving');
        pin.style.animationDelay=-(performance.now()-ui.start)%2400+'ms';
    }
    const fire=()=>{
        const bounds=meter.getBoundingClientRect();
        const fraction=bounds.width?(pin.getBoundingClientRect().left+pin.offsetWidth/2-bounds.left)/bounds.width:
            harborTide(performance.now()-ui.start);
        if (harborHit(fraction)) act('lightHarbor');
        else {ui.miss=true;redraw();}
    };
    const manual=choice(ui.manual?'向前一格':'手动移灯','fleetStep',()=>{
        if (ui.manual) ui.tick=(ui.tick+1)%5;
        ui.manual=true;ui.miss=false;redraw();
    },'quiet');
    box.append(ui.miss?el('b','sq-miss','错过了，再试一次！'):title('灯进金色区域时点亮'),meter,
        line(manual,choice('点亮我的灯','fleetLight',fire,'gold')));
}

function controls({box,r,ui,act,redraw}) {
    if (r.phase==='won' || (r.me<0 && r.phase!=='lobby')) return;
    if (ui.cancel) box.append(hint('结束后两队都将返港，确定吗？'),
        line(choice('留下','fleetStay',()=>{ui.cancel=false;redraw();},'quiet'),
            choice('两队返港','fleetEnd',()=>act('cancelHarbor'),'warn')));
    else box.append(line(hint('可重连，停留 5 分钟无操作将返港。'),
        choice(r.phase==='lobby'&&!r.host?'婉拒联航':'结束联航','fleetCancel',()=>{ui.cancel=true;redraw();},'quiet')));
}

export function renderRaid(ctx) {
    const {r,box,panel,ui,op,lang,redraw,book}=ctx;
    const next=ctx.h.next;
    const {run,phase}=r,goal=goals[phase],me=r.mine[r.me];
    const act=(kind,value)=>op(kind,{run,...(value===undefined?{}:{value}),
        ...(kind==='matchHarbor'?{from:r.from}:{})});
    if (ui.run!==run || ui.phase!==phase) {
        Object.assign(ui,{run,phase,miss:false,recall:false,cancel:false,start:null,tick:0,manual:undefined});
    }
    const members=[...r.mine,...r.other];
    const total=goal?members.length:8;
    const count=members.filter(m=>m.step>=goal).length;
    panel.append(el('div','vg-top hb-head',el('strong','',chapters[phase]),
        el('b','',phase==='lobby'?fmt('上船 {n} + {m} 人',{n:r.mine.length,m:r.other.length}):
            fmt('{n} / {total} 完成',{n:count,total}))),
    el('div','hb-pair',team(r.mine,r.me,goal,next?.mine,next?.mineAway),
        team(r.other,-1,goal,next?.other,next?.otherAway)),box);
    const call={r,me,box,ui,act,lang,redraw};
    if (phase==='lobby') lobby(call,ctx);
    else if (phase==='won') {
        box.classList.add('hb-win');
        box.append(title(me?'双塔齐明 · 金鲸勋章':'伙伴们点亮了双塔！'),
            hint(fmt('与这支小队共同通关 {n} 次',{n:ctx.h.book.find(b=>b.id===r.target)?.wins??1})),
            ctx.h.alliance?.id===r.target && ctx.h.alliance.island?.sailed?hint('金鲸同行 · 纪念星已挂上灯塔'):'');
        afterVoyage(ctx);
        box.append(line(choice('伙伴册','fleetBook',book,'quiet'),
            !ctx.h.next && choice('一起再出发','fleetAgain',()=>op('inviteHarbor',{target:r.target}),'gold'),
            (!ctx.h.meeting || ctx.h.meeting.id===r.target) && choice(ctx.h.meeting?'查看约航':'约下次',
                'fleetPlan',()=>ctx.navigate('meeting',ctx.other),'quiet'),
            choice('返回星港','fleetDock',()=>act('cancelHarbor'),'quiet')));
    } else if (!me) spectate(ctx);
    else if (phase==='light') lighthouse(call);
    else relay(call);
    support(ctx);
    // Let a waiting spectator withdraw only their own signup. The crew's
    // return-to-port action would dismiss both teams.
    if (!next?.yes) controls(call);
}
