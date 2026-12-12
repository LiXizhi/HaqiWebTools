import { ramp, shade, grain } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top074_mian.md
export const meta = makeMeta({
  id: 'mian', glyph: '面', pinyin: 'miàn', rank: 74, board: 'silk',
  groups: '112233332',
  compare: '面',
  colors: ['#200e1c', '#f5b970', '#fff7dc', '#b82e29'],
  title: '戏台上的一张脸', subtitle: '画脸谱，找眼睛。',
  note: '戏曲脸谱是今天的例子。',
  open: '帷幕打开了，脸谱还缺两笔颜色。',
  acts: [
    ['敷色', '抹上朱红', '从脸颊往上抹，左右两边一样红。', [-120, 57, -24, -98]],
    ['描眉', '勾出眉眼', '再添几道墨线，眉眼多神气！', [-63, 0, 63, 0]],
  ],
  history: '甲骨文的“面”，脸的轮廓里画着眼睛。',
  structure: '外圈变方了，中间还能找到“目”。',
  write: '先写一横一撇，最后一横封底。',
  words: [
    '面孔：一张熟悉的脸。',
    '见面：朋友们碰头了。',
    '正面：脸朝着观众这一面。',
  ],
  end: '锣鼓一响，轮到你登台了！', again: '点一点让脸谱眨眼',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M50 8 Q89 7 88 49 Q87 84 50 94 Q13 84 12 49 Q11 7 50 8Z M23 49 Q50 22 77 49 Q50 73 23 49 Z M42 48 A8 8 0 1 1 58 48 A8 8 0 1 1 42 48Z',
    lines: [
      [[-78,-118,0,-138,78,-118],[27,13,46,10,75,13]], [[0,-118,-17,-66],[48,10,39,26]],
      [[-102,-87,-129,-3,-93,97,-29,153],[24,27,14,43,14,70,24,86]],
      [[-102,-87,1,-135,102,-87,129,-3,93,97,29,153],[24,27,50,21,76,27,86,44,86,70,76,86]],
      [[-94,-17,-62,1,-28,-2],[50,29,38,42,35,56,38,70,50,82],'#ffaf7b'],
      [[-95,-17,-46,-28,-28,-2],[50,29,62,42,65,56,62,70,50,82],'#ffaf7b'],
      [[-75,-17,-59,-21,-47,-17],[39,48,61,48],'#ffaf7b'],
      [[-73,-9,-60,-5,-47,-9],[39,63,61,63],'#ffaf7b'],
      [[-82,108,-30,152,25,152,82,108],[24,86,50,91,76,86]],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const dist=tall?223:376;
      still('opera',pen=>{
        const {g,glow,oval,box,path,line}=pen;
        const floor=tall?286:187;
        box(-1200,floor,2400,1100,ramp(g,0,floor,0,floor+426,'#80412d','#311a1f'));
        grain(g,-790,floor,1580,430,370);
        for(let i=-8;i<=8;i++)line([52*i,floor,221*i,floor+806],'#371918',4);
        for(let i=-7;i<=7;i++){
          const x=i*61,y=tall?-396:-262;
          line([x,y,x+41,y,x+41,y+31,x+12,y+31,x+12,y+15,x+27,y+15],'#e7ac47',5);
        }
        path('M-414 -732L194 231H-229Z','#ffe6ad18');
        glow(0,-97,513,'#e79d47',.62);
        for(const d of [-1,1]){
          g.save();g.scale(d,1);g.translate(dist,0);
          for(let i=15;i>=0;i--){
            g.save();g.translate(i*51,0);
            path('M-280 -1200 Q-169 -340 39 43 Q-130 360 -74 1200 H377 V-1200Z',ramp(g,-118,0,79,0,'#280a1c','#ab2941','#6d1833','#230817'),'#ef7a554a',3);
            g.restore();
          }
          line([0,4,69,43,187,46,420,-18],'#e7c15e',9);
          line([47,40,26,130],'#e7c15e',4);
          for(let i=-3;i<=3;i++) line([26+i*2,130,22+i*6,210],'#de7c42',4);
          oval(26,130,15,15,'#e7c15e');g.restore();
        }
      });
      shade(g,0,tall?278:216,187,37,.71);
      g.save();g.scale(tall?1.22:1,tall?1.22:1);
      g.rotate(.027*Math.sin(1.4*t));
      const face='M0 -147 C-172 -147 -152 37 -81 116 Q0 205 81 116 C152 37 172 -147 0 -147Z';
      path(face,'#fff7dc','#e7c15e',6);
      g.save();g.beginPath();g.rect(-150,165-325*a,300,330);g.clip();
      path(face,'#e6462a','#e7c15e',6);
      path('M0 -132 Q-55 -72 0 -32 Q55 -72 0 -132','#fff7dc');
      path('M0 -116 Q-28 -80 0 -57 Q28 -80 0 -116','#171a24');
      g.restore();
      for(const d of [-1,1]){
        g.save(); g.scale(d,1);
        path('M9 1 Q45 -77 116 -59 Q98 -2 94 30 Q41 2 11 39 Z','#fff7dc');
        path('M25 84 Q84 76 82 36 Q44 31 34 63 Q78 49 25 84','#fff7dc');
        g.globalAlpha*=b;
        path('M9 -6 Q22 -63 116 -73 Q104 -51 68 -46 Q38 -43 9 -6','#171a24');
        const blink=d<0?1-.98*Math.pow(Math.sin(pulse*Math.PI*2),8):1;
        g.translate(59,-10);g.scale(1,blink);
        path('M-42 9 Q-7 -43 46 -23 Q20 27 -42 9Z','#171a24');
        oval(0,0,25,12,'#fff7dc',-.25);oval(0,0,13,14,'#171a24');oval(4,-6,4,4,'white');
        g.restore();
      }
      path(face,ramp(g,-131,-12-59*a,118,48+17*a,'#321326bd','#fff9c31b','#ffe6bb50','#64152729','#210f22b8'));
      for(const d of [-1,1]){
        oval(d*74,38,23,7,'#fff6d85e',d*-.7);
        shade(g,d*55,-4,52,27,b*.32);
      }
      path('M-4 -13Q-39 67 3 57Q20 57 18 45L3 11Z','#6a172834');
      path('M-6 -9Q-18 23 -13 43',null,'#fff9ce82',5);
      path('M-36 94 Q0 86 36 94 Q0 122 -36 94','#171a24');
      g.restore();
    },
  });
}
