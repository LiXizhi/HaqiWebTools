import {drawWhale} from './skywhale_art.js';
import {drawHabitat} from './wildlife_landscape.js';
import {drawWildlife} from './wildlife_art.js';
import {drawBeacon} from './weather_art.js';

const colors={flood:['#70fbff','#edffff'],gust:['#ffd157','#fff4b6'],glow:['#e6a1ff','#fff9c1']};
function spark(c,x,y,r,color){
    c.beginPath();
    for(let k=0;k<8;k++){
        const a=k*Math.PI/4,arm=k%2?r*.33:r;
        c.lineTo(x+arm*Math.cos(a),y+arm*Math.sin(a));
    }
    c.fillStyle=color;c.fill();
}
function streamer(c,sky,x,y,end,lift,ms,notes){
    const [color,light]=colors[sky],t=ms/1000;
    const curve=u=>y-Math.sin(u*Math.PI)*lift+Math.sin(u*8+t*2)*3;
    c.save();
    c.shadowColor=color;c.shadowBlur=7;
    for(let j=0;j<2;j++){
        c.beginPath();
        for(let i=0;i<=36;i++){
            const u=i/36;
            c.lineTo(x+(end-x)*u,curve(u)+j*5);
        }
        c.lineWidth=j?1:2;c.strokeStyle=j?light:color;c.stroke();
    }
    for(let i=0;i<notes;i++){
        const u=(i/notes+ms/5800)%1;
        c.save();c.translate(x+(end-x)*u,curve(u));c.rotate(Math.sin(u*12+t)*.52);
        if(sky==='glow')spark(c,0,0,5+Math.sin(u*26)*2,light);
        else{
            c.beginPath();c.ellipse(0,0,sky==='flood'?4:6,sky==='flood'?4:2.6,-.62,0,Math.PI*2);
            c.fillStyle=sky==='flood'?'#30bde4af':color;c.fill();
            c.lineWidth=1.1;c.strokeStyle=light;c.stroke();
            c.beginPath();c.moveTo(-2,1);c.lineTo(2,-1);c.stroke();
        }
        c.restore();
    }
    c.restore();
}

// Layered over the exact pod rectangle both in the world and on a friend's screen.
export function drawSong(c,x,y,w,h,ms,song,reduce=false){
    if(!song||!colors[song.sky])return;
    const t=reduce?0:ms,tri=song.phase==='chorus';
    c.save();c.translate(x,y);c.scale(w/320,h/164);
    streamer(c,song.sky,154,116,284,24,t,6);
    if(tri)streamer(c,song.sky,45,110,277,86,t,10);
    drawWildlife(c,{kind:song.kind,variant:song.variant,x:258,y:105+Math.sin(t/420)*3,
        size:63,face:-1,pose:2,now:t,shadow:false});
    c.restore();
}
// Cloud petals frame the old marker. Keep the parcel or landmark legible.
export function drawBlossoms(c,sky,x,y,r,ms){
    const t=ms/1100,[base,edge]=colors[sky];
    c.save();c.translate(x,y);
    for(let j=0;j<5;j++){
        const u=2*Math.PI*j/5+.15*Math.sin(t);
        c.save();c.translate(r*Math.cos(u),r*Math.sin(u));
        c.rotate(Math.sin(t*2+j)*.4);
        for(let k=0;k<5;k++){
            c.rotate(2*Math.PI/5);c.beginPath();c.ellipse(0,-4,2.5,3.9,0,0,2*Math.PI);
            c.fillStyle=base;c.fill();c.lineWidth=.85;c.strokeStyle=edge;c.stroke();
        }
        c.beginPath();c.arc(0,0,2.6,0,Math.PI*2);c.fillStyle='#ffbb36';c.fill();c.restore();
    }
    c.restore();
}
export function drawSongPin(c,s,ms){
    c.save();
    c.translate(0,1);drawBeacon(c,{type:s.sky,now:ms,size:50,restored:true,rare:true});
    drawBlossoms(c,s.sky,25,26,19,ms);
    drawWildlife(c,{kind:s.kind,variant:s.variant,size:36,x:43,y:40,now:ms,pose:2,shadow:false});
    spark(c,47,10,6,'#fff8b7');c.restore();
}
export function drawResponse(c,s,ms){
    c.save();
    streamer(c,s.sky,12,59,83,22,ms,4);
    drawBlossoms(c,s.sky,40,36,26,ms);
    drawWildlife(c,{kind:s.kind,variant:s.variant,size:53,x:39,y:35,now:ms,pose:2,shadow:false});
    if(s.phase==='chorus')drawWhale(c,247,38,82,ms,{sky:s.sky,flip:true,calf:true});
    c.restore();
}
export function drawMeeting(c,s,theme,frame,ms,reveal=false){
    c.save();c.beginPath();c.rect(0,0,320,185);c.clip();
    drawHabitat(c,{theme,now:ms,sceneryOnly:true});
    const tri=frame.risk||s.phase==='chorus';
    const tint=c.createLinearGradient(0,0,0,185);
    tint.addColorStop(0,s.sky==='glow'?'#290b54bd':'#15466088');
    tint.addColorStop(.8,'#16365527');tint.addColorStop(1,'#093845b0');c.fillStyle=tint;c.fillRect(0,0,320,185);
    const a=frame.x-33,b=frame.other+36;
    streamer(c,s.sky,12,148,308,46,ms,14);
    if(tri||reveal)streamer(c,s.sky,0,103,320,68,ms,18);
    c.save();c.translate(12,12);drawBeacon(c,{size:53,type:s.sky,now:ms,rare:true,restored:true});c.restore();
    if(tri)drawWhale(c,160-frame.center*90,42,115,ms,{sky:s.sky,seed:s.day});
    drawWildlife(c,{kind:s.guest,variant:s.color,x:b,y:114,size:86,face:-1,pose:frame.hit?2:1,now:ms});
    drawWildlife(c,{kind:s.kind,variant:s.variant,x:a,y:frame.y+12,size:88,face:1,pose:frame.hit?2:1,now:ms});
    if(frame.hit){
        for(let i=0;i<8;i++){
            const angle=i*Math.PI/4+ms/2400;
            spark(c,160+Math.cos(angle)*83,100+Math.sin(angle)*61,5+Math.sin(ms/220+i)*2,'#fffab3');
        }
    }
    if(reveal&&tri)drawBlossoms(c,s.sky,39,39,26,ms);
    if(!reveal){
        c.lineWidth=3;c.lineCap='round';c.shadowColor='#07374e';c.shadowBlur=2;c.strokeStyle=frame.hit?'#ffe05e':'white';
        for(const i of [-1,1])for(const j of [-1,1]){
            const x=160+90*i,y=96+73*j;c.beginPath();
            c.moveTo(x-i*15,y);c.lineTo(x,y);c.lineTo(x,y-j*15);c.stroke();
        }
    }
    c.restore();
}
