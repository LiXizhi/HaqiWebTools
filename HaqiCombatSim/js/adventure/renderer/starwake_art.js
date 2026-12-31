import {drawWildlife,wildlifeBrush} from './wildlife_art.js';

const {path,oval,glow,glint,shade}=wildlifeBrush;
const {cos,sin,PI}=Math;
const ink='#312251',cream='#fffbe0',gold='#ffcb50',jade='#73ffe5';
const veil='M7 76C-3 13 59 2 104 12C173 26 196-7 259 11C327 29 319 95 298 129C260 178 200 133 130 150C61 168 12 142 7 76Z';
let edge;

function place(c,x,y,s=1,a=0){
    c.save();c.translate(x,y);c.scale(s,s);c.rotate(a);
}
function bud(c,x,y,size,angle,bright){
    place(c,x,y,size,angle);
    path(c,'M0 0Q-13-10 1-22Q14-8 0 0Z',bright?gold:jade,ink,1.8);
    path(c,'M0-2L0-12',null,cream,1.6);
    c.restore();
}
function gem(c,x,y,size){
    place(c,x,y,size/11);
    path(c,'M0-12L4-5L12-4L6 2L8 10L0 6L-8 10L-6 2L-12-4L-4-5Z',
        shade(c,cream,'#ffb438',-10,16),'#914066',1.6);
    path(c,'M-6-2L-2-3L0-7',null,cream,2.2);
    c.restore();
}
function lotus(c,x,y,s,t){
    place(c,x,y,s);
    oval(c,0,1,26,6,'#64cf84','#14455c',0,2);
    for(const n of [-2,2,-1,1,0]){
        place(c,0,0,1,n*(.58+.05*sin(t*2)));
        path(c,'M0 2Q-15-10 0-26Q15-10 0 2Z',shade(c,cream,'#ff669e',-24,20),'#983866',1.8);
        path(c,'M0-4L0-15',null,cream,1.7);c.restore();
    }
    glint(c,0,-2,6);c.restore();
}

function antlers(c,t,simple){
    for(const sign of [-1,1]){
        c.save();c.scale(sign,1);c.rotate(.035*sin(t*2));
        const trunk='M6-16Q21-24 23-41M17-27Q29-27 33-32M12-21Q8-27 11-33';
        path(c,trunk,null,ink,simple?9:7);
        path(c,trunk,null,gold,simple?5:4.4);
        if(!simple){
            bud(c,19,-30,.6,-.52,false);
            bud(c,29,-30,.6,1.65,true);
            glint(c,12,-32,5);glint(c,33,-32,4,jade);
        }
        gem(c,23,-41,simple?9:6+sin(t*2)*.9);
        c.restore();
    }
}

function head(c,t,simple,deep){
    antlers(c,t,simple);
    for(const sign of [-1,1]){
        c.save();c.scale(sign,1);c.rotate(.09*sin(t*3+sign));
        path(c,'M13-10Q26-26 35-21Q32-5 18-1Z',jade,ink,2.3);
        path(c,'M20-8Q23-14 31-17Q27-10 20-8Z','#ff8f93');
        c.restore();
    }
    path(c,'M-23 2C-27-28 19-28 22-4Q29 21-2 21Q-33 21-23 2Z',
        shade(c,'#ceffed',deep,-19,33),ink,2.7);
    if(!simple){
        path(c,'M-20-6Q-17-13-12-14M11-14L15-11',null,cream,2.2);
    }
    path(c,'M-22 2Q-17 0-10 8Q-5 1 4 9Q13 0 21 5C20 24-25 24-22 2Z',cream);
    for(const s of [-1,1]){
        const x=s*12-3;
        oval(c,x,0,3.2,4.7,ink);
        oval(c,x-.9,-1.3,1.3,1.7,cream);
        oval(c,x+s*3,7,4,2,'#ff9199');
    }
    oval(c,-4,8,3,1.9,ink);
    path(c,'M-8 11Q-4 15 0 11',null,ink,1.4);
    gem(c,-2,-14,7.8);
}

