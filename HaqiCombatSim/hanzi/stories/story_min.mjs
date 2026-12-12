// 民 · Top 113 · see docs/top113_min.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'min', glyph: '民', pinyin: 'mín', rank: 113, board: 'stone',
  groups: '11112',
  compare: '民',
  colors: ['#111e39', '#ffd891', '#fff2c5', '#d65635'],
  title: '小镇万家灯',
  subtitle: '沿着石桥走，看居民点亮两岸。',
  note: '古代铭文里“民”已有百姓的意思。水镇是想象的场景。',
  open: '天色晚了，桥头的街坊们陆续回了家。',
  acts: [
    ['亮窗', '点亮人家', '从桥左边开始，让一扇扇窗子亮起来。', [-218,-44,218,-44], 4],
    ['映河', '照亮河面', '把灯影往水面一引，两岸的光连在一起了。', [0,26,0,160], 2],
  ],
  history: '周代青铜器的铭文里，“民”已经可以指百姓。',
  structure: '今天的“民”有五笔，最后一笔斜着落下，再向上钩。',
  write: '先写横折和横，第三笔竖提，收笔别忘斜钩。',
  words: [
    '居民：住在小镇上的人。',
    '民居：人们住的房子。',
    '民歌：家乡人一代代传唱的歌。',
  ],
  end: '灯火里有千家万户，也有你和我。',
  again: '点点河面，放一盏莲花灯',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-217,-103,-62,-103,-62,-45],[23,17,66,17,62,33]],
      [[-211,-47,-69,-47],[23,34,64,34]],
      [[-202,-109,-202,39,-119,8],[22,15,22,83,44,68]],
      [[-145,12,136,12],[23,52,79,49],'#ffcc75'],
      [[-34,-42,8,11,88,56,187,63,192,32],[45,35,52,57,68,75,86,84,92,70],'#ffcc75'],
    ],
    paint({still,g,tall,a,b,t,pulse,point,glow,line,box,oval,path}) {
      const y=tall?-243:-169;
      glow(79,y,522,'#516b98',.83);oval(79,y,49,49,'#ffe4ac');
      still('min',pen=>{
        const {g,box,line,path,oval}=pen;
        ridge(g,-109,52,2,120,.11,shade(g,0,-194,0,-34,'#364c74','#a2978a'));
        ridge(g,-69,53,3,79,.12,'#30466b');
        for(let j=-1;j<=1;j++){
          const x=j===0?-12:j*406;
          local(g,x,6,()=>{
            for(let i=0;i<7;i++)local(g,0,-i*31,()=>{
              box(-41,-34,82,48,'#23273d');
              for(let k=-2;k<=2;k++)box(13*k-5,-28,8,19,'#fdbd6d');
              path('M-73 -43Q-37 -38 0 -73Q38 -38 73 -43L48 -31H-48Z','#1d273b','#89645a',2);
            },0,1.1-i*.107);
            line([0,-211,0,-259],'#20263e',4);oval(0,-232,5,5,'#ecd494');
          },0,j?1:.71);
        }
        box(-1200,46,2400,1130,shade(g,0,46,0,395,'#375372','#152c47','#0c192f'));
        for(let i=0;i<295;i++)oval(74+111*(speck(i)-.5),69+328*speck(i+13),5+24*speck(i+3),1.5,'#f6d69f59');
      },{distance:0.08,defocus:1.6});
      for(let i=-5;i<=5;i++) {
        if(i===0)continue;
        const x=140*i,y=-48-38*Math.abs(Math.sin(2*i));
        const step = i < -1 ? 0 : i < 0 ? 1 : i === 1 ? 2 : 3;
        const light = Math.min(1, Math.max(0, a * 4 - step));
        g.save();g.translate(x,y);
        box(-65,-23,130,83-y,shade(g,0,-22,0,73-y,'#5b7186','#afafa5','#424758'));
        for(let i=0;i<3;i++)for(let j=-2;j<=2;j++)box(j*24-9,70-y-i*11,22,9,'#263747',1);
        box(-64,-3,128,9,'#423442');
        path('M-86 -14 Q-22 -29 -9 -59 H9 Q24 -30 86 -14 L61 -3 H-60Z','#142033','#50707a',5);
        for(let j=-1;j<=1;j++){
          box(j*39-15,9,30,52,'#392b2e');
          for(let k=0;k<6;k++) box(j*39-11+13*(k%2),13+15*Math.floor(k/2),9,12,light>.47?'#ffd891':'#19334b');
        }
        for(let j=-6;j<=6;j++)line([j*3,-53,j*12,-14],'#acbcb269',1);
        glow(0,27,85,'#ed894e',light*.63);
        g.restore();
        for(let j=0;j<21;j++){
          const v=74+j*(tall?17:11);
          oval(x+13*Math.cos(j+t*2),v,26+21*Math.sin(j*8+t),3,light*b>(j%9)/10?'#efb363b5':'#385670');
        }
      }
      for(let i=-2;i<=2;i++)oval(i*79,79,72,16,'#0c1428a9');
      path('M-201 72 Q-174 -48 0 -50 Q174 -48 201 72 H142 Q93 -23 51 72 H43 Q0 -32 -43 72 H-51 Q-93 -23 -142 72Z','#3f5662','#aab3ab',6);
      for(let i=-4;i<=4;i++) {
        const v=-50+6*i*i;
        line([i*40,v+4,i*38,19+2*i*i],'#18293c9e',3);
        if(i<4)line([i*40,v-13,i*40+40,-63+6*(i+1)*(i+1)],'#e8bc7a',4);
        box(i*40-4,v-25,8,34,'#dfd2b7');
        glow(i*40,v-24,42,'#ffc26d',a);oval(i*40,v-24,6,9,'#ed894e');
      }
      if(pulse) {
        const x=point[0]+49*(1-pulse),y=point[1];
        glow(x,y,115,'#ffbd4e',pulse);
        for(let j=-2;j<3;j++) oval(x+j*11,y,10*pulse,21*pulse,j===0?'#fff9ae':'#ff8e7a',.48*j);
        oval(x,y+13,42*pulse,6*pulse,'#f1ce87');
      }
    },
  });
}
