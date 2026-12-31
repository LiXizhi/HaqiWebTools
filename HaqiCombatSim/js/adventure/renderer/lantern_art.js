import {drawBoat} from './brook_art.js';
import {rayFamily} from './star_ray_art.js';
import {drawStarflight} from './starflight_art.js';
import {wildlifeBrush} from './wildlife_art.js';

const {path,oval,shade,glint,glow}=wildlifeBrush;

const ink='#472755',cream='#fffbe1',lemon='#ffdc65',jade='#166355';
const {sin,cos}=Math;

function moon(c,x,y,r){
    c.save();c.translate(x,y);c.scale(r/24,r/24);
    glow(c,0,0,50,'#fff684');
    oval(c,0,0,23,23,shade(c,'#fff9ca','#ffa338',-20,43),ink,0,2.2);
    path(c,'M9-20A21 21 0 1 0 18 10Q-10 18-10-4Q-7-20 9-20Z',cream);
    oval(c,-13,-11,4,2,'#fff',null,-.7);
    glint(c,10,-5,10,lemon);glint(c,21,16,6);
    c.restore();
}

function fish(c,x,y,k,t){
    c.save();c.translate(x,y);c.scale(k,Math.abs(k));c.rotate(sin(t*3)*.2);
    c.save();c.rotate(sin(t*9)*.25);
    path(c,'M3 0Q-5-15-14-13Q-14-3-8 0Q-14 5-14 13Q-2 13 3 0Z',lemon,ink,2);
    c.restore();
    path(c,'M0 0Q12-20 28-4Q32 0 28 4Q17 17 0 0Z',shade(c,'#ff8558',lemon,-8,15),ink,2.2);
    path(c,'M13-7Q9 0 12 6',null,cream,4);
    oval(c,21,-2,2,3,ink);c.restore();
}

function shell(c,t,sail){
    c.save();c.translate(191,91+sin(t*2)*3);
    c.save();c.scale(1,.96+.04*cos(t*2));
    path(c,'M-31 15Q-99-23-66-44Q-62-68-38-61Q-26-85 0-71Q26-85 38-61Q62-68 66-44Q99-23 31 15Z',
        shade(c,'#ffc7d5','#ac47ac',-77,83),ink,3.5);
    path(c,'M-56-38Q-58-58-42-53M-29-58Q-26-70-10-65M10-65Q24-70 30-58M42-53Q58-58 56-38',null,cream,4);
    path(c,'M-68-43L-20 8 M-38-61L-10 6 M0-70V0 M38-61L10 6 M68-43L20 8',null,'#bb519682',4);
    oval(c,0,-12,56,23,'#913681',ink,0,2.4);
    oval(c,0,-9,52,17,'#ffc8ad');
    c.restore();
    moon(c,0,-26+sin(t*1.7)*6,29);
    path(c,'M-66-13C-52 1-23-7-14 0Q0-7 14 0C23-7 52 1 66-13Q63 8 49 12Q43 30 23 26Q0 46-23 26Q-43 30-49 12Q-63 8-66-13Z',
        shade(c,'#ffdcaf','#fb5689',-12,49),ink,3.5);
    path(c,'M-48 10L-42 3 M-24 24L-18 7 M24 24L18 7 M48 10L42 3',null,'#bb386d',3);
    oval(c,0,13,8,9,'#3de2dd',ink,0,2.2);glint(c,-2,10,5,cream);
    c.restore();
    if(sail)return {cue:[191,65+sin(t*2)*3+sin(t*1.7)*6],
        calf:[259+9*cos(t),132+7*sin(t*2),.24+.18*cos(t*2)]};
    fish(c,68+sin(t)*23,47+cos(t*2)*10,.91,t);
    fish(c,292+cos(t)*8,119+sin(t*2)*10,-.8,t+1);
}

