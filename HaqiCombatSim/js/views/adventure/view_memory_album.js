import {button,el} from './primitives.js';
import {fill,tr} from '../../locale_runtime.js';
import {visitName} from '../../island_visits_core.js';
import {memoryPhoto} from './view_memory_photo.js';

const fmt=(pattern,args)=>fill(pattern,args).text;
const slots=['12:30','19:30','20:30'];
const gifts=['感谢星','默契星','想念星'];
const greetings=['谢谢你帮我！','咱们真默契！','下次还想见你！'];
const themes=['纸鸢','星鹿','凤凰'];
const row=(...nodes)=>el('div','ma-row',nodes);
const hint=text=>el('small','ma-hint',text);
function nameOf(photo,m,pattern) {
    // Player names are literal even if they happen to match a locale key.
    const name=el('bdi','');
    name.textContent=visitName({people:photo.members,inbox:[]},m);
    if (!pattern) return name;
    const [before,after]=tr(pattern).split('{name}');
    const label=el('span','');
    label.append(before,name,after||'');
    return label;
}

function action(label,key,fn,style='') {
    const b=button(label,fn,'visit-button ma-action '+style);
    b.dataset.album=key;
    return b;
}
function gem(tone) {
    const n=el('i','ma-gem gem-'+tone);
    n.setAttribute('aria-hidden','true');
    n.innerHTML='<svg viewBox="0 0 36 36"><path stroke="#8c5026" stroke-width="1.7" stroke-linejoin="round" fill="currentColor" d="M18 2 23 12 34 14 26 22 28 33 18 28 8 33 10 22 2 14 13 12Z"/><path fill="#fff8ce" d="M18 3.4 18 18 4 14.5 14 13Z"/><path fill="#a9513b" opacity=".32" d="M18 18 25 22 27 31 18 27 9 31Z"/><path fill="white" d="M22 10 23 14 27 15 23 16 22 20 21 16 17 15 21 14Z"/></svg>';
    return n;
}
function planPanel(photo,today,op,go,away) {
    const {members,plan,me}=photo, self=members[me];
    const body=el('section','ma-meeting');
    if (photo.fulfilled && plan?.day===today) {
        body.append(el('strong','ma-title','大家又一起点亮了星空！'),hint('重聚的合影上有一枚专属纪念章。'));
        return body;
    }
    if (photo.retired) {
        body.append(hint('这座星岛已关闭，合影与纪念星仍在。'));
        return body;
    }
    if (!plan || plan.day<today) {
        body.append(el('strong','ma-title','明天几点一起回星岛？'),hint('北京时间 · 每个人都可以自己决定'),
            row(slots.map((text,value)=>action(text,'propose',()=>op('propose',{value}),'gold'))),
            hint('选好时间就会邀请合影里的伙伴。'));
        return body;
    }
    const from=members.find(m=>m.id===plan.by);
    const now=plan.day===today;
    const yes=members.filter(m=>m.reply===1).length;
    const arrived=members.filter(m=>m.arrived).length;
    const when=fmt(now?'今天 {time} · 北京时间':'明天 {time} · 北京时间',{time:slots[plan.slot]});
    const count=now?fmt('已到 {n} 人',{n:arrived}):fmt('{n} 人确认',{n:yes});
    body.append(el('div','ma-time',el('strong','',when),el('b','ma-count',count)));
    if (from) body.append(hint(nameOf(photo,from,'{name} 约大家回星岛再点亮一幅星座')));
    const seats=members.map((m,i)=>{
        const status=m.arrived?'已到':m.reply===1?'会来':m.reply===2?'改天':'等回复';
        return el('div','ma-rsvp '+(m.arrived?'here':m.reply===1?'yes':'')+(i===me?' mine':''),
            el('b','',nameOf(photo,m)),el('small','',status));
    });
    body.append(el('div','ma-group',seats));
    if (self.reply!==1) {
        body.append(row(action('我会来','yes',()=>op('rsvp',{value:1}),'gold'),
            self.reply===0?action('这次不来','no',()=>op('rsvp',{value:2}),'quiet'):hint('已回复改天再约')));
    } else if (!now) {
        body.append(row(el('b','ma-ok','已答应 · 明天见'),action('改天再约','no',()=>op('rsvp',{value:2}),'quiet')));
    } else if (!self.arrived) {
        body.append(row(action('我到啦','arrive',()=>op('arrive'),'gold'),action('这次不来','no',()=>op('rsvp',{value:2}),'quiet')));
    } else if (away) {
        body.append(row(action('查看当前家园','home',()=>go('home'))));
    } else if (self.owner && !photo.mineOpen) {
        body.append(hint('两位岛主都同意后，赴约的伙伴就能进岛。'),
            row(action('开门迎接伙伴','reunite',()=>op('reunite'),'gold')));
    } else if (photo.bothOpen) {
        body.append(row(self.owner?action('回家园集合','home',()=>go('home'),'gold'):
            action('去星岛赴约','reunite',()=>op('reunite'),'gold')));
    } else {
        body.append(hint(self.owner?'你已同意，等另一位岛主开门。':'已报到，等两位岛主开门。'));
        if (self.owner) body.append(row(action('查看家园','home',()=>go('home'),'quiet')));
    }
    if (self.arrived) body.append(row(action('取消报到','withdraw',()=>op('rsvp',{value:2}),'quiet')));
    return body;
}

