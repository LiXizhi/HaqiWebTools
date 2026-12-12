import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, fleck, ridge, eaves, gleam, flagstones } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'dan_but', glyph: '但', pinyin: 'dàn', rank: 95, board: 'silk',
  groups: '1122222',
  compare: '旦但',
  colors: ['#171d38', '#f9cb79', '#fff1cf', '#df5239'],
  title: '下雨了，但是……', subtitle: '还能去赶集吗？',
  note: '“旦”提示读音。雨中撑伞是转折的例子。',
  open: '刚要出门，雨点就落下来了。',
  acts: [
    ['撑伞', '往上撑伞', '下雨了，但是我带了油纸伞。', [-120,-19,-120,-132]],
    ['拨云', '拨开乌云', '雨还没停，但是太阳出来了！', [100,-85,250,-135]],
  ],
  history: '金文里的“但”有人旁，“旦”提示读音。',
  structure: '人旁在左，“旦”在右。说“但是”，话就转了个弯。',
  write: '先写单人旁，右边的日下面再添一横。',
  words: ['但是：路远，但是不累。', '不但：伞不但挡雨，还能遮阳。', '但愿：但愿一路天晴。'],
  end: '你也试试，用“但是”把故事接下去。', again: '点一点，让雨珠跳起来',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-121,-29,-172,74],[34,9,27,28,9,51]], [[-113,-40,-113,122],[26,32,26,85]],
      [[63,-46,63,50],[46,24,46,55]], [[63,-46,159,-46,159,50],[46,24,77,24,77,55]],
      [[63,2,159,2],[46,39,77,39]], [[63,50,159,50],[46,55,77,55]],
      [[17,77,205,77],[35,72,93,72]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,line,glow,oval,box,path,point,pulse}=pen;
      const grad=g.createLinearGradient(0,-245,0,112);
      grad.addColorStop(0,'#171d38');
      grad.addColorStop(1,b>.55?'#eeb582':'#3c6587');
      box(-1700,-1400,3400,1477,grad);
      pen.still('quay',p=>{
        ridge(p,82,225,8,'#263e5777');
        for(let i=-11;i<11;i++){
          const x=i*98;
          if(Math.abs(x-100)<123)continue;
          eaves(p,x,77,.58+fleck(i)*.57,'#222738','#5f6879','#e39c6d');
        }
      },{distance:0.18,defocus:1.8});
      box(-1700,77,3400,1350,ramp(pen,0,77,0,232,'#383754','#668ca2','#25293e'));
      gleam(pen,111,79,t,68*b,'#ffe095');
      for(let i=0;i<45;i++){
        const x=(i*67)%535-119+8*Math.sin(i+t);
        line([x,83+i*6,x+55,83+i*6],i%4?'#9ecee13c':'#f9cb7983',4);
      }
      glow(111,2,177,'#f9cb79',b);
      oval(111,2,48*b,48*b,'#ffd884');
      g.save();
      g.translate(-185+228*b,-123-b*(tall?268:187));
      path('M-1700 -1200H1700V0Q1040 70 803 24Q702 79 602 26Q531 58 461 44Q360 79 214 34Q126 88 22 37Q-89 68 -198 56Q-698 82 -1700 21Z',ramp(pen,0,-613,0,87,'#0d1226','#242e4b','#4a5067','#92848b'));
      for(let i=-6;i<12;i++){
        const u=i*131+17*Math.cos(.24*t+i),v=21*Math.cos(39*i);
        oval(u,v,194,42,'#a7b9cd13');
        oval(u+101,v-63,233,41,'#00082614');
      }
      g.restore();
      for(let i=0;i<140;i++){
        const x=(i*173%1589)-800;
        const y=(i*217+t*533)%1200-680;
        line([x,y,x-5,y+23],'#9ecee171',2);
      }
      path('M-1150 98 Q-235 56 -10 143 T1100 200 V1350H-1150Z','#242434');
      flagstones(pen,213,687);
      shade(pen,-124,123,90+71*a,23);
      for(let j=0;j<25;j++){
        const u=(t*1.1+j*.33)%1;
        oval(fleck(j)*1176-569,199+173*fleck(j+55),u*34,u*8,null,0,'#a2ccdc81',2.4*(1-u));
      }
      line([-139,63,-147,115,-161,115],'#171d38',16);
      line([-113,65,-101,119,-87,119],'#171d38',16);
      path('M-147 -24 Q-161 -9 -177 81 L-75 74 L-98 -27 Z','#368f97','#9ecee1',4);
      oval(-123,-52,34,36,'#ffd3a3');
      path('M-161 -48 Q-158 -117 -91 -78 Q-111 -71 -132 -59 L-144 -35Z','#242434');
      oval(-106,-51,4,5,'#242434');
      line([-76,45,-76,-30-139*a],'#cc9348',6);
      line([-119,-2,-113,22,-76,11],'#9ecee1',18);
      g.save();
      g.translate(-76,-24-137*a);
      g.scale(.12+.88*a,1.37-a*.37);
      path('M-157 67 Q0 -71 157 67 Q0 44 -157 67 Z',ramp(pen,-145,0,150,36,'#761727','#e64832','#f99235'),'#f9cb79',4);
      for(let k=-3;k<=3;k++) line([0,0,44*k,56+k*k],'#f9cb79',2);
      for(let j=0;j<11;j++){
        const u=(t*1.7+j*.38)%1;
        oval((j%2?1:-1)*(149+12*u),62+61*u,3*a,6*a,'#bde1f7ab');
      }
      g.restore();
      if(pulse)for(let j=-3;j<=3;j++)oval(point[0]+j*31*(1-pulse),point[1]-(87+j*9)*Math.sin(pulse*Math.PI),6*pulse,10*pulse,'#9ecee1',j*.2);
    },
  });
}
