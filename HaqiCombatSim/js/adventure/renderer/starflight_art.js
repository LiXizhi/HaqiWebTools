import {drawWildlife,wildlifeBrush} from './wildlife_art.js';
import {drawRay} from './star_ray_art.js';

const {path,oval,shade,glint,glow}=wildlifeBrush;
const {sin,cos,PI}=Math;
const ink='#302151',pearl='#fffbe2',gold='#ffd854',ice='#9dfff4';
const veil='M8 70C-1 22 62 5 120 19C176 31 229-17 285 19Q324 47 309 88C333 154 207 156 138 142Q67 146 8 70Z';
let frame;

function cloud(c,x,y,w,tint,light){
    c.save();c.translate(x,y);c.scale(w/100,w/100);
    path(c,'M-48-2Q-42-9-32-7C-30-20-20-23-12-19C-6-37 19-37 22-14Q34-16 36-6Q43-8 49-2Q49 2 40 2H-44Q-51 2-48-2Z',
        tint||shade(c,pearl,'#b995ff',-25,27));
    path(c,'M-31-9Q-26-22-11-18C-2-36 15-32 21-15M-32 7H-9M27 7H35',null,light,2.2);
    c.restore();
}
function backdrop(c,t,v){
    const water=v.source==='water';
    const dusk=c.createLinearGradient(0,0,0,164);
    dusk.addColorStop(0,'#151e52');
    dusk.addColorStop(.56,water?'#265898':'#524299');
    dusk.addColorStop(1,water?'#77dfdd':'#ffafac');
    c.fillStyle=dusk;c.fillRect(0,0,320,164);
    c.save();
    c.globalAlpha*=.24;
    for(let i=0;i<4;i++){
        c.save();c.translate(68*i+20*sin(t*.54+i),0);
        path(c,'M-96 72Q19 8 103-10H181Q20 31-96 72Z',shade(c,ice,'#b37eff00',0,74));
        c.restore();
    }
    for(let i=0;i<29;i++){
        const x=(71*i+33)%320,y=(23*i+12)%125;
        glint(c,x,y,2.8+1.6*sin(t*1.7+i),pearl);
    }
    c.restore();
    cloud(c,25+sin(t*.32)*15,42,76,'#dba6ff22','#f6e5ff48');
    cloud(c,282+cos(t*.34)*13,84,78,'#bfeeff17','#f6e5ff47');
    cloud(c,104+sin(t*.4)*21,145,110,'#ffd8e330','#f9f6ff41');
    for(let i=0;i<5;i++)cloud(c,i*78+12*sin(t*.5+i),166,104+i%2*10,'#d6dbff70','#ffecd573');
}

// A deliberately quiet centre leaves the launch path and touch markers clear.
export function drawSky(c,x,y,w,h,ms,l,reduce=false){
    if(!l||!(w>0&&h>0))return;
    c.save();c.translate(x,y);c.scale(w/320,h/164);
    c.beginPath();c.rect(0,0,320,164);c.clip();
    c.lineCap=c.lineJoin='round';
    backdrop(c,reduce?0:ms*.001,l);
    c.restore();
}

function star(c,x,y,size,a){
    c.save();c.translate(x,y);c.rotate(a);c.scale(size/28,size/28);
    path(c,'M-6-19Q0-38 6-19L10-10L21-9Q38-8 24 3L16 10L18 21Q20 34 8 26L0 21L-11 28Q-23 32-18 18L-16 10L-26 1Q-37-9-20-10L-10-11Z',
        shade(c,'#fffbd3','#ffb432',-19,42),'#873f4d',2.3);
    path(c,'M-21-4L-7-6L0-20 M-13 20L-11 10',null,pearl,3.1);
    c.restore();
}

function stardust(c,t){
    // The star streams turn into the curve of the cloud at their lowest point.
    for(let i=0;i<13;i++){
        const u=(t*.35+i*.379)%1,x=131+(i*59)%205-u*63,y=u*152;
        c.save();c.globalAlpha*=sin(PI*u);
        c.translate(x,y);
        path(c,'M0 0Q12-13 41-45Q13-8 0 0',i%2?'#ffe1a8':'#fff0a683');
        glint(c,0,0,4+(i%4)*2,i%2?gold:ice);
        c.restore();
    }
}

