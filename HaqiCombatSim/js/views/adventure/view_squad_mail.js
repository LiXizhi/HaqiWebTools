import {el} from './primitives.js';
import {tr} from '../../locale_runtime.js';
import {squadLetters,squadMailNotice} from '../../island_squad_core.js';
import {hint,line,title,choice,mark,who,steps,recallWish} from './view_squad_controls.js';
import {squadLetter} from './view_squad_letter.js';

const notes=[
    ['我看到你的心愿啦！','我给你留了一颗星！','下次也一起玩吧！'],
    ['你接住了我的心愿！','我们真有默契！','明天还一起玩！'],
];
const words={
    en:[['I saw your wish!','I saved a star for you!',"Let’s play again!"],
        ['You caught my wish!','We make a great team!','See you tomorrow!']],
    ja:[['願いごと、見たよ！','君に星をひとつ取っておいたよ！','また一緒に遊ぼう！'],
        ['願いを受け取ってくれたね！','息ぴったりだね！','明日も遊ぼう！']],
    ko:[['네 소원을 봤어!','널 위해 별 하나를 남겨 뒀어!','다음에도 같이 놀자!'],
        ['내 소원을 받아 줬구나!','우리 정말 잘 맞아!','내일도 같이 놀자!']],
};

function phrase(kind,index,lang) {
    const source=notes[kind][index],native=tr(source);
    const target=words[lang]?.[kind][index]||source;
    const text=el('b','');
    text.textContent=target;
    return el('span','sl-phrase',text,target!==native && hint(source));
}
const keyOf=l=>l.day+'/'+l.owner;
const dateText=day=>new Date(day*86400000).toISOString().slice(5,10).replace('-',' / ');

function compose(box,entry,state,lang,op,redraw) {
    const reply=!!entry.writer;
    const kind=Number(reply);
    box.append(title(reply?'选一句回谢':'选一句话，写给队友'));
    const choices=el('div','sl-options',notes[kind].map((_,i)=>{
        const b=mark(choice(phrase(kind,i,lang),'tone',()=>{state.tone=i;redraw();},'quiet'),state.tone===i);
        b.dataset.tone=i;
        return b;
    }));
    const send=choice(reply?'送出回谢':'寄出回信',reply?'thank':'send',()=>{
        if (reply) op('thankSquad',{day:entry.day,target:entry.writer,value:state.tone});
        else op('letterSquad',{day:entry.day,target:entry.owner,value:state.value,tone:state.tone});
    },'gold');
    send.disabled=state.tone===undefined;
    box.append(choices,line(send));
}

function exchange(box,entry,me,owner,writer,state,lang,op,redraw) {
    const mine=entry.owner===me.id;
    box.append(title(mine?[writer,' · ','星愿回信']:['回信已寄出',' · ',owner]));
    const bubble=(label,kind,index)=>el('div','sl-bubble',hint(label),phrase(kind,index,lang));
    box.append(bubble(mine?'给你回了一封信':'我寄出的回信',0,entry.tone));
    if (entry.thanks<0) {
        if (mine) compose(box,entry,state,lang,op,redraw);
    } else {
        box.append(bubble(mine?'我的回谢':[owner.cloneNode(true),' ','给你的回谢'],1,entry.thanks));
        if (mine || entry.read) box.append(el('b','sl-kept',mine?'回谢已寄出':'已收好'));
        else box.append(line(choice('收好回谢','save',()=>op('readSquad',{day:entry.day,target:entry.owner}),'gold')));
    }
    box.append(hint('所有回信会保留到许愿后的第七天。'));
}

export function renderSquadMail(s,mail,lang,op,redraw,onDaily,picture,panel) {
    const list=squadLetters(s),me=s.members[s.me];
    const name=id=>who(s,s.members.find(m=>m.id===id));
    // Preserve a draft by owner and day. A teammate can answer while we're
    // looking at a card, so never apply the previous card's choices to a new one.
    const current=list.find(l=>keyOf(l)===mail.key);
    const lost=mail.key && !current;
    const entry=current||list[0];
    const key=entry && keyOf(entry);
    if (key!==mail.key) {
        mail.key=key;
        mail.draft={preview:true,picks:[]};
    }
    const phase=entry?.thanks>=0?'thanks':!entry?.writer?'waiting':entry.writer===me.id?'sent':'opened';
    const tone=phase==='thanks'?entry.thanks:Math.max(0,entry?.tone??0);
    if (mail.phase!==phase || mail.tone!==tone) {
        mail.art=squadLetter({phase,tone});
        mail.phase=phase;
        mail.tone=tone;
    }
    picture.firstElementChild.replaceWith(mail.art);
    const box=el('section','sq-box sl-card');
    box.dataset.letter=phase;
    panel.append(box);
    if (lost) box.append(hint('这份心愿已由伙伴接住或已过期。'));
    if (!entry) {
        box.append(title('今天没有待回的心愿'),hint('昨天没人回应的心愿，会在这里多留一天。'));
    } else {
        const at=list.indexOf(entry);
        const turn=index=>{mail.key=keyOf(list[index]);mail.draft={preview:true,picks:[]};redraw();};
        const date=el('b','sl-date',entry.day===s.today-1?'昨天的心愿':dateText(entry.day));
        if (list.length>1) {
            const prev=choice('上一封','prevLetter',()=>turn(at-1),'quiet');
            const next=choice('下一封','nextLetter',()=>turn(at+1),'quiet');
            prev.disabled=at===0;
            next.disabled=at===list.length-1;
            box.append(line(prev,date,el('small','',String(at+1)+' / '+list.length),next));
            if (at>0 && squadMailNotice(s)) box.append(choice('查看新信','newLetter',()=>turn(0),'quiet'));
        } else box.append(date);
        const owner=name(entry.owner);
        const pair=()=>steps([Math.floor(entry.wish/5),entry.wish%5],lang);
        if (entry.writer) {
            exchange(box,entry,me,owner,name(entry.writer),mail.draft,lang,op,redraw);
        } else if (entry.owner===me.id) {
            box.append(title(owner),pair(),hint('你的心愿还在，今天队友可以写信给你。'));
        } else if (mail.draft.value!==undefined) {
            box.append(title('图案对上了',' · ',owner),pair());
            compose(box,entry,mail.draft,lang,op,redraw);
        } else {
            box.append(title(owner,' · ','为队友送一封回信'),hint('队友还没收到回应，记住图案就能送一封回信。'));
            recallWish(box,entry.wish,mail.draft,lang,redraw,value=>{
                mail.draft.value=value;
                redraw();
            },null,1+s.today%4);
            box.append(hint('今天可以补一封回信，不占今天的挑战次数。'));
        }
    }
    panel.append(line(choice('去做今天的挑战','today',onDaily,'quiet')));
}
