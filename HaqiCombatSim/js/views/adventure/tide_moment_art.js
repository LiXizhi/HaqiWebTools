import {at,dot,group,ink,line,milk,note,oval,path,rect,repeat,shine,sun} from './tide_brush_art.js';

// The little prints in the journal are drawn at their native size. Pair the
// sketches with tide_moment_tales_core in island order. No lettering, shared
// ids or external image references are needed on either bank.
const blue='#54bbec', green='#70c880', red='#fa6357', gold='#f19b35', pink='#f68b9f';
const white='#fffcf1', lavender='#b08ae3';
const outline=(d,c)=>path(d,c,ink,1.55);
const both=draw=>draw+group('scale(-1 1)',draw);
const smile=(size=1)=>at(0,0,both(dot(4,0,1.3,ink)+oval(6,2.5,1.7,1.1,pink))+
    line('M-2 2Q0 5 2 2'),size);
const skyPuff=(c)=>outline('M-6 6C-12 6 -12 -3 -6 -3C-5 -10 5 -10 6 -3C12 -3 12 6 6 6Z',c)+
    line('M-4 -3Q-3 -6 0 -6',white,1.9);
const wavelet=(y,c)=>line(`M-9 ${y}q2 2 5 0t5 0t5 0t4 0`,c,1.8);
const flash=(c)=>outline('M0 -10L3 -3L9 0L3 3L0 10L-3 3L-9 0L-3 -3Z',c);
const foam=()=>outline('M-6 6Q-7 1 -10 -1Q-7 -4 -3 0Q-6 -6 -3 -8Q0 -9 1 0Q5 -8 9 -5Q10 -3 6 0Q4 2 6 6Q1 9 -6 6Z',blue)+
    dot(-8,-6,1.4,blue,ink,1)+dot(5,-9,1.3,blue,ink,1)+line('M-2 0Q-1 4 -4 4',white,1.6)+wavelet(8,ink);
const whistle=()=>at(0,0,outline('M-3 -5H10V0H3C2 9 -9 9 -10 2Q-11 -4 -3 -5Z',red)+
    rect(2,-5,3,2,0,ink)+dot(-4,1,3,'#ffb364',ink)+dot(-5,0,1,milk),.97,-19)+line('M-5 -6L-6 -9M-1 -7L0 -10');
const bell=()=>dot(0,7,2.7,gold,ink)+dot(0,-7,2.5,gold,ink)+
    outline('M-9 6Q-6 3 -6 -1C-6 -10 6 -10 6 -1Q6 3 9 6Z',sun)+
    line('M-3 -1Q-3 -4 0 -4',milk,2)+line('M-8 -2L-9 -4M8 -2L9 -4');
function rainbow(){
    const arc=(r,c,w)=>line(`M${-r} 5a${r} ${r} 0 0 1 ${2*r} 0`,c,w);
    return group('scale(1 1.16)',arc(6.7,ink,8)+arc(8.7,red,2.2)+arc(6.6,sun,2.1)+arc(4.6,green,2.1)+
        both(at(7,5,skyPuff(white),.38)));
}
const rain=()=>at(0,-4,skyPuff('#9fcaec'),.85)+
    repeat(3,i=>at(i*6-6,i===1?7:5.5,outline('M0 -3Q4 3 0 3Q-4 3 0 -3Z',blue),.82,12));
const blushCloud=()=>skyPuff('#ffb4c0')+smile(.9);
const cricket=()=>line('M-6 -3Q-8 -8 -10 -7M-4 -3Q-5 -9 0 -9M-6 4L-8 7M-3 4L-4 8',ink,1.7)+
    outline('M-3 -2L10 1Q7 7 -3 4Z',green)+dot(-5,0,4.4,'#b8dc67',ink)+
    dot(-6,-1,1.4,ink)+line('M-1 5L3 -4L8 8H10',ink,2.2);
const frog=()=>oval(0,2,9,6.5,green,ink,1.6)+oval(0,5,6,3.3,'#e3efa4')+
    both(dot(5,-4,4.1,green,ink,1.6)+dot(5,-4,2.7,white)+dot(4.6,-4,1.5,ink)+oval(6,2.5,1.8,1,pink))+
    line('M-3 2Q0 6 3 2',ink,1.45);
const leaves=()=>outline('M-6 5Q-9 -5 8 -9Q10 6 -6 5Z',green)+line('M-9 8L4 -5M-1 0V-4M-2 1L3 2')+
    line('M-10 -1Q-9 -6 -4 -8M0 8Q8 6 9 1','#52705d',1.5);