function shootingStar(c,t){
    c.save();c.translate(163+7*sin(t*1.4),78+4*cos(t*2));c.rotate(-.01+.03*sin(t*1.7));
    path(c,'M-7-9Q56-76 141-58C78-45 79 34 0 26Z',shade(c,'#ffc95a','#f07198',-48,61),ink,2.4);
    path(c,'M8-10Q66-65 127-55Q66-46 24-5Z',pearl);
    path(c,'M12 3Q89-50 100-43Q60 6 12 14Z','#ffe966');
    path(c,'M12 9Q43 16 79-20',null,'#ffe7fb',3);
    glow(c,0,0,54,'#ffa22b');
    star(c,0,0,35,.16);
    for(const side of [-1,1]){
        oval(c,side*9-2,2,2.35,4,ink);
        oval(c,side*13-2,9,4,2,'#fc898c');
    }
    path(c,'M-6 7Q-2 14 2 7',null,ink,2.2);
    glint(c,20,-13,7);
    c.restore();
    star(c,250+8*sin(t),71+6*cos(t*3),13,.4*t);
    star(c,206+8*cos(t*1.7),28+6*sin(t*2),10,-.5*t);
    star(c,129+5*cos(t*2),121+5*sin(t*2),10,-.3*t);
}

function passenger(c,x,y,s,t,l){
    drawWildlife(c,{x,y,size:s,now:t*1000,kind:l.kind,variant:l.variant,pose:2,shadow:false});
}

function moonBoat(c,t,v){
    c.save();c.translate(210,77+4*sin(t*1.3));c.rotate(.05*cos(t*1.7));
    glow(c,-1,-5,70,'#ffc871');
    path(c,'M-11 18V-50',null,ink,5);
    path(c,'M-11 18V-50',null,pearl,2.6);
    c.save();c.translate(-10,-46);c.scale(.97+sin(t*2)*.08,1);
    path(c,'M0 0C19-9 42 13 70 3L59 15L68 25C36 32 23 13 0 23Z',shade(c,'#ffb896','#ff4973',0,24),ink,2);
    path(c,'M5 6Q19 3 26 8 M40 16Q51 20 57 17',null,pearl,2);
    glint(c,32,12,8);c.restore();
    star(c,-11,-51,9,.17);
    passenger(c,-13,-1,68,t,v);
    path(c,'M-90-18C-51 29 48 39 76-47C87-57 84 21 47 39C-15 75-77 39-90-18Z',
        shade(c,'#ffffd3','#ffac2e',-8,55),ink,3);
    path(c,'M-77-2C-39 36 44 37 77-33',null,pearl,5);
    path(c,'M-52 27Q-27 47 0 45',null,'#de704e',2.6);
    for(const [x,y,h] of [[-33,46,17],[0,52,16],[26,48,21],[74,-26,37]]){
        c.save();c.translate(x,y);c.rotate(.24*sin(t*2+x*.05));
        c.fillStyle=pearl;c.fillRect(-.7,0,1.4,h);
        glint(c,0,h,h>30?10:6);c.restore();
    }
    for(const x of [-38,-9,20,45])glint(c,x,34-x*x/230,8,pearl);
    oval(c,63,-2,4,2,pearl,null,-.95);
    star(c,-87,-14,11,.2);
    c.restore();
}

