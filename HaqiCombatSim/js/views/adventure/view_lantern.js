import {glowAt,placeKept} from '../../lantern_core.js';
import {el,button,modal} from './primitives.js';
import {habitats,wildlife} from '../../wildlife_core.js';
import {paintPool,signName,sourceName} from './view_starwake.js';
import {canSendStar} from '../../starwake_core.js';
import {drawStarwake,drawWisp} from '../../adventure/renderer/starwake_art.js';
import {lanternScene,lanternName,starwakeScene,fireflyScene} from '../../roam_core.js';
import {drawGarden,drawMoth} from '../../adventure/renderer/firefly_art.js';
import {mothName,pollenName} from '../../firefly_core.js';
import {paintThread} from './view_firefly.js';
import {rayName} from './view_star_ray.js';
import {drawLantern} from '../../adventure/renderer/lantern_art.js';
import {drawBoat} from '../../adventure/renderer/brook_art.js';
import {paintDive} from './view_lantern_dive.js';
import {paintFlight,paintLanding} from './view_starflight.js';
import {drawRay} from '../../adventure/renderer/star_ray_art.js';

const place=id=>habitats[id].name;
const title=(v,depth)=>lanternScene({...v,depth}).name;
const quiet=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function art(height){
    const a=el('canvas','wild-canvas');
    a.width=640;a.height=height*2;a.getContext('2d').scale(2,2);
    return a;
}
function action(key,text,tap,cls='secondary'){
    const b=button(text,tap,cls);b.dataset.lamp=key;return b;
}
function traveler(v){
    return wildlife[v.kind].name+'从'+place(v.origin)+'划来了';
}
export function createLanternField(select){
    const host=el('div','wake-field lamp-field'),bar=el('div','wake-bar lamp-bar');
    const scene=art(164);
    let visiting,focus,last=-100;
    bar.hidden=scene.hidden=true;
    host.append(scene,bar);
    function banner(key,v,whale){
        visiting=v;
        bar.replaceChildren();
        bar.hidden=!key;
        if(!key)return;
        if(key==='flutter'){
            bar.append(action('flutter',el('div','',el('b','',v.picked!==null?'花粉还在等你':mothName(v)+'叼着一粒星光'),
                el('span','',place(v.origin)+'飞来 · 去'+place(v.id))),()=>select('flutter'),'brook-follow'),
                action('skip','先赶路',()=>select('skip'),'wake-skip'));
            return;
        }
        if(key==='flower'){
            bar.append(el('b','',v.bloom?'去'+place(v.id)+'看'+fireflyScene(v).name:'跟着'+mothName(v)+'去'+place(v.id)));
            return;
        }
        if(key==='trace'){
            bar.append(action('trace',el('div','',el('b','',v.moves.length?'还有没接到的灯':signName(v)),
                el('span','',sourceName(v)+' · 去'+place(v.id)+'看看')),()=>select('trace'),'brook-follow'),
                action('skip','先赶路',()=>select('skip'),'wake-skip'));
            return;
        }
        if(key==='chase'){
            bar.append(el('b','',v.board?'跟着星光去'+place(v.id):'去'+place(v.id)+'看'+starwakeScene(v).name));
            return;
        }
        if(key==='fly'||key==='travel'){
            bar.append(el('b','',(key==='fly'?'跟着星光去':'随小舟去')+place(v.id)));return;
        }
        const hint=v.star?'小鳐在等你收星':v.friend?rayName(v.friend)+'来找你了':v.moves.length?'小舟还在等你':v.pass===2?'小舟又来接你了':v.source==='water'?'守岸小舟捎来月光':'守岸小舟捎来花瓣';
        bar.append(action('follow',el('div','',el('b','',hint),el('span','','去'+place(v.id)+(v.star?'接它':v.friend?'看星':'潜水'))),
            ()=>select('follow'),'brook-follow'));
        if(whale)bar.append(action('whale','看云鲸',()=>select('whale'),'wake-skip'));
        bar.append(
            action('skip','先赶路',()=>select('skip'),'wake-skip'));
    }
    function position(c,ms,active){
        const {lantern,keepsake,starwake}=c.save.wildlife||{};
        const grove=starwake?.view;
        const garden=c.save.wildlife?.firefly?.view;
        const dist=v=>v&&habitats[v.id].zone===c.save.zone?
            Math.hypot(c.save.position.x-habitats[v.id].x,c.save.position.y-habitats[v.id].y):Infinity;
        // Two visits can share a map point but show different families.
        // Keep the one just visited on screen until the player walks away.
        if(focus&&(dist(focus)>360||(focus.bloom?garden?.day!==focus.day||garden.id!==focus.id:
            focus.rare!=null?grove?.day!==focus.day||grove.id!==focus.id:!placeKept(c.save.wildlife,focus))))focus=null;
        const nearest=dist(keepsake)<dist(lantern)?keepsake:lantern;
        const best=dist(grove)<dist(nearest)?grove:nearest;
        const v=active?visiting:focus?(focus.bloom?garden:focus.rare!=null?grove:keepsake):dist(garden)<=dist(best)&&garden?garden:best;
        scene.hidden=true;
        if(!v||habitats[v.id].zone!==c.save.zone)return;
        const p=c.renderer.worldToScreen(habitats[v.id]),h=host.clientHeight,w=host.clientWidth;
        const x=active?w/2:p.x,y=active?Math.max(186,h*.28):p.y-128;
        if(x< -128||x>w+128||y<15||y>h-20)return;
        scene.hidden=false;
        scene.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%)';
        if(ms-last<66)return;
        last=ms;
        const g=scene.getContext('2d'),reduce=quiet();
        g.clearRect(0,0,320,164);
        if(v.bloom)drawGarden(g,0,0,320,164,ms,v,reduce);
        else if(v.color)drawMoth(g,160,82,112,ms,v,reduce);
        else if(v.board)drawWisp(g,160,82,134,ms,v,reduce);
        else if(v.rare!=null)drawStarwake(g,0,0,320,164,ms,v,reduce);
        else if(active&&(v.star||v.flight))drawRay(g,160,100,104,ms,v.sail||v.friend.sail,reduce);
        else if(active){
            drawBoat(g,160,148,112,ms,v,reduce);
            if(v.friend)drawRay(g,102,73+(reduce?0:9*Math.sin(ms/440)),72,ms,v.friend.sail,reduce);
        }
        else drawLantern(g,0,0,320,164,ms,v,reduce);
    }
    return {host,banner,position,focusOn(v){focus=v;last=-100;}};
}

