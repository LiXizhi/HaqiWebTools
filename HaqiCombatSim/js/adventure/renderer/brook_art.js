import {drawWildlife,wildlifeBrush} from './wildlife_art.js';

const {path,oval,glint,shade}=wildlifeBrush;
const teal='#145462',cream='#fff9cf',gold='#ffe579';
const colors={glow:['#fff1a7','#fa6888'],flood:['#bbfcff','#5c99fe'],gust:['#fffcae','#ff943c']};

function blossom(c,x,y,r,t,sky){
    const [center,tip]=colors[sky]||colors.glow;
    c.save();
    c.translate(x,y);
    c.scale(r/26,r/26);
    c.rotate(Math.sin(t)*.15);
    const petals=shade(c,tip,center,-28,22);
    for(let i=0;i<8;i++){
        c.rotate(Math.PI/4);
        path(c,'M0 0C-16-16 -11-30 0-25C11-30 16-16 0 0Z',petals,'#873864',1.7);
        path(c,'M-4-22Q-9-21 -6-16',null,cream,2.2);
    }
    oval(c,0,0,10,10,'#ffae24','#914431',1.8);
    oval(c,-2,-3,6,5,gold);
    oval(c,-4,-5,2,2,'#fff');
    c.restore();
}
function butterfly(c,x,y,s,t){
    c.save();
    c.translate(x,y);c.rotate(Math.sin(t*2)*.4);
    c.scale(s*(.67+.33*Math.sin(t*11)),s);
    for(let i=0;i<2;i++){
        c.scale(-1,1);
        path(c,'M0 0C8-22 23-8 11 0C18 11 5 13 0 0Z','#ff9f38','#682e56',2);
        path(c,'M3-2Q9-12 12-6L9-2Z M4 1L9 2L8 6Z',cream);
    }
    oval(c,0,0,1.8,6,'#49294b');
    c.restore();
}

// Origin is the water line, including the wake. The same leaf shows up on
// the walk, in saved pictures and in the two visitors' shared landscape.
export function drawBoat(c,x,y,size,ms,brook,reduce=false){
    if(!brook||!(size>0))return;
    const t=reduce?0:ms*.001;
    c.save();
    c.translate(x,y);
    c.scale(size/108,size/108);
    c.lineCap=c.lineJoin='round';
    oval(c,0,-6,52+Math.cos(t*3),5,'#227db8a1','#bdffff',0,1.6);
    for(let i=0;i<2;i++){
        c.save();c.translate(i?46:-42,-7);
        const drift=(t*.6+i/2)%1;
        c.globalAlpha*=1-drift;
        oval(c,-drift*13,1,5+10*drift,1.4,'#d4fffc');
        c.restore();
    }
    c.translate(0,-8+Math.sin(t*3)*2.2);
    c.rotate(Math.sin(t*2)*.068);
    path(c,'M-46-34Q-37-50 8-36C22-34 42-47 49-36Q52-10 34-7H-40Z','#449949',teal,2.5);
    drawWildlife(c,{kind:brook.kind,variant:brook.variant,x:0,y:-41,size:81,pose:2,now:t*1000,shadow:false});
    path(c,'M-48-31Q3-9 49-36Q39-5 18-1Q-36 6-48-31Z',shade(c,'#c7f65e','#4ba73f',-24,24),teal,2.8);
    path(c,'M-44-27Q4-11 45-31 M8-7Q30-11 40-25',null,'#ecff9d',2.6);
    path(c,'M-3-5L-13-16 M-17-7L-24-18 M9-6L0-17',null,'#559735',1.9);
    blossom(c,-31,-19,12,t,brook.sky);
    c.restore();
}

