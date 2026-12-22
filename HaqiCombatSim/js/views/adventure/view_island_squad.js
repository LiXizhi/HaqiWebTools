import {el} from './primitives.js';
import {fill,tr} from '../../locale_runtime.js';
import {hint,line,title,choice,mark,who,symbol,steps,choices,recallWish} from './view_squad_controls.js';
import {renderSquadMail} from './view_squad_mail.js';
import {renderVoyage} from './view_squad_voyage.js';
import {enterShip,renderShip} from './view_squad_ship.js';
import {renderHarbor,squads as names} from './view_squad_harbor.js';
import {harborNotice} from '../../island_harbor_core.js';
import {voyageNotice,voyageAvailable,badgeLine} from './view_voyage_port.js';
import {squadDays,squadLevel,squadTheme,squadThresholds,squadMailNotice} from '../../island_squad_core.js';
import {squadSky} from './view_squad_sky.js';

const maps=['星鲸','飞马','帆船'];
const week=['周一','周二','周三','周四','周五','周六','周日'];
const prompts=['用两个图案，许一个本周的愿望','选两样礼物，送给队友','画出你今天的心情','选两盏灯，照亮回家的路','周末想和谁一起看星星？送个暗号吧','用两枚图案装扮星岛','给下周的我们留个祝福'];
const prizes=['星灯','流星雨','极光','金色星冠'];
const thresholds=squadThresholds.slice(1);

const fmt=(pattern,args)=>fill(pattern,args).text;
const done=m=>m.wish>=0 && !!m.answered;
const joined=s=>s.members.filter(m=>m.joined);
const own=s=>s.members[s.me];
export function squadNotice(s) {
    if (!s) return '';
    if (!own(s).joined) return '小队邀请';
    const harbor=harborNotice(s);
    if (harbor && (s.harbor.raid || s.harbor.next || harbor==='联航赴约' || harbor==='改约提议')) return harbor;
    const voyage=voyageNotice(s);
    if (voyage && !['远征邀约','下周邀约'].includes(voyage)) return voyage;
    const mail=squadMailNotice(s);
    if (mail==='letter') return '小队来信';
    if (mail==='thanks') return '收到回谢';
    if (voyage) return voyage;
    if (harbor) return harbor;
    if (mail==='waiting') return '昨日心愿';
    if (voyageAvailable(s)) return '周末远征';
    if (joined(s).length<3) return '小队集结';
    if (own(s).wish<0 && !(s.used&1)) return '小队 · 许愿';
    if (!own(s).answered && !(s.used&2) && joined(s).some(m=>m!==own(s) && m.wish>=0)) return '小队 · 待回应';
    return '我的小队';
}

function setup(photo,draft,redraw,act) {
    const section=el('section','sq-box',title('和合影里的伙伴组成固定小队'),
        hint('每人只能加入一队。邀请保留 7 天，伙伴可自由选择。'));
    const roles=photo.members.filter((_,i)=>i!==photo.me);
    const opts=el('div','sq-options');
    for (const m of roles) {
        const on=draft.targets.has(m.id);
        const b=mark(choice(who(photo,m),'member',()=>{
            if (on) draft.targets.delete(m.id);
            else draft.targets.add(m.id);
            redraw();
        },'quiet'),on);
        b.disabled=!on && draft.targets.size>=3;
        opts.append(b);
    }
    section.append(hint('选 2 至 3 位伙伴'),opts,hint('给小队选个名字'),
        line(names.map((n,i)=>mark(choice(n,'name',()=>{draft.name=i;redraw();},'quiet'),i===draft.name))));
    const send=choice('发出小队邀请','form',()=>act({kind:'formSquad',photo:photo.id,
        targets:[...draft.targets],value:draft.name}),'gold');
    send.disabled=draft.targets.size<2;
    section.append(send);
    return section;
}

