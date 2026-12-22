import {el} from './primitives.js';
import {choice,hint,line,title} from './view_squad_controls.js';
import {fmt} from './view_ship_collection.js';
import {tr} from '../../locale_runtime.js';

const cheers={
    zh:['加油！','配合得真好！','就快到了！','谢谢你！'],
    en:['Go, team!','Great teamwork!','Almost there!','Thank you!'],
    ja:['がんばれ！','息ぴったり！','もう少し！','ありがとう！'],
    ko:['힘내요!','멋진 팀워크!','거의 다 왔어요!','고마워요!'],
};
const stages=['signal','match','light'];
const tasks=['传出航标','回应对船','点亮双塔'];

function phrase(lang,i) {
    const target=(cheers[lang]||cheers.zh)[i];
    const text=el('span','hw-words',cheers.zh[i]);
    if (target!==tr(cheers.zh[i])) {
        const small=el('small','');
        small.textContent=target;
        text.append(small);
    }
    return text;
}

function nameTag(name) {
    const tag=el('bdi','hb-name');
    tag.textContent=name;
    tag.title=name;
    return tag;
}

const withdraw=({op,h})=>choice('取消报名','watchCancel',()=>op('nextHarbor',{run:h.next.run,value:0}),'quiet');
function enroll(ctx) {
    const {op,h,r}=ctx;
    if (h.next?.yes) return line(el('strong','hw-joined','已报名下一局'),withdraw(ctx));
    return line(choice('报名下一局','watchNext',()=>op('nextHarbor',{run:r.run,value:1}),'gold'),
        hint('两队可见名字和离线状态，掉线仍保留报名。'));
}

export function spectate(ctx) {
    const {r,box,op,h,lang}=ctx;
    const stage=stages.indexOf(r.phase);
    box.classList.add('hw-watch');
    const path=el('div','hw-route',tasks.map((name,i)=>{
        const item=el('span',i<stage?'past':i===stage?'now':'',el('b','',i+1),name);
        if (stage===i) item.setAttribute('aria-current','step');
        return item;
    }));
    const action=()=>op('cheerHarbor',{run:r.run,phase:r.phase});
    const cheer=choice([el('b','','为伙伴助威'),phrase(lang,stage)],'watchCheer',action,'quiet');
    box.append(title('岸边观战'),path,r.cheers?.sent?
        line(hint('已送出助威'),phrase(lang,stage)):cheer);
    if (r.cheers?.thanks) box.append(line(hint('船员向你挥手'),phrase(lang,3)));
    box.append(enroll(ctx));
    if (h.next?.yes) box.append(hint('回营地看上船提醒。集合后留位 45 秒，重连也能赶上。'));
}

export function support({r,box,op,lang}) {
    const cheers=r.cheers;
    if (!cheers || r.me<0) return;
    const thanks=()=>op('waveHarbor',{run:r.run,phase:r.phase});
    box.append(el('div','hw-cheer',hint('岸边助威'),phrase(lang,stages.indexOf(r.phase)),
        cheers.thanks?hint('已挥手回应'):choice('挥手回应','watchWave',thanks,'quiet')));
}

export function nextBoarding(ctx) {
    const {h,box,r,op}=ctx;
    if (!h.next) return;
    const {yes,seconds,extended}=h.next;
    const text=fmt(yes?'等你上船 · 还剩 {n} 秒':'等报名伙伴上船 · 还剩 {n} 秒',{n:seconds});
    const wait=r.me>=0 && seconds<=15 && !extended;
    const timer=el('strong','hw-countdown',text);
    timer.classList.toggle('last-call',seconds<=15);
    box.append(line(timer,yes && withdraw(ctx),
        wait && choice('再等 30 秒','watchWait',()=>op('waitHarbor',{run:r.run}),'quiet'),
        extended && hint('两队已加时')));
}

// Both the victory panel and the port use the same run-bound invitation.
// Starting another lobby boards the caller only.
export function afterVoyage(ctx) {
    const {h,box,r,op,label}=ctx;
    const next=h.next;
    if (!next) {
        if (r?.me===-1) box.append(enroll(ctx));
        return;
    }
    const friend=h.ships.find(ship=>ship.id===next.target);
    const names=['mine','other'].filter(key=>next[key]).map(key=>{
        const away=next[key+'Away'];
        return el('div','hw-person'+(away?' hw-away':''),nameTag(next[key]),hint(away?'等重连':'已报名下一局'));
    });
    const again=()=>op('againHarbor',{run:next.run});
    box.append(el('div','hw-call',
        line(title('下一局集合'),!r && hint(label(friend))),
        el('div','hw-names',names),
        line(choice('发起并上船','watchAgain',again,'gold'),next.yes && withdraw(ctx)),
        hint('新集合开始后，给报名伙伴留 45 秒登船。')));
    if (r?.me===-1 && !next.yes) box.append(enroll(ctx));
}
