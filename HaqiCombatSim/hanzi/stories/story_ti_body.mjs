// 体 · Top 149 · see docs/top149_ti_body.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, speck, shadow, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'ti_body', glyph: '体', pinyin: 'tǐ', rank: 149, board: 'bamboo',
  groups: '1122222',
  compare: '體体',
  colors: ['#173338', '#f2ce82', '#fff5d4', '#c95b39'],
  title: '和白鹤一起晨练',
  subtitle: '看看白鹤怎样展开翅膀，小禾也来试一试。',
  note: '用晨练讲身体，鹤与人的动作帮助记字。',
  open: '竹林边，白鹤醒了，小禾也醒了。',
  acts: [
    ['展翅', '展开鹤翼', '向上托一托，白鹤展开长长的翅膀。', [-170,25,-170,-95]],
    ['伸展', '伸开双臂', '小禾也伸开双臂，双脚稳稳站在地上。', [126,20,225,-32]],
  ],
  history: '身体的“体”，繁体写“體”。左边是骨，右边的“豊”提示古时的读音。',
  structure: '简体“体”左边单人旁，右边是本。',
  write: '单人旁先撇后竖，本的短横最后写。',
  words: [
    '身体：双臂和双脚都是身体的一部分。',
    '体操：跟着节拍做动作。',
    '体会：亲自试过，就知道是什么感觉。',
  ],
  end: '白鹤收拢翅膀，我们也歇一会儿。',
  again: '轻点竹林，送来一阵风',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-67,-78,-104,-15,-200,26],[30,10,18,36,6,51],'#b4efd2'],
      [[-145,32,-145,127],[21,36,21,89],'#b4efd2'],
      [[14,-33,221,-33],[34,34,87,34]],
      [[116,-90,116,100],[58,8,58,92]],
      [[116,-19,55,123],[56,35,44,57,27,74]],
      [[116,-19,181,123],[62,37,76,55,93,69]],
      [[73,67,144,67],[43,68,73,68]],
    ],
    paint({still,g,a,b,tall,pulse,point,t,glow,line,oval,box,path}) {
      still('ti_body',pen=>{
        const {g,box,line,oval}=pen;
        box(-1200,-1160,2400,2110,shade(g,0,-519,0,153,'#28766e','#bcdaa0','#f5ddb1'));
        ridge(g,-87,64,4,153,.1,'#70a181');
        ridge(g,12,52,3,95,.1,'#587e64');
        for(let j=-18;j<=18;j++){
          const x=j*63;
          if(Math.abs(x)<132)continue;
          line([x,-1050,x*1.31,165],'#386b5f7f',11);
          for(let i=0;i<48;i++)oval(x+82*Math.sin(i+j),-405+452*speck(i+j),27,5,'#38725b98',i);
        }
        box(-1200,-127,2400,367,shade(g,0,-127,0,199,'#f1efc200','#e1f7c6a8','#4c815e'));
      },{distance:0.19,defocus:2.4});
      glow(58,-143,532,'#dcdb7d',.76);
      const h=tall?-244:-152;
      oval(53,h,49,49,'#fff8c5');
      for(let i=-8;i<=8;i++) {
        if(Math.abs(i)<3)continue;
        const x=106*i+45*Math.sin(31*i);
        box(x,-980,24,1145,'#245858',9);
        for(let j=-6;j<=1;j++) {
          box(x-2,j*127,28,7,'#85b99f',4);
          for(let k=-2;k<=2;k++)oval(x+k*28,j*127-23,43,8,'#588563',k*.42+.13*Math.sin(t));
        }
      }
      oval(0,581,1611,479,'#3f694f');
      oval(0,344,652,254,shade(g,0,99,0,390,'#ddd1a1','#958e68','#495b51'));
      for(let i=-10;i<=10;i++)line([i*68,103,i*181,474],'#69624f7a',3);
      for(let i=0;i<6;i++)line([-684,i*i*14+106,684,i*i*14+106],'#475b4e7a',4);
      for(let j=0;j<62;j++)oval(505*Math.cos(j)+5*Math.sin(t),107+262*speck(j),47,6,'#334b3943',j);
      shadow(g,-152-22*a,134,118+35*a,19);shadow(g,126,135,88+38*b,22);
      for(const x of [-140,-115]) line([x,12,x-8,77,x,129,x+17,129],'#eab04f',6);
      oval(-130,14,78,30,'#f4f5da');path('M-114 19 Q-66 -6 -92 -63 Q-99 -104 -64 -90',null,'#f4f5da',18);
      oval(-66,-88,23,15,'#fff9e6');oval(-67,-99,14,6,'#d74130');oval(-56,-91,4,4,'#23182a');
      path('M-50 -91L-8 -83L-50 -81Z','#db9137');
      const fold = Math.max(0, (b - .75) * 4);
      g.save();g.translate(-118,5);g.rotate(.91*a*(1-fold));
      for(let j=0;j<6;j++){
        oval(-68,-12+j*6,83,13,j<3?'#293e42':'#fff7d7',.31-j*.09,'#8da6a1');
      }
      for(let j=0;j<6;j++)line([-21,-11+j*7,-111,10-j*5],j%2?'#fffdca69':'#3a5a6543',2);
      g.restore();
      for(const d of [-1,1]){
        line([116,41,116+d*51,123,116+d*65,123],'#393747',24);
        const x=116+d*(43+65*b),y=30-63*b;
        line([116,-36,x,y],'#85b99f',32);oval(x,y,14,14,'#f4c599');
      }
      path('M88 -59 H143 L163 59 H67Z','#76ac89','#f9de9b',5);
      path('M91 -55L128 -21L140 -54M88 -52L125 -17L87 11','#f2dfae');
      path('M82 49L101 23L96 49M123 46L138 23L151 46','#417156');
      line([81,17,151,17],'#eab04f',12);
      oval(116,-92,49,49,'#282338');oval(116,-138,21,22,'#282338');
      oval(116,-80,43,40,'#f4c599');
      for(const d of [-1,1])oval(116+17*d,-82,4,6,'#262031');
      line([100,-125,131,-125],'#e04633',7);
      for(const d of [-1,1])oval(116+d*27,-70,7,4,'#db6e5b');
      path('M103 -65 Q116 -54 129 -65',null,'#96463b',4);
      if(pulse)for(let i=0;i<20;i++) oval(point[0]+175*(1-pulse)+78*Math.sin(i),point[1]+121*Math.cos(i),28*pulse,6*pulse,'#deeb89',t+i);
    },
  });
}
