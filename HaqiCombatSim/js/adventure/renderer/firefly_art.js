import {drawWildlife,wildlifeBrush} from './wildlife_art.js';

const {path,oval,glow,glint,shade}=wildlifeBrush;
const {cos,sin,PI}=Math;
const ink='#281e52',milk='#fffce2',gold='#ffce47',aqua='#66ffe1';
const clock=(ms,quiet)=>quiet||!Number.isFinite(ms)?0:ms*.001;

function at(c,x,y,k=1,r=0){
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(r);
}
function setup(c){
    c.lineJoin='round';c.lineCap='round';
}
function moon(c,x,y,k,tone=milk){
    at(c,x,y,k);
    path(c,'M3-9C-3-7-4 5 9 4C5 13-9 10-9 0Q-9-8 3-9Z',tone);
    c.restore();
}
function eyes(c,blue,small,t){
    const wink=cos(t*1.66+1.9)>.994;
    for(const side of [-1,1]){
        at(c,side*7.2,1.1);
        if(wink)path(c,'M-3-1Q0 3 3-1',null,ink,1.8);
        else{
            oval(c,0,0,small?3.3:2.9,4.1,ink);
            if(!small)oval(c,.35,1.85,1.96,1.45,blue?'#2773c8':'#a45531');
            oval(c,-.8,-1.6,1.3,1.36,milk);
        }
        oval(c,side*3.5,5,2.46,1.25,'#ff8796');
        c.restore();
    }
    path(c,'M-2 5Q0 8 2 5',null,ink,small?1.8:1.3);
}

