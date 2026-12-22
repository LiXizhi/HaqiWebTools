import {button,el} from './primitives.js';
import {fill,tr} from '../../locale_runtime.js';
import {partyReady,partyRoute} from '../../island_party_core.js';
import {visitName} from '../../island_visits_core.js';

const fmt=(source,vars)=>fill(source,vars).text;
const themes=['纸鸢','星鹿','凤凰'];
const signs=['月亮','星星','桃心'];
const words={en:['Moon','Star','Heart'],ja:['月','星','ハート'],ko:['달','별','하트']};
const shapes=[
    'M28 25A14 14 0 0 1 13 3a14 14 0 1 0 15 22Z',
    'M16 2l4.6 9.3 10.2 1.5-7.4 7.2 1.8 10.2L16 25.4l-9.2 4.8L8.6 20l-7.4-7.2 10.2-1.5Z',
    'M16 29C14 27 1.5 19 1.5 10.8 1.5 3 11 1 16 8 21 1 30.5 3 30.5 10.8 30.5 19 18 27 16 29Z',
];
const hint=text=>el('small','ps-hint',text);
const row=(...items)=>el('div','ps-line',items);
const strong=text=>el('strong','ps-title',text);
const press=(label,key,fn,style='')=>{
    const b=button(label,fn,'visit-button ps-button '+style);
    b.dataset.party=key;
    return b;
};
function rune(i) {
    const icon=el('span','ps-rune ps-symbol-'+i);
    icon.setAttribute('aria-hidden','true');
    icon.innerHTML='<svg viewBox="0 0 32 32"><path d="'+shapes[i]+'" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6"/></svg>';
    return icon;
}
function sequence(values,lang,step=0) {
    const icons=values.map((v,i)=>el('span','ps-word'+(i<step?' correct':''),rune(v),
        el('span','ps-vocab',words[lang]?.[v]||signs[v],
            words[lang] && words[lang][v]!==tr(signs[v]) && el('small','',signs[v])),i<step&&el('b','','✓')));
    return el('span','ps-code',icons[0],icons[1]&&el('span','ps-arrow','→'),icons[1]);
}
function goal(n) {
    return n<4?'邀到第 4 人，夜空会出现彩虹':n<5?'再邀一位朋友，点亮流星雨':'彩虹和流星雨都已点亮';
}
export function partyRecord(record) {
    if (!record?.wins) return null;
    const text=fmt('庆典 {wins} 场 · 最多 {best} 人',record);
    return el('div','ps-record',el('b','',text),
        row(themes.map((theme,i)=>el('span',i<record.wins?'ps-earned':'ps-next',theme))));
}
export function partyEntrance(data,act,go) {
    const p=data.party;
    const joining=p?.phase==='lobby' && p.me===-1;
    if (!p && (!data.host?.open || data.away || Number.isInteger(data.host.yard))) return null;
    const title=!p?'星空庆典':p.phase==='won'?'庆典已点亮':fmt('星空庆典 · {n} 人',{n:p.members.length});
    const label=!p?'发起派对':joining?'加入庆典':p.phase==='won'?'看星空':'进入庆典';
    return el('div','ps-banner',
        el('div','',el('b','',title),hint(!p||p.phase==='lobby'?'成功后，角色合影将存入每位参与者的纪念册。':'一起看看星空吧')),
        press(label,!p?'party':joining?'joinParty':'enter',()=>{
            if (!p) act({kind:'party'});
            else if (joining) act({kind:'joinParty',party:p.id});
            else go('party');
        },'gold'));
}
function memberStatus(p,m) {
    if (p.phase==='lobby') return m.owner?'岛主':'来宾';
    if (p.phase==='won' || p.phase==='light') return m.lit?'已点亮':'等点亮';
    return !m.sent?'传口令':m.step===p.round?'已完成':m.step?'再选一个':'接口令';
}
function seats(p,name) {
    const list=el('div','ps-seats');
    for (const [i,m] of p.members.entries()) {
        const done=p.phase==='play'?m.step===p.round && m.sent:p.phase==='lobby'||m.lit;
        const label=i===p.me?fmt('我 · {name}',{name:name(m)}):name(m);
        const chip=el('div','ps-seat'+(done?' done':'')+(i===p.me?' self':''),
            el('b','',label),el('small','',done?'✓ ':'',memberStatus(p,m)));
        chip.title=label;
        list.append(chip);
    }
    if (p.phase==='lobby') {
        const owners=p.members.filter(m=>m.owner).length;
        for (let i=owners;i<2;i++) list.append(el('span','ps-seat vacant','等待岛主'));
        if (p.members.every(m=>m.owner)) list.append(el('span','ps-seat vacant','等待朋友'));
    }
    return list;
}
function play(p,name,op,lang) {
    const me=p.members[p.me],{from,to}=partyRoute(p);
    if (!me.sent) {
        const send=fmt('把口令传给 {name}',{name:name(to)});
        return el('section','ps-task',strong(send),sequence(p.out,lang),
            press(fmt('告诉 {name}',{name:name(to)}),'sendStar',()=>op('sendStar',{round:p.round}),'gold ps-main'));
    }
    if (me.step===p.round) {
        const waiting=p.members.filter(m=>!m.sent||m.step<p.round).map(m=>name(m));
        return el('section','ps-task done',strong('口令对上了！'),
            hint(fmt('等 {names} 一起完成',{names:waiting.join(' · ')})));
    }
    if (!p.incoming.length) return el('section','ps-task done',
        strong(fmt('口令已传给 {name}',{name:name(to)})),hint(fmt('等 {name} 发来口令',{name:name(from)})));
    const text=fmt(p.round===1?'按 {name} 的口令选图案':'按 {name} 的顺序选两个图案',{name:name(from)});
    const msg=strong(text);
    msg.setAttribute('role','status');
    const picks=signs.map((s,i)=>{
        const b=press([rune(i),el('span','',s)],'pickStar',()=>{
            // A mistaken touch must not throw away an earlier correct symbol.
            if (p.incoming[me.step]!==i) {
                msg.classList.add('ps-retry');
                msg.textContent=tr('再看一眼口令，按顺序点哦');
                b.classList.add('miss');
                return;
            }
            op('pickStar',{round:p.round,step:me.step,value:i});
        },'ps-pick');
        b.dataset.rune=i;
        return b;
    });
    return el('section','ps-task',msg,sequence(p.incoming,lang,me.step),row(picks));
}

