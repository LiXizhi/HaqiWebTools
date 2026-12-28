import {drawWildlife} from './wildlife_art.js';

const TAU=Math.PI*2;
const riverX=i=>68+i*102;
const airX=i=>48+i*61;
const blend=(a,b,t)=>a+(b-a)*t;
const wave=(i,t)=>Math.sin(t+i);
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
function gradient(c,y,h,...palette){
    const g=c.createLinearGradient(0,y,0,y+h);
    palette.forEach((p,i)=>g.addColorStop(i/(palette.length-1),p));
    return g;
}
function path(c,d,fill,edge,size=1){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(edge){c.strokeStyle=edge;c.lineWidth=size;c.stroke(p);}
}
function oval(c,x,y,w,h,color,r=0){
    c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);c.fillStyle=color;c.fill();
}
function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    oval(c,x,y,r,r,g);
}
function star(c,x,y,r,fill='#fff39b',edge='#d37b34'){
    c.beginPath();
    for(let i=0;i<10;i++){
        const a=i*TAU/10-Math.PI/2,scale=i%2?.54:1;
        c.lineTo(x+r*scale*Math.cos(a),y+r*scale*Math.sin(a));
    }
    c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=1.7;c.stroke();
}
function fir(c,x,y,h,color){
    c.save();c.translate(x,y);c.scale(h/50,h/50);
    path(c,'M0 -50 Q-4 -36 -11 -30 L-7 -31 Q-9 -25 -15 -20 L-10 -21 Q-12 -15 -20 -9 Q-11 -5 -2 -6 L-3 0 H3 L2 -6 Q12 -5 20 -9 Q12 -15 10 -21 L15 -20 Q9 -25 7 -31 L11 -30 Q4 -36 0 -50Z',color);
    c.restore();
}
function badge(c,x,y,txt,lit){
    oval(c,x,y,10,10,lit?'#fff6b6':'#192c4fd9');
    c.font='bold 13px sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=lit?'#562d1f':'#fffde0';c.fillText(txt,x,y+.7);
}
function rock(c,x,y,up,highlight,t){
    c.save();c.translate(x,y);
    oval(c,0,7,42,10,'#d4fdffcc');
    oval(c,0,7,39,8,'#126079');
    if(up){
        if(highlight)glow(c,0,-6,48,'#fff179e0');
        path(c,'M-35 6 L-31 -8 L-16 -14 L19 -13 L32 -7 L35 4 Q31 13 0 14 Q-25 14 -35 6',highlight?'#b76b2f':'#4f6277','#17455c',2);
        path(c,'M-35 3 L-31 -8 L-17 -12 L-6 2 L-13 12 L-31 9Z',highlight?'#d89339':'#8498a0');
        oval(c,0,-5,32,11,highlight?'#ffffbf':'#b3cebd');
        oval(c,0,-4,29,9,highlight?'#ffcb50':'#8ea9a8');
        if(highlight)star(c,0,-9+wave(x,t*5),11);
    }else{
        oval(c,0,5,31,8,'#2c7491');
        for(let i=0;i<3;i++){
            const s=Math.sin(t*4+i)*5;
            oval(c,s-9+i*8,1+i*5,17-i*2,1.8,'#9fe7ee');
        }
    }
    c.restore();
}
function river(c,s,f,t,move){
    const a=s.rare;
    rect(c,0,0,340,198,gradient(c,0,185,a?'#544397':'#2f6482',a?'#9ddcfc':'#a9dbdc','#d8fafa'));
    path(c,'M0 0 L49 6 L78 28 L91 38 L112 15 L133 26 L148 17 L167 53 L219 11 L235 28 L266 4 L305 31 L340 7 V100 H0Z',a?'#685b97':'#397581');
    path(c,'M0 5 Q42 24 73 61 Q102 47 130 56 Q171 64 230 33 Q294 45 340 13 V100 H0Z','#21536a');
    for(let i=0;i<18;i++)fir(c,3+i*21,79,30+(i*61)%44,'#123c50');
    rect(c,0,75,340,123,gradient(c,75,124,'#8aded7','#1d97ab','#175576'));
    path(c,'M96 77 Q115 71 124 43 L221 43 Q226 66 244 77Z','#62bbc7');
    for(let i=0;i<11;i++){
        const x=i*9+121;
        const drift=a?1-(t*.8+.3*i)%1:(t*.8+.3*i)%1;
        const y=45+drift*25;
        oval(c,x+(i-5)*drift*2,y,2,8,'#b6ebee',-.09*(i-5));
    }
    if(a){
        for(let i=0;i<16;i++){
            const h=(i/16+t*.29)%1;
            const x=170+wave(i,t*1.7)*(39+20*h), y=70-h*65;
            glow(c,x,y,9,'#72edffdb');
            oval(c,x,y,2.8,4,'#e9ffff');
        }
        star(c,170,23+wave(1,t*2)*2,11,'#99fefe','#2072ad');
    }
    for(let i=0;i<14;i++)oval(c,108+i*10,76+2*wave(i,t*4),11,6,'#c3ffffb3');
    for(let i=0;i<50;i++){
        const x=((i*53+6000-(i%3+3)*20*t)%400+400)%400-25;
        oval(c,x,81+(i*47)%117,6+(i%7),1,i%3===1?'#ffffff99':'#99fff64d');
    }
    for(const side of [1,-1]){
        c.save();c.translate(side===1?0:340,0);c.scale(side,1);
        path(c,'M0 12 L46 9 L59 48 L78 52 L83 71 L32 79 L28 112 L9 129 L0 126Z','#1b5864');
        path(c,'M0 9 L39 5 L54 44 L31 76 L18 72 L8 39Z','#336474');
        fir(c,23,89,94,'#12394d');fir(c,65,62,42,'#143c4f');
        c.restore();
    }
    for(let i=0;i<38;i++) {
        const y=(i*37+t*182)%215-11;
        const x=(i*59)%350-y*.2;
        rect(c,x,y,1,5.5,'#edfdff7a');
    }
    const p=move?.p??0;
    const jump=move&&!move.error;
    const from=riverX(s.index?s.steps[s.index-1]:1),to=riverX(move?.choice??f.target);
    rock(c,from,176+32*p,true,false,t);
    for(let i=0;i<3;i++){
        const on=(f.open&&f.target===i);
        rock(c,riverX(i),109+(jump&&i===f.target?p*67:0),on,on&&!jump,t);
        badge(c,riverX(i),80,['左','中','右'][i],on);
    }
    const x=blend(from,to,p),y=147-(jump?0:14)*p-Math.sin(Math.PI*p)*61;
    drawWildlife(c,{kind:s.kind||'hare',variant:s.variant??(a?1:0),x,y,now:t*1000,size:54,pose:jump?2:1,face:to>from?1:-1});
    if(move?.error)for(let i=0;i<7;i++)oval(c,x+5*(i-3),y+20+3*wave(i,t*8),8,5,'#bffbffbb');
    if(f.open&&!move){
        rect(c,0,194,340,4,'#14395c');rect(c,0,194,340*f.expires,4,'#ffdb72');
    }
}
function cloud(c,x,y,q,color){
    c.save();c.translate(x,y);c.scale(q,q);
    path(c,'M-69 4 Q-75 -14 -47 -18 C-46 -30 -30 -37 -14 -31 Q13 -65 30 -21 Q47 -25 49 -13 Q76 -16 72 4Z',color);
    c.restore();
}
function glider(c,s,x,y,t,tilt){
    c.save();c.translate(x,y);c.rotate(tilt);
    path(c,'M0 19 L-31 -14 M0 19 L32 -14 M0 -21 V15',null,'#653933',1.5);
    path(c,'M-40 -12 Q0 -48 40 -12 Q30 -14 19 -9 Q0 -16 -19 -9 Q-30 -14 -40 -12Z',s.rare?'#ffe993':'#fff3b8','#75393f',1.5);
    path(c,'M-38 -13 Q-21 -28 -8 -28 L-21 -11 Q-30 -14 -38 -13 M38 -13 Q21 -28 8 -28 L21 -11 Q30 -14 38 -13Z',s.rare?'#cf3764':'#e35d3e');
    star(c,0,-21,6,'#ffc143');
    drawWildlife(c,{kind:s.kind||'bird',variant:s.variant??(s.rare?2:0),x:0,y:7,size:35,now:t*1000,shadow:false});
    c.restore();
}
function summit(c,s,f,t,move){
    const dir=Math.sign(f.wind),a=s.rare;
    rect(c,0,0,340,198,gradient(c,0,198,a?'#60529a':'#1072ac',a?'#ff9b8f':'#7fd9ed','#ffe6a4'));
    glow(c,58,47,90,'#ffef9ffd');oval(c,58,47,25,25,'#fffbcc');
    for(let i=0;i<8;i++){
        const x=((i*79+dir*t*(8+2*i))%510+510)%510-94;
        cloud(c,x,45+i*17,.62+(i%3)/5,i%2?'#fff9cbba':'#ffffff85');
    }
    for(let i=0;i<8;i++){
        const x=i*58-40,y=(i*43)%64+88;
        const color=i%2?'#436588':'#738bab';
        path(c,'M'+x+' '+y+' l-82 133 H'+(x+74)+'Z',color);
        path(c,'M'+x+' '+y+' l-25 41 19 -13 6 9 8 -15 11 7 Z','#ffeed0');
    }
    if(a){
        c.save();c.translate(261,101+wave(1,t*1.7)*3);
        path(c,'M-69 0 L-40 20 L-19 15 L-4 47 L21 16 L34 21 L53 1 L13 -5Z','#674867');
        path(c,'M-8 3 L-5 41 L12 12 L35 8 L50 0Z','#8e6679');
        oval(c,-9,0,60,9,'#2f7056');oval(c,-9,-4,54,8,'#90ce65');
        fir(c,-31,-4,43,'#175844');fir(c,-17,-4,32,'#316750');
        path(c,'M-4 -7 L-1 -37 H14 L19 -7Z','#ffe9a2','#aa6346');
        path(c,'M-6 -36 L7 -51 L19 -36Z','#b34536','#aa6346');
        c.save();c.translate(7,-32);c.rotate(t*.72);
        for(let k=0;k<4;k++){
            path(c,'M0 -2 V-22 L6 -21 L4 -7Z','#ffedce','#a86a47');
            c.rotate(TAU/4);
        }
        oval(c,0,0,3,3,'#88483b');c.restore();
        c.restore();
    }
    for(let i=0;i<6;i++)cloud(c,i*82-31+wave(t,i)*10,211+(i%2)*10,1.2,'#fff6da');
    const launch=airX(s.lane);
    const landing=airX(f.landing);
    const sx=airX(f.target);
    for(let i=0;i<5;i++){
        const x=airX(i);
        c.save();c.setLineDash([3,6]);path(c,'M'+x+' 21 v146',null,'#fffce6aa',1.3);c.restore();
        badge(c,x,182,String(i+1),i===s.lane);
        if(i!==f.target)badge(c,x,30,String(i+1),false);
    }
    if(s.assisted&&!move){
        c.save();
        c.setLineDash([5,4]);
        path(c,'M'+launch+' 112 Q'+launch+' 83 '+landing+' 32',null,'#144668',2.5);c.restore();
        oval(c,landing,32,9,9,'#1d7a80');
    }
    glow(c,sx,31,30,'#fffabd');star(c,sx,31+wave(0,t*4)*1.5,17,'#ffe366','#924725');
    for(let j=0;j<4;j++){
        c.save();c.translate(38+j*88+dir*8*wave(j,t*3),76);
        c.scale(dir,1);
        path(c,'M-30 0 H26 L17 -8 M26 0 L17 8 M7 -8 L16 0 7 8',null,'#2452838a',6);
        path(c,'M-30 0 H26 L17 -8 M26 0 L17 8 M7 -8 L16 0 7 8',null,'#fff6c5',2.6);
        c.restore();
    }
    const p=move?.p??0;
    const x=blend(launch,landing,p*p),y=140+2.2*wave(0,t*3.5)-105*p;
    glider(c,s,x,y,t,.04*wave(0,t*3.5)+dir*.2*p);
    if(p>.77&&!move.error)glow(c,sx,31,(p-.77)*210,'#fff79c');
}
const shrooms=['#ee6e62','#54e8cb','#ae89ff'];
function mushroom(c,x,y,i,lit,t){
    c.save();c.translate(x,y);
    if(lit)glow(c,0,-15,73,'#faff99');
    oval(c,0,27,35,7,'#0a203c88');
    path(c,'M-11 -4 Q-9 8 -18 20 Q-15 30 0 28 Q16 30 19 20 Q13 6 12 -5Z',
        gradient(c,0,31,'#865b58','#ffd497','#eed4a7'),'#553050',2);
    c.translate(0,lit?-3+wave(0,t*5)*2:0);
    oval(c,0,0,37,10,lit?'#fffca3':'#ffd7b2');
    path(c,'M-36 0 C-45 -9 -17 -40 0 -40 C20 -40 45 -7 36 0 Q0 10 -36 0Z',
        gradient(c,-40,46,lit?'#ffffbd':'#fff7d9',lit?'#f6bd39':shrooms[i],lit?'#f18532':'#62287f'),
        lit?'#fffdb1':'#442755',2);
    for(const side of [-1,1]){
        oval(c,side*23,-12,5,7,'#fffae7dc',.4*side);
        oval(c,side*15,-26,3,3,'#fffae7d9');
    }
    if(i===0)star(c,0,-15,10,'#ffe992','#762e5c');
    if(i===1){
        oval(c,0,-15,9,9,'#225a66');oval(c,0,-15,7,7,'#ffee84');oval(c,3,-17,5.7,6,'#225a66');
    }
    if(i===2){
        for(let k=0;k<5;k++)oval(c,6*Math.cos(k*TAU/5),-15+6*Math.sin(k*TAU/5),4,4,'#fff2d2');
        oval(c,0,-15,4,4,'#cd6080');
    }
    c.restore();
}
function grove(c,s,f,t,move){
    rect(c,0,0,340,198,gradient(c,0,198,'#1c1742',s.rare?'#9255a3':'#187b89','#0b3345'));
    glow(c,145,44,84,s.rare?'#ffd185be':'#8af8eab8');
    oval(c,145,44,25,25,'#ffefc9');oval(c,158,39,20,22,s.rare?'#c4889f':'#5fabae');
    if(s.rare){
        for(let i=0;i<115;i++){
            const x=i*113%340;
            const y=27+Math.sin(x/62+t*.14)*23+(i*41%27);
            glow(c,x,y,10,'#d38affa0');oval(c,x,y,i%4===0?1.8:.9,1,'#fff6ff');
        }
        for(let i=0;i<5;i++)star(c,55+i*53,26+wave(i,t*.6)*16,4,'#fffcae','#ffffff');
    }
    for(let i=0;i<24;i++)fir(c,12+i*15,125,42+(i*47)%61,'#0b284765');
    for(const side of [1,-1]){
        c.save();c.translate(side===1?0:340,0);c.scale(side,1);
        path(c,'M18 -12 Q51 99 -11 105 L-6 142 93 134 Q31 98 51 27 Q95 30 118 -7 L75 6 65 -12Z','#141634');
        path(c,'M12 70 Q61 91 71 135 H-8 V61Z','#16183e');
        for(let i=0;i<9;i++)oval(c,8+i*8,89+(i%3)*9,15,27,i%2?'#0e464e':'#0d374a',i*.34);
        c.restore();
    }
    path(c,'M0 119 Q76 122 111 109 Q206 101 252 121 Q312 104 340 110 V198 H0Z','#102b3a');
    for(let i=0;i<76;i++)oval(c,(i*47)%340,98+(i*71)%101,2,6,i%3?'#135354':'#397056',i*.66);
    for(let i=0;i<30;i++){
        const x=(i*151)%328+8+5*wave(i,t),y=(i*23)%170+4*wave(i*33,t*1.2);
        glow(c,x,y,5+wave(i,t*2)*3,'#edff5aba');oval(c,x,y,1.5,1.5,'#fffe8b');
    }
    const light=move?.choice??f.light;
    for(let i=0;i<3;i++){
        const x=riverX(i),lit=light===i;
        mushroom(c,x,140,i,lit,t);
        badge(c,x,180,['星','月','花'][i],lit);
    }
    const x=light==null?169+wave(0,t)*20:riverX(light);
    const y=light==null?69+wave(1,t*3.6)*4:74;
    glow(c,x,y,33,'#f7f95b');
    for(const sign of [-1,1])oval(c,x+sign*12,y-7,9,5,'#dafff5d9',sign*-.55);
    oval(c,x,y,10,11,'#36374d');oval(c,x,y+2,9,8,'#fafc8b');
    for(const sign of [-1,1])oval(c,x+sign*4,y,1.6,2.5,'#303654');
}

const scenes={flood:river,gust:summit,glow:grove};
export function drawWeatherRun(c,s,f,time,move){
    c.save();
    c.lineCap=c.lineJoin='round';
    scenes[s.type](c,s,f,s.reduced?0:time/1000,move);
    c.restore();
}