// The two pairs of wings hinge at the thorax. Rear wings lag half a beat.
function wing(c,blue,t,small){
    const wave=t*(blue?9.2:13);
    at(c,1,6,1,.065*sin(wave-.74));
    c.scale(.86+.14*cos(wave-.74),1);
    if(blue){
        path(c,'M2-3Q35-9 35 9Q34 17 28 17Q23 20 27 31Q14 28 15 18Q4 21 2-3Z',
            shade(c,'#73ffff','#6b3fff',1,26),ink,2.2);
        path(c,'M12 1Q28 2 31 11Q23 11 20 18Q17 10 12 1Z','#a1fbff');
        oval(c,28,10,2.2,2.2,'#fc79bf',milk,0,1);
    }else{
        path(c,'M5-4Q32-10 35 4Q37 15 25 20C13 24 6 13 5-4Z',
            shade(c,'#ffef69','#fa6949',-6,23),ink,2.2);
        path(c,'M10-1Q16 17 29 13Q18 22 12 10Z',milk);
        oval(c,26,10,3.1,2.8,aqua,ink,0,1.1);
    }
    c.restore();
    at(c,1,4,1,.08*sin(wave)-.035);
    c.scale(.82+.16*cos(wave),1+.057*sin(wave));
    if(blue){
        path(c,'M3 0Q20-21 38-34Q48-40 44-27Q41-19 45-15C48-5 35 5 23 6Q12 5 3 0Z',
            shade(c,'#8efdfd','#147ce8',-32,36),ink,2.3);
        path(c,'M11-2Q30-21 41-33Q34-24 40-14Q39-4 29-1Q24-7 11-2Z',
            shade(c,'#78eaff','#5442d3',-30,30));
        path(c,'M17-9L32-25L24-10ZM16-3Q30-5 34 0L25 2Z',aqua);
        moon(c,34,-13,.78);
        if(!small){
            glint(c,39,-24,3.3);glint(c,28,-4,2.5);
        }
    }else{
        path(c,'M5 3Q6-18 26-29C40-39 48-25 44-12Q41-8 39-6Q40 1 33 3Q24 9 5 3Z',
            shade(c,'#fff099','#ef6531',-31,36),ink,2.3);
        path(c,'M12-3Q22-23 34-25Q45-29 38-15Q32-4 12-3Z','#ffbb34','#fff6be',0.96);
        path(c,'M15-7Q24-22 33-22Q26-15 26-9Q22-6 15-7Z',milk);
        oval(c,34,-14,5,5.7,'#c85247',milk,.48,1.4);
        oval(c,34,-14,2.9,3.4,'#fffb90');
        if(!small){
            path(c,'M14 1Q23-4 32-2M18 3Q26 1 29 2',null,milk,1.45);
            glint(c,39,-25,3.2);
        }
    }
    c.restore();
}
function antenna(c,blue,t){
    at(c,6,-8,1,.065*sin(t*3));
    if(blue){
        path(c,'M2-1Q0-16 9-21Q15-25 15-19Q13-15 11-18',null,ink,2);
        glint(c,13,-20,3.8,aqua);
    }else{
        path(c,'M1 0Q0-17 13-23Q18-23 18-18L13-16L17-14L10-12L13-10L6-8L8-6Q3-5 1 0Z',gold,ink,1.8);
        path(c,'M1-1Q4-13 12-18',null,milk,1.7);
    }
    c.restore();
}
function moth(c,blue,t,small,rider){
    for(const side of [-1,1]){
        c.save();c.scale(side,1);
        wing(c,blue,t,small);
        antenna(c,blue,t);
        c.restore();
    }
    const light=blue?'#6cfaff':'#ffbd23';
    if(rider){
        drawWildlife(c,{x:0,y:rider==='hare'?-22:-25.5,kind:rider,size:35,pose:2,shadow:false,now:t*1000});
    }
    const swing=sin(t*4);
    at(c,0,13,1,.07*swing);
    oval(c,0,6,blue?8:10,13,blue?'#358dde':'#e98729',ink,0,2);
    path(c,'M-8 5Q-1 9 8 5',null,ink,2);
    oval(c,0,14,blue?6:8,9,shade(c,milk,light,9,15),ink,0,2);
    oval(c,-2,14,2,4,milk,null,.22);
    c.restore();
    if(blue){
        path(c,'M-14 5L0 6L14 5Q16 17 5 15L0 19L-5 15Q-16 17-14 5Z',aqua,ink,2);
    }else{
        path(c,'M-17 4L-11 2L11 2L17 4Q23 10 17 11Q20 18 12 17Q10 23 6 20Q1 25-3 21Q-10 24-11 18Q-20 20-17 13Q-23 10-17 4Z',
            '#fff7b2',ink,2);
    }
    oval(c,0,14,3.8,3.8,blue?'#7870e5':'#ea5467',ink,0,1.3);
    glint(c,0,14,2.7);
    const face=blue?'M-15-2C-16-21 14-21 15-2C17 17-17 17-15-2Z':
        'M-16-5Q-16-13-8-13Q-8-18-3-15Q0-20 4-15Q11-18 10-13Q17-12 16-5L19-2L16 1L18 6Q14 12 0 12Q-13 12-17 6L-15 3L-18-1Z';
    path(c,face,shade(c,blue?'#62d9ff':'#ffdb56',milk,-14,22),ink,2.1);
    if(blue)moon(c,0,-8,.52,'#3152bf');
    else glint(c,0,-8,4.9,milk);
    eyes(c,blue,small,t);
    for(const side of [-1,1])oval(c,side*10,15+side*swing,3.8,3,milk,ink,side*.4,1.5);
}

// Sprite coordinates use the centre and full square edge, like drawWildlife.
export function drawMoth(c,x,y,size,ms,v,quiet=false){
    if(!v||!(size>0))return;
    at(c,x,y,size/100);setup(c);
    moth(c,v.color==='blue',clock(ms,quiet),size<45);
    c.restore();
}

