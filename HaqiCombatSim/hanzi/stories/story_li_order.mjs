// 理 · Top 89 · see docs/top089_li_order.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'li_order', glyph: '理', pinyin: 'lǐ', rank: 89, board: 'stone',
  groups: '11112222222',
  compare: '玉里理',
  colors: ['#0d2829', '#bfeccd', '#fff4ca', '#c7623d'],
  title: '沿着玉纹找道理',
  subtitle: '擦亮一块玉璧，找找藏在里面的线条。',
  note: '“理”的古义和加工玉石有关，玉纹变笔画是想象。',
  open: '一块圆玉，中间有孔，这样的玉器叫璧。',
  acts: [
    ['拭玉', '擦亮玉璧', '顺着玉面擦过去，灰蒙蒙的地方透出了青色。', [-130,-9,137,4], 3],
    ['寻纹', '引光看玉纹', '把光从下往上移，细细的纹路连起来了。', [87,95,87,-99]],
  ],
  history: '《说文》讲，“理”有加工玉石的意思。',
  structure: '左边看着像“王”，这里表示玉。右边的“里”提示读音。',
  write: '左边第四笔是提，右边的里先写日。',
  words: [
    '纹理：玉石里弯弯曲曲的线条。',
    '整理：把大大小小的玉片放整齐。',
    '道理：多问几个为什么，弄懂其中的原因。',
  ],
  end: '细看一条纹路，再看整块玉。',
  again: '点亮玉璧上的一束光',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-120,-86,-38,-73],[9,24,37,24]],
      [[-146,-21,-51,-4],[10,44,36,44]],
      [[-82,-89,-86,83],[23,24,23,64]],
      [[-134,90,-23,64],[6,73,40,59]],
      [[41,-85,45,23],[43,18,45,51],'#83e3bf'],
      [[41,-85,127,-64,141,24],[43,18,81,18,80,51],'#83e3bf'],
      [[45,-28,139,-28],[45,34,81,34],'#83e3bf'],
      [[45,23,141,24],[45,50,80,50],'#83e3bf'],
      [[86,-71,86,116],[62,18,62,81],'#83e3bf'],
      [[24,63,130,63],[42,65,82,65],'#83e3bf'],
      [[-29,127,116,116],[31,82,92,82],'#83e3bf'],
    ],
    paint({still,g,a,b,t,tall,pulse,point,oval,line,path,box,glow}) {
      still('li_order',pen=>{
        const {g,box,path,oval}=pen;
        box(-1200,-1000,2400,2000,shade(g,-471,-316,346,411,'#0f2026','#2a5f5c','#194849','#081a27'));
        for(let i=-6;i<=6;i++){
          const x=i*145;
          path('M'+(x-21)+' -1000q54 646 -133 1200l-96 800h158q135 -1452 71 -2000',shade(g,x-167,0,x+4,0,'#00152012','#031b2280','#69a38d55','#85bc9c00'));
        }
        for(let j=-6;j<=6;j++)for(let i=-5;i<=5;i++){
          const x=i*194+j%2*97,y=j*139;
          local(g,x,y,()=>{
            for(let k=0;k<10;k++){
              g.rotate(.62832);
              path('M0 0Q-29 -37 0 -55Q29 -37 0 0',null,'#dbda963d',2);
              oval(0,-35,4,12,'#c2d29226');
            }
            oval(0,0,19,19,'#43615e',0,'#a3be8f6b');
            oval(0,0,7,7,'#e8d3816e');
          });
        }
        shadow(g,41,40,254,225);
      });
      glow(-236,-176,491,'#235957',1);
      for(let i=-15;i<=15;i++){
        const y=i*41;
        path('M-940 '+y+' q626 -156 991 -42 t1020 122','transparent','#b3ccac16',3);
      }
      const v=tall?275:192;
      for(const i of [-1,1]) {
        line([i*7,-1000,i*8,-v,i*46,-v-39,0,-v-78,-i*42,-v-35,0,-v+9,i*39,-123],'#c7623d',8);
        for(let j=0;j<8;j++) line([i*7,134,i*26,174,i*(26+j*5),v+54+Math.sin(j)*14],'#bf673e',3);
      }
      for(const y of [-v,-v-18,175]) oval(0,y,17,11,'#e5b870',0,'#ffdc8d',3);
      for(const d of [-1,1])line([6*d,-900,7*d,-v,41*d,-v-35,0,-v-75],'#ffbd75',2);
      oval(4,9,163,165,'#135449',0,'#5d8970',4);
      const green=g.createRadialGradient(-47,-92,5,-12,-21,221);
      green.addColorStop(0,'#d8f5ca');green.addColorStop(.47,'#73bb99');green.addColorStop(.87,'#257662');green.addColorStop(1,'#8cd8ac');
      oval(0,0,162,162,green,0,'#9ed7af',6);
      g.save();g.clip();
      for(let i=0;i<58;i++){
        const x=312*speck(i)-156,y=281*speck(i+37)-145;
        oval(x,y,9+23*speck(i+5),2+6*speck(i+8),'#fffed531',-.47+.21*speck(i+1));
      }
      const shine=-237+510*a;
      path('M'+shine+' -170l-125 340h41l125 -340Z','#ffffff33');
      for(let i=-4;i<=4;i++){
        path('M-195 '+(i*33)+' q118 -62 170 7 t211 -9','transparent','#f1ffd7a9',1+b*4);
        path('M-170 '+(i*32)+' q120 -72 148 14 t202 1','transparent','#12665380',2);
      }
      for(let i=0;i<16;i++){
        g.rotate(Math.PI/8);
        path('M-21 -116 Q-10 -147 11 -132 Q22 -118 5 -119 Q0 -120 4 -125','transparent','#e6ffd0a8',4);
      }
      g.globalAlpha*=1-a;
      box(-190,-190,380,380,'#878979d7');
      g.restore();
      oval(0,0,54,54,null,0,'#9cdda1',4);
      oval(0,0,42,42,shade(g,0,-42,0,42,'#134035','#082a31','#426762'),0,'#cff5bc',6);
      oval(0,0,149,149,'transparent',0,'#d6edb0',3);
      glow(-130+267*a,-9+13*a,86,'#ffffd8',.8);
      glow(87,95-194*b,113,'#f9ffad',b*.84);
      if(pulse){
        g.save();g.translate(...point);g.rotate(.38);
        glow(0,0,156,'#fffbcb',pulse);
        oval(0,0,3*pulse,89*pulse,'#fffdce');oval(0,0,50*pulse,3*pulse,'#fffdce');
        g.restore();
      }
    },
  });
}
