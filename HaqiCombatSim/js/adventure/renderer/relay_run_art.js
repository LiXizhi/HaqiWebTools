// A 360 × 288 painted map. The controls and their accessible prices are DOM.
import {wildlifeBrush,drawWildlife} from './wildlife_art.js';
import {relaySteps} from '../../relay_run_core.js';

const {path,oval,glow,glint,shade}=wildlifeBrush;
const lakes={flood:['#42bbb9','#166381'],glow:['#444787','#1c2956'],gust:['#ffb976','#936080']};
const cx=i=>36+i%5*72,cy=i=>36+Math.floor(i/5)*72;

function island(c,colors,active){
    path(c,'M-32 0 V12 Q-32 29 -14 30 H14 Q32 29 32 12 V0Z',
        colors[2],'#152c4caa',2);
    path(c,'M-31 -10 Q-30 -26 -15 -27 Q0 -29 17 -27 Q31 -26 31 -11 V10 Q30 24 14 24 H-14 Q-32 24 -31 8Z',
        shade(c,colors[0],colors[1],-26,50),active?'#fff3a9':'#1324369a',active?4:1.7);
    path(c,'M-25 -15 Q-22 -22 -10 -22 H9',null,'#ffffff60',3);
    if(active)path(c,'M-22 17 Q-27 15 -26 3',null,'#fff9bc',2);
}

function mountain(c){
    path(c,'M-29 11 L-14 -13 L0 -8 L9 -28 L26 -4 L30 10 L9 19 L-17 15Z','#596077','#37435d');
    path(c,'M-29 11 L-14 -13 L-14 7 L-1 1 L9 -28 L14 7 L9 19 L-17 15Z','#9392a6');
    path(c,'M-1 -8 L9 -28 L23 -8 L10 -12 L7 -5 L4 -12Z M-21 -2 L-14 -13 L-8 -5 L-15 -7Z','#fffbe4');
    path(c,'M-30 11 L-23 6 L-13 12 L-9 19 L-24 19Z','#52778a','#395174',2);
}

function terrain(c,type,star){
    if(type==='gust'){
        path(c,'M-23 -6 H2 C22 -6 9 -25 3 -14 M-14 2 H9 C27 2 25 -10 20 -10 M-20 10 H-6 C7 10 1 19 -2 15',
            null,star?'#cdfcee':'#fff5d5',4);
    }else if(type==='glow'){
        for(const [x,y] of [[-16,-3],[-4,6],[10,-6]]){
            oval(c,x,y+8,3,8,'#ffefd0');
            c.save();c.translate(x,y);
            path(c,'M-10 2 Q-5 -18 7 -8 Q19 4 9 4 L-7 4Z',star?'#f6ae74':'#bd84cf','#443671',1.6);
            oval(c,-3,-4,3,2,'#ffecaf');
            c.restore();
        }
        if(!star)path(c,'M-24 6 H18 M-11 -6 H25 M-21 14 H-6',null,'#eddbfbae',5);
    }else{
        for(let k=0;k<(star?1:3);k++){
            path(c,'M-21 -12 Q-14 -18 -7 -12 T7 -12 T21 -12',null,'#e0ffff',3.4);
            c.translate(0,10);
        }
    }
    if(star)glint(c,17,-14,8);
}

function flag(c){
    oval(c,-6,15,15,4,'#60435366');
    path(c,'M-12 16 V-21',null,'#6a3933',5);
    path(c,'M-10 -19 Q0 -23 8 -19 T24 -20 L19 -10 L22 0 Q15 6 4 3 T-10 2Z','#eb5945','#973936',2);
    path(c,'M-9 -16 Q2 -19 10 -15',null,'#ffb784',3);
    oval(c,-12,-21,3,3,'#ffef98');
    glint(c,4,-9,7,'#fff688');
}

function starGem(c){
    glow(c,-4,-4,31,'#ffe448');
    path(c,'M-4 -25 L3 -12 L18 -11 L7 0 L10 15 L-4 8 L-17 15 L-15 0 L-25 -11 L-10 -12Z','#ffcf36','#a9502e',2.7);
    path(c,'M-4 -25 L-4 -4 L-25 -11 L-10 -12Z M-4 -4 L7 0 L10 15Z','#fff6b0');
    glint(c,15,-18,8,'#fff');
}

function cargo(c,type){
    if(type==='flood'){
        path(c,'M0 -14 Q-21 7 0 10 Q20 7 0 -14Z','#66e4fd','#204885',2);
        oval(c,-3,0,2,3,'white');
    }else if(type==='gust'){
        path(c,'M-6 7 Q-11 -9 9 -13 Q11 -8 8 -1 L3 0 L7 2 Q4 8 -6 7Z','#ffda62','#9b4632',2);
        path(c,'M-10 10 L3 -6',null,'#fff6d0',2.6);
    }else{
        glow(c,0,0,21,'#ffdd4a');
        oval(c,0,0,8,8,'#fff79a','#9c5029',2);
        glint(c,0,0,6);
    }
}

const colors={
    path:['#adcf70','#70b980','#3b746a'],rock:['#647383','#51596b','#343952'],
    flood:['#60c9ed','#2684bf','#21517d'],gust:['#fca364','#dc6743','#91434d'],
    glow:['#9884c5','#59498b','#303467'],lit:['#57d4ad','#2c9996','#22686a'],
    precious:['#ffd97b','#e49b43','#965241'],
};
function tile(c,s,i,active){
    c.save();c.translate(cx(i),cy(i));
    const t=s.tiles[i],prize=i===s.prize&&!s.star;
    const key=prize||i===s.goal?'precious':t==='weather'?(s.star?'lit':s.type):t==='paw'?'lit':t;
    island(c,colors[key],active);
    if(t==='rock')mountain(c);
    else if(i===s.goal)flag(c);
    else if(prize)starGem(c);
    else if(t==='weather')terrain(c,s.type,s.star);
    else if(t==='paw')drawWildlife(c,{kind:'fox',stage:'track',size:53,x:-4,y:-5});
    else{
        path(c,'M-20 1 Q-14 5 -14 12 Q-20 11 -20 1 M-14 12 Q-15 3 -8 5Z','#4b9461');
        oval(c,10,-14,2,2,'#eff5ad');
        if(i%3===1)oval(c,-16,6,3,3,'#fff39b');
    }
    c.restore();
}

export function drawRelay(c,s,{kind,variant},from=s.pos,progress=1){
    c.save();c.lineCap='round';c.lineJoin='round';
    const [top,bottom]=lakes[s.type];
    c.fillStyle=shade(c,top,bottom,0,288);c.fillRect(0,0,360,288);
    const steps=relaySteps(s);
    for(let i=0;i<20;i++)tile(c,s,i,steps.includes(i));
    const x=cx(from)+(cx(s.pos)-cx(from))*progress;
    const y=cy(from)+(cy(s.pos)-cy(from))*progress;
    c.translate(x,y);
    oval(c,0,18,21,5,'#213f5a77');
    c.translate(0,-13*Math.sin(Math.PI*progress));
    drawWildlife(c,{kind,variant,size:58,pose:progress<1?2:1,x:0,y:-3,shadow:false});
    c.translate(-15,10);
    cargo(c,s.fromType);
    if(s.star)glint(c,32,-29,10);
    c.restore();
}
