import { grain } from './scenery.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

export const meta = makeMeta({
  id: 'xue',
  glyph: '学',
  pinyin: 'xué',
  rank: 66,
  board: 'bamboo',
  groups: '11111222',
  compare: '學学',
  colors: ['#291c14', '#eeb665', '#ffe5a9', '#b23f26'],
  title: '小小算筹摆一摆',
  subtitle: '一根、两根，再摆一根会怎样？',
  note: '摆筹是对早期字形的一种解释，画面采用今天的计数游戏。',
  open: '旧时用小棍算数，它们有个名字，叫算筹。',
  acts: [['添筹', '移来一根', '这里有两根，再移来一根。数数，一共有几根？',[307,78,82,37]],['排齐', '推齐三根', '把三根排排齐。看，两根加一根，正好三根！',[0,88,0,0]]],
  history: '有的甲骨文“學”像两只手在摆小棍。一种解释是孩子在学着计数。',
  structure: '有的金文下边加了“子”。从“學”到“学”，下面的“子”还在。',
  write: '先写两点一撇，再写秃宝盖，最后写“子”。',
  words: ['学习：摆一摆，学习算数。', '同学：我把小棍分给同学。', '学会：今天我学会了数数。'],
  end: '把刚学会的，教给身边的小伙伴吧。',
  again: '轻点算案，让算筹跳一跳',
});

