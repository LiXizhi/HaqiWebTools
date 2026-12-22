import {el,button} from './primitives.js';
import {fill,tr} from '../../locale_runtime.js';
import {createCloseButton} from '../../ui/controls.js';
import {partnerBloom} from './view_partner_bloom.js';
import {reminderText,chartNames} from './view_camp_partner.js';
import {starRelay,relayArt} from './view_star_relay.js';

const fmt=(source,vars)=>fill(source,vars).text;
const row=(...children)=>el('div','post-row',children);
function control(label,key,handler,style='') {
    const b=button(label,handler,'post-btn '+style);
    b.dataset.mail=key;
    return b;
}
function sentTime(at) {
    const s=new Date(at+8*3600000).toISOString();
    return s.slice(5,10)+' '+s.slice(11,16);
}
function plain(text,cls='post-text') {
    const node=el('p',cls);
    node.textContent=text;
    return node;
}
export function downloadCalendar(text) {
    if (!text) return;
    const anchor=el('a');
    anchor.href=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}));
    anchor.download='Haqi-meeting.ics';
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(anchor.href),30000);
}
const snippets={
    note:['我到营地啦！','晚点见，等你哦','明天也一起玩吧！'],
    reply:['好呀，营地见！','谢谢你等我！','今晚再见！'],
    relay:['接力点亮它吧！','给你留了一半星光','想和你一起看星星'],
    finish:['我们点亮了！','收到你的星光啦！','下次换我先来！'],
};