const moon=()=>outline('M2 -10A10 10 0 1 0 10 5A11 11 0 0 1 2 -10Z',sun)+
    line('M-7 -2Q-8 3 -5 5',milk,2)+at(6,-4,flash(lavender),.42);
const fog=()=>at(0,-3,skyPuff('#a0bac9'),.86)+
    line('M-10 1H5M-5 8H9',ink,1.8)+line('M-9 4H-6M-3 4H10','#668c9e',2);
const bat=()=>both(outline('M2 -2Q7 -9 10 -6L10 2Q6 1 5 6L1 3Z','#9584ca'))+
    outline('M-4 -6L0 -3L4 -6L5 0Q4 6 0 7Q-5 6 -5 0Z','#695093')+both(dot(2,0,1.15,milk));
const bee=()=>at(0,1,oval(0,-5,4,5,'#b9eff8',ink)+oval(5,-4,4,4,'#d3f8ff',ink)+
    oval(0,1,9,6,sun,ink,1.6)+line('M0 -4V6M5 -3V5',ink,2.2)+dot(-5,0,1.3,ink)+dot(-6,3,1,pink),.96,-16);
const bird=()=>outline('M-10 -1L-5 0Q-5 -8 2 -6L6 -3L10 -1L6 1Q5 10 -6 7Q-10 5 -10 -1Z',blue)+
    path('M5 -2L9 -1L5 0Z',sun)+dot(2,-3,1.3,ink)+oval(-3,3,4,2.6,'#9fe5f2',ink,1.1)+note(7,-6.4,.34);
const sneeze=()=>dot(-2,-1,8,sun,ink,1.6)+line('M-6 -4L-4 -2L-6 -1M2 -4L0 -2L2 -1',ink,1.55)+
    outline('M-7 7L-3 0L1 3L5 9L-1 8L-4 10Z',white)+line('M6 2L9 0M7 5L10 6',ink,1.6);
const butterfly=()=>both(outline('M0 1Q-8 -13 -10 -5Q-10 -1 -6 2Q-11 9 -4 8Q-1 8 0 3Z',pink)+
    dot(6,-3,2,milk)+dot(4.5,5,1.7,lavender)+line('M0 0Q0 -5 3 -9'))+oval(0,2,1.8,5.2,ink);
const cloud=()=>path('M-9 2Q-6 10 8 6Q11 3 8 1Z','#9ccce3')+skyPuff('#fff')+line('M-7 3H5','#add5eb',2.3);
const ray=()=>path('M-3 -2L-9 9L3 6L6 -4Z','#ffdf74')+dot(5,-4,4.5,sun,ink)+
    line('M-2 -8L0 -7M4 3L3 9M-9 1L-2 -2M-8 8L0 1M10 2L9 1',ink,1.6)+dot(4,-5,1.7,milk);
const click=()=>rect(-5,-7,10,6,1,sun,ink)+rect(-10,-4,20,12,2,'#63b3bd',ink,1.7)+
    dot(0,2,4,milk,ink)+dot(0,2,2,'#5c6f96')+dot(7,-1,1,milk)+at(7,-6.7,flash(sun),.4);
const pop=()=>dot(-3,3,6,'#ade9fa',ink,1.5)+line('M-6 3Q-6 0 -3 0',white,2)+
    at(3,-3,flash('#ffae60'),.71,15)+line('M-5 -5L-7 -7M7 5L9 7M8 -7L10 -9',ink,1.65);
const giggle=()=>dot(0,0,9.5,'#ffdd69',ink,1.7)+both(oval(6,2,2,1.5,pink)+line('M3 -2Q5 -5 6 -2'))+
    outline('M-4 1H4Q4 6 0 6Q-4 6 -4 1Z','#f6776c');
const glimmer=()=>dot(0,0,10,'#a3eefa')+flash(blue)+dot(0,0,2,white)+
    both(line('M6 -6L8 -8M7 7L8 8','#5c549b',1.8));
const crab=()=>both(line('M2 1L9 -3M4 1L10 2M4 4L9 8',ink,1.8)+
    outline('M5 -8Q2 -4 7 -2Q12 -3 10 -9L8 -6Z',red))+
    oval(0,3,7,5,red,ink)+both(dot(3,0,2.3,white,ink,1)+dot(3,0,1.2,ink))+
    line('M-1 4Q0 5 1 4');
const sand=()=>outline('M-10 6Q-3 -5 2 -1L10 7H-10Z','#b5cad9')+
    dot(-3,2,1,ink)+dot(3,4,1,ink)+dot(-6,-4,1.4,'#7397ae')+at(4,-5,flash(milk),.49);
