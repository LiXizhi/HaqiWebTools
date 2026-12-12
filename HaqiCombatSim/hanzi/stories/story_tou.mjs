// 头 · Top 147 · see docs/top147_tou.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'tou', glyph: '头', pinyin: 'tóu', rank: 147, board: 'silk',
  groups: '11222',
  compare: '頭头',
  colors: ['#2a2036', '#ffcc75', '#fff3bf', '#c44424'],
  title: '小狮子抬头啦',
  subtitle: '叫醒舞狮的狮头，让它向大家拜年。',
  note: '舞狮讲的是头部，额头花饰只用来记笔画。',
  open: '锣鼓要响了，小狮子还低着头打盹。',
  acts: [
    ['醒狮', '睁开狮眼', '从左到右，唤醒两只圆溜溜的大眼睛。', [-84,42,84,42], 2],
    ['抬头', '举起狮头', '往上举，狮头抬起来，胡须也跟着晃起来。', [0,106,0,-70]],
  ],
  history: '繁体“頭”的右边是“頁”，与头部有关。左边的“豆”提示古时的读音。',
  structure: '简体“头”有五笔，左上两点，下面一横一撇一点。',
  write: '两点上下错开，撇从横的上面起笔。',
  words: [
    '头顶：狮子头顶有一面小圆镜。',
    '点头：上下动一动头，向大家问好。',
    '带头：小狮子走在队伍最前面。',
  ],
  end: '抬头迎春，给你拜年！',
  again: '轻点狮头，向你点头',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-118,-112,-56,-89],[31,15,43,26]],
      [[-134,-72,-72,-46],[26,34,39,45]],
      [[-179,-6,179,-6],[8,57,92,57]],
      [[0,-141,0,37,-114,128],[52,11,51,54,41,74,18,89],'#91efef'],
      [[26,46,117,125],[60,64,83,88],'#91efef'],
    ],
    paint({still,g,a,b,pulse,t,tall,line,box,oval,glow,path}) {
      still('tou',pen=>{
        const {g,box,line,path,oval,glow}=pen;
        box(-1200,-1060,2400,2180,shade(g,0,-488,0,301,'#441934','#de5930','#ffac41','#6f2024'));
        const v=tall?-308:-208;
        for(const x of [-460,0,460])local(g,x,v,()=>{
          box(-155,-42,310,348,'#82252a');
          for(let j=-3;j<=3;j++){
            box(41*j-15,-29,30,164,'#3e1727',4);
            for(let i=0;i<5;i++)box(41*j-10,-18+i*24,20,19,'#fc9246',2);
          }
          path('M-246 -78Q-169 -68 -66 -153H66Q169 -68 249 -78L160 -32H-161Z','#311728','#ea9a4c',7);
          for(let i=-14;i<=14;i++)line([i*5,-146,i*14,-51],'#a85b41',4);
        });
        for(let i=-12;i<=12;i++){
          const x=i*68,y=v+104-67*Math.cos(i*.53);
          line([x,-868,x,y+61],'#ffbe63',3);glow(x,y,107,'#ff8631',.8);
          oval(x,y,30,43,'#e33022',0,'#ffbf56',4);
          oval(x,y,14,42,'#ff7750',0,'#ffc059',2);
          box(x-16,y+38,32,9,'#65211d');
        }
        box(-1200,142,2400,1030,shade(g,0,146,0,401,'#a64229','#540f29','#311626'));
        for(let j=0;j<312;j++)oval(1650*speck(j)-825,147+472*speck(j+9),4,10,j%3?'#dc382a':'#ffa439',j);
      },{distance:0.26,defocus:2.2});
      glow(3,-28,545,'#ec6b31',.72);
      for(let d of [-1,1]){
        const x=d*(tall?220:342),y=tall?-283:-192;
        box(x,y,9,1100,'#dba55a');
        box(x-51,y-13,111,256,'#a7382b',3,'#edbe6e',6);
        for(let i=0;i<3;i++) oval(x,y+43+i*69,26,26,'transparent',0,'#e08744',5);
      }
      shadow(g,7,185,211-52*b,45-11*b);
      g.save();g.translate(0,63-82*b+52*Math.sin(pulse*Math.PI));g.rotate(.06*Math.sin(t*2));
      for(let k=0;k<37;k++){
        const angle=k*.17;
        oval(168*Math.cos(angle),123*Math.sin(angle),15,26,k%2?'#fba83e':'#ffdc80',angle+1.57);
      }
      oval(0,6,172,126,'#d44021',0,'#f1a937',18);
      for(let j=-4;j<=4;j++) line([j*18,89,j*24+9*Math.sin(t*4+j)+17*Math.sin(b*Math.PI),158-Math.abs(j)*9],'#ffe7a3',11);
      path('M-104 52 Q0 119 104 52 Q81 132 0 119 Q-81 132 -104 52Z','#61201d','#ffcc75',6);
      for(let d of [-1,1]){
        const x=d*84,p=Math.min(1,Math.max(0,2*a-(d>0?1:0)));
        oval(d*141,-89,55,37,'#f1a937',d*-.8,'#a53324',8);
        for(let j=0;j<20;j++) oval(x+61*Math.cos(j*.314),-11+61*Math.sin(j*.314),17,17,'#fff1d1');
        oval(x,-11,59,59,'#5fc6b5',0,'#592121',5);
        for(let j=0;j<20;j++){
          const u=.314*j;
          line([x+46*Math.cos(u),-11+46*Math.sin(u),x+55*Math.cos(u),-11+55*Math.sin(u)],'#f8eaae',3);
        }
        oval(x,-11,49,4+46*p,'#191a2d');
        if(p>.5)oval(x+14,-28,13,13,'#fffefa');
        oval(x,-79,68,19,'#f9c752',.29*d);
        oval(d*21,34,29,20,'#802129',d*.37,'#ffb130',4);
      }
      oval(0,-111,39,39,'#9fdde4',0,'#ffce54',9);
      glow(-14+23*b,-117+18*b,39,'#fffff1',.79);
      oval(-8+13*b,-123+8*b,21,9,'#fff9df',-.5);g.restore();
    },
  });
}