// The back pair of legs trails the front, with the knee bending on recovery.
function leg(c,x,y,a,far,fold){
    place(c,x,y,1,a);
    path(c,'M-7-4Q-7 10 0 18Q5 18 7-4',far?'#3a6aa8':jade,ink,2.2);
    place(c,0,15,1,fold);
    path(c,'M-4-2Q-5 7-3 17L4 17Q5 5 3-2',far?'#62c0cd':cream,ink,2.1);
    path(c,'M-3 13L4 13Q9 22-3 20L-5 18Z',gold,ink,2);
    path(c,'M-2 15H1',null,cream,1.5);
    c.restore();c.restore();
}
function deer(c,t,v,small=false){
    const beat=t*4.4;
    const deep=small?'#0dbbd1':v.pair&&v.sky==='moon'?'#bf54db':v.pair||v.rare?'#6750de':'#128bc8';
    place(c,35,-2,1,.25*sin(beat));
    path(c,'M0 3Q15-17 34-21Q31 5 5 8Z',cream,ink,2.7);
    path(c,'M9 1Q18-7 28-14Q20 1 9 1Z',jade);c.restore();
    const legs=(far,a)=>{
        leg(c,far?-19:-27,8,.84+.5*sin(a),far,-.24+.67*cos(a));
        leg(c,far?30:36,6,-.39+.56*cos(a),far,-.73+.46*sin(a));
    };
    legs(true,beat-1.82);
    path(c,'M-45-28Q-31-10 8-15C52-26 60 12 33 16Q12 12-11 19Q-40 27-44-12Z',
        shade(c,'#a4faff',deep,-20,34),ink,2.8);
    path(c,'M-39-10Q-37 19-5 12Q19 6 29 13Q13 12-11 18Q-36 27-39-10Z',cream);
    path(c,'M-16 0L0-7L13 3L28-7L35-3',null,cream,1.1);
    for(const [x,y] of [[-16,0],[0,-7],[13,3],[28,-7],[35,-3]])glint(c,x,y,3+sin(t*3+x),cream);
    legs(false,beat+.45);
    path(c,'M-42-13Q-39-4-24-10L-25-4L-17-2L-22 4Q-48 4-42-13Z','#ff7084',ink,2);
    gem(c,-32,3,5);
    place(c,-42,-21,1.07,.055*sin(beat));
    head(c,t,small,deep);c.restore();
}

function rider(c,x,y,s,t,v){
    drawWildlife(c,{x,y,kind:v.kind,now:t*1000,size:s,pose:2,shadow:false});
}
function hull(c,t){
    path(c,'M-87-39C-41 13 37 26 86-47Q92-50 89-33C70 63-58 75-89-33Q-91-42-87-39Z',
        shade(c,'#fffcbc','#ff9d26',-23,57),ink,3.3);
    path(c,'M-76-20Q5 46 77-22',null,cream,4.7);
    path(c,'M-44 12Q-5 42 38 17',null,'#de7456',2.9);
    for(const x of [-47,-21,5,31,57])glint(c,x,21-x*x*.006,6+1.3*sin(t*2+x),cream);
    gem(c,-86,-36,8);
}
function island(c,t,v){
    const lush=v.rare||v.pair;
    for(const x of [-43,-19,20,54]){
        const u=(t*.6+x+44)%1;
        place(c,x,26-x*x*.006,1,.06*sin(t*2+x));
        path(c,'M-6-6L-1 33Q1 39 3 33L6-5Z',shade(c,cream,'#90ffec4a',0,30));
        glint(c,0,13+u*19,4*sin(u*PI)+1,jade);c.restore();
    }
    place(c,34,-9,1,.04*sin(t*1.9));
    path(c,'M-5-1Q8-14 1-45Q11-41 10-24Q16-30 24-30Q10-18 8-1Z',gold,ink,2.2);
    for(const [x,y] of [[21,-43],[-2,-44],[10,-55]]){
        oval(c,x,y,19,14,shade(c,'#cdff8c','#29cba0',y-13,25),ink,0,2.5);
        oval(c,x-5,y-7,8,2.4,'#f6ffab',null,-.23);
    }
    gem(c,11,-58,9);
    c.restore();
    oval(c,-3,-9,72,18,shade(c,jade,'#229eb6',-19,26),ink,0,2.6);
    oval(c,-3,-13,60,9,'#65d9ea',cream,0,1.7);
    rider(c,-17,v.kind==='bird'?-34:-32,57,t,v);
    lotus(c,-54,-13,v.pair?.63:.84,t);
    lotus(c,38,-9,.72,t+1);
    if(lush){
        lotus(c,5,-9,.53,t+2);
        for(const x of [-40,4,65]){
            place(c,x,28-x*x*.004,1,.14*sin(t*1.5+x));
            path(c,'M0 0V22',null,cream,1.8);gem(c,0,22,6.6);c.restore();
        }
    }
    hull(c,t);
}

