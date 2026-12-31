import {threadName} from './view_roam_words.js';
import {openRoamChat, walkMessage} from './view_roam_chat.js';
import {openRoadNotes,roadsideLabel,withinSight} from './view_roam_note.js';
import {createCallReview,callLabel} from './view_roam_call.js';
import {bindRoamSheet} from './view_roam_sheet.js';
import {renderRoamPair} from './view_roam_pair.js';
import {createRoamBar, pointer, roamSigns, zoneLabel} from './view_roam_navigation.js';
import {promiseViews} from './view_roam_promise.js';
import {byBook} from '../../roam_promise_core.js';
import {createCloseButton} from '../../ui/controls.js';
import {tr,fill} from '../../locale_runtime.js';
import {renderRoamInvite} from './view_roam_invite.js';
import {roamPlaces} from '../../roam_places_core.js';
import {wonders,dist,whaleWords,brookScene,lanternScene,lanternName,starwakeScene,fireflyScene} from '../../roam_core.js';

function el(tag,cls='',...kids){
    const x=document.createElement(tag);x.className=cls;x.append(...kids);return x;
}
const row=(...kids)=>el('div','roam-row',...kids);
function button(key,text,action,cls=''){
    const b=el('button',cls,text);b.type='button';b.dataset.roam=key;
    b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await action();}finally{b.disabled=false;}};
    return b;
}
function boatSight(w){
    if(w.firefly)return fireflyScene(w.firefly);
    if(w.starwake)return starwakeScene(w.starwake);
    if(w.lantern)return lanternScene(w.lantern);
    return w.brook?brookScene(w):null;
}
const sightName=w=>w.lantern?lanternName(w.lantern):boatSight(w)?.name||(w.song?'云鲸合唱':'云鲸');
export function createRoamView({connect,act,go,openMap,leave,toast,bookAction,close,draft,writing}){
    const layer=el('div','roam-layer'),bubble=el('button','roam-bubble'),dock=el('div','roam-dock');
    const sheet=el('div','roam-sheet'),panel=el('div','roam-panel');
    const curtain=el('div','roam-curtain'),parents=[];
    let revision=0,mode='',m=null,panelKey='',dockKey='',shown=false,msgN=0,until=0,conversation=null,paths=null;
    const bindings=bindRoamSheet({layer,panel,sheet,back,close});
    curtain.hidden=true;
    curtain.onclick=hide;
    function emptySheet(){
        request.unmount();conversation?.detach();conversation=paths=null;
        sheet.replaceChildren();
    }
    function hide(){
        if(!mode)return;
        revision++;mode='';parents.length=0;sheet.hidden=curtain.hidden=true;
        emptySheet();bindings.hide();
    }
    function back(){
        if(parents.length){revision++;renderSheet(parents.pop());}
        else hide();
    }
    function show(which,noteTab){
        if(!m)return;
        revision++;
        if(which==='chat'||which==='paths')parents.length=0;
        else if(parents.includes(which))parents.length=parents.indexOf(which);
        else if(mode&&mode!==which)parents.push(mode);
        renderSheet(which,noteTab);
    }
    function trip(p){hide();go(p);}
    const chat=()=>open('chat');
    const notes=()=>show('notes');
    let dates=[],signature='';
    const book=promiseViews({el,row,button,sheet,get:()=>m,show,hide,back,act,trip,toast,openMap,bookAction,writing,revision:()=>revision});
    const visit=()=>show('visit');
    const plan=()=>show('promise');
    const atlas=()=>{hide();openMap();};
    const request=createCallReview({el,row,button,sheet,get:()=>m,show,back,hide,act,atlas,sightName});
    const nav=createRoamBar({el,row,button,get:()=>m,trip,atlas,open});
    bubble.type='button';bubble.setAttribute('aria-live','polite');bubble.onclick=chat;
    layer.hidden=sheet.hidden=bubble.hidden=true;
    const clue=el('button','roam-clue');clue.hidden=true;
    const mail=button('today-note','',notes,'roam-today');
    mail.hidden=true;
    const reminders=el('div','roam-reminders',clue,mail);
    layer.append(curtain,nav.bar,reminders,bubble,dock,sheet);document.getElementById('game').append(layer);
    const past=()=>m.g.reunion&&m.today>m.g.reunion.day?'那天':'昨天';
    function whaleInvite(into=sheet){
        invite(into,m.keepsake,'saved-lantern',true);
        invite(into,m.firefly,'firefly');
        invite(into,m.starwake,'starwake');
        invite(into,m.lantern,'lantern');
        invite(into,m.sighting,'whale');
    }
    function invite(into,card,key,saved=false){
        if(!card||!m.peer||m.g.job||m.g.whale||m.g.calls.some(Boolean))return;
        const place=roamPlaces[card.id];
        if(place.zone!==m.zone){
            into.append(el('small','','回到'+zoneLabel(place.zone)+'，可以邀请朋友去'+place.name+'看'+sightName(card)+'。'));
            return;
        }
        const sight=boatSight(card);
        const line=saved?'I saved this view for you!':sight?'Want to see '+sight.look+'?':card.song?'Want to meet a singing whale?':'Want to see a sky whale?';
        const where=(saved?'留给你的 · ':'邀 TA 去')+place.name+'看'+sightName(card);
        into.append(row(button(key,el('span','',line,el('small','',where)),async()=>{
            if(await act({type:'whale',card,...(saved?{saved:true}:{})}))hide();
        },'gold')));
    }
    function open(which){
        if(mode===which)return hide();
        show(which);
    }
    function renderSheet(which,noteTab){
        const preferMine=noteTab==='mine'||mode==='take-note';
        emptySheet();mode=which;sheet.hidden=curtain.hidden=false;
        const title={notes:'路边的信','take-note':'收回这封信？',request:'朋友的邀请',promise:'明天见',counter:'换个约法',write:'藏一封明天的信',visit:past()+'的约定',reply:'给朋友的回应','cancel-date':'取消约定？',paths:'想去哪里散步？',album:'一起走过的地方',leave:'结束这次同行？'}[mode];
        sheet.dataset.mode=mode;
        const reunion=mode==='visit'&&m.g.reunion;
        const text=mode==='chat'?fill('和{name}说句话',{name:m.names[1-m.seat]}).text:
            reunion?.route?.gift?tr(reunion.visitor?'揭晓了':'交换线索')+' · '+tr(roamPlaces[reunion.route.id].name):tr(title);
        sheet.setAttribute('aria-label',text);
        const heading=el('b','',text),header=row();
        if(parents.length){
            const previous=button('back',el('span','roam-back-arrow'),back,'roam-back');
            previous.setAttribute('aria-label',tr('返回上一步'));
            previous.title=tr('返回上一步');
            header.append(previous);
        }
        header.append(heading);
        if(mode==='paths'&&m.sites.length){
            heading.append(el('small','',tr('也可点地面走近微光。')));
            header.append(button('atlas',tr('世界地图'),atlas,'gold'));
        }
        if(mode==='chat'||mode==='paths')request.attach(header);
        header.append(createCloseButton(hide,tr('收起同行面板')));
        sheet.append(header);bindings.open();
        if(['promise','counter','write','visit','reply','cancel-date'].includes(mode)){
            conversation=book.show(mode);
        }else if(mode==='request'){
            request.open();
        }else if(mode==='notes'||mode==='take-note'){
            conversation=openRoadNotes({sheet,heading,preferMine,el,row,button,get:()=>m,act,show,hide,back,trip,atlas},mode==='take-note');
        }else if(mode==='paths'){
            whaleInvite();
            if(m.sites.length){
                paths=roamSigns(m,{el,button,trip});
                sheet.append(paths.list);
            }
            else sheet.append(el('small','',tr('魔法营地和哈奇小镇有更多小路。')));
        }else if(mode==='chat'){
            conversation=openRoamChat({sheet,el,row,button,get:()=>m,act,draft,hide,toast,openNotes:tab=>show('notes',tab),
                extras(more,quick){
                    whaleInvite(quick);
                    if(m.g.reunion)more.append(button('visit',tr(past()+'的约定'),visit));
                    more.append(button('album',tr('共同回忆'),()=>open('album')),
                        button('date',tr(m.g.plan?.yes?'明天的信':'约明天'),plan,'gold'),
                        button('leave',tr('结束同行'),()=>open('leave')));
                },
            });
        }else if(mode==='album'){
            const list=el('div','roam-album');
            for(const item of m.album){
                if(!wonders[item.kind])continue;
                const place=roamPlaces[item.id],w=wonders[item.kind];
                const here=m.walk===item.walk&&m.g.memories.some(x=>x.n===item.n&&x.id===item.id&&x.kind===item.kind);
                const entry=el('div','',el('b','',tr(place.name)+' · '+tr(w[4])),el('small','',tr(item.mine?'你先发现了它':'是朋友喊你过去的')));
                if(item.gift)entry.append(el('small','',threadName(item)));
                entry.append(button('return-'+item.id,tr('再去看看'),()=>trip(place)));
                if(here)entry.append(button('recall-'+item.n,w[5],async()=>{if(await act({type:'recall',n:item.n}))hide();},'gold'));
                list.append(entry);
            }
            if(!list.childElementCount)list.append(tr('一起帮过的小伙伴会留在这里。'));
            sheet.append(list,el('small','',tr('足迹只保存在本机。普通聊天随同行结束。')));
            if(m.peer)sheet.append(row(button('album-date',tr('明天再来这里'),plan,'gold')));
        }else{
            const hint=m.g.plan?.yes?tr('已约好明天见，从「找朋友」赴约。普通聊天随告别结束。'):tr(m.g.plan?'朋友还没答应，告别后这次提议不会保留。':'两人都能继续逛，普通聊天随告别结束。');
            if(m.peer||m.g.plan)sheet.append(row(button('last-date',tr(m.g.plan?.yes?'看看明天的信':'离开前，约好明天'),plan)));
            sheet.append(el('p','',hint),row(button('stay',tr('再逛一会'),hide,'gold'),button('bye',tr('告别'),leave)));
        }
    }
    const actBtn=(key,label,a,cls='')=>button(key,label,()=>act(a),cls);
    function paintDock(){
        const {g,me,seat,peer,sites,same,fish}=m;
        const them=1-seat, own=g.calls[seat],call=g.calls[them],job=g.job;
        const site=sites.find(s=>s.phase==='found'&&dist(s,me)<=105);
        const spot=job&&sites.find(s=>s.id===job.id);
        const memorial=g.memories.at(-1);
        const recent=memorial&&dist(me,roamPlaces[memorial.id])<185&&sites.some(s=>s.id===memorial.id);
        const p=g.plan,r=g.reunion;
        const nearLetter=r?.letter&&!r.opened[seat]&&byBook({...me,zone:m.zone,activity:'walk'},r.letter.id);
        const home=r&&byBook({...me,zone:m.zone,activity:'walk'},r.id);
        const priority=r&&(nearLetter||home&&!r.route);
        const pod=g.whale;
        const key=JSON.stringify([m.zone,pod?.n,pod?.near,pod?.spoke,m.today,p?.n,p?.yes,p?.own?.id,r?.met,r?.opened,r?.request,r?.route,r?.finish,!!priority,!!nearLetter,!!peer,same,own?.n,call?.n,job?.id,job?.host,job?.stage,job?.taken,job?.circles,site?.id,recent,fish,m.harvesting,!!spot]);
        const progress=dock.querySelector('progress');
        if(progress)progress.value=job?.progress||0;
        if(key===dockKey)return;
        dockKey=key;dock.replaceChildren();
        const stop=actBtn('stop',tr(pod?'继续逛':job?'先散开':'撤回'),{type:'stop',n:pod?.n??own?.n});
        if(pod){
            const place=roamPlaces[pod.id];
            const both=peer&&pod.near.every(Boolean);
            const sight=sightName(pod);
            const together=boatSight(pod)?'看！'+sight:pod.song?'看！云鲸在合唱':'看！云鲸来了';
            const title=both?together:!peer?'等朋友回来':pod.near[seat]?'等 TA 来看'+sight:'一起去看'+sight;
            const controls=row();
            if(both&&!pod.spoke[seat]){
                const mine=seat===pod.host;
                controls.append(actBtn('watch',whaleWords(pod,mine)[0],{type:'watch',n:pod.n},'gold'));
            }else if(both)controls.append(button('whale-chat','聊聊',chat,'gold'));
            else if(place.zone!==m.zone)controls.append(button('whale-map','先回'+zoneLabel(place.zone),openMap));
            else if(!pod.near[seat])controls.append(button('whale-go','去会合',()=>trip(place),'gold'));
            controls.append(stop);
            dock.append(el('strong','',place.name+' · '+title),controls);
        }else if(!job&&!call&&!own&&p&&!p.yes&&p.from!==seat){
            dock.append(row(tr('朋友想约你明天见'),button('reply-date',tr('看看约定'),plan,'gold')));
        }else if(!job&&!call&&!own&&priority){
            dock.append(row(el('strong','',tr(nearLetter?'找到朋友'+past()+'的信了':r.request?'有一条小路等你决定':past()+'的回忆有了新发现')),
                button('diary',tr(nearLetter?'亲手拆开':'翻开看看'),nearLetter?async()=>{if(await act({type:'open'}))visit();}:visit,'gold')));
        }else if(!peer){
            dock.append(row(el('span','',tr(m.offline?'网络中断，正在重连':'等朋友回来，先自己逛逛')),job||own?stop:button('leave',tr('结束同行'),()=>open('leave'))));
        }else if(job){
            dock.append(renderRoamPair(m,spot,stop,{el,row,button,trip,act,openMap,zoneLabel}));
        }else if(call){
            const label=callLabel(m,call,sightName);
            const yes=actBtn('assist',tr('On my way! 我来'),{type:'answer',yes:true,n:call.n},'gold');
            const inZone=m.zone===call.zone;
            dock.append(el('strong','',tr(m.names[them])+' · '+label),row(inZone?yes:button('visit-map',fill('先回{zone}',{zone:zoneLabel(call.zone)}).text,openMap),actBtn('later',tr('晚点吧'),{type:'answer',n:call.n,yes:false})));
        }else if(own){
            dock.append(row(el('span','',own.whale?tr(roamPlaces[own.whale.id].name)+' · '+tr('等 TA 回应'):tr('已留路标 · 你可以继续逛')),button('pin',tr(own.whale?'带路':'回去'),()=>trip(own)),stop));
        }else if(site){
            const [what,,ask]=wonders[site.kind];
            dock.append(el('strong','',tr(site.name)+' · '+tr(what)),row(actBtn('call',ask,{type:'call',id:site.id},'gold'),
                site.gift?button('discovery',tr('看猜想'),visit):'',
                fish||m.harvesting?actBtn('invite',fish?'钓鱼':'采集',{type:'call',fish}):''));
        }else{
            const generic=actBtn('invite',tr(fish?'叫 TA 来钓鱼':m.harvesting?'一起采集':'邀 TA 来这里'),{type:'call',fish});
            if(recent)dock.append(row(button('keepsake','✦ '+tr('共同回忆'),()=>open('album'),'gold'),button('book-here',tr('约明天'),plan),generic));
            else dock.append(row(el('small','',tr('分头走走，找找微光')),generic));
        }
    }
    function visible(v){
        if(shown===v)return;
        shown=v;layer.hidden=!v;document.body.classList.toggle('roam-together',v);
        if(!v)hide();
    }
    return {
        dates(list,hidden){
            const changed=JSON.stringify(dates)!==JSON.stringify(list);
            dates=list;if(changed)panelKey='';
            document.body.classList.toggle('roam-due',!hidden&&dates.some(d=>d.ready));
        },
        visible,
        connecting(pending){
            panel.inert=pending;
            panel.setAttribute('aria-busy',String(pending));
        },
        clear(){
            this.connecting(false);visible(false);hide();
            // Re-entering before the previous speech timeout expires must
            // not restore that visitor's last line in the next walk.
            panelKey=dockKey=signature='';m=null;msgN=until=0;
            bubble.hidden=clue.hidden=mail.hidden=true;
            bubble.replaceChildren();clue.replaceChildren();mail.replaceChildren();dock.replaceChildren();
            clue.onclick=null;layer.classList.toggle('with-note',false);
            this.panel(null,false);
        },
        mount(host){host.append(panel);panelKey='';},
        canPrefill(code){
            const input=panel.isConnected&&panel.querySelector('.roam-number');
            return !!input&&input!==document.activeElement&&(!input.value||input.value===code);
        },
        problem(message){
            const hint=panel.querySelector('.roam-issue');
            if(hint){hint.textContent=tr(message);hint.hidden=false;}
        },
        panel(r,offline,retry){
            const key=[r?.status,r?.code,offline,retry?.type,retry?.code,r?.status==='confirm'&&r.online].join('-');
            if(key===panelKey)return;
            panelKey=key;panel.replaceChildren();
            document.body.classList.toggle('roam-knocking',r?.status==='confirm'&&!r.seat&&!offline&&r.online!==false);
            if(r?.status==='active'){
                const label=fill('和{name}同行中',{name:m.names[1-r.seat]}).text;
                panel.append(row(el('b','',label),button('forget',tr('结束同行'),leave)));
                return;
            }
            const linked=retry?.type==='link';
            if(!r&&!linked)book.cards(panel,dates);
            renderRoamInvite(panel,r,{el,button,connect,leave,offline,retry});
            if(!r&&linked)book.cards(panel,dates);
        },
        draw(model){
            m=model;
            const {me,peer,seat,g}=m;
            nav.draw(m);
            const note=g.notes[1-seat];
            const r=g.reunion,p=g.plan;
            clue.hidden=!note&&!g.notes[seat]&&!p&&!r;
            // A note on this walk and an appointment are independent.
            // Keep both reachable, without changing a scheduled trip.
            mail.hidden=!(p||r)||!(note||g.notes[seat]);
            if(!mail.hidden){
                mail.textContent=roadsideLabel(m,true);
                mail.dataset.near=String(!!note&&withinSight(m,note));
            }
            const forTomorrow=p&&(!r||r.finish||!p.yes);
            clue.onclick=forTomorrow?plan:r?visit:notes;
            const unread=r?.letter&&!r.opened[seat];
            if(r&&!forTomorrow){
                const where=roamPlaces[unread?r.letter.id:r.route?.id??r.id];
                const ask=unread?(past()==='昨天'?'昨日来信':'那天的信'):r.request?'商量下一站':r.finish?'再约一次':r.sign?(r.visitor?'揭晓了':'交换线索'):r.route?'一起去':r.answers[1-seat]?'朋友的回应':past()+'的约定';
                clue.textContent=tr(ask)+(mail.hidden?' · '+tr(where.name):'')+(m.zone===where.zone?' '+pointer(me,where):'');
            }else if(p){
                const label=p.yes?(p.own?'已约好 · 信已藏好':'明天见 · 给 TA 藏封信'):p.from===seat?'等待朋友回应 · 查看':'明天的邀请 · 查看';
                clue.textContent=tr(mail.hidden?label:p.yes?'明天见':p.from===seat?'等朋友回应':'明天的邀请');
            }else if(!clue.hidden)clue.textContent=roadsideLabel(m);
            layer.classList.toggle('with-note',!clue.hidden);
            const sig=JSON.stringify([m.today,!!peer,p?.n,p?.yes,p?.sealed,r?.request,r?.answers,r?.route,r?.thread,r?.visitor,r?.met,r?.opened,r?.finish,!!(r?.letter&&byBook({...me,zone:m.zone,activity:'rest'},r.letter.id))]);
            if(sig!==signature){
                signature=sig;
                if(['visit','promise'].includes(mode))renderSheet(mode);
                else if(['cancel-date','write','counter'].includes(mode)&&!p)hide();
                else if(mode==='write'&&!writing.letter)back();
            }
            const last=g.messages.at(-1);
            if(last&&last.n!==msgN){
                msgN=last.n;until=Date.now()+(last.from===seat?4300:11000);
                bubble.replaceChildren(walkMessage(last,m,el));
                bubble.classList.toggle('mine',last.from===seat);
            }
            bubble.hidden=!last||Date.now()>until;
            request.refresh();paths?.refresh(m);conversation?.refresh();paintDock();
        },
    };
}
