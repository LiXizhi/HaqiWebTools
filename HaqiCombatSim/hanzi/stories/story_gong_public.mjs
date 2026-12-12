import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, fleck, grain } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'gong_public', glyph: '公', pinyin: 'gōng', rank: 115, board: 'stone',
  groups: '1122',
  compare: '八公',
  colors: ['#271c31', '#f5c967', '#fff0c8', '#cc5038'],
  title: '公平分桂花糕', subtitle: '两只盘子，怎样才一样重？',
  note: '铜秤演示公平。“公”的古字形有多种解释。',
  open: '两块桂花糕，一样大，也一样重。',
  acts: [
    ['左盘', '放在左盘', '左盘重了，沉下去了。', [-150,-87,-150,70]],
    ['右盘', '右盘也放一块', '一人一块，一样重，这样分很公平。', [150,-92,150,70]],
  ],
  history: '甲骨文的“公”，上面像个八，下面有个圈。',
  structure: '今天写“公”，上面两笔分开，下面写“厶”。',
  write: '第三笔是撇折，转弯时别抬笔。',
  words: ['公平：两个人公平地分糕。', '公用：这把秤是公用的。', '公园：我们去公园赏桂花。'],
  end: '香气飘开，大家都闻到了。', again: '点一点，让秤轻轻摆动',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-150,-87,-225,68],[35,26,26,44,9,60]], [[150,-87,225,68],[49,11,68,37,90,53]],
      [[0,41,-94,145,82,145],[44,49,28,79,68,75]], [[0,41,94,145],[58,62,74,84]],
    ],
    paint(pen) {
      const {g,a,b,tall,t,line,box,oval,glow,path,pulse}=pen;
      const top=tall?-375:-256;
      glow(0,-2,555,'#6c4555',.98);
      for(let i=-14;i<=14;i++){
        box(i*72-6,top,12,794,'#4a2b37');
        line([i*72,top+36,i*72+36,top,i*72+72,top+36],'#a7783c',5);
      }
      box(-1200,145,2400,1100,'#321a26');
      pen.still('pastry shop',p=>{
        grain(p,-1200,145,2400,561,false,373);
        for(const side of [-1,1]){
          p.box(457*side-181,top,362,145-top,'#361f21');
          for(let j=-1;j<=1;j++){
            const y=j*112;
            p.box(457*side-185,y+21,370,16,'#9c5630');
            for(let i=-1;i<2;i++){
              const x=457*side+109*i;
              p.box(x-43,y-31,86,52,'#783826',4,'#c8844d');
              p.oval(x,y-33,43,13,'#995332',0,'#c8844d');
              p.oval(x,y-7,13,13,'#d99644');
            }
          }
        }
        for(let j=0;j<89;j++){
          const x=410*Math.sin(j*47), y=173+175*fleck(j);
          p.oval(x,y,4,2,'#d3933f',j);
          p.oval(x+3,y-4,3,2,'#ffe49f',j+.6);
        }
      });
      shade(pen,12,166,185,26);
      line([0,top,0,122],'#a7783c',17);
      line([0,41,-94,145,94,145,0,41],'#f5c967',11);
      box(-113,141,226,21,'#a7783c',6,'#f6d492',3);
      const slope=41*(a-b)+30*pulse*Math.sin(t*10);
      line([-174,-87+slope,174,-87-slope],'#a7783c',12);
      oval(0,-87,18,18,'#a33d30',0,'#f5c967',5);
      for(const k of [-1,1]){
        g.save();
        shade(pen,k*150,161,88-12*k*slope/41,14,.61-k*slope*.007);
        g.translate(k*150,-87-k*slope);
        line([-75,155,0,0,75,155],'#f5c967',4);
        const p=k<0?a:b;
        g.save();
        g.translate(0,(1-p)*-112);
        box(-43,118,86,34,'#daa047',7);
        oval(0,119,43,15,'#fff0c8');
        for(let i=0;i<19;i++)oval(Math.sin(i*29)*31,119+Math.cos(i*7)*7,4,2,i%3?'#eda134':'#a33d30',i);
        g.restore();
        path('M-75 155 Q0 215 75 155Z',ramp(pen,-74,0,74,0,'#62381a','#d6a439','#ffeeb2','#896633','#deb06d'),'#f6d492',4);
        oval(0,0,10,10,'#f6d492');
        g.restore();
      }
    },
  });
}
