import {el,button} from './primitives.js';
import {drawWhale} from '../../adventure/renderer/skywhale_art.js';
import {startFlight,steer,fly,whalePlace} from '../../skywhale_core.js';

const heights=['高','中','低'];
const top=i=>43+i*62;
const colors={flood:['#124971','#62c7ca'],gust:['#814572','#fcb96a'],glow:['#30285e','#7277b9']};
function ring(c,x,y,gold,time){
    const col=gold?'#ffdc6d':'#82ffef';
    c.save();c.translate(x,y);
    c.fillStyle=gold?'#ce6719':'#137d8f';
    c.strokeStyle=col;c.lineWidth=4;c.shadowColor=col;c.shadowBlur=7;
    c.beginPath();c.ellipse(0,0,16,24,0,0,2*Math.PI);c.fill();c.stroke();
    c.shadowBlur=0;c.lineWidth=2;c.strokeStyle='white';
    c.setLineDash([6,5]);c.lineDashOffset=time/65;c.stroke();
    c.fillStyle='#fff7cc';c.beginPath();
    if(gold){
        c.ellipse(2,0,9,5,-.4,0,2*Math.PI);
        c.moveTo(-5,2);c.lineTo(-11,-1);c.lineTo(-9,8);
    }else{
        c.moveTo(-4,-10);c.lineTo(7,0);c.lineTo(-4,10);c.lineTo(-1,0);
    }
    c.fill();c.restore();
}
function scene(c,here,s,quiet){
    const t=quiet?0:s.ms;
    const bg=c.createLinearGradient(0,0,0,210);
    const [a,b]=colors[s.way.sky];
    bg.addColorStop(0,a);bg.addColorStop(1,b);
    c.fillStyle=bg;c.fillRect(0,0,320,210);
    for(let i=0;i<38;i++){
        c.fillStyle=i%3?'#fefff58a':'#fff7bf50';
        c.beginPath();c.arc(340-((i*93+t/(35+i))%367),(i*47+17)%210,i%3?1:2+i%6,0,2*Math.PI);c.fill();
    }
    for(let i=0;i<3;i++){
        const y=top(i);
        c.fillStyle=s.aim===i?'#fffac226':'#09294824';
        c.fillRect(0,y-28,320,56);
        c.fillStyle='white';c.font='bold 13px sans-serif';c.fillText(heights[i],6,y+5);
    }
    c.strokeStyle='#fffbb2';c.lineWidth=1;c.setLineDash([4,5]);
    c.beginPath();c.moveTo(57,0);c.lineTo(57,210);c.stroke();c.setLineDash([]);
    for(let i=s.step;i<s.way.gates.length;i++){
        const g=s.way.gates[i],x=57+(g.at-s.ms)/s.way.interval*157;
        if(x>350)break;
        if(i===s.way.gates.length-1&&i>s.step){
            c.fillStyle='#fff8d4';c.font='bold 20px Georgia';c.fillText('?',x,112);continue;
        }
        ring(c,x,top(g.lane),false,t);
        if(g.fish!==null)ring(c,x,top(g.fish),true,t);
    }
    const y=top(s.lane)+(top(s.aim)-top(s.lane))*Math.max(0,1-(s.lift-s.ms)/180);
    drawWhale(c,57,y,67,t,{...here,small:true,reduce:quiet});
}
export function flightPanel(body,page,send){
    const {way,here}=page;
    let s=startFlight(way),last=0,started=false,paused=false,feedbackAt=-1000;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const art=el('canvas','wild-canvas wake-flight');
    art.width=640;art.height=420;
    const ctx=art.getContext('2d');ctx.scale(2,2);
    const status=el('b','wake-status'),hint=el('div','wake-cue');
    const row=el('div','wake-control');
    const go=button('准备好了，起飞',begin,'primary');
    go.dataset.wake='launch';
    const nav=button('回到鲸背',()=>send('back'),'secondary');
    nav.dataset.wake='back';
    const pause=button('暂停',()=>{
        paused=!paused;last=0;
        pause.textContent=paused?'继续飞':'暂停';
    },'secondary');
    pause.dataset.wake='pause';pause.hidden=true;
    function select(i){
        if(started&&!s.done&&!paused){s=steer(s,i);paint();}
    }
    for(const [i,name] of heights.entries()){
        const key=button(name,()=>select(i),'secondary');
        key.dataset.wake='wing'+i;
        row.append(key);
    }
    row.hidden=true;
    art.onclick=e=>select(Math.floor(e.offsetY/art.clientHeight*3));
    const pick=way.preview?'金环会去'+whalePlace(way.fish)+'。':'遇到金环，跟飞鱼去未知的地方。';
    body.append(status,art,hint,go,row,el('p','', '每环点一次高、中、低，提前带鲸穿蓝环。'+pick+'追鱼后风快两成。最后换高度落脚，不能挡风。'),
        el('div','wild-actions',nav,pause));
    function paint(){
        scene(ctx,here,s,reduced);
        const g=s.way.gates[s.step];
        const final=s.step===way.gates.length-1;
        const title=final?'已过 '+s.step+'/'+way.gates.length+' · 换高度落脚，不能失误':(way.style==='wild'?'逆流':'顺风')+' · 已过 '+s.step+'/'+way.gates.length+'　还能失误 '+Math.max(0,way.shield-s.misses)+' 次';
        if(status.textContent!==title)status.textContent=title;
        for(const [i,b] of Array.from(row.children).entries()){
            const mark=String(s.armed&&i===s.aim);
            if(b.getAttribute('aria-pressed')!==mark)b.setAttribute('aria-pressed',mark);
        }
        if(g&&!s.done){
            const clue='蓝环在'+heights[g.lane]+(g.fish===null?'':' · 金环在'+heights[g.fish]);
            const text=(s.feedback&&s.ms-feedbackAt<680?s.feedback+'　':s.armed?'已选'+heights[s.aim]+'　':'')+clue;
            if(hint.textContent!==text)hint.textContent=text;
        }
    }
    function tick(now){
        if(!art.isConnected)return;
        if(!paused&&!document.hidden){
            const prev=s.step;
            s=fly(s,last?Math.min(105,now-last):0);
            if(s.step!==prev)feedbackAt=s.ms;
            paint();
            if(s.done){send('land',s);return;}
        }
        last=now;
        requestAnimationFrame(tick);
    }
    function begin(){
        if(started)return;
        started=true;go.hidden=true;nav.hidden=true;row.hidden=pause.hidden=false;
        row.children[1].focus({preventScroll:true});
        row.scrollIntoView({block:'nearest'});
        requestAnimationFrame(tick);
    }
    paint();
}