function roster(s,conceal=false) {
    const party=el('div','sq-roster');
    for (const m of s.members) {
        const status=!m.joined?'待确认':!own(s).joined?'已加入':done(m)?'已完成':m.wish>=0?'已许愿':'待许愿';
        const cell=el('div','sq-card'+(m===own(s)?' mine':'')+(done(m)?' complete':m.joined?' active':''),
            el('b','',who(s,m)),el('small','',status));
        if (m===own(s)) cell.setAttribute('aria-current','true');
        if (!conceal && m.wish>=0) cell.append(line(symbol(Math.floor(m.wish/5)),symbol(m.wish%5)));
        party.append(cell);
    }
    return party;
}
function calendar(s,theme,progress) {
    const index=s.today-s.week;
    const slots=week.map((day,i)=>{
        const lit=(s.days & (1<<i))!==0;
        const n=el('div','sq-day'+(lit?' lit':'')+(index===i?' now':''),
            el('small','',index===i?'今天':day),lit?symbol(2):el('i',''));
        if (index===i) n.setAttribute('aria-current','date');
        return n;
    });
    const text=progress>=3?'本周奖章已收藏':fmt('本周点亮 {n} / 3 天',{n:progress});
    return el('div','sq-week',el('div','sq-head',title(fmt('{map}星图',{map:maps[theme]})),el('b','',text)),
        el('div','sq-days',slots));
}

function growth(s,op,go,confirm,ask) {
    const level=squadLevel(s.xp);
    const card=el('div','sq-box',title(fmt('共同星光 · {n}',{n:s.xp})),
        hint('许愿和回应各加 1 点星光，每天各一次。'));
    const ladder=el('div','sq-ladder');
    for (const [i,score] of thresholds.entries())
        ladder.append(el('div','sq-rung'+(s.xp>=score?' earned':''),el('b','',prizes[i]),el('small','',fmt('{n} 点',{n:score}))));
    card.append(ladder,level<5?hint(fmt('再攒 {n} 点，解锁{decoration}',{n:thresholds[level-1]-s.xp,decoration:prizes[level-1]})):hint('全部夜空装饰已解锁'),
        title('历周星图奖章'),line(maps.map((name,i)=>el('b','sq-medal'+(s.awards[i]?' earned':''),name,' × '+s.awards[i]))),
        hint('每周任选三天点亮星图。周一换图，星光和奖章保留。'));
    if (s.voyage) card.append(badgeLine(s.voyage));
    const dissolves=joined(s).length===1 || (!s.xp && s.members.length<4 && joined(s).length===2);
    if (confirm) card.append(hint(dissolves?'退出后小队会解散，成长和奖章会消失。':'确定离开小队？重新加入需要队友邀请。'),
        line(choice('留在小队','stay',()=>ask(false)),choice('确认退出','leave',()=>op('leaveSquad'),'warn')));
    else card.append(line(choice('翻看合影','album',()=>go('origin')),choice('退出小队','quit',()=>ask(true),'quiet')));
    return card;
}

function recruit(photo,s,op) {
    if (s.members.length>=4) return null;
    const friends=photo.members.filter(m=>!s.members.some(p=>p.id===m.id));
    if (!friends.length) return null;
    return el('div','sq-recruit',hint('从这张合影邀请新队友'),
        line(friends.map(m=>choice([tr('邀请入队'),' ',who(photo,m)],'invite',
            ()=>op('inviteSquad',{photo:photo.id,target:m.id}),'quiet'))));
}

function invitations(s,op,state,redraw) {
    const pending=s.members.filter(m=>!m.joined);
    if (!pending.length) return null;
    const target=pending.find(m=>m.id===state.release);
    const cancel=()=>{state.release=null;redraw();};
    if (target) {
        const dissolves=!s.xp && joined(s).length===1 && s.members.length<4;
        return el('div','sq-recruit',who(s,target),
            dissolves && hint('撤回后小队会解散，确定继续吗？'),
            line(choice('保留邀请','keepInvite',cancel),
                choice('确定撤回','release',()=>{state.release=null;op('releaseSquad',{target:target.id});},'warn')));
    }
    return line(pending.map(m=>choice(['撤回邀请',' ',who(s,m)],'revoke',()=>{state.release=m.id;redraw();},'quiet')));
}

