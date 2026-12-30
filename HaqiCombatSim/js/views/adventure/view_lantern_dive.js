import {button,el} from './primitives.js';
import {diveState} from '../../lantern_dive_core.js';
import {wildlifeBrush} from '../../adventure/renderer/wildlife_art.js';
import {drawBoat} from '../../adventure/renderer/brook_art.js';
import {drawRay} from '../../adventure/renderer/star_ray_art.js';
import {rayBoard,inviteRay,escort,rayWhisper} from './view_star_ray.js';

const {path,oval,shade,glint}=wildlifeBrush;
const ink='#122f50',foam='#d7ffff',gold='#fff39a';
const names={shell:'海螺',coral:'珊瑚',grass:'海草'};
function bubble(c,x,y,r){
    oval(c,x,y,r,r,'#bcffff38','#bfffffd9',0,1);
    oval(c,x-r*.31,y-r*.4,r*.26,r*.17,'#f8ffff',null,-.56);
}
function halo(c,x,y,r,tint){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,tint);g.addColorStop(1,'#dafff500');
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
}
function fan(c,x,y,scale,t){
    c.save();c.translate(x,y);c.rotate(t);c.scale(scale,scale);
    const arms='M0 0Q4-18 -4-32 M2-7Q15-13 12-24 M1-13Q-13-13 -13-23 M0-20Q9-27 6-32 M-8-15L-7-28';
    path(c,arms,null,'#a72b71',7);path(c,arms,null,'#ff7979',4.8);
    for(const [a,b] of [[-4,-32],[12,-24],[-13,-23],[6,-32],[-7,-28]])oval(c,a,b,2.3,2.3,'#ffd38d');
    c.restore();
}
function kelp(c,x,y,scale,t){
    c.save();c.translate(x,y);c.rotate(t);c.scale(scale,scale);
    for(let i=-1;i<=1;i++){
        c.save();c.rotate(i*.54);
        path(c,'M0 0Q-12-10 0-24Q4-28 0-35C17-18 -3-12 0 0Z',i?'#42d6a1':'#adf471','#137873',1.6);
        path(c,'M0-4Q-2-11 2-21',null,'#e6ffac',1.4);
        c.restore();
    }
    c.restore();
}
function conch(c,x,y,t){
    c.save();c.translate(x,y-12);c.rotate(t);
    path(c,'M-12 8C-23-14 11-23 15-8L19 3L13 11Q1 13-12 8Z','#ffac6a','#864065',1.8);
    path(c,'M13 8C10-6 -5-6 -3 2Q-2 6 4 4 M-10 8C-17-7 0-16 10-7L14-3',null,'#fff0aa',3);
    c.restore();
}
function diver(c,x,y,t){
    c.save();c.translate(x,y);c.rotate(.055*Math.sin(t*2));
    for(const i of [-1,1]){
        c.save();c.translate(-17,6);c.rotate(i*.39+Math.sin(t*5+i)*.13);
        path(c,'M8-4L-16-4L-25-8L-25 2Q-16 8 5 4Z','#3d7ac1',ink,1.8);
        path(c,'M-12-3L-25-8L-25 2Q-18 5-12 3Z','#ff9c44',ink,1.6);
        c.restore();
    }
    oval(c,-16,-3,15,6,'#ffc553',ink,-.22,2);
    oval(c,-11,7,14,10,'#4967b5',ink,-.23,2);
    oval(c,4,-5,20,19,shade(c,'#ffef9c','#ed8626',-22,31),ink,0,2.3);
    oval(c,8,-5,16,14,shade(c,'#abffff','#2972ad',-19,31),'#ab541f',0,2);
    oval(c,8,-3,12,10,'#ffd3a9',ink,0,1.6);
    path(c,'M-4-6Q-2-14 8-14L15-10L8-10L10-6L3-9L1-6Z','#843827');
    for(const i of [5,14])oval(c,i,-2,1.6,2.6,ink);
    path(c,'M7 3Q9 5 11 3',null,'#b65946',1.2);
    oval(c,-4,-12,1.6,4.4,foam,null,.62);
    oval(c,-14,-3,5,6,'#ff9a43',ink,0,1.6);
    oval(c,5,14,10,4,'#487ec0',ink,.15,2);
    oval(c,15,16,5,5,'#ffd155',ink,0,2);
    path(c,'M17 9L26 9L29 22L17 22Z','#ffc750',ink,1.8);
    halo(c,25,22,23,'#ffda5fbf');oval(c,24,16,3.5,5,gold);
    c.restore();
}
function pearl(c,x,y,t){
    c.save();c.translate(x,y);
    halo(c,0,-12,69,'#fff68cdb');
    path(c,'M-25 0Q-53-43 -29-40Q-22-57-10-48Q0-64 10-48Q23-57 29-40Q53-43 25 0Z',
        shade(c,'#ffc6dd','#ad53c7',-54,50),'#752970',2.5);
    for(let i=-2;i<=2;i++){
        c.save();c.rotate(i*.35);oval(c,0,-21,3,22,'#ffe3e6');c.restore();
    }
    path(c,'M-39-3Q0-14 39-3Q0 49-39-3Z',shade(c,'#fff3b4','#fa8298',0,20),'#7d3461',2);
    oval(c,0,-2,40,7,'#fc9f85','#fff2a8',0,2);
    const h=-16+Math.sin(t*2)*3;
    oval(c,0,h,17,17,shade(c,'#fffbc7','#40c3f9',h-12,30),gold,0,2.6);
    oval(c,-6,h-6,5,3,'white',null,-.54);glint(c,13,h-11,7);
    glint(c,42,-37,4+Math.sin(t*3)*2);glint(c,-46,-21,4+Math.cos(t*2)*2);
    c.restore();
}
function grotto(c,v,i,t){
    const x=52+i*104,y=171;
    c.save();c.translate(x,y);
    path(c,'M-46 0Q-43-38-26-47Q-9-63 12-54L30-44Q45-29 46 0Z',shade(c,'#6ba2ae','#2c456c',-54,52),ink,2);
    path(c,'M-31-1Q-31-43-3-41Q29-43 31-1Z',shade(c,ink,'#111438',-38,36),ink,2);
    path(c,'M-38-20Q-29-50-9-49L5-50',null,'#90becc',4);
    const sway=.11*Math.sin(1.8*t+i);
    const mark=v.caves[i].mark;
    if(mark==='coral')fan(c,-29,-19,.94,sway);
    else if(mark==='grass')kelp(c,-26,-17,1,sway);
    else conch(c,-25,-19,sway);
    for(let k=0;k<3;k++)oval(c,29+k*6,-k*2,8,5,k===1?'#5b96aa':'#3f6890');
    if(v.visited.includes(i)){
        c.globalAlpha=.54;path(c,'M-7-25L7-11M-7-11L7-25',null,foam,3);
    }else if(i===v.bubble){
        halo(c,0,-20,25,'#23eeffd5');
        for(let j=0;j<6;j++)bubble(c,4+Math.sin(t*2+j)*10,-6-(j*11+t*15)%60,4+j%3);
    }else{
        halo(c,2,-18,24,'#745bffa6');
        glint(c,3,-18,6+Math.cos(t*2+i),'#fce499');
    }
    c.restore();
}
function seascape(c,v,p,ms){
    const t=ms*.001,deep=v.phase==='depth'||v.phase==='escort',day=p.source==='seed';
    c.fillStyle=shade(c,day?'#b1ffe5':'#b4eaff','#fef5b2',0,48);c.fillRect(0,0,312,48);
    oval(c,237,29,28,27,'#fff9c9');
    path(c,'M96 50Q133 5 164 31Q195 17 208 40Q260 50 275 23L312 9L312 54Z',day?'#46bf91':'#67b6c7');
    c.fillStyle=shade(c,deep?'#237bb6':'#21d5d5',deep?'#17133f':'#064682',43,141);c.fillRect(0,44,312,141);
    for(let n=0;n<8;n++){
        c.save();c.translate(22+n*47+8*Math.sin(t+n),44);
        path(c,'M0 0H17L-19 140H-72Z','#a5ffff1c');c.restore();
        oval(c,17+n*41,44,24,2.5,'#befffaa1',null,Math.sin(t*3+n)*.08);
    }
    for(let i=0;i<28;i++){
        const x=13+i*137%299+4*Math.sin(t+i),y=50+(i*69+120-t*3%120)%120;
        oval(c,x,y,.8+i%2,.8+i%2,'#aeecff69');
    }
    for(let i=0;i<3;i++){
        const x=177+(t*11+i*33)%150,y=60+i*10+Math.sin(t*3+i)*4;
        oval(c,x,y,8,3.5,'#104b8373');
        c.save();c.translate(x,y);path(c,'M-13-5L-5 0L-13 5Z','#104b8373');c.restore();
    }
    if(v.scanned){
        c.save();c.translate(154,155);c.scale(1,.36);
        for(let i=0;i<3;i++){
            const r=(t*42+52*i)%156;
            c.globalAlpha=1-r/156;oval(c,0,0,r,r,'#80efee11',foam,0,2);
        }
        c.restore();
    }
    path(c,'M0 154Q68 169 130 158Q205 178 312 155V185H0Z',deep?'#413b75':'#5ea2ab');
    if(deep)for(let i=0;i<3;i++)grotto(c,v,i,t);
    else{
        kelp(c,281,172,1.8,.2*Math.sin(t));fan(c,23,172,1.6,.1*Math.cos(t));
        kelp(c,61,183,1,.23*Math.sin(t));fan(c,240,189,1.3,.11*Math.cos(t));
        pearl(c,168,153,t);
    }
    for(let n=0;n<24;n++)oval(c,2+n*79%312,178+n*13%7,4+n%8,3+n%5,n%3?'#284768':'#275c7a');
    for(let i=0;i<6;i++)bubble(c,98+10*Math.sin(t+i),100-(i*10+t*20)%56,1.6+i%3);
    if(!deep)path(c,'M48 47Q45 82 99 78',null,'#ffe488',2);
    drawBoat(c,47,51,56,ms,{kind:p.kind,variant:p.variant,sky:day?'glow':'flood'});
    diver(c,deep?143:108,77+4*Math.cos(t*2),t);
    if(v.mood!=='gone'){
        const w=v.phase==='escort'?93:v.mood==='ready'?79:54;
        drawRay(c,235+20*Math.sin(t*.86),78+5*Math.cos(t*2),w,ms,v.sail,!ms);
    }
}

