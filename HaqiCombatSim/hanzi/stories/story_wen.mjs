// 文 · Top 148 · see docs/top148_wen.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow, grain } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'wen', glyph: '文', pinyin: 'wén', rank: 148, board: 'xuan',
  groups: '1122',
  compare: '文',
  colors: ['#35221e', '#f2ba6f', '#fff4d9', '#bc3f2b'],
  title: '陶罐上的花纹',
  subtitle: '给陶罐上的小人添一道花纹。',
  note: '古字里的人形带有纹样。这个彩陶罐是想象的作品。',
  open: '陶罐转到面前，有个小人正伸着双臂。',
  acts: [
    ['左斜', '画向左的线', '在小人的胸前，从右上画到左下。', [51,-18,-54,65]],
    ['交纹', '添一道交纹', '再从另一边斜着画过来，两条线交叉了。', [-52,-18,53,65]],
  ],
  history: '有的甲骨文“文”像一个正面站立的人，胸前有花纹。',
  structure: '今天写“文”，点和横在上，撇和捺在下面交叉。',
  write: '先点后横，撇在前，捺在后。',
  words: [
    '文字：用来记录语言的符号。',
    '作文：把今天的发现写成一篇文章。',
    '文物：古人留下的有价值的物件。',
  ],
  end: '一件小小的陶器，也能讲一个故事。',
  again: '轻点陶罐，添一朵花纹',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-15,-93,10,-70],[42,8,53,18]],
      [[-134,-35,133,-35],[16,31,82,31]],
      [[51,-18,-54,65],[55,34,40,64,13,86],'#ff9366'],
      [[-52,-18,53,65],[27,44,62,74,91,85],'#ff9366'],
    ],
    paint({still,g,tall,t,a,b,pulse,point,line,glow,oval,box,path}) {
      still('wen',pen=>{
        const {g,box,oval}=pen;
        box(-1200,-1140,2400,2240,shade(g,0,-530,0,145,'#1e1422','#81432a','#d47939','#391624'));
        for(let j=-16;j<=4;j++)for(let i=-12;i<13;i++){
          const x=88*i+44*(j%2),y=j*44;
          box(x,y,86,41,j%2?'#5b322e':'#75412e',6,'#cb805139',2);
          for(let k=0;k<3;k++)oval(x+79*speck(k+i),y+35*speck(k+j),6,2,'#2f101c29',k);
        }
        for(const d of [-1,1])local(g,d*596,0,()=>{
          box(-151,-650,304,911,'#311b20',4,'#9b542e',8);
          for(let i=-4;i<2;i++){
            box(-162,i*132,322,26,'#8a492d',4,'#a8764c',3);
            for(const x of [-67,65])local(g,x,132*i-45,()=>{
              oval(0,-1,54,46,'#ba653a');box(-24,-62,48,24,'#aa5436');
              oval(0,-61,31,9,'#532124',0,'#eb8e53',4);
              oval(0,-17,46,7,null,0,'#632626',5);
            });
          }
        });
        box(-1200,129,2400,1070,shade(g,0,137,0,364,'#8a4e34','#461d24'));
        grain(pen,-948,135,1896,498,711,'#ef9e682a','#140e2052');
      },{distance:0.17,defocus:2.3});
      glow(43,-85,613,'#d08d4e',.74);
      for(let i=0;i<3;i++)oval(0,41,386+i*47,(tall?451:303)+i*48,'transparent',0,'#834e35',26);
      for(let d of [-1,1]){
        const x=d*389;
        box(x-62,-57,124,76,'#85422b',12);
        oval(x,71,129,103,'#935534');oval(x,-61,81,18,'#52291b',0,'#bf7043',8);
      }
      shadow(g,27,176,351,63);
      oval(0,165,286,47,'#412927');oval(0,147,277,39,'#bd7445',0,'#e6ae67',6);
      const clay=g.createLinearGradient(-196,0,196,0);
      ['#994222','#efa963','#db9761','#9f472c'].forEach((c,i)=>clay.addColorStop(i/3,c));
      path('M-98 -157 L-87 -111 C-285 -89 -168 114 -71 147 Q0 158 71 147 C168 114 285 -89 87 -111 L98 -157 Z',clay,'#73321d',4);
      g.save();
      g.clip(new Path2D('M-98 -157 L-87 -111 C-285 -89 -168 114 -71 147 Q0 158 71 147 C168 114 285 -89 87 -111 L98 -157 Z'));
      for(let k=-19;k<=18;k++){
        const y=k*8;
        path('M-213 '+y+'q177 17 424 -4',null,k%2?'#ffc67842':'#64221c36',1.7);
      }
      for(let i=0;i<259;i++)oval(411*speck(i)-202,308*speck(i+8)-153,1.5,.9,i%3?'#8f2d2864':'#ffd98781',i);
      g.restore();
      oval(0,-157,105,19,'#512922',0,'#edac70',9);
      for(let j=-1;j<=1;j+=2){
        oval(j*162,-66,31,59,'transparent',j*.62,'#b55b33',13);
        line([0,53,j*53,96,j*75,93],'#412927',11);
      }
      for(let y of [-123,115,128])line([-92,y,92,y],'#452828',6);
      oval(0,-79,22,22,'#412927');
      line([0,-62,0,54],'#412927',9);
      line([-132,-35,132,-35],'#412927',12);
      if(a)line([51,-18,51-105*a,-18+83*a],'#a13b20',12);
      if(b)line([-52,-18,-52+105*b,-18+83*b],'#a13b20',12);
      if(a)line([50,-21,50-105*a,-21+83*a],'#f5744f',2.6);
      if(b)line([-52,-21,-52+105*b,-21+83*b],'#ffc478',2.1);
      if(pulse)for(let j=0;j<7;j++) oval(point[0]+24*Math.cos(.9*j),point[1]+24*Math.sin(.9*j),19*pulse,8*pulse,'#512822',j*.9);
    },
  });
}
