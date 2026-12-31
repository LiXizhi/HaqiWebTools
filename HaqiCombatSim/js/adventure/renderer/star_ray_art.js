import {wildlifeBrush} from './wildlife_art.js';

const {path,oval,shade,glint}=wildlifeBrush;
const {sin,cos}=Math;
const cream='#fffbee',ink='#262452',gold='#ffdb55';
const coats={
    hush:{light:'#ffffff',back:'#cccdff',tip:'#7768ce',spot:'#7162ce',trail:'#fff1b1'},
    call:{light:'#fff791',back:'#ffa338',tip:'#ed486c',spot:'#c53f69',trail:'#ffbd63'},
    foam:{light:'#c2fffe',back:'#3fe6cd',tip:'#0888c4',spot:'#117abd',trail:'#9affe8'}
};

function crescent(c){
    path(c,'M2-7A7 7 0 1 0 6 3Q0 5-1 0Q-3-4 2-7Z',gold,cream,1.5);
}
function note(c,fill){
    path(c,'M0 3V-8Q1-6 6-6V-2L1-4V4',fill,ink,1.7);
    path(c,'M0 3V-6L5-4',null,cream,1.4);
    oval(c,-2,4,4,3,fill,ink,-.31,1.5);
}
function bubble(c,x,y,r){
    oval(c,x,y,r,r,'#8efaff47','#bfffee',0,1.25);
    oval(c,x+.23*r,y+.61*r,.42*r,.14*r,'#74d9ff',null,-.36);
    oval(c,x-.35*r,y-.47*r,.27*r,.15*r,'#fff',null,-.63);
}
function tail(c,t,sail,coat){
    // The ribbon undulates behind the wing. The symbol stays on its tip.
    const y=sin(t-.3)*7;
    c.beginPath();
    c.moveTo(3,2);
    c.bezierCurveTo(-19,3+cos(t)*8,-21,-11+sin(t)*11,-41,y);
    c.strokeStyle=ink;c.lineWidth=4.8;c.stroke();
    c.strokeStyle=coat.light;c.lineWidth=2;c.stroke();
    c.save();c.translate(-41,y);c.rotate(-.22+.18*sin(t));
    if(sail==='foam'){
        bubble(c,0,0,6.5);
        bubble(c,-5,-9,2);
    }else if(sail==='call')note(c,gold);
    else crescent(c);
    c.restore();
}

// Right-facing, centered including the tail. The fins pivot at different
// points of the body, leaving the face readable at the small dive size.
export function drawRay(c,x,y,width,ms,sail,reduce=false){
    if(!Object.hasOwn(coats,sail)||!(width>0))return;
    const coat=coats[sail],t=reduce?0:ms*.001;
    const beat=t*(sail==='hush'?2.4:sail==='foam'?3.3:4.1);
    c.save();
    c.translate(x,y);c.scale(width/100,width/100);
    c.rotate(.052*sin(beat-.6));
    c.lineJoin=c.lineCap='round';
    tail(c,beat-.5,sail,coat);
    c.save();
    c.translate(12,-4);
    c.scale(1,.78+.22*cos(beat+.6));
    path(c,'M-17 5Q-11-10-22-24C-25-31 9-25 20 1Z',
        shade(c,coat.tip,coat.back,-23,24),ink,2.3);
    path(c,'M-16-22Q-4-19 2-12',null,cream,2.6);
    c.restore();
    // Soft horns and a moonlit belly in three-quarter view.
    path(c,'M28-9Q37-10 41-16Q45-10 39-5Z',coat.back,ink,2.1);
    path(c,'M-14 0Q-1-5 7-12C18-21 38-16 41-7L46-9Q46-3 43 0C41 14 19 19 7 12Q1 9-14 5Z',
        shade(c,coat.light,coat.back,-17,18),ink,2.3);
    path(c,'M5 6Q10-2 25 1Q31 4 42-1C40 11 22 18 10 12Z',cream);
    path(c,'M10-9Q15-14 21-14',null,'#ffffff',2.4);
    const blink=cos(beat*.5+1.4)>.993;
    for(const dx of [19,36]){
        if(blink)pathEye(c,dx);
        else{
            oval(c,dx,-1.7,3.15,4.4,ink);
            oval(c,dx-.7,-3.5,1.25,1.55,'#fff');
        }
        oval(c,dx+(dx>25?1:-2),4,3.3,1.7,'#ff8f97');
    }
    if(sail==='call')path(c,'M24 3Q28 5 32 3Q28 14 24 3Z','#ff848b',ink,1.45);
    else path(c,'M25 4Q28 8 31 4',null,ink,1.8);
    glint(c,27,-10,5.8,coat.spot);
    c.save();
    c.translate(7,2);c.scale(1,.74+.26*cos(beat));
    path(c,'M-5-6Q-20-4-20 4Q-14 16-27 25C-31 30 5 31 10 10',
        shade(c,coat.back,coat.tip,-5,30),ink,2.35);
    path(c,'M-19 24Q-10 25 1 17 M-16 2L-13 0',null,cream,2.2);
    oval(c,-2,5,3.3,2.2,coat.spot,null,-.4);
    oval(c,-9,9,1.8,1.8,cream);
    oval(c,-10,15,1.42,1.42,cream);
    c.restore();
    c.restore();
}

