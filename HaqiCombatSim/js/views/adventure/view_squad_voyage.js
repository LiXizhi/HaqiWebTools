import {el} from './primitives.js';
import {fill,tr} from '../../locale_runtime.js';
import {voyageWindow,voyageTime} from '../../island_voyage_core.js';
import {hint,line,title,choice,who,tile,choices} from './view_squad_controls.js';
import {voyageSky} from './view_voyage_sky.js';
import {shipFeature,shipShine,shipSteer} from '../../island_ship_core.js';
import {routes,victoryLoot} from './view_ship_collection.js';
import {voyagePort,badgeLine,schedule,boardVoyage} from './view_voyage_port.js';

const fmt=(key,args)=>fill(key,args).text;
const captions={port:'星鲸归航',signal:'01　传递航标',storm:'02　风暴接舵',charge:'03　合力唤醒',won:'星鲸回家了！'};
const arrows=['↑','→','↓','←'];
const directions=['上','右','下','左'];
const words={en:['Up','Right','Down','Left'],ja:['上','右','下','左'],ko:['위','오른쪽','아래','왼쪽']};
const member=(s,id)=>who(s,s.members.find(m=>m.id===id));

function roster(s,id) {
    const v=s.voyage,port=v.phase==='port';
    const crew=port?s.members.filter(m=>m.joined).map(m=>m.id):v.crew;
    const row=el('div','sq-roster vg-crew');
    for (const [i,key] of crew.entries()) {
        const done=(port?v.ready:v.done).includes(key);
        const turn=v.phase==='storm' && i===v.done.length;
        const state=port?(done?'已登船':v.yes.includes(key)?'会来':'待集合'):
            done?(v.phase==='won'?'已护送':'已完成'):turn?'掌舵中':v.phase==='charge'?'待点亮':'准备中';
        const cell=el('div','sq-card '+(done?'complete':'active'),el('b','',member(s,key)),el('small','',state));
        if (key===id) cell.classList.add('mine');
        if (turn) cell.classList.add('vg-turn');
        row.append(cell);
    }
    return row;
}

function signal({s,v,box,ui,act,index,id,lang,redraw}) {
    const next=member(s,v.crew[(index+1)%v.crew.length]);
    const from=member(s,v.crew[(index+v.crew.length-1)%v.crew.length]);
    if (!v.sent) {
        box.append(title('把你的航标交给下一位'),
            line(el('div','sq-slot',tile(v.clue,lang)),choice(['传给',' ',next],'beacon',()=>act('beaconSquad'),'gold')));
        if (v.signal>=0) box.append(el('div','vg-arrival',from,' · ',hint('请点亮'),tile(v.signal,lang)));
        box.append(hint('每个人都要传出航标，再点亮队友指定的图案。'));
        return;
    }
    box.append(line(hint('航标已传给'),next));
    if (v.done.includes(id)) box.append(title('航灯已亮！等伙伴点亮其余航灯。'));
    else if (v.signal<0) box.append(line(hint('等待航标'),from),hint('每个人都要传出航标，再点亮队友指定的图案。'));
    else {
        box.append(line(from,hint('请点亮'),el('div','sq-slot',tile(v.signal,lang))),
            choices(lang,value=>{
                if (value!==v.signal) {ui.miss=true;redraw();return;}
                ui.miss=false;
                act('matchSquad',value);
            },index));
        if (ui.miss) box.append(el('b','sq-miss','看看队友传来的图案，再试一次。'));
    }
}

function steer({s,v,box,ui,act,index,lang,redraw}) {
    const turn=v.done.length;
    if (turn!==index) {
        box.append(title(member(s,v.crew[turn]),' · ','掌舵中'),
            hint(turn>index?'你已稳住航向。等伙伴接力！':'从左到右传舵，轮到你时看清风向。'));
        return;
    }
    const word=i=>words[lang]?.[i]||tr(directions[i]);
    const route=v.ship?.route??0;
    const wind=el('b','vg-wind',arrows[v.wind]);
    wind.dataset.wind=v.wind;
    const compass=el('div','vg-compass');
    for (const [i,arrow] of arrows.entries()) {
        const b=choice([el('b','',arrow),el('small','',word(i))],'steer',()=>{
            if (i!==shipSteer(route,v.wind)) {ui.miss=true;redraw();return;}
            ui.miss=false;
            act('steerSquad',i);
        },'quiet');
        b.dataset.dir=i;
        compass.append(b);
    }
    const prompt=['轮到你了，逆风打舵！','顺风滑过冰峡！','顺时针转 90°，绕开熔岩！'][route];
    if (route) {
        const help=route===1?'跟着箭头，选择相同方向。':'向上就选右，向右就选下，以此类推。';
        box.append(title(prompt),line(hint('风吹向'),wind,el('b','',word(v.wind),' · ',directions[v.wind])),compass,
            ui.miss?el('b','sq-miss',help):hint(help));
        return;
    }
    box.append(title(prompt),line(hint('风吹向'),wind,el('b','',word(v.wind),' · ',directions[v.wind])),compass,
        ui.miss?el('b','sq-miss','船会被吹偏，试试箭头的反方向。'):hint('按下与风向相反的箭头，把舵交给下一位。'));
}

