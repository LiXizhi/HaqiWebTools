import {el} from './primitives.js';
import {islands} from '../../tide_tales_core.js';
import {moments} from '../../tide_moment_tales_core.js';
import {momentIcon} from './tide_moment_art.js';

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
    const label=kind==='sounds'?'声':'景';
    return el('span','tm-mark '+kind,
        name?momentIcon(island,kind,k):el('b','tm-missing','?'),
        el('span','tm-word',name?name.zh:label+'待问',name&&detail?el('small','',name.en):null));
};
export const marks=(id,item,full=false)=>el('div','tm-marks',
    stamp(id,'sounds',item.sound,full),stamp(id,'signs',item.sign,full));

function lastTime(g){
    if(!g.past)return null;
    const island=islands[g.island],tale=moments[g.island],old=island.plans[g.past.choice];
    const peer=g.past.gifts[1-g.seat];
    const wish=tale.visits[peer.wish];
    const reason=tale.beats[peer.beat];
    return el('div','tp-past','上回一起'+old.title+'。'+old.again,
        reason&&sub('同伴说过「'+reason.zh+'」'),wish&&sub('同伴当时约你「'+wish.zh+'」'));
}

export function notebook(g,actions,{act,play,tap,send,say,open,toggle,row}){
    const {island:id,me,side,peer}=g,i=islands[id],cur=me.found.find(f=>f.place===me.pos);
    const question=peer.question;
    const reply=question!==null&&say['tellAt'+question];
    const n=me.shared.length,m=peer.shared.length;
    const tabs=tap('journal',open?'回地图找线索':'两岸手记　'+n+' / '+m,toggle,open?'secondary':'primary');
    if(reply)actions.append(el('div','tm-inquiry',sub('同伴在问'+i.places[question].zh+' · 点这里回话'),send('tellAt'+question,true)));
    if(!open){
        if(cur){
            const clue=i.clues[side][cur.clue],shared=me.shared.includes(cur.place);
            const detail=me.explained.includes(cur.place);
            actions.append(el('div','tp-find',el('div','tm-where',title(i.places[cur.place].zh+' · '+clue.title),
                el('small','',i.places[cur.place].en+'　'+me.found.length+'/3')),marks(id,cur,true),
                sub(clue.extra),row(
                    tap('say-found',[el('b','',shared?'再报一次发现':'告诉同伴 · '+(side?'景':'声')),el('span','tp-en',say.found.en)],
                        ()=>play('say','found'),shared?'secondary':'primary'),
                    tap('say-reason',[el('b','',detail?'已补全 · 再说一次':shared?'补上另一条':'说出声和景'),el('span','tp-en',say.reason.en)],
                        ()=>play('say','reason'),'secondary'))));
        }else{
            actions.append(title('哪两件事发生在同一刻？'),
                sub('点图上的地名。朝阳岸先报声音，晚霞岸先报景象。两边只有一对发现，声音和景象都相同。'));
        }
        const hint=me.locked?'已圈好，等同伴':peer.locked?'同伴圈好了':n&&m?'各选一张，合成一对':n?'等同伴分享，也可继续找':'选一处，把发现发给同伴';
        actions.append(row(tabs,sub(hint)));
        const latest=peer.shared.at(-1);
        if(latest)actions.append(el('div','tm-news',el('b','','对岸 · '+i.places[latest.place].zh),marks(id,latest)));
        const memory=lastTime(g);
        if(memory)actions.append(memory);
        return;
    }
    actions.append(el('div','tm-where',title('同一刻 · 两岸手记'),tabs),
        sub('各圈一张。两张要有相同的声音和景象。问号处可以选中再问。'));
    if(g.miss)actions.append(el('div','tm-miss',mismatch[g.miss]));
    const column=mine=>{
        const which=mine?'mine':'theirs',owner=mine?side:1-side;
        const cards=mine?me.found.filter(f=>me.shared.includes(f.place)):peer.shared;
        return el('div','tm-column',el('b','',mine?'我的发现':'同伴的发现'),i.places.map((loc,p)=>{
            const f=cards.find(x=>x.place===p);
            if(!f)return el('div','tm-empty',loc.zh,el('span','',mine?'还没分享':'等对方分享'));
            const b=act(which,p,[el('strong','',(me[which]===p?'✓ ':'')+loc.zh+' · '+i.clues[owner][f.clue].title),marks(id,f)],false,me[which]===p);
            b.disabled=me.locked;return b;
        }));
    };
    actions.append(el('div','tm-pages',column(true),column(false)));
    const ask='askAt'+me.theirs,tell='tellAt'+me.mine;
    const showTell=say[tell]&&(!reply||question!==me.mine);
    if(say[ask]||showTell)actions.append(row(say[ask]&&send(ask),showTell&&send(tell)));
    if(me.locked)actions.append(row(sub('已扣下。等对方也选好就一起揭晓。'),act('unlock',0,'先让我改改')));
    else{
        const ready=me.mine!==null&&me.theirs!==null;
        const b=act('lock',ready?me.mine*3+me.theirs:-1,ready?(peer.locked?'对方已选 · 一起揭晓':'扣下这一对'):'两边各圈一张',true);
        b.disabled=!ready;actions.append(b);
    }
}