function updraft(c,t){
    c.save();
    c.translate(42,0);
    oval(c,0,140,37,7,'#4adde7ba','#c3ffff',0,1.5);
    path(c,'M-31 64Q-14 98-24 140Q-7 146 25 140Q12 111 30 64Z',shade(c,'#9dfff6','#1688ed',64,77),'#08679a',2);
    path(c,'M-24 65Q-9 104-19 138L-7 138Q-5 91 -12 65Z M5 69Q2 117 12 140H20Q11 112 21 69Z','#f6ffff80');
    // The streaks move up, disappear behind the pool and rise again.
    for(let i=0;i<8;i++){
        const u=(i*.37+t*.6)%1,y=134-68*u;
        const x=(i%3-1)*(11+14*(u-.4)**2)+2*Math.sin(i*7+u*5);
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-1,y-4,x+1,y-9);
        c.strokeStyle=i%2?'#ffffea':'#9cffff';c.lineWidth=2;c.stroke();
    }
    oval(c,0,65,31,7,'#54e6f5','#14607c',0,2.2);
    for(let i=0;i<7;i++){
        const a=i*1.91+t*.5;
        oval(c,Math.sin(a)*25,62+Math.cos(a)*4,7,3+1.3*Math.sin(a*6+t*2),'#f2ffff');
        const u=(t*.48+i/7)%1;
        const x=(i%2?1:-1)*(24+Math.sin(i*5+u*4)*5);
        oval(c,x,139-u*92,2+i%3,3+i%3,'#58dbff','#fff',0,1.2);
    }
    glint(c,32,72+5*Math.cos(t),5);
    c.restore();
}

function garden(c,t,sky){
    c.save();
    c.translate(273,77+Math.sin(t*1.5)*3);
    path(c,'M-33 0L-21 17L-16 14L-8 24L6 28L16 17L22 17L34 1Z','#815993','#583964',2);
    path(c,'M-13 1L-6 17L-1 11L4 22L12 5L22 15L29 0Z','#ba89a3');
    oval(c,0,0,35,9,'#8ddd58',teal);
    path(c,'M-27 5Q-30 20-22 17 M21 10Q23 25 28 8 M-2 1V-29',null,'#52b931',3);
    path(c,'M-4 1Q-25 1-29-13Q-6-16-4 1Z M3 0Q26-1 31-16Q6-16 3 0Z','#98ed44',teal,1.8);
    blossom(c,-3+2*Math.sin(t*2),-34,30,t,sky);
    blossom(c,22,-4,10,t,'glow');
    c.restore();
    butterfly(c,227+10*Math.sin(t*1.8),38+8*Math.sin(t*3),.68,t);
    butterfly(c,304+4*Math.cos(t*1.6),97+6*Math.cos(t*3),.57,t+1);
}

// Reward art shares the pod's 320 x 164 composition. Leave the face and
// calves uncovered. The three rewards have different silhouettes in stills.
export function drawBrook(c,x,y,w,h,ms,brook,reduce=false){
    if(!brook||!(w>0&&h>0))return;
    const t=reduce?0:ms*.001,prize=brook.reward;
    c.save();c.translate(x,y);c.scale(w/320,h/164);
    c.lineCap=c.lineJoin='round';
    if(prize==='both'){
        for(const [i,color] of ['#ff7495','#ffbc6d','#fff78c','#7ff4bf','#6ddfff','#c695ff'].entries()){
            c.beginPath();c.moveTo(45,68+i*2.6);
            c.bezierCurveTo(93,-15+i*2.6,214,-3+i*2.6,270,57+i*2.6);
            c.lineWidth=3.3;c.strokeStyle=color;c.stroke();
        }
        for(let i=0;i<6;i++){
            const u=(t*.19+i/6)%1;
            glint(c,51+214*u,70-60*Math.sin(Math.PI*u),3+Math.sin(5*t+i*7));
        }
    }
    if(prize==='both'||prize==='water')updraft(c,t);
    if(prize==='both'||prize==='seed')garden(c,t,brook.sky);
    const bx=prize==='both'||prize==='water'?164:44;
    drawBoat(c,bx+7*Math.sin(t*1.6),157,prize==='both'?77:83,ms,brook,reduce);
    c.restore();
}
