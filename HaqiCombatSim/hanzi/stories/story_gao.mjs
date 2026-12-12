import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, fleck, ridge, eaves, bricks } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'gao', glyph: '高', pinyin: 'gāo', rank: 134, board: 'stone',
  groups: '1122233444',
  compare: '高',
  colors: ['#172739', '#ecb755', '#ffeed5', '#c64930'],
  title: '层楼入云', subtitle: '楼有多高？',
  note: '古字像楼台，彩绘楼阁是示意。',
  open: '先看城墙上的台基。',
  acts: [
    ['起楼', '升起下层', '下层立起来，留出一个门洞。', [0,134,0,14]],
    ['登高', '再上一层', '再上一层，远山也看见了。', [0,4,0,-142]],
  ],
  history: '甲骨文的“高”像台子上的楼。看看今天的“高”，楼还在吗？',
  structure: '上面有个小口，下面的框里也有个口。',
  write: '先写点和横，最后写框里的口。',
  words: ['高楼：高楼入云。', '高处：站在高处看远山。', '高兴：看到家乡真高兴。'],
  end: '一群鸟飞得比楼还高。', again: '轻点，让飞鸟越过屋顶',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M13 31 L50 7 L87 31 M28 27 H72 V50 H28 Z M11 55 H89 M21 55 V90 H38 V71 H62 V90 H79 V55',
    lines: [
      [[-13,-191,0,-159],[45,5,54,13]], [[-131,-103,131,-103],[21,21,80,21]],
      [[-48,-78,-48,-16],[39,30,39,43]], [[-48,-78,48,-78,48,-16],[39,30,61,30,61,43]],
      [[-48,-16,48,-16],[39,43,61,43]], [[-145,9,-145,157],[23,55,23,89]],
      [[-145,9,145,9,145,157,123,144],[23,55,81,55,81,88,70,84]],
      [[-64,48,-64,122],[39,64,39,77]], [[-64,48,64,48,64,122],[39,64,62,64,62,77]],
      [[-64,122,64,122],[39,77,62,77]],
    ],
    paint(pen) {
      const {g,t,a,b,tall,box,path,line,oval,glow,pulse}=pen;
      pen.still('watchtower',p=>{
        p.box(-1210,-1250,2420,2500,ramp(p,0,-475,0,0,'#25405c','#8baab6','#f5db9a'));
        ridge(p,-103,140,9,'#778f9a');
        ridge(p,-21,167,45,'#5e7483');
        for(let i=0;i<48;i++){
          const x=1130*fleck(i)-565,y=-180+69*Math.sin(i*.24)-180*fleck(i+30);
          p.oval(x,y,24+fleck(i*19)*128,6+fleck(i-24)*19,'#fff6de51');
        }
        for(let i=-5;i<=5;i++)eaves(p,i*152+49,135+Math.cos(i*3)*23,.85,'#283b4c','#944933','#efba7a');
      },{distance:0.25,defocus:1.9});
      function bracket(x,y,w,count){
        box(x-w/2,y,w,19,ramp(pen,0,y,0,y+22,'#1d1323bb','#34171d22'));
        for(let j=0;j<count;j++){
          const u=x-w*.43+j*.86*w/(count-1);
          line([u-12,y+3,u-8,y+10,u+8,y+10,u+12,y+3],'#cf7e3d',5);
          box(u-4,y+5,8,13,'#648477',1,'#ffcb74',1.5);
        }
      }
      glow(0,-153,692,'#ecc37b',.69);
      for(let j=-6;j<=6;j++){
        const x=j*161;
        const h=tall?120:0;
        oval(x,132,187,137+h+111*b*Math.sin(12*j),'#4566778b');
        oval(x+37*Math.sin(t*.33+j),64*Math.sin(27*j)-h,223,16,'#ffeed53f');
      }
      g.save();
      g.translate(0,146*(1-a));
      if(b>0){
        g.save();
        g.translate(0,160*(1-b));
        box(-91,-99,182,133,ramp(pen,-91,0,91,0,'#722c26','#c05230','#722725'));
        for(const side of [-1,1])box(side*76-7,-96,14,112,'#6d2d24',3,'#eaa259',2);
        box(-48,-78,96,62,ramp(pen,0,-78,0,-16,'#1a192b','#3e4e5a'),0,'#ecc37b',6);
        for(let j=-1;j<=1;j++)line([j*23,-78,j*23,-16],'#ecc37b',4);
        line([0,-196,0,-145],'#ecb755',10);
        path('M-139 -118 Q-70 -92 0 -163 Q70 -92 139 -118 L101 -94 H-101Z','#172739','#ecb755',6);
        bracket(0,-94,184,6);
        for(let j=-6;j<=6;j++)oval(j*16,-98,4.8,4.8,'#304850',0,'#ebbd63',1);
        g.restore();
      }
      box(-145,8,290,176,'#8e3726');
      bricks(pen,-145,16,290,148,21);
      bracket(0,23,292,9);
      box(-64,48,128,92,'#172739',0,'#ecc37b',7);
      path('M-202 -8 Q0 20 202 -8 L151 24 H-151Z','#2a4356','#ecc37b',6);
      g.restore();
      box(-1380,146,2760,1100,'#2a4356');
      bricks(pen,tall?-425:-660,146,tall?850:1320,tall?357:176,41);
      box(-820,157,1640,32,ramp(pen,0,157,0,189,'#0a172abd','#0c193100'));
      for(let j=-17;j<=17;j++)box(j*69,127,51,46,'#456677',4);
      for(let i=0;i<5;i++){
        const x=(pulse?420*(1-pulse)-236:148)+48*i;
        const y=-182-i*11-31*Math.sin(t+i)-54*pulse;
        const wing=9*Math.sin(i+5*t);
        line([x-16,y+wing,x,y,x+16,y+wing],'#172739',4);
      }
    },
  });
}
