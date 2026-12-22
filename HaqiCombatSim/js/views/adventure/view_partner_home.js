import {button,el} from './primitives.js';
import {createCloseButton} from '../../ui/controls.js';
import {fill,tr} from '../../locale_runtime.js';
import {gardenGrowth,gardenSlots,gardenTask} from '../../partner_home_core.js';
import {gardenScene} from './view_partner_garden.js';
import {relayArt} from './view_star_relay.js';

const fmt=(text,values)=>fill(text,values).text;
const row=(...nodes)=>el('div','isle-row',nodes);
const text=(value)=>el('small','isle-note',value);
const action=(label,key,fn,cls='')=>{
    const b=button(label,fn,'isle-button '+cls);
    b.dataset.isle=key;
    return b;
};
const icons={
    贝壳:'🐚',苹果:'🍎',蜂蜜:'🍯',花种:'🌱',露珠:'💧',星星:'⭐',月亮:'🌙',蘑菇:'🍄',萤火虫:'✨',嫩叶:'🌿',
    雏菊:'🌼',郁金香:'🌷',向日葵:'🌻',星灯:'🌟',南瓜灯:'🎃',彩旗灯:'🎏',烟囱:'🏠',猫耳:'🐱',
};
// Use vector icons where older mobile/desktop emoji fonts show an empty
// square, and match the roof preview to the actual windmill.
const drawings={
    羽毛:'<path fill="#92d9f6" d="M6 23Q4 10 17 5L17 10L20 4L29 2L28 11L22 15L27 14Q23 25 9 25Z"/><path d="M3 29L23 9M11 21V14M15 17H20" fill="none"/>',
    风车:'<path fill="#e08456" d="M10 30L14 12H18L22 30Z"/><path fill="#ffd97b" d="M16 14L11 2L16 1ZM16 14L28 9L29 14ZM16 14L21 26L16 27ZM16 14L4 19L3 14Z"/><circle fill="#ff9d47" cx="16" cy="14" r="3"/>',
};
function symbol(name) {
    const glyph=el('span','isle-symbol',icons[name]);
    if (drawings[name]) glyph.innerHTML='<svg width="1.1em" height="1.1em" viewBox="0 0 32 32" stroke="#31455d" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">'+drawings[name]+'</svg>';
    glyph.setAttribute('aria-hidden','true');
    return glyph;
}
const points=[[14,31],[40,24],[78,26],[23,69],[54,80],[86,66]];
const dateLabel=day=>new Date(day*86400000).toISOString().slice(0,10);

function headline(home) {
    const growth=gardenGrowth(home.days);
    const {title,level,next,reward,stars,fraction}=growth;
    const bar=el('div','isle-bar',el('i'));
    bar.firstChild.style.width=(fraction*100)+'%';
    return el('div','isle-rank',row(el('b','',fmt('Lv.{level} · {title}',{level,title})),
        el('span','',fmt('共建 {days} 天',{days:home.days})),stars>0&&el('b','','★ × '+stars)),
    bar,text(fmt('再共建 {n} 天 · {reward}',{n:next-home.days,reward})));
}

