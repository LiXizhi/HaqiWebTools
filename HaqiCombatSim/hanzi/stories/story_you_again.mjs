import { ramp, disk, shade, bronze } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top126_you_again.md
export const meta = makeMeta({
  id: 'you_again', glyph: '又', pinyin: 'yòu', rank: 126, board: 'stone',
  groups: '12',
  compare: '又右',
  colors: ['#342038', '#f2be5b', '#fff8db', '#c63829'],
  title: '又响了一声', subtitle: '转一转拨浪鼓。',
  note: '拨浪鼓只用来表现重复。',
  open: '右手握住鼓柄，小鼓珠在两边等着。',
  acts: [
    ['初响', '向右转鼓', '转动鼓柄，一颗珠子碰到鼓面。', [-171, -41, 71, -41]],
    ['再响', '向左转鼓', '转回来，听，又响了一声！', [171, -41, -71, -41]],
  ],
  history: '甲骨文的“又”像一只右手。',
  structure: '后来又借来表示再一次，右手的右另写。',
  write: '第一笔横撇连着写，第二笔捺向右下。',
  words: [
    '又来：上次来过，这次又来了。',
    '又一次：小鼓再响一声。',
    '又大又圆：又大，形状也圆。',
  ],
  end: '再转一下，试试看！', again: '轻点让鼓珠再跳一次',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M80 89 L46 48 L20 16 M46 48 L13 46 M46 48 L58 12',
    lines: [
      [[-118,-59,0,-163,117,-59,43,25,-83,108],[22,20,74,20,61,48,41,70,10,86]],
      [[-69,66,24,115,192,181],[23,33,46,56,62,73,90,87],'#f5a663'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const h=tall?215:125;
      still('street-theatre',pen=>{
        const {g,line,path,box,oval,glow}=pen;
        box(-1260,-1280,2520,2560,ramp(g,0,-580,0,460,'#18182b','#731f29','#ed8b43','#472024','#261520'));
        const y=tall?-377:-237;
        for(let i=-9;i<=9;i++){
          const x=i*105;
          box(x-52,y-470,104,477,i%2?'#a52d24':'#80242b');
          oval(x,y,52,42,'#871f28',0,'#d79756',4);
          line([x,y-386,x,y+33],'#d2753b',3);
        }
        for(let d of [-1,1]){
          g.save();g.scale(d,1);
          box(211,y+60,618,800,'#462123');
          for(let j=0;j<6;j++)box(216+j*100,y+64,91,770,'#83312d');
          box(255,y,43,845,ramp(g,255,0,298,0,'#6f1922','#c95032','#661a1b'));
          for(let j=0;j<4;j++){
            const x=215+152*j,v=y+104+Math.sin(j*4+d)*45;
            line([x,y-12,x,v+162],'#f6b55e',4);
            glow(x,v,161,'#ff9a36',.8);
            oval(x,v,57,71,disk(g,x-12,v-10,80,'#fff4a4','#ffa044','#b02228'));
            for(let k=1;k<4;k++)oval(x,v,k*14,71,'transparent',0,'#a22c247a',2);
            for(let e of [-1,1])box(x-21,v+e*68-7,42,14,'#653327',4);
            for(let k=-2;k<=2;k++)line([x,v+78,x+k*7,v+153-Math.abs(k)*6],'#dda551',4);
          }
          g.restore();
        }
        glow(0,-42,506,'#f8ab64',.61);
        for(let d of [-1,1]){
          g.save();g.scale(d,1);
          for(let i=1;i<5;i++) {
            const x=339+76*Math.cos(i*8),y=i*156+21*d;
            line([x-85,y,x,y-85,x+85,y,x,y+85,x-85,y],'#e7a35742',5);
            oval(x,y,48,48,'#6a1e2c',0,'#e7a35766',3);
          }
          g.restore();
        }
      },{distance:.16,defocus:1.6});
      shade(g,0,h-10,136,94,.51);
      box(-13,-56,26,h+177,ramp(g,-13,0,13,0,'#593316','#e99e48','#a55425','#532922'),9,'#542920',4);
      line([-7,44,-7,h+102],'#ffdb75',4);
      g.save();g.translate(0,-48);
      const u=a-b+pulse*1.4;
      const face=.21+.79*Math.abs(Math.cos(Math.PI*u));
      shade(g,18,23,170*face+16,153,.62);
      g.scale(face,1);
      for(let i=0;i<9;i++)oval(i*6-24,0,108,108,i%2?'#9d3333':'#6a1e2c');
      oval(0,0,111,111,'#9d3333',0,'#ffebaf',5);
      oval(0,0,87,87,disk(g,-21,-25,112,'#fffde4','#ffdf98','#be762b'),0,bronze(g,0,0,84),5);
      for(let k=0;k<95;k++){
        const x=81*Math.sqrt(k/95);
        oval(x,0,1.6,.7,'#9f673966');g.rotate(2.4);
      }
      g.rotate(-95*2.4);
      for(let i=0;i<20;i++){
        g.rotate(Math.PI/10);
        oval(99,2,6,6,'#592224');oval(98,0,5,5,bronze(g,98,0,5));
        oval(96,-2,2,2,'#fff4b3');
        if(i%2===0)oval(48,0,26,10,'#c63829',.42);
      }
      oval(0,0,27,27,'#f8ab64',0,'#c63829',7);
      g.restore();
      for(const d of [-1,1]){
        g.save();g.scale(d,1);
        const p=d<0?a-b:b,angle=2.3*p+.5+.08*Math.sin(2*t)+pulse*3;
        const edge=115*face;
        const x=edge+86*Math.cos(angle),y=-49+86*Math.sin(angle);
        line([edge+6,-40,x+10,y+8],'#4a191d62',5);
        shade(g,x+9,y+8,24,23,.76);
        line([edge,-49,x,y],'#ffebaf',4);
        oval(x,y,17,17,disk(g,x-5,y-7,22,'#ffe9a5','#cf4327','#771b1d'),0,'#f2be5b',5);g.restore();
      }
      g.save();g.translate(0,h);
      path('M225 114L66 50 Q34 72 -15 30L-26 -34 Q14 -65 74 -33L239 26Z','#ffbe8a','#8a503c',4);
      for(let i=0;i<4;i++)oval(0,-32+20*i,39-i*3,13,'#ffce98',.12,'#b06238',3);
      oval(23,-26,42,17,'#ffc494',-.75,'#b06238',3);
      path('M125 -44 L75 76 L826 631 V220Z',ramp(g,107,0,117,106,'#54b1b2','#2c727d','#17465e'),'#f2be5b',7);
      for(let k=0;k<3;k++)line([135+k*7,-26+k*4,90+k*7,82+k*5],k%2?'#164952':'#ffd69a',3);
      for(let k=0;k<5;k++)oval(164+k*23,55+27*k,15,15,'transparent',0,'#6ac1b3',3);
      g.restore();
    },
  });
}
