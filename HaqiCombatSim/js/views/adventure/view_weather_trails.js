import {lanternScene} from '../../roam_core.js';
import {badge,passage,predictions,sentLine,relayJournal} from './view_weather_relay.js';
import {mountRelayRun} from './view_relay_run.js';
import {parcel,relayQuestion} from '../../weather_relay_core.js';
import {el,button,modal} from './primitives.js';
import {guidedRoute,fronts,trailName,trailWords,recordsOf,trailRank,stake,ranks} from '../../weather_trails_core.js';
import {habitats,wildName} from '../../wildlife_core.js';
import {drawFront,drawBeacon,drawFieldPrint} from '../../adventure/renderer/weather_art.js';
import {mountWeatherRun} from './view_weather_run.js';

function art(w,h=w){
    const c=el('canvas','');c.width=2*w;c.height=2*h;
    c.getContext('2d').scale(2,2);
    return c;
}
function icon(r,size,restored){
    if(r.relay)return badge(r.relay,size);
    const c=art(size);
    drawBeacon(c.getContext('2d'),{...r,now:0,size,restored});
    return c;
}
function option(key,label,fn,cls='secondary'){
    const b=button(label,fn,cls);b.dataset.weather=key;return b;
}
export function createFrontView(tap){
    const sky=el('canvas','sky-layer'),banner=el('div','sky-banner');
    const host=el('div','sky-field',sky,banner);
    const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    let front=null,last=-1;
    function offer(r,alternate){
        front=r;last=-1;
        banner.replaceChildren();
        banner.hidden=sky.hidden=!r;
        if(!r)return;
        banner.dataset.sky=r.type;
        const f=fronts[r.type];
        const text=el('div','',el('b','',r.relay?habitats[r.relay.from].name+'的'+parcel(r.relay):r.rare?f.land+'又有动静':f.sign),
            el('span','',habitats[r.id].name+' · 改道去看'));
        banner.append(option('follow',[icon(r,54,false),text],()=>tap('follow'),'sky-choice'));
        if(alternate)banner.append(option('switch','换路',()=>tap('switch'),'sky-alt'));
        banner.append(option('skip','略过',()=>tap('skip'),'sky-alt'));
    }
    function follow(r){
        const title=el('strong','',fronts[r.type].sky+' · 正赶往'+habitats[r.id].name);
        banner.replaceChildren(icon(r,46,false),title);
    }
    function resume(r){
        banner.replaceChildren(option('follow',[icon(r,45,false),'回到'+fronts[r.type].land],()=>tap('follow'),'sky-choice'),
            option('skip','放弃',()=>tap('skip'),'sky-alt'));
    }
    function noFork(){banner.querySelector('[data-weather="switch"]')?.remove();}
    function position(now){
        if(!front||last>=0&&(now-last<74||quiet?.matches&&sky.width===host.clientWidth&&sky.height===host.clientHeight))return;
        last=now;
        const w=host.clientWidth,h=host.clientHeight;
        if(!w||!h)return;
        if(sky.width!==w||sky.height!==h){sky.width=w;sky.height=h;}
        const c=sky.getContext('2d');
        c.clearRect(0,0,w,h);
        drawFront(c,{...front,w,h,now:quiet?.matches?0:now,power:1});
    }
    offer(null);
    return {host,position,offer,follow,resume,noFork};
}
const row=(...items)=>el('div','wild-actions',...items);
const line=(...words)=>el('p','wild-line',...words);
function rankLine(save){
    const {level,miles,next,title,completed}=trailRank(save);
    const badge=el('div','road-rank',el('b','',title+' · '+miles+' 里'),el('span','','满级地标 '+completed+' / 22'));
    if(next){
        const progress=el('progress','');
        progress.max=next[0]-ranks[level][0];progress.value=miles-ranks[level][0];
        badge.append(progress,el('small','','还差 '+(next[0]-miles)+' 里 · '+next[2]));
    }else badge.append(el('small','',ranks[level][2]));
    return badge;
}
function fieldPrint(body,id,r){
    const c=art(320,400),place=habitats[id].name,name=trailName(r);
    c.classList.add('wild-canvas','wild-card','road-print');
    const words=[trailWords(r),['这条岔路，你会跟我走吗？','Would you take this detour with me?'],
        ['你猜我在哪里找到它的？','Can you guess where I found it?']];
    const relay=r.relay&&{...r.relay,source:habitats[r.relay.from].name};
    if(relay)words.splice(1,0,relayQuestion(r));
    let index=0;
    function paint(){
        const [zh,en]=words[index];
        drawFieldPrint(c.getContext('2d'),{...r,relay,place,name,zh,en});
        c.setAttribute('aria-label',[place,name,zh,en].join(' '));
    }
    paint();
    const swap=option('caption','换一句',()=>{index=(index+1)%words.length;paint();});
    const download=option('save','保存明信片',()=>{
        const a=el('a','');a.href=c.toDataURL('image/png');a.download=place+'-'+name+'.png';a.click();
    });
    body.append(c,row(swap,download));
}
const teach={flood:'水轮的节奏让小动物多停 1.4 秒。',gust:'风车把小动物引到镜头中央。',glow:'萤灯会照出正确的藏身处。'};
const nextScene=(r,guided=false)=>Object.keys(fronts).filter(k=>k!==r.type)[(r.seed%2)^(guided?1:0)];
export function renderTrip(root,page,save,send,exit){
    const {step,original,depth}=page;
    const id=page.trip?.id??page.id;
    const r=page.trip||page.record||recordsOf(save)[id],f=fronts[r?.type],p=habitats[id];
    const type=depth===2?nextScene(r,page.guided):r?.type;
    const item=r?.relay;
    const valley=item&&depth===1;
    const labels={journal:'旅途里的奇景',record:r&&trailName(r),brief:item?'远方的回响':r?.rare?f.land+'的回声':f?.land,
        run:valley?'送星过谷':fronts[type]?.move,choice:'要不要再往前？',summit:'越过了第二道难关',kept:page.record&&trailName(page.record),lost:'这条路比想象中险'};
    const body=modal(root,labels[step],p?p.name+'  /  '+(r.rare?'故地重游':f.sky)+'  ·  '+(step==='run'?'第 '+depth+' 段':f.land):'自然手帐  /  每处留一张最近的风景',{close:exit});
    body.parentNode.classList.add('wild-modal');
    body.classList.add('wild-page','weather-page');
    const action=(k,text,cls)=>option(k,text,()=>send(k),cls);
    const go=()=>action('home',original!=null?'回到'+habitats[original].name:'继续散步','primary');
    const back=()=>action('back','返回');
    if(step==='run'){
        if(valley){
            mountRelayRun(body,{...item,type:r.type,seed:r.seed,level:trailRank(save).level,
                kind:r.kind,variant:r.variant,cargo:parcel(item)},result=>send('finish',result));
            return;
        }
        mountWeatherRun(body,{type,kind:r.kind,variant:r.variant,seed:r.seed,level:trailRank(save).level,depth,rare:r.rare},result=>send('finish',result));
        return;
    }
    if(step==='journal'){
        body.append(row(back()),rankLine(save));
        relayJournal(body,save,send);
        const list=el('div','road-shelf');
        for(const [key,record] of Object.entries(recordsOf(save)).sort((a,b)=>b[1].day-a[1].day)){
            const sign=fronts[record.type].land+' · '+record.stage+'/3';
            list.append(option('record-'+key,[icon(record,60,true),el('div','',
                el('b','',habitats[key].name),el('span','',trailName(record)+' · '+sign))],()=>send('record',Number(key)),'wild-stop'));
        }
        body.append(list);
        return;
    }
    if(step==='kept'||step==='record'){
        const keep=step==='kept',rec=page.record||r;
        fieldPrint(body,id,rec);
        body.append(el('b','road-head',(keep?'里程 +'+page.gain+' · ':'')+f.land+' '+rec.stage+'/3　'+wildName(rec)));
        if(page.upgraded)body.append(el('b','road-award','成为'+trailRank(save).title+' · '+ranks[trailRank(save).level][2]));
        const promise=rec.stage===3?f.land+'已建成，你走过的路留下了风景。':
            rec.rare?'下次再来就能建成'+f.land+'。':'明天再来，这里可能出现「'+f.secret+'」。';
        if(keep)body.append(sentLine(save,page));
        if(rec.relay){
            const prev=rec.relay;
            const seen=Object.keys(save.wildlife.weather.keepsakes||{}).length;
            body.append(el('b','road-award',(prev.star?'带星 · ':'')+(page.fresh?'新珍藏':'远方的珍藏')+' '+seen+'/27 · 第 '+prev.hops+' 站'));
            if(!keep)body.append(passage(prev,rec.day));
            body.append(line(teach[r.type]+(prev.fromType!==r.type?'从远方带来的'+teach[prev.fromType]:'')));
        }else body.append(line(teach[r.type]+promise));
        if(keep)body.append(row(go(),original!==id&&action('local','看附近的脚印')),row(action('journal','翻看奇景')));
        else body.append(row(back()));
        body.append(rankLine(save));
        return;
    }

    const route=guidedRoute(save,r);
    const stake1=stake(r,1),stake2=page.guided?route.gain:stake(r,2);
    if(step==='brief'&&r.light){
        body.append(el('b','road-head',lanternScene(r.light).name+'照到了这里。'+wildName(r).split(' · ')[1]+'来带路了！'));
    }else if(step==='brief'&&r.river){
        const why={water:'倒流的水冲开一条小路',seed:'种子在路边开了花',harbor:'留在岸边的小舟还在这里'};
        body.append(el('b','road-head',why[r.river.gift]+'。'+wildName(r).split(' · ')[1]+'来带路了！'));
    }
    if(step==='brief'&&!r.light&&r.song){
        body.append(el('b','road-head',habitats[r.song.from].name+'的鲸歌传来了。'+wildName(r).split(' · ')[1]+'能带你走另一条路！'));
    }
    if(step==='brief'&&r.stage===3){
        const old=fronts[recordsOf(save)[r.id].type].land;
        const tune=el('div','river-remodel',el('small','',r.remodel?
            '收下时才把'+old+'改成'+f.land+'，仍为三级。':'这里的'+old+'已满级。想换一种天气和帮助吗？'));
        const choices=el('div','wild-actions');
        for(const [key,sky] of Object.entries(fronts)){
            const b=option('form-'+key,sky.land,()=>send('remodel',key),key===r.type?'primary':'secondary');
            b.setAttribute('aria-pressed',String(key===r.type));
            choices.append(b);
        }
        tune.append(choices,el('small','',teach[r.type]));
        body.append(tune);
    }
    if(item&&step==='brief'){
        body.append(el('div','road-banner '+r.type,icon(r,96,true),
            el('div','',el('b','',parcel(item)+'到了'+p.name),line('赶在'+f.sky+'散去之前，把它送过山谷。'))),
            passage(item,r.day),
            line('走到旗门可收下 '+stake1+' 里。绕去摘星，再多 2 里，明天它还能把体力传给下一站。'),
            row(action('begin','送星过谷','primary'),action('home',original===id?'先找脚印':original!=null?'回原路':'先离开')),
            rankLine(save));
        return;
    }
    body.append(el('div','road-banner '+r.type,icon(r,100,r.rare),
        el('div','',el('b','',wildName(r)),line(item?habitats[item.from].name+'送来的'+parcel(item)+(item.star?' · 摘到星了！':''):
            r.remodel?'这里将迎来'+f.land+'，它在另一头等你。':r.rare?'你上次修过的'+f.land+'，又有了动静。':f.sign+'，它在另一头等你。'))));
    if(step==='brief'){
        body.append(line(r.rare?'沿着旧路走走，看看「'+f.secret+'」怎么来的。':
            '先'+f.move+'，把「'+f.find+'」带回来修好'+f.land+'。'+teach[r.type]),
            el('b','road-head','走完第一段可收下 '+stake1+' 里，深入可得 '+stake2+' 里。'),
            row(action('begin',f.move,'primary'),action('home',original!=null?'回原路':'先离开')),rankLine(save));
    }
    if(step==='choice'){
        body.append(el('b','road-head','已找到'+trailName({...r,depth:1})+' · 暂存 '+stake1+' 里'));
        if(item)body.append(line(trailWords(r)[0]));
        body.append(predictions(save,r,route),
            line('前方天气变了。试试'+fronts[nextScene(r)].move+'，成功能带回 '+stake2+' 里'+(item?'并让新来物出发。':r.rare?'和双星奇景。':'和「'+f.deep+'」。')),
            line(item?'失手要重新过谷。已经收下的东西都在。':'失手会丢掉这次的发现和暂存里程，已入手帐的都在。'),
            row(action('bank','收下 '+stake1+' 里','primary'),action('push','冒险再走一段')));
        if(route)body.append(option('guide',[
            el('b','','跟'+wildName(r).split(' · ')[1]+'走 · '+fronts[nextScene(r,true)].move),
            el('span','',(r.light?'小舟点灯 · 跟着它走':r.river?(r.river.gift==='harbor'?'小舟护送 · 老家有空位就送蛋回去':'花溪带路'):r.song?'鲸歌引路 · 蛋偏爱安静的老路':'收齐 12 花色发现的路')+' · '+route.gain+' 里'+(route.bonus?'，地标多修一级':'，换一种挑战'))
        ],()=>send('guide'),'wild-care'));
    }
    if(step==='summit'){
        body.append(line(trailWords({...r,depth})[0]),row(action('bank','带回'+trailName({...r,depth})+' · +'+stake2+' 里','primary')));
    }
    if(step==='lost'){
        body.append(line(page.reason),el('b','road-head',depth===2?'刚才的 '+stake1+' 里和发现没能带回来。':'差一点就能带回第一件发现。'),
            line('手帐里的 '+trailRank(save).miles+' 里和照片都还在。'),
            row(action('retry','从第一段重试','primary'),action('home',original!=null?'回原路':'先离开')));
    }
}
