import { makeMeta, makeStory } from './scroll.mjs';
import { eaves, bricks, flagstones } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'yi_already', glyph: '已', pinyin: 'yǐ', rank: 117, board: 'xuan',
  groups: '112',
  compare: '巳已',
  colors: ['#191e39', '#f8b158', '#fff6c7', '#c34523'],
  title: '天已经亮了', subtitle: '听，梆子响了。',
  note: '梆声和晨光用来讲“已经”，不是字源。',
  open: '刚才，星星还挂在天边。',
  acts: [
    ['报更', '敲响梆子', '听完这一声，星星已经淡了。', [-177,-47,-177,58]],
    ['迎晨', '升起朝阳', '天已经亮了，小城也醒了。', [65,65,65,-119]],
  ],
  history: '古时候，“已”和“巳”曾经写得一样。',
  structure: '现在分开写了。“已”的左边只露出半截。',
  write: '最后一笔从两横之间起，向下写竖弯钩。',
  words: ['已经：天已经亮了。', '早已：小鸟早已出门。', '不已：鸟儿欢叫不已。'],
  end: '昨夜已经过去，新的一天开始了。', again: '点一点，让晨鸟飞起',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-146,-7,128,-7,128,66],[25,18,61,18,61,41]],
      [[-164,66,153,66],[26,41,61,41]],
      [[-178,33,-178,121,-132,155,183,155,211,114],[25,30,25,71,31,80,74,80,84,78,84,61]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,line,oval,path,box,glow,pulse}=pen;
      glow(66,30,882,'#e9ad6c',a*.4+b*.53);
      g.save();
      g.globalAlpha=1-a;
      for(let j=0;j<133;j++)oval(j*93%1470-735,j*137%675-655,1+j%3,1+j%3,'#fff6c7');
      g.restore();
      const y=65-184*b;
      glow(65,y,273,'#f8b158',b);
      oval(65,y,51,51,'#fff6c7');
      for(let j=0;j<9;j++)oval(224*Math.sin(j*62+t*.08),-89+28*j,113,7,'#9ea6c644');
      for(let i=-8;i<=8;i++){
        const x=139*i;
        const roof=83+52*Math.cos(i*3.6);
        box(x-59,roof,118,1110,'#584051');
        path('M'+(x-83)+' '+roof+' q44 4 83 -47 q42 51 83 47 l-18 16 h-130Z','#191e39','#e9ad6c',3);
        for(let j=-1;j<=1;j++)box(x+33*j-11,roof+31,22,43,'#a24c25');
      }
      box(-139,-7,278,1250,'#a24c25');
      for(const x of [-126,-68,68,126])line([x,62,x,1220],'#663138',12);
      path('M-61 590 V184 A61 61 0 0 1 61 184 V590Z','#191e39','#e9ad6c',5);
      for(let j=-4;j<=4;j++)box(j*29-9,1,18,56,'#191e39');
      for(const dy of [0,76]){
        g.save();
        g.translate(0,dy);
        path('M-169 -17 Q-72 -4 0 -76 Q67 -8 169 -17 L137 0 H-137Z','#191e39','#e9ad6c',5);
        g.restore();
      }
      pen.still('dawn steps',p=>{
        p.box(-141,-14,282,8,'#e9ad6c');
        for(let j=-5;j<=5;j++) {
          const x=j*133;
          if(Math.abs(j)<2)continue;
          eaves(p,x,229,.87,'#302937','#7e493b','#c68855');
        }
        p.box(-1200,218,2400,1122,'#514052');
        flagstones(p,218,724);
        bricks(p,-132,83,264,35,15);
      });
      glow(8,212,318,'#e69946',b*.62);
      for(let j=-4;j<=4;j++) {
        const x=j*29;
        line([x,5,x,53],'#e08c48',3);
        line([x-9,19,x+9,19],'#a04e34',3);
      }
      for(const x of [-112,112]){
        line([x,73,x,121],'#ffe396',2);
        glow(x,137,63,'#ec7a3c',1-b*.9);
        oval(x,136,15,19,'#cd4b27',0,'#e79949');
      }
      box(-238,64,123,31,'#a24c25',7,'#f8b158',4);
      g.save();
      g.translate(-248,25);
      g.rotate(-.83+a*1.13);
      box(-4,-8,92,16,'#e9ad6c',5);
      oval(83,1,14,20,'#a24c25',0,'#f8b158',3);
      g.restore();
      if(pulse)for(let j=-2;j<=2;j++){
        const u=70*j+80*(1-pulse), v=-192*(1-pulse)+j*21;
        const wing=18*Math.sin(t*10+j);
        line([u-22,v-wing,u,v,u+22,v-wing],'#191e39',5*pulse);
      }
    },
  });
}
