import {el} from './primitives.js';
import {fill} from '../../locale_runtime.js';
import {choice,hint,line,mark,title,who} from './view_squad_controls.js';
import {shipIcon} from './view_voyage_sky.js';

export const routes=['星鲸湾','极光冰峡','赤霞火山'];
export const parts=['船帆','船身','船首','尾迹'];
export const treasures=[
    '星月帆','深海船身','星鲸船首','流星尾迹',
    '极光帆','冰晶船身','雪狐船首','飞雪尾迹',
    '赤焰帆','熔金船身','火龙船首','焰羽尾迹',
];

export const fmt=(key,args)=>fill(key,args).text;
export const sailed=ship=>ship.clears.reduce((sum,n)=>sum+n,0);
export const collected=ship=>ship.counts.filter(n=>n>0).length;
export const member=(s,id)=>id?who(s,s.members.find(m=>m.id===id)):hint('昔日船员');
const date=day=>new Date(day*86400000).toISOString().slice(0,10);

export function itemTile(item,caption,selected,callback) {
    const content=[shipIcon(item),el('b','',treasures[item]),el('small','',caption)];
    const tile=callback?mark(choice(content,'item',callback,'quiet'),selected):el('div','sh-gift',content);
    tile.dataset.item=item;
    return tile;
}

export function loot(s,entry) {
    const row=el('div','sh-grid sh-loot');
    for (const [i,item] of entry.items.entries()) {
        const cell=itemTile(item,member(s,entry.crew[i]));
        if (entry.crew[i]===s.members[s.me].id) cell.classList.add('sh-own');
        row.append(cell);
    }
    return row;
}

export function victoryLoot(s,box,open) {
    const ship=s.voyage.ship,entry=ship.history[0];
    if (!entry) return;
    const received=entry.items[entry.crew.indexOf(s.members[s.me].id)];
    const unlock=entry.route<2 && ship.clears[entry.route]===1;
    box.append(title(entry.bonus?'本周精选 · 每人带回双份稀有装饰':'每人带回一件稀有装饰'),loot(s,entry),
        line(choice('装扮星舟','outfit',()=>open('dock',received),'gold'),
            choice('远征收藏馆','museum',()=>open('museum',entry.route),'quiet')),
        line(unlock && hint('新航线已解锁'),choice(unlock?routes[entry.route+1]:'选择航线','routes',
            ()=>open('routes',entry.route+Number(unlock)),'quiet'),
        choice('约下周','nextWeek',()=>open('next'),'quiet')));
}

export function showHistory({s,ship,ui,redraw,box}) {
    const i=Math.min(ui.logIndex||0,ship.history.length-1);
    if (i<0) {
        box.append(hint('完成远征，记下第一次归航。'));
        return;
    }
    const entry=ship.history[i];
    const turn=n=>{ui.logIndex=n;redraw();};
    const prev=choice('上一页','newer',()=>turn(i-1),'quiet');
    const next=choice('下一页','older',()=>turn(i+1),'quiet');
    prev.disabled=i===0;
    next.disabled=i===ship.history.length-1;
    box.append(title(routes[entry.route],' · ',date(entry.day)),
        hint(entry.bonus?'双倍收获':'每人带回一件稀有装饰'),
        loot(s,entry),line(prev,el('b','',(i+1)+' / '+ship.history.length),next),hint('保留最近六次航程，藏品永久留在小队。'));
}

export function showMuseum({ship,ui,redraw,box,open}) {
    const route=ui.shelf??ship.route;
    const shelves=line(routes.map((name,i)=>mark(choice(name,'shelf',()=>{
        ui.shelf=i;redraw();
    },'quiet'),i===route)));
    const grid=el('div','sh-grid');
    for (let item=route*4;item<route*4+4;item++) {
        const count=ship.counts[item];
        const tile=itemTile(item,count?'× '+count:'待发现',ship.gear.includes(item),()=>open('dock',item));
        if (!count) tile.classList.add('sh-locked');
        grid.append(tile);
    }
    box.append(shelves,grid,hint('点藏品试装。收集 2 件、5 件可升级光效。'),
        line(choice('航海日志','history',()=>open('log'),'quiet'),
            choice('查看航线','routes',()=>open('routes',route),'quiet')));
}
