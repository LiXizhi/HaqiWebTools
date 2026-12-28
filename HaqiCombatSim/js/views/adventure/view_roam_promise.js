import {giftViews} from './view_roam_gift.js';
import {gifts,threadLabel} from '../../roam_gift_core.js';
import {giftWords} from '../../roam_gift_words_core.js';
import {roamPlaces} from '../../roam_places_core.js';
import {echoOf} from '../../roam_echo_core.js';
import {slots,byBook} from '../../roam_promise_core.js';

const place=id=>roamPlaces[id]?.name||'约定地点';
function when(d){
    const date=new Date(d.day*86400000);
    return (date.getUTCMonth()+1)+'月'+date.getUTCDate()+'日 '+slots[d.slot][0];
}
const remembered=kind=>echoOf(kind,0)?.noun;
export function promiseViews({el,row,button,sheet,get,show,hide,act,trip,toast,openMap,bookAction}){
    const gold=(key,text,fn)=>button(key,text,fn,'gold');
    const print=(s,cls='')=>el('p',cls,s);
    const pair=(name,text,fn)=>button(name,el('span','',text[0],el('small','',text[1])),fn);
    const run=async(a,mode)=>{if(await act(a)){if(mode)show(mode);else hide();}};
    const gift=giftViews({el,row,button,sheet,show,run,print,pair,placeButton,get});
    function choose(options,key,initial){
        const field=el('select','roam-choice');
        field.setAttribute('aria-label',key);field.dataset.choice=key;
        for(const [value,title] of options)field.append(new Option(title,value));
        if(options.some(([value])=>String(value)===String(initial)))field.value=initial;
        return field;
    }
    function linebox(name,placeholder,text=''){
        const input=el('textarea','roam-ink');
        input.dataset.ink=name;input.setAttribute('aria-label',placeholder);
        input.rows=2;input.maxLength=96;input.placeholder=placeholder;input.value=text;
        return input;
    }
    function placeButton(key,id,label){
        const dest=roamPlaces[id],same=get().zone===dest.zone;
        return gold(key,(same?label:'打开地图')+' · '+place(id),()=>{if(same)trip(dest);else{hide();openMap();}});
    }
    function cards(container,bookmarks){
        if(!bookmarks.length)return;
        const stack=el('div','roam-bookings');
        for(const d of bookmarks){
            const {pass}=d;
            if(d.unavailable){stack.append(button('retry-dates','约定暂时无法读取 · 重试',()=>bookAction('refresh',pass)));continue;}
            const friend=get()?.names?.[1-d.seat]||(d.seat?'橘子':'薄荷');
            const note=d.ready?(d.arrived[1-d.seat]?'朋友来过了':'先到也能去看看'):(d.sealed?'你的信已封好':'明天再打开私聊');
            const title=el('strong','',friend+' · '+place(d.id)+(d.kind?'的'+remembered(d.kind):''));
            const block=el('div','roam-diary',title,el('small','',when(d)+' · '+note));
            const controls=row();
            const remove=button('forget-date','取消约定',()=>{
                controls.replaceChildren(button('keep-date','保留',()=>cardsAgain()),gold('confirm-forget','取消并删信',()=>bookAction('forget',pass)));
            });
            function cardsAgain(){
                controls.replaceChildren(remove);
                if(d.ready)controls.append(gold('arrive','赴约',()=>bookAction('arrive',pass)));
            }
            cardsAgain();block.append(controls);stack.append(block);
        }
        container.append(stack,el('small','','赴约后才共享位置。保留到约定日后的第二天。'));
    }
    function plan(edit=false){
        const {g,seat,today}=get(),p=g.plan;
        if(!p||edit){
            const memories=[...g.memories].reverse().map(m=>[m.id,place(m.id)+' · '+remembered(m.kind)]);
            const options=[...memories,...[0,1,2,7,10,12,13].filter(id=>!memories.some(([x])=>id===x)).map(id=>[id,place(id)])];
            const where=choose(options,'约在哪里',p?.id),slot=choose(Object.entries(slots).map(([v,[name]])=>[v,name]),'约在什么时候',p?.slot||'evening');
            sheet.append(print('明天想回到哪一刻？','roam-eyebrow'),where,row(slot, gold('offer',edit?'提议换个约法':'邀请明天再见',()=>run({type:'offer',n:p?.n,id:+where.value,slot:slot.value}))),
                el('small','','按北京时间约一个时段，全天都能来。双方同意后，用原设备和角色从私聊赴约。'));
            return;
        }
        const date=el('div','roam-diary',el('b','',when(p)+' · '+place(p.id)));
        if(p.kind)date.append(el('small','','还记得一起帮过的'+remembered(p.kind)+'吗？'));
        sheet.append(date);
        if(!p.yes){
            if(p.from===seat)sheet.append(row('等朋友回应',button('withdraw','先撤回',()=>run({type:'drop',n:p.n}))));
            else sheet.append(row(gold('keep','I’ll be there! 约好了',()=>run({type:'keep',n:p.n},'promise')),
                button('counter','换个时间',()=>show('counter')),button('decline-date','改天',()=>run({type:'drop',n:p.n}))));
            sheet.append(el('small','','同意后，双方都能为明天留一封信。'));
        }else{
            sheet.append(print(p.sealed[1-seat]?'朋友也留了一封信。':'明天回到私聊，点「赴约」就能再见。'));
            const ops=row(button('cancel-date','取消约定',()=>show('cancel-date')));
            if(today<p.day)ops.append(gold('write',p.own?'看看我的信':'给明天的 TA 留信',()=>show('write')));
            sheet.append(ops,el('small','','只在原浏览器和角色可找回。清除网站数据后无法恢复。'));
        }
    }
    function write(){
        const {g,seat}=get(),p=g.plan;
        if(!p?.yes)return;
        const options=[...new Set([p.id,...g.memories.map(m=>m.id)])].map(id=>{
            const kind=g.memories.find(m=>m.id===id)?.kind;
            return [id,place(id)+(kind?' · '+remembered(kind):'')];
        });
        const where=choose(options,'把信藏在哪里',p.own?.id??p.id);
        const entry=linebox('seal','哪一刻让你想起了 TA？',p.own?.text);
        const help=el('div','roam-writing'),choice=gift.pick(entry,false,p.own?.gift,!!p.own);
        function redraw(){
            const mem=g.memories.find(m=>m.id===+where.value),detail=echoOf(mem?.kind,seat);
            const seed=detail?'Remember our '+detail.noun+'?':'I picked this spot because…';
            const words=detail?({boat:'Where do you think our boat went?',kite:'What could you see from our kite?',sprout:'What shall we call our flower?',duck:'Do you think the duck remembers us?',firefly:'What did those lights remind you of?',star:'Can you guess what I wished for?'})[mem.kind]:seed;
            help.replaceChildren(button('hint',words,()=>{if(!entry.value)entry.value=words;choice.update();entry.focus();}),el('small','','点一句作开头，或自己写。明天走到这里，朋友才能读到。'));
        }
        where.onchange=redraw;redraw();
        const controls=row();
        if(p.own)controls.append(button('unseal','收回',()=>run({type:'unseal',n:p.n},'promise')));
        controls.append(gold('seal','封好，明天拆',async()=>{
            const text=entry.value.trim();if(!text)return toast('先写一句想留给朋友的话吧。');
            if(await act({type:'seal',id:+where.value,n:p.n,text,gift:choice.chosen()})){hide();toast('信已藏在'+place(+where.value)+'，明天才能拆开。');}
        }));
        sheet.append(where,entry,choice.strip,choice.note,help,controls,el('small','','信与回应保存在本机服务，取消或到期删除。请勿填写私人信息。'));
    }
    function visit(){
        const {g,seat,peer,me,zone,today,names}=get(),r=g.reunion,you=1-seat;
        if(!r)return;
        const echo=r.thread?giftWords(r.thread.gift,r.thread.way):echoOf(r.kind,seat),letter=r.letter;
        const at=byBook({...me,zone,activity:'walk'},letter?.id);
        const opened=r.opened[seat],met=r.met[seat];
        const elapsed=today-r.day;
        if(r.route?.gift)gift.trail(r,seat,peer);
        const head=el('div','roam-diary',el('b','',place(r.id)+' · '+(r.met[you]?'朋友已来过':'你可以先探索')));
        if(r.kind)head.append(el('small','',(elapsed?'那天':'昨天')+(r.host===seat?'你先发现了':'朋友喊你去帮')+remembered(r.kind)+'。'));
        if(r.answers[you])head.append(print(names[you]+'　'+r.answers[you],'roam-letter'));
        sheet.append(head);
        if(!r.route)gift.footprint(r);
        if(letter){
            if(opened)sheet.append(print('“'+letter.text+'”','roam-letter'),el('small','',names[you]+' 留在'+place(letter.id)+(letter.kind?' · '+remembered(letter.kind):'')+(letter.gift?' · 藏着'+gifts[letter.gift][0]:'')));
            else sheet.append(row(at?gold('open-letter','亲手拆开 · '+place(letter.id),()=>run({type:'open'},'visit')):placeButton('seek-letter',letter.id,'去找信')));
        }
        if(!met)sheet.append(row(placeButton('to-date',r.id,'去赴约')));
        if(met||opened)sheet.append(row(button('reply',r.answers[seat]?'我的回应':'给 TA 留个回应',()=>show('reply')),peer?button('talk-now','聊聊',()=>show('chat')):''));
        if(!met||r.route?.gift)return;
        if(!echo&&!r.request){sheet.append(print('你们来到了约好的地方。发现什么有趣的事，就招呼对方吧。'));return;}
        const story=echoOf(r.kind,r.route?.from);
        if(echo)sheet.append(print(elapsed?echo.clue.replaceAll('昨天','那天'):echo.clue,'roam-thought'));
        if(peer&&echo){
            const speak=k=>pair('memory-'+k,k==='after'?story.after:echo[k],()=>run({type:'remember',key:k}));
            sheet.append(el('div','roam-questions',speak('detail'),speak('question')));
            if(r.finish&&!elapsed)sheet.append(row(speak('after')));
        }
        if(r.route){
            sheet.append(print(story.why));
            if(!r.finish)sheet.append(row(placeButton('trail',r.route.id,'去探索')));
            else sheet.append(row(gold('date-again','再约一次',()=>show('promise'))));
            return;
        }
        const q=r.request;
        if(q){
            const other=q.gift?giftWords(q.gift,q.way):echoOf(r.kind,q.from);
            sheet.append(el('div','roam-diary',el('b','',(q.from===seat?'我的想法':names[you]+'的想法')+' · '+place(q.id)+(q.gift?' · '+threadLabel(q):'')),print(other.invite[0]),el('small','',other.invite[1])));
            const no=button('pass-trail',q.from===seat?'撤回':'再想想',()=>run({type:'decide',yes:false,n:q.n}));
            if(q.from===seat){sheet.append(row('等朋友一起决定',no));return;}
            sheet.append(row(peer?gold('agree-trail','一起走这条路',()=>run({type:'decide',yes:true,n:q.n},'visit')):'等见面再一起决定',no));
        }
        if(!echo||!r.paths?.length||g.job)return;
        const pick=choose(r.paths.map(id=>[id,place(id)]),'提议走哪条路',r.paths[seat%r.paths.length]);
        sheet.append(print(echo.invite[0]),el('small','',echo.invite[1]),row(pick,gold('suggest',q?'提议另一条路':'约 TA 去看看',()=>run({type:'suggest',id:+pick.value,version:r.version},'visit'))));
    }
    function reply(){
        const {g,seat}=get(),r=g.reunion;
        if(!r)return;
        const field=linebox('reply',get().today===r.day?'想怎样回答昨天的 TA？':'想给 TA 留下什么回应？',r.answers[seat]);
        const note=r.letter?.text||r.answers[1-seat];
        if(note)sheet.append(print(note,'roam-letter'));
        const choice=r.letter?.gift&&!r.route?gift.pick(field,true,r.thread?.way,!!r.answers[seat]):null;
        sheet.append(field);
        if(choice)sheet.append(choice.strip,choice.note,choice.hint);
        sheet.append(el('small','',r.route?'你们已选好路，改写回应不改变现场。':'先到也能留下回应。再次保存会替换上一句。'),row(
            gold('answer-letter','留在约定里',()=>field.value.trim()?run({type:'reply',text:field.value,way:choice?.chosen()},'visit'):toast('写一句想对朋友说的话吧。'))));
    }
    return {cards,show(mode){
        if(mode==='promise'||mode==='counter')plan(mode==='counter');
        if(mode==='write')write();
        if(mode==='visit')visit();
        if(mode==='reply')reply();
        if(mode==='cancel-date'){
            const p=get().g.plan;
            sheet.append(print('取消后，两人明天的信都会一起删除。'),row(button('keep-date','保留约定',hide),gold('remove-date','取消并删信',()=>run({type:'drop',n:p.n}))));
        }
    }};
}
