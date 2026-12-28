import {at,group,path,line,oval,dot,rect,shine,pulse,glow,repeat,goldStar,bubble,ink,milk} from './tide_brush_art.js';
import {fir,tideLandmarks} from './tide_landmark_art.js';
import {tideVisitor,paperBoat} from './tide_visitor_art.js';
import {tideFinding} from './tide_finding_art.js';

// Each island is a small scrolling-free map. Both players use the same
// landmarks for directions. Distant scenery and the near boat face each other.
const skies=[
    ['#46aaf6 #b0f2ff #fff4c1 #4bcac5 #239aca #155989 #789cca #45968f',
        '#9872b4 #ff9e94 #ffe28b #fbb891 #5b96bf #544284 #826093 #734977'],
    ['#2c2866 #534caa #80d4c0 #61bbb0 #305881 #172655 #404976 #253c54',
        '#221837 #77449f #df879c #ce91bd #57518f #212141 #67447d #382756'],
    ['#66cdf8 #b9f4f0 #fff7b8 #9de7e0 #55b9be #3580b9 #78c59d #5eae79',
        '#b86699 #ffae77 #ffeba3 #ffbf8c #9a6aa5 #623f86 #bb7193 #735b81'],
    ['#5deeef #22abc8 #2584b0 #249fc4 #1a76ad #174784 #2d86a9 #207398',
        '#ada1fc #6d6dd8 #4668b4 #7373bf #404c9f #28265c #574c97 #43397e'],
    ['#85dbe1 #d9f9fa #ffede6 #deeaff #82bed9 #5b79bc #8abacc #5094a9',
        '#273487 #6e8abd #f1bcd0 #dcb5ed #6e96dd #314b99 #7778ba #445c93'],
    ['#20184f #4859a8 #93d4f6 #758fd0 #373783 #212052 #404a96 #333064',
        '#16143e #493287 #c466ba #9e63c9 #532e89 #251748 #4e3489 #312660'],
];
let serial=0;
const gradient=(id,colors)=>`<linearGradient id="~${id}" x1="0" x2="0" y2="1">
    ${colors.map((c,i)=>`<stop stop-color="${c}" offset="${i/(colors.length-1)}"/>`).join('')}</linearGradient>`;
const defs=palette=>`<defs>
    ${gradient('sky',palette.slice(0,3))}${gradient('wave',palette.slice(3,6))}
    <radialGradient id="~glow"><stop stop-color="#ffffab" stop-opacity=".94"/>
    <stop offset="1" stop-color="#ffdc53" stop-opacity="0"/></radialGradient>
    <style>
    @media (prefers-reduced-motion: no-preference) {
        @keyframes tide-rise {0%,100%{transform:translateY(0)}50%{transform:translateY(-2.5px)}}
        @keyframes tide-twinkle {0%,100%{opacity:.42}50%{opacity:1}}
        @keyframes tide-sway {0%,100%{transform:rotate(5deg)}50%{transform:rotate(-5deg)}}
        @keyframes tide-drift {0%,100%{transform:translateX(-4px)}50%{transform:translateX(5px)}}
        @keyframes tide-rotate {to{transform:rotate(360deg)}}
        @keyframes tide-light {0%,100%{transform:rotate(0deg)}50%{transform:rotate(-9deg)}}
        .tide-bob{animation:tide-rise 3.7s ease-in-out infinite}
        .tide-twinkle{animation:tide-twinkle 3.4s ease-in-out infinite}
        .tide-sway{transform-box:fill-box;transform-origin:50% 0;animation:tide-sway 4.4s ease-in-out infinite}
        .tide-drift{animation:tide-drift 7s ease-in-out infinite}
        .tide-spin{animation:tide-rotate 28s linear infinite}
        .tide-beam{animation:tide-light 8s ease-in-out infinite}
    }
    </style>
</defs>`;