export function createPartnerHomeView(office,openMail,openVisits,canVisit=()=>true) {
    const garden=office.garden;
    let dialog,host,client,stage,panel,progress,tabs,notice,seen,lastStatus,tab,selected,collecting,found,connected;
    function close() {
        if (!dialog) return;
        garden.setVisible(false);
        dialog.close();
        dialog.remove();
        dialog=client=host=seen=null;
    }
    function mail(initial) {
        const hud=host;
        close();
        openMail(hud,initial);
    }
    function notify(message,good=false) {
        notice.textContent=tr(message);
        notice.classList.toggle('isle-success',good);
    }
    function choose(next) {
        tab=next;
        collecting=false;
        selected=null;
        notify('');
        draw();
    }
    async function save(op) {
        if (garden.busy) return;
        const active=dialog;
        notify('正在保存…');
        const result=await garden.change(op);
        if (active!==dialog || result==='stale') return;
        if (result==='saved') {
            collecting=false;
            selected=null;
            const ok=op.kind==='help'?(garden.data.done===3?'今天共建完成！':'已点亮你的灯，等搭档来接力')
                :op.value===-1?'已收起，随时可以再摆上':'已装扮，搭档也能看到';
            notify(ok,true);
        } else if (result==='conflict') {
            collecting=false;
            notify(op.kind==='help'?'新的一天开始了，请重新采集':'搭档刚改了这里，请看过再选');
            void garden.refresh();
        } else notify('未能保存，请刷新后再试');
        draw();
    }
    function targets(home,task) {
        const layer=el('div','isle-targets');
        task.items.forEach((name,i)=>{
            if (found.has(i)) return;
            const b=action(symbol(name),'pick',()=>{
                if (garden.busy || found.has(i)) return;
                if (name!==task.mine) {
                    notify(fmt('这是搭档的材料，找{item}',{item:task.mine}));
                    b.classList.add('isle-wrong');
                    return;
                }
                notify('');
                found.add(i);
                b.remove();
                panel.querySelector('.isle-count').textContent=found.size+' / 3';
                if (found.size===3) void save({kind:'help',day:home.day});
            },'isle-pick');
            b.style.left=points[i][0]+'%';
            b.style.top=points[i][1]+'%';
            b.setAttribute('aria-label',tr(name));
            layer.append(b);
        });
        stage.append(layer);
    }
    function project(home) {
        const task=gardenTask(home.day,home.seat);
        const mine=!!(home.done&home.seat),peer=!!(home.done&(3-home.seat));
        if (mine) collecting=false;
        const name=office.appointment.name;
        panel.append(el('strong','isle-caption',fmt('今日共建 · {name}',{name:task.name})));
        const badge=(who,item,done)=>el('div','isle-part'+(done?' done':''),symbol(item),
            el('span','',fmt('{who} · {item}',{who,item})),done&&el('b','','✓'));
        panel.append(row(badge('我',task.mine,mine),badge(name,task.peer,peer)));
        if (mine && peer) {
            panel.append(el('b','isle-achieved','两盏灯亮了！共建 +1 天'),
                text(fmt('明天一起做「{name}」',{name:gardenTask(home.day+1,home.seat).name})),
                row(action('去装扮','decorate',()=>choose(home.days>=3?3:2),'gold')));
        } else if (mine) {
            const draft=fmt('我给星岛收好了{mine}，等你来找{peer}！',task);
            panel.append(text(fmt('等 {name} 收集{item}，今天就能完工',{name,item:task.peer})),
                row(action('给搭档留言','invite',()=>mail({draft}),'gold')));
        } else if (collecting && found.size===3) {
            panel.append(row(el('strong','isle-count','3 / 3'),
                action('重试','resubmit',()=>save({kind:'help',day:home.day}),'gold')));
        } else if (collecting) {
            targets(home,task);
            panel.append(row(el('b','isle-goal',fmt('在岛上找 3 个{item}',{item:task.mine})),
                el('strong','isle-count',found.size+' / 3'),action('返回','cancel',()=>choose(-1),'quiet')));
        } else {
            panel.append(text(peer?fmt('{name} 已经备好材料，就差你啦！',{name}):'每人收集一份材料，点亮两盏灯'),
                row(action(fmt('去找{item}',{item:task.mine}),'start',()=>{
                    found=new Set();
                    collecting=home.day;
                    notify('');
                    draw();
                },'gold')));
        }
    }
    function wardrobe(home) {
        const {title,choices,unlock}=gardenSlots[tab];
        const locked=home.days<unlock,active=home.decor[tab];
        panel.append(el('strong','isle-caption',tab===0?
            fmt('星图收藏 · {n}/3',{n:home.art.filter(Boolean).length}):
            fmt('一起装扮 · {title}',{title})));
        const list=el('div','isle-choices');
        choices.forEach((choice,i)=>{
            const chart=tab===0;
            const has=chart?home.art[i]:!locked;
            const icon=chart?relayArt(i,has?2:1):symbol(choice);
            const sub=active===i?'已摆上':!has?(chart?'未收藏':'未解锁'):chart?dateLabel(has):'摆上';
            const b=action([icon,el('b','',choice),el('small','',sub)],'place',
                ()=>save({kind:'place',slot:tab,value:i,previous:active}),'isle-choice');
            b.dataset.value=i;
            b.disabled=!has || active===i;
            b.classList.toggle('chosen',active===i);
            b.classList.toggle('recommended',selected===i && active!==i);
            b.setAttribute('aria-pressed',String(active===i));
            if (chart && has) b.title=tr(choice)+' · '+dateLabel(has);
            list.append(b);
        });
        panel.append(list);
        if (locked) panel.append(text(fmt('累计共建 {days} 天解锁',{days:unlock})));
        else {
            if (tab===0) panel.append(text(active>=0?fmt('首次点亮 · {date}',{date:dateLabel(home.art[active])})
                :home.art.some(Boolean)?'点一幅收藏，挂到你们的夜空':'两人接力完成的星图会留在这里'));
            const controls=row(tab===0&&action('星光接力','relay',()=>mail('relay'),'quiet'),
                active>=0&&action('收起装饰','remove',()=>save({kind:'place',slot:tab,value:-1,previous:active}),'quiet'));
            if (controls.childElementCount) panel.append(controls);
        }
    }
    function draw() {
        const h=garden.data;
        const prev=seen;
        seen=h;
        lastStatus=garden.status;
        connected=office.online;
        // Reconnect may briefly clear the previous snapshot. Never carry a
        // partial basket (or a pending retry) into tomorrow's project.
        if (h && ((collecting && collecting!==h.day) || (prev && prev.day!==h.day))) {
            collecting=false;
            notify('新的一天开始了，请重新采集');
        }
        if (prev && h && h.days>prev.days && prev.day===h.day) {
            notify('今天共建完成！',true);
        }
        dialog.dataset.days=h?.days??'';
        dialog.dataset.done=h?.done??'';
        dialog.dataset.decor=h?.decor.join(',')||'';
        dialog.dataset.tab=tab;
        panel.replaceChildren();
        stage.replaceChildren();
        progress.replaceChildren();
        tabs.replaceChildren();
        if (!h || lastStatus!=='ready') {
            const state=!office.online?'连接游戏服后才能进入家园':lastStatus==='revoked'?'这座家园已关闭'
                :lastStatus==='unavailable'?'当前游戏服尚未开启共同家园'
                :lastStatus==='error'?'暂时无法同步家园':'正在前往星岛…';
            panel.append(el('b','isle-caption',state));
            if (office.online && ['unavailable','error'].includes(lastStatus)) panel.append(row(action('刷新','retry',()=>{
                notify('');void client.refresh();void garden.refresh();
            })));
            return;
        }
        progress.append(headline(h));
        stage.append(gardenScene(h));
        stage.classList.toggle('isle-meteors',h.days>=14);
        if (h.days>=14)stage.append(el('i','isle-streak'));
        ['共建',...gardenSlots.map(s=>s.title)].forEach((title,i)=>{
            const key=i-1;
            const b=action(title,'tab',()=>choose(key),'isle-tab');
            b.dataset.slot=key;
            b.setAttribute('aria-pressed',String(tab===key));
            tabs.append(b);
        });
        if (tab===-1) project(h);
        else wardrobe(h);
    }
    function open(hud,chart) {
        if (dialog || !office.client) return;
        host=hud;
        client=office.client;
        garden.setVisible(true);
        tab=Number.isInteger(chart)?0:-1;
        selected=chart;
        collecting=false;
        const closeButton=createCloseButton(close);
        closeButton.dataset.isle='close';
        const visit=openVisits && canVisit() && action('邀请做客','visits',()=>{
            close();
            openVisits(hud);
        },'isle-host');
        const title=fmt('和 {name} 的星岛',{name:office.appointment.name});
        stage=el('div','isle-stage');
        progress=el('div','isle-progress');
        panel=el('section','isle-panel');
        tabs=el('nav','isle-tabs');
        notice=el('div','isle-notice');
        notice.setAttribute('role','status');
        dialog=el('dialog','partner-island',el('header','post-header',el('h2','',title),visit,closeButton),
            stage,progress,tabs,panel,notice);
        dialog.setAttribute('aria-label',title);
        dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
        dialog.addEventListener('keydown',e=>e.stopPropagation());
        hud.parentElement.append(dialog);
        draw();
        dialog.showModal();
    }
    function sync(blocked) {
        if (!dialog) return;
        if (blocked || client!==office.client) {close();return;}
        if (seen!==garden.data || lastStatus!==garden.status || connected!==office.online) draw();
    }
    return {open,sync,get active(){return !!dialog;}};
}
