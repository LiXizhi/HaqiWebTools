import {riverAt} from '../../brook_core.js';
import {drawBoat,drawBrook} from '../../adventure/renderer/brook_art.js';
import {brookHeading,brookWords,future,wakeBanks,paintBrook} from './view_brook.js';
import {drawSong,drawMeeting} from '../../adventure/renderer/whalesong_art.js';
import {drawWildlife} from '../../adventure/renderer/wildlife_art.js';
import {songActions,songCaption,tomorrow,meetingPage} from './view_whalesong.js';
import {songFrame} from '../../whalesong_core.js';
import {habitats} from '../../wildlife_core.js';
import {el,button,modal} from './primitives.js';
import {roamPlaces} from '../../roam_places_core.js';
import {whalePlace as place,wakeEcho,wakeBenefit} from '../../skywhale_core.js';
import {drawPod,drawVista,drawWhale} from '../../adventure/renderer/skywhale_art.js';
import {flightPanel} from './view_skywhale_flight.js';

const sky={flood:'水车',gust:'风车',glow:'萤灯'};
const quiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const act=(key,label,tap,cls='secondary')=>{
    const b=button(label,tap,cls);b.dataset.wake=key;
    return b;
};
const line=t=>el('p','',t);
const row=(...items)=>el('div','wild-actions',items);
const route=r=>[...new Set([r.origin,r.via,r.id])].map(place).join(' → ');
function art(w,h){
    const a=el('canvas','wild-canvas');
    a.width=2*w;a.height=2*h;a.getContext('2d').scale(2,2);
    return a;
}
function animate(r){
    const a=art(320,145),c=a.getContext('2d'),reduce=quiet();
    let last=-100;
    function tick(ms){
        if(ms-last>=64){
            last=ms;
            drawVista(c,320,145,ms,{...r,reduce});
        }
        if(!reduce&&(!ms||a.isConnected))requestAnimationFrame(tick);
    }
    tick(0);
    return a;
}
export function createWhaleField(onAction){
    const host=el('div','wake-field'),bar=el('div','wake-bar');
    const group=art(320,164);
    const recall=act('recall','看云鲸',()=>onAction('recall'),'wake-recall');
    host.append(group,bar,recall);
    let last=-1;
    function banner(key,r,plan){
        bar.replaceChildren();bar.hidden=!key;
        bar.classList.toggle('wake-crossroads',key==='offer'&&!!plan?.brook);
        if(!key)return;
        const message=key==='offer'?(plan.old?'云鲸回来找你了':'一头鲸驮着'+sky[r.sky]+'飞过') :
            key==='travel'?(plan.song?'跟着歌声走':'跟上云鲸'):'它还在等你';
        const clue=key==='travel'?place(r.id):key==='resume'?'接着走 · '+place(r.id):'跟去'+place(r.id);
        const name=el('div','',el('b','',message),el('span','',clue));
        if(key==='offer'&&plan.brook){
            const b=plan.brook;
            if(!b.stage)bar.append(act('follow',name,()=>onAction('follow'),'wake-follow'));
            bar.append(act('brook',el('div','',el('b','',brookHeading(b)),el('span','',b.stage?'沿河找它':'跟小舟走')),
                ()=>onAction('brook'),'brook-follow'),act('pass','先赶路',()=>onAction('pass'),'wake-skip'));
        }else if(key==='travel')bar.append(plan.water?el('b','','沿溪去'+place(r.id)):name);
        else bar.append(act('follow',name,()=>onAction('follow'),'wake-follow'),
            act('pass',key==='offer'?'先赶路':'先告别',()=>onAction('pass'),'wake-skip'));
    }
    function position(c,ms,r,active,moving,offer,song,brook){
        if(!r){group.hidden=recall.hidden=true;return;}
        const w=host.clientWidth,h=host.clientHeight;
        const pos=c.save.position,site=roamPlaces[r.id];
        const a=c.renderer.worldToScreen(pos),p=c.renderer.worldToScreen(site);
        const distance=Math.hypot(site.x-pos.x,site.y-pos.y);
        const solo=offer||moving;
        const x=solo?w*.5+Math.min(72,w*.16)*(quiet()?0:Math.sin(ms/1100)):p.x;
        const y=solo?Math.max(134,Math.min(h*.36,a.y-127)):distance<=86?Math.max(82,Math.min(p.y-104,a.y-148)):p.y-96;
        group.hidden=x< -110||x>w+110||y<25||y>h-30;
        recall.hidden=active||distance>86||group.hidden;
        if(group.hidden)return;
        const anchor='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%)';
        group.style.transform=anchor;
        recall.style.transform=anchor+' translateY(48px)';
        if(ms-last<70)return;
        last=ms;
        const g=group.getContext('2d'),reduce=quiet();
        g.clearRect(0,0,320,164);
        if(active&&song)drawWildlife(g,{kind:song.kind,variant:song.variant,x:160,y:105,size:78,now:reduce?0:ms,pose:2,face:p.x<a.x?-1:1});
        else if(solo&&brook){
            if(offer)drawWhale(g,104,79,138,ms,{...r,flip:false,reduce});
            drawBoat(g,offer?227:160,137,113,ms,brook,reduce);
        }
        else if(solo)drawWhale(g,160,84,151,ms,{...r,flip:p.x<a.x,reduce});
        else{
            drawPod(g,0,0,320,164,ms,{...r,reduce});
            if(brook)drawBrook(g,0,0,320,164,ms,brook,reduce);
            else drawSong(g,0,0,320,164,ms,song,reduce);
        }
    }
    return {host,banner,position};
}
function phrases(r){
    const result=r.style==='lost'?['我没追上，它却掉头回来找我。','I lost sight of it, but it came back for me.']:
        r.fish?['一条金鱼把我们带离了原路。','A golden fish led us off the trail.']:
        r.style==='rest'?['我让它在这里打了个盹。','I let the whale take a nap here.']:
        r.style==='wild'?['我们穿过逆风，天上下起星星。','We flew into the wind and it rained stars.']:
            ['鲸群跟着我走了顺风的小路。','The whales followed me on a gentle breeze.'];
    return [result,
        r.fish?['见到那条鱼，你会跟过去吗？','Would you have followed that fish?']:
            ['换作你，会在哪儿停下来？','Where would you have stopped?'],
        ['来'+place(r.id)+'吧，带你看云鲸！','Meet me '+roamPlaces[r.id].en+'. Let’s go whale watching!']];
}
function postcard(body,r,song,brook){
    const a=art(320,335),c=a.getContext('2d'),lines=brook?brookWords(brook):phrases(r);
    a.classList.add('wake-card');
    const captions=songCaption(song);
    if(captions)lines.splice(0,2,...captions);
    let k=0;
    function draw(){
        c.fillStyle='#0f4653';c.fillRect(0,0,320,335);
        c.fillStyle='#ffde89';c.font='bold 15px sans-serif';c.textAlign='left';
        c.fillText('哈奇世界   /   '+(brook?'倒流花溪':'云鲸过境'),14,23);
        c.font='12px sans-serif';c.textAlign='right';c.fillText(new Date(r.day*86400000).toISOString().slice(0,10).replaceAll('-','.'),306,22);
        c.save();c.translate(0,34);
        if(k!==2&&['duet','chorus'].includes(song?.phase)){
            c.scale(1,160/185);
            drawMeeting(c,song,habitats[song.to].theme,songFrame(song,0,true),0,true);
        }else{
            drawVista(c,320,160,0,{...r,reduce:true});
            if(brook)drawBrook(c,0,0,320,160,0,brook,true);
            else drawSong(c,0,0,320,160,0,song,true);
        }
        c.restore();
        c.fillStyle='#fff3d6';c.fillRect(6,194,308,135);
        c.textAlign='center';c.font='bold 14px sans-serif';c.fillStyle='#155152';c.fillText(k!==2&&['duet','chorus'].includes(song?.phase)?place(r.id)+'的歌声 → '+place(song.to):route(r),160,218,289);
        c.fillStyle='#653515';c.fillText(lines[k][0],160,248,290);
        c.font='italic bold 16px Georgia,serif';
        let y=278,text='';
        for(const token of lines[k][1].split(' ')){
            if(c.measureText(text+' '+token).width>279){c.fillText(text,160,y);y+=21;text='';}
            text+=(text?' ':'')+token;
        }
        c.fillText(text,160,y);
        a.setAttribute('aria-label',[route(r),...lines[k]].join(' / '));
    }
    draw();
    body.append(a,row(act('caption','换一句',()=>{k=(k+1)%lines.length;draw();}),
        act('save','保存邀请卡',()=>{
            const link=el('a');link.href=a.toDataURL('image/png');
            link.download='云鲸过境-'+place(r.id)+'.png';link.click();
        })));
}
export function paintSkywhale(root,page,save,send,close,day){
    const {step,here:r,plan,original,ways,way,flight,to}=page;
    const previous=page.back;
    const song=save.wildlife?.wake?.song;
    const atHome=Math.hypot(save.position.x-habitats[r.id].x,save.position.y-habitats[r.id].y)<=86;
    const brook=save.wildlife?.wake?.brook;
    const name=page.brook?({creek:brookHeading(page.brook),bank:'小舟靠近'+place(r.id),puzzle:page.deep?'穿雾捞花种':'把溪水引向哪边？',drifting:'小舟出发了'})[step]:step==='meeting'?'歌声来自'+place(song.to):step==='flight'?'带鲸穿云':step==='land'?(to.style==='lost'?'它掉头了！':flight.fish?'飞鱼拐了个弯':'穿过去了！'):
        step==='perch'?(r.style==='lost'?'原来它在这里等我':r.bond===1?'它想在哪儿安家？':r.bond===3?'整群鲸都来了':'又有小鲸跟上了'):'云鲸住在'+place(r.id);
    const body=modal(root,name,(page.brook||brook&&['memory','kept'].includes(step)?'倒流花溪':'云鲸过境')+'  /  '+place(r.id),{close});
    body.parentNode.classList.add('wild-modal');
    body.classList.add('wild-page','wake-main');
    const cmd=(k,label,value,cls)=>act(k,label,()=>send(k,value),cls);
    const resume=()=>cmd('resume',original!=null?'回到'+habitats[original].name:'接着逛');
    if(page.brook)return paintBrook(body,page,cmd,resume,send);
    if(step==='meeting'){
        if(page.miss)body.append(line('只拍到一片影子，再等一等。'));
        return meetingPage(body,song,send,resume);
    }
    if(step==='flight')return flightPanel(body,page,send);
    if(step==='land'){
        body.append(animate(to),line(to.style==='lost'?'风太急了，鲸群散开了。第一头鲸游回了出发的地方。':
            flight.fish?'金色飞鱼把鲸引向了'+place(to.id)+'，没去原定的'+place(way.id)+'。':
                '你带它穿过了'+flight.step+'道云环，它在'+place(to.id)+'等你。'),
            cmd('cross','去'+place(to.id)+'找它',null,'primary'));
        return;
    }
    if(step==='perch'){
        body.append(animate(r));
        if(r.bond===1&&r.style!=='lost'){
            body.append(line(wakeEcho(plan)));
            if(plan.old&&brook&&future(brook,'今天'))body.append(el('strong','song-hint',future(brook,'今天')));
            if(plan.old&&tomorrow(song))body.append(el('strong','song-hint',tomorrow(song)));
        }else{
            const river=riverAt(save.wildlife.wake,r.id,r.day);
            const when=river?.day===r.day-1?'昨天':'上次';
            const found=river?.gift==='water'?'找到泉眼了！'+when+'的水从石缝里冒了出来。':
                river?.gift==='seed'?'找到花径了！'+when+'的种子开成了一条路。':null;
            body.append(el('b','',route(r)),line(found||phrases(r)[0][0]));
        }
        if(plan.brook&&r.bond===1&&r.style==='rest')body.append(cmd('creek',brookHeading(plan.brook)+' · 跟小舟走'));
        body.append(cmd('stay',[el('b','','就停在'+place(r.id)),el('span','',wakeBenefit(r))],null,'wake-stay'));
        if(r.style!=='lost'&&ways.length){
            body.append(el('small','',r.bond===1?'再飞一段，找失散的小鲸。失手就回到这里。':
                '再飞一段能引来鲸群。失手会失去小鲸，退回'+place(r.origin)+'。'));
            for(const branch of ways){
                const lead=branch.style==='calm'?'顺风':'逆流';
                const detail=branch.gates.length+' 环 · '+(branch.shield?'能挡 '+branch.shield+' 次风':'不能失误')+
                    (branch.style==='calm'?' · 明天慢半秒':' · 明天预知鱼群');
                body.append(cmd(branch.style,[el('b','',lead+'去'+place(branch.id)),el('span','',detail)],branch,'wild-care'));
            }
        }
        body.append(resume());
    }else{
        songActions(body,song,cmd,day===r.day,atHome);
        if(brook)body.append(el('p','song-message',wakeBanks(brook)+future(brook,day===r.day?'明天':'今天')));
        postcard(body,r,song,brook);
        body.append(line(wakeBenefit(r)),
            el('small','','在同一座岛和朋友「同行」时，可用路标邀请对方来这里。下一次安家会换掉这个落脚处。'));
        if(step==='memory'){
            if(save.zone===roamPlaces[r.id].zone)body.append(cmd('visit','去'+place(r.id)+'看看',null,'primary'));
            else body.append(line('它正在'+(roamPlaces[r.id].zone==='camp'?'魔法营地':'哈奇岛')+'等你。'));
            if(previous)body.append(cmd('back','返回手帐'));
        }else body.append(row(resume(),atHome?act('local','留下看鲸',close,'primary'):cmd('visit','回去看鲸',null,'primary')));
    }
}