function skyWhale(c,t){
    c.save();c.translate(203,75+3*sin(t*1.7));c.rotate(.04*sin(t*2));c.scale(.96,.96);
    glow(c,-23,-44,39,'#fff270');
    path(c,'M-76 38C-14 86 94 55 113-6C121 68-24 106-76 38Z',shade(c,'#a8fff761','#fff0b8cf',-6,80));
    for(let i=0;i<9;i++){
        const u=(i/9+t*.13)%1;
        glint(c,-68+169*u,53+21*sin(u*4.14)-18*u,3+4*sin(u*PI),i%2?ice:gold);
    }
    // The flukes pivot around the narrow tail stock, away from the eye.
    c.save();c.translate(50,2);c.rotate(.17*sin(t*2.2));
    path(c,'M-4 14Q11 7 15-11Q5-14 2-40Q18-40 26-25Q33-37 56-33Q51-9 32-8Q31 23-4 31Z',
        shade(c,'#8eebff','#6151e5',-40,57),ink,2.5);
    path(c,'M10-34Q22-27 24-13Q29-27 48-29Q44-21 28-14Q22 2 17 2Q24-11 10-34Z',ice);
    glint(c,24,-14,6);c.restore();
    path(c,'M58-1C30-3 27-32-23-37C-75-43-106 3-84 37Q-63 63-6 51C31 43 43 23 64 24',
        shade(c,'#92fbff','#7950da',-35,55),ink,3.2);
    path(c,'M-89 22Q-62 47-18 32Q12 24 39 16L59 21Q24 28 14 40Q-24 58-56 50Q-88 47-89 22Z',
        shade(c,pearl,'#ffa0e0',30,27));
    path(c,'M-78-9Q-53-36-28-31 M-18-30L-8-27',null,'#fbffef',4.3);
    path(c,'M3 32C37 24 29 62 62 51Q55 73 22 66Q-6 58-15 43',shade(c,'#619bff','#9759e4',31,36),ink,2.8);
    path(c,'M-6 44Q20 66 49 58Q35 65 20 58Z',ice);
    oval(c,-50,9,7,9,ink,pearl,0,1.8);
    oval(c,-53,6,2.6,3,pearl);
    oval(c,-40,21,8,4,'#ff9fbf');
    path(c,'M-87 18Q-77 32-64 20',null,ink,2.7);
    path(c,'M-16 2L-4-12L13 2L32 6L46 15',null,pearl,1.5);
    for(const [x,y] of [[-16,2],[-4,-12],[13,2],[32,6],[46,15]])glint(c,x,y,5+sin(x+t*3)*2);
    path(c,'M-39-32L-48-52L-32-45L-23-61L-15-45L1-50L-7-29Z',
        shade(c,pearl,gold,-56,22),ink,2.3);
    oval(c,-23,-41,4.3,6,'#ff689e',pearl,0,1.4);
    glint(c,-23,-60,6);
    c.restore();
}

function memory(c,t,l,draw){
    // Keep the real landmark miniature in its own bubble, mirrored in mist.
    c.save();c.translate(63,115+2*sin(t*2));
    const water=l.source==='water';
    glow(c,0,0,46,water?ice:'#ffd373');
    oval(c,0,0,42,40,shade(c,water?'#3151c3':'#5063ad',water?'#64ddd3':'#50dcb7',-38,73),'#dffffe',0,2.1);
    const k=water?(l.depth===2 ? .278 : .46):.348;
    c.save();c.scale(k,k);
    c.translate(water?-191:l.depth===1?-182:-186,water&&l.depth===1?-72:-83);
    draw(c,t,true);c.restore();
    path(c,'M-36-14Q-30-29-15-32M-36-8L-37-5M30 17Q27 24 17 29',null,'#fffcdf',2.9);
    glint(c,30,-26,9);
    c.restore();
}

export function drawStarflight(c,t,v,draw){
    // A round-edged patch of sky floats over the map as well as the card.
    c.save();
    c.beginPath();c.rect(0,0,320,164);c.clip();
    c.save();
    frame??=new Path2D(veil);
    c.clip(frame);backdrop(c,t,v);
    if(v.flight==='rain')stardust(c,t);
    c.restore();
    path(c,veil,null,'#f4caff88',1.8);
    c.save();c.translate(17,1);
    for(let i=0;i<5;i++){
        c.save();c.translate(i*1.5,-i*3);
        path(c,'M8 62C63 188 219 167 279 58',null,['#dd75ff','#8c96ff','#88f0f0','#ffe087','#ffeae7'][i],3.6);
        c.restore();
    }
    c.restore();
    for(const [x,y] of [[25,44],[92,21],[122,28],[207,11],[275,22],[295,113],[130,142],[225,143]]){
        glint(c,x,y,5+sin(t*2+x)*2);
    }
    if(v.flight==='moon')moonBoat(c,t,v);
    else{
        if(v.flight==='crown')skyWhale(c,t);
        else shootingStar(c,t);
        const x=269+3*sin(t*1.3),y=149+2*cos(t*2);
        cloud(c,x,y,89,null,'#fffdcf');
        passenger(c,x,y-29,59,t,v);
        c.save();c.translate(x,y);c.scale(1,.44);
        cloud(c,0,0,92,null,'#fffdcf');c.restore();
    }
    memory(c,t,v,draw);
    const x=60+4*sin(t),y=43+5*sin(t*1.8);
    glow(c,x,y,35,ice);
    drawRay(c,x,y,104,t*1000,v.sail);
    c.restore();
}
