import {button,el} from './primitives.js';
import {createCloseButton} from '../../ui/controls.js';
import {islands} from '../../tide_tales_core.js';
import {tideLines,tideNames} from '../../tide_core.js';
import {moments} from '../../tide_moment_tales_core.js';
import {notebook,marks} from './view_tide_moments.js';
import {tideScenery} from './tide_scenery.js';

function tap(id,label,fn,cls='secondary',pressed){
    const b=button(label,fn,'tp-btn '+(pressed===undefined||cls==='tp-pin'?cls:'tp-option'));
    b.dataset.tide=id;
    if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
    return b;
}
const text=(cls,t)=>{const n=el('span',cls);n.textContent=t;return n;};
const row=(...nodes)=>el('div','tp-row',nodes);
const tip=t=>el('div','tp-tip',t);
const big=t=>el('b','tp-title',t);
const group=(...nodes)=>el('div','tp-section',nodes);
const phrase=l=>[text('tp-en',l.en),l.zh&&text('tp-zh',l.zh)];
const place=(i,p)=>i.places[p].zh;
const feedback=(g)=>g.chat.filter(l=>l.from!==g.seat).at(-1);
function gallery(c,seat,brief=false){
    const i=islands[c.island],tale=moments[c.island];
    const our=c.gifts[seat],theirs=c.gifts[1-seat];
    const one=(gift,who)=>el('div','tp-signature',
        el('strong','',who+'记住了'+place(i,gift.place)+'的'+i.clues[gift.side][gift.memory].title),
        phrase(i.notes[gift.note]),
        !brief&&tale.beats[gift.beat]&&tip('当时说过「'+tale.beats[gift.beat].zh+'」'),
        !brief&&gift.explained&&tip('想这样帮，因为「'+i.plans[c.choice].why.zh+'」'),
        tale.visits[gift.wish]&&el('div','tm-letter',phrase(tale.visits[gift.wish])));
    return el('section','tp-card',el('div','tp-meta','第 '+c.round+' 航　·　'+i.name+'　/　'+i.plans[c.choice].title),
        !brief&&tideScenery({island:c.island,side:our.side,found:[],position:our.place,other:theirs.place,ending:true,choice:c.choice,stamp:theirs.note}),
        el('p','',i.plans[c.choice].end),!brief&&c.moment&&marks(c.island,c.moment),one(theirs,'同伴'),one(our,'我'),
        !brief&&tip('那天，我找到'+i.clues[our.side][our.clue].title+'，你找到了'+i.clues[theirs.side][theirs.clue].title+'。'));
}
function mapScene(g,play){
    const {side,me,peer,island,stage}=g;
    const i=islands[island],ending=['post','peek','book'].includes(stage);
    const art=el('div','tp-art',tideScenery({island,side,found:me.found,position:me.pos,other:peer.pos,
        ending,choice:me.idea??0,stamp:me.note??0}));
    const find=stage==='hunt';
    const location=peer.pos<0?'同伴在岸边':'同伴在'+place(i,peer.pos);
    art.append(el('div','tp-shore',tideNames[side]+'　·　'+location));
    if(find)i.places.forEach((loc,k)=>{
        const seen=me.found.some(p=>p.place===k);
        const b=tap('visit-'+k,(seen?'◆ ':'')+loc.zh,()=>play('visit',k),'tp-pin',me.pos===k);
        b.title=loc.en;b.classList.toggle('seen',seen);
        b.style.left=[16.11,50,83.89][k]+'%';
        b.style.top=(k===1?44.85:63.92)+'%';
        art.append(b);
    });
    return art;
}
function tasks(g,play,open,toggle){
    const {me,peer,side,stage}=g,i=islands[g.island];
    const say=tideLines(g),tale=moments[g.island];
    const act=(type,val,label,primary=false,pressed)=>tap(type+'-'+val,label,()=>play(type,val),primary?'primary':'secondary',pressed);
    const send=(k,primary=false)=>tap('say-'+k,phrase(say[k]),()=>play('say',k),primary?'primary':'secondary');
    const actions=group();
    if(stage==='hunt'){
        notebook(g,actions,{act,play,tap,send,say,open,toggle,row});
    }else if(stage==='plan'){
        const sharedMoment=me.found.find(f=>f.place===me.mine);
        actions.append(el('div','tm-news',big('同一刻！'),marks(g.island,sharedMoment)),
            tip(place(i,me.mine)+'的'+i.clues[side][sharedMoment.clue].title+'和'+place(i,me.theirs)+'的'+i.clues[1-side][peer.shared.find(f=>f.place===me.theirs).clue].title+'对上了。'),
            el('div','tm-inquiry',tip('只有我看到 · 点英文告诉同伴'),send('noticed')));
        if(peer.beat!==null)actions.append(tip('同伴注意到　'+tale.beats[peer.beat].zh));
        actions.append(big('怎么帮'+i.guest+'？'),
            tip(me.idea!==null&&peer.idea!==null&&me.idea!==peer.idea?'想法不同，听听理由。可以换主意。':'各提一个办法，商量好再一起动手。'));
        const shared=me.idea!==null&&me.idea===peer.idea;
        actions.append(row(i.plans.map((pl,k)=>{
            const labels=[me.idea===k?'我':'',peer.idea===k?'同伴':''].filter(Boolean).join('和');
            const b=act('choose',k,[el('strong','',pl.title+(labels?' · '+labels:'')),text('tp-zh',pl.say.en)],false,me.idea===k);
            b.disabled=me.worked||me.idea===k;return b;
        })));
        if(me.idea!==null)actions.append(row(send('because')));
        if(shared){
            const jobs=i.jobs[me.idea];
            actions.append(tip('你来'+jobs[side]+'，同伴'+(peer.worked?'已经完成了':'来')+jobs[1-side]+'。'),
                me.worked?row('等同伴一起',act('undo',0,'我想改改')):act('work',me.idea,jobs[side],true));
        }
    }else if(stage==='post'){
        actions.append(el('p','tp-end',i.plans[me.idea].end));
        if(me.sealed)actions.append(big('已封好，等对方投递'),tip('明信片还没打开。'),act('unseal',0,'换一张'));
        else{
            actions.append(big('挑一刻，悄悄寄给对方'),row(me.found.map(({place:k,clue})=>
                act('favorite',k,i.clues[side][clue].title,false,me.favorite===k))),
            row(i.notes.map((l,k)=>act('note',k,phrase(l),false,me.note===k))));
            actions.append(tip('再藏一个下次的约定？可跳过，再点取消。'),
                row(tale.visits.map((v,k)=>act('wish',me.wish===k?-1:k,phrase(v),false,me.wish===k))));
            const b=act('seal',0,peer.sealed?'对方已寄出 · 我也寄出':'封好明信片',true);
            b.disabled=me.note===null||me.favorite===null;
            actions.append(b);
        }
    }else if(stage==='peek'&&!g.card){
        actions.append(big('对方最想记住哪儿？'),tip('猜猜同伴选了哪个地方，猜错也能拆。'),
            row(i.places.map((loc,k)=>act('open',k,loc.zh))),act('open',-1,'直接拆信',true));
    }else if(g.card){
        const gift=g.card.gifts[1-g.seat],correct=me.guess===gift.place;
        actions.append(big(me.guess===-1?'对方寄来的回忆':correct?'你猜中了！':'原来是'+place(i,gift.place)+'！'));
        if(stage==='book'){
            const other=peer.next,maybe=other!==null;
            const dest=k=>act('invite',k,islands[k].name,maybe&&other===k,me.next===k);
            if(tale.visits[gift.wish])actions.append(el('div','tm-inquiry',tip('同伴想约你'),phrase(tale.visits[gift.wish])));
            actions.append(tip((maybe?'同伴约你去'+islands[other].name+'。':'')+(me.next===null?'下一站换岸。选同一座岛才出发。':'我提议去'+islands[me.next].name+'。')),
                el('div','tp-routes',islands.map((_,k)=>dest(k))),me.next===null?'':act('cancel',0,'收回提议'));
        }else actions.append(tip('已经收进邮册，等对方也拆开吧。'));
        actions.append(gallery(g.card,g.seat,true));
    }
    return actions;
}
export function createTideView(page,cb){
    let m,sheet='',boardKey='',mapKey='',stepKey='',roomKey='',busy=false,roomCode='',draft='',cardIndex=0;
    let panelFocus='',journal=false;
    const header=el('div','tp-head'),body=el('div','tp-body modal-body'),rail=el('div','tp-talk');
    const map=el('div','tp-map'),board=el('div','tp-board'),status=el('div','tp-status');
    const sheetEl=el('section','tp-sheet'),screen=el('div','tp-screen',header,status,body,rail,sheetEl);
    page.replaceChildren(screen);
    const name=page.getAttribute('aria-label');
    page.setAttribute('aria-label','潮汐邮局');
    const open=k=>{
        panelFocus=document.activeElement?.dataset?.tide||'';
        sheet=k;cardIndex=0;paintSheet(true);
    };
    function dismiss(){
        sheet='';sheetEl.hidden=true;sheetEl.replaceChildren();
        for(const node of [header,body,rail])node.inert=false;
        Array.from(page.querySelectorAll('[data-tide]')).find(n=>n.dataset.tide===panelFocus)?.focus({preventScroll:true});
    }
    const act=(id,label,cls='secondary')=>tap(id,label,()=>cb.call(id),cls);
    function welcome(){
        const r=m.room,k=r?.status;
        const wrap=el('div','tp-lobby',el('div','tp-land',tideScenery({island:0,side:r?.seat??0,found:[],position:-1,other:-1,ending:false,choice:0,stamp:0})));
        if(m.resuming){wrap.append(big('正在找回上次的船…'),act('poll','重新连接'));return wrap;}
        if(!r){
            const input=el('input','tp-code');
            input.setAttribute('aria-label','同伴的六位房码');input.inputMode='numeric';input.placeholder='同伴的六位房码';
            input.maxLength=6;input.value=roomCode;input.autocomplete='off';
            const join=tap('join','加入',()=>cb.call('join',{code:roomCode}),'primary');
            const edit=()=>{roomCode=input.value.replace(/\D/g,'').slice(0,6);input.value=roomCode;join.disabled=roomCode.length!==6;};
            input.oninput=edit;edit();
            input.onkeydown=e=>{if(e.key==='Enter')join.click();};
            wrap.append(big('隔着海，你能帮我找到它吗？'),tip('两人各用一部手机，来同一个联机服务。你看朝阳，我看晚霞，把发现寄给彼此。'),
                act('create','开一间双人邮局','primary'),row(input,join),
                tip('只和认识的朋友分享房码。房主同意后出发。'),tap('back','回星愿地图',cb.back,'tp-link'));
        }else if(k==='waiting'){
            wrap.append(big('把这串房码告诉朋友'),el('strong','tp-number',r.code),
                tip('让同伴也打开潮汐邮局，输入六位数字。等你确认后一起走。'),act('leave','取消邀请'));
        }else if(k==='confirm'){
            const host=r.seat===0;
            wrap.append(big(host?'同伴到了，要一起出海吗？':'已经敲门，等房主同意'),tip('先和朋友核对房码　'+r.code),
                host?row(act('decline','这次先不了'),act('accept','一起出发','primary')):act('leave','取消加入'));
        }
        return wrap;
    }
    function speak(k,l,mode='secondary'){
        return tap('say-'+k,phrase(l),()=>cb.play('say',k),mode);
    }
    function chat(g){
        const lines=tideLines(g);
        const last=feedback(g),own=g.chat.filter(l=>l.from===g.seat).at(-1);
        let heard=rail.firstElementChild;
        const changed=!heard||heard.dataset.message!==String(last?.n??0);
        if(changed){
            const line=last?text('tp-en',last.en):null;
            heard=el('div','tp-inbox',
            last?el('div','tp-bubble',line,last.zh&&text('tp-zh',last.zh)):tip('还没收到消息。先开口问问吧！'),
            last&&tap('listen','听',()=>cb.listen(last.en),'tp-play'),
            tap('chat','聊聊',()=>open('chat'),'tp-chatbtn'));
            heard.setAttribute('aria-live','polite');
            heard.dataset.message=String(last?.n??0);
            rail.replaceChildren(heard);
            cb.read(line,last);
        }
        let options={hunt:['ask',lines.probe?'probe':'help','why'],plan:['curious','why','together'],post:['part','secret','fun'],
            peek:['part','secret','thanks'],book:['tomorrow','yes','later']}[g.stage];
        if(g.stage==='hunt'&&journal)options=[lines.suggest?'suggest':'ask',lines.argue?'argue':'help','why'];
        options=options.filter(k=>lines[k]);
        if(g.stage==='book'&&last?.kind==='memory')options=['kept','tomorrow','yes'].filter(k=>lines[k]);
        if(g.stage==='hunt'&&last?.kind==='where')options=['here','where','ask'].filter(k=>lines[k]);
        const quick=row(options.map(k=>speak(k,lines[k])));
        quick.classList.add('tp-quick');
        const lastMine=el('div','tp-mine',own?text('','我　'+own.en):tip('点英文短句发给同伴，也可点「聊聊」打字。'));
        while(rail.lastElementChild!==heard)rail.lastElementChild.remove();
        rail.append(lastMine,quick);
    }
    function paintSheet(initial){
        if(!sheet){sheetEl.hidden=true;return;}
        for(const node of [header,body,rail])node.inert=true;
        const g=m.room?.game;
        const title=sheet==='album'?'我们的邮册':sheet==='chat'?'和同伴聊聊':'暂别或离开';
        if(initial){
            sheetEl.hidden=false;
            const x=createCloseButton(dismiss,'收起'+title);
            sheetEl.replaceChildren(el('div','tp-head',big(title),x),el('div','tp-pane'));
            x.focus({preventScroll:true});
        }
        const pane=sheetEl.querySelector('.tp-pane');
        if(sheet==='leave'){
            pane.replaceChildren(big('只在这部手机上歇一歇？'),tip('暂离后，在原标签页打开潮汐邮局就能接着玩。两边都离开 20 分钟后房间会关闭。'),
                tap('pause','暂离，回星愿地图',cb.back,'primary'),tip('结束后双方都会离开。收进邮册的明信片仍在本机，信件以外的对话不保存。'),
                tap('leave','结束这次同行',async()=>{if(await cb.call('leave'))dismiss();}),'',tap('stay','接着玩',dismiss,'tp-link'));
        }else if(sheet==='album'){
            if(!m.deck.length){
                pane.replaceChildren(big('等你们寄出第一封信'),tip('两人一起帮助岛上的伙伴，拆开明信片后就会收在这里。只保存在这台设备的当前角色下。'));return;
            }
            const c=m.deck[cardIndex];
            const move=n=>{cardIndex=(cardIndex+n+m.deck.length)%m.deck.length;paintSheet(false);pane.scrollTop=0;};
            pane.replaceChildren(row(tap('newer','较新',()=>move(-1)),tip((cardIndex+1)+' / '+m.deck.length),tap('older','较早',()=>move(1))),
                gallery(c,c.seat),tip('本机邮册　·　'+new Date(c.time).toLocaleDateString('zh-CN')+'　·　保留最近 36 张'));
        }else if(sheet==='chat'&&g){
            if(initial){
                const input=el('input','tp-write');
                input.setAttribute('aria-label','给对方写一句');input.maxLength=96;input.placeholder='写一句话…';
                input.autocomplete='off';input.value=draft;
                const send=tap('text','发送',async()=>{
                    const value=input.value.trim();
                    if(value&&await cb.play('text',value)&&input.value.trim()===value){draft='';input.value='';dismiss();}
                },'primary');
                input.oninput=()=>{draft=input.value;send.disabled=!draft.trim();};input.oninput();
                input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')send.click();};
                const history=el('div','tp-log');
                pane.replaceChildren(history,tip('仅发到本房间。不要发送真实姓名、联系方式或密码。'),
                    row(input,send),el('div','tp-phrases'));
            }
            const log=pane.querySelector('.tp-log'),tips=pane.querySelector('.tp-phrases');
            const last=g.chat.at(-1)?.n??0;
            if(String(last)!==log.dataset.last){
                log.dataset.last=last;
                log.replaceChildren(...g.chat.map(l=>el('div',l.from===g.seat?'tp-own':'tp-them',
                    el('small','',l.from===g.seat?'我':'同伴'),phrase(l))));
                log.scrollTop=log.scrollHeight;
            }
            const list=Object.entries(tideLines(g));
            tips.replaceChildren(...list.map(([k,l])=>tap('chat-'+k,phrase(l),async()=>{
                if(await cb.play('say',k))dismiss();
            })));
        }
    }
    function show(next){
        m=next;
        const {room:r,failed,alert,warning}=m,g=r?.game;
        const stateKey=r?.status||'home';
        if(roomKey!==stateKey){
            roomKey=stateKey;dismiss();draft='';roomCode='';boardKey=mapKey=stepKey='';
        }
        if(!g&&sheet==='chat')dismiss();
        if(g?.stage!=='hunt')journal=false;
        const sea=g&&islands[g.island];
        screen.dataset.side=String(g?.side??0);screen.dataset.stage=g?.stage||stateKey;
        const away=r&&['playing','confirm'].includes(stateKey)&&!r.online;
        const note=alert||warning||(away?'同伴暂时离线，回来后可以接着玩。':'');
        status.hidden=!note;status.textContent=note;
        if(failed&&r)status.append(act('poll','重连','tp-link'));
        const title=g?g.round+' · '+sea.name:'潮汐邮局';
        const who=g?(failed?'重连中':away?'等同伴':'已连线'):'两岸来信';
        header.replaceChildren(g?tap('rest',who,()=>open('leave'),'tp-online'):el('span','tp-online',who),
            el('h2','',title),tap('album','邮册 '+m.deck.length,()=>open('album'),'tp-link'),createCloseButton(cb.close,'暂离潮汐邮局'));
        rail.hidden=!g;
        if(!g){
            cb.read(null,null);
            rail.replaceChildren();
            board.replaceChildren();
            map.replaceChildren();
            body.replaceChildren(welcome());
        }
        else{
            if(!map.isConnected)body.replaceChildren(map,board);
            const {stage,round,peer,me}=g;
            const key=round+stage+(journal?'journal':'');
            screen.dataset.journal=String(journal);
            map.hidden=journal;
            const scene=JSON.stringify([round,stage,me.found,me.pos,peer.pos,me.idea,me.note]);
            if(mapKey!==scene){
                mapKey=scene;
                map.replaceChildren(mapScene(g,cb.play),
                    el('div','tp-quest',el('b','',sea.guest),text('',sea.intro)));
            }
            const detail=JSON.stringify([key,me,peer,g.miss]);
            if(boardKey!==detail){
                boardKey=detail;
                board.replaceChildren(tasks(g,cb.play,journal,()=>{journal=!journal;show(m);}));
            }
            if(stepKey!==key){
                stepKey=key;body.scrollTop=board.scrollTop=0;
            }
            chat(g);
        }
        page.setAttribute('aria-label','潮汐邮局 · '+title);
        paintSheet(false);
    }
    const escape=e=>{if(sheet&&e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss();}};
    screen.addEventListener('keydown',escape,true);
    screen.addEventListener('click',e=>{
        if(busy&&e.target.closest('[data-tide]')){e.preventDefault();e.stopPropagation();}
    },true);
    return {show,busy(v){busy=v;screen.setAttribute('aria-busy',String(v));},
        dispose(){page.setAttribute('aria-label',name);screen.remove();}};
}
