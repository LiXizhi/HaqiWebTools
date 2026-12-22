import {el} from './primitives.js';
import {hint,line,title,choice,mark,who,symbol} from './view_squad_controls.js';
import {fill,tr} from '../../locale_runtime.js';
import {voyageCost,voyageTime,voyageWeekend,voyageWindow} from '../../island_voyage_core.js';
import {voyageCalendar} from '../../partner_reminder_core.js';
import {downloadCalendar} from './view_partner_mail.js';

const fmt=(key,args)=>fill(key,args).text;
const slots=[0,1,2,3];
const label=i=>tr(i<2?'周六':'周日')+(i%2?' 20:00':' 15:00');

export function voyageNotice(s) {
    const v=s?.voyage;
    if (!v || !s.members[s.me].joined) return '';
    const id=s.members[s.me].id;
    if (v.run && v.phase!=='won') return v.crew.includes(id)?'继续远征':'队友远征中';
    if (v.ready.length) return '远征集合';
    if (v.slot!==-1 && (v.phase!=='won' || !v.crew.includes(id) || voyageTime(s.week,v.slot)>v.now)) {
        if (voyageTime(s.week,v.slot)-v.now<=900000) return '远征赴约';
        if (!v.yes.includes(id)) return '远征邀约';
    }
    if (v.ship?.nextPlan && !v.ship.nextPlan.yes.includes(id)) return '下周邀约';
    return '';
}

export function voyageAvailable(s) {
    return s?.voyage && s.xp>=voyageCost && voyageWeekend(s.today,s.week) && !s.voyage.won;
}

export function badgeLine(v) {
    return line(el('b','sq-medal vg-medal'+(v.wins?' earned':''),symbol(2),fmt('归航勋章 × {n}',{n:v.wins})),
        hint('每周首次通关获得一枚'));
}

export function boardVoyage(v,send) {
    // Only newer routes need an explicit acknowledgement. A browser with
    // the original helm rules must not reserve a seat on those routes.
    const route=v.ship?.route;
    return send('readySquad',route?{value:1,route}:{value:1});
}

export function schedule(s,ui,send,redraw,box) {
    const v=s.voyage,me=s.members[s.me].id;
    const owner=v.host===me;
    const yes=v.yes.includes(me);
    const at=voyageTime(s.week,v.slot);
    const remaining=Math.ceil((at-v.now)/60000);
    const future=slots.filter(i=>voyageTime(s.week,i)>v.now);
    if (ui.slot!==v.slot) {
        ui.slot=v.slot;
        ui.pick=undefined;
        ui.edit=false;
        ui.cancel=false;
    }
    if (v.slot<0 && !future.length) {
        box.append(hint('本周预约已结束。周日结束前仍可直接登船。'));
        return;
    }
    const form=el('div','vg-plan');
    box.append(form);
    if (v.slot<0 || owner && ui.edit && future.length) {
        form.append(title('约好出发时间',' · ',hint('北京时间')));
        const times=el('div','vg-times');
        for (const i of future) {
            const b=mark(choice(label(i),'slot',()=>{ui.pick=i;redraw();},'quiet'),ui.pick===i);
            b.dataset.slot=i;
            b.disabled=i===v.slot;
            times.append(b);
        }
        const plan=choice(owner?'确认改期':'邀请全队','plan',()=>send('planSquad',{value:ui.pick}),'gold');
        plan.disabled=!future.includes(ui.pick) || ui.pick===v.slot;
        form.append(times,owner&&ui.edit?hint('改期后，队友需要重新确认。'):hint('队友上线就能看到邀约。约好三人，周末一起登船。'),
            line(owner && choice('返回','back',()=>{ui.edit=false;redraw();},'quiet'),plan));
        return;
    }
    const host=s.members.find(m=>m.id===v.host);
    form.append(title(who(s,host),' · ',label(v.slot),' ',hint('北京时间')),
        line(el('b','vg-number',fmt('{n} 人已约好',{n:v.yes.length})),
            remaining<=0?hint('到时间了，一起登船吧！'):
                remaining<=15?hint(fmt('距约定还有 {minutes} 分钟',{minutes:remaining})):hint('导入日历后，提前 15 分钟提醒')));
    if (ui.cancel && owner) {
        form.append(title('取消全队的约定？'),line(choice('保留','keep',()=>{ui.cancel=false;redraw();},'quiet'),
            choice('确认取消','cancelPlan',()=>send('planSquad',{value:-1}),'warn')));
        return;
    }
    const controls=line();
    if (!owner) controls.append(choice(yes?'撤回确认':'我会来','rsvp',
        ()=>send('rsvpSquad',{slot:v.slot,value:yes?0:1}),yes?'quiet':'gold'));
    if (yes && remaining>0) controls.append(choice('下载日历','calendar',
        ()=>downloadCalendar(voyageCalendar(at,v.now)),'quiet'));
    if (owner && future.some(i=>i!==v.slot))
        controls.append(choice('改期','edit',()=>{ui.edit=true;ui.pick=undefined;redraw();},'quiet'));
    if (owner) controls.append(choice('取消邀约','cancel',()=>{ui.cancel=true;redraw();},'quiet'));
    form.append(controls);
}

export function voyagePort({s,ui,send,redraw,daily,box,id}) {
    const v=s.voyage;
    const unlocked=s.xp>=voyageCost;
    const weekend=voyageWeekend(s.today,s.week);
    const aboard=v.ready.includes(id);
    const score=el('div','vg-energy',symbol(2),el('b','',fmt('{n} 点星光',{n:s.xp})),
        el('div','vg-track',el('i')),el('b','',unlocked?fmt('合力 {n} 秒',{n:voyageWindow(v.boost)}):
            fmt('还差 {n} 点',{n:voyageCost-s.xp})));
    score.querySelector('i').style.width=Math.min(100,s.xp/voyageCost*100)+'%';
    box.append(score);
    if (!unlocked) {
        box.append(hint('累计 12 点解锁，星光不扣除。可以先约时间。'),
            line(choice('去攒星光','earn',daily,'quiet')));
    } else {
        if (weekend) {
            const row=line(choice(aboard?'先下船':'登船准备','board',
                ()=>aboard?send('readySquad',{value:0}):boardVoyage(v,send),aboard?'quiet':'gold'));
            if (aboard && v.ready.length>=3) row.append(choice(fmt('{n} 人出发',{n:v.ready.length}),'start',()=>send('startSquad'),'gold'));
            box.append(hint(v.ready.length===3 && s.members.filter(m=>m.joined).length===4?
                '三人可出发。想等第四位？请等对方登船。':'周末随时登船，三人或四人一起出发。'),row);
        }
        box.append(hint('星光不会扣除。攒到 24 / 48 点，合力时间延长至 13 / 16 秒。'));
    }
    schedule(s,ui,send,redraw,box);
    if (v.wins) box.append(badgeLine(v));
}
