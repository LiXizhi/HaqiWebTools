import {el} from './primitives.js';
import {tr,fill} from '../../locale_runtime.js';
import {islands} from '../../tide_tales_core.js';
import {moments} from '../../tide_moment_tales_core.js';
import {momentIcon} from './tide_moment_art.js';
import {paperBoat} from './tide_visitor_art.js';
import {tideNames} from '../../tide_core.js';

const mismatch={
    cross:'我们圈的不是同一对。再说说各自选了哪儿？',
    sign:'声音一样，景象却不同。问问对方那时看到了什么。',
    sound:'景象一样，声音却不同。问问对方还听到了什么。',
    both:'两张都像线索，可声和景都不同。换一处比比看。',
};
const title=t=>el('b','tm-heading',t);
const sub=t=>el('div','tp-tip',t);
export const stamp=(island,kind,k,detail=false)=>{
    const name=moments[island][kind][k];
    const missing=kind==='sounds'?'声待问':'景待问';
    const hint=name&&detail?el('small',''):null;
    if(hint)hint.textContent=document.documentElement.lang==='en'?name.zh:name.en;
    return el('span','tm-mark '+kind,
        name?momentIcon(island,kind,k):el('b','tm-missing','?'),
        el('span','tm-word',name?name.zh:missing,hint));
};
export const marks=(id,item,full=false)=>el('div','tm-marks',
    stamp(id,'sounds',item.sound,full),stamp(id,'signs',item.sign,full));

// Older local room processes expose only the latest question. Never infer a
// request from the other person's position, selection or free-form chat.
const pending=peer=>peer.questions??(Number.isInteger(peer.question)?[peer.question]:[]);

export function replies(g,lines,speak){
    if(g.stage!=='hunt')return null;
    const places=pending(g.peer).filter(place=>lines['tellAt'+place]);
    if(!places.length)return null;
    const buttons=places.map(place=>{
        const key='tellAt'+place,answer=speak(key,lines[key]);
        const f=g.me.found.find(item=>item.place===place);
        const kind=g.side?'sounds':'signs';
        answer.prepend(el('strong','tm-reply-title',momentIcon(g.island,kind,kind==='sounds'?f.sound:f.sign),
            fill('回话 · {place}',{place:islands[g.island].places[place].zh}).text));
        return answer;
    });
    const panel=el('div','tm-pending',buttons);
    panel.setAttribute('role','group');
    panel.setAttribute('aria-label',tr('同伴在问，选一句回复'));
    return panel;
}

function boatIcon(side){
    const boat=document.createElementNS('http://www.w3.org/2000/svg','svg');
    boat.setAttribute('viewBox','-24 -18 48 30');
    boat.setAttribute('aria-hidden','true');
    boat.setAttribute('stroke-linejoin','round');
    boat.innerHTML=paperBoat(side);
    return boat;
}

function boatGuide(side,mine){
    const boat=boatIcon(side);
    return el('div','tm-guide '+(side?'dusk':'sun'),
        el('b','',boat,fill(mine?'我 · {shore}':'同伴 · {shore}',{shore:tideNames[side]}).text),
        el('span','',side?'先报景象':'先报声音'),
        el('span','tp-en',side?'I saw…':'I heard…'));
}

function lastTime(g){
    if(!g.past)return null;
    const island=islands[g.island],tale=moments[g.island],old=island.plans[g.past.choice];
    const peer=g.past.gifts[1-g.seat];
    const wish=tale.visits[peer.wish];
    const reason=tale.beats[peer.beat];
    return el('div','tp-past',fill('上回一起{plan}。{again}',{plan:old.title,again:old.again}).text,
        reason&&sub(fill('同伴说过「{line}」',{line:reason.zh}).text),
        wish&&sub(fill('同伴当时约你「{line}」',{line:wish.zh}).text));
}

