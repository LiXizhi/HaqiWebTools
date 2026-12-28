import {at,path,line,oval,dot,rect,shine,bloom,letter,note,repeat,goldStar,ink,milk,sun} from './tide_brush_art.js';

// Six miniatures per island, first the sunrise discoveries then sunset.
// Order follows tide_tales_core. No goal, seed or map layout is needed.
const blue='#4c93d9', red='#ee6062', green='#37a576';
const ice=(x,y,k)=>at(x,y,dot(0,0,7,'#8ee3ff',ink)+dot(-2,-2,2.4,'#fff'),k);
const steam=()=>line('M-5 -5q-2 -2 0 -5M2 -5q-2 -2 0 -5','#c47345',1.6);
const stars=()=>goldStar(0,0,.86)+shine(8,-7,.7,red);
const tinyFeet=(x,y)=>at(x,y,path('M0 5V-4M0 2L-4 -2M0 2L4 -2','none',ink,2),1,-16);
const windowPan=(color)=>dot(0,0,10,color,ink)+line('M0 -10V10M-10 0H10',ink,2);
const sky=()=>line('M-9 3H7M-5 6H4M-9 9H5',blue,1.6);
const shell=()=>path('M-10 5Q-8 -13 5 -8L9 -10L11 0L6 1Q5 11 -10 5Z','#f8b995',ink)+
    line('M-10 5Q-2 4 -2 0Q-4 -5 -7 1M3 -7L6 0','#d56056',2);
const glyphs=[
    [
        ()=>ice(-4,4,.96)+ice(6,-5,.68)+ice(-5,-6,.42),
        ()=>path('M0 1Q-15 -13 -9 1Q-6 4 -2 2L-6 10L0 4L6 10L2 2Q14 6 10 -5Q5 -6 0 1Z',blue,ink),
        ()=>path('M-3 9Q0 -9 -10 -2C-11 -10 -4 -10 0 -4Q7 -13 11 -3Q2 -8 3 9Z','#43b5d4',ink)+sky(),
        ()=>note(-5,1,.86,'#346580')+note(4,-2,.7,'#81489c'),
        ()=>path('M-4 7Q-2 0 -11 -7Q-5 -8 0 -4Q4 -9 11 -8Q2 0 4 7Z',blue,ink)+sky(),
        ()=>line('M-10 -4Q-5 -7 0 -2Q1 -7 6 -7M-4 4Q0 2 3 7Q5 2 10 3',ink,2),
    ],[
        ()=>tinyFeet(-4,4)+tinyFeet(5,-4),
        ()=>letter(0,0,.87,-15)+line('M3 7L1 3L6 3L3 -2','#975048'),
        ()=>at(0,0,line('M-5 -4Q-2 0 -5 4M-1 -7Q5 0 -1 7M3 -10Q11 0 3 10',ink,2.3)),
        ()=>rect(-2,0,4,10,1,'#ac6746',ink)+rect(-10,-7,20,12,4,red,ink)+line('M-6 -2H0M4 -2V-9',milk,2),
        ()=>oval(0,2,10,6,'#d4853c',ink)+line('M-6 0L-4 3M-1 -2L1 1M4 -2L6 1',milk,2)+steam(),
        ()=>windowPan('#ffcc50'),
    ],[
        ()=>path('M-9 8L6 -10L10 4L8 2L5 7L0 6L-1 9Z',sun,ink),
        ()=>line('M-6 -8Q10 -4 -3 2Q-9 7 3 10',ink)+repeat(2,i=>at(i?0:-2,i?5:-6,
            path('M-6 -3L5 3V-3L-6 3Z',red,ink),1,26)),
        ()=>line('M-10 7Q1 13 -2 1L1 4M-1 -6L2 -2Q1 -11 10 -8',ink,2),
        ()=>path('M-10 9Q-2 -9 10 -10L0 0L11 -3L1 4L9 4L4 9Z',green,ink),
        ()=>path('M-6 5Q-9 -5 9 -10L7 -3L4 -1L6 0L-3 7Z','#99d8ef',ink)+line('M-9 10L3 -4',ink),
        ()=>path('M-10 -5L0 -10L10 -5Z',red,ink)+line('M-7 -4V5M0 -4V10M7 -4V3',ink,2)+dot(0,6,2,sun,ink),
    ],[
        ()=>dot(0,0,9,'#f198ad',ink)+dot(-3,-3,3,'#fff'),
        ()=>path('M0 9Q-15 -1 -8 -7Q-4 -10 0 -6Q6 -11 9 -5Q11 0 0 9Z','#b6a2da',ink),
        ()=>path('M-2 10L-9 -3L-2 2L0 -8L2 3L9 -2L4 10Z',green,ink)+bloom(0,-5,red,.86),
        ()=>rect(-9,-3,18,11,2,red,ink)+oval(0,-3,9,4,milk,ink)+line('M-3 -3L-8 -10M3 -3L9 -9',ink,2),
        ()=>path('M-10 -7L-5 -2Q7 -12 11 0Q5 10 -5 2L-10 7Z','#ff9755',ink)+dot(6,-1,1.4,ink)+oval(0,3,3,3,sun,ink),
        shell,
    ],[
        ()=>at(0,0,path('M-10 -7H10V-2Q6 0 10 2V7H-10V2Q-6 0 -10 -2Z',sun,ink)+line('M4 -5V5M-4 -2H0M-4 2H0'),1,-16),
        ()=>rect(-4,-9,8,9,2,milk,ink)+rect(-10,-5,20,13,2,green,ink)+line('M-5 -4V7M5 -4V7',milk),
        ()=>path('M-8 7V-3H-1V2L9 -3V7Z',blue,ink)+steam()+note(4,-4,.55),
        ()=>windowPan('#83afdf')+path('M-8 -5L-4 3L0 -4L3 2L8 -5Q0 -13 -8 -5',milk),
        ()=>path('M-5 7Q-12 0 -8 -3L-5 -2Q-7 -11 1 -10Q8 -9 5 7Z',red,ink)+rect(-6,4,12,5,2,milk,ink)+ice(9,4,.39),
        ()=>dot(1,1,8,'#b5def5',ink)+dot(-2,-2,4,'#fff')+line('M-10 -4L-4 -9',blue),
    ],[
        ()=>path('M0 -10C-4 -4 -15 8 0 9C15 8 4 -4 0 -10Z',sun,ink)+dot(-3,2,2,milk),
        ()=>rect(-9,-10,18,20,2,'#99d7e2',ink)+stars(),
        ()=>letter(0,0,.9)+line('M-8 3H-4M4 3H9',ink,2.3),
        ()=>path('M2 -10A6 6 0 1 0 6 -2Q-2 -2 2 -10',sun,ink)+sky(),
        ()=>line('M-4 9L-3 1M2 10V4',red,1.6)+at(0,-3,stars(),.8),
        ()=>path('M-10 6L-5 1L-10 -9Q-1 -9 1 0Q6 -9 10 -2Q8 8 -3 5Z','#ecfbff',ink)+dot(7,-2,1.4,ink),
    ],
];
export const tideFinding=(island,side,clue)=>glyphs[island][3*side+clue]();