function jelly(c,x,y,s,t){
    c.save();c.translate(x,y);c.scale(s,s);
    for(let j=-2;j<=2;j++){
        const k=15*j;
        const u=k+sin(t*2+j)*10, v=65-j*j*4+sin(t*3+j)*6;
        c.beginPath();c.moveTo(k,0);c.bezierCurveTo(k+16,31,k-21,35,u,v);
        c.lineWidth=9;c.strokeStyle=ink;c.stroke();
        c.lineWidth=6;c.strokeStyle=j%2?'#ffaadf':'#88fffc';c.stroke();
        oval(c,u,v,5,6,lemon,ink,0,1.8);
        glint(c,u+2,v-2,4);
    }
    c.save();c.scale(1+sin(t*3)*.06,1-sin(t*3)*.08);
    path(c,'M-59 0C-55-77 56-77 59 0Q53 14 40 8Q28 21 13 10Q0 22-13 10Q-28 21-40 8Q-53 14-59 0Z',
        shade(c,'#fff7f8','#b36af9',-20,36),ink,3.6);
    path(c,'M-59-5C-57-81 57-81 59-5Q51 6 31-1Q0 12-31-1Q-51 6-59-5Z',
        shade(c,'#a8fff9','#6277fc',-59,55),ink,3.5);
    path(c,'M-49-24Q-43-45-16-52 M-49-17L-50-14',null,'#fffef0',5);
    for(const k of [-1,1]){
        oval(c,k*18,-21,4.5,7,ink);oval(c,k*18-1,-24,1.6,2,'#fff');
        oval(c,k*30,-11,6,3,'#ffa5d2');
    }
    path(c,'M-5-15Q0-9 5-15',null,ink,2.5);
    glint(c,17,-41,11);
    c.restore();c.restore();
}
function river(c,t,sail){
    c.save();c.translate(173,87);c.rotate(-.2);
    oval(c,0,0,139,27,'#515cd957','#84f9ff',0,2.5);
    oval(c,0,0,120,18,'#cf8eff40','#f8e4ff',0,1.7);
    for(let i=0;i<13;i++){
        const a=i*.49+t*.47;
        glint(c,cos(a)*132,sin(a)*23,4+sin(i+t*2)*2,i%2?cream:lemon);
    }
    c.restore();
    if(!sail)jelly(c,107+cos(t*1.5)*7,39+sin(t*2)*6,.47,t+1);
    jelly(c,268+sin(t*1.2)*9,(sail?53:76)+sin(t*2)*9,.56,t+2);
    jelly(c,178+sin(t*1.1)*9,73+cos(t*2)*6,.99,t);
    if(sail)return {cue:[195+sin(t*1.1)*9,32+cos(t*2)*6],
        calf:[261+sin(t*1.2)*15,132+10*sin(t*2-.4),.27+.14*cos(t*2)]};
}
function lotus(c,x,y,s,t){
    c.save();c.translate(x,y);c.scale(s,s);
    oval(c,0,6,49,12,'#80d540',jade,0,3);
    path(c,'M-40 6Q0 13 40 6',null,'#c8ff9c',2.4);
    for(const n of [0,-1,1,-2,2]){
        c.save();c.rotate(n*(.54+sin(t*2.1)*.04));
        path(c,'M0 0Q-24-16 0-44Q24-16 0 0Z',shade(c,'#ff6692','#fff7e7',-39,35),'#952e71',2.4);
        path(c,'M0-7L0-27',null,cream,2.2);c.restore();
    }
    oval(c,0,-3,13,8,lemon,'#a2552e',0,2.4);
    glint(c,3,-7,5,cream);
    c.restore();
}
function vine(c,x,y,s,t){
    c.save();c.translate(x,y);c.scale(s,s);c.rotate(sin(t*2)*.14);
    path(c,'M0 0C-10-4-24-2-29-28Q0-27 0 0Z M0 0C9-4 23-1 28-28Q0-25 0 0Z',
        shade(c,'#def954','#5bbf4a',-28,25),jade,2.7);
    path(c,'M-17-16L0-1L16-15',null,'#54a33c',2.2);c.restore();
}
function swing(c,t,sail){
    path(c,'M245 130C255 11 220 34 114 23Q87 22 78 38Q76 45 86 48',null,jade,10);
    path(c,'M245 128C255 11 220 34 114 23Q87 22 78 38Q76 45 86 48',null,'#baf36f',5);
    vine(c,238,54,.94,t);vine(c,246,96,1.1,t+1);
    vine(c,99,34,.62,t+1);lotus(c,243,130,1.07,t);
    const angle=.31*sin(t*1.8);
    c.save();c.translate(151,27);c.rotate(angle);
    for(const x of [-23,23]){
        path(c,x<0?'M-23 0V76':'M23 0V76',null,jade,5);
        path(c,x<0?'M-23 0V76':'M23 0V76',null,'#dcff7c',2.2);
        vine(c,x,32,.31,t);
    }
    lotus(c,0,77,.7,t);c.restore();
    if(sail)return {cue:[225,41],calf:[159-56*sin(angle),27+56*cos(angle),-angle]};
    c.save();c.translate(44+sin(t)*15,51+sin(t*3)*8);c.rotate(.43);
    c.scale(1,.85+sin(t*16)*.11);
    for(const side of [-1,1])for(const n of [0,1]){
        oval(c,side*11,n*12,14,5,'#c1fffe',ink,.26*(n?1:-1)*side,2);
    }
    oval(c,0,12,3,13,lemon,ink,0,2);oval(c,0,-1,6,6,'#ff905d',ink,0,2);c.restore();
}
function crown(c,t,sail){
    const x=186+sin(t)*6,y=88+sin(t*2)*5;
    const spread=.86+sin(t*3)*.11,angle=.12*sin(t*3-.31);
    c.save();c.translate(x,y);
    for(const k of [-1,1]){
        c.save();c.scale(k*spread,1);c.rotate(angle);
        path(c,'M20 31C47-46 125-82 115-35Q111-11 87 4C120 9 90 51 65 49Q42 48 20 31Z',
            shade(c,'#fff48b','#ff658f',-57,90),ink,3.6);
        path(c,'M37 24Q83-32 108-40M44 31Q78 4 87 4M48 35L78 34',null,'#99446c',3);
        oval(c,98,-13,11,6,cream,ink,-.76,1.8);
        glint(c,81,21,10,cream);
        c.restore();
    }
    path(c,'M-43 29Q-32 52-20 54L-13 47L0 69L8 57L16 61L27 46Q41 42 42 29Z',shade(c,'#fbb4ae','#7b5994',30,37),ink,2.5);
    oval(c,0,29,45,10,'#bdea50',jade,0,3);
    path(c,'M-19 30Q-3 19-11-3L-33-23L-28-30L-6-18L-8-35L3-35L4-9L28-34L30-23L9 3Q7 17 21 29Z',
        shade(c,'#ffde91','#bf6556',-32,56),ink,3);
    path(c,'M-56-23Q-70-43-46-51Q-39-74-20-67Q6-87 28-62Q54-67 50-47Q76-37 52-18Q44 1 23-11Q1 2-11-12Q-34 4-38-16Q-56-7-56-23Z',
        shade(c,'#eeff74','#24bb91',-73,58),jade,3);
    for(const [x,y,s] of [[-41,-27,.41],[11,-22,.37],[37,-40,.49],[-9,-46,.58]]){
        lotus(c,x,y,s,t+x);
    }
    vine(c,-21,28,.65,t);vine(c,29,27,.55,t+1);
    oval(c,0,13,6,8,'#723f47',ink,0,2);glint(c,0,12,5);
    c.restore();
    if(sail)return {cue:[x-9,y-46],calf:[x+76*spread,y-49+76*sin(angle),-angle-.18]};
}