function postcard(body,v,pinned,grove=false){
    const a=art(318),ctx=a.getContext('2d'),scene=v.bloom?fireflyScene(v):grove?starwakeScene(v):lanternScene(v);
    a.classList.add('wake-card','lamp-print');
    const sight=scene.name,route=place(v.origin)+' → '+place(v.id);
    const intro={
        月贝灯:['把月亮藏进贝壳里了。','I found the moon in a shell!'],
        星河水母:['一片星空在水下游。','The stars were swimming under me!'],
        睡莲秋千:['花里藏着一架秋千。','A flower gave me a swing!'],
        飞树花园:['树真的能飞！','I saw a garden fly!']
    }[sight];
    const lines=[v.flight||grove?scene.a.slice().reverse():v.sail?['小鳐找到家人了！','The little ray found its family!']:intro,v.sail||grove?scene.q.slice().reverse():v.depth===2?['你会跟着我潜下去吗？','Would you dive with me?']:
        ['你会把它留下吗？','Would you keep it too?'],
        pinned?['在'+place(v.id)+'给你留了这处风景。','I saved this view for you. Meet me '+habitats[v.id].en+'!']:
            ['来'+place(v.id)+'看'+(grove?scene.name:lanternName(v))+'吧！','Meet me '+habitats[v.id].en+'. Come see '+scene.look+'!']];
    let k=0;
    function draw(){
        const g=ctx.createLinearGradient(0,0,0,195);
        g.addColorStop(0,'#102843');g.addColorStop(.55,v.source==='water'?'#155895':'#17797c');g.addColorStop(1,'#47c5b8');
        ctx.fillStyle=g;ctx.fillRect(0,0,320,318);
        ctx.textAlign='left';ctx.fillStyle='#ffe0a2';ctx.font='bold 15px sans-serif';
        ctx.fillText((v.bloom?mothName(v):grove?sourceName(v):v.sail?rayName(v):'守舟听潮')+'   /   '+sight,15,23);
        ctx.font='12px sans-serif';ctx.textAlign='right';
        ctx.fillText(new Date(v.day*86400000).toISOString().slice(0,10).replaceAll('-','.'),305,22);
        (v.bloom?drawGarden:grove?drawStarwake:drawLantern)(ctx,0,25,320,164,0,v,true);
        ctx.fillStyle='#fff5d9';ctx.fillRect(6,190,308,122);
        ctx.textAlign='center';ctx.font='bold 14px sans-serif';ctx.fillStyle='#175861';ctx.fillText(route,160,213,282);
        ctx.fillStyle='#643d1d';ctx.fillText(lines[k][0],160,241,282);
        ctx.font='italic bold 16px Georgia,serif';
        let text='',y=265;
        for(const token of lines[k][1].split(' ')){
            if(ctx.measureText(text+' '+token).width>284){ctx.fillText(text,160,y);text='';y+=19;}
            text+=(text?' ':'')+token;
        }
        ctx.fillText(text,160,y);
        a.setAttribute('aria-label',[route,...lines[k]].join(' / '));
    }
    draw();
    body.append(a,el('div','wild-actions',
        action('caption','换一句',()=>{k=(k+1)%lines.length;draw();}),
        action('save','保存邀请卡',()=>{
            const link=el('a');link.href=a.toDataURL('image/png');
            link.download=sight+'-'+place(v.id)+'.png';link.click();
        })));
}
export function paintLantern(root,page,day,send,close,book){
    const {trip:v,step}=page,dive=step==='dive',lost=step==='lost';
    const header=step==='garden'?fireflyScene(v).name:step==='thread'?mothName(v)+'来找花':step==='petals'?'第一袋花粉':step==='drift'?'风起了':step==='wilt'?'风把花粉吹散了':
        step==='grove'?starwakeScene(v).name:step==='vanished'?'灯沉进了水里':step==='pool'?(v.sky==='rain'?'追着星蹄印':'月下摆渡'):
        step==='sky'?'借风追星':step==='star'?'星星落在这里了':dive?(v.moves.includes('ride')?'陪小鳐回家':v.moves.length?'跟小舟听潮':'亮贝从哪里来？'):lost?'小舟接住了你':lanternName(v);
    const body=modal(root,header,'守舟听潮  /  '+place(v.id),{close});
    body.parentNode.classList.add('wild-modal');body.classList.add('wild-page','wake-main','lamp-page');
    const resume=action('resume',page.original!=null?'回到'+place(page.original):page.back?'回手帐':'接着逛',()=>send('resume'));
    if(step==='pool')return paintPool(body,v,send,resume);
    if(['thread','petals','drift','wilt'].includes(step))return paintThread(body,page,send,action,resume);
    if(step==='garden'){
        const where=place(v.lead),flower=book.firefly.flowers[v.lead];
        body.append(el('b','road-head',(page.notice==='saved'?'花露保住了第一袋花粉！':'')+
            mothName(v)+'和'+wildlife[v.kind].name+'把花种带到了'+where+'。'),
            el('small','',(v.day===day?'明天':'现在')+'去'+(v.deep?place(v.id)+'和'+where:where)+'找'+pollenName[v.bloom]+'。'+
                (flower.taken?'':book.firefly.dew.includes(habitats[v.id].zone)?'花露已满，先留在花里。':'拍照留礼能采一滴花露，闯风失手能救回第一袋。')));
        postcard(body,v,false,true);
        body.append(el('small','','在「同行」带朋友来看，下一次种花会换景。'),
            el('div','wild-actions',resume,!page.onSite&&action('visitGarden','带我去看',()=>send('visitGarden'),'primary')));
        return;
    }
    if(step==='vanished'){
        const a=art(126);
        drawWisp(a.getContext('2d'),160,61,128,0,v,true);
        body.append(a,el('b','road-head',v.board.gems.length?'没接到第二盏，第一盏也沉了。':'这条路被沉石截断了。'),
            el('p','','这次没有带回新风景。以前的景色和约定都还在。'),resume);
        return;
    }
    if(step==='grove'){
        const wing=book.firefly?.trails.find(t=>!t.legacy&&t.origin===v.id&&t.day===v.day);
        if(wing)body.append(el('b','road-head','另一盏灯变成了'+mothName(wing)+'！'+(v.day===day?'明天':'今天')+place(wing.id)+'见。'));
        body.append(el('b','road-head',v.pair?'鹿角托起了整座月岛！':wildlife[v.kind].name+'把'+sourceName(v)+'带到了'+place(v.id)+'。'),
            ...(canSendStar(book.starwake)?[el('small','', (v.day===day?'明天':'今天')+'去'+place(v.lead)+'，留窝或果子，会把星光带去不同的地方。')]:[]));
        postcard(body,v,false,true);
        body.append(el('small','','「同行」能邀好友，新景会换，旧约还在。'),
            el('div','wild-actions',resume,!page.onSite&&action('visitWake','带我去看',()=>send('visitWake'),'primary')));
        return;
    }
    if(step==='sky')return paintFlight(body,v,send);
    if(step==='star')return paintLanding(body,v,send,resume);
    if(dive){
        if(v.friend){
            body.append(action('sky',el('div','',el('b','',place(v.friend.home)+'的'+rayName(v.friend)+'回来啦'),
                el('span','',v.friend.lit?'借留给朋友的倒影，去追星 ›':'想带你追星，去看看 ›')),()=>send('sky'),'sf-friend'));
        }else if(!v.moves.length)body.append(el('b','road-head',traveler(v)+'。'+
            (v.pass===2?'上回你早早上岸，它又找到一处亮光。':v.source==='water'?'瀑布里漂出了月光。':'花岛下藏着一片水。')));
        const trip={...v,shallow:title(v,1),deep:title(v,2),beaches:v.coves.map(place),
            safeHint:v.pass===1?'明天再乘一次船，去别处寻宝':'明天去'+place(v.origin)+'，它会把动物引到中间',
            deepHint:'明天照亮'+place(v.deep)+'，这艘船不再出航'};
        paintDive(body,trip,k=>send('dive',k));
        body.append(el('div','lamp-return',el('small','','手帐能接续。'+(page.whale?'今天还能找鲸。':'')),resume));
        return;
    }
    if(lost){
        if(page.reason==='sky'){
            const a=art(140);
            drawRay(a.getContext('2d'),155,76,136,0,v.friend.sail,true);
            body.append(a,el('b','road-head',v.star?'风把刚接住的星也吹散了。':'擦过了星光，没能接住。'),
                el('p','','小鳐把你安全送回了岸上。这次小舟已启程，原来的风景都还在。'),resume);
            return;
        }
        const a=art(132),g=a.getContext('2d');
        g.fillStyle='#19546a';g.fillRect(0,0,320,132);
        drawBoat(g,160,125,147,0,v,true);
        const why={still:'游进宝洞，水太静，滑不起来。',reef:'没能留住最后一口气。',blocked:'礁石堵住去路，没法再转弯了。',spent:'还没进洞，气就用完了。'}[page.reason];
        body.append(a,el('p','',(why||'')+wildlife[v.kind].name+'拽着绳子，带你回到水面。亮贝沉了下去。'),
            el('p','','这次没有带回发现。以前见过的景色还在，下次靠岸再约小舟。'),resume);
        return;
    }
    const tomorrow=v.day===day,pinned=placeKept(book,v);
    if(page.replace){
        const old=page.replace;
        body.append(el('div','road-head','只能给朋友留一处风景。'),
            el('p','','原来留的是'+place(old.id)+'的'+lanternName(old)+'。换掉后，不能再从手帐带朋友回那里。'),
            el('div','wild-actions',action('cancelKeep','还留原来的',()=>send('cancelKeep')),
                action('confirm','换成'+place(v.id)+'的'+lanternName(v),()=>send('confirm'),'primary')));
        return;
    }
    const promise=(tomorrow?'明天':'今天')+'去'+place(glowAt(v,day))+(v.depth===1?'，它会走到正中间。':'，它会多停一会。');
    body.append(el('div','road-head',page.kept?'那天为朋友留下的风景，还在'+place(v.id)+'等你们。':
        promise+(page.again?'小舟还会再来接你一次。':v.flight&&step==='result'?rayName(v)+'带你飞到了'+place(v.id)+'。':
            v.sail&&step==='result'?rayName(v)+'一家在'+place(v.id)+'团聚了。':'')));
    postcard(body,v,pinned);
    const trail=book?.starwake?.waiting.find(w=>w.day===v.day&&w.origin===v.id&&w.sky===v.flight);
    if(trail)body.append(el('b','road-head',(tomorrow?'明天':'出发时')+'留心'+place(trail.id)+(trail.sky==='rain'?'的鹿蹄印。':'的逆流莲灯。')));
    body.append(pinned?el('b','lamp-kept','已留景 · 在「同行」邀请朋友'):
        action('keep',book?.keepsake?'改留这里给朋友':'留给朋友 · 换景也在',()=>send('keep'),'secondary lamp-keep'),
        el('div','wild-actions',resume,!page.onSite&&action('visit','去看'+lanternScene(v).name,()=>send('visit'),'primary')));
}