export default function createStory(RT, data) {
  function desk({g,box,path,line,oval,glow,wash}, tall) {
    const {sin} = Math;
    // Raking light, knots and grain across the desk.
    box(-1500,-1200,3000,2400,wash(-680,-520,520,540,'#462538','#915333','#583127','#301c29'));
    grain({g},-1200,-1040,2400,2210,1150,181);
    for(let j=-6;j<=6;j++) {
      const y=j*180+45;
      line([-1400,y,1400,y],'#2d1925ad',6);
      line([-1400,y+4,1400,y+4],'#e695542b',3);
      g.save(); g.translate(j%2?-370:310,y+72);
      for(const s of [-1,1]) {
        g.scale(1,s);
        path('M-1900 2 Q-500 1-141 12 C-62 14-49 25 0 25 C109 25 78 6 399 9 L1900 4 M-1900 57Q-160 74 0 47T1900 60',null,'#361b2155',2);
      }
      oval(0,0,59,16,'#381a1f3d',0,'#e08a4a26');
      oval(2,0,37,8,'#30181e55');
      g.restore();
    }
    path('M-990 510L-301-628H-157L-802 510Z M-723 510L-89-628H308L-339 510Z M-300 510L347-628H562L-80 510Z',
      wash(0,-540,0,410,'#fff2ad13','#ffd58633','#edab4900'));
    glow(-295,-245,617,'#ffc065',.33);
    // Small bamboo sprays frame the light, clear of the counting area.
    g.save(); g.translate(tall ? 272 : 666,tall ? -310 : -230);
    for (let i=0;i<3;i++) {
      g.save(); g.rotate([-.6,.08,.86][i]);
      path('M245-196Q140-46-134 21', null,'#49352a',5);
      for(let j=0;j<6;j++){
        g.save(); g.translate(-95+43*j,12-j*j*3-8*j);
        g.rotate(j%2 ? .34+.09*j : -.75+.12*j);
        path('M0 0Q-48-25-123 5Q-52 16 0 0',j%2?'#3c573e':'#758548');
        path('M0 0Q-53-7-114 4',null,'#e8d77c70',2);
        g.restore();
      }
      g.restore();
    }
    g.restore();
    // Bound bamboo slips and an ink stone either side of the counting mat.
    g.save(); g.translate(tall ? -110 : -496,tall ? -352 : -24); g.rotate(-.19);
    box(-125,-110,303,267,'#220f1c69',12);
    box(-132,-121,288,265,'#4c2c22',8);
    for(let i=-6;i<=6;i++) {
      const x=i*22;
      box(x,-131+sin(i)*3,21,262,wash(x,0,x+21,0,'#f9c475','#bd7e45','#9b5e38'),5,'#693620');
      line([x+5,-116,x+5,117],'#ffda863a',2);
      // Counting marks are small bundles of one to five lines.
      for(let j=0;j<1+(i+6)%5;j++) line([x+6,-77+9*j,x+15,-80+9*j],'#694024',3);
      if(i%3) line([x+9,6,x+9,65+sin(i)*16],'#945425',3);
    }
    for(const y of [-100,100]){
      line([-133,y,153,y],'#452729',8);
      line([-133,y-2,153,y-2],'#d19c59',2);
    }
    box(76,47,39,39,'#a83821',4,'#733523');
    box(82,53,27,27,null,1,'#f4c778',2);
    line([88,58,88,75,103,75,103,59,96,59,96,67],'#f4c778',3);
    g.restore();
    g.save(); g.translate(tall?115:458,tall?380:47);
    oval(20,27,112,144,'#240e2080',.24);
    oval(0,10,103,138,'#1e1920',.24);
    oval(0,0,103,138,wash(-60,-130,60,130,'#746153','#44393a','#302632'),.24,'#b49770',4);
    oval(0,-9,83,111,'#261e26',.24,'#8f7a63',4);
    oval(2,-7,73,101,wash(-30,-100,47,70,'#424050','#11121d','#1a1622'),.24);
    path('M-58-18Q-26-119 39-99Q-12-89-58-18','#a9bed466');
    g.rotate(.68);
    for(const [x,y,r] of [[-3,169,4],[26,176,3],[-9,185,6]]) oval(x,y,r,r,'#261922');
    g.restore();
    box(-257,-135,548,330,'#22101c80',19);
    box(-274,-154,548,332,'#733e29',15,'#47261e',6);
    box(-270,-154,540,320,wash(-257,-128,260,174,'#e8ae60','#ffe6ac','#dc9b54'),13,'#ac5624',7);
    for(let i=0;i<51;i++) line([-250+i*10,-144,-250+i*10,150],'#8458334a',3);
    for(let y=-136;y<=147;y+=9) line([-256,y,256,y],'#fffae64e',3);
    for(const y of [-135,122,154]) {
      line([-260,y,260,y],'#905730',7);
      line([-260,y-2,260,y-2],'#efae5b',2);
    }
    for(const s of [-1,1]) for(const y of [-134,122]){
      box(s*243-12,y-12,24,24,'#17766e',3,'#69422e',3);
      line([s*243-7,y-7,s*243+7,y+7],'#ffc97e',3);
      line([s*243-7,y+7,s*243+7,y-7],'#ffc97e',3);
    }
    path('M-80 122H80L0 142Q67 213-21 190',null,'#225950',10);
    path('M-80 120H80L0 140Q67 210-21 188',null,'#73c6a3',3);
    oval(0,142,10,10,'#2f8973',0,'#efc376',3);
    line([-242,157,242,157],'#774429',7);
    for(let j=0;j<29;j++){
      for(let i=0;i<50;i++){
        const x=-244+i*10,y=-127+j*8.5;
        if((i+j)%2) line([x-4,y,x+4,y],'#82431333',1.5);
        else line([x,y-3,x,y+3],'#fff4dc68',2);
      }
    }
  }
  return makeStory(RT, data, meta, {
    durations: [2450, 1760],
    shots: [[87,42,1.57],[0,34,1.70]],
    diagram: 'M7 8 L22 21 L19 49 L8 62 M8 24 L22 32 M8 37 L19 43 M93 8 L78 21 L81 49 L92 62 M92 24 L78 32 M92 37 L81 43 M34 10 L66 33 M66 10 L34 33 M34 40 L66 63 M66 40 L34 63 M20 87 L50 68 L80 87',
    lines: [
      [[-82,-73,-82,-38],[27,14,36,24]],[[0,-73,0,-38],[46,9,52,20]],[[82,-73,82,-38],[68,8,58,25]],
      [[-267,-151,-267,-92],[20,30,16,44]], [[-260,-143,260,-143,260,-94],[23,30,81,29,75,42]],
      [[-78,122,76,122,0,140],[32,45,64,43,49,56],'#96ecc6'],
      [[0,140,30,183,-14,190],[49,56,55,68,53,85,43,82],'#96ecc6'],
      [[-223,157,223,157],[15,64,88,62],'#96ecc6'],
    ],
    paint({g,a,b,t,tall,reduced,pulse,point,word,box,line,oval,glow,wash,still,path,finale}) {
      still('desk', pen => desk(pen, tall));
      const {sin, cos, PI} = Math;
      const {smooth,lerp,clamp} = RT;
      const age = finale==null || reduced ? null : t-finale;
      const stroke = i => smooth((age-.88-.58*i)/.29);
      // Anchor the brush at its tip. Lift it between the three ink marks.
      const inkX=tall?115:458, inkY=tall?380:47;
      function paintPen() {
        const writing=age===null?0:smooth(age/.88)*smooth((3.45-age)/1.12);
        let x=-105, y=100;
        for(let i=0;i<3;i++) {
          const p=stroke(i);
          const travel=i===2?0:clamp((age-1.17-i*.58)/.29);
          x+=46*p+36*smooth(travel);
          y+=-9*p+9*travel-26*sin(travel*PI);
        }
        g.save();
        g.translate(lerp(inkX-163*sin(.68),x,writing),lerp(inkY+163*cos(.68),y,writing)-112*sin(PI*writing));
        g.rotate(.68+writing*(.21-.15*sin(age*8.5)));
        g.translate(0,-163);
        box(6,-194,22,315,'#1a101887',8);
        box(-11,-211,22,308,wash(-11,0,11,0,'#865125','#ffd481','#9d5625'),7);
        for(const yy of [-198,55,82]) box(-12,yy,24,12,'#732824',3,'#f3bb6d');
        path('M-11 94Q-23 121-3 163Q23 126 11 94Z',wash(0,94,0,163,'#fff2c5','#c6a379','#211d28','#18131f'));
        path('M-6 97Q-11 123-3 147 M1 100Q4 118 3 127',null,'#fff6c192',2);
        g.restore();
      }
      if(age==null) paintPen();
      // The hand and the red rod share a pivot until the grip opens.
      // The curled index goes underneath the wood, the thumb above it.
      const grip = RT.smooth(a/.24) * RT.smooth((1-a)/.19);
      const slide = RT.smooth((a - .24) / .57);
      function hand(front) {
        if (reduced || a <= 0 || a >= 1) return;
        g.save();
        g.translate((1-grip)*928, (1-grip)*49);
        g.rotate(.51 - slide*.19);
        const skin = wash(15,-56,15,82,'#ffedbc','#fac18b','#ef9367','#c65743');
        const edge = '#8a3a32';
        if (!front) {
          path('M183 6Q126 6 96-4Q32-37-7-24Q-65-4-37 36Q-23 50 7 47L94 101L193 116Z','#33182957');
          path('M194 -27Q132-16 84-43C51-61-8-70-34-40C-48-24-48-1-37 8Q-23 18-15 4Q-10-11 5-11L48 21Q17 29 10 9C-1 2-15 12-11 25Q-4 41 25 52Q29 64 42 67Q49 86 80 86L185 89Z',skin,edge,3.4);
          path('M38 31Q63 50 81 28M25 52Q51 66 72 53M42 67Q60 78 76 67',null,'#b95140',2.8);
          path('M-35-22Q-21-60 35-47',null,'#fff5c8',4);
          path('M148-46Q175-77 218-69L1167-1L1150 260L177 136Q152 95 148-46Z',wash(114,-65,88,152,'#5eb3a4','#338492','#124d68','#0e344d'),'#1d3b50',5);
          path('M266-51Q217 4 265 74L524 118Q306 81 291 46Q254 5 317-39Z','#86d9bf4f');
          for (let j=0;j<10;j++){
            g.save(); g.translate(248+j*74, j%2? 14+j*8 : 69+j*6);
            for (let k=0;k<4;k++){
              g.rotate(PI*.5);
              path('M0-3Q-13-16 0-23Q13-16 0-3Z',null,'#9bd2b794',2);
            }
            oval(0,0,3,3,'#fee4a6');g.restore();
          }
          path('M138-40Q114-7 151 110L205 124Q164 23 186-60Z',wash(162,-57,153,122,'#fff6c3','#ffde97','#aa6038'),edge,4);
          path('M152-44Q132 3 168 114 M172-53Q150 14 190 118',null,'#be7036',3);
        } else {
          g.translate(9*(1-grip), 8*(1-grip));
          path('M96 19Q51 11 8-1Q-26-3-17 24Q-3 45 43 52L87 66Z','#55172055');
          path('M104 12C69-1 21-30-8-14C-23-4-19 13-4 20Q14 29 30 29L58 51Q75 67 102 56',skin,edge,3);
          path('M-9-9Q-17-1-8 9Q9 20 16 3Q12-9-9-9Z','#ffe4b8','#d77558',2);
          path('M33-1Q41 6 36 16M-9-4Q-6-7 4-4',null,'#ffc79d',2);
        }
        g.restore();
      }
      // Shadows of bamboo leaves travel more slowly than the sun flecks.
      g.save();
      g.translate(-345+27*sin(t*.64),-255+11*sin(t*.53));
      for(let i=-3;i<=4;i++){
        g.save();
        g.translate(i*82,i*i*4);
        g.rotate(.85+.28*sin(t*.92+i));
        path('M0 0Q104-45 206 7Q81 21 0 0','#43233429');
        g.restore();
      }
      g.restore();
      for (let i=0;i<3;i++) {
        const x=i===2?307-225*slide:(i-1)*82;
        const aligned=RT.smooth((b-i*.31)/.31);
        const y=(i===2?78-41*slide:23*i-6)*(1-aligned);
        const jump=RT.clamp((1-pulse)*3.6-Math.abs(point[0]-x)/210);
        const lift=reduced?0:(i===2?58*sin(slide*PI):0)+26*sin(aligned*PI)+50*sin(jump*PI);
        g.save(); g.translate(x,y); g.rotate((1-aligned)*[-.2,.18,-.49+.31*slide][i]);
        box(-10+lift*.24,-62+lift*.12,34,146,'#511a1855',11);
        g.translate(0,-lift);
        if(i===2) hand(false);
        if(word===i || lift>0.1) glow(0,0,101,'#ffef93',word===i ? .85:lift/60);
        const paint = i===2?['#92251c','#fa5b34','#b32d1b','#742119']:['#451e22','#a14f34','#692b21','#391622'];
        box(-16,-74,32,148,wash(-16,0,16,0,...paint),8,'#642f21',3);
        grain({g},-14,-68,28,136,11,662+i,true);
        line([-7,-65,-7,63],'#ffd3a472',3);
        for(let k=0;k<3;k++)pathKnot(k*32-30);
        function pathKnot(y){
          line([-12,y,1,y+2,13,y+1],'#34151a75',2);
          line([-12,y+2,1,y+4,13,y+3],'#ffc16f58',1);
        }
        for(const v of [-48,48])box(-16,v-5,32,10,wash(-16,0,16,0,'#a06724','#fff3ae','#dc913e'),2,'#914824');
        oval(0,-71,13,4,'#ffcc75');
        if(i===2) hand(true);
        g.restore();
        const mark=age==null ? smooth((b-.20-.31*i)*9) : stroke(i);
        if(mark>0){
          g.save();
          g.translate(x,96);
          g.rotate(-.13);
          g.beginPath();g.rect(-24,-13,49*mark,30);g.clip();
          path('M-23 0Q-5 1 12-5Q20-7 24-1Q16 0 0 3Q-19 10-23 0', i===2?'#a02c18':'#563529');
          if(!reduced && mark<1)glow(18,0,45,'#fff69c',1-mark);
          g.restore();
        }
      }
      if(age!=null) paintPen();
      if(age!=null) {
        const ripples = smooth((age-2.69)*.87);
        for(let i=0;i<3;i++) {
          const p=RT.clamp((ripples-.13*i)*1.4);
          if(p>0 && p<1) {
            g.save();g.globalAlpha=.72*sin(p*PI);
            oval(inkX-18,inkY-46,49*p,17*p,null,.36,'#ffdaa0',2);
            g.restore();
          }
        }
      }
      for (let i=0;i<25;i++){
        const x=sin(i*77)*720+10*sin(t+i), y=360*sin(i*17+t*.09);
        if (Math.abs(x)>260 || Math.abs(y)>190) oval(x,y,2,2,'#ffda8d9e');
      }
    },
  });
}
