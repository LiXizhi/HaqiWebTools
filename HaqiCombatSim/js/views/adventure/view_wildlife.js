import {drawRelayMark} from '../../adventure/renderer/relay_art.js';
import {parcel} from '../../weather_relay_core.js';
import {drawBeacon} from '../../adventure/renderer/weather_art.js';
import {fronts,trailRank} from '../../weather_trails_core.js';
import {postcardNotes} from '../../wildlife_notes_core.js';
import {el,button,modal} from './primitives.js';
import {drawWildlife} from '../../adventure/renderer/wildlife_art.js';
import {drawHabitat,drawPostcard} from '../../adventure/renderer/wildlife_landscape.js';
import {fieldSkills,habitats,photoKey,wildlife,trailGifts,wildName,wildVisit,focusPose,sighting,lanes} from '../../wildlife_core.js';

const reduce=()=>globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function canvas(w,h){
    const art=el('canvas','wild-canvas');
    art.width=w*2;art.height=h*2;
    art.getContext('2d').scale(2,2);
    return art;
}
function animal(key){
    const [kind,v]=key.split('-');
    return {kind,variant:Number(v)};
}
function stamp(info,size,stage='animal'){
    const art=canvas(size,size);
    drawWildlife(art.getContext('2d'),{...info,x:size/2,y:size/2,size,stage});
    return art;
}
function action(key,text,click,cls='secondary'){
    const b=button(text,click,cls);
    b.dataset.wild=key;
    return b;
}
const group=(...items)=>el('div','wild-actions',...items);
const line=text=>el('p','wild-line',text);
const photoTitle=(v,pose)=>pose===2?wildlife[v.kind].pose:pose===1?'林间留影':'藏在叶子后';
const points=['探头照','近照','特写'];
const careText={food:'留一盘果子',nest:'搭个草窝'};
const promise={food:'明天它会请一位蜜金色的新朋友来。',nest:'明天再来，窝里会多一只花色不同的幼崽。'};
const sprite={'圆石':['#779895','#c2d8ce','◆'],'紫花':['#74478c','#e7b7ff','✿'],'青叶':['#116954','#bdfc83','❧'],'蘑菇':['#b44220','#ffdab0','●']};
export function createWildField({inspect,release,album,trace}){
    const host=el('div','wild-field');
    let pins=[],follower,last=0;
    function update({rows,trail,buddy,skills}){
        host.replaceChildren();pins=[];follower=null;
        if(buddy&&!trail){
            follower=action('friend',stamp(animal(buddy),45),album,'wild-friend');
            follower.setAttribute('aria-label','和'+wildName(animal(buddy))+'翻看手帐');
            host.append(follower);
        }
        function pin(p,label,key,tap,art,extra,draw){
            const b=action(key,[art,el('span','',label)],tap,'wild-pin '+extra);
            b.hidden=true;
            host.append(b);pins.push({p,b,draw});
        }
        if(trail){
            trail.spots.forEach((s,i)=>{
                const [fill,edge,mark]=sprite[s.name];
                const sign=el('i','',mark);sign.style.setProperty('--color',fill);sign.style.setProperty('--light',edge);
                const miss=i===trail.miss;
                const lit=(trail.landmark==='glow'||trail.echo==='glow')&&s.right;
                const light=skills.helper==='fox'&&s.right;
                pin(s,miss?'找过了':lit?'萤灯 · '+s.name:light?'尾灯 · '+s.name:s.name,'spot-'+i,()=>inspect(trail.id,i),sign,'wild-choice'+(miss?' searched':''));
            });
            const clue=el('div','wild-clue',el('div','',
                el('b','',trail.miss!=null?'这里只有旧脚印，再找找。':trail.detail||'草丛动了一下，往哪儿跑了？'),
                el('strong','',trail.clue)),action('release','先走了',release,'wild-out'));
            if(skills.total)clue.append(action('album','手帐',album,'wild-out'));
            host.append(clue);
        }else for(const p of rows){
            const v=p.visit;
            const art=canvas(61,61),c=art.getContext('2d');
            if(p.arrival){
                pin(p,parcel(p.arrival)+' · 来自'+habitats[p.arrival.from].name,'flow-'+p.id,()=>trace(p.id),art,'rare',now=>{
                    c.clearRect(0,0,61,61);
                    drawRelayMark(c,{...p.arrival,star:p.arrival.bright,size:61,now});
                });
                continue;
            }
            const tag=v.previous?'有回礼':v.today?wildlife[v.kind].name:
                p.required?'隐秘足迹':skills.guide&&!skills.known.includes(photoKey(v))?'新花色':'小脚印';
            pin(p,v.landmark?fronts[v.landmark].land+' · '+tag:tag,'track-'+p.id,()=>inspect(p.id),art,v.previous||tag==='新花色'?'rare':v.today?'found':'',now=>{
                c.clearRect(0,0,61,61);
                if(v.landmark){drawBeacon(c,{type:v.landmark,size:61,now,restored:true});return;}
                drawWildlife(c,{...v,x:30.5,y:30.5,size:60,stage:v.today?'animal':'track',now});
            });
        }
    }
    function position(renderer,position,now,moving){
        const w=host.clientWidth,h=host.clientHeight;
        // On short screens the tall clue can cover both the object and its
        // touch area. Keep the pointer on the same side of the trail.
        const clue=h<=680&&pins.length===2&&!pins[0].draw?host.querySelector('.wild-clue'):null;
        const above=clue?.offsetTop;
        const below=clue&&above+clue.offsetHeight;
        const redraw=now-last>95;
        const clock=redraw&&reduce()?0:now;
        if(redraw)last=now;
        for(const {p,b,draw} of pins){
            let {x,y}=renderer.worldToScreen(p);
            const off=x<10||x>w-10||y<94||y>h-Math.min(172,h*.22);
            if(draw&&off){if(!b.hidden)b.hidden=true;continue;}
            if(draw&&(b.hidden||redraw))draw(clock);
            if(b.hidden)b.hidden=false;
            x=Math.min(w-34,Math.max(34,x));y=Math.max(92,Math.min(h-52,y));
            if(clue){
                const margin=Math.min(w/2,Math.max(35,b.offsetWidth/2+4));
                x=Math.max(margin,Math.min(w-margin,x));
                if(y>=above-38&&y<=below+38)y=above<h/2?below+38:above-38;
            }
            if(p.arrival){
                // Keep the token anchored to the terrain. Only the place
                // name slides in when a moving camera catches the edge.
                const shift=Math.min(w-95,Math.max(95,x))-x;
                b.lastElementChild.style.transform='translateX('+Math.round(shift)+'px)';
            }
            b.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%)';
        }
        if(follower){
            const {x,y}=renderer.worldToScreen(position);
            const hop=moving&&!reduce()?Math.abs(Math.sin(now/100))*10:0;
            const side=pins.some(pin=>{const pt=renderer.worldToScreen(pin.p);return pt.x>x+6&&pt.x<x+93&&Math.abs(y-pt.y)<55;})?-83:38;
            follower.style.transform='translate('+Math.round(x+side)+'px,'+Math.round(y-13-hop)+'px)';
        }
    }
    return {host,update,position};
}

