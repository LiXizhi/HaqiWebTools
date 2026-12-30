import {el,button} from './primitives.js';
import {habitats} from '../../wildlife_core.js';
import {starChart,flightPoint,catchStar} from '../../starflight_core.js';
import {lanternScene} from '../../roam_core.js';
import {rayName} from './view_star_ray.js';
import {drawSky} from '../../adventure/renderer/starflight_art.js';
import {drawRay} from '../../adventure/renderer/star_ray_art.js';
import {drawLantern} from '../../adventure/renderer/lantern_art.js';

const place=id=>habitats[id].name;
const titles={rain:'近星',moon:'远星',crown:'鲸星'};
const tone={rain:'#7cfff5',moon:'#ffcf76',crown:'#ffd8ff'};
const scene=(v,k)=>lanternScene({...v,flight:k}).name;
function key(k,txt,fn,style='secondary'){
    const n=button(txt,fn,style);
    n.dataset.lamp=k;
    return n;
}
function frame(height){
    const canvas=el('canvas','sf-view');
    canvas.width=640;canvas.height=height*2;
    canvas.getContext('2d').scale(2,2);
    return canvas;
}
function animate(canvas,draw){
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last=-100;
    function tick(t){
        if(t&&!canvas.isConnected)return;
        if(t-last>=60){last=t;draw(t,quiet);}
        if(!quiet)requestAnimationFrame(tick);
    }
    tick(0);
}
function star(c,q,t,lit){
    const r=q.radius;
    c.save();
    c.translate(q.x,q.y);
    c.fillStyle=lit?'#fff29980':'#0f204aaa';
    c.strokeStyle=lit?'#fff':tone[q.name];c.lineWidth=lit?2.6:1.4;
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.stroke();
    c.fillStyle=tone[q.name];c.shadowColor=c.fillStyle;c.shadowBlur=lit?18:7;
    c.beginPath();
    for(let i=0;i<10;i++){
        const a=i*Math.PI/5-Math.PI/2;
        const v=r*(i%2?.35:.8)*(1+.07*Math.sin(t*.004));
        c.lineTo(Math.cos(a)*v,Math.sin(a)*v);
    }
    c.closePath();c.fill();c.shadowBlur=0;
    c.font='bold 12px sans-serif';c.textAlign='center';c.fillStyle='#fffbe7';
    c.strokeStyle='#133657';c.lineWidth=3;
    const y=q.y<44?r+15:-r-6;
    c.strokeText(titles[q.name],0,y);c.fillText(titles[q.name],0,y);
    c.restore();
}
function drawWind(c,board){
    const push=board.wind>0?-1:1;
    c.save();
    c.strokeStyle='#c8f3ff99';c.lineWidth=1.8;c.lineCap='round';
    for(let i=0;i<Math.round(Math.abs(board.wind)/9);i++){
        const x=(board.early?97:206)+i*9;
        const y=96+push*(12-i%2*6);
        c.beginPath();c.moveTo(x,96-13*push);c.lineTo(x,y);
        c.lineTo(x-3,y-4*push);c.moveTo(x,y);c.lineTo(x+3,y-4*push);c.stroke();
    }
    c.restore();
}
function paint(canvas,v,board,aim,lit,t,quiet,progress){
    const c=canvas.getContext('2d'),hit=catchStar(board,aim);
    c.clearRect(0,0,320,190);
    drawSky(c,0,0,320,190,t,v,quiet);
    drawWind(c,board);
    const moving=progress!=null,limit=moving?progress:lit?1:board.early?.3:.61;
    for(let i=0;i<=36;i++){
        const u=i/36;
        if(moving&&u>limit)break;
        const ghost=u>limit;
        const {x,y}=flightPoint(ghost?{...board,wind:0}:board,aim,u);
        c.beginPath();c.arc(x,y,ghost?1.65:2.3,0,2*Math.PI);
        c.fillStyle=ghost?'#d4e8fc90':lit?'#ffeb96':'#ffffff';c.fill();
    }
    for(const q of board.targets)star(c,q,t,(lit||q.t<=limit)&&hit===q);
    const pos=flightPoint(board,aim,moving?progress:0);
    drawRay(c,pos.x,pos.y,47,t,v.sail,quiet);
    c.fillStyle='#fffde5';c.font='bold 12px sans-serif';
    c.fillText((board.early?'迎面':'后段')+(board.wind>0?'上升 ↑ ':'下沉 ↓ ')+Math.abs(board.wind),10,18);
}