// This strip sits above the two visitors, or inside a 320-unit postcard.
export function drawLantern(c,x,y,w,h,ms,l,reduce=false){
    if(!l||!(w>0&&h>0))return;
    const t=reduce?0:ms*.001;
    c.save();
    c.translate(x,y);c.scale(w/320,h/164);
    c.lineCap=c.lineJoin='round';
    const water=l.source==='water';
    const draw=water?l.depth===2?river:shell:l.depth===2?crown:swing;
    if(l.flight){
        drawStarflight(c,t,l,draw);
        c.restore();
        return;
    }
    oval(c,185,146,102,11,'#178daca8','#d3ffff',0,2.1);
    oval(c,182,145,77,5,'#acffff59','#e9fff9',0,1.5);
    for(let i=0;i<10;i++){
        const u=(t*.22+i*.39)%1;
        const x=20+i*30+sin(t*2+i)*6,y=139-u*119;
        if(water)oval(c,x,y,3+i%3,3+i%3,'#6afcffa3',cream,0,1.5);
        glint(c,x+1,y-2,water?2:4+sin(t*3+i)*1.3);
    }
    if(['hush','call','foam'].includes(l.sail)){
        // Leave room on the bow and by the far bank for the two rays.
        const dx=water?46:56,dy=7,scale=.84;
        c.save();c.translate(dx,dy);c.scale(scale,scale);
        const {cue:[u,v],calf:[a,b,tilt]}=draw(c,t,true);
        c.restore();
        rayFamily(c,t,l.sail,{cue:[dx+u*scale,dy+v*scale],calf:[dx+a*scale,dy+b*scale,tilt]});
    }else draw(c,t);
    drawBoat(c,65+Math.sin(t*1.4)*6,155,93,ms,l,reduce);
    c.restore();
}