const petalColors={bell:'#9affd7',fan:'#ffb731',star:'#ff80ba'};
function bell(c,t,small){
    const mouth='M-35 17Q-1 7 35 17Q31 26 0 28Q-34 28-35 17Z';
    path(c,mouth,'#228199',ink,2.6);
    for(const i of [-1,1,0]){
        const u=i*.27+.1*sin(t*3+i);
        at(c,i*9,13,1,u);
        path(c,'M0 0V19',null,'#ffdc57',small?4:2.8);
        oval(c,0,i?17:23,4.8,6.1,gold,ink,0,2);c.restore();
    }
    const body='M-39 16Q-31 8-30-7Q-28-32 0-31Q27-32 30-7Q30 8 39 16Q32 24 23 19Q16 31 5 21Q0 28-7 21Q-19 31-24 19Q-35 25-39 16Z';
    path(c,body,shade(c,'#47e0b6','#fffddc',-26,46),ink,3);
    path(c,'M-24 15Q-20 9-20-2Q-20-16-10-18Q-14-10-14 0Q-15 10-24 15Z',milk);
    if(!small){
        path(c,'M2-22Q10-11 7 9M13-19Q23-9 23 10',null,'#52c8aa',2.2);
        path(c,'M-27 16Q-20 7-14 17Q-4 3 4 17Q16 4 22 16Q28 8 34 16',null,'#fffef6',2);
    }
    path(c,'M-19-24Q-20-36-6-35L-1-43L5-36Q15-37 19-24L8-26L0-19L-9-26Z',
        '#37c986',ink,2.8);
    glint(c,-7,-5,small?8:6,gold);
}
function fan(c,t,small){
    const open=.98+.028*cos(t*2.6);
    c.save();c.scale(open,1);
    const shell='M0 31C-10 7-42 8-44-14Q-42-24-33-24Q-31-35-18-32Q-9-40-4-32L0-19L4-32Q10-40 18-32Q30-35 33-24Q42-24 44-14C42 8 10 7 0 31Z';
    path(c,shell,shade(c,'#fff4a6','#fc7b22',-34,60),ink,3);
    for(const side of [-1,1]){
        c.save();c.scale(side,1);
        path(c,'M1 23Q9 3 35-9Q12-3 1 23ZM2 20Q12-5 11-27Q4-9 2 20Z','#ffcf31');
        path(c,'M1 21Q12-4 28-24M2 20Q12 4 37-10',null,'#fff8bf',small?3.5:2.4);
        if(!small){
            path(c,'M2 18Q9-10 19-28M0 16Q4-11 6-28M7 13Q21 2 36-2',null,'#d55c24',1.25);
            path(c,'M13-27Q23-35 28-21Q34-19 36-17',null,milk,2.5);
        }
        c.restore();
    }
    c.restore();
    path(c,'M0 38Q-16 33-19 19Q-8 19 0 30Q8 19 19 19Q16 33 0 38Z',
        '#5fed9d',ink,2.4);
    oval(c,0,24,7.6,9,'#fc7260',ink,0,2.3);
    glint(c,-1,22,5);
}
function star(c,t,small){
    const shape='M0-45Q6-46 14-18Q47-18 43-11Q42-6 21 6Q32 40 24 36Q11 32 0 23Q-29 46-28 33Q-27 25-22 6Q-55-16-40-16Q-30-17-14-18Q-5-46 0-45Z';
    path(c,shape,shade(c,'#ffaedb','#f73186',-37,73),ink,3);
    for(let i=0;i<5;i++){
        at(c,0,-1,1,i*PI*.4);
        path(c,'M0-37Q5-27 6-16Q5-6 0 1Q-10-9 0-37Z',small?'#ffe4ba':'#ffe3ed');
        if(!small)path(c,'M0-34Q2-19 0-10L-3-14Z','#ff74aa');
        c.restore();
    }
    oval(c,0,-1,13,13,'#ffcd27',ink,0,2.4);
    glint(c,0,-1,8+1.6*sin(t*3),milk);
}
function flower(c,key,t,small){
    if(key==='bell')bell(c,t,small);
    else if(key==='fan')fan(c,t,small);
    else star(c,t,small);
}
export function drawBloom(c,x,y,size,ms,bloom,quiet=false){
    if(!(size>0))return;
    const t=clock(ms,quiet);
    at(c,x,y,size/100,.09*sin(t*2));setup(c);
    flower(c,bloom,t,size<45);
    c.restore();
}