export function notebook(g,actions,command,{act,play,tap,send,say,open,toggle,row,visit,coast}){
    const {island:id,me,side,peer}=g,i=islands[id],cur=me.found.find(f=>f.place===me.pos);
    const questions=pending(peer);
    const n=me.shared.length,m=peer.shared.length;
    const counts=el('span','tm-count',fill('我 {n} · 同伴 {m}',{n,m}).text);
    const tabs=tap('journal',open?'回地图找线索':[el('strong','','两岸手记'),counts],toggle,!open&&n&&m?'primary':'secondary');
    if(!open){
        if(cur){
            const clue=i.clues[side][cur.clue],shared=me.shared.includes(cur.place);
            const detail=me.explained.includes(cur.place);
            actions.append(el('div','tp-find',el('div','tm-where',title(tr(i.places[cur.place].zh)+' · '+tr(clue.title)),
                el('small','',i.places[cur.place].en+'　'+me.found.length+'/3')),marks(id,cur,true),
                sub(clue.extra),row(
                    tap('say-found',[el('b','',shared?'再报一次发现':side?'告诉同伴 · 景':'告诉同伴 · 声'),el('span','tp-en',say.found.en)],
                        ()=>play('say','found'),shared?'secondary':'primary'),
                    tap('say-reason',[el('b','',detail?'再说声和景':shared?'补上另一条':'说出声和景'),el('span','tp-en',say.reason.en)],
                        ()=>play('say','reason'),'secondary'))));
        }else{
            actions.append(title('点海图上的地名，找同一刻'),
                row(boatGuide(side,true),boatGuide(1-side,false)),
                sub('把发现告诉同伴。两边各有一处，声音和景象都相同。'));
        }
        const hint=me.locked?'已圈好，等同伴':peer.proposal?'同伴提了两个地点，打开手记看看':
            peer.locked?'同伴圈好了':n&&m?'各选一张，合成一对':n?'等同伴分享，也可继续找':
            cur?'可以先说一条，等同伴来问':'选一处，把发现发给同伴';
        const back=cur&&tap('coast','回海图换地点',coast);
        if(back)back.hidden=true;
        command.append(row(tabs,back,sub(hint)));
        const latest=peer.shared.at(-1);
        if(latest)actions.append(el('div','tm-news',el('b','',fill('对岸 · {place}',{place:i.places[latest.place].zh}).text),marks(id,latest)));
        const memory=lastTime(g);
        if(memory)actions.append(memory);
        return;
    }
    const proposal=peer.proposal;
    const pairLabel=p=>tr(i.places[p.mine].zh)+' · '+tr(i.places[p.theirs].zh);
    actions.append(el('div','tm-where',title('同一刻 · 两岸手记'),tabs));
    const offer=proposal&&el('div','tm-proposal',
        el('strong','',boatIcon(1-side),'同伴提过'),
        el('span','',pairLabel(proposal)));
    actions.append(sub('两边各圈一张，声和景都要相同。选中问号可以追问。'));
    const column=mine=>{
        const which=mine?'mine':'theirs',owner=mine?side:1-side;
        const cards=mine?me.found.filter(f=>me.shared.includes(f.place)):peer.shared;
        return el('div','tm-column',el('b','',mine?'我的发现':'同伴的发现'),i.places.map((loc,p)=>{
            const f=cards.find(x=>x.place===p);
            if(!f){
                if(!mine)return el('div','tm-empty',loc.zh,el('span','','等对方分享'));
                const seen=me.found.some(item=>item.place===p);
                // A blank space on my page leads back to the shore. Reaching
                // the landmark never shares either sense on the player's behalf.
                return tap('find-'+p,[el('strong','',loc.zh),el('span','',seen?'回去分享':'去看看')],
                    ()=>visit(p),'tm-empty');
            }
            const b=act(which,p,[el('strong','',(me[which]===p?'✓ ':'')+tr(loc.zh)+' · '+tr(i.clues[owner][f.clue].title)),marks(id,f)],false,me[which]===p);
            if(proposal?.[which]===p){
                b.classList.add('tm-proposed');
                b.prepend(boatIcon(1-side));
                b.setAttribute('aria-label',tr('同伴提过')+' · '+b.textContent);
            }
            b.disabled=me.locked;return b;
        }));
    };
    actions.append(el('div','tm-pages',column(true),column(false)));
    const ask='askAt'+me.theirs,tell='tellAt'+me.mine;
    const showTell=say[tell]&&!questions.includes(me.mine)&&!me.explained.includes(me.mine);
    const waiting=me.questions?.includes(me.theirs);
    const askOrWait=waiting?sub(fill('已问{place}，等同伴回话。',{place:i.places[me.theirs].zh}).text):say[ask]&&send(ask);
    if(showTell)actions.append(send(tell));
    const ready=me.mine!==null&&me.theirs!==null;
    const placeNames=ready?pairLabel(me):'';
    if(g.miss&&!offer&&me.mine===null&&me.theirs===null){
        command.append(el('div','tm-miss',mismatch[g.miss]));
        return;
    }
    // Let a direct question take precedence. No proposal can select or lock
    // a card. Label my pair explicitly when the two pairs appear together.
    if(offer&&askOrWait)actions.prepend(offer);
    const hint=askOrWait||offer||(me.locked?sub('已扣下，等对方选好。'):ready?sub(fill('我圈了{pair}',{pair:placeNames}).text):null);
    const own=label=>offer&&ready?[el('strong','',label),el('span','tm-count',placeNames)]:label;
    if(me.locked)command.append(row(hint,act('unlock',0,own('先让我改改'))));
    else{
        const b=act('lock',ready?me.mine*3+me.theirs:-1,
            ready?own(peer.locked?'对方已选 · 一起揭晓':offer?'扣下我圈的':'扣下这一对'):'两边各圈一张',true);
        b.disabled=!ready;
        command.append(row(hint,b));
    }
}

