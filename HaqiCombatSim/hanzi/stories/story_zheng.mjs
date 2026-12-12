import { ramp, bronze, ridge, grove, spray } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top129_zheng.md
export const meta = makeMeta({
  id: 'zheng', glyph: '正', pinyin: 'zhèng', rank: 129, board: 'xuan',
  groups: '12222',
  compare: '止正',
  colors: ['#183441', '#f9bf6c', '#fff3cc', '#c34031'],
  title: '扶正小匾', subtitle: '沿着脚印去学堂。',
  note: '扶匾演的是今天的“端正”。',
  open: '学堂门上挂着一块歪歪的小匾。',
  acts: [
    ['寻路', '跟上脚印', '脚尖朝前，一步步走到门口。', [0, 147, 0, -25]],
    ['扶正', '调平小匾', '把高的一头往下移，匾就正了。', [154, -116, 154, -72]],
  ],
  history: '甲骨文的“正”里有像脚的止。一种解释是朝目标走去。',
  structure: '今天写正，一横下面是止。',
  write: '先写上横，再写中竖，最后一横要稳。',
  words: [
    '端正：匾挂得不偏不歪。',
    '改正：发现错字就改过来。',
    '正月：农历第一个月，这里读 zhēng。',
  ],
  end: '坐正身子，开卷读书。', again: '轻点检查匾额是否水平',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-153,-114,153,-114],[24,19,76,19]],
      [[0,-63,0,59],[50,19,50,87],'#a8ede2'],
      [[0,-4,112,-4],[50,49,78,49],'#a8ede2'],
      [[-211,-17,-211,74],[27,47,27,87],'#a8ede2'],
      [[-232,100,232,100],[11,87,90,87],'#a8ede2'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const roof=tall?-362:-222;
      still('school-court',pen=>{
        const {g,box,line,path,oval,glow}=pen;
        box(-1230,-1240,2460,2480,ramp(g,0,-497,0,124,'#456578','#c6dbd1','#d5af6c'));
        ridge(pen,-1120,-104,2280,243,'#42605f',7);
        for(let d of [-1,1]){
          g.save();g.scale(d,1);
          grove(pen,680,-13,465,'#365247','#608052',12+d);
          grove(pen,465,-43,311,'#476341','#a1a462',4-d);
          box(295,-102,880,231,ramp(g,0,-102,0,65,'#735947','#f8deaf','#c6b791'));
          for(let j=0;j<30;j++)box(315+31*j,-125,30,29,'#344349',4,'#687572',2);
          g.restore();
        }
        glow(0,-61,498,'#cfa557',.8);
        box(-1400,63,2800,1200,'#254758');
        for(const d of [-1,1]){
          g.save();g.scale(d,1);
          box(0,roof,154,288-roof-216,ramp(g,0,roof,0,64,'#29141c','#693529','#954937'),0,'#46221c',7);
          for(let i=0;i<4;i++)box(12+i*32,-38,23,46,'#e8d9ae',2);
          oval(31,26,14,14,'#502426',0,'#f9bf6c',4);
          box(181,roof,59,67-roof,ramp(g,181,0,240,0,'#5f251f','#d67542','#9d3725','#421b1a'),10,'#6f3628',6);
          line([193,roof,193,55],'#b3542a',10);
          for(let i=0;i<4;i++)box(246+i*42,roof,38,71-roof,'#e8d9ae',0,'#703426',5);
          path(`M0 ${roof-89}Q237 ${roof+62} 475 ${roof-63}l-62 73H0Z`,'#254758','#61938f',8);
          for(let i=0;i<18;i++){
            const x=10+i*23,v=(475-x)/475;
            const y=roof-89*v*v+124*v*(1-v)-63*(1-v)*(1-v);
            line([x,y+4,x-5,roof+9],'#142933',8);
            line([x-4,y+2,x-8,roof+5],'#92aba2',2.1);
            oval(x-6,roof+11,10,8,'#20383e',0,'#6e807c',2);
            oval(x-6,roof+11,4,4,'#607679');
          }
          box(5,roof+22,392,16,'#391d1d');
          for(let i=0;i<7;i++)box(11+i*57,roof+28,35,26,'#783728',2,'#bf753c',2);
          for(let i=0;i<4;i++){
            box(258+i*42,roof+51,13,18-roof,'#834429');
            for(let j=roof+63;j<41;j+=25)line([247+i*42,j,287+i*42,j],'#6f3524',3);
          }
          g.restore();
        }
        for(let i=0;i<12;i++){
          const w=246+34*i;
          box(-w,63+i*41,2*w,41,ramp(g,0,65+i*41,0,102+i*41,'#a7a99b','#76837e','#515f63','#46555b'),0,'#364654',4);
          line([-w,65+i*41,w,65+i*41],'#b8b197',6);
        }
        for(let i=0;i<12;i++){
          const w=246+34*i,y=63+i*41;
          for(let j=-2;j<=2;j++)line([j*174+i%2*47,y,j*174+i%2*47,y+38],'#4a4f4c86',2);
          for(let d of [-1,1]){
            const u=d*(w+6);
            spray(pen,u-27*d,y+24,111+i*5,-d*.55,'#162a3345','#22392a28');
            spray(pen,u,y+16,110+i*5,d*.56,'#2a4b41','#89a35b');
            spray(pen,u+53*d,y+26,90,d*.16,'#425f45','#abbe63');
          }
        }
      });
      for(let i=0;i<6;i++)if(i<a*6) {
        const x=i%2?15:-15,y=183-i*27;
        oval(x,y,7,12,'#fed07b');oval(x,y-13,10,7,'#fed07b');
      }
      g.save();g.translate(0,-92);g.rotate(-.27*(1-b));
      box(-155,-29,334,83,'#311519bf',5);
      box(-165,-40,330,80,'#5f2a1a',4,bronze(g,-110+241*b,0,108),6);
      box(-150,-29,300,58,ramp(g,-120,-25,83,41,'#1c3430','#2f5a52','#142c30'),3,'#d59a47',4);
      glow(-142+275*b,-34,44,'#ffe7a3',.76);
      for(const d of [-1,1]){
        g.save();g.scale(d,1);
        path('M1 16V-11Q18 -23 41 -14V14Q21 5 1 16Z','#e8d9ae','#cfa557',2);
        line([66,0,82,-11,97,0,82,11,66,0,131,0],'#cfa557',4);
        g.restore();
      }
      g.restore();
      if(pulse){
        line([-252,-49,252,-49],'#ffd987',pulse*5);
        glow(162,-49,89,'#fff8df',pulse);
      }
    },
  });
}