function pathEye(c,x){
    c.save();c.translate(x,-1);
    path(c,'M-3 0Q0 3 3 0',null,ink,2.2);
    c.restore();
}

// A glimmer passes between the pair and the moving heart of the scene.
// The small one follows the glimmer, even when the lotus swings away.
function signal(c,x,y,u,sail){
    const grow=sin(Math.PI*u);
    c.save();
    c.translate(x,y);
    c.globalAlpha*=Math.min(1,4*grow);
    c.scale(.67+.51*grow,.67+.51*grow);
    if(sail==='call'){
        c.rotate(.38*sin(u*8));
        note(c,gold);
    }else if(sail==='foam'){
        bubble(c,0,0,7);
        glint(c,4,4,3,cream);
    }else glint(c,0,0,7);
    c.restore();
}

export function rayFamily(c,t,sail,{cue:[cueX,cueY],calf:[childX,childY,tilt]}){
    const coat=coats[sail];
    const beat=sail==='hush'?t*.92:sail==='call'?t*1.8:t*1.36;
    const x=65+5*sin(beat),y=45+3*sin(beat*2);
    c.save();
    if(sail==='hush'){
        c.save();c.translate(x-14,y-2);
        path(c,'M18-35C-20-34-17 19 22 18Q29 19 33 15C1 61-65 15-29-24Q-12-40 18-35Z',
            shade(c,'#fffce6','#ffe072',-21,54),cream,1.6);
        c.restore();
        for(let i=0;i<5;i++)glint(c,22+22*i,17+8*cos(i+beat),4+1.8*sin(beat*2+i));
    }else if(sail==='call'){
        c.save();c.translate(x,y);
        for(let i=0;i<3;i++){
            c.save();c.translate(0,i*6-5);c.rotate(.08*sin(beat+i));
            path(c,'M-56 9Q-42 39-9 17Q39-35 67-18',null,['#ffa88a','#ffe070','#ffe7aa'][i],2.3);
            c.restore();
        }
        c.restore();
    }else{
        for(let i=0;i<6;i++){
            const u=(i*.21+beat*.14)%1;
            c.save();c.globalAlpha*=sin(Math.PI*u);
            bubble(c,25+i*17+7*sin(beat+i),89-69*u,6+5*(i%3));
            c.restore();
        }
    }
    const light=c.createRadialGradient(x,y,6,x,y,43);
    light.addColorStop(0,coat.trail+'d9');light.addColorStop(1,coat.trail+'00');
    oval(c,x,y,43,43,light);
    drawRay(c,x,y,112,t*1000,sail);
    c.save();c.translate(childX,childY);c.scale(-1,1);
    c.rotate(tilt);
    drawRay(c,0,0,76,t*1000+450,sail);
    c.restore();
    for(let i=0;i<3;i++){
        const u=(beat*.24+i/3)%1;
        const first=u<.5,d=first?u*2:u*2-1;
        const a=first?x+51:cueX,b=first?y:cueY;
        const dx=first?cueX:childX-34,dy=first?cueY:childY-9;
        signal(c,a+(dx-a)*d+(first?0:sin(d*Math.PI)*19),
            b+(dy-b)*d-sin(d*Math.PI)*(first?19:9),d,sail);
    }
    c.restore();
}
