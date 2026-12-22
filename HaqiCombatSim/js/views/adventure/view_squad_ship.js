import {el} from './primitives.js';
import {choice,hint,line,mark,title} from './view_squad_controls.js';
import {voyageSky,shipIcon} from './view_voyage_sky.js';
import {schedule} from './view_voyage_port.js';
import {shipFeature,shipShine,shipUnlocked} from '../../island_ship_core.js';
import {routes,parts,treasures,fmt,collected,sailed,itemTile,member,showHistory,showMuseum} from './view_ship_collection.js';

const names={dock:'星舟船坞',museum:'远征收藏馆',routes:'选择航线',log:'航海日志',next:'下周相约'};
const rules=['逆风打舵','顺风打舵','顺时针转 90°'];
const pages=[['dock','装扮'],['museum','收藏馆'],['routes','航线'],['next','约下周']];
const locked='已有人登船，回港后再调整。';

export function enterShip(ui,page='dock',value) {
    ui.page=page;
    if (page==='dock') {
        ui.editSlot=undefined;
        ui.item=value;
        ui.slot=value===undefined?0:value%4;
    }
    if (page==='museum') ui.shelf=value;
    if (page==='routes') ui.route=value;
    if (page==='log') ui.logIndex=0;
}

function outfit({s,ship,box,ui,send,redraw,canEdit,open,selected,preview}) {
    const slot=ui.slot??0;
    const rack=el('div','sh-grid sh-rack');
    ship.gear.forEach((item,i)=>{
        const maker=ship.makers[i];
        const content=[el('b','',parts[i]),item<0?'原装':maker?member(s,maker):'已装上'];
        const b=mark(choice(content,'part',()=>{
            ui.slot=i;ui.item=undefined;redraw();
        },'quiet'),i===slot);
        b.dataset.part=i;
        rack.append(b);
    });
    const items=el('div','sh-grid sh-options');
    for (let item=slot;item<12;item+=4) {
        const have=ship.counts[item],equipped=ship.gear[slot]===item;
        const tile=itemTile(item,equipped?'已装上':have?'× '+have:routes[Math.floor(item/4)],selected===item,()=>{
            ui.item=item;redraw();
        });
        if (!have) tile.classList.add('sh-locked');
        items.append(tile);
    }
    box.append(rack,items);
    if (!canEdit) {box.append(hint(locked));return;}
    const fit=value=>send('fitSquad',{slot,value,revision:ship.edits[slot]});
    if (selected>=0 && !ship.counts[selected]) {
        const route=Math.floor(selected/4);
        box.append(line(hint('尚未收集'),choice(routes[route],'find',()=>open('routes',route),'quiet')));
    } else if (preview) {
        box.append(line(choice('取消试装','undoFit',()=>{ui.item=undefined;redraw();},'quiet'),
            choice('装到全队星舟','fit',()=>fit(selected),'gold')));
    } else if (selected>=0) {
        box.append(line(hint(fmt('光效 {n} / 2',{n:shipShine(ship)[slot]})),
            choice('换回原装','removeFit',()=>{ui.item=undefined;fit(-1);},'quiet')));
    } else {
        box.append(hint('点一件装饰试装，队友也能装扮其他部位。'));
    }
}

function chart({s,ship,box,send,ui,redraw,route,canEdit,voyage}) {
    const feature=shipFeature(s.week);
    const row=el('div','sh-grid sh-options');
    routes.forEach((text,i)=>{
        const available=shipUnlocked(ship,i);
        const count=ship.counts.slice(i*4,i*4+4).filter(Boolean).length;
        const b=mark(choice([shipIcon(i*4+2),el('b','',text),
            el('small','',!available?'待解锁':feature===i && !ship.bonusTaken?'本周双倍':count+' / 4')],'route',()=>{
            ui.route=i;redraw();
        },'quiet'),route===i);
        b.dataset.route=i;
        if (!available) b.classList.add('sh-locked');
        row.append(b);
    });
    box.append(row,title(routes[route],' · ',rules[route]),
        hint(fmt('已通关 {n} 次',{n:ship.clears[route]})),
        hint(route===feature?(ship.bonusTaken?'本周已领双倍，再玩仍有装饰。':'本周首次通过这条航线，每人带回双份。'):
            '每次通关每人带回一件，优先补齐稀缺部位。'));
    if (!shipUnlocked(ship,route)) box.append(line(hint('先通关'),title(routes[route-1])));
    else if (ship.route===route) box.append(line(hint('全队当前航线'),choice('去远征','setSail',voyage,'gold')));
    else if (canEdit) box.append(line(choice('设为全队航线','setRoute',
        ()=>send('routeSquad',{value:route,previous:ship.route}),'gold')));
    else box.append(hint(locked));
}

