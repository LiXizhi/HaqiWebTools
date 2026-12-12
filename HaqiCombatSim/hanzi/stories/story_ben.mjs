// 本 · Top 92 · see docs/top092_ben.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, speck, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'ben', glyph: '本', pinyin: 'běn', rank: 92, board: 'bamboo',
  groups: '11112',
  compare: '木本',
  colors: ['#18352d', '#ffdf91', '#fff7ca', '#c65531'],
  title: '松树脚下的一横',
  subtitle: '掀开土层，找找老松的根在哪里。',
  note: '木下的短横指明根的位置。松树是观察的例子。',
  open: '老松站得稳稳的，地下藏着什么？',
  acts: [
    ['探根', '揭开土层', '往下拉，看看树根是怎样向四周伸开的。', [0,47,0,170]],
    ['标记', '标出根部', '在树干下方，轻轻画一道短横。', [-83,92,85,92]],
  ],
  history: '《说文》讲，“木”的下方加一横，指出树根的位置。',
  structure: '树根是树的“本”。多了这个记号，“木”就变成了“本”。',
  write: '先写木，最后的短横穿过竖，竖下还要留一点。',
  words: [
    '根本：树有根，做事也要有基础。',
    '本来：这棵老松本来也是小苗。',
    '本领：松鼠有爬树的本领。',
  ],
  end: '枝条迎着风，根稳稳地抓着泥土。',
  again: '点点枝头，吹落几束松针',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M50 8 V91 M19 14 Q50 57 81 14 M50 53 L16 82 M50 53 L84 82 M32 73 H68',
    lines: [
      [[-169,-67,-35,-42,158,-68],[20,32,80,32]],
      [[-3,-163,8,-45,0,135],[49,8,49,93]],
      [[1,-43,-53,47,-170,123],[48,34,32,57,7,79]],
      [[5,-41,65,62,178,124],[52,34,70,57,93,76]],
      [[-83,92,85,92],[32,71,68,71],'#ffc052'],
    ],
    paint({still,g,tall,t,a,b,pulse,point,glow,line,path,oval,box}) {
      const y=tall?-247:-163;
      still('ben',pen=>{
        const {g,box,line,oval}=pen;
        box(-1200,-1100,2400,1210,shade(g,0,-492,0,14,'#265f63','#9ab691','#f9d795'));
        ridge(g,-106,76,4,166,.13,'#577666');
        ridge(g,-61,58,1,85,.13,'#456d56');
        for(let i=-22;i<=22;i++){
          const x=i*46,y=-73-134*speck(i);
          line([x,50,x+12,y],'#365641',5);
          for(let j=0;j<6;j++)oval(x+9+17*Math.sin(i+j),y+j*13,19+j*4,9+j*2,'#375338c7',-.11*j);
        }
        box(-991,-154,1982,214,shade(g,0,-154,0,60,'#fffbd900','#ecd78b55','#a6af75'));
      },{distance:0.23,defocus:1.6});
      glow(-151,y,615,'#d4af77',.81);oval(-159,y,65,65,'#ffe5a2');
      for(let i=-5;i<=5;i++){
        const x=i*192;
        path('M'+(x-214)+' 66 q197 '+(-102+39*Math.sin(i))+' 438 0Z','#33563c');
      }
      box(-1300,42,2600,1100,'#45291e');
      for(let i=0;i<175;i++) oval(i*191%1482-730,67+i*73%508,9+i%16,5,i%2?'#73422a':'#301f17');
      for(const dir of [-1,1]){
        for(let j=0;j<5;j++){
          const x=dir*(67+j*36),y=121+32*Math.sin(j*1.7);
          line([0,23,x*.36,74,x,y,x+dir*57,y+17],'#a46234',15-j);
          for(let k=0;k<4;k++){
            const u=x*.72+dir*k*12;
            line([u,y-7,u+dir*9,y+15,u+dir*21,y+17+k*5,u+dir*28,y+38+k*4],'#edb579',2);
          }
          line([x*.8,y-6,x*.96,y+25,x+dir*31,y+43],'#d79a64',5);
        }
      }
      path('M-31 53 Q20 -24 -34 -95 L-4 -183 L7 -116 Q53 -64 16 14 L49 61 Z','#a46234','#e0a562',5);
      path('M-13 43Q17 -21 -10 -88M-23 34Q0 -11 -18 -69M15 -38Q6 -75 -14 -102L-9 -135',null,'#59351f',5);
      path('M1 0Q22 -46 -7 -79',null,'#ffd08c',3);
      for(let i=-2;i<3;i++){
        const x=83*i,y=-52-24*(2-Math.abs(i))-59*(i===0);
        line([0,-24,x*.75,y+23,x,y],'#845132',11);
        for(let j=-2;j<=2;j++){
          const u=x+22*j,v=y-9*Math.cos(j)+3*Math.sin(t+i);
          oval(u,v,48,24,'#365e32',-.07*j);
          oval(u,v-13,44,17,'#6e8e49',-.06*j);
          for(let k=-3;k<=3;k++)line([u,v-12,u+12*k,v-21-12*Math.cos(k)],'#a1b9619f',1.8);
          line([u-21,v-11,u+8,v-17,u+23,v-14],'#a5bc61',4);
        }
      }
      const h=46+a*(tall?230:144);
      box(-1300,h,2600,1200,'#78402a');
      for(let j=0;j<12;j++){
        line([-1000,h+29*j,1000,h+29*j],j%2?'#975330':'#884728',10);
        for(let i=-16;i<=16;i++) oval(i*45,h+j*35+7,17,7,'#613420',j+i);
      }
      box(-1000,h,2000,78,shade(g,0,h,0,h+72,'#211917','#40251b92','#d2853800'));
      for(let i=0;i<122;i++){
        const u=1599*speck(i)-799;
        oval(u,h+21*speck(i+6),5+18*speck(i+8),4+5*speck(i+1),i%3?'#492e20':'#987048',i);
      }
      if(b) {
        line([-83,92,-83+168*b,92],'#ffc052',13);glow(-83+168*b,92,64,'#fffeb2',.83);
      }
      if(pulse) for(let i=0;i<14;i++) oval(point[0]+75*Math.cos(i)+93*(1-pulse),point[1]+198*(1-pulse)+25*Math.sin(i),22*pulse,2,'#d9d78a',i+t);
    },
  });
}