// Move particles in three groups rather than animating every dot.
function scattered(n,draw,kind){
    return repeat(3,j=>pulse(repeat(Math.ceil((n-j)/3),i=>draw(i*3+j)),j*1.12,kind));
}
// Dawn and dusk have different suns, skylines and reflections. This is all
// ambient motion. None of it depends on which clue the other player wants.
function heavens(island,side){
    const night=island===1||island===5||island===4&&side, x=side?295:59;
    const stars=()=>scattered(28,i=>i%6===1?shine((i*79+27)%354,i*13%55+4,.58):
        dot((i*37+12)%360,i*21%56+4,[1,.6,1.5][i%3],milk));
    const cloud=(x,y,k)=>at(x,y,path('M-44 1Q-36 -9 -22 -7C-20 -26 6 -25 10 -13Q24 -20 30 -9Q45 -10 50 1Z',
        night?'#ead1ff35':side?'#ffe2ac9e':'#faffffb5')+
        line('M-35 6H25M31 6H38',night?'#fff7':'#fff9',1.7),k);
    if(island===3)return group('',repeat(7,i=>path(`M${i*72} 0h20l-86 124h-53Z`,'#eeffff25'))+
        line('M-5 4q30 5 50 0t60 0t55 0t50 1t52 0t45 0t74 -3','#edfffec7',3));
    return glow(x,28,52)+(night?
        at(x,28,path('M7 -15A16 16 0 1 0 15 7A16 15 0 0 1 7 -15',milk))+stars():
        dot(x,28,16,'#fff2a5')+dot(x,27,13,'#fffbd6'))+
        pulse(cloud(-3,41,.9)+cloud(120,21,.55)+cloud(263,46,.72)+cloud(354,19,.74),0,'drift')+
        (island===5?repeat(3,i=>at(42+i*126,29-i*6,line('M50 -28L0 0','#fff4b5aa',1.7)+pulse(shine(0,0,.8),i))):'');
}
function ridge(island,palette){
    const far=palette[6],near=palette[7];
    const cliffs=path('M-4 14L47 60L82 36L129 72L179 43L238 70L288 39L319 47L370 22V91H-4Z',far);
    const hills=path('M-8 55Q28 29 76 65Q110 22 163 63Q212 35 243 59Q333 10 365 61V91H-8Z',far);
    const evergreen=repeat(11,i=>fir(i*36,91,(i%4)*.18+.35));
    if(island===4)return cliffs+path('M-4 14L27 42L10 34L2 38L-4 35ZM67 46L82 36L106 54L85 47L80 51L79 45ZM265 55L288 39L319 47L300 51L282 48Z','#ecfcff')+
        evergreen;
    if(island===1)return hills+repeat(13,i=>at(i*30,85,rect(-5,-47,10,52,4,near)+
        oval(0,-40,21,26,near)+dot(-12,-49,14,near)+dot(14,-52,13,near),.68+(i%3)*.27));
    if(island===3)return hills+repeat(16,i=>at(i*24,98,path('M0 0Q-16 -18 -5 -23Q3 -28 -8 -50Q8 -45 3 -27Q-1 -17 10 0Z',near),.6+(i%5)*.2));
    if(island===2)return hills+path('M-2 42Q33 90 90 62Q108 54 132 80Q206 86 224 55Q319 84 366 47V94H-2Z',near)+
        repeat(8,i=>at(i*45+5,83,path('M-3 0L0 -14L3 0Z',near)+oval(0,-14,5,10,near)));
    return cliffs+path('M0 55L37 70L50 67L85 87L132 68L180 86L217 78L241 53L273 76L295 72L324 79L360 52V94H0Z',near);
}
function bay(island,side){
    const x=side?294:59;
    return rect(-1,81,362,114,0,'url(#~wave)')+
        path(`M${x-8} 81h10l45 114h-105Z`,side?'#ffbe9540':'#ffeaa633')+
        pulse(repeat(14,i=>oval(x+(i%4-2)*6,84+8*i,5+i*1.45,.94,'#fff9d599')),0,'drift')+
        pulse(repeat(33,i=>oval((13+i*67)%360,82+i*37%113,2+i%8,.7,i%2?'#eaffff80':'#322b682e')),2.1,'drift')+
        scattered(8,i=>shine((i*71+17)%360,86+(i*27)%109,.39+i%3*.16))+
        (island===2?path('M-1 170Q17 150 39 174Q67 174 86 195H-1ZM266 195Q283 174 311 174Q329 151 365 158V195Z','#fbffef73'):'');
}
function details(island){
    if(island===1)return scattered(16,i=>at((i*91+8)%353,i*31%101+13,
        glow(0,0,8)+dot(0,0,1.5,milk)));
    if(island===3)return scattered(13,i=>bubble(i*37%350+2,i*17%90+7,.2+i%4*.16),'bob');
    if(island===4)return scattered(39,i=>dot((i*31+3)%355,(i*57+5)%162,1+i%4*.31,'#f3ffffbd'),'bob');
    if(island===0)return pulse(line('M97 31q5 -2 8 3q1 -5 7 -5M253 21q3 -3 5 0q3 -6 7 -5','#485176',1.45),.5,'bob');
    return '';
}
const coords=[[58,104],[180,72],[302,104]];
function skiff(place,side,own,ending,together){
    const x=ending?(side?253:107):place<0?(side?233:127):coords[place][0]+(together?(side?21:-21):0);
    const y=ending?167:place<0?174:coords[place][1]+(place===1?62:60);
    const boat=paperBoat(side);
    return at(x,y,oval(0,7,22,3.5,'#20244661')+line('M-19 8q19 6 38 0','#c7faff',1.6)+
        pulse((own?glow(0,-2,22):'')+boat,side,'bob'),own?1:.82);
}
const slot=v=>v===0||v===1||v===2;
function findings(island,side,found,position){
    return [0,1,2].map(i=>{
        const item=found.find(f=>(f?.place??f)===i);
        if(item===undefined)return '';
        const [x,y]=coords[i],active=position===i;
        const mark=slot(item?.clue)?tideFinding(island,side,item.clue):goldStar(0,0,1);
        return at(x+(i===2?-45:i===1?54:45),y-(i===1?40:29),glow(0,0,28)+dot(0,0,16,active?'#ffe09c':'#fff9e9',ink,1.75)+
            dot(0,0,14,'none',active?'#f8faf3':'#ffb74b')+mark+
            pulse(shine(-11,-12,.76,'#fff'),i),active?1.14:.93);
    }).join('');
}
export function tideScenery({island=0,side=0,position=-1,other=-1,found=[],ending=false,choice=0,stamp=0}={}){
    // Only index known artwork. Even an invalid saved postcard must never
    // be able to insert arbitrary SVG markup, CSS or references.
    if(!Number.isInteger(island)||island<0||island>=skies.length)island=0;
    if(!slot(position))position=-1;
    if(!slot(other))other=-1;
    side=side===1?1:0;
    const palette=skies[island][side].split(' ');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 360 194');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('focusable','false');
    svg.setAttribute('pointer-events','none');
    svg.setAttribute('stroke-linejoin','round');
    svg.setAttribute('stroke-linecap','round');
    const coast=group(side?'translate(360 0) scale(-1 1)':'',ridge(island,palette));
    const background=rect(0,0,360,93,0,'url(#~sky)')+heavens(island,side)+coast+bay(island,side);
    const maps=tideLandmarks(island)+details(island);
    const route=ending?'':'<path d="M58 162C103 172 135 114 180 134C225 114 257 172 302 162" '+
        'fill="none" stroke="#fff8c9b8" stroke-dasharray="2 7" stroke-width="2.25"/>';
    const boats=route+skiff(other,1-side,false,ending,position===other)+skiff(position,side,true,ending,position===other);
    const scene=ending?tideVisitor(island,choice===1?1:0,slot(stamp)?stamp:0):findings(island,side,Array.isArray(found)?found:[],position);
    svg.innerHTML=(defs(palette)+background+maps+boats+scene).replaceAll('~','tide-'+serial+++'-');
    return svg;
}
