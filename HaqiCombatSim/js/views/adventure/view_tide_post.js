import {button,el} from './primitives.js';
import {createCloseButton} from '../../ui/controls.js';
import {fill,tr} from '../../locale_runtime.js';
import {islands} from '../../tide_tales_core.js';
import {tideLines,tideNames} from '../../tide_core.js';
import {moments} from '../../tide_moment_tales_core.js';
import {notebook,marks,replies} from './view_tide_moments.js';
import {tideScenery} from './tide_scenery.js';

// A composition can finish with no ordinary input event. Re-evaluate the
// committed value on both confirmation and cancellation (including a draft).
function bindEntry(input,submit,edit){
    let composing=false;
    input.addEventListener('compositionstart',()=>{composing=true;submit.disabled=true;});
    input.addEventListener('compositionend',()=>{composing=false;edit();});
    input.addEventListener('input',e=>{
        if(composing||e.isComposing)submit.disabled=true;
        else edit();
    });
    input.addEventListener('keydown',e=>{
        if(e.key!=='Enter'||composing||e.isComposing||e.keyCode===229||e.repeat)return;
        e.preventDefault();
        submit.click();
    });
    edit();
}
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
function gallery(c,seat,brief=false,routes=null){
    const i=islands[c.island],tale=moments[c.island];
    const our=c.gifts[seat],theirs=c.gifts[1-seat];
    const one=(gift,who)=>el('div','tp-signature',
        el('strong','',fill('{who}记住了{place}的{memory}',{
            who,place:place(i,gift.place),memory:i.clues[gift.side][gift.memory].title
        }).text),
        phrase(i.notes[gift.note]),
        !brief&&tale.beats[gift.beat]&&tip(fill('当时说过「{line}」',{line:tale.beats[gift.beat].zh}).text),
        !brief&&gift.explained&&tip(fill('想这样帮，因为「{line}」',{line:i.plans[c.choice].why.zh}).text),
        tale.visits[gift.wish]&&(brief&&gift===theirs
            ?el('div','tm-inquiry',tip('同伴想约你'),phrase(tale.visits[gift.wish]))
            :el('div','tm-letter',phrase(tale.visits[gift.wish]))));
    return el('section',brief?'tp-card tp-homecoming':'tp-card',
        brief&&one(theirs,'同伴'),routes,
        el('div','tp-meta',fill('第 {round} 航　·　{island}　/　{plan}',{
        round:c.round,island:i.name,plan:i.plans[c.choice].title
    }).text),
        !brief&&tideScenery({island:c.island,side:our.side,found:[],position:our.place,other:theirs.place,ending:true,choice:c.choice,stamp:theirs.note}),
        el('p','',i.plans[c.choice].end),!brief&&c.moment&&marks(c.island,c.moment),!brief&&one(theirs,'同伴'),one(our,'我'),
        !brief&&tip(fill('那天，我找到{mine}，你找到了{theirs}。',{
            mine:i.clues[our.side][our.clue].title,theirs:i.clues[theirs.side][theirs.clue].title
        }).text));
}
function mapScene(g,visit){
    const {side,me,peer,island,stage}=g;
    const i=islands[island],ending=['post','peek','book'].includes(stage);
    const art=el('div','tp-art',tideScenery({island,side,found:me.found,position:me.pos,other:peer.pos,
        ending,choice:me.idea??0,stamp:me.note??0}));
    const find=stage==='hunt';
    const location=peer.pos<0?tr('同伴在岸边'):fill('同伴在{place}',{place:place(i,peer.pos)}).text;
    art.append(el('div','tp-shore',tr(tideNames[side])+' · '+location));
    if(find)i.places.forEach((loc,k)=>{
        const seen=me.found.some(p=>p.place===k);
        const b=tap('visit-'+k,loc.zh,()=>visit(k),'tp-pin',me.pos===k);
        b.title=loc.en;b.classList.toggle('seen',seen);
        if(seen)b.setAttribute('aria-label',fill('去过{place}',{place:loc.zh}).text);
        b.style.left=[16.11,50,83.89][k]+'%';
        b.style.top=(k===1?44.85:63.92)+'%';
        art.append(b);
    });
    return art;
}
function nextIsland(g,play,command){
    const mine=g.me.next,other=g.peer.next;
    const route=(island,k)=>{
        const invited=k===other;
        const b=tap('invite-'+k,island.name,()=>play(invited?'go':'invite',k),'secondary',k===mine);
        if(k===mine)b.disabled=true;
        if(invited){
            b.classList.add('tp-invited');
            b.setAttribute('aria-label',fill('同伴约你去{island}。',{island:island.name}).text);
        }
        return b;
    };
    const choices=el('div','tp-routes',islands.map(route));
    // Opening the list must not arm the first island for a repeated Enter.
    choices.setAttribute('role','group');
    choices.setAttribute('aria-label',tr('挑下一站'));
    choices.tabIndex=-1;
    const browse=()=>{
        choices.scrollIntoView({block:'center',inline:'nearest'});
        choices.focus({preventScroll:true});
    };
    const label=(what,k)=>[el('small','',what),el('strong','',islands[k].name)];
    // The two controls have fixed owners. Neither incoming chat nor a
    // counteroffer should turn the withdrawal button into an acceptance.
    const own=mine===null?tap('routes','挑下一站',browse):
        tap('cancel-0',label('收回提议',mine),()=>play('cancel',0));
    const peer=other===null?tip(mine===null?'下一站换岸。选同一座岛才出发。':'等同伴选岛，也能改选。'):
        tap('go-'+other,label('应邀同行',other),()=>play('go',other),'primary');
    const bar=row(own,peer);
    bar.classList.add('tp-next');
    command.append(bar);
    return choices;
}
function tasks(g,play,open,toggle,command,visit,coast){
    const {me,peer,side,stage}=g,i=islands[g.island];
    const say=tideLines(g),tale=moments[g.island];
    const act=(type,val,label,primary=false,pressed)=>tap(type+'-'+val,label,()=>play(type,val),primary?'primary':'secondary',pressed);
    const send=(k,primary=false)=>tap('say-'+k,phrase(say[k]),()=>play('say',k),primary?'primary':'secondary');
    const actions=group();
    if(stage==='hunt'){
        notebook(g,actions,command,{act,play,tap,send,say,open,toggle,row,visit,coast});
    }else if(stage==='plan'){
        const sharedMoment=me.found.find(f=>f.place===me.mine);
        const shared=me.idea!==null&&me.idea===peer.idea;
        const differ=me.idea!==null&&peer.idea!==null&&!shared;
        const clue=i.clues[side][sharedMoment.clue],other=peer.shared.find(f=>f.place===me.theirs);
        actions.append(el('div','tm-news',big('同一刻！'),marks(g.island,sharedMoment)),
            tip(fill('{home}的{mine}和{away}的{theirs}对上了。',{
                home:place(i,me.mine),mine:clue.title,away:place(i,me.theirs),theirs:i.clues[1-side][other.clue].title
            }).text),
            el('div','tp-notice',tip('我注意到'),send('noticed')));
        if(peer.beat!==null)actions.append(tip(fill('同伴注意到　{line}',{line:tale.beats[peer.beat].zh}).text));
        actions.append(el('div','tm-where',big(fill('怎么帮{guest}？',{guest:i.guest}).text),
            tip(differ?'想法不同，听听理由。':shared?'商量好了，一起动手吧。':'各提一个办法试试。')));
        actions.append(row(i.plans.map((pl,k)=>{
            const labels=me.idea===k?(peer.idea===k?'我和同伴':'我'):peer.idea===k?'同伴':'';
            const b=act('choose',k,[el('strong','',tr(pl.title)+(labels?' · '+tr(labels):'')),text('tp-zh',pl.say.en)],false,me.idea===k);
            b.disabled=me.worked||me.idea===k;return b;
        })));
        if(shared){
            const jobs=i.jobs[me.idea];
            const otherJob=fill(peer.worked?'同伴已经完成了{job}。':'同伴来{job}。',{job:jobs[1-side]}).text;
            const job=me.worked?act('undo',0,'我想改改'):act('work',me.idea,jobs[side],true);
            command.append(row(el('div','tp-progress',el('strong','',me.worked?fill('我已{job}',{job:jobs[side]}).text:i.plans[me.idea].title),tip(otherJob)),job));
        }else if(me.idea!==null){
            command.append(row(tip(differ?'告诉同伴你的理由，也可以换个办法。':fill('我选了{plan}，说说为什么？',{plan:i.plans[me.idea].title}).text),send('because')));
        }
    }else if(stage==='post'){
        if(me.sealed){
            actions.append(big('已封好，等对方投递'),tip('明信片还没打开。'));
            command.append(act('unseal',0,'换一张'));
        }
        else{
            actions.append(big('挑一刻，悄悄寄给对方'),row(me.found.map(({place:k,clue})=>
                act('favorite',k,i.clues[side][clue].title,false,me.favorite===k))),
            row(i.notes.map((l,k)=>act('note',k,phrase(l),false,me.note===k))));
            actions.append(tip('再藏一个下次的约定？可跳过，再点取消。'),
                row(tale.visits.map((v,k)=>act('wish',me.wish===k?-1:k,phrase(v),false,me.wish===k))));
            const b=act('seal',0,peer.sealed?'对方已寄出 · 我也寄出':'封好明信片',true);
            b.disabled=me.note===null||me.favorite===null;
            const pending=me.favorite===null?'先选一个回忆':me.note===null?'再选一句留言':me.wish===null?'约定可以不填':'已藏好下次的约定';
            command.append(row(tip(pending),b));
        }
    }else if(stage==='peek'&&!g.card){
        actions.append(big('对方最想记住哪儿？'),tip('猜猜同伴选了哪个地方，猜错也能拆。'),
            row(i.places.map((loc,k)=>act('open',k,loc.zh))));
        command.append(act('open',-1,'直接拆信'));
    }else if(g.card){
        const gift=g.card.gifts[1-g.seat],correct=me.guess===gift.place;
        actions.append(big(me.guess===-1?'对方寄来的回忆':correct?'你猜中了！':fill('原来是{place}！',{place:place(i,gift.place)}).text));
        const routes=stage==='book'?nextIsland(g,play,command):null;
        if(!routes)actions.append(tip('已经收进邮册，等对方也拆开吧。'));
        actions.append(gallery(g.card,g.seat,true,routes));
    }
    return actions;
}
export function createTideView(page,cb){
    let m,sheet='',boardKey='',mapKey='',stepKey='',roomKey='',busy=false,roomCode='',draft='',cardIndex=0;
    let panelFocus='',journal=false;
    const header=el('div','tp-head'),body=el('div','tp-body modal-body'),rail=el('div','tp-talk');
    const map=el('div','tp-map'),board=el('div','tp-board'),status=el('div','tp-status');
    const command=el('div','tp-command');
    const sheetEl=el('section','tp-sheet'),screen=el('div','tp-screen',header,status,body,command,rail,sheetEl);
    screen.dataset.study=cb.language||'en';
    page.replaceChildren(screen);
    const name=page.getAttribute('aria-label');
    page.setAttribute('aria-label',tr('潮汐邮局'));
    const open=k=>{
        if(!sheet)panelFocus=document.activeElement?.dataset?.tide||'';
        sheet=k;cardIndex=0;paintSheet(true);
    };
    function dismiss(){
        sheet='';sheetEl.hidden=true;sheetEl.replaceChildren();
        for(const node of [header,status,body,command,rail])node.inert=false;
        Array.from(page.querySelectorAll('[data-tide]')).find(n=>n.dataset.tide===panelFocus)?.focus({preventScroll:true});
    }
    function backSheet(){
        if(sheet==='end'){
            open('leave');
            sheetEl.querySelector('[data-tide=leave]')?.focus({preventScroll:true});
        }
        else dismiss();
    }
    const act=(id,label,cls='secondary')=>tap(id,label,()=>cb.call(id),cls);
    function welcome(){
        const r=m.room,k=r?.status;
        const intro=el('div','tp-intro',el('div','tp-land',tideScenery({island:0,side:r?.seat??0,found:[],position:-1,other:-1,ending:false,choice:0,stamp:0})));
        const controls=el('div','tp-boarding');
        const wrap=el('div','tp-lobby',intro,controls);
        if(m.resuming){controls.append(big('正在找回上次的船…'),act('poll','重新连接'));return wrap;}
        if(!r){
            const input=el('input','tp-code');
            const label=tr('同伴的六位房码');
            input.setAttribute('aria-label',label);input.inputMode='numeric';input.placeholder=tr('六位房码');
            input.value=roomCode;input.autocomplete='off';
            const join=tap('join','加入',()=>cb.call('join',{code:roomCode}),'primary');
            const hint=tip('房码是六位数字，请和同伴核对。');
            hint.setAttribute('role','status');
            bindEntry(input,join,()=>{
                // A pasted "123 456" must not lose its last digit before the
                // input event. Never silently turn extra digits into a valid room.
                roomCode=input.value.replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0))
                    .replace(/[\s-]/g,'');
                if(input.value!==roomCode)input.value=roomCode;
                join.disabled=!/^\d{6}$/.test(roomCode);
                hint.hidden=/^\d{0,6}$/.test(roomCode);
                input.setAttribute('aria-invalid',String(!hint.hidden));
            });
            intro.append(big('陪小鲸鱼找妈妈'),tip('和朋友各用一部手机，连到同一服务。两岸短句用中文和英语。'));
            controls.append(act('create','开一间双人邮局','primary'),row(input,join),hint,
                tip('只和认识的朋友分享房码。房主同意后出发。'),tap('back','回星愿地图',cb.back,'tp-link'));
        }else if(k==='waiting'){
            controls.append(big('把这串房码告诉朋友'),el('strong','tp-number',r.code),
                tip('让同伴也打开潮汐邮局，输入六位数字。等你确认后一起走。'),act('leave','取消邀请'));
        }else if(k==='confirm'){
            const host=r.seat===0;
            controls.append(big(host?'同伴到了，要一起出海吗？':'已经敲门，等房主同意'),tip(fill('先和朋友核对房码　{code}',{code:r.code}).text),
                host?row(act('decline','这次先不了'),act('accept','一起出发','primary')):act('leave','取消加入'));
        }
        return wrap;
    }
    async function play(type,value){
        // Sending a clue can replace a single reply with three phrases.
        // Keep an already visible report in reach without moving a reader
        // who scrolled elsewhere, opened another panel or received a poll.
        const report=()=>board.querySelector('.tp-find .tp-row');
        if(type!=='say'||journal||!report())return cb.play(type,value);
        const pane=body.clientHeight?body:board;
        const start=pane.scrollTop;
        const rect=report().getBoundingClientRect(),view=pane.getBoundingClientRect();
        const visible=rect.top>=view.top-1&&rect.bottom<=view.bottom+1;
        const sent=await cb.play(type,value);
        if(sent&&visible&&!sheet&&!journal&&pane.scrollTop===start&&screen.isConnected){
            const buttons=report();
            if(buttons&&buttons.getBoundingClientRect().bottom>pane.getBoundingClientRect().bottom)
                buttons.scrollIntoView({block:'nearest',inline:'nearest'});
        }
        return sent;
    }
    function speak(k,l,mode='secondary'){
        return tap('say-'+k,phrase(l),()=>play('say',k),mode);
    }
    function chat(g){
        const lines=tideLines(g);
        const last=feedback(g),own=g.chat.filter(l=>l.from===g.seat).at(-1);
        let heard=rail.firstElementChild;
        const changed=!heard||heard.dataset.message!==String(last?.n??0);
        if(changed){
            const line=last?text('tp-en',last.en):null;
            const chinese=last?.zh?text('tp-zh',last.zh):null;
            const message=last?el('div','tp-bubble',line,chinese):tip('还没收到消息。先开口问问吧！');
            message.dataset.author=tr('同伴');
            const listen=last&&tap('listen','听',()=>cb.listen(last),'tp-play');
            if(listen){
                if(chinese){line.lang='en';chinese.lang='zh-CN';}
                listen.title=tr(!chinese?'朗读这条消息':cb.language==='zh'?'听中文来信':'听英文来信');
                listen.setAttribute('aria-label',listen.title);
            }
            heard=el('div','tp-inbox',message,listen,tap('chat','聊聊',()=>open('chat'),'tp-chatbtn'));
            heard.setAttribute('aria-live','polite');
            heard.dataset.message=String(last?.n??0);
            rail.replaceChildren(heard);
            cb.read(line,last,chinese);
        }
        // Leave space to read both languages. The complete phrase list
        // stays in chat, including the alternative ways to answer.
        const agreed=g.me.idea!==null&&g.me.idea===g.peer.idea;
        let options={
            hunt:['ask',lines.probe?'probe':'help','why'],
            plan:agreed?['because','together']:['curious',lines.why?'why':'together'],
            post:['part','secret'],peek:['part','thanks'],book:['tomorrow','yes','later'],
        }[g.stage];
        if(g.stage==='hunt'&&journal)options=lines.suggest?['suggest','argue']:[lines.argue?'argue':'ask','why'];
        if(g.stage==='book'&&last?.kind==='memory')options=['kept','tomorrow','yes'].filter(k=>lines[k]);
        if(g.stage==='hunt'&&last?.kind==='where')options=['here','where','ask'].filter(k=>lines[k]);
        // Put pending replies next to the incoming line, even when the notebook
        // has been scrolled away. All other phrases remain available in chat.
        const responses=replies(g,lines,speak);
        const quick=responses||row(options.filter(k=>lines[k]).map(k=>speak(k,lines[k])));
        if(!responses)quick.classList.add('tp-quick');
        const lastMine=el('div','tp-mine',own?text('',tr('我')+'　'+(cb.language==='zh'&&own.zh||own.en)):tip('点短句发给同伴，也可点「聊聊」打字。'));
        while(rail.lastElementChild!==heard)rail.lastElementChild.remove();
        rail.append(lastMine,quick);
    }
    // A direct reply and a later poll can both acknowledge the previous
    // line. During composition the live field may be ahead of the draft.
    function clearSent(value){
        if(draft.trim()!==value)return false;
        const input=sheetEl.querySelector('.tp-write');
        if(input){
            const send=sheetEl.querySelector('[data-tide=text]');
            if(send.disabled||input.value!==draft)return false;
            input.value='';
            send.disabled=true;
        }
        draft='';
        return true;
    }
    function updateSheetStatus(){
        const alert=sheetEl.querySelector('.tp-status');
        if(!alert)return;
        const retry=sheet==='chat'&&m.retryText&&draft.trim()===m.retryText;
        const send=sheetEl.querySelector('[data-tide=text]');
        if(send){
            const label=retry?'重试发送':'发送';
            if(send.dataset.zh!==label){
                send.dataset.zh=label;
                send.textContent=tr(label);
            }
        }
        const note=retry?(m.failed?'断线了，草稿还在。连上后再试。':'还不确定是否送达。重试原文可避免发两遍。'):
            m.alert||(m.failed?'连接暂时中断，请检查网络。':
                sheet==='chat'&&m.receipt&&!draft?'刚才的话已发到房间。':'');
        alert.hidden=!note;
        const label=tr(note);
        if(alert.textContent!==label)alert.textContent=label;
    }
    function paintSheet(initial){
        if(!sheet){sheetEl.hidden=true;return;}
        for(const node of [header,status,body,command,rail])node.inert=true;
        const g=m.room?.game;
        const title=sheet==='album'?'我们的邮册':sheet==='chat'?'和同伴聊聊':sheet==='end'?'结束这次同行？':'暂别或离开';
        if(initial){
            sheetEl.hidden=false;
            sheetEl.dataset.kind=sheet;
            sheetEl.setAttribute('role','dialog');
            sheetEl.setAttribute('aria-modal','true');
            sheetEl.setAttribute('aria-label',tr(title));
            const x=createCloseButton(backSheet,tr('返回'));
            const notice=el('div','tp-status');
            notice.setAttribute('role','status');
            sheetEl.replaceChildren(el('div','tp-head',big(title),x),notice,el('div','tp-pane'));
            x.focus({preventScroll:true});
        }
        updateSheetStatus();
        const pane=sheetEl.querySelector('.tp-pane');
        if(!initial&&(sheet==='leave'||sheet==='end'))return;
        if(sheet==='end'){
            const end=tap('end','确认结束同行',()=>cb.call('leave'),'tp-end-trip');
            // The new button can land under the same finger on a short phone.
            end.disabled=true;
            requestAnimationFrame(()=>setTimeout(()=>{end.disabled=false;},350));
            pane.replaceChildren(big('两个人都会下船'),
                tip('结束后不能回来续玩。已拆开的明信片还在各自的本机邮册里。'),
                tap('stay','接着玩',dismiss,'primary'),end);
        }else if(sheet==='leave'){
            pane.replaceChildren(big('只在这部手机上歇一歇？'),tip('暂离后，在原标签页打开潮汐邮局就能接着玩。两边都离开 20 分钟后房间会关闭。'),
                tap('pause','暂离，回星愿地图',cb.back,'primary'),tip('结束后双方都会离开。收进邮册的明信片仍在本机，信件以外的对话不保存。'),
                tap('leave','结束这次同行',()=>open('end')),tap('stay','接着玩',dismiss,'tp-link'));
        }else if(sheet==='album'){
            if(!m.deck.length){
                pane.replaceChildren(big('等你们寄出第一封信'),tip('两人一起帮助岛上的伙伴，拆开明信片后就会收在这里。只保存在这台设备的当前角色下。'));return;
            }
            const c=m.deck[cardIndex];
            const move=n=>{
                cardIndex=(cardIndex+n+m.deck.length)%m.deck.length;
                paintSheet(false);
                pane.scrollTop=0;
                pane.querySelector(n<0?'[data-tide=newer]':'[data-tide=older]').focus({preventScroll:true});
            };
            pane.replaceChildren(row(tap('newer','较新',()=>move(-1)),tip((cardIndex+1)+' / '+m.deck.length),tap('older','较早',()=>move(1))),
                gallery(c,c.seat),tip(fill('本机邮册　·　{date}　·　保留最近 36 张',{
                    date:new Date(c.time).toLocaleDateString(document.documentElement.lang||'zh-CN')
                }).text));
        }else if(sheet==='chat'&&g){
            if(initial){
                const input=el('input','tp-write');
                input.setAttribute('aria-label',tr('给对方写一句'));input.maxLength=96;input.placeholder=tr('写一句话…');
                input.autocomplete='off';input.value=draft;
                const send=tap('text','发送',async()=>{
                    const value=input.value.trim();
                    if(value&&await cb.play('text',value)&&clearSent(value)&&input.isConnected)dismiss();
                },'primary');
                bindEntry(input,send,()=>{
                    draft=input.value;
                    send.disabled=!draft.trim();
                    updateSheetStatus();
                });
                const history=el('div','tp-log');
                pane.replaceChildren(history,tip('仅发到本房间。不要发送真实姓名、联系方式或密码。'),
                    row(input,send),el('div','tp-phrases'));
                updateSheetStatus();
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
    // An explicit visit brings the report into view. Incoming messages,
    // polls and a partner moving their boat must never scroll the reader.
    async function visit(place){
        if(!await cb.play('visit',place)||!screen.isConnected)return;
        const game=m.room?.game;
        if(game?.stage!=='hunt'||game.me.pos!==place)return;
        if(journal){
            journal=false;
            show(m);
        }
        board.querySelector('.tp-find .tp-row')?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
    function coast(){
        body.scrollTop=map.scrollTop=board.scrollTop=0;
        map.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
    }
    function syncCoast(){
        const back=command.querySelector('[data-tide=coast]');
        if(!back)return;
        back.hidden=body.scrollTop<8;
        back.nextElementSibling.hidden=!back.hidden;
    }
    body.addEventListener('scroll',syncCoast,{passive:true});
    function toggleJournal(){
        journal=!journal;
        show(m);
    }
    function show(next){
        const active=screen.contains(document.activeElement)?document.activeElement:null;
        if(next!==m&&next.receipt)clearSent(next.receipt);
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
        status.hidden=!note;status.textContent=tr(note);
        if(failed&&r)status.append(act('poll','重连','tp-link'));
        const title=g?g.round+' · '+tr(sea.name):tr('潮汐邮局');
        const who=g?(failed?'重连中':away?'等同伴':'已连线 · 暂离'):'两岸来信';
        header.replaceChildren(g?tap('rest',who,()=>open('leave'),'tp-online'):el('span','tp-online',who),
            el('h2','',title),tap('album',fill('邮册 {n}',{n:m.deck.length}).text,()=>open('album'),'tp-link'),
            createCloseButton(cb.close,tr('暂离潮汐邮局')));
        rail.hidden=!g;
        if(!g){
            cb.read(null,null);
            rail.replaceChildren();
            board.replaceChildren();
            command.replaceChildren();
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
                map.replaceChildren(mapScene(g,visit));
            }
            const detail=JSON.stringify([key,me,peer,g.miss]);
            if(boardKey!==detail){
                boardKey=detail;
                command.replaceChildren();
                const tasksHere=tasks(g,play,journal,toggleJournal,command,visit,coast);
                board.replaceChildren(tasksHere);
                if(!journal&&(stage==='hunt'||stage==='post')){
                    const story=stage==='hunt'?sea.intro:sea.plans[me.idea].end;
                    board.prepend(el('div','tp-quest',el('b','',sea.guest),text('',tr(story))));
                }
            }
            if(stepKey!==key){
                stepKey=key;body.scrollTop=board.scrollTop=map.scrollTop=0;
            }
            chat(g);
            syncCoast();
        }
        page.setAttribute('aria-label',g?tr('潮汐邮局')+' · '+title:title);
        paintSheet(false);
        if(active&&!active.isConnected){
            const key=active.dataset.tide;
            const restore=key&&Array.from(screen.querySelectorAll('[data-tide]')).find(n=>n.dataset.tide===key&&!n.disabled);
            (restore||page).focus({preventScroll:true});
        }
    }
    const escape=e=>{
        if(e.key!=='Escape')return;
        // Let the IME cancel its candidate without letting the parent
        // Star Trail shortcut close the entire activity.
        e.stopPropagation();
        if(e.isComposing||e.keyCode===229)return;
        e.preventDefault();
        if(e.repeat)return;
        if(sheet)backSheet();
        else if(journal)toggleJournal();
        else cb.back();
    };
    page.addEventListener('keydown',escape,true);
    page.focus({preventScroll:true});
    screen.addEventListener('click',e=>{
        if(busy&&e.target.closest('[data-tide]')){e.preventDefault();e.stopPropagation();}
    },true);
    return {show,busy(v){busy=v;screen.setAttribute('aria-busy',String(v));},
        dispose(){page.removeEventListener('keydown',escape,true);page.setAttribute('aria-label',name);screen.remove();}};
}
