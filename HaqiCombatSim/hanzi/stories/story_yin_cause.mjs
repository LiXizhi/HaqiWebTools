import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, fleck, ridge } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'yin_cause', glyph: '因', pinyin: 'yīn', rank: 96, board: 'bamboo',
  groups: '112221',
  compare: '大因',
  colors: ['#123e39', '#ffcf82', '#fff5c9', '#b94429'],
  title: '水车为什么转', subtitle: '开合竹闸，找找原因。',
  note: '水车演示因果，外框和辐条帮助记形。',
  open: '水车没动。竹渠里的水去哪儿了？',
  acts: [
    ['放水', '提起竹闸', '因为水流推着叶片，所以轮子转了。', [-182,-56,-182,-158]],
    ['截流', '放下竹闸', '水断了，轮子也慢慢停了。', [-182,-158,-182,-56]],
  ],
  history: '甲骨文的“因”，外面有圈线，里面像个伸开手脚的人。',
  structure: '后来用“因”来说原因。今天写大口框里一个“大”。',
  write: '外框先留底，写完“大”再封口。',
  words: ['原因：找到了水车停下的原因。', '因为：因为关了闸，水停了。', '因此：水停了，因此水车不转了。'],
  end: '再送一股水，看看会怎样。', again: '轻点，让水车再转一圈',
});

export default function createStory(RT, data) {
  let previousTime = 0;
  let angle = 0;
  return makeStory(RT, data, meta, {
    lines: [
      [[-146,-143,-146,143],[25,17,25,84]],
      [[-146,-143,146,-143,146,143],[25,17,78,17,78,84]],
      [[-120,0,120,0],[34,43,67,43]], [[0,-120,0,0,-85,85],[51,28,50,47,45,59,33,71]],
      [[0,0,85,85],[52,47,60,60,70,70]], [[-146,143,146,143],[25,84,78,84]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,line,box,oval,glow,pulse}=pen;
      const flow=Math.min(1,a*(1-b)+Math.sin(pulse*Math.PI));
      pen.still('mill',p=>{
        ridge(p,152,602,3,'#317064');
        for(let j=0;j<350;j++) {
          const x=fleck(j)*1840-920, y=136-fleck(j+23)*802;
          p.oval(x,y,25+24*fleck(9*j),7,j%2?'#a3d8664d':'#18383063',j);
        }
        for(const x of [-124,124])p.box(x-11,105,22,167,'#633d1f');
      });
      glow(65,-47,466,'#84c9be',.39);
      for(let i=0;i<25;i++){
        const x=i*63-754;
        box(x,-1200,28,1750,ramp(pen,x,0,x+28,0,'#254c42','#528771','#163b34'),9);
        for(let j=-4;j<=2;j++)line([x,j*189-27*i%97,x+28,j*189-27*i%97],'#497855',8);
        oval(x+26,Math.sin(i*83)*355,73,10,'#478866',i%2?-.86:.86);
      }
      const floor=tall?240:160;
      box(-1500,floor,3000,1400,ramp(pen,0,floor,0,floor+320,'#133530','#358578','#152d31'));
      for(let j=0;j<42;j++){
        const x=380*Math.sin(j*43.41)+8*Math.cos(t*.72+j);
        line([x,floor+8*j,x+61,floor+8*j],'#84c9be5c',4);
      }
      for(let i=-10;i<=10;i++){
        if(Math.abs(i)<3)continue;
        const x=i*82;
        oval(x,floor+7,65,17+27*fleck(i),'#39544f',-.13,'#61957b',3);
        for(let j=0;j<4;j++)oval(x+j*7,floor-30,52,8,'#608759',-1.22+j*.81);
      }
      shade(pen,0,floor+6,239,30);
      box(-146,-143,292,286,'#163c37',3,'#b08247',17);
      for(const x of [-146,146])for(const y of [-143,143])oval(x,y,9,9,'#291e21');
      box(-1550,-85,1428,32,'#b08247',6,'#583f28',3);
      line([-1490,-95,-188,-95],'#84c9be',15);
      box(-194,-133-86*a*(1-b),23,81,'#b08247',4,'#ffcf82',4);
      line([-211,-131-86*a*(1-b),-155,-131-86*a*(1-b)],'#583f28',9);
      if(flow>0) {
        for(let j=0;j<32;j++){
          const u=(t*1.55+j*.33)%1;
          oval(-106+(fleck(j)-.5)*147*u,floor+10-35*Math.sin(u*Math.PI),9*flow,4*flow,'#e1ffefaa');
        }
        line([-186,-95,-123,-95,-106,-65,-106,floor],'#84c9be',24*flow);
        for(let j=0;j<14;j++)oval(-106+Math.cos(j*35)*9,-87+((t*321+j*57)%(floor+84)),2*flow,15*flow,'#fff5c9');
      }
      g.save();
      // Use story time, including time spent waiting for the second gesture.
      if (!a || t < previousTime) angle = 0;
      else angle += (t-previousTime)*a*(1-b)*1.8;
      previousTime = t;
      const stop = Math.ceil(angle / (Math.PI/4)) * (Math.PI/4);
      g.rotate(-angle-b*(stop-angle)-2*Math.PI*(1-pulse));
      oval(0,0,99,99,'transparent',0,'#b08247',14);
      for(let k=0;k<8;k++){
        g.rotate(Math.PI/4);
        line([0,0,112,0],'#70432a',16);
        line([5,-5,110,-5],'#d5994c',5);
        oval(86,0,4,4,'#f5d188');
        box(97,-27,22,54,ramp(pen,97,0,120,0,'#ebac49','#ad5227','#7d341f'),4,'#ffcf82',3);
      }
      g.restore();
      oval(0,0,25,25,'#291e21',0,'#b08247',8);
      oval(0,0,9,9,'#ffcf82');
    },
  });
}
