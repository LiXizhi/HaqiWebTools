import {at,group,path,line,oval,dot,rect,shine,pulse,glow,bloom,lamp,repeat,goldStar,ink,sun,milk} from './tide_brush_art.js';

// Each drawing sits on the waterline at local (0,0). Keep the bottom of
// every landmark clear so the three HTML buttons stay easy to read.
const reef=(top,edge,soil)=>oval(0,2,52,8,'#28578055')+oval(0,1,51,6,'none','#efffffaf',1.5)+
    path('M-46 -6Q-40 -13 -24 -15L24 -16Q43 -15 46 -5L38 2Q14 8 -17 5L-35 3Z',soil,edge)+
    path('M-46 -6Q-42 -18 -18 -20L20 -19Q43 -17 46 -6Q38 -1 20 -3Q13 3 4 0Q-13 -3 -19 0Q-42 -1 -46 -6',top,edge)+
    line('M-40 -7L-36 -10M18 -6L35 -8','#fff5d68f',1.9);
const lawn=()=>reef('#99db69','#325e51','#d39453');
const shore=()=>reef('#ffdb87','#a5674f','#ed9458');
const ice=()=>reef('#e5faff','#516592','#82c7e3');
function palm(x,y,k,mirror=1){
    return group(`translate(${x} ${y}) scale(${k*mirror} ${k})`,
        path('M-5 0Q-3 -23 -12 -35L-8 -37Q2 -25 4 0Z','#c18246',ink)+
        line('M-6 -25L-2 -26M-3 -17L0 -18M-2 -8L2 -9','#784039',2)+
        at(-9,-33,repeat(5,i=>group('rotate('+(i*54-159)+')',
            path('M0 0Q7 -16 25 -9L16 -7L17 -4L9 -5L7 -2Z',i%2?'#73cc56':'#2fa86c','#296958',1.6)))+
            dot(0,2,4,'#a85b34',ink)+dot(-5,0,3,'#ed9b42',ink)), '');
}
const shell=(x,y,k,c)=>at(x,y,path('M-5 5Q-17 -1 -13 -7Q-13 -12 -7 -11Q-3 -17 2 -14Q9 -16 11 -10Q16 -9 15 -4Q14 1 5 5L5 9H-5Z',c,ink,1.5)+
    line('M-4 3L-10 -5M-2 2L-5 -9M1 2L3 -11M3 3L9 -6M-4 5H4','#fff0d9',1.9),k);
const beach=()=>shore()+palm(-21,-10,.88)+shell(5,-16,1.08,'#ff8c81')+shell(26,-12,.65,'#a096ea')+
    at(-14,-7,path('M-8 -4Q-2 -3 0 -9Q2 -4 8 -3L4 0L5 6L0 3L-5 6L-4 0Z','#fc7252','#95454b'),.78,25);
function redSail(){
    return oval(0,0,43,4,'#06384a77')+oval(0,0,49,5,'none','#fffddb',1.2)+
        pulse(path('M-35 -16Q0 -12 39 -21L31 -5Q28 0 8 0H-16Q-27 -1 -35 -16','#9c4b36',ink,1.8)+
            line('M-32 -13Q5 -8 36 -18','#ffba43',3)+
            repeat(4,i=>dot(i*11-13,-6-i*.7,2.6,milk,ink,1))+
            line('M2 -17V-63','#653939',3)+path('M3 -62L18 -60L3 -55Z',sun,ink)+
            path('M5 -53Q23 -43 30 -24L5 -19Z','#fff1b9',ink,1.7)+
            path('M0 -56Q-34 -37 -32 -20Q-13 -24 0 -19Z','#eb4946',ink,1.7)+
            path('M-2 -53Q-11 -44 -9 -23L-16 -24Q-17 -39 -2 -53','#ff9072')+
            goldStar(-7,-31,.55)+path('M9 -46L21 -34L11 -36','#fc6d48'),0,'bob');
}
const pier=()=>shore()+palm(31,-15,.65,-1)+
    repeat(5,i=>at(-36+16*i,-7,rect(-2,-20,5,25,2,'#ae6a3f',ink)+rect(-3,-22,7,5,1,'#ffe587',ink)))+
    path('M-43 -15L-19 -25H40L29 -14Z','#e49e52',ink)+
    repeat(5,i=>line(`M${-15+12*i} -24l-15 9`,'#955035',1))+
    rect(-43,-15,72,5,1,'#ba6e44',ink)+
    line('M-37 -29Q-22 -19 -4 -30Q11 -20 28 -30','#fff1b3',1.7)+
    dot(-13,-14,8,'none',ink,6)+dot(-13,-14,8,'none','#fff2d8',4)+
    `<circle cx="-13" cy="-14" r="8" fill="none" stroke="#ee4a37" stroke-width="4" stroke-dasharray="6.28"/>`+
    line('M16 -24V-49H7V-44',ink,2)+lamp(8,-38,.79);
