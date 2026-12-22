import {el} from './primitives.js';
import {choice,hint,line,mark,title} from './view_squad_controls.js';
import {fmt} from './view_ship_collection.js';
import {voyageTime} from '../../island_voyage_core.js';
import {fleetCalendar} from '../../partner_reminder_core.js';
import {downloadCalendar} from './view_partner_mail.js';
import {tr} from '../../locale_runtime.js';
import {waitingRoom} from './view_harbor_waiting.js';

const notes={
    zh:['交给你啦！','周末见！','谢谢你！'],
    en:['Your turn!','See you this weekend!','Thank you!'],
    ja:['お願いね！','週末に会おう！','ありがとう！'],
    ko:['부탁해!','주말에 만나!','고마워!'],
};
const tasks=['修塔身','装灯芯'];
const ready=i=>i.mine.length>0 && i.other.length>0;
const meetingTitle=m=>m.offer && !m.offer.ours?'改约提议':m.due?'联航赴约':m.yes?'查看约航':'周末约航';
const pactTitle=a=>a.island?'共同星岛':a.yes?'小队联盟':'结盟邀请';
const slotName=slot=>tr(slot<2?'周六':'周日')+(slot%2?' 20:00':' 15:00');
function when({week,slot}) {
    const day=new Date(voyageTime(week,slot)+8*3600000);
    return (day.getUTCMonth()+1)+'/'+day.getUTCDate()+' · '+slotName(slot);
}

export function friendActions({h,navigate},friend) {
    const m=h.meeting,a=h.alliance;
    return line((!m || m.id===friend.id) && choice(m?meetingTitle(m):'约下次','harborPlan',
        ()=>navigate('meeting',friend),'gold'),
    (!a || a.id===friend.id) && choice(a?pactTitle(a):'邀请结盟','harborAlly',
        ()=>navigate('alliance',friend),'quiet'));
}

export function portInvites({h,box,navigate,label}) {
    const m=h.meeting,a=h.alliance;
    if (!m && !a) return;
    const cards=el('div','ha-inbox');
    const card=(event,page,caption,detail)=>choice([el('strong','',caption),el('small','',label(event)),
        el('span','',detail)],page==='meeting'?'harborPlan':'harborAlly',()=>navigate(page,event),'quiet');
    if (m) cards.append(card(m,'meeting',meetingTitle(m),when(m)));
    if (a) {
        const i=a.island;
        cards.append(card(a,'alliance',pactTitle(a),i?(ready(i)?'灯塔已点亮':i.mine.length?'等对方接力':tasks[i.part]):
            fmt('确认 {n} · {m}',{n:a.mine,m:a.other})));
    }
    box.append(cards);
}

function teams({s,label},event,render) {
    return el('div','ha-teams',[s,event].map((team,i)=>el('section','ha-team',
        el('b','',label(team)),render(i,i?event.other:event.mine))));
}

function confirm(ctx,text,action) {
    const {box,draft,redraw}=ctx;
    box.append(title(text),line(choice('保留','linkKeep',()=>{draft.confirm='';redraw();},'quiet'),
        choice('确认','linkConfirm',action,'warn')));
}

function schedule(ctx,friend,m) {
    const {s,box,op,draft,redraw}=ctx;
    const offer=m?.due;
    const now=offer?voyageTime(m.week,m.slot)+3600000:s.voyage.now;
    const possible=week=>[0,1,2,3].filter(slot=>voyageTime(week,slot)>now);
    const current=possible(s.week);
    const week=draft.week??(current.length?s.week:s.week+7);
    const slots=possible(week);
    const another=week===s.week?s.week+7:s.week;
    const times=el('div','ha-times');
    for (const i of slots) {
        const b=mark(choice(slotName(i),'fleetSlot',()=>{draft.pick=i;redraw();},'quiet'),draft.pick===i);
        b.disabled=m?.week===week && m.slot===i;
        b.dataset.slot=i;
        times.append(b);
    }
    const send=choice(offer?'发送提议':m?'确认改期':'发出邀约','fleetSendPlan',()=>{
        if (offer) op('offerHarbor',{run:m.run,week,slot:draft.pick});
        else op('planHarbor',{target:friend.id,run:m?.run??'',week,slot:draft.pick});
    },'gold');
    send.disabled=!slots.includes(draft.pick) || m?.week===week && m.slot===draft.pick;
    box.append(line(title(week===s.week?'本周末':'下周末'),hint('北京时间'),
        possible(another).length>0 && choice(another===s.week?'本周末':'下周末','fleetWeek',()=>{
            draft.week=another;draft.pick=undefined;redraw();
        },'quiet')),times,
    hint(offer?'对方接受前原约有效。出发后提议取消，没出发则到期转为新邀请。':
        m?'改期后，两队都要重新确认。':'对方上线就能收到。预约不占座，也不展示星舟。'),
    line(m && choice('保留原约','fleetKeepDate',()=>{draft.edit=draft.offerEdit=false;redraw();},'quiet'),send));
}

