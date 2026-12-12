// 并 · Top 141 · see docs/top141_bing.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'bing', glyph: '并', pinyin: 'bìng', rank: 141, board: 'silk',
  groups: '112222',
  compare: '並并',
  colors: ['#402134', '#ffcb80', '#fff1c2', '#cd4b33'],
  title: '影戏台上肩并肩',
  subtitle: '挪动皮影，让两个小伙伴并排站好。',
  note: '古字有两人并立的样子，皮影戏是今天的演绎。',
  open: '戏台亮了，一个影偶还在帘子旁边。',
  acts: [
    ['靠拢', '移到同伴身边', '把右边的影偶往左移，让两双脚站在一条线上。', [219,62,82,103]],
    ['齐舞', '一起举手', '一齐抬手，袖子并成一道彩虹。', [3,31,3,-72]],
  ],
  history: '“並”的早期写法，像两个人面对我们并排站着。',
  structure: '今天写“并排”的“并”，上面一点一撇，下面像个开。',
  write: '写完点和撇，再写两横，最后一撇一竖。',
  words: [
    '并排：两个影偶站在一排。',
    '并肩：肩挨着肩，一起走。',
    '合并：两支小队合成一支。',
  ],
  end: '你和我，正好演一出双人戏。',
  again: '点一下，让影偶一起鞠躬',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M9 35 H41 M25 13 V48 L11 81 M25 48 L40 81 M59 35 H91 M75 13 V48 L61 81 M75 48 L90 81 M6 84 H94',
    lines: [
      [[-111,-152,-68,-116],[30,11,41,23]],
      [[109,-152,67,-116],[67,9,56,24]],
      [[-150,-33,150,-33],[22,31,78,31]],
      [[-189,67,188,67],[9,53,91,53]],
      [[-83,66,-83,109,-119,127],[36,32,36,63,31,75,17,87],'#8de0d7'],
      [[85,64,85,127],[63,32,63,90],'#8de0d7'],
    ],
    paint({still,g,a,b,tall,t,pulse,line,path,box,oval,glow}) {
      const h=tall?317:212;
      still('bing',pen=>{
        const {g,box,line,path,oval,glow}=pen;
        box(-1200,-990,2400,1970,shade(g,0,-401,0,359,'#311527','#8e2726','#431622','#150f27'));
        for(const d of [-1,1]){
          g.save();g.scale(d,1);
          for(let i=0;i<11;i++){
            const x=i*47+434;
            box(x,-960,53,1130,shade(g,x,0,x+53,0,'#531729','#b43a33','#431525'),20);
            for(let j=0;j<15;j++)oval(x+26,181+j*23,5,17,'#cb803e42',.12);
          }
          const x=tall?284:474;
          line([x,-790,x,176],'#d18c4a',12);
          for(let j=-3;j<=3;j++)line([x+j*4,148,x+j*6,245],'#ffc353',4);
          oval(x,148,17,22,'#ec9b36',0,'#ffe48d',3);
          g.restore();
        }
        box(-430,-h,860,h+352,shade(g,0,-h,0,161,'#c97b40','#f1be75','#ce8349'));
        for(let j=-61;j<=61;j++)line([-411,j*5,414,j*5],'#ffeaab44',1);
        for(let i=-75;i<=75;i++)line([i*5,-h,i*5,164],'#92412527',1);
        glow(0,-65,465,'#fff7c9',.98);
        g.save();g.globalAlpha=.27;g.beginPath();g.rect(-401,-h,802,h+181);g.clip();
        ridge(g,52,63,4,164,.05,'#8f4231');
        for(const d of [-1,1])local(g,243*d,26,()=>{
          for(let i=0;i<3;i++){
            box(-23,-41*i,46,49,'#501e22');path('M-57 5Q-13 -3 0 -31Q19 -3 57 5L26 11H-29Z','#501e22');g.translate(0,-44);
          }
        });
        g.restore();
      });
      for(const d of [-1,1]){
        g.save();g.scale(d,1);
        for(let i=0;i<7;i++) box(279+i*24,-850,48,1160,i%2?'#6b2836':'#a03540',21);
        for(let i=0;i<5;i++) oval(i*91,-h,83,48,'#9d3236',0,'#f7ae54',5);
        g.restore();
      }
      box(-440,133,880,181,'#6b2836');
      for(let i=-8;i<=8;i++) line([i*52,155,i*52+26,179,i*52+52,155],'#dc9458',4);
      for(const d of [-1,1]){
        const x=d<0?-84:221-137*a,y=104*(1-a)*(d>0);
        g.save();g.translate(x,-y*.3);
        oval(18,-74,54,56,'#5831233d');
        path('M-20 -22L-32 85H75L34 -36Z','#59342029');
        const c=d<0?'#266965':'#be4831';
        for(const s of [-1,1]) {
          line([23*s,53,29*s,123,49*s,123],'#3e2230',16);
          const v=40-104*b;
          line([s*79,v,s*119,297],'#603e36',3);
          line([s*23+16,-20,s*58+17,3-41*b,s*79+16,v+12],'#673c332b',34);
          line([s*23,-29,s*58,-7-41*b,s*79,v],c,31);
          oval(s*79,v,9,9,'#3e2230');oval(s*58,-7-41*b,6,6,'#ffce75');
        }
        g.translate(0,27*Math.sin(pulse*Math.PI));
        path('M-29 -52 L-55 69 H55 L29 -52Z',c,'#412633',6);
        for(let j=0;j<4;j++) line([-21,17*j,0,17*j+9,21,17*j],'#efad61',4);
        for(const s of [-1,1]){
          line([s*22,-41,s*36,55],'#efab60',3);
          for(let j=0;j<6;j++)oval(s*(23+j*2),-30+16*j,3,5,'#ffdd8a');
        }
        oval(0,-84,46,46,'#f8ad62',0,'#492134',6);
        path('M-53 -103 Q0 -190 53 -103Z','#442031');
        for(const s of [-1,1]) oval(s*36,-128,17,17,c,0,'#4c2631',4);
        for(let j=-3;j<=3;j++)oval(j*10,-116-16*Math.cos(j*.42),3,6,'#ffbf56',.36*j);
        for(const s of [-1,1]) oval(s*17,-87,5,8,'#402134');
        path('M-13 -67 Q0 -51 13 -67',null,'#912f2b',4);
        g.restore();
      }
    },
  });
}