export function partyPanel(data,act,go,lang) {
    const p=data.party;
    const {phase,me,members}=p;
    const host=!data.away;
    const count=members.length;
    const roster={people:members,inbox:[]};
    const name=m=>visitName(roster,m);
    const op=(kind,fields)=>act({kind,party:p.id,...fields});
    const root=el('div','ps-panel');
    root.dataset.phase=phase;
    root.dataset.round=p.round;
    const label=phase==='lobby'?'召集伙伴':phase==='light'?'合力点亮':phase==='won'?'庆典已点亮':
        p.round===1?'第一轮 · 传星':'第二轮 · 反向传星';
    root.append(el('div','ps-heading',el('b','',themes[p.theme]),el('strong','',label)));
    if (phase==='won') {
        root.append(strong(fmt('{n} 人一起点亮了{theme}！',{n:count,theme:themes[p.theme]})),
            seats(p,name),partyRecord(data.record),hint(goal(count)),
            me>=0 && data.album && press('看合影 · 送星相约','photo',()=>go('photo'),'ps-main ma-take'),
            row(host&&press(fmt('下一场 · {theme}',{theme:themes[(p.theme+1)%3]}),'party',()=>act({kind:'party'}),'gold'),
                press(host?'再邀朋友':'认识伙伴','social',()=>go(host?'invite':'home'))));
        return root;
    }
    const list=seats(p,name);
    if (count<=5) root.append(list);
    if (phase==='lobby') {
        root.append(hint('两位岛主和至少一位朋友加入，传两轮口令，再一起点星。'));
        if (me===-1) root.append(hint('成功后，角色合影将存入每位参与者的纪念册。'));
        if (me===-1) root.append(press('加入庆典','joinParty',()=>op('joinParty'),'gold ps-main'));
        else if (host) {
            const start=press('开始传星','startParty',()=>op('startParty'),'gold ps-main');
            start.disabled=!partyReady(p);
            root.append(start);
        } else root.append(hint('已加入，等岛主开始'));
        root.append(hint(goal(count)));
    } else if (me<0) {
        root.append(hint('这一场已经开始，下一场再加入吧'));
    } else if (phase==='play') {
        root.append(play(p,name,op,lang));
    } else {
        const todo=members.filter(m=>!m.lit).map(m=>name(m));
        root.append(el('section','ps-task',strong(fmt('已点亮 {n} / {total}',{n:count-todo.length,total:count})),
            members[me].lit?hint(fmt('等 {names} 点亮星空',{names:todo.join(' · ')})):
                press([rune(1),el('b','','点亮我的星')],'lightStar',()=>op('lightStar'),'gold ps-main ps-light')));
    }
    if (count>5) root.append(list);
    return root;
}

export function partyExit(data,act,go) {
    const p=data.party;
    const exit=(kind,label)=>press(label,kind,()=>act({kind,party:p.id}),'quiet');
    if (p.phase==='won') return !data.away?exit('endParty','收起庆典'):null;
    const joined=p.me>=0;
    return row(joined&&exit('exitParty','退出庆典'),!data.away&&exit('endParty','结束派对'),
        !joined&&press('回到家园','back',()=>go('home'),'quiet'));
}