function meeting(ctx,friend) {
    const {s,h,box,draft,op,redraw}=ctx;
    const m=h.meeting;
    if (!m || (draft.edit && !m.due) || (draft.offerEdit && m.due && !m.offer)) return schedule(ctx,friend,m);
    const at=voyageTime(m.week,m.slot);
    const send=value=>op('replyHarbor',{run:m.run,value});
    if (draft.confirm==='decline') return confirm(ctx,'婉拒这次约航？',()=>op('declineHarbor',{run:m.run}));
    if (draft.confirm==='withdraw') return confirm(ctx,'撤回后两队的约定会取消。',()=>send(0));
    if (m.due) {
        if (waitingRoom(ctx,m,when)) return;
    } else {
        box.append(title(when(m),' · ',hint('北京时间')),teams(ctx,m,(_,n)=>el('strong','',fmt('确认 {n} 人',{n}))),
            hint(m.mine && m.other?'两队都有人确认了，提前 15 分钟可报到。':
                m.host?'邀约已送达，等对方回应。':'对方想和你们一起救金鲸。'));
    }
    const controls=line();
    if (m.yes) {
        if (m.due && !m.offer) controls.append(choice('提议改约','fleetOffer',()=>{
            draft.offerEdit=true;draft.week=draft.pick=undefined;redraw();
        },'quiet'));
        if (at>s.voyage.now) controls.append(choice('下载日历','fleetCalendar',
            ()=>downloadCalendar(fleetCalendar(at,s.voyage.now)),'quiet'));
        if (!(ctx.r?.phase==='lobby' && ctx.r.me>=0)) controls.append(choice('撤回确认','fleetWithdraw',()=>{
            if (m.host && m.mine===1) {draft.confirm='withdraw';redraw();}
            else send(0);
        },'quiet'));
    } else {
        controls.append(choice('我会来','fleetRsvp',()=>send(1),'gold'));
        if (!m.mine) controls.append(choice('婉拒','fleetDecline',()=>{draft.confirm='decline';redraw();},'quiet'));
    }
    if (!m.due) controls.append(choice('改期','fleetEdit',()=>{draft.edit=true;draft.week=m.week;redraw();},'quiet'));
    box.append(controls);
}

function message(lang,note) {
    const text=el('span','ha-note',notes.zh[note]);
    const translation=(notes[lang]||notes.zh)[note];
    if (translation!==tr(notes.zh[note])) {
        const word=el('small','');
        word.textContent=translation;
        text.append(word);
    }
    return text;
}

function island(ctx,a) {
    const {box,lang,draft,op,redraw,panel}=ctx;
    const i=a.island;
    const complete=ready(i);
    panel.dataset.beacon=complete?'lit':i.mine.length || i.other.length?'half':'start';
    panel.dataset.built=String(i.done);
    if (i.past) box.append(hint(fmt('以往共建 · 灯塔 {n} 座 · 纪念星 {m} 枚',{n:i.past.lights,m:i.past.escorts})));
    box.append(title(i.sailed?'金鲸同行 · 纪念星已挂上灯塔':complete?'两队点亮了灯塔！':'接力建灯塔'),
        teams(ctx,a,n=>{
            const rows=n?i.other:i.mine;
            const task=tasks[n?1-i.part:i.part];
            if (!rows.length) return [hint(task),el('strong','',n?'等对方接力':'轮到我们了')];
            const index=(draft[n]??0)%rows.length,row=rows[index];
            const who=el('bdi','hb-name');
            who.textContent=row.name;
            who.title=row.name;
            return [line(who,hint(index?'挂星灯':task)),message(lang,row.note),
                rows.length>1 && choice((index+1)+' / '+rows.length+' ›','nextBuilder',()=>{
                    draft[n]=(index+1)%rows.length;redraw();
                },'quiet')];
        }));
    if (!a.yes) {
        box.append(line(hint('自愿加入后可以共建。'),choice('加入共建','allyJoin',
            ()=>op('replyHarbor',{run:a.run,value:1}),'gold')));
    } else if (draft.confirm==='quit') {
        return confirm(ctx,a.mine===2?'退出后不足两人，联盟将解除。收藏保留。':'退出联盟？可以再次加入。',
            ()=>op('quitHarbor',{run:a.run}));
    } else if (!i.done && i.mine.length<4) {
        const lines=el('div','ha-notes',notes.zh.map((text,n)=>mark(choice(message(lang,n),'buildNote',()=>{
            draft.note=n;redraw();
        },'quiet'),n===draft.note)));
        const build=choice(i.mine.length?'挂星灯':tasks[i.part],'buildBeacon',
            ()=>op('buildHarbor',{run:a.run,week:i.week,value:draft.note}),'gold');
        build.disabled=draft.note===undefined;
        box.append(hint('选一句留言，双方会看到你的角色名。'),lines,build);
    } else box.append(hint(complete?'周一交换分工，点亮记录会保留。':'已留下署名和留言，伙伴上线就能接力。'));
}