const border='M6 83C-2 13 44 0 103 10C165 22 204-4 261 11C319 24 323 93 300 129C267 172 196 139 149 150C83 166 13 161 6 83Z';
let mask;
function leaf(c,x,y,k,r,front){
    at(c,x,y,k,r);
    path(c,'M0 1Q-24-21-2-47Q23-23 0 1Z',front?'#28b789':'#197a80','#152f55',2.6);
    path(c,'M0-4L-2-36L5-20L0-12Z',front?'#91f3a5':'#4bd8b2');
    c.restore();
}
function night(c,t,v){
    const west=v.tint==='gust',blue=v.tint==='flood';
    const sky=shade(c,blue?'#122256':west?'#271456':'#272059',
        blue?'#51e8d1':west?'#ff9588':'#ffa452',0,145);
    sky.addColorStop(.5,blue?'#146da0':west?'#804197':'#55419e');
    c.fillStyle=sky;c.fillRect(0,0,320,164);
    const night=v.sky==='moon',x=v.deep?56:151;
    glow(c,x,43,42,night?'#77faff':'#ffac47');
    if(night)moon(c,x,43,2.15);
    else{
        for(let i=0;i<6;i++){
            const u=(i*.191+t*.32)%1;
            at(c,(i*91+47)%320-59*u,110*u);
            c.globalAlpha*=sin(PI*u);
            path(c,'M-1 0L29-44L3 0Z',shade(c,'#ffea9400',milk,-44,44));
            glint(c,0,0,6+i%3);c.restore();
        }
    }
    for(let i=0;i<29;i++)glint(c,(67*i+29)%320,(41*i+3)%85,1.9+sin(i+t*1.9)*1.15);
    for(let i=0;i<10;i++){
        at(c,i*38-15+sin(t*.44+i)*3,114,.48+i%3*.18);
        path(c,'M-36 3Q-9-37-5-80Q1-104 5-73Q10-27 38 3Z','#22306a97');
        path(c,'M-4-69L0-83L4-62L0-69Z','#e1defd73');
        c.restore();
    }
    path(c,'M0 63Q64 125 175 113Q244 110 320 63V165H0Z','#254572');
    path(c,'M0 102Q67 124 149 120Q256 117 320 93V165H0Z',
        shade(c,'#0f5a75','#10374b',101,62));
    for(let i=0;i<22;i++){
        at(c,i*16-10,139,.54+(i%3)*.2,.27*sin(t*2+i));
        path(c,'M-12 8Q-14-39-8-40L1-22L10-32L8 8Z','#176b77');
        c.restore();
    }
}
function field(c,t,v){
    const n=v.deep?14:4;
    for(let i=0;i<n;i++){
        const x=v.deep?6+i*24:i<2?i*20+5:260+(i-2)*43;
        const dx=3*sin(t*1.2+i);
        at(c,x+dx,103+(i%4)*7,.24+i%3*.078,.17*sin(t*2.4+i));
        // Distant flower heads read as silhouettes at roughly 10 pixels.
        if(v.bloom==='bell'){
            path(c,'M-40 17Q-30 9-28-12Q-21-46 8-33Q27-30 30-10Q29 7 40 17Q22 33 0 24Q-28 30-40 17Z',
                '#acffd9',ink,4);
            oval(c,0,30,9,10,gold);
        }else if(v.bloom==='fan'){
            path(c,'M0 34Q-11 10-39-6Q-53-21-33-24Q-29-38-15-32Q-4-37 0-17Q4-37 15-32Q29-38 33-24Q53-21 39-6Q11 10 0 34Z',
                '#ffad31',ink,4);
            path(c,'M-26-20L0 21L26-20',null,'#fff598',6);
        }else{
            path(c,'M0-45L14-16L43-12L21 7L26 37L0 23L-26 37L-21 7L-43-12L-14-16Z',
                '#ff84ac',ink,4);
            oval(c,0,-1,14,14,gold);
        }
        c.restore();
    }
}
function fireflies(c,t,v){
    const n=v.deep?26:12;
    for(let i=0;i<n;i++){
        const x=15+(i*79+16)%286+10*sin(t*1.48+i*2.5);
        const y=36+(i*47+1)%97+8*cos(t*1.9+i*1.8);
        const size=3.4+1.8*cos(t*3+i);
        if(i%2===0)glow(c,x,y,size*2.6,v.color==='blue'?aqua:'#ffbd24');
        if(i%3===0)glint(c,x,y,size+1);
        else oval(c,x,y,size*.45,size*.45,milk);
    }
}
function rim(c,t,deep,key){
    for(const side of [-1,1]){
        at(c,side<0?0:320,0);
        if(side>0)c.scale(-1,1);
        for(let i=0;i<4;i++)leaf(c,9+12*i,154+i*4,.93+.044*i,.05+.22*i+.1*sin(i+t*2),true);
        for(let i=0;i<4;i++)leaf(c,15+i*9,16-i*4,.48+.08*i,PI+.35*i+.09*sin(i+t*2),i===1);
        if(deep){
            at(c,45,124+sin(t*2)*3,.68,.2*sin(t*2));
            flower(c,key,t,true);c.restore();
        }
        c.restore();
    }
    if(deep){
        for(let i=0;i<5;i++){
            at(c,86+i*36,147+i%2*6+sin(t*2+i)*3,.46+i%2*.15,.12*sin(i+t*2));
            flower(c,key,t+1,true);c.restore();
        }
    }
}
function nursery(c,t,v){
    // A visitor sits on the crown of the flower beside the pollinator.
    const x=98+3*sin(t*1.73),y=94+cos(t*2)*2;
    glow(c,x,y,78,petalColors[v.bloom]);
    leaf(c,x+7,y+41,1.38,.86+.07*cos(t*2),true);
    leaf(c,x-7,y+47,1.42,-.97+.07*cos(t*2),true);
    at(c,x,y,1.32,.047*sin(t*1.73));
    flower(c,v.bloom,t,false);
    c.restore();
    const lift=v.kind==='hare'?7:3;
    drawWildlife(c,{kind:v.kind,x,y:y-55+lift,size:61,now:t*1000,pose:2,shadow:false});
    for(let i=0;i<9;i++){
        const u=(t*.49+i/9)%1;
        const a=x+14+94*u,b=83+23*sin(u*PI)+6*sin(t*2+i);
        glint(c,a,b,2+4*sin(u*PI),i%2?gold:aqua);
    }
    at(c,220+5*cos(t*2),73+6*sin(t*3),1.46,.07*sin(t*2));
    moth(c,v.color==='blue',t,false);
    c.restore();
}
function parade(c,t,v){
    glow(c,160,70,88,v.color==='blue'?'#61f6ff':'#ffce3f');
    for(const side of [-1,1]){
        at(c,160,78+4*sin(t*2));
        c.scale(side,1);
        path(c,'M66-28Q86-5 117-16C152-31 139-50 125-43Q117-39 124-34M98-6Q138-6 143-24',null,'#fff6dca3',1.6);
        c.restore();
    }
    for(let i=0;i<14;i++){
        const u=(i/14+t*.27)%1;
        glint(c,33+248*u,69+35*sin(PI*u)+7*cos(t*2+i),4+2*cos(t*4+i),i%2?gold:aqua);
    }
    at(c,160+12*cos(t*1.6),87+3*sin(t*3),1.66,.108*sin(t*2));
    moth(c,v.color==='blue',t,false,v.kind);
    c.restore();
}
export function drawGarden(c,x,y,w,h,ms,v,quiet=false){
    if(!v||!(w>0&&h>0))return;
    const t=clock(ms,quiet);
    at(c,x,y);c.scale(w/320,h/164);setup(c);
    c.beginPath();c.rect(0,0,320,164);c.clip();
    c.save();mask??=new Path2D(border);c.clip(mask);
    night(c,t,v);
    field(c,t,v);
    fireflies(c,t,v);
    if(v.deep)parade(c,t,v);
    else nursery(c,t,v);
    rim(c,t,v.deep,v.bloom);
    c.restore();
    path(c,border,null,'#f6efcaec',1.6);
    c.restore();
}
