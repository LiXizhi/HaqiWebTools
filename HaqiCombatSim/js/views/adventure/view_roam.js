import {giftMovement,threadLabel} from '../../roam_gift_core.js';
import {promiseViews} from './view_roam_promise.js';
import {byBook} from '../../roam_promise_core.js';
import {createCloseButton} from '../../ui/controls.js';
import {roamPlaces} from '../../roam_places_core.js';
import {wonders,dist,lines,whaleWords} from '../../roam_core.js';

function el(tag,cls='',...kids){
    const x=document.createElement(tag);x.className=cls;x.append(...kids);return x;
}
const row=(...kids)=>el('div','roam-row',...kids);
function button(key,text,action,cls=''){
    const b=el('button',cls,text);b.type='button';b.dataset.roam=key;
    b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await action();}finally{b.disabled=false;}};
    return b;
}
const arrows=['→','↘','↓','↙','←','↖','↑','↗'];
const pointer=(me,p)=>arrows[(8+Math.round(Math.atan2(p.y-me.y,p.x-me.x)*4/Math.PI))%8];
const zoneLabel=z=>({camp:'魔法营地',town:'哈奇小镇',fire:'火鸟岛'}[z]||'另一张地图');
export function createRoamView({connect,act,go,openMap,leave,toast,bookAction}){
    const layer=el('div','roam-layer'),info=el('strong'),bubble=el('div','roam-bubble'),dock=el('div','roam-dock');
    const sheet=el('div','roam-sheet'),panel=el('div','roam-panel');
    let mode='',m=null,panelKey='',dockKey='',shown=false,msgN=0,until=0,draft='',history=null;
    const hide=()=>{mode='';sheet.hidden=true;sheet.replaceChildren();history=null;};
    function trip(p){hide();go(p);}
    const chat=()=>open('chat');
    let dates=[],signature='';
    const show=which=>{mode='';open(which);};
    const book=promiseViews({el,row,button,sheet,get:()=>m,show,hide,act,trip,toast,openMap,bookAction});
    const visit=()=>show('visit');
    const plan=()=>show('promise');
    const find=button('find','找 TA',()=>trip(m.peer));
    const bar=row(info,find,button('paths','路标',()=>open('paths')),button('chat','聊聊',chat,'gold'));
    bar.classList.add('roam-bar');bubble.setAttribute('aria-live','polite');bubble.onclick=chat;
    layer.hidden=sheet.hidden=bubble.hidden=true;
    const clue=el('button','roam-clue');clue.hidden=true;
    layer.append(bar,bubble,clue,dock,sheet);document.getElementById('game').append(layer);
    for(const node of [layer,panel])for(const e of ['keydown','keyup','pointerdown','pointerup'])node.addEventListener(e,x=>x.stopPropagation());
    function showLog(){
        if(!history)return;
        const logs=m.g.messages;
        if(history.dataset.n===String(logs.at(-1)?.n||0))return;
        history.dataset.n=logs.at(-1)?.n||0;
        history.replaceChildren(...logs.slice(-18).map(l=>el('p',l.from===m.seat?'mine':'',
            el('b','',l.from===-1?'✦':l.from===m.seat?'我':m.names[l.from]),' '+l.en,l.zh?el('small','',l.zh):'')));
        history.scrollTop=history.scrollHeight;
    }
    const past=()=>m.g.reunion&&m.today>m.g.reunion.day?'那天':'昨天';
    function whaleInvite(){
        const card=m.sighting;
        if(!card||!m.peer||m.g.job||m.g.whale||m.g.calls.some(Boolean))return;
        const place=roamPlaces[card.id];
        if(place.zone!==m.zone){
            sheet.append(el('small','','回到'+zoneLabel(place.zone)+'，可以邀请朋友去'+place.name+'看云鲸。'));
            return;
        }
        sheet.append(row(button('whale',el('span','','Want to see a sky whale?',el('small','','邀 TA 去'+place.name+'看云鲸')),async()=>{
            if(await act({type:'whale',card}))hide();
        },'gold')));
    }
    function open(which){
        if(mode===which)return hide();
        hide();mode=which;sheet.hidden=false;
        const title={promise:'明天见',counter:'换个约法',write:'藏一封明天的信',visit:past()+'的约定',reply:'给朋友的回应','cancel-date':'取消约定？',paths:'想去哪里散步？',chat:'和'+m.names[1-m.seat]+'说句话',album:'一起走过的地方',leave:'结束这次同行？'}[mode];
        sheet.append(row(el('b','',title),createCloseButton(hide,'收起同行面板')));
        if(['promise','counter','write','visit','reply','cancel-date'].includes(mode)){
            book.show(mode);
        }else if(mode==='paths'){
            whaleInvite();
            const list=el('div','roam-paths');
            for(const s of m.sites)list.append(button('spot-'+s.id,pointer(m.me,s)+' '+s.name,()=>trip(s)));
            const tip=el('small','',m.sites.length?'也可以点地面自由走，靠近微光看看。':'魔法营地和哈奇小镇有更多小路。');
            sheet.append(list,m.sites.length?row(tip,button('atlas','世界地图',()=>{hide();openMap();},'gold')):tip);
        }else if(mode==='chat'){
            history=el('div','roam-log');sheet.append(history);showLog();
            whaleInvite();
            const quick=el('div','roam-lines');
            const keys=!m.peer?[]:m.g.job?['other','wait','first','ready','help','why','thanks','split','again','yes']:['look','help','why','wait','fish','thanks','split','again','yes'];
            for(const key of keys)quick.append(button('say-'+key,el('span','',lines[key][0],el('small','',lines[key][1])),async()=>{if(await act({type:'say',key}))hide();}));
            const input=el('input');input.maxLength=96;input.placeholder='想说什么？中英文都可以';input.value=draft;input.oninput=()=>{draft=input.value;};
            const send=button('send','发送',async()=>{
                if(!input.value.trim())return;
                if(await act({type:'text',text:input.value})){draft='';hide();}
            },'gold');
            input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter')send.click();};
            const note=button('note',m.g.notes[m.seat]?'收回信':'藏在这里',async()=>{
                if(m.g.notes[m.seat]){if(await act({type:'takeback'}))hide();return;}
                if(m.same&&dist(m.me,m.peer)<155)return toast('先分开一小段路，悄悄留给朋友。');
                if(!input.value.trim())return toast('写一句话，朋友走到这里才会收到。');
                if(await act({type:'note',text:input.value})){draft='';hide();toast('已藏好，朋友能看到信的方向。');}
            });
            if(m.peer)sheet.append(quick,row(input,send,note));
            else sheet.append(el('small','','朋友不在线。可以先探索，或在约定里留一句回应。'));
            if(m.g.reunion)sheet.append(row(button('visit',past()+'的约定',visit)));
            sheet.append(row(button('album','共同回忆',()=>open('album')),
                m.peer||m.g.plan?button('date',m.g.plan?.yes?'明天的信':'约明天',plan,'gold'):'',
                button('leave','结束同行',()=>open('leave'))));
        }else if(mode==='album'){
            const list=el('div','roam-album');
            for(const item of m.album){
                if(!wonders[item.kind])continue;
                const place=roamPlaces[item.id],w=wonders[item.kind];
                const here=m.walk===item.walk&&m.g.memories.some(x=>x.n===item.n&&x.id===item.id&&x.kind===item.kind);
                const entry=el('div','',el('b','',place.name+' · '+w[4]),el('small','',item.mine?'你先发现了它':'是朋友喊你过去的'));
                if(item.gift)entry.append(el('small','',threadLabel(item)));
                entry.append(button('return-'+item.id,'再去看看',()=>trip(place)));
                if(here)entry.append(button('recall-'+item.n,w[5],async()=>{if(await act({type:'recall',n:item.n}))hide();},'gold'));
                list.append(entry);
            }
            if(!list.childElementCount)list.append('一起帮过的小伙伴会留在这里。');
            sheet.append(list,el('small','','足迹只保存在本机。普通聊天随同行结束。'));
            if(m.peer)sheet.append(row(button('album-date','明天再来这里',plan,'gold')));
        }else{
            const hint=m.g.plan?.yes?'已约好明天见，回到私聊就能赴约。普通聊天随告别结束。':m.g.plan?'朋友还没答应，告别后这次提议不会保留。':'两人都能继续逛，普通聊天随告别结束。';
            if(m.peer||m.g.plan)sheet.append(row(button('last-date',m.g.plan?.yes?'看看明天的信':'离开前，约好明天',plan,'gold')));
            sheet.append(el('p','',hint),row(button('stay','再逛一会',hide),button('bye','告别',leave,'gold')));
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
        const key=JSON.stringify([m.zone,pod?.n,pod?.near,pod?.spoke,m.today,p?.n,p?.yes,p?.own?.id,r?.met,r?.opened,r?.request,r?.route,r?.finish,!!priority,!!nearLetter,!!peer,same,own?.n,call?.n,job?.id,job?.stage,job?.taken,site?.id,recent,fish,m.harvesting,!!spot]);
        const progress=dock.querySelector('progress');
        if(progress)progress.value=job?.progress||0;
        if(key===dockKey)return;
        dockKey=key;dock.replaceChildren();
        const stop=actBtn('stop',pod?'继续逛':job?'先散开':'撤回',{type:'stop',n:pod?.n??own?.n});
        if(pod){
            const place=roamPlaces[pod.id];
            const both=peer&&pod.near.every(Boolean);
            const title=both?'看！云鲸来了':!peer?'等朋友回来':pod.near[seat]?'等 TA 来看云鲸':'一起去看云鲸';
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
            dock.append(row('朋友想约你明天见',button('reply-date','看看约定',plan,'gold')));
        }else if(!job&&!call&&!own&&priority){
            dock.append(row(el('strong','',nearLetter?'找到朋友'+past()+'的信了':r.request?'有一条小路等你决定':past()+'的回忆有了新发现'),
                button('diary',nearLetter?'亲手拆开':'翻开看看',nearLetter?async()=>{if(await act({type:'open'}))visit();}:visit,'gold')));
        }else if(!peer){
            dock.append(row(el('span','',m.offline?'网络中断，正在重连':'等朋友回来，先自己逛逛'),job||own?stop:button('leave','结束同行',()=>open('leave'))));
        }else if(job){
            const place=roamPlaces[job.id],w=wonders[g.sites[job.id].kind];
            const controls=row(),meter=el('progress');meter.max=1;meter.value=job.progress;
            const target=giftMovement(spot?.way);
            const escort=target?target!=='center':['duck','star'].includes(g.sites[job.id].kind);
            let desc=target?threadLabel(spot)+' · 一人一边':w[3];
            if(!spot)desc='回到'+zoneLabel(place.zone)+' · '+place.name;
            else if(!job.stage){
                for(const [i,k] of ['a','b'].entries()){
                    const label=dist(me,spot[k])<=58?'我在':job.taken[i]?'TA 在':'走到';
                    controls.append(button('go-'+k,label+' '+'❶❷'[i],()=>trip(spot[k]),job.taken[i]?'':'gold'));
                }
            }else{
                desc=escort?(job.runner===seat?'带它走到朋友身边':'留在双心圈等朋友带它过来'):'把两份心意带到中间';
                const dest=target==='a'?spot.a:escort?spot.b:spot;
                if(target)desc=threadLabel(spot)+' · '+(escort&&job.runner!==seat?'等朋友过来':'跟着回信会合');
                const move=target?({a:'循声到 ❶',b:'顺风到 ❷',center:'到中间点灯'})[target]:escort?'去双心圈接应':'回到中间';
                controls.append(button('center',move,()=>trip(dest),'gold'));
            }
            controls.append(stop);
            dock.append(el('strong','',w[0]+' · '+desc),meter,controls);
        }else if(call){
            const label=call.whale?'去'+roamPlaces[call.whale.id].name+'看云鲸':call.id==null?call.fish?'想一起钓鱼':'邀请你过去看看':roamPlaces[call.id].name+' · '+wondersFromCall(g,call);
            const yes=actBtn('assist','On my way! 我来',{type:'answer',yes:true,n:call.n},'gold');
            const inZone=m.zone===call.zone;
            dock.append(el('strong','',m.names[them]+' · '+label),row(inZone?yes:button('visit-map','先回'+zoneLabel(call.zone),openMap),actBtn('later','晚点吧',{type:'answer',n:call.n,yes:false})));
        }else if(own){
            dock.append(row(el('span','',own.whale?roamPlaces[own.whale.id].name+' · 等 TA 回应':'已留路标 · 你可以继续逛'),button('pin',own.whale?'带路':'回去',()=>trip(own)),stop));
        }else if(site){
            const [what,,ask]=wonders[site.kind];
            dock.append(el('strong','',site.name+' · '+what),row(actBtn('call',ask,{type:'call',id:site.id},'gold'),
                site.gift?button('discovery','看猜想',visit):'',
                fish||m.harvesting?actBtn('invite',fish?'钓鱼':'采集',{type:'call',fish}):''));
        }else{
            const generic=actBtn('invite',fish?'叫 TA 来钓鱼':m.harvesting?'一起采集':'邀 TA 来这里',{type:'call',fish});
            if(recent)dock.append(row(button('keepsake','✦ '+wonders[memorial.kind][4],()=>open('album'),'gold'),button('book-here','约明天',plan),generic));
            else dock.append(row(el('small','','分头走走，找找微光'),generic));
        }
    }
    function wondersFromCall(g,c){
        return g.messages.find(v=>v.n===c.n)?.zh?.split(' · ')[1]||'有个新发现';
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
        get confirming(){return panelKey.startsWith('confirm');},
        visible,
        clear(){visible(false);panelKey=dockKey=draft='';m=null;msgN=0;bubble.hidden=true;this.panel(null,false);},
        mount(host){host.append(panel);panelKey='';},
        problem(message){
            const hint=panel.querySelector('small');
            if(hint){hint.textContent=message;hint.setAttribute('role','alert');}
        },
        panel(r,offline){
            const key=[r?.status,r?.code,offline].join('-');
            if(key===panelKey)return;
            panelKey=key;panel.replaceChildren();
            const cancel=button('cancel','取消',leave);
            if(!r){
                book.cards(panel,dates);
                const input=el('input');input.inputMode='numeric';input.placeholder='朋友的六位码';input.maxLength=6;
                const join=button('join','加入',()=>/^\d{6}$/.test(input.value)?connect('join',input.value):toast('请输入六位数字'));
                panel.append(row(button('create','邀请朋友',()=>connect('create'),'gold'),input,join),
                    el('small','','确认后共享位置和动态。仅告诉认识的朋友，随时可离开。'));
            }else if(r.status==='active'){
                panel.append(row(el('b','','和'+m.names[1-r.seat]+'同行中'),button('forget','结束同行',leave)));
            }else if(r.status==='confirm'&&!r.seat){
                panel.append(el('b','','有朋友带着你的会合码来了。'),row(button('accept','一起散步',()=>connect('accept',r.code),'gold'),button('decline','婉拒并换码',()=>connect('decline',r.code))));
            }else{
                panel.append(row(el('b','',r.seat?'等待对方确认…':'会合码 ',r.seat?'':el('output','',r.code)),cancel),
                    el('small','',r.seat?'对方同意后就能看见彼此。':'让朋友在私聊里输入会合码。'));
            }
            if(offline)panel.append(el('small','','网络中断，请稍后重试。'));
        },
        draw(model){
            m=model;
            const {me,peer,same,names,seat,g,activity}=m;
            const near=dist(me,peer)<115;
            const where=peer?(same?(near?'在身边':pointer(me,peer)+' '+Math.round(dist(me,peer)/20)+' 步'):zoneLabel(peer.zone)):'离线';
            info.textContent=names[1-seat]+' · '+where+(peer&&activity!=='在附近'?' · '+activity:'');
            find.disabled=!peer;
            const note=g.notes[1-seat];
            const r=g.reunion,p=g.plan;
            clue.hidden=!note&&!g.notes[seat]&&!p&&!r;
            const forTomorrow=p&&(!r||r.finish||!p.yes);
            clue.onclick=forTomorrow?plan:r?visit:chat;
            const unread=r?.letter&&!r.opened[seat];
            if(r&&!forTomorrow){
                const where=roamPlaces[unread?r.letter.id:r.route?.id??r.id];
                const ask=unread?(past()==='昨天'?'昨日来信':'那天的信'):r.request?'商量下一站':r.finish?'再约一次':r.sign?(r.visitor?'揭晓了':'交换线索'):r.route?'一起去':r.answers[1-seat]?'朋友的回应':past()+'的约定';
                clue.textContent=ask+' · '+where.name+(m.zone===where.zone?' '+pointer(me,where):'');
                if(note||g.notes[seat])clue.textContent+=' · 有藏信';
            }else if(p){
                clue.textContent=p.yes?(p.own?'已约好 · 信已藏好':'明天见 · 给 TA 藏封信'):p.from===seat?'等待朋友回应 · 查看':'明天的邀请 · 查看';
            }else if(!clue.hidden)clue.textContent=note?'✉ 朋友藏了封信  '+(m.zone===note.zone?pointer(me,note)+' '+Math.round(dist(me,note)/20)+' 步':zoneLabel(note.zone)):'✉ 信还在等朋友';
            layer.classList.toggle('with-note',!clue.hidden);
            const sig=JSON.stringify([m.today,!!peer,p?.n,p?.yes,p?.sealed,r?.request,r?.answers,r?.route,r?.thread,r?.guesses,r?.visitor,r?.met,r?.opened,r?.finish,!!(r?.letter&&byBook({...me,zone:m.zone,activity:'rest'},r.letter.id))]);
            if(sig!==signature){
                signature=sig;
                if(['visit','promise'].includes(mode))show(mode);
                else if(['cancel-date','write','counter'].includes(mode)&&!p)hide();
            }
            const last=g.messages.at(-1);
            if(last&&last.n!==msgN){
                msgN=last.n;until=Date.now()+(last.from===seat?4300:11000);
                bubble.replaceChildren(el('b','',last.from===seat?'我':names[last.from]||'✦'),' '+last.en,last.zh?el('small','',last.zh):'');
                bubble.classList.toggle('mine',last.from===seat);
            }
            bubble.hidden=Date.now()>until;
            showLog();paintDock();
        },
    };
}