function camera(body,v,skills,send){
    const art=canvas(320,185),c=art.getContext('2d'),start=performance.now();
    const status=el('strong','wild-status');
    const lens=el('div','wild-lens',art, status);
    const choices=el('div','wild-focus gui-tabs');
    const capture=action('shoot','按下快门',()=>send('shoot',focusPose(frame,selected,skills.wide)),'primary');
    const quiet=reduce();
    let selected=1,frame,last=-1;
    function select(i){
        selected=i;
        [...choices.children].forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
        repaint(performance.now(),true);
    }
    for(const [i,text] of ['左边','中间','右边'].entries())choices.append(action('aim-'+i,text,()=>select(i),''));
    art.onclick=e=>select(Math.min(2,Math.floor(e.offsetX/art.clientWidth*3)));
    const rank=wildlife[v.kind];
    const help=v.landmark==='gust'||v.echo==='gust'?'风车把小动物引到正中间。':skills.helper==='bird'?'星羽雀在'+['左边','中间','右边'][v.lane]+'盘旋！':trailGifts[skills.helper];
    body.append(lens,choices,line((help||rank.tip)+' 点画面移动取景框，亮金时拍下「'+rank.pose+'」。'),
        group(capture,action('paths','先去别处',()=>send('paths'))));
    if(v.landmark==='flood'||v.echo==='flood')body.append(el('b','road-head','水车桥让招牌动作多停 1.4 秒。'));
    if(v.detail)body.append(line(v.detail));
    body.append(el('small','','没拍好可以重拍。'+(skills.wide?'已装上广角镜。':'拍到两种特写后，取景框会变宽。')));
    function repaint(now,force){
        if(!force&&now-last<40)return;
        last=now;
        frame=sighting({...v,slow:skills.helper==='turtle'},now-start,quiet);
        const pose=focusPose(frame,selected,skills.wide);
        c.clearRect(0,0,320,185);
        drawHabitat(c,{...v,other:v.company,...frame,now:quiet?0:now});
        const radius=skills.wide?62:38;
        c.save();c.lineWidth=3;c.strokeStyle=pose===2?'#ffdd4e':'#fffcef';
        c.shadowColor='#102e33';c.shadowBlur=3;
        for(const x of [-1,1])for(const y of [-1,1]){
            const a=lanes[selected]+x*radius,b=98+50*y;
            c.beginPath();c.moveTo(a-x*16,b);c.lineTo(a,b);c.lineTo(a,b-y*16);c.stroke();
        }
        c.restore();
        const text=pose===2?rank.pose+' · 就是现在':pose===1?'它靠近了':'找找它会停在哪里';
        if(status.textContent!==text)status.textContent=text;
        status.classList.toggle('gold',pose===2);
    }
    select(1);
    function tick(now){
        if(!art.isConnected)return;
        repaint(now,false);requestAnimationFrame(tick);
    }
    if(!quiet)requestAnimationFrame(tick);
}