function clue(v,{exclude:i,mode}){
    const {cost,mark}=v.caves[i];
    switch(mode){
    case 'side':return i?'避开最右边':'避开最左边';
    case 'cost':return '不是 '+cost+' 气洞';
    case 'range':return cost===1?'比 1 气洞远':'比 4 气洞近';
    default:return '不在'+names[mark]+'洞';
    }
}
export function paintDive(body,p,onAction){
    const v=diveState(p.seed,p.moves);
    if(!v||v.outcome)return;
    const {phase,air}=v,depth=phase==='depth'||phase==='escort';
    const action=(k,label,cls)=>{
        const b=button(label,()=>onAction(k),cls);
        b.dataset.dive=k;
        return b;
    };
    const wrap=el('div','lantern-dive');
    const canvas=el('canvas','ld-canvas');
    canvas.width=624;canvas.height=368;canvas.setAttribute('aria-hidden','true');
    const scene=el('div','ld-scene',canvas),panel=el('div','ld-panel');
    function cavePick(i){return panel.querySelectorAll('.ld-cave')[i];}
    canvas.onclick=e=>{
        if(panel.classList.contains('ray-confirm'))return;
        const size=canvas.getBoundingClientRect();
        const x=(e.clientX-size.left)/size.width,y=(e.clientY-size.top)/size.height;
        if(!depth&&phase==='shore'&&y>.45&&Math.abs(x-.54)<.25)panel.querySelector('.ld-pick').click();
        if(depth&&y>.59)cavePick(Math.floor(x*3))?.click();
    };
    if(depth||phase==='glide'){
        const airbar=el('div','ld-air',el('b','','余 '+air+' 气'));
        for(let i=0;i<5;i++)airbar.append(el('i',i<air?'ld-full':''));
        scene.append(airbar);
    }
    if(phase==='glide'){
        canvas.remove();
        rayBoard(wrap,scene,panel,v,p,action,matchMedia('(prefers-reduced-motion: reduce)').matches);
        wrap.append(scene,panel);body.append(wrap);
        return;
    }
    if(phase==='shore'){
        panel.append(el('p','ld-voice','亮贝旁掠过一只星帆鳐。'+rayWhisper(v)),
            action('pick','捞起亮贝','primary ld-pick'));
    }else if(phase==='decide'){
        panel.append(el('p','ld-voice','捞到了'+p.shallow+'！水下还有回声。'),
            action('bank',[el('b','','上岸 · 留住'+p.shallow),el('span','',p.safeHint)],'ld-safe'),
            action('dive',[el('b','','潜下去找'+p.deep),el('span','',p.deepHint)],'ld-risk'),
            el('small','','只能带回一件。耗尽 5 口气，小舟会救你，但这趟空手。'));
    }else if(phase==='escort'){
        escort(panel,v,p,action,names);
    }else{
        const choices=el('div','ld-options');
        for(let i=0;i<3;i++){
            const {cost,mark}=v.caves[i],refill=i===v.bubble,used=v.visited.includes(i);
            const tip=used?refill?'已补满':'遇暗流':air<=cost?(refill?'泡泡 · 太远':'会耗尽'):refill?'能补满':'';
            const b=action(String(i),[el('b','',names[mark]),el('span','',cost+' 气'),el('em','',tip)],
                'ld-cave'+(air<=cost?' ld-danger':refill?' ld-refill':''));
            if(used){b.disabled=true;delete b.dataset.dive;}
            choices.append(b);
        }
        const message={scan:'听清了！',refill:'补满了！',current:'暗流多耗 2 气！'}[v.reason];
        const clues=el('div','ld-clues',el('b','',message||'找'+p.deep),
            v.clues.map(info=>el('span','ld-clue',clue(v,info))));
        panel.append(choices,clues);
        inviteRay(panel,v,p,action);
        if(!v.scanned&&air>2)panel.append(action('scan','再听一条线索 · 消耗 2 气','secondary ld-ping'));
        panel.append(el('small','','一洞藏宝，一洞补满，一洞有暗流。进洞至少剩 1 气，暗流再扣 2 气。'));
    }
    wrap.append(scene,panel);body.append(wrap);
    const c=canvas.getContext('2d');
    c.scale(2,2);c.lineJoin='round';c.lineCap='round';
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last=-100;
    function tick(t){
        if(t&&!wrap.isConnected)return;
        if(t-last>70){seascape(c,v,p,t);last=t;}
        if(!quiet)requestAnimationFrame(tick);
    }
    tick(0);
}
