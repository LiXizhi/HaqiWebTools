import {el,button} from './primitives.js';
import {fill,tr} from '../../locale_runtime.js';
import {partnerBloom} from './view_partner_bloom.js';

const fmt=(pattern,vars)=>fill(pattern,vars).text;
const hours={any:'时间不限',noon:'12:30',evening:'19:30'};
const line=(...children)=>el('div','bloom-line',children);
const words=(title,note)=>el('div','bloom-words',el('strong','',title),el('small','',note));
const time=slot=>tr(hours[slot]);
const when=(slot,today=false)=>fmt(today?'今天 {time} · 北京时间':'明天 {time} · 北京时间',{time:time(slot)});
const counter=p=>fmt('一起赢了 {days} 天',p);
export const chartNames=['纸飞机','鲸鱼','帆船'];

function incoming(mail) {
    const chart=tr(chartNames[mail.pattern]||'');
    if (mail.kind==='relay') return fmt('等你点亮另一半 · {chart}',{chart});
    if (mail.kind==='finish') return fmt('你们点亮了{chart}星图！',{chart});
    return mail.kind==='reply'?'搭档给你回信啦！':'搭档给你留了言';
}

export function reminderText(r,slot) {
    switch(r?.phase) {
    case 'soon': return fmt('距约定还有 {minutes} 分钟',r);
    case 'now': return '到约定时间啦！';
    case 'late': return '错过时间也可以留言';
    case 'missed': return '想念搭档？留张星图吧';
    case 'tomorrow': return when(slot);
    case 'today':
    case 'later': return when(slot,true);
    default: return '今天已一起获胜';
    }
}

export function partnerCamp(m,action,mail) {
    const p=m.partner;
    const available=p.found && m.candidates.some(row=>row.id===p.found);
    const other=m.candidates.filter(row=>row.id!==p.found);
    const where=fmt('{instance} 号服 · 魔法营地',p);
    const title=available ? fmt('搭档 {name} 来了！',p) : fmt('我的搭档 · {name}',p);
    const note=mail ? reminderText(mail.reminder,p.slot) : p.due || p.tomorrow ? when(p.slot,p.due) : counter(p);
    const status=p.offline?'游戏服未连接':p.away?where:p.failed?'当前浏览器无法识别搭档':p.found?(available
        ?(p.today?'今天已一起获胜':'一起赢一局，养大星愿花'):'搭档正在忙')
        :p.elsewhere?where:'还没在营地见到搭档';
    const unread=mail?.unread>0;
    const primary=unread?action(fmt('来信 {n}',{n:mail.unread}),'mail','inbox','duet-go mail-unread')
        :p.away?action('返回营地','camp',null,'duet-go')
        :available ? action(p.due&&!p.today?'一起赴约':'邀请搭档','invite',p.found,'duet-go')
        : p.elsewhere && !p.found ? action('去约定服','meet',null,'duet-go')
        :mail?.status==='ready'&&mail.online?action('星光接力','mail','relay','duet-go'):null;
    const more=el('div','bloom-more');
    more.hidden=true;
    const manage=button('搭档册',()=>{
        more.hidden=!more.hidden;
        manage.setAttribute('aria-expanded',String(!more.hidden));
    },'bloom-manage');
    manage.setAttribute('aria-expanded','false');
    const details=el('div','bloom-detail',
        el('strong','',counter(p)),el('small','',where),
        el('small','',p.days<2?'下次一起赢，星愿花就会开放':p.days===2?'再一起赢一天，开出双星花':'双星花已盛开，每天都能一起浇灌'));
    const drop=button('解除搭档',()=>{
        more.replaceChildren(el('small','','解除后清除自己的成长记录，联网时会一并删除双方信箱、共同家园和星图。确定解除吗？'),
            line(action('确定解除','forget'),button('保留搭档',()=>more.replaceChildren(details,drop),'duet-btn')));
    },'bloom-manage');
    more.append(details,drop);
    const fold=button('收起',()=>fold.closest('.duet-invite')?.classList.add('bloom-folded'),'bloom-manage');
    const reopen=button([partnerBloom(p.days,34),el('span','',p.name)],()=>reopen.closest('.duet-invite')?.classList.remove('bloom-folded'),'bloom-reopen');
    const inbox=mail && !unread && action('搭档信箱','mail','inbox','mail-link');
    const island=mail && action(mail.waiting?'家园等你':'共同家园','garden',null,'garden-link');
    return [reopen,line(partnerBloom(p.days,60),words(title,note),primary),
        line(el('small','bloom-status',unread?incoming(mail):status),inbox,island,manage,fold),more,
        other.length>0 && el('div','duet-candidates',other.map(row=>
            action(fmt('邀请 {name}',row),'invite',row.id)))];
}

export function partnerResult(m,action) {
    const p=m.partner;
    if (!p || p.view==='other') return null;
    const name=m.players[1-m.me].name;
    const mini=(label,kind,slot,style='')=>action(label,kind,slot,'bloom-button '+style);
    const text=fmt('{name} 邀你明天再战',{name});
    const stop=mini('这次不了','pass');
    const flower=partnerBloom(p.days||1,62);
    let body;
    switch(p.view){
    case 'pick':
        body=[words('明天几点见？','北京时间 · 选好就发给队友'),
            p.canSend?line(mini('12:30','slot','noon'),mini('19:30','slot','evening','duet-go'),
                mini('时间不限','slot','any'),mini('返回','back')):line(el('small','','等待队友连接…'),mini('返回','back'))];
        break;
    case 'sending':
    case 'ask':
        body=[line(flower,words(fmt('等 {name} 回应…',{name}),when(p.proposal)),mini('取消邀请','pass'))];
        break;
    case 'offer':
        body=[line(flower,words(p.existing?text:fmt('{name} 想和你结为搭档',{name}),when(p.proposal))),
            line(mini(p.existing?'接受约定':'成为搭档并赴约','agree',null,'duet-go'),stop)];
        break;
    case 'yes':
    case 'saving':
        body=[line(flower,words('双方确认中…','请稍等，正在保存约定'))];
        break;
    case 'done':
    case 'booked':
        body=[line(flower,words(fmt('约好了，明天见 · {name}',{name}),when(p.slot))),
            el('small','',counter(p)+' · '+tr(p.days===1?'明天合力开花，首个失误由双星守护挡下':'明天一起浇灌星愿花'))];
        break;
    case 'pass':
        body=[el('small','','这次没有约定，仍然可以一起玩')];
        break;
    case 'expired':
    case 'error':
        body=[el('small','',p.view==='error'?'未能保存，请检查存档或浏览器支持':'约定未确认，请回营地查看搭档册')];
        break;
    default: {
        const heading=p.days?counter(p):'种下你们的星愿花';
        const note=!p.days?'明天一起赢，嫩芽就能开花':p.grown
            ?(p.days===2?'星愿花开了！再赢一天开出双星花':p.days===3?'双星花盛开了！':'今天已给星愿花浇水')
            :'每天一起赢，成长一次';
        body=[line(flower,words(heading,note),!m.ready&&mini(p.days?'再约明天':'结为搭档','plan',null,'bloom-primary'))];
    }}
    return el('section','bloom-result bloom-'+p.view,body);
}

export const planning=p=>p && ['pick','offer','ask','yes','saving','sending'].includes(p.view);