function steps(){
    const boot=outline('M-3 1Q-5 -8 0 -8Q4 -8 3 1Z','#b87344')+rect(-2.5,3,5,3,1,ink);
    return at(-4,4,boot,.94,-13)+at(4,-3,boot,.94,16);
}
const dog=()=>both(outline('M4 -7Q11 -7 10 1Q9 7 5 4Z','#a86940'))+
    oval(0,0,7,8,'#f6b666',ink)+oval(0,4,5,4,milk)+both(dot(3,-1,1.3,ink))+
    oval(0,2,2.2,1.6,ink)+path('M-1.7 5Q0 12 1.7 5Z',pink,ink,1);
const door=()=>rect(-6,-9,12,17,1,'#867293',ink)+outline('M-6 -9L3 -6V10L-6 8Z','#d38954')+
    dot(0,2,1.5,milk,ink,1)+line('M8 -3L10 -5M8 1H10M8 4L10 7',ink,1.7);
const snow=()=>repeat(6,i=>group('rotate('+(i*60)+')',
    line('M0 0V-10M-2.5 -8L0 -5L2.5 -8','#3166a4',1.85)))+dot(0,0,2.6,'#a4edf8','#3166a4');
const sunset=()=>rect(-10,-7,20,15,4,red,ink,1.5)+dot(0,2,5,'#ffdc60')+
    line('M-9 2H9M-6 5H6',ink,1.45)+line('M-6 -4H-3',milk,1.6);
const steam=()=>outline('M-4 9Q-4 3 -7 2Q-13 -3 -6 -6Q-4 -11 1 -8Q9 -11 9 -4Q9 2 4 2Q4 6 1 9Z',white)+
    line('M-1 6Q1 1 -2 -2Q-3 -4 0 -4Q3 -4 2 -2','#7db8c8',1.8);
const echo=()=>outline('M-10 -3H-6L-1 -8V8L-6 4H-10Z',lavender)+
    line('M2 -4Q6 0 2 4M6 -8Q13 0 6 8',ink,1.9);
const flute=()=>at(0,0,rect(-11,-3.5,22,7,2,'#ffb451',ink,1.7)+
    repeat(3,i=>dot(-4+i*4,0,1.2,ink))+line('M7 -3V3M-8 -3V3'),1,-39)+note(-7,-4,.41)+line('M5 3L9 7',red,2.4);
const clock=()=>dot(0,0,9.5,sun,ink,1.6)+dot(0,0,7.1,white,ink,1)+
    line('M0 -5V0L4 2',ink,1.85)+dot(0,0,1.35,red,ink,.9);
const dusk=()=>at(0,1,skyPuff(lavender),.98)+shine(5,-5,.8,ink)+shine(5,-5,.46,milk)+dot(-5,3,1,milk);
const greenLight=()=>path('M0 -11L8 -3L9 5L0 11L-9 4L-8 -3Z','#c1f3a9')+
    at(0,0,flash('#3bdd86'),.83,28)+both(line('M-6 -4L-8 -6M-4 6L-6 9','#166054',1.8))+dot(0,0,1.6,white);
const mist=()=>outline('M-10 6L-3 -5L1 0L5 -6L10 6Z','#9c9fc7')+
    line('M-9 1H0M-4 4H10',white,2.1)+line('M-8 8H6M-6 -7H-2','#477496',2.1);

const prints=[
    {sounds:[foam,whistle,bell],signs:[rainbow,rain,blushCloud]},
    {sounds:[cricket,frog,leaves],signs:[moon,fog,bat]},
    {sounds:[bee,bird,sneeze],signs:[butterfly,cloud,ray]},
    {sounds:[click,pop,giggle],signs:[glimmer,crab,sand]},
    {sounds:[steps,dog,door],signs:[snow,sunset,steam]},
    {sounds:[echo,flute,clock],signs:[dusk,greenLight,mist]},
];
export function momentIcon(island,kind,k){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('class','tp-moment-icon');
    svg.setAttribute('viewBox','-12 -12 24 24');
    svg.setAttribute('width','24');
    svg.setAttribute('height','24');
    svg.setAttribute('stroke-linejoin','round');
    svg.setAttribute('stroke-linecap','round');
    svg.setAttribute('pointer-events','none');
    svg.setAttribute('focusable','false');
    svg.setAttribute('aria-hidden','true');
    if(Number.isInteger(island)&&island>=0&&island<prints.length&&
       (kind==='sounds'||kind==='signs')&&Number.isInteger(k)&&k>=0&&k<3){
        svg.innerHTML=prints[island][kind][k]();
    }
    return svg;
}