function nextWeek({s,ship,box,ui,send,redraw}) {
    const week=s.week+7;
    const next=ship.nextPlan??{slot:-1,host:'',yes:[]};
    const plan={...s,week,voyage:{...next,now:s.voyage.now}};
    const spot=shipFeature(week);
    box.append(title('下周双倍',' · ',routes[spot]),hint('提前约好时间，周一自动接到本周邀约。'));
    const respond=(kind,fields)=>send(kind==='planSquad'?'planNextSquad':'rsvpNextSquad',fields);
    schedule(plan,ui.plan??={},respond,redraw,box);
    if (next.yes.length) box.append(line(next.yes.map(id=>member(s,id))));
}

export function renderShip(s,ui,op,redraw,voyage,picture,panel) {
    const v=s.voyage,ship=v.ship,page=ui.page||'dock',slot=ui.slot??0;
    const canEdit=!v.ready.length && (v.phase==='port'||v.phase==='won');
    // A remote edit replaces the old preview. Don't quietly reuse a draft with
    // another player's newer revision, or keep hiding their part after a save.
    if ((ui.editSlot===slot && ui.revision!==ship.edits[slot]) || !canEdit) ui.item=undefined;
    ui.editSlot=slot;
    ui.revision=ship.edits[slot];
    const selected=ui.item??ship.gear[slot];
    const preview=page==='dock' && selected>=0 && selected!==ship.gear[slot] && canEdit;
    const route=page==='routes'?ui.route??ship.route:page==='next'?shipFeature(s.week+7):
        page==='museum'?ui.shelf??ship.route:page==='log'?ship.history[ui.logIndex||0]?.route??ship.route:ship.route;
    const gear=ship.gear.slice();
    if (preview) gear[slot]=selected;
    const shine=shipShine({...ship,gear});
    const phase=page==='routes'||page==='next'?'port':'dock';
    const count=s.members.filter(m=>m.joined).length;
    const key=[phase,route,v.boost,count,...gear,...shine].join('/');
    if (key!==ui.key) {
        ui.key=key;
        ui.art=voyageSky({phase,count,boost:v.boost,lit:count,route,gear,shine});
    }
    picture.firstElementChild.replaceWith(ui.art);
    picture.append(el('b','sh-label',preview?'试装预览':page==='routes' && route!==ship.route?'预览航线':routes[route]));
    panel.classList.add('sh-panel');
    Object.assign(panel.dataset,{ship:page,gear:ship.gear.join(','),route:ship.route,trips:sailed(ship),found:collected(ship)});
    const open=(target,value)=>{enterShip(ui,target,value);redraw();};
    const send=(kind,fields)=>op(kind,{week:s.week,...fields});
    const heading=el('div','vg-top sh-head',el('strong','',names[page]),
        el('b','',fmt('稀有藏品 {n} / 12',{n:collected(ship)}),' · ',fmt('{n} 次归航',{n:sailed(ship)})));
    const box=el('section','sq-box sh-box');
    const nav=line(pages.map(([target,label])=>{
        const b=mark(choice(label,'shipPage',()=>open(target),'quiet'),target===page || page==='log' && target==='museum');
        b.dataset.page=target;
        if (target==='next' && ship.nextPlan && !ship.nextPlan.yes.includes(s.members[s.me].id)) b.classList.add('ma-dot');
        return b;
    }));
    nav.classList.add('sh-nav');
    panel.append(heading,nav,box);
    const ctx={s,ship,ui,open,box,send,redraw,route,canEdit,voyage,selected,preview};
    if (page==='museum') showMuseum(ctx);
    else if (page==='log') showHistory(ctx);
    else if (page==='routes') chart(ctx);
    else if (page==='next') nextWeek(ctx);
    else outfit(ctx);
}
