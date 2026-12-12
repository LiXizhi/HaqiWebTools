// 十 · Top 112 · see docs/top112_shi_ten.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow, grain } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'shi_ten', glyph: '十', pinyin: 'shí', rank: 112, board: 'bamboo',
  groups: '12',
  compare: '十',
  colors: ['#2a1e26', '#f4c872', '#fdf6c9', '#c64b36'],
  title: '两排竹筹凑成十',
  subtitle: '五根红的，五根青的，一起数一数。',
  note: '这里用竹筹数数，字形的来历另有不同说法。',
  open: '木案上散着两种颜色的竹筹。',
  acts: [
    ['排红', '排齐红筹', '从左往右，排好一、二、三、四、五。', [-197,-78,197,-78], 5],
    ['添青', '添上青筹', '再添五根。六、七、八、九、十，正好两排！', [-197,77,197,77], 5],
  ],
  history: '甲骨文里，“十”可以写成一竖。有的金文在竖的中间加了点。',
  structure: '后来，竖中间的记号拉成一横，两笔交叉。',
  write: '今天写十，先写横，再写竖。',
  words: [
    '十根：两排竹筹，一共十根。',
    '十指：两只手，一共十根手指。',
    '十足：信心十足，就是很有信心。',
  ],
  end: '五加五是十，你还会怎样凑成十？',
  again: '轻点木案，数十颗亮点',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M22 13 V87 M72 13 V87 M66 50 A6 6 0 1 0 78 50 A6 6 0 1 0 66 50',
    lines: [
      [[-228,0,228,0],[9,46,91,46],'#ffca72'],
      [[0,-134,0,133],[49,9,49,92],'#aef6dc'],
    ],
    paint({still,g,tall,t,a,b,pulse,point,glow,line,box,oval}) {
      still('shi_ten',pen=>{
        const {g,box,line,path,oval}=pen;
        box(-1200,-960,2400,1920,shade(g,-603,-425,451,328,'#3f1d23','#b17646','#743f2b','#3e1e20'));
        g.save();g.rotate(Math.PI/2);
        grain(pen,-990,-1010,1980,2020,1260,'#fac87532','#30111e4c');
        g.restore();
        local(g,tall?0:-512,tall?-382:-102,()=>{
          shadow(g,4,27,255,171);box(-187,-111,374,225,'#511f18',11,'#eaaa60',5);
          box(-167,-96,334,192,'#221728',6);
          for(let i=-4;i<=4;i++){
            const x=i*36;
            line([x,-94,x,94],'#ffd892',5);
            for(let j=-2;j<=4;j++){
              const y=j<0?-30+j*24:10+18*j;
              oval(x,y,16,9,shade(g,x-15,y-9,x+15,y+8,'#713222','#ffb45f','#662723'),0,'#edb65c',1);
            }
          }
          box(-172,-28,344,12,'#975233');
        },-.19);
        local(g,tall?76:512,tall?442:74,()=>{
          shadow(g,13,53,236,258);box(-136,-156,272,344,'#1f2331',3);
          box(-139,-171,270,348,'#efe1b5',5);
          for(let i=-5;i<=5;i++)line([22*i,-147,22*i,150],'#c7865f',1);
          for(let j=0;j<112;j++)oval(22*(j%7)-32,-139+18*Math.floor(j/7),5,2,'#46312e7a',speck(j)*4);
          box(-161,-154,20,384,'#3c201e',5);box(-159,-151,15,314,'#e2ad4e',4);
          path('M-160 -151Q-171 -174 -143 -211L-142 -151Z','#2a1a20');
        },.18);
        shadow(g,21,72,413,296);
      });
      const h=tall?234:167;
      box(-264,-h,528,h*2,'#9e6738',21,'#e9bd71',6);
      box(-242,-h+20,484,2*h-40,'#241f25',15,'#38201a',8);
      for(let i=-2;i<=2;i++)for(let j of [-1,1]){
        const v=71*j,x=89*i;
        box(x-22,v-58,44,116,'#120f1a',12,'#835134',2);
        line([x-13,v+54,x+13,v+54],'#ec9655',2);
      }
      for(let j=-35;j<=35;j++)line([-234,j*4,234,j*4],'#df95641f',1);
      line([-235,0,235,0],'#d9ab53',5);
      for(const d of [1,-1]) for(let i=0;i<5;i++){
        const p=Math.min(1,Math.max(0,(d<0?a:b)*5-i)), x=(i-2)*89;
        g.save();g.translate(x+23*Math.sin(i*31+d)*(1-p),d*(71+25*Math.sin(4*i)*(1-p)));
        g.rotate((1-p)*Math.sin(i*2+d)*.8);
        box(-10-5*p,-46-6*p,30,112,'#0d0a13',12);
        box(-16,-54,32,108,d<0?shade(g,-16,0,16,0,'#6a2120','#fa6c46','#912324'):shade(g,-16,0,16,0,'#20464c','#66dbc6','#256165'),8,'#f8c680',3);
        line([-9,-44,-9,42],'#ffecbb9f',4);
        for(const y of [-34,34]) box(-16,y,32,5,'#f3bc65');
        if(p===1) oval(0,0,6,6,'#fff6d7');g.restore();
      }
      if(pulse) for(let i=0;i<10;i++) {
        const x=point[0]+92*Math.sin(i*Math.PI/5),y=point[1]-92*Math.cos(i*Math.PI/5);
        glow(x,y,36,'#ffca64',pulse);oval(x,y,9*pulse,9*pulse,'#fff9c2');
      }
    },
  });
}