function alliance(ctx,friend) {
    const {h,box,draft,op,redraw}=ctx;
    const a=h.alliance;
    if (a?.island) return island(ctx,a);
    box.append(title('两支小队，一座灯塔'),hint('每队至少两人同意就能结盟。可分开上线，周一交换分工。'));
    if (!a) {
        box.append(choice('发出结盟邀请','allySend',()=>op('allyHarbor',{target:friend.id}),'gold'));
        return;
    }
    box.append(teams(ctx,a,(_,n)=>el('strong','',fmt('同意 {n} 人',{n}))));
    if (draft.confirm==='decline') return confirm(ctx,'婉拒结盟邀请？',()=>op('declineHarbor',{run:a.run}));
    if (draft.confirm==='withdraw') return confirm(ctx,'撤回后结盟邀请会取消。',()=>op('replyHarbor',{run:a.run,value:0}));
    const send=()=>op('replyHarbor',{run:a.run,value:a.yes?0:1});
    box.append(line(a.yes?choice('撤回同意','allyWithdraw',()=>{
        if (a.host && a.mine===1) {draft.confirm='withdraw';redraw();}
        else send();
    },'quiet'):choice('同意结盟','allyJoin',send,'gold'),
    !a.mine && choice('婉拒','allyDecline',()=>{draft.confirm='decline';redraw();},'quiet')));
}

export function renderAlliance(ctx,friend) {
    const {h,ui,navigate,box,panel,label}=ctx;
    const plan=ui.page==='meeting',event=h[ui.page];
    const key=[event?.run,!!event?.island,event?.yes,event?.due].join('/');
    if (ui.draft.key!==key) {
        const ended=!event && ui.draft.enrolled;
        ui.draft={key,enrolled:!!event,island:!!event?.island,
            feedback:ended && (plan?'这次约航已结束。':ui.draft.island?'联盟已解除，原小队和收藏保留。':'结盟邀请已结束。')};
    }
    // A teammate may have accepted while this confirmation was open.
    // Do not leave an outdated team-wide decline in place of their reply.
    if (ui.draft.confirm==='decline' && event?.mine) ui.draft.confirm='';
    const caption=plan?'周末约航':event?.island?'共同星岛':'小队联盟';
    panel.append(el('div','vg-top hb-head',el('strong','',caption),el('b','',label(friend))),box);
    if (ui.draft.feedback) box.append(hint(ui.draft.feedback));
    const view={...ctx,draft:ui.draft};
    if (plan) meeting(view,friend);
    else alliance(view,friend);
    const back=line(choice(ui.book?'伙伴册':ctx.r?.phase==='lobby'?'返回登船':ctx.r?'返回结算':'返回星港',
        'linkBack',()=>navigate(null),'quiet'));
    const next=plan?'alliance':'meeting';
    const other=h[next];
    if (!other || other.id===friend.id) back.append(choice(plan?(other?pactTitle(other):'邀请结盟'):
        (other?meetingTitle(other):'约下次'),'linkSwitch',()=>navigate(next,friend),'quiet'));
    if (event?.island && event.yes && !ui.draft.confirm) back.append(choice('退出联盟','allyQuit',()=>{
        ui.draft.confirm='quit';ctx.redraw();
    },'quiet'));
    box.append(back);
}