function charge({v,box,id,act,ui}) {
    if (ui.until && !v.until) ui.retry=true;
    ui.until=v.until;
    const duration=voyageWindow(v.boost);
    const seconds=v.until?Math.max(1,Math.floor((v.until-v.now)/1000)):duration;
    const mine=v.done.includes(id);
    const bar=el('div','vg-track',el('i'));
    bar.firstElementChild.style.width=(seconds/duration)*100+'%';
    const pulse=choice(mine?'我已点亮':'点亮我的星灯','ignite',()=>act('igniteSquad'),'gold');
    pulse.disabled=mine;
    box.append(title(!v.until && ui.retry?'差一点！再来一次，前两关已保留。':
        v.until?'趁星光还亮着，一起点灯！':fmt('第一人点灯后，全员要在 {n} 秒内点亮。',{n:duration})),
        el('div','vg-energy vg-clock',el('b','',fmt('{n} 秒',{n:seconds})),bar,el('b','',v.done.length+' / '+v.crew.length)),
        line(pulse),hint('超时只重来这一关。约好一起点！'));
}

function finish({s,v,box,send,daily,ui,redraw,openShip}) {
    if (v.ship) victoryLoot(s,box,openShip);
    else box.append(title('全员合力，护送星鲸归航！'));
    box.append(badgeLine(v));
    if (!v.ship) box.append(hint('勋章保存在共同成长里。再玩不重复计奖。'));
    const actions=line(choice('再登船','replay',()=>boardVoyage(v,send),'gold'),
        choice('每周星图','today',daily,'quiet'));
    box.append(actions);
    if (v.slot!==-1 || ui.again) schedule(s,ui,send,redraw,box);
    else if (voyageTime(s.week,3)>v.now)
        actions.append(choice('邀约远征','again',()=>{ui.again=true;redraw();},'quiet'));
}

export function renderVoyage(s,ui,lang,op,redraw,daily,picture,panel,openShip) {
    const v=s.voyage,id=s.members[s.me].id,index=v.crew.indexOf(id);
    const port=v.phase==='port',won=v.phase==='won';
    const count=port?s.members.filter(m=>m.joined).length:v.crew.length;
    const lit=(port?v.ready:v.done).length;
    const {ship}=v,route=ship?.route??0,gear=ship?.gear,shine=ship && shipShine(ship);
    const key=[v.phase,count,lit,v.boost,route,gear,shine].join('/');
    if (ui.key!==key) {
        ui.key=key;
        ui.art=voyageSky({phase:v.phase,count,lit,boost:v.boost,route,gear,shine});
    }
    if (ui.run!==v.run || ui.phase!==v.phase) {
        Object.assign(ui,{run:v.run,phase:v.phase,miss:false,back:false,until:0,retry:false});
    }
    picture.firstElementChild.replaceWith(ui.art);
    picture.classList.add('vg-sky');
    if (ship) {
        picture.append(el('b','sh-label',routes[route]));
        panel.dataset.route=route;
        panel.dataset.gear=gear.join(',');
    }
    panel.classList.add('vg-panel');
    panel.dataset.voyage=v.phase;
    const box=el('section','sq-box vg-box');
    const send=(kind,fields)=>op(kind,{week:s.week,...fields});
    const act=(kind,value)=>send(kind,{run:v.run,...(value===undefined?{}:{value})});
    const call={s,v,id,ui,box,send,act,lang,index,redraw,daily,openShip};
    const summary=port?'三人或四人 · 周末远征':won?'远征成功':fmt('{n} / {total} 完成',{n:lit,total:count});
    panel.append(el('div','vg-top',el('strong','',captions[v.phase]),el('b','',summary)),roster(s,id),box);
    if (port) {
        if (ship) box.append(line(choice('航线','routes',()=>openShip('routes'),'quiet'),
            hint(shipFeature(s.week)===route && !ship.bonusTaken?'本周双倍':'每人一件稀有装饰'),
            choice('约下周','nextWeek',()=>openShip('next'),'quiet')));
        return voyagePort(call);
    }
    if (won) return finish(call);
    if (index<0) {
        box.append(title('正在观战'),hint('等伙伴归航后，就能一起重新登船。'));
        return;
    }
    if (v.phase==='signal') signal(call);
    else if (v.phase==='storm') steer(call);
    else charge(call);
    if (ui.back) panel.append(line(hint('全队将重新登船，确认返航？'),
        choice('继续远征','stay',()=>{ui.back=false;redraw();},'quiet'),
        choice('确认返航','leaveVoyage',()=>act('leaveVoyageSquad'),'warn')));
    else panel.append(line(choice('返航','return',()=>{ui.back=true;redraw();},'quiet'),
        hint('中途关闭可重回。全队暂停 5 分钟后返航。')));
}