function postcard(v,pose){
    const captions=postcardNotes(v);
    let pick=0;
    const art=canvas(320,400);
    art.classList.add('wild-card');
    const data={...v,pose,name:wildName(v),other:v.company,
        date:new Date(v.day*86400000).toISOString().slice(0,10).replaceAll('-','.')};
    const ctx=art.getContext('2d');ctx.resetTransform();
    function draw(){
        const [zh,en]=captions[pick];
        drawPostcard(ctx,{...data,zh,en});
        art.setAttribute('aria-label',[data.name,data.place,zh,en].join(' '));
    }
    draw();
    const swap=action('caption','换一句',()=>{pick=(pick+1)%captions.length;draw();});
    const save=action('export','保存明信片',()=>{
        const link=el('a');link.href=art.toDataURL('image/png');
        link.download=wildName(v)+'-'+data.date+'.png';link.click();
    });
    return {art,save,swap};
}

export function renderWildPage(root,page,save,day,send,exit){
    const {mode,visit:v,pose,key,back}=page;
    const skills=fieldSkills(save);
    const album=save.wildlife?.album||{};
    const title={paths:'沿着脚印走',album:'我的自然手帐',camera:v&&wildlife[v.kind].name,
        print:v&&photoTitle(v,pose),result:v&&wildName(v),detail:key&&wildName(animal(key))}[mode];
    const body=modal(root,title,v?v.place+'  /  '+(mode==='camera'?'轻轻靠近':'野外观察'):
        '林间来客  /  '+skills.total+' 处足迹  ·  '+skills.colors+' 种花色',{close:exit});
    body.parentNode.classList.add('wild-modal');
    body.classList.add('wild-page');
    const paths=()=>action('paths','找下一串脚印',()=>send('paths'),'primary');
    const book=()=>action('album','看手帐',()=>send('album'));
    const returnBtn=()=>back&&action('back','回到刚才',()=>send('back'));
    function buddy(k){
        if(!skills.friend)return el('small','','在两处留下照片，就能邀请小动物陪你散步。');
        return action('lead',save.wildlife.buddy===k?'让它回家':'陪我散步',()=>send('lead',k));
    }
    if(mode==='camera'){
        camera(body,v,skills,send);
    }else if(mode==='print'){
        const art=canvas(320,185);
        drawHabitat(art.getContext('2d'),{...v,x:160,pose,now:0,other:v.company});
        body.append(art,line((pose===2?'这就是它的招牌动作！':pose===1?'拍到了近照。':'它还藏在叶子后面。')+' 手帐会留下拍得最好的一张。'),
            el('strong','','在'+v.place+'留点什么？'));
        for(const [care,title] of Object.entries(careText)){
            body.append(action(care,[el('b','',title),el('span','',promise[care])],()=>send('care',care),'wild-care'));
        }
        body.append(group(action('retry','再拍一次',()=>send('retry'))));
    }else if(mode==='result'||mode==='detail'){
        const detail=mode==='detail';
        const best=detail?album[key]:null;
        const item=detail?{...animal(key),...best,company:best.other&&animal(best.other),place:habitats[best.id].name,theme:habitats[best.id].theme}:v;
        const k=photoKey(item),result=page.result;
        const card=postcard(item,detail?best.pose:pose);
        const flag=result?.fresh?'手帐新收录':result?.improved?'已换上更好的照片':detail?'手帐珍藏':'足迹已记录';
        body.append(el('div','wild-spread',card.art,el('div','wild-caption',
            el('b','',flag+' · '+points[detail?best.pose:pose]),
            item.company&&line('同框的还有'+wildName(item.company)+'！'),
            !detail&&line(careText[page.care]+'。'+promise[page.care]),
            ...(page.gains||[]).map(m=>el('b','wild-award',m)),
            (page.notice||save.wildlife.buddy===k)&&line((page.notice||'')+(save.wildlife.buddy===k?trailGifts[item.kind]:'')))));
        body.append(group(paths(),book()),group(card.swap,card.save),group(buddy(k),
            !detail&&action('retry','重拍或改心意',()=>send('retry'))));
    }else if(mode==='album'){
        const grid=el('div','wild-grid');
        const rank=trailRank(save);
        body.append(group(paths(),returnBtn()));
        const home=save.wildlife?.wake?.last;
        if(home)body.append(action('remember','云鲸在'+habitats[home.id].name+' · 邀朋友一起看',()=>send('remember')));
        if(rank.miles)body.append(action('journal','旅途奇景 · '+rank.title+'　'+rank.miles+' 里',()=>send('journal')));
        body.append(line('走过 '+skills.total+' / '+habitats.length+' 处  ·  花色 '+skills.colors+' / 12  ·  特写 '+skills.best),
            grid);
        for(const kind of Object.keys(wildlife)){
            for(let variant=0;variant<3;variant++){
                const target={kind,variant},k=photoKey(target),best=album[k];
                const pic=action('photo-'+k,[stamp(target,64),el('span','',wildName(target)),
                    el('small','',best?(save.wildlife.buddy===k?'在身边 · ':'')+points[best.pose]:'尚未见过')],()=>send('detail',k),'wild-cell');
                pic.disabled=!best;grid.append(pic);
            }
        }
        body.append(line('两处足迹能邀请伙伴，四处和七处会发现新栖息地。收齐四种花色后，没拍过的会留下金色提示。两种特写解锁广角镜。'));
    }else if(mode==='paths'){
        body.append(group(book(),returnBtn()));
        const places=habitats.filter(p=>p.zone===save.zone&&p.required<=skills.total);
        const dist=p=>Math.hypot(p.x-save.position.x,p.y-save.position.y);
        const rows=places.map(p=>{
            const v=wildVisit(save,p.id,day);
            const fresh=skills.guide&&!album[photoKey(v)];
            const hint=v.today?wildlife[v.kind].name+' · '+(v.today.care==='food'?'果盘':'草窝'):
                v.previous?'有回礼':fresh?'没见过的花色':p.required?'隐蔽足迹':'草叶还在动';
            return {p,hint,order:(v.today?4:v.previous?0:fresh?1:2)*10000+dist(p)};
        }).sort((a,b)=>a.order-b.order);
        const next=skills.total<4?4:skills.total<7?7:0;
        body.append(line(rows.every(r=>r.order>=40000)?'附近都看过啦。明天回来找回礼，或打开原来的地图去另一座岛。':
            next?'选个地方，沿路走过去。再发现 '+(next-skills.total)+' 处，营地会出现两串隐秘足迹。':'挑一个方向。其他岛上的踪迹，得亲自去看看。'));
        const list=el('div','wild-list');
        for(const {p,hint} of rows)list.append(action('go-'+p.id,[el('strong','',p.name),
            el('span','',hint),el('b','','›')],()=>send('go',p.id),'wild-stop'));
        body.append(action('map','打开世界地图',()=>send('map')),list,line(save.zone==='camp'?'哈奇小镇也有足迹。可以从原有的世界地图前往。':'魔法营地里也有小动物，记得回去看看。'));
    }
}