const mushrooms=()=>lawn()+
    at(0,-8,path('M-17 0Q-15 -11 -11 -25H11Q15 -14 17 0Q4 7 -17 0','#f8da96',ink,1.6)+
    rect(-6,-14,12,16,6,'#583759',ink)+dot(-2,-5,1.5,sun)+
    glow(11,-12,12)+dot(10,-12,4,'#ffdc5e',ink)+
    path('M-28 -21C-27 -39 -13 -48 2 -48Q20 -47 28 -21Q23 -15 0 -20Q-18 -16 -28 -21','#ee5957',ink,2)+
    oval(-5,-39,7,5,'#ffc9ac')+dot(14,-33,4,milk)+dot(-18,-29,4,milk)+dot(3,-27,2,milk))+
    bloom(-24,-9,'#ec79c6',.8)+bloom(24,-5,'#fda9cc',.68)+bloom(29,-14,'#fac555',.52);
function lanternTree(){
    const foliage=[[-24,-36,15],[-10,-44,14],[6,-50,17],[21,-41,15],[31,-32,10]];
    return lawn()+path('M-17 -9Q-2 -12 -7 -29Q-23 -29 -28 -40L-23 -43Q-15 -35 -8 -36L-11 -52L0 -54L5 -32Q22 -35 28 -44L32 -41Q29 -30 5 -24Q5 -12 20 -9Z','#96523a',ink,2)+
        line('M-8 -12Q0 -18 -4 -36M-4 -29Q-17 -31 -22 -36','#d48a56',2)+
        foliage.map(([x,y,r],i)=>dot(x,y,r,'#185661',ink,1.3)+dot(x,y-3,r*.92,i%2?'#76c765':'#37a771')+
            line(`M${x-9} ${y-7}q4 -6 11 -6`,'#b2eb77',2.4)).join('')+
        [[-29,-17,.9],[-14,-29,.7],[12,-19,.82],[29,-26,.72]].map(([x,y,k],i)=>
            line(`M${x} ${y}v-17`,ink)+pulse(lamp(x,y,k),i*.67,'sway')).join('')+bloom(-21,-7,'#fff0dd',.54)+bloom(20,-8,'#ff8fae',.7);
}
const bridge=()=>at(-35,0,lawn(),.45)+at(34,0,lawn(),.45)+
    path('M-40 -3Q-32 -47 0 -45Q33 -47 40 -3H25C19 -39 -19 -39 -25 -3Z','#b29aa5',ink,1.7)+
    repeat(7,i=>group('rotate('+(i-3)*22+' 0 0)',line('M0 -32V-41','#755475',1.6)))+
    line('M-40 -12Q-33 -49 0 -49Q33 -49 40 -12','#d6dd9c',4)+
    line('M-35 -10L-38 -22M35 -10L38 -22',ink,2)+lamp(-38,-26,.85)+lamp(38,-26,.85)+
    path('M-7 -5Q7 -9 9 -4L-2 0Z','#79ce64','#276359')+bloom(2,-8,'#fcc7f4',.63);
function field(){
    return lawn()+repeat(13,i=>{
        const x=i*5.6-32,h=14+(i*17%20);
        return at(x,-10-i%5,line(`M0 0L0 -${h}`,'#386846',1.7)+path('M0 -8Q-7 -14 -8 -7L0 -4','#389153')+
            bloom(0,-h,['#ec5e82','#ffecad','#fab956','#ffb8da'][i%4],.58+(i%3)*.25),1,13-i*2);
    })+bloom(-18,-11,milk,.81)+bloom(2,-9,'#ffa0a6',.95)+bloom(24,-12,'#fe6c55',1.04);
}
const windmill=()=>lawn()+
    path('M-18 -9L-11 -41H11L18 -9Q3 -4 -18 -9','#ffeec4',ink,1.8)+
    path('M7 -40L11 -40L17 -10L6 -9','#deae89')+
    rect(-5,-20,10,13,4,'#804252',ink)+
    path('M-16 -39L0 -56L16 -39Z','#f25f4e',ink,1.6)+
    at(0,-37,pulse(repeat(4,i=>group(`rotate(${20+90*i})`,
        path('M0 -5V-34L-11 -31V-14L-4 -11Z','#fa7855',ink,1.5)+
        path('M-1 -32V-17L-10 -14V-30Z',milk)+line('M-10 -24L0 -26M-10 -19L0 -21','#da9346',1.2))),0,'spin')+
        dot(0,0,5,sun,ink)+dot(-1,-1,2,milk))+
    bloom(-26,-9,'#ec596f',.7)+bloom(24,-10,'#ff9044',.65);
