import {tr,fill} from '../../locale_runtime.js';
import {giftViews} from './view_roam_gift.js';
import {gifts} from '../../roam_gift_core.js';
import {threadName,walkHelp} from './view_roam_words.js';
import {giftWords} from '../../roam_gift_words_core.js';
import {roamPlaces} from '../../roam_places_core.js';
import {echoOf} from '../../roam_echo_core.js';
import {slots,byBook} from '../../roam_promise_core.js';

const place=id=>tr(roamPlaces[id]?.name||'约定地点');
const remembered=kind=>tr(echoOf(kind,0)?.noun||'');
function when(d){
    const date=new Date(d.day*86400000);
    // The service already computed the day number in Beijing. Format that
    // calendar day as-is, even for a reader west of the date line.
    const format=new Intl.DateTimeFormat(document.documentElement?.lang||'zh-CN',
        {month:'short',day:'numeric',timeZone:'UTC'});
    return format.format(date)+' · '+tr(slots[d.slot][0]);
}
export function promiseViews({el,row,button,sheet,get,show,hide,back,act,trip,toast,openMap,bookAction,writing,revision}){
    const gold=(key,text,fn)=>button(key,text,fn,'gold');
    const print=(s,cls='')=>el('p',cls,s);
    const pair=(name,text,fn)=>{
        const meaning=walkHelp(text[1]);
        return button(name,el('span','',text[0],meaning===text[0]?'':el('small','',meaning)),fn);
    };
    const run=async(a,mode)=>{
        const page=revision();
        if(await act(a)&&page===revision()){
            if(mode)show(mode);else hide();
        }
    };
    const gift=giftViews({el,row,button,sheet,show,run,print,pair,placeButton,get,act});
    function choose(options,key,initial){
        const field=el('select','roam-choice');
        field.setAttribute('aria-label',tr(key));field.dataset.choice=key;
        for(const [value,title] of options)field.append(new Option(title,value));
        if(options.some(([value])=>String(value)===String(initial)))field.value=initial;
        return field;
    }
    function linebox(name,placeholder,text=''){
        const input=el('textarea','roam-ink');
        input.dataset.ink=name;input.setAttribute('aria-label',tr(placeholder));
        input.rows=2;input.maxLength=96;input.placeholder=tr(placeholder);input.value=text;
        return input;
    }
    function placeButton(key,id,label,includePlace=true){
        const dest=roamPlaces[id],same=get().zone===dest.zone;
        return gold(key,tr(same?label:'打开地图')+(includePlace?' · '+place(id):''),()=>{if(same)trip(dest);else{hide();openMap();}});
    }
    function cards(container,bookmarks){
        if(!bookmarks.length)return;
        const stack=el('div','roam-bookings');
        for(const d of bookmarks){
            const {pass}=d;
            if(d.unavailable){
                stack.append(button('retry-dates',tr('约定暂时无法读取 · 重试'),()=>bookAction('refresh',pass)));
                continue;
            }
            const friend=get()?.names?.[1-d.seat]||(d.seat?'橘子':'薄荷');
            const note=d.ready?(d.arrived[1-d.seat]?'朋友来过了':'先到也能去看看'):(d.sealed?'你的信已封好':'明天再打开「找朋友」');
            const title=el('strong','',tr(friend)+' · '+place(d.id)+(d.kind?' · '+remembered(d.kind):''));
            const block=el('div','roam-diary',title,el('small','',when(d)+' · '+tr(note)));
            const controls=row();
            const remove=button('forget-date',tr('取消约定'),()=>{
                controls.replaceChildren(gold('keep-date',tr('保留'),cardsAgain),
                    button('confirm-forget',tr('取消并删信'),()=>bookAction('forget',pass),'roam-danger'));
            });
            function cardsAgain(){
                controls.replaceChildren(remove);
                if(!d.ready)return;
                const arrive=gold('arrive',tr('赴约'),async()=>{
                    arrive.textContent=tr('赴约中…');
                    try{await bookAction('arrive',pass);}
                    finally{arrive.textContent=tr('赴约');}
                });
                controls.append(arrive);
            }
            cardsAgain();block.append(controls);stack.append(block);
        }
        container.append(stack,el('small','',tr('赴约后才共享位置。保留到约定日后的第二天。')));
    }
    function plan(edit=false){
        const {g,seat,today}=get(),p=g.plan;
        if(!p||edit){
            const memories=[...g.memories].reverse().map(m=>[m.id,place(m.id)+' · '+remembered(m.kind)]);
            const options=[...memories,...[0,1,2,7,10,12,13].filter(id=>!memories.some(([x])=>id===x)).map(id=>[id,place(id)])];
            const where=choose(options,'约在哪里',p?.id);
            const slot=choose(Object.entries(slots).map(([v,[name]])=>[v,tr(name)]),'约在什么时候',p?.slot||'evening');
            const fields=el('div','roam-schedule',
                el('label','',tr('约在哪里'),where),el('label','',tr('约在什么时候'),slot));
            sheet.append(fields,el('small','',tr('按北京时间约一个时段，全天都能来。双方同意后，用原设备和角色从「找朋友」赴约。')),
                row(gold('offer',tr(edit?'提议换个约法':'邀请明天再见'),()=>run({type:'offer',n:p?.n,id:+where.value,slot:slot.value}))));
            return;
        }
        const date=el('div','roam-diary',el('b','',when(p)+' · '+place(p.id)));
        if(p.kind)date.append(el('small','',fill('还记得一起帮过的{friend}吗？',{friend:remembered(p.kind)}).text));
        sheet.append(date);
        if(!p.yes){
            if(p.from===seat)sheet.append(row(tr('等朋友回应'),button('withdraw',tr('先撤回'),()=>run({type:'drop',n:p.n}))));
            else sheet.append(row(gold('keep',tr('I’ll be there! 约好了'),()=>run({type:'keep',n:p.n},'promise')),
                button('counter',tr('换个时间'),()=>show('counter')),button('decline-date',tr('改天'),()=>run({type:'drop',n:p.n}))));
            sheet.append(el('small','',tr('同意后，双方都能为明天留一封信。')));
        }else{
            sheet.append(print(tr(p.sealed[1-seat]?'朋友也留了一封信。':'明天打开「找朋友」，点「赴约」就能再见。')));
            const ops=row(button('cancel-date',tr('取消约定'),()=>show('cancel-date')));
            if(today<p.day)ops.append(gold('write',tr(p.own?'看看我的信':'给明天的 TA 留信'),()=>show('write')));
            sheet.append(ops,el('small','',tr('只在原浏览器和角色可找回。清除网站数据后无法恢复。')));
        }
    }
    function write(){
        const {g,seat}=get(),p=g.plan,page=writing.letter;
        if(!p?.yes||!page)return;
        const local=page.value,source=local||p.own;
        const options=[...new Set([p.id,...g.memories.map(m=>m.id)])].map(id=>{
            const kind=g.memories.find(m=>m.id===id)?.kind;
            return [id,place(id)+(kind?' · '+remembered(kind):'')];
        });
        const where=choose(options,'把信藏在哪里',source?.id??p.id);
        const entry=linebox('seal','哪一刻让你想起了 TA？',source?.text);
        const choice=gift.pick(entry,false,local ? (local.manual?local.chosen:undefined) : p.own?.gift,
            local ? local.manual : !!p.own);
        const help=el('div','roam-writing');
        const save=()=>page.edit({text:entry.value,id:+where.value,manual:choice.manual(),chosen:choice.chosen()});
        entry.addEventListener('input',save);
        choice.strip.addEventListener('click',save);
        function redraw(){
            const mem=g.memories.find(m=>m.id===+where.value);
            const words=({boat:'Where do you think our boat went?',kite:'What could you see from our kite?',
                sprout:'What shall we call our flower?',duck:'Do you think the duck remembers us?',
                firefly:'What did those lights remind you of?',star:'Can you guess what I wished for?'})[mem?.kind]
                ||'I picked this spot because…';
            help.replaceChildren(button('hint',words,()=>{
                if(!entry.value){entry.value=words;choice.update();save();}
                entry.focus();
            }),el('small','',tr('点一句作开头，或自己写。明天走到这里，朋友才能读到。')));
        }
        where.onchange=()=>{redraw();save();};
        redraw();
        const controls=row();
        controls.classList.add('roam-mail-controls');
        if(p.own)controls.append(button('unseal',tr('收回'),async()=>{
            const current=revision();
            if(await page.save({type:'unseal',n:p.n},act)&&current===revision())show('promise');
        }));
        controls.append(gold('seal',tr('封好，明天拆'),async()=>{
            const text=entry.value.trim(),id=+where.value,current=revision();
            if(!text){entry.focus();return toast(tr('先写一句想留给朋友的话吧。'));}
            if(await page.save({type:'seal',id,n:p.n,text,gift:choice.chosen()},act)&&current===revision()){
                hide();toast(fill('信已藏在{place}，明天才能拆开。',{place:place(id)}).text);
            }
        }));
        const privacy=el('small','',tr('信与回应保存在本机服务，取消或到期删除。请勿填写私人信息。'));
        sheet.append(el('div','roam-mail-body',where,entry,choice.strip,choice.note,help,privacy),controls);
    }
    function visit(){
        const {g,seat,peer,me,zone,today,names}=get(),r=g.reunion,you=1-seat;
        if(!r)return;
        const echo=r.thread?giftWords(r.thread.gift,r.thread.way):echoOf(r.kind,seat),letter=r.letter;
        const at=byBook({...me,zone,activity:'walk'},letter?.id);
        const opened=r.opened[seat],met=r.met[seat];
        const elapsed=today-r.day;
        const board=r.route?.gift?gift.trail(r,seat,peer):undefined;
        const head=el('div','roam-diary',el('b','',place(r.id)+' · '+tr(r.met[you]?'朋友已来过':'你可以先探索')));
        if(r.kind)head.append(el('small','',tr(elapsed?'那天':'昨天')+' · '+tr(r.host===seat?'你先发现了它':'是朋友喊你过去的')+' · '+remembered(r.kind)));
        if(r.answers[you])head.append(print(tr(names[you])+'　'+r.answers[you],'roam-letter'));
        sheet.append(head);
        if(!r.route)gift.footprint(r);
        const sameStop=!met&&!opened&&letter?.id===r.id;
        if(letter){
            if(opened)sheet.append(print('“'+letter.text+'”','roam-letter'),el('small','',tr(names[you])+' · '+place(letter.id)+(letter.kind?' · '+remembered(letter.kind):'')+(letter.gift?' · '+tr(gifts[letter.gift][0]):'')));
            else sheet.append(row(at?gold('open-letter',tr('亲手拆开')+' · '+place(letter.id),()=>run({type:'open'},'visit')):placeButton('seek-letter',letter.id,sameStop?'赴约找信':'去找信')));
        }
        if(!met&&!sameStop)sheet.append(row(placeButton('to-date',r.id,'去赴约')));
        if(met||opened)sheet.append(row(button('reply',tr(r.answers[seat]?'我的回应':'给 TA 留个回应'),()=>show('reply')),peer?button('talk-now',tr('聊聊'),()=>show('chat')):''));
        if(!met||r.route?.gift)return board;
        if(!echo&&!r.request){sheet.append(print(tr('你们来到了约好的地方。发现什么有趣的事，就招呼对方吧。')));return;}
        const story=echoOf(r.kind,r.route?.from);
        if(echo)sheet.append(print(tr(elapsed?echo.clue.replaceAll('昨天','那天'):echo.clue),'roam-thought'));
        if(peer&&echo){
            const speak=k=>pair('memory-'+k,k==='after'?story.after:echo[k],()=>run({type:'remember',key:k}));
            sheet.append(el('div','roam-questions',speak('detail'),speak('question')));
            if(r.finish&&!elapsed)sheet.append(row(speak('after')));
        }
        if(r.route){
            sheet.append(print(story.why));
            if(!r.finish)sheet.append(row(placeButton('trail',r.route.id,'去探索')));
            else sheet.append(row(gold('date-again',tr('再约一次'),()=>show('promise'))));
            return;
        }
        const gloss=([en,zh])=>{
            const meaning=tr(zh);
            return meaning===en?'':el('small','',meaning);
        };
        const q=r.request;
        if(q){
            const other=q.gift?giftWords(q.gift,q.way):echoOf(r.kind,q.from);
            sheet.append(el('div','roam-diary',el('b','',(q.from===seat?tr('我的想法'):fill('{name}的想法',{name:names[you]}).text)+' · '+place(q.id)+(q.gift?' · '+threadName(q):'')),print(other.invite[0]),gloss(other.invite)));
            const no=button('pass-trail',tr(q.from===seat?'撤回':'再想想'),()=>run({type:'decide',yes:false,n:q.n}));
            if(q.from===seat){sheet.append(row(tr('等朋友一起决定'),no));return;}
            sheet.append(row(peer?gold('agree-trail',tr('一起走这条路'),()=>run({type:'decide',yes:true,n:q.n},'visit')):tr('等见面再一起决定'),no));
        }
        if(!echo||!r.paths?.length||g.job)return;
        const pick=choose(r.paths.map(id=>[id,place(id)]),'提议走哪条路',r.paths[seat%r.paths.length]);
        sheet.append(print(echo.invite[0]),gloss(echo.invite),row(pick,gold('suggest',tr(q?'提议另一条路':'约 TA 去看看'),()=>run({type:'suggest',id:+pick.value,version:r.version},'visit'))));
    }
    function reply(){
        const {g,seat}=get(),r=g.reunion,page=writing.reply;
        if(!r||!page)return;
        const local=page.value;
        const field=linebox('reply',get().today===r.day?'想怎样回答昨天的 TA？':'想给 TA 留下什么回应？',
            local?.text??r.answers[seat]);
        const note=r.letter?.text||r.answers[1-seat];
        const body=el('div','roam-mail-body');
        if(note)body.append(print(note,'roam-letter'));
        const choice=r.letter?.gift&&!r.route ?
            gift.pick(field,true,local ? (local.manual?local.chosen:undefined) : r.thread?.way,
                local ? local.manual : !!r.answers[seat]) : null;
        const save=()=>page.edit({text:field.value,manual:choice?.manual(),chosen:choice?.chosen()});
        field.addEventListener('input',save);
        body.append(field);
        if(choice){
            choice.strip.addEventListener('click',save);
            choice.hint.addEventListener('click',save);
            body.append(choice.strip,choice.note,choice.hint);
        }
        const submit=gold('answer-letter',tr('留在约定里'),async()=>{
            const current=revision(),text=field.value.trim();
            if(!text){field.focus();return toast(tr('写一句想对朋友说的话吧。'));}
            if(await page.save({type:'reply',text,way:choice?.chosen()},act)&&current===revision())show('visit');
        });
        body.append(el('small','',tr(r.route?'你们已选好路，改写回应不改变现场。':'先到也能留下回应。再次保存会替换上一句。')));
        const controls=row(submit);
        controls.classList.add('roam-mail-controls');
        sheet.append(body,controls);
    }
    return {cards,show(mode){
        if(mode==='promise'||mode==='counter')plan(mode==='counter');
        if(mode==='write')write();
        if(mode==='visit')return visit();
        if(mode==='reply')reply();
        if(mode==='cancel-date'){
            const p=get().g.plan;
            sheet.append(print(tr('取消后，两人明天的信都会一起删除。')),
                row(gold('keep-date',tr('保留约定'),back),button('remove-date',tr('取消并删信'),()=>run({type:'drop',n:p.n}),'roam-danger')));
        }
    }};
}