export function createPartnerMailView(office,openHome) {
    let dialog,client,body,notice,mode,seen,online,timeKey,banner,host,waiting;
    function close() {
        if (!dialog) return;
        dialog.close();
        dialog.remove();
        dialog=client=body=notice=banner=seen=null;
    }
    function show(next,...children) {
        mode=next;
        notice.textContent='';
        body.replaceChildren(...children.filter(Boolean));
        body.scrollTop=0;
        dialog.scrollTop=0;
    }
    function heading() {
        const ap=office.appointment,r=office.summary.reminder;
        timeKey=office.summary;
        const slot=ap.slot==='any'?tr('时间不限'):ap.slot==='noon'?'12:30':'19:30';
        const details=fmt('{instance} 号服 · 魔法营地',{instance:ap.instanceId});
        const where=[!['met','missed','tomorrow','today','later'].includes(r.phase) && slot,details].filter(Boolean).join(' · ');
        const calendar=control('下载日历','calendar',()=>downloadCalendar(office.calendar()),'post-quiet');
        const meta=el('div','post-caption',el('b','',reminderText(r,ap.slot)),el('small','',where));
        banner.replaceChildren(partnerBloom(ap.days,52),meta);
        if (r.time) {
            calendar.title=tr('导入日历后，提前 15 分钟提醒');
            banner.append(calendar);
        }
    }
    function back() {return control('返回信箱','back',inbox,'post-quiet');}
    function messageCard(msg,history) {
        const {name}=office.appointment;
        const title=msg.mine?tr('我'):name;
        const status=msg.mine?(msg.read?'已读':'已投递'):(!msg.read?'新留言':'');
        const head=el('div','post-stamp',el('b','',title),el('span','',sentTime(msg.at)),status&&el('small','',status));
        const card=el('article','post-letter'+(msg.mine?' mine':'')+(msg.kind==='finish'?' finished':''),head);
        if (msg.kind==='reply') {
            const original=history.find(m=>m.id===msg.replyTo);
            if (original?.text)card.append(plain(original.text,'post-quote'));
        }
        const half=msg.kind==='relay';
        const completed=half && history.some(m=>m.kind==='finish' && m.replyTo===msg.id);
        const picture=half || msg.kind==='finish';
        if (picture && !completed) {
            const caption=half?(msg.mine?'等搭档点亮另一半':'搭档给你留了一半星光'):'两个人的星图已点亮';
            const art=el('div','post-art',relayArt(msg.pattern,half?1:2));
            card.append(art,el('strong','post-art-title',tr(caption)+' · '+tr(chartNames[msg.pattern])));
        }
        if (msg.text) card.append(plain(msg.text));
        const visit=msg.kind==='finish' && openHome && control('去家园挂星图','garden',()=>{
            close();
            openHome(host,msg.pattern);
        },'post-gold');
        if (!msg.mine) {
            const reply=control('回信','reply',()=>compose({kind:'reply',replyTo:msg.id}),'post-quiet');
            const go=half && !completed && control('接力点亮','finish',()=>play(msg.pattern,msg),'post-gold');
            card.append(row(go,visit,reply));
        } else if (visit) card.append(row(visit));
        return card;
    }
    function inbox() {
        const m=client.model;
        seen=m;
        waiting=office.summary.waiting;
        const ready=office.online && m.status==='ready';
        const extras=[];
        if (!ready) {
            const state=!office.online?'连接恢复后才能收发留言':m.status==='unavailable'?'当前游戏服尚未开启搭档信箱'
                :m.status==='revoked'?'这份搭档信箱已关闭':m.status==='loading'?'正在收信…':'收信失败，请稍后重试';
            extras.push(el('p','post-empty',state));
        }
        if (ready && waiting && openHome) extras.push(row(control('家园等你','join-home',()=>{
            close();openHome(host);
        },'post-gold')));
        const toolbar=row(control('写留言','write',()=>compose({kind:'note'}),'post-green'),
            control('星光接力','relay',chooseChart,'post-gold'),
            control('收信','refresh',()=>{void client.refresh();void office.garden.refresh();},'post-quiet'));
        for (const b of toolbar.children)b.disabled=!ready && (b.dataset.mail!=='refresh'||!office.online||m.status==='revoked');
        const list=el('div','post-list',m.messages.slice().reverse().map(msg=>messageCard(msg,m.messages)));
        if (ready && !m.messages.length) {
            list.append(el('div','post-empty',el('strong','','搭档不在，也能一起玩。'),
                el('span','','点亮一半星图，留给搭档上线接力。')));
        }
        show('inbox',toolbar,...extras,list,el('small','post-foot','仅搭档可见 · 最近 7 天 · 最多 30 条'));
        if (ready && m.unread) void client.read();
    }
    function chooseChart() {
        const choices=chartNames.map((title,i)=>control([relayArt(i,2),el('b','',title)],'chart',()=>play(i),'post-chart'));
        show('charts',el('h3','','选一幅星图，和搭档接力'),
            el('p','post-help','你点亮前五颗星，搭档上线后点亮剩下的五颗。'),
            el('div','post-charts',choices),back());
    }
    function play(pattern,parent) {
        const footer=row(back());
        const relay=starRelay({pattern,half:parent?2:1,onComplete(){
            const next=control(parent?'附上星图回信':'附上星图留言','attach',()=>{
                compose(parent?{kind:'finish',pattern,replyTo:parent.id}:{kind:'relay',pattern});
            },'post-gold');
            footer.prepend(next);
        }});
        show('play',el('h3','','星光接力',' · ',chartNames[pattern]),relay,footer);
    }
    function compose(fields) {
        const attaching=fields.kind==='relay'||fields.kind==='finish';
        const replying=fields.kind==='reply'||fields.kind==='finish';
        const input=el('textarea','post-input');
        input.rows=3;
        input.value=fields.draft||'';
        input.placeholder=tr(attaching?'写一句话，或只寄星图':'给搭档留一句话…');
        input.setAttribute('aria-label',tr('留言内容'));
        const counter=el('small','post-count');
        const btn=control(replying?'寄出回信':'寄出留言','send',submit,'post-green');
        const cancel=back();
        const chips=snippets[fields.kind].map(text=>control(text,'phrase',()=>{
            input.value=tr(text);
            validate();
        },'post-chip'));
        function validate() {
            const length=[...input.value].length;
            counter.textContent=length+' / 80';
            counter.classList.toggle('over',length>80);
            btn.disabled=length>80 || (!attaching && !input.value.trim());
        }
        async function submit() {
            if (btn.disabled || client.model.sending) return;
            const current=client;
            btn.disabled=cancel.disabled=input.disabled=true;
            chips.forEach(chip=>{chip.disabled=true;});
            notice.textContent=tr('正在投递…');
            const payload={...fields,text:input.value.trim()};
            delete payload.draft;
            const ok=office.online && await current.send(payload);
            if (client!==current || !btn.isConnected) return;
            if (ok) {
                inbox();
                notice.textContent=tr(replying?'回信已投递':'留言已投递');
            } else {
                notice.textContent=tr('投递未确认，内容还在，请重试。');
                cancel.disabled=input.disabled=false;
                chips.forEach(chip=>{chip.disabled=false;});
                validate();
            }
        }
        input.oninput=validate;
        validate();
        const title=fmt(replying?'回信给 {name}':'留言给 {name}',{name:office.appointment.name});
        show('compose',el('h3','',title),attaching && el('div','post-art',relayArt(fields.pattern,replying?2:1)),
            el('div','post-chips',chips),input,counter,el('small','post-foot','请不要留下电话、住址等个人信息。'),row(btn,cancel));
    }
    function open(hud,initial) {
        if (dialog || !office.client) return;
        host=hud;
        client=office.client;
        online=office.online;
        body=el('div','post-body');
        notice=el('div','post-notice');
        notice.setAttribute('role','status');
        banner=el('div','post-banner');
        const title=fmt('和 {name} 的信箱',{name:office.appointment.name});
        const closeButton=createCloseButton(close);
        closeButton.dataset.mail='close';
        dialog=el('dialog','partner-post',
            el('header','post-header',el('h2','',title),closeButton),banner,body,notice);
        dialog.setAttribute('aria-label',title);
        dialog.addEventListener('keydown',e=>e.stopPropagation());
        dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
        hud.parentElement.append(dialog);
        heading();
        dialog.showModal();
        if (initial?.draft && online && client.model.status==='ready') compose({kind:'note',draft:initial.draft});
        else if (initial==='relay' && online && client.model.status==='ready') chooseChart();
        else {
            inbox();
            if (online) {void client.refresh();void office.garden.refresh();}
        }
    }
    function sync(blocked) {
        if (!dialog) return;
        if (client!==office.client || blocked) {close();return;}
        if (timeKey!==office.summary) heading();
        if (mode==='inbox' && (seen!==client.model || online!==office.online || waiting!==office.summary.waiting)) {
            online=office.online;
            const y=body.scrollTop;
            inbox();
            body.scrollTop=y;
        }
    }
    return {open,sync,get active(){return !!dialog;}};
}