const cabin=()=>lawn()+rect(-20,-37,41,30,1,'#e4a96a',ink)+rect(10,-54,8,17,1,'#dc7757',ink)+
    repeat(5,i=>line(`M-19 ${-10-i*5}h39`,'#ad6744',1))+
    path('M-28 -30L-4 -55L25 -51L33 -30L3 -31L-4 -37L-15 -30Z','#e34c55',ink,2)+
    path('M-29 -31L-6 -57Q19 -61 29 -50L31 -45L-6 -50Z','#fb8262')+
    rect(-14,-25,12,18,4,'#895155',ink)+rect(3,-24,12,10,1,milk,ink)+line('M9 -24V-14M4 -19H14',ink,1)+
    bloom(30,-12,'#ef6e66',.92)+bloom(-25,-10,'#fff0de',.68);
function coral(x,y,k,c){
    const d='M0 1Q-5 -12 1 -28L1 -42M0 -15Q13 -15 13 -27L13 -35M0 -23Q-14 -24 -11 -38M9 -19Q21 -13 22 -24';
    return at(x,y,line(d,ink,7)+line(d,c,4.5)+line('M-1 -34V-41M12 -33V-29M-12 -32V-36',milk,1.2),k);
}
const coralReef=()=>reef('#e5ba9a','#4f467d','#886197')+coral(-21,-8,.98,'#fa687b')+coral(10,-10,1.14,'#ffad42')+
    coral(-1,-10,.57,'#ba87fa')+shell(24,-6,.67,milk);
function pearl(){
    const top=path('M-30 -27Q-36 -42 -23 -46Q-18 -55 -5 -51Q4 -58 14 -49Q27 -51 29 -38Q40 -33 31 -22L15 -13H-20Z','#fdb4c3',ink,1.7)+
        line('M-19 -20L-29 -35M-13 -18L-20 -43M-7 -18L-6 -48M3 -14L11 -45M13 -13L25 -33','#de7395',3);
    const bottom=oval(1,-20,33,10,'#894679',ink,2)+
        path('M-32 -21Q1 -8 34 -22Q34 -11 22 -10Q1 3 -22 -10Q-32 -9 -32 -21','#ed7695',ink,2)+
        line('M-27 -18Q0 -7 29 -20','#ffc8ca',3);
    return reef('#ffda8a','#ac6565','#a6577e')+top+bottom+
        glow(0,-29,36)+pulse(dot(0,-29,13,'#8ce6ff','#645084',1.5)+dot(-1,-31,11,'#fffbef')+
            dot(-3,-31,8,'#ffe3f1')+dot(-6,-36,3,'#fff')+shine(10,-40,1,'#fff'),.1,'bob');
}
const wreck=()=>reef('#f4d8a5','#7a5889','#976081')+
    at(0,-10,line('M-8 -10V-43M-22 -35H11','#73453e',4)+
        path('M-21 -34L10 -34L5 -23L0 -26L-4 -23L-13 -25L-22 -21Z','#a4d3d3',ink)+
        path('M-32 -17L-8 -16L-3 -9L2 -16L8 -14L15 -19L16 -24L36 -27Q37 -4 7 -2L-22 4Z','#a96145',ink,2)+
        repeat(3,i=>dot(5+10*i,-10-i*2,3,'#52415c','#dea964',2))+
        line('M-28 -12L-14 -12M-25 -6H-9','#e79a54',2),1,-12)+
    coral(-28,-6,.47,'#ff835b')+coral(25,-7,.45,'#fa8090');
export const fir=(x,y,k)=>at(x,y,rect(-3,-12,6,12,1,'#914853',ink)+
    repeat(3,i=>at(0,-7-i*13,path('M-20 -1L0 -27L20 -1Q-1 4 -20 -1','#298078',ink,1.5)+
        path('M-18 -4L-1 -26L17 -5Q13 -2 8 -6Q1 1 -3 -6Q-10 -2 -18 -4','#e5fcff','#82b6c4',1.1),1-.12*i)),k);
const snowTree=()=>ice()+fir(-24,-8,.55)+fir(17,-12,.73)+fir(0,-6,1.1)+goldStar(0,-57,.71)+
    repeat(7,i=>dot([1,-7,6,-9,11,3,-2][i],-43+5*i,2.35,i%2?'#ed4b60':sun,ink,.75));
