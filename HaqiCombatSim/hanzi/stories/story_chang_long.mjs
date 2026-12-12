// 长 · Top 109 · see docs/top109_chang_long.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'chang_long', glyph: '长', pinyin: 'zhǎng', rank: 109, board: 'bamboo',
  groups: '1122',
  compare: '長长',
  colors: ['#2c2435', '#f8ce74', '#fff1b7', '#ca5131'],
  title: '又长高了',
  subtitle: '和爷爷比一比，看看这一年长高了多少。',
  note: '古字有长发的人形。量身高是区别两种读音的故事。',
  open: '每年过年，爷爷都在门框上留一道身高线。',
  acts: [
    ['比高', '抬高木尺', '把木尺从去年的刻线往上移，我又长高了！', [161,-46,161,-106]],
    ['留线', '画条长线', '沿着木尺画一道长线，长短的长读第二声。', [56,-103,231,-103]],
  ],
  history: '有的古文字像一个留着长头发的人。',
  structure: '繁体写“長”，简体写“长”。说长大时，长读第三声。',
  write: '先撇后横，第三笔竖提，最后写捺。',
  words: [
    '长大：小朋友一年年长大。',
    '长辈：爷爷是我的长辈。',
    '长短：两条线，一条长，一条短。',
  ],
  end: '明年春天，咱们再来比一比。',
  again: '轻点门边，吹来一阵春花',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-84,-166,-143,-153,-186,-77],[70,13,54,32,44,41]],
      [[13,-107,236,-107],[10,49,91,49]],
      [[-65,-39,-65,143,-19,120],[34,13,34,85,54,72]],
      [[-131,-4,-68,27,14,49],[46,52,69,75,93,83],'#9fecda'],
    ],
    paint({still,g,tall,a,b,t,pulse,point,box,oval,path,glow,line}) {
      const y=tall?-283:-194;
      still('chang_long',pen=>{
        const {g,box,line,path,oval}=pen;
        box(-1200,-970,2400,1190,shade(g,0,-370,0,179,'#518482','#e6bd8c','#f7dba3'));
        for(const d of [-1,1])local(g,d*576,32,()=>{
          path('M-46 159Q28 -138 -76 -369Q73 -227 20 -105L176 -291Q72 -112 11 174Z','#542f30');
          for(let j=0;j<315;j++){
            const x=speck(j)*432-216,y=-220-162*speck(j+31)+62*Math.cos(x*.04);
            oval(x,y,12+18*speck(j+9),9+11*speck(j+7),['#ff9a85','#d96861','#fdb59b','#ffd1ab'][j%4],.6*Math.sin(j));
          }
          for(let i=-3;i<4;i++)box(i*86,20,19,138,'#8c4e35',4,'#db9667',3);
          box(-336,48,671,14,'#b05e39',4);
        });
        box(-355,-1000,710,990,'#562234');
        for(let i=-6;i<=6;i++){
          box(i*54-24,-1000,48,732,'#842932',9,'#bd6c43',3);
          line([i*54,-511,i*54,-261],'#e6ac6090',6);
        }
      },{distance:0.27,defocus:1.8});
      glow(0,-143,632,'#dc7e44',.59);
      box(-310,y,620,368-y,'#7e4551',4,'#ad7652',6);
      for (let j=-2;j<3;j++) for(let i=-2;i<3;i++) line([i*128,j*129,i*128+64,j*129+64,i*128,j*129+128,i*128-64,j*129+64,i*128,j*129],'#964f4a',7);
      for(const d of [-1,1]){
        box(d*245-45,y,90,189-y,shade(g,d*245-45,0,d*245+45,0,'#612527','#c88249','#8a402a'),8,'#e9be81',5);
        box(d*245-27,y+18,54,128-y,'#b53328',6,'#cd943d',4);
      }
      box(-1200,143,2400,1200,shade(g,0,143,0,387,'#ad7460','#562b33'));
      for(let i=-9;i<=9;i++){
        line([i*63,143,i*196,579],'#301b2499',3);
        if(i>0)line([-1024,150+i*i*12,1024,150+i*i*12],'#ce83679a',4);
      }
      shadow(g,-171,165,160,36);shadow(g,57-27*a,158,82+31*a,29);
      box(148,y+12,69,130-y,'#d89e55',3,'#f7d688',4);
      for(let j=-14;j<=7;j++) box(151,16*j,18+((j+16)%4===0?17:0),3,'#6b4133');
      function person(x,h,old){
        g.save();g.translate(x,139);g.scale(h,h);
        for(const d of [-1,1])box(d*22-18,-19,36,27,'#282038',9);
        path('M-54 -10 L-36 -133 H35 L54 -10Z',old?'#5eaaa2':'#d15a37','#ffe6ac',4);
        for(let i=0;i<4;i++)line([-9,-120+24*i,11,-120+24*i],'#fff2b4',4);
        path('M-52 -13L-19 -87L-31 -13M37 -13L18 -73L19 -13','#39152c49');
        for(const d of [-1,1]){
          line([22*d,-121,46*d,-63],old?'#4d918f':'#bb412e',21);
          oval(48*d,-62,11,13,'#ffcb99');
              }
        oval(0,-166,52,56,'#ffcf99');
        path('M-50 -138 Q-73 -230 -7 -226 Q45 -236 55 -172 L21 -195 Q-7 -173 -42 -178Z',old?'#f5f4eb':'#231e2f');
        for(const d of [-1,1])oval(21*d,-157,4,6,'#312535');
        for(const d of [-1,1]){
          line([d*12,-172,d*21,-175,d*30,-171],old?'#faf8db':'#672828',3);
          oval(d*33,-147,9,5,'#fc876c99');oval(21*d-1,-160,1.7,1.7,'#fff');
        }
        path('M-15 -139 Q0 -129 15 -139',null,'#a54832',4);
        if(old){
          path('M-29 -127 Q-2 -117 23 -127 L2 -71Z','#fcf2d1');
          line([45,-90,62,-76,62,0],'#eeb765',9);
          oval(53,-84,14,10,'#f5c498');
        }
        g.restore();
      }
      person(-126,1.35,true); person(64,.82+.26*a,false);
      box(152,-47,32,6,'#fce9c8');
      box(11,-58-a*59,211,12,'#fad575',3,'#694631');
      if(b) box(56,-104,175*b,6,'#fff4da');
      if(pulse) for(let i=0;i<32;i++) oval(point[0]+184*Math.sin(i)*(1-pulse),point[1]+191*(1-pulse)+64*Math.cos(i*9),6*pulse,12*pulse,'#ffb5af',i+t);
    },
  });
}
