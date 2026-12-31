import {el} from './primitives.js';
import {habitats,wildlife} from '../../wildlife_core.js';
import {drawBloom,drawMoth} from '../../adventure/renderer/firefly_art.js';
import {mothName,pollenName,pollenMap,pathPoint,traceFlight} from '../../firefly_core.js';

const place=i=>habitats[i].name;
const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function brush(h){
    const a=el('canvas','wild-canvas');
    a.width=640;a.height=h*2;
    a.getContext('2d').scale(2,2);
    return a;
}
function dot(c,x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill();
}
function sky(c,h){
    const g=c.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#1d2254');g.addColorStop(1,'#167472');c.fillStyle=g;c.fillRect(0,0,320,h);
    for(let i=0;i<60;i++)dot(c,(i*47+52)%320,(i*71+15)%h,.6+i%3*.4,'#fff5cb7c');
}
function thorn(c,x,y){
    dot(c,x,y,18,'#fb6b812a');
    c.strokeStyle='#ffbac1';c.lineWidth=1.3;
    c.beginPath();
    for(let i=0;i<=16;i++){
        const r=i%2?9:17,a=i*Math.PI/8;
        c.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));
    }
    c.closePath();c.fillStyle='#c9475c';c.fill();c.stroke();
    dot(c,x,y,6,'#662948');dot(c,x-2,y-2,2,'#fff0d5');
}
function draw(c,m,v,k,t,out,far,flight){
    sky(c,222);
    const reduce=still();
    for(let i=0;i<3;i++){
        const x=90+70*i;
        c.strokeStyle='#b1d9df7a';c.lineWidth=2;c.beginPath();c.moveTo(x,27);c.lineTo(x,195);c.stroke();
        for(let j=0;j<5;j++){
            dot(c,x,27+j*42,7,'#0f3149');
            dot(c,x,27+j*42,4,'#b1e7e2');
        }
    }
    for(const p of m.thorns)thorn(c,p.x,p.y);
    c.save();
    c.beginPath();
    for(let i=0;i<=128;i++){
        const p=pathPoint(m,k,i/32);
        c.lineTo(p.x,p.y);
    }
    c.strokeStyle='#12163288';c.lineWidth=7;c.stroke();
    c.lineWidth=3;c.strokeStyle='#ffdf74';
    c.setLineDash([7,3]);c.lineDashOffset=-t*.015;c.stroke();c.restore();
    for(const p of m.targets)drawBloom(c,160,27+42*p.row,38,t,p.bloom,reduce);
    for(let i=0;i<3;i++){
        const x=90+i*70,y=27+k[i]*42;
        dot(c,x,y,19,'#79fff937');c.strokeStyle='#c6ffef';c.lineWidth=3;c.stroke();
        if(i!==1||out.picked<0)dot(c,x,y,9,'#fffbd2');
    }
    const end=27+m.finish*42;
    dot(c,300,end,17,'#fff9cd');dot(c,300,end,13,'#ffb949');
    c.fillStyle='#552c27';c.font='bold 16px sans-serif';c.textAlign='center';c.fillText('家',300,end+6);
    if((!far||flight===out.hit)&&out.hit!=null){
        const p=pathPoint(m,k,out.hit/32);
        dot(c,p.x,p.y,9,'#f55469');c.fillStyle='white';c.fillText('!',p.x,p.y+5);
    }
    const p=pathPoint(m,k,flight/32);
    drawMoth(c,p.x,p.y,40,t,v,reduce);
}
function rest(body,v,send,action,resume){
    const home=pollenMap(v).targets[v.picked],a=brush(110),c=a.getContext('2d');
    sky(c,110);drawBloom(c,199,56,100,0,home.bloom,true);drawMoth(c,109,56,88,0,v,true);
    const deep=pollenMap(v,true).targets.map(p=>pollenName[p.bloom]+'去'+place(p.id)).join('，');
    body.append(a,el('b','road-head','带着'+pollenName[home.bloom]+'花粉，去哪儿？'),
        action('plant','到'+place(home.id)+'种花',()=>send('plant'),'primary'),
        el('small','','明天在'+place(home.lead)+'拍照收花露，下回闯风失手也能保住第一袋。'),
        action('gust','先看看疾风里的花海',()=>send('gust')),
        el('small','',deep+'。两处开花，不结露。'+(v.guard?'花露能救一次。':'撞刺会失去第一袋。')),
        el('div','lamp-return',el('small','','手帐会保管花粉。'),resume));
}
export function paintThread(body,page,send,action,resume){
    const v=page.trip,far=page.step==='drift';
    if(page.step==='petals')return rest(body,v,send,action,resume);
    if(page.step==='wilt'){
        const a=brush(125),c=a.getContext('2d');sky(c,125);
        drawMoth(c,160,65,100,0,v,true);
        body.append(a,el('b','road-head',mothName(v)+'平安回家了。'),el('p','','没能把花粉送到，第一袋也散了。以前种的花和给朋友留的景色还在。'),resume);
        return;
    }
    const m=pollenMap(v,far),k=[2,2,2],a=brush(222),c=a.getContext('2d');
    const status=el('b','ff-status'),box=el('div','ff-panel');
    a.classList.add('ff-sky');
    a.dataset.map=JSON.stringify(m);
    a.setAttribute('aria-label','三根竖线各有五颗露珠，点选或拖动亮环，穿过中间的花到右边的家。');
    const go=action('carry',far?'随风出发':'试飞',launch,'primary');
    const back=far?action('backPetals','回去种花',()=>send('backPetals')):resume;
    let busy=false,out,start=0,callback,previewing=false,frame=0,last=-100;
    function refresh(){
        out=traceFlight(m,k);
        a.dataset.knots=k.join(',');
        status.textContent=out.picked<0?'把中间的亮环移到花上。':!far&&!out.ok?'红点会撞上，换个高度试试。':
            pollenName[m.targets[out.picked].bloom]+'飞去'+place(m.targets[out.picked].id)+(far?' · 小心红刺！':' · 可以出发！');
        go.disabled=out.picked<0||busy;
        if(!far)go.textContent=out.ok?'送到花园':'试飞看看';
        draw(c,m,v,k,0,out,far,0);
    }
    function tick(t){
        if(!a.isConnected)return;
        if(t-last>=32){
            last=t;
            const end=out.hit??128;
            const at=busy?Math.min(end,Math.floor((t-start)/9)):0;
            draw(c,m,v,k,still()?0:t,out,far,Math.max(0,at));
            if(busy&&t-start>9*end+300){
                if(previewing){busy=previewing=false;back.disabled=false;refresh();}
                else{callback();return;}
            }
        }
        if(!still()||busy)frame=requestAnimationFrame(tick);
    }
    function animate(done){
        busy=true;back.disabled=go.disabled=true;
        callback=done;
        cancelAnimationFrame(frame);
        if(still()){
            if(previewing){busy=previewing=false;back.disabled=false;refresh();}
            else callback();
            return;
        }
        start=performance.now();frame=requestAnimationFrame(tick);
    }
    function launch(){
        if(busy||out.picked<0)return;
        if(!far&&!out.ok){previewing=true;animate(null);}
        else send('carry',{knots:k.slice(),animate});
    }
    let drag=-1;
    function set(e){
        if(busy||!e.isPrimary)return;
        const r=a.getBoundingClientRect();
        if(e.type==='pointerdown'){
            drag=Math.max(0,Math.min(2,Math.round(((e.clientX-r.left)*320/r.width-90)/70)));
            a.setPointerCapture(e.pointerId);
        }
        if(drag===-1)return;
        k[drag]=Math.max(0,Math.min(4,Math.round(((e.clientY-r.top)*222/r.height-27)/42)));
        refresh();
    }
    a.onpointerdown=a.onpointermove=set;
    a.onpointerup=a.onpointercancel=a.onlostpointercapture=()=>{drag=-1;};
    box.append(a);
    const flowers=el('div','sw-where',...m.targets.map((p,i)=>el('span','',(i?'下':'上')+' · '+pollenName[p.bloom]+'去'+place(p.id))));
    body.append(el('b','road-head',far?'风更急了，只有一次。看清金线再出发！':
        place(v.origin)+(v.legacy?'的旧景里':'没带走的'+(v.color==='gold'?'金':'蓝')+'灯里')+'飞出了'+mothName(v)+'！'),
        box,flowers,el('small','','点或拖三条竖线上的亮环，穿过一朵花，绕开红刺飞回家。'),status,
        el('div','wild-actions',back,go),el('small','',far?v.guard?'有花露！失手能保住第一袋花粉。':'没有花露，撞刺或飞出画面，两袋花粉都会散掉。':
            wildlife[v.kind].name+'在等你。可以反复试飞。'));
    refresh();
    if(!still())frame=requestAnimationFrame(tick);
}
