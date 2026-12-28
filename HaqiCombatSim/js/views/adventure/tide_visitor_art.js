import {at,group,path,line,oval,dot,rect,shine,pulse,glow,repeat,goldStar,bloom,letter,plane,lamp,bubble,note,ink,milk,sun} from './tide_brush_art.js';

const ivory='#fff7de',rose='#ff8893',body='#ff9b47';
export function paperBoat(side){
    const [face,shadow]=side?['#9798ff','#4a43aa']:['#ffdc58','#ea7428'];
    const emblem=side?path('M1 -6A5 5 0 1 0 5 1Q0 1 1 -6',ivory):
        line('M-5 0H5M0 -5V5M-4 -4L4 4M4 -4L-4 4','#b14b1e',1.8)+dot(0,0,3,'#ffe85c','#b14b1e',1);
    return path('M-12 0L-1 -15L11 0Z',ivory,ink,1.8)+path('M-1 -14L-1 -1L9 -1Z',face)+
        path('M-21 -5L1 -1L21 -5L12 7H-11Z',face,ink,2)+
        path('M-19 -4L-1 0L12 6H-10Z',shadow)+
        dot(0,1,7,side?shadow:face,ink,1.5)+at(0,1,emblem);
}
const eye=(x,y,k=1)=>at(x,y,oval(0,0,3.8,4.7,ink)+dot(-1,-2,1.6,'white')+dot(1,2,.8,'#ffbd8b'),k);
function cheeks(d=12){
    return oval(-d-4,6,4.5,2.4,rose)+oval(d+4,6,4.5,2.4,rose)+eye(-d,0)+eye(d,0);
}
const smile=()=>path('M-5 4Q0 6 5 4Q4 10 0 10T-5 4Z','#ed6e79',ink,1.8);
function whales(help){
    const whale=path('M-31 4C-39 -36 23 -36 28 -4Q35 8 45 -5Q36 -9 38 -22Q49 -19 51 -12Q60 -20 66 -17Q64 -3 53 -2C47 29 -23 35 -31 4Z','#49b4d6',ink,2.5)+
        path('M-29 4Q-16 18 1 12Q27 6 39 10Q5 32 -20 17Q-27 12 -29 4','#dcfcf9')+
        path('M13 10Q14 29 28 16L25 8','#2481b3',ink,2)+
        oval(-15,-16,8,4,'#99ebec')+at(-9,-2,cheeks(9)+smile(),.97);
    const spray=path('M-7 -23Q-13 -41 -22 -32C-25 -44 -8 -44 -6 -33Q2 -45 8 -35Q4 -38 -5 -23Z','#66e6ff',ink,1.7);
    return at(-32,-11,whale+spray,.88)+group('translate(33 3) scale(-.59 .59)',whale)+
        (help?pulse(note(27,-23,1.05)+note(48,-36,.84,'#854077')+note(-56,-18,.85),0,'bob'):
            pulse(bubble(18,-28,.69)+bubble(33,-39,1.1)+bubble(51,-19,1.38)+bubble(-57,-4,.72),.7,'bob'));
}
function owl(help){
    const bird=oval(0,8,24,22,'#b7734b',ink,2)+
        repeat(2,i=>group('scale('+(i?-1:1)+' 1)',oval(25,3,11,7,'#c77c4c',ink,2)+oval(11,27,7,4,sun,ink,2)))+
        path('M-26 -31Q-16 -31 -12 -26Q0 -29 13 -26Q17 -31 26 -31L24 -17C42 25 -42 25 -24 -17Z','#e5a656',ink,2.3)+
        oval(-11,-7,13,13,ivory)+oval(11,-7,13,13,ivory)+
        at(0,-8,cheeks(11)+path('M0 1L6 4L0 9L-6 4Z',sun,ink,1.4))+
        letter(0,18,.91,-8);
    return bird+(help?repeat(5,i=>pulse(at([40,49,44,-44,-51][i],[-15,0,-34,-26,-12][i],
        glow(0,0,16)+dot(0,0,4,'#ffe884',ink)+shine(-2,0,.61)),i*.52,'bob')):
        line('M34 0Q39 -20 47 -4L44 4',ink,1.8)+lamp(45,11,1.53));
}
function lamb(help){
    const fleece=repeat(10,i=>group('rotate('+(i*36)+')',dot(0,-20,9,ivory,ink,2.1)))+
        dot(0,0,27,ivory)+
        repeat(2,i=>group('scale('+(i?-1:1)+' 1)',oval(24,-3,10,6,'#b67d67',ink,2)+oval(25,-3,6,3,'#fcb1aa')+rect(7,24,9,8,3,'#784752',ink)))+
        oval(0,1,19,18,'#ffd6a7',ink,1.7)+
        at(0,1,cheeks(9)+line('M-4 5Q0 9 4 5',ink,1.7))+
        path('M-16 -17Q-17 -4 -8 -10Q-1 -3 5 -11Q12 -4 17 -15',ivory,ink,1.7)+
        at(0,-18,line('M0 -8Q8 -7 2 -2Q-4 1 -5 -5','#e4af7d',2));
    const kite=path('M0 -20L20 -6L0 22L-20 -6Z',sun,ink,1.8)+path('M1 -17L18 -6H1ZM-17 -5H0V19Z','#ff7946')+
        bloom(0,-4,'#fff7f0',1.13);
    return at(-9,0,fleece)+at(39,-21,help?pulse(plane(0,0,1.32,-21),0,'bob'):
        line('M0 20Q5 32 -20 45Q-31 57 -9 53',ink,1.5)+kite);
}
function turtle(help){
    const shell=oval(2,10,29,17,'#258572',ink,2)+
        path('M-5 10L4 -3H17L22 8L13 20H1Z','#6abd56',ink)+
        oval(21,22,10,6,'#a4cf60',ink,2)+oval(-8,22,11,7,'#b9d562',ink,2)+
        path('M29 10L41 6L32 15Z','#a2cc5b',ink,1.8);
    const pearls=repeat(7,i=>dot(-28+i*5.7,7+7*Math.sin(i*Math.PI/6),3.4,ivory,ink,1.25)+dot(-29+i*5.7,6+7*Math.sin(i*Math.PI/6),2,'#ffdcee'));
    const drum=rect(-14,-8,28,22,7,'#f9a583',ink,2)+oval(0,-6,14,6,ivory,ink,2)+
        line('M-10 1L-6 12M0 3V13M10 1L6 12','#ec615b',2)+note(9,-25,.9)+note(-6,-19,.66);
    return shell+at(-12,-8,oval(0,0,23,19,'#b6dc67',ink,2.3)+oval(0,8,17,9,'#fff4b1')+cheeks(11)+smile()+bloom(13,-14,'#ef6983',1))+
        (help?at(35,8,drum):pearls+shine(-4,9,1,'white'));
}
function penguin(help){
    const bird=repeat(2,i=>group('scale('+(i?-1:1)+' 1)',oval(24,8,10,6,'#484672',ink,2)+oval(10,26,8,4,sun,ink,2)))+
        path('M-25 8C-25 -42 25 -42 25 8Q25 27 0 27Q-25 27 -25 8','#474572',ink,2.2)+
        path('M0 -11C-26 -34 -31 29 0 23C31 29 26 -34 0 -11',ivory)+
        at(0,-6,cheeks(10)+path('M0 1L6 4L0 8L-6 4Z',sun,ink,1.7))+
        path('M-22 -22Q-7 -40 14 -29L25 -19Z','#75d8ca',ink,1.7)+
        rect(-24,-23,49,6,3,'#57b9c6',ink,1.7)+dot(9,-33,5,milk,ink);
    const cup=oval(11,0,7,7,ivory,ink,2)+path('M-12 -7H12L9 10Q0 15 -9 10Z','#e85b56',ink,1.8)+
        oval(0,-7,12,4,'#8a5449',ink)+oval(0,-9,5,3,ivory)+goldStar(0,2,.49)+pulse(line('M-5 -16Q-1 -19 -5 -25M2 -17Q6 -21 3 -24',ivory,2),1,'bob');
    return bird+(help?at(28,10,cup):path('M14 5Q37 -4 47 14L43 23Q29 9 16 14Z','#f15357',ink,1.8)+
        line('M28 3L25 11M37 6L34 13','#ffc57b',3)+rect(-25,4,50,9,4,'#f15357',ink,1.8)+
        line('M-15 5V12M-9 5V12M12 5V12M18 5V12',milk,2.4));
}
function fox(help){
    const ears='M-23 -7L-25 -33Q-17 -36 -9 -21Q0 -25 10 -21Q17 -34 25 -33L23 -7L30 2Q20 17 0 17Q-18 17 -30 2Z';
    const tail=path('M12 24Q50 25 39 -9Q24 -8 23 8Z',body,ink,2)+path('M38 -7L39 4L34 1L31 4L28 -1Z',ivory);
    const little=tail+oval(0,12,17,16,body,ink,2)+path(ears,body,ink,2)+
        path('M-28 2Q-11 -3 0 7Q13 -4 28 2Q0 30 -28 2',ivory)+
        path('M-21 -26L-13 -16L-20 -13ZM21 -26L20 -13L13 -16Z','#a75360')+cheeks(12)+
        oval(0,5,4,2.9,ink)+line('M-5 9Q-2 12 0 8Q3 12 5 9',ink,1.3)+letter(0,22,.87,-7);
    return at(-5,0,little)+ (help?pulse(glow(36,-23,23)+goldStar(36,-23,1.37)+shine(19,-29,.65)+shine(28,-9,.52),1,'bob'):
        at(40,21,paperBoat(0),.75));
}
const visitors=[whales,owl,lamb,turtle,penguin,fox];
export function tideVisitor(island,choice,stamp){
    const y=118;
    return at(180,y,glow(0,0,71)+oval(0,34,49,6,'#20285d75')+
        pulse(repeat(12,i=>at(Math.round(70*Math.cos(i*Math.PI/6)),Math.round(44*Math.sin(i*Math.PI/6)),
            shine(0,0,.56+i%3*.31,i%2?milk:'#fff'))))+
        pulse(visitors[island](choice),.88,'bob')+
        at(-79,17,dot(0,0,14,'#fffbe0','#9d513c',1.6)+
            [bloom(0,0,'#ed6b7e',1.24),goldStar(0,0,.91),letter(0,0,.75,-6)][stamp]));
}