// Long-distance peaks drift more slowly than the curling water at the feet.
function sea(c,t,v){
    const dawn=v.tint==='gust',spring=v.tint==='flood';
    const sun=dawn?'#ffcb91':spring?'#79f9e1':'#efa0fa';
    const g=shade(c,dawn?'#432677':spring?'#122156':'#291952',sun,0,118);
    g.addColorStop(.55,dawn?'#c14c92':spring?'#256eb2':'#6049b7');
    c.fillStyle=g;c.fillRect(0,0,320,164);
    const sx=v.pair?266:v.sky==='rain'?58:51;
    glow(c,sx,54,51,sun);
    oval(c,sx,54,22,22,shade(c,cream,sun,34,38),cream,0,1.5);
    for(let i=0;i<30;i++){
        const x=(75*i+11)%320,y=(23*i+17)%102;
        glint(c,x,y,1.8+sin(t*1.5+i)*1.2,cream);
    }
    for(let i=0;i<(v.sky==='moon'?5:11);i++){
        const u=(t*.2+.217*i)%1;
        place(c,(127*i)%370-69*u,108*u,1);
        c.globalAlpha*=sin(u*PI)*.9;
        path(c,'M0 0L29-47L3-1Z',shade(c,'#ffead100',cream,-47,46));
        glint(c,0,0,3+i%5);c.restore();
    }
    for(let i=0;i<7;i++){
        place(c,i*59-21+7*sin(t*.44),110,.55+i%4*.15);
        path(c,'M-55 1Q-35-6-28-25Q-18-54-9-52Q1-51 10-28L31-10L49 1Z','#36357370');
        path(c,'M-27-24L-10-45L-8-31L4-37Q-7-71-27-24Z','#ffecf77a');c.restore();
    }
    c.fillStyle=shade(c,spring?'#218cb6':'#5453c4',spring?jade:'#fb91ce',108,58);
    c.fillRect(0,108,320,56);
    for(let i=0;i<13;i++){
        const x=(i*57+23*sin(t*.66+i)+320)%320,y=110+i*3.4;
        oval(c,x,y,8+i%4*3,1,'#e3fff9a8');
        oval(c,sx+6*sin(t*2+i*2),y,19-i,1.2,'#ffedb3ae');
    }
}
function spray(c,t){
    for(let i=0;i<9;i++){
        place(c,42*i-15+18*sin(t*.61),149+sin(t*2+i)*4,.62+i%3*.16);
        path(c,'M-40 7Q-26-7-13-10C4-19 7-28 30-17Q15-20 22-10Q32 3 41 4V25H-40Z',
            shade(c,'#9afff0','#6593ee',-20,32));
        path(c,'M-30 0Q-15-9-10-10Q13-28 29-17Q13-20 24-10',null,cream,2.8);c.restore();
    }
}
function whale(c,x,y,k,t){
    place(c,x,y,k,.06*sin(t*2));
    path(c,'M-32 7Q-10-19 15 0Q33 10 35-7Q22-9 24-20Q32-22 40-12Q44-19 57-17Q51-5 43-4C37 29-21 39-32 16Z',
        shade(c,'#b2faff','#6552de',-6,28),ink,2.4);
    path(c,'M-30 16Q-5 31 18 18Q-4 35-30 16Z',cream);
    path(c,'M-17 0Q-9-5 3-3M27-17L31-14',null,cream,2.6);
    path(c,'M-28 13Q-25 17-20 14',null,ink,1.7);
    oval(c,-15,9,2.4,3.2,ink);
    oval(c,-16,8,1,1,cream);
    oval(c,-7,15,4,2,'#ff8cba');
    path(c,'M-9-7Q-12-18-20-16M-9-7Q-8-25 3-24',null,cream,2.4);
    glint(c,-1,-26,6);c.restore();
}