export function paintFlight(body,trip,send){
    const v=trip.friend,next=trip.star,board=starChart(trip.seed,v,next?.name);
    const canLight=next?trip.lit:v.lit;
    const canvas=frame(190),aim=el('input','sf-aim');
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label',(board.early?'迎面':'后段')+(board.wind>0?'上升':'下沉')+Math.abs(board.wind)+
        '。拖动下方滑杆瞄准，淡点表示无风时的飞行路线。');
    aim.type='range';aim.min=0;aim.max=100;aim.step=1;aim.value=50;
    aim.setAttribute('aria-label','飞行仰角');
    const read=el('b','sf-readout');
    const source=lanternScene({...v,sail:null}).name;
    const light=key('shine','借光照亮全程',shine,'sf-light');
    const back=key('backSky',next?'再想想':'回去捞贝',()=>send('backSky'));
    const go=key('soar',next?'冒险再飞':'起飞追星',launch,'primary');
    let lit=false,flying=false,progress=null;
    const rise=()=>Number(aim.value);
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const render=(ms=0)=>paint(canvas,v,board,rise(),lit,ms,quiet,progress);
    function change(){
        const q=catchStar(board,rise());
        const advice=board.wind>0?'上升风，瞄低些':'下沉风，瞄高些';
        read.textContent=lit?(q?'能接到'+titles[q.name]:'会错过，拖动调高低'):
            !board.early&&q?.name==='rain'?'对准了近星':advice;
        aim.setAttribute('aria-valuetext','仰角 '+rise()+'，'+read.textContent);
        render();
    }
    function shine(){
        if(!canLight||flying||lit)return;
        lit=true;
        light.textContent='已借光 · 起飞用掉';
        light.disabled=true;
        change();
    }
    function launch(){
        if(flying)return;
        flying=true;
        for(const b of [go,aim,back,light])b.disabled=true;
        const shot=(lit?'g':'s')+aim.value;
        send('soar',{shot,animate:complete=>{
            const start=performance.now(),stop=catchStar(board,rise())?.t||1;
            function glide(ms){
                if(!canvas.isConnected)return;
                progress=Math.min(stop,Math.max(0,ms-start)/1150);
                render(ms);
                if(progress>=stop)complete();
                else requestAnimationFrame(glide);
            }
            if(quiet)complete();
            else requestAnimationFrame(glide);
        }});
    }
    function steer(e){
        if(flying||!e.isPrimary||e.type==='pointermove'&&!canvas.hasPointerCapture(e.pointerId))return;
        if(e.type==='pointerdown')canvas.setPointerCapture(e.pointerId);
        const rect=canvas.getBoundingClientRect();
        const u=Math.max(.35,Math.min(1,((e.clientX-rect.left)/rect.width*320-27)/264));
        const y=(e.clientY-rect.top)/rect.height*190;
        // Light reveals the actual flight but never steers it for the player.
        const zero=flightPoint({...board,wind:0},0,u);
        aim.value=Math.round((zero.y-y)/(1.32*u));
        change();
    }
    canvas.onpointerdown=canvas.onpointermove=steer;
    aim.oninput=change;
    const legs=el('div','sf-legs',board.targets.map(q=>el('div','sf-leg',
        el('b','',titles[q.name]+' · '+place(q.id)),el('span','',scene(v,q.name)),el('span','','明天照亮'+place(q.lead)))));
    const line=next?'再飞若落空，刚接住的'+scene(v,next.name)+'也会消失。':'起飞用掉小舟。'+(canLight?'这程借光并收星，明天多一座光桥。':'收星后，明天能追踪它。');
    const echo={rain:'星沙雨压低了风',moon:'弯月舟托起了风',crown:'天幕鲸翻身，风先升后沉'}[v.trail];
    const info=echo?echo+(next?'，留意鲸星的位置！':'，两颗星被吹散了！'):
        place(v.mirror)+(v.lit?'的留景映上天空，倒影里有':'上空映出了')+source+'。';
    body.classList.add('sf-page');
    body.append(el('b','road-head',info),canvas,legs,
        el('div','sf-dial',el('span','','低'),aim,el('span','','高')),
        el('div','sf-help',read,canLight?light:el('small','',v.lit?'借光已用过':'留景后能借光')),
        el('small','sf-warning','淡点不计风。'+line),el('div','wild-actions',back,go));
    change();
    animate(canvas,render);
}
export function paintLanding(body,trip,send,resume){
    const v=trip.friend,got=trip.star;
    const pic=frame(164),c=pic.getContext('2d');
    const next=starChart(trip.seed,v,got.name).targets[0];
    const text=scene(v,got.name);
    const tomorrow={rain:'花丛里会有鹿蹄印',moon:'莲灯会带你去找浮岛'}[got.name];
    const stay=key('bankSky','收下'+text,()=>send('bankSky'),'primary');
    const more=key('againSky','去看风向',()=>send('againSky'));
    body.classList.add('sf-page');
    body.append(el('b','road-head',rayName(v)+'带你找到了'+text+'！明天能照亮'+place(got.lead)+'。'),
        pic,el('p','sf-lure','收下它，明天'+tomorrow+'。'+(trip.moves[0]?.startsWith('g')?'借来的光还会搭一座桥！':'')),
        el('small','sf-warning',place(next.id)+'有鲸影。'+(trip.lit?'还可借光。':'')+'再飞会错过这条线索，飞空还会失去'+text+'。'),
        el('div','wild-actions',stay,more),el('div','lamp-return',el('small','','先离开也能从手帐回来。'),resume));
    pic.style.touchAction='auto';
    animate(pic,(ms,q)=>{
        c.clearRect(0,0,320,164);
        drawLantern(c,0,0,320,164,ms,{...trip,...v,flight:got.name},q);
    });
}