function daily(s,state,lang,op,redraw) {
    const me=own(s),members=joined(s),peers=members.filter(m=>m!==me && m.wish>=0);
    const {picks}=state;
    const box=el('div','sq-box');
    if (me.wish===-1 && !(s.used&1)) {
        const send=choice('送出心愿','wish',()=>op('wishSquad',{day:s.today,value:picks[0]*5+picks[1]}),'gold');
        send.disabled=picks.length!==2;
        box.append(title(prompts[s.today-s.week]),steps(picks,lang),
            choices(lang,i=>{if (picks.length<2) picks.push(i);else picks[1]=i;redraw();}),
            line(choice('重选','clear',()=>{picks.length=0;redraw();},'quiet'),send));
    } else if (!me.answered && !(s.used&2)) {
        const target=peers.find(m=>m.id===state.target);
        if (!target) {
            if (s.used&1) box.append(hint('今天已在别处许过愿，还能回应这里的队友。'));
            box.append(title('选一位队友，回应心愿'));
            if (!peers.length) box.append(hint('心愿已经送出。队友上线许愿后，再来回应吧！'));
            for (const m of peers) {
                const picked=members.some(x=>x.answered===m.id);
                box.append(el('div','sq-target',who(s,m),hint(picked?'已有人回应':'在等回应'),
                    choice('回应','answer',()=>{state.target=m.id;state.preview=true;state.miss=false;picks.length=0;redraw();},picked?'':'gold')));
            }
        } else {
            box.append(title(who(s,target),' · ',tr('记住心愿的顺序')));
            recallWish(box,target.wish,state,lang,redraw,
                value=>op('answerSquad',{day:s.today,target:target.id,value}),
                choice('换一位','other',()=>{state.target=null;redraw();},'quiet'),1+s.today%4);
        }
    } else if (s.used) {
        box.append(title('今天已在别处贡献过，明天再来一起点亮。'),hint('每个账号每天只能许愿、回应各一次。'));
    } else {
        const target=members.find(m=>m.id===me.answered);
        const friends=members.filter(m=>m.answered===me.id);
        const lit=s.days & (1<<(s.today-s.week));
        box.classList.add('sq-finished');
        box.append(title(lit?'今天的星图亮了！':'你的两步都完成了！'));
        if (target) box.append(line(hint('我回应了'),who(s,target)));
        if (friends.length) box.append(line(hint('回应我的队友'),friends.map(m=>who(s,m))));
        if (!friends.length) box.append(hint('若今天没人回应，心愿会多留一天。'));
        box.append(hint(lit?'明天再来和队友交换新心愿。':'等伙伴完成两步，你可以先去冒险。'));
    }
    return box;
}