function giftPanel(photo,chosen,choose,op) {
    const body=el('section','ma-gifts');
    const others=photo.members.filter((_,i)=>i!==photo.me);
    const target=others.find(m=>m.id===chosen && m.sent===-1);
    if (target) {
        body.append(el('strong','ma-title',nameOf(photo,target,'给 {name} 挑一颗星')),
            el('div','ma-choices',gifts.map((gift,value)=>{
                const b=action([gem(value),el('b','',gift),hint(greetings[value])],'gift',
                    ()=>op('gift',{target:target.id,value}),'ma-choice');
                b.dataset.tone=value;
                return b;
            })),row(action('返回伙伴列表','cancel',()=>choose(null),'quiet')));
        return body;
    }
    if (photo.unread) {
        others.sort((a,b)=>Number(b.received>=0)-Number(a.received>=0));
        body.append(row(action(fmt('收好 {n} 颗新星',{n:photo.unread}),'readStars',()=>op('readStars'),'gold')));
    } else body.append(hint('每张合影，可以给每位伙伴送一颗纪念星。'));
    for (const m of others) {
        const received=m.received>=0;
        const sent=m.sent>=0;
        const who=el('div','ma-person',el('b','',nameOf(photo,m)),
            received&&el('span','ma-received',gem(m.received),el('span','',greetings[m.received])));
        const item=el('article','ma-friend',who);
        item.append(sent?el('span','ma-sent',gem(m.sent),el('small','',fmt('已送{star}',{star:gifts[m.sent]}))):
            action(received?'回赠':'送星','choose',()=>choose(m.id),received?'gold':''));
        body.append(item);
    }
    return body;
}

// Preserve the composed photograph while gifts, check-ins and replies arrive.
export function createMemoryAlbum(assets,act,go,redraw) {
    let page,chosen,section;
    const frame=el('div','visit-stage ma-frame');
    frame.hidden=true;
    function reset() {
        frame.replaceChildren();
        frame.hidden=true;
        page=chosen=section=null;
    }
    function hide() {frame.hidden=true;}
    function show(data,body) {
        const {photo,total,today,due,reason,unreadPhoto}=data.album;
        if (photo.id!==page) {
            reset();
            page=photo.id;
            frame.append(memoryPhoto({photo,assets}));
            // Follow today's reminder even when a gift is still unread.
            const meeting=photo.plan && photo.plan.day>=today;
            section=meeting && (!photo.unread || photo.fulfilled || (due===page && reason==='today'))?'meet':'stars';
        }
        frame.hidden=false;
        if (chosen && !photo.members.some(m=>m.id===chosen && m.sent===-1)) chosen=null;
        const op=(kind,extra)=>act({kind,photo:photo.id,...extra});
        const turn=(id)=>act({kind:'albumPage',photo:id});
        const older=action('上一张','older',()=>turn(photo.older),'quiet');
        const newer=action('下一张','newer',()=>turn(photo.newer),'quiet');
        older.disabled=!photo.older;
        newer.disabled=!photo.newer;
        const text=fmt('{theme} · 共 {n} 张',{theme:themes[photo.theme],n:total});
        const strip=el('div','ma-pages',older,el('b','',text),newer);
        const panel=el('div','ma-panel',strip);
        strip.insertBefore(action(data.squad?'我的小队':'组固定小队','squad',()=>go('squad'),'gold'),newer);
        if (due && due!==photo.id) {
            const label=reason==='today'?'查看今天的约定':reason==='stars'?'去收纪念星':'去看另一个约定';
            panel.append(action(label,'due',()=>turn(due),'quiet'));
        }
        if (unreadPhoto && unreadPhoto!==photo.id && unreadPhoto!==due)
            panel.append(action('去收纪念星','inbox',()=>turn(unreadPhoto),'quiet'));
        const tabs=el('div','ma-tabs');
        const attending=photo.plan && photo.plan.day>=today;
        const meetLabel=!attending?'约大家明天见':photo.fulfilled?'约定已达成':photo.plan.day===today?'今天重聚':'明天的约定';
        for (const [key,label] of [['stars','纪念星'],['meet',meetLabel]]) {
            const b=action(label,key,()=>{chosen=null;section=key;redraw();});
            b.setAttribute('aria-pressed',String(section===key));
            if ((key==='stars' && photo.unread) || (key==='meet' && attending && !photo.fulfilled && !photo.members[photo.me].reply))
                b.classList.add('ma-dot');
            tabs.append(b);
        }
        panel.append(tabs);
        if (section==='meet') panel.append(planPanel(photo,today,op,go,data.away));
        else panel.append(giftPanel(photo,chosen,value=>{chosen=value;redraw();},op));
        body.append(panel);
    }
    return {show,hide,reset,frame};
}