// The smaller companions echo the shape of the leader, with their own gait
// or drifting rhythm. Keep them apart even at invitation-card scale.
function companions(c,t,v){
    for(const side of [-1,1]){
        const u=t+(side>0?.83:.18);
        if(v.sky==='rain'){
            place(c,161+side*107+3*cos(u*1.6),99+side*6+4*sin(u*4.4),side>0?.5:.46);
            deer(c,u,v,true);
        }else{
            place(c,160+side*112+3*cos(u*1.6),94+side*6+5*sin(u*2),.4,.065*cos(u*2));
            for(const x of [-28,7,37]){
                path(c,'M'+x+' 17v39',null,cream,3);
                gem(c,x,56,8);
            }
            oval(c,0,-6,71,20,jade,ink,0,4);
            lotus(c,0,-9,2.05,u);
            hull(c,u);
        }
        c.restore();
    }
}

// Coordinates are local to the caller so the scene can sit on a paper
// postcard, a travelling marker or a second visitor's invitation.
export function drawStarwake(c,x,y,w,h,ms,v,reduce=false){
    if(!v||!(w>0&&h>0))return;
    const t=reduce?0:ms*.001;
    place(c,x,y);c.scale(w/320,h/164);c.lineCap=c.lineJoin='round';
    c.beginPath();c.rect(0,0,320,164);c.clip();
    c.save();edge??=new Path2D(veil);c.clip(edge);sea(c,t,v);
    const group=v.rare&&!v.pair;
    if(v.pair)whale(c,43,91+5*sin(t*1.4),.72,t);
    if(v.pair)whale(c,264,105+5*sin(t*1.8),.69,t+.8);
    spray(c,t);
    if(v.pair)glow(c,194,51,60,'#ffc958');
    else if(v.sky==='moon')glow(c,170,77,79,'#ffe45c');
    c.restore();
    path(c,veil,null,'#ffe7c6a6',2);
    if(group)companions(c,t,v);
    if(v.sky==='rain'||v.pair){
        const k=v.pair?1.07:group?.95:1.1;
        place(c,162+5*cos(t*1.5),(group?87:93)+3*sin(t*4.4),k);
        if(v.pair){
            place(c,32,-29,.62,.038*sin(t*2));
            island(c,t,v);c.restore();
        }else{
            glow(c,14,-24,40,'#ffd047');
            for(const i of [1,2,3])bud(c,32,-13,.68,.44*i,false);
            rider(c,15,-31,48,t,v);
        }
        deer(c,t,v);c.restore();
        for(let i=0;i<5;i++){
            const u=(i*.2+t*.58)%1;
            const y=v.pair?77-30*sin(u*PI)+4*sin(t*2+i):99-33*sin(u*PI)+8*sin(t*3+i);
            gem(c,v.pair?246+55*u:212+84*u,group?y-33:y,3+(v.pair?3:5)*sin(u*PI));
        }
    }else{
        place(c,group?160+3*sin(t):170+6*sin(t),91+4*cos(t*1.6),group?.92:1.06,.025*cos(t*1.5));
        island(c,t,v);c.restore();
        if(!group)lotus(c,276,130+4*sin(t),.79,t);
    }
    for(const [a,b] of [[37,36],[65,128],[233,26],[298,87],[104,141],[211,146]]){
        glint(c,a,b,6+sin(t*3+a)*2);
    }
    c.restore();
}

export function drawWisp(c,x,y,size,ms,v,reduce=false){
    if(!v||!(size>0))return;
    const t=reduce?0:ms*.001;
    place(c,x,y,size/100,.045*sin(t*2.2));
    c.lineCap=c.lineJoin='round';
    if(v.sky==='rain'){
        place(c,0,17,1.25);
        head(c,t,true,v.rare?'#7655dc':'#12c0dd');c.restore();
    }else{
        place(c,0,9,.5);
        lotus(c,-5,-14,1.88,t);
        hull(c,t);c.restore();
    }
    c.restore();
}