export function createSquadView(act,go,redraw,lang) {
    let state={},draft,identity,art,key;
    function show(data,body) {
        const {squad:s,album}=data;
        const photo=album?.photo;
        const self=s && own(s);
        const id=s?s.id+'/'+self.id+'/'+s.today+'/'+self.joined:'';
        if (id!==identity) {
            identity=id;
            const notice=squadNotice(s);
            const section=notice && notice===harborNotice(s)?'harbor':
                notice==='下周邀约'?'ship':['小队来信','收到回谢','昨日心愿'].includes(notice)?'letters':
                voyageNotice(s)||voyageAvailable(s)?'voyage':'daily';
            state={picks:[],section,mail:{},voyage:{},harbor:{},ship:{page:notice==='下周邀约'?'next':'dock'}};
            draft=null;
        }
        const op=(kind,fields)=>act({kind,squad:s.id,...fields});
        const team=s?joined(s):[];
        const today=s?.today??album.today;
        const theme=squadTheme(s?.week??today-((today+3)%7));
        const progress=s?squadDays(s.days):0;
        const level=s?squadLevel(s.xp):1;
        const imageKey=[theme,progress,level].join('/');
        if (imageKey!==key) {
            art=squadSky({theme,progress:Math.min(3,progress),level});
            key=imageKey;
        }
        const picture=el('div','sq-sky',art);
        const panel=el('div','sq-panel',picture);
        body.append(panel);
        if (!s) {
            if (draft?.photo!==photo.id) {
                const targets=photo.members.filter((_,i)=>i!==photo.me);
                draft={photo:photo.id,name:0,targets:new Set(targets.length<=3?targets.map(m=>m.id):[])};
            }
            panel.append(setup(photo,draft,redraw,act),hint('三人许愿并回应就点亮一天，每周三天赢奖章。'));
            return;
        }
        panel.dataset.level=level;
        panel.dataset.days=progress;
        panel.dataset.xp=s.xp;
        panel.dataset.joined=team.length;
        const tag=el('div','sq-tag',el('b','',names[s.name]),el('span','',fmt('等级 {n}',{n:level})));
        picture.append(tag);
        if (!self.joined) {
            panel.append(el('div','sq-box',title('一起加入固定小队吧！'),roster(s),
                hint('三人就能开始，不必同时在线。每人只能加入一队。'),
                line(choice('加入小队','join',()=>op('joinSquad'),'gold'),
                    choice('这次先不了','decline',()=>op('declineSquad'),'quiet'))));
            return;
        }
        const select=section=>{
            state.section=section;
            state.confirm=false;
            redraw();
        };
        const sections=[['daily','每周星图'],['letters','星愿信箱'],['growth','共同成长']];
        if (s.voyage) sections.splice(1,0,['voyage','周末远征']);
        else if (state.section==='voyage') state.section='daily';
        if (s.voyage?.ship) sections.splice(2,0,['ship','星舟']);
        else if (state.section==='ship') state.section='daily';
        const harbor=s.harbor && s.voyage?.ship;
        if (harbor) sections.splice(3,0,['harbor','星港']);
        else if (state.section==='harbor') state.section='daily';
        const openShip=(page,value)=>{enterShip(state.ship,page,value);select('ship');};
        const alert=voyageNotice(s);
        if (state.section==='ship' && alert==='继续远征' && state.lastRun!==s.voyage.run) state.section='voyage';
        state.lastRun=s.voyage?.run;
        const tabs=line(...sections.map(([tab,text])=>{
            const b=mark(choice(text,tab,()=>select(tab),'quiet'),state.section===tab);
            if (tab==='letters' && squadMailNotice(s) && state.section!==tab) b.classList.add('ma-dot');
            if (tab==='harbor' && harborNotice(s) && state.section!==tab) b.classList.add('ma-dot');
            if (alert && tab===(alert==='下周邀约'?'ship':'voyage') && state.section!==tab) b.classList.add('ma-dot');
            return b;
        }));
        tabs.classList.add('sq-tabs');
        if (s.voyage?.ship) tabs.classList.add('sh-tabs');
        if (harbor) tabs.classList.add('hb-tabs');
        panel.append(tabs);
        if (state.section==='harbor') {
            renderHarbor(s,state.harbor,lang,op,redraw,()=>openShip('dock'),picture,panel);
            return;
        }
        if (state.section==='ship') {
            renderShip(s,state.ship,op,redraw,()=>select('voyage'),picture,panel);
            return;
        }
        if (state.section==='voyage') {
            renderVoyage(s,state.voyage,lang,op,redraw,()=>select('daily'),picture,panel,openShip);
            return;
        }
        if (state.section==='letters') {
            renderSquadMail(s,state.mail,lang,op,redraw,()=>select('daily'),picture,panel);
            return;
        }
        if (state.section==='growth') {
            panel.append(growth(s,op,go,state.confirm,v=>{state.confirm=v;redraw();}));
            if (s.voyage?.ship) panel.append(line(choice('远征收藏馆','museum',()=>openShip('museum'),'quiet')));
        } else {
            const completed=team.filter(done).length;
            const lit=s.days & (1<<(s.today-s.week));
            panel.dataset.completed=completed;
            panel.append(calendar(s,theme,progress));
            if (team.length<3) {
                panel.append(roster(s),title(fmt('等队友加入 · {n} / 3 人',{n:team.length})),
                    hint('小队最多四人。三人加入即可开始，队友可稍后回应。'));
            } else {
                panel.append(line(el('b','sq-tally',lit?'今日已点亮':fmt('已完成 {n} / 3 人',{n:completed})),
                    hint('三人各许愿并回应一次')),roster(s,!!state.target && !state.preview && !self.answered));
                if (state.target && !team.some(m=>m.id===state.target)) state.target=null;
                if (!state.target && self.wish>=0) state.picks.length=0;
                panel.append(daily(s,state,lang,op,redraw));
                if (done(self) && s.voyage)
                    panel.append(line(choice(alert||'周末远征','toVoyage',()=>alert==='下周邀约'?openShip('next'):select('voyage'),'quiet'),
                        hint(fmt('共同星光 · {n}',{n:s.xp}))));
                if (progress>=3) panel.append(el('div','sq-award',symbol(2),fmt('本周赢得了{map}奖章！',{map:maps[theme]})));
                else if (progress+7-(s.today-s.week)-(lit?1:0)<3)
                    panel.append(hint('本周剩余时间不足三天，先攒星光，周一再冲奖章。'));
            }
        }
        const pending=invitations(s,op,state,redraw);
        if (pending) panel.append(pending);
        if (photo) {
            const extra=recruit(photo,s,op);
            if (extra) panel.append(extra);
            if (s.members.length<4) panel.append(line(choice('从其他合影邀请','more',()=>go('album'),'quiet')));
        }
    }
    return {show,returnToHarbor() {
        state.section='harbor';
        state.harbor={};
        state.confirm=false;
    }};
}