const station=()=>ice()+rect(-31,-36,62,28,2,'#c1594e',ink)+
    repeat(2,i=>rect(-26+40*i,-27,12,15,1,'#fbd654',ink)+line(`M${-20+40*i} -27v15m-5 -7h10`))+
    rect(-6,-27,12,20,2,'#434674',ink)+
    path('M-39 -33L-31 -46H26L37 -33Z','#32729b',ink)+
    path('M-39 -39L-30 -49H25L37 -37L22 -41L10 -38L-8 -42L-27 -38Z','#eefcff','#708baf')+
    rect(-11,-57,22,27,6,'#e99558',ink)+
    path('M-16 -54Q-4 -72 0 -66L16 -54Z','#d7faff',ink)+
    dot(0,-44,8,milk,ink)+line('M0 -50V-44L5 -41',ink,1.6)+
    lamp(-35,-22,.71)+lamp(35,-22,.71);
const sled=()=>ice()+at(0,-10,line('M-32 0H23Q39 -1 30 -11M-17 -1V-12M14 -1V-12',ink,5)+
    line('M-32 0H23Q39 -1 30 -11M-17 -1V-12M14 -1V-12',sun,2.3)+
    path('M-27 -31Q-19 -34 -17 -21L18 -19L23 -26L27 -20Q29 -7 5 -7H-16Z','#e33b4c',ink,2)+
    line('M-22 -25Q-22 -15 -12 -15H19','#ff998b',1.9)+rect(-9,-34,19,16,1,'#40bfb5',ink)+
    line('M1 -33V-19',sun,4)+at(0,-33,path('M0 0Q-19 -10 -11 -12Q-3 -16 0 0Q8 -17 12 -11Q15 -4 0 0',sun,ink),.84),1,-6);
const gate=()=>reef('#e7b99a','#855b7c','#736193')+dot(0,-29,21,'none',ink,10)+dot(0,-29,21,'none','#d69062',7)+
    dot(0,-29,20,'none','#ffd363',2)+
    path('M3 -44A15 15 0 1 0 13 -22A14 14 0 0 1 3 -44','#fff8bb')+glow(0,-29,29)+goldStar(0,-51,.78)+
    rect(-24,-12,48,6,1,'#f3c68e',ink)+rect(-30,-7,60,6,1,'#c99887',ink)+lamp(25,-24,.75)+lamp(-25,-24,.75);
function lighthouse(){
    return reef('#95c9bf','#4f527d','#938198')+
        at(0,-48,pulse(path('M0 -1L-155 -29V3Z','#ffe9895c')+path('M0 -1L155 -29V3Z','#fff0a473'),1,'beam'))+
        path('M-18 -9L-11 -39H11L18 -9Z','#fff0c5',ink,1.8)+
        path('M-12 -34L13 -28L16 -18L-15 -25Z','#f15d57')+rect(-5,-18,10,10,4,'#643f6a',ink)+
        rect(-13,-53,26,14,2,'#ffbb3e',ink,1.8)+rect(-17,-40,34,5,2,'#8d576d',ink)+
        path('M-16 -53L0 -64L16 -53Z','#f34954',ink)+
        glow(0,-45,32)+rect(-6,-51,12,10,2,'#fffba0')+line('M-9 -52V-40M9 -52V-40',ink,1.6)+
        shine(-2,-48,1,'#fff')+goldStar(0,-64,.58);
}
const telescope=()=>reef('#99cac6','#54497a','#8a74a2')+glow(0,-22,19)+
    line('M-19 -9L0 -31L19 -9M0 -31V-7',ink,5)+line('M-19 -9L0 -31L19 -9M0 -31V-7','#bc7f53',2.7)+
    at(0,-36,rect(-25,-5,50,10,3,'#da9341',ink)+rect(-34,-9,33,18,2,'#454579',ink)+
        rect(-33,-11,6,22,1,sun,ink)+rect(-9,-10,7,20,2,sun,ink)+rect(17,-6,6,12,1,'#745579',ink)+
        oval(-34,0,3,9,'#61e2f7',ink),1,28)+dot(0,-29,5,sun,ink)+shine(-33,-49,.92);
const islands=[
    [beach,redSail,pier],[mushrooms,lanternTree,bridge],[field,windmill,cabin],
    [coralReef,pearl,wreck],[snowTree,station,sled],[gate,lighthouse,telescope],
];
export function tideLandmarks(island){
    return islands[island].map((draw,i)=>at([58,180,302][i],i===1?72:104,draw())).join('');
}
