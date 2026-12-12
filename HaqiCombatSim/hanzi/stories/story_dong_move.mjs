import { ramp, cottage } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top073_dong_move.md
export const meta = makeMeta({
  id: 'dong_move', glyph: '动', pinyin: 'dòng', rank: 73, board: 'bamboo',
  groups: '111122',
  compare: '動动',
  colors: ['#34191e', '#ffc751', '#fff1c7', '#bb3821'],
  title: '风车转起来', subtitle: '赶庙会，吹风车。',
  note: '纸风车用来演示受力转动。',
  open: '灯笼亮了，纸风车怎么还不动？',
  acts: [
    ['拨轮', '拨一拨纸角', '轻轻拨一下，鲜艳的纸角转起来。', [-230, 12, -80, -134]],
    ['送风', '吹动彩带', '再送一阵风，让彩带也动起来。', [43, -54, 216, 34]],
  ],
  history: '从前写“動”，力表意，重提示读音。',
  structure: '左边的重简化为云，右边仍是力。',
  write: '写力时，先写横折钩，再写撇。',
  words: [
    '转动：风车一圈圈地转。',
    '摆动：彩带左右摇摆。',
    '生动：画里的小鸟像要飞了。',
  ],
  end: '风看不见，风车告诉你它来了。', again: '轻点风车让它加速',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-174,-96,-79,-2],[17,21,46,21]], [[-210,0,-79,0,40,0],[8,39,51,39]],
      [[-79,0,-160,85,-96,112],[32,40,13,70,44,65]], [[-78,0,13,93],[37,53,48,72]],
      [[67,-97,179,-65,198,75,155,94],[53,36,86,36,82,80,76,87,65,82],'#80f1cc'],
      [[100,-112,168,17,120,93],[69,9,64,58,44,91],'#80f1cc'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const top = tall ? -372 : -190;
      still('market',pen=>{
        const {g,box,oval,glow,path,line}=pen;
        box(-1200,-1200,2400,2400,ramp(g,0,-490,0,222,'#132042','#472138','#b34829'));
        const moon=tall?-217:-111;
        glow(317,moon,144,'#ffb94d',.54);
        oval(317,moon,46,46,'#ffe2aa');
        for(let j=0;j<4;j++)cottage(pen,339,95-j*66,2.4-j*.38,'#2b1a26','#6d2e25','#f4b854');
        for(let j=-13;j<=13;j++)cottage(pen,78*j,169+Math.sin(j)*38,.95,'#361a26','#76372b','#ffd584');
        for(let j=-22;j<22;j++) {
          const x=j*43;
          oval(x,91+38*Math.sin(x*.013),8,11,'#ffbc59');
        }
        glow(0,90,600,'#b44820',.7);
        for(let i=-5;i<=5;i++){
          const x=i*198+61,y=179+33*Math.cos(i*5);
          box(x-90,y,180,1200,'#24151c');
          path(`M${x-116} ${y-19}q52 30 116 -42q61 72 116 42l-21 24h-190Z`,'#361625','#a64f33',4);
          for(let j=-2;j<=2;j++) box(x+j*29-11,y+25,18,39,'#f39737',4);
        }
        for(let i=-4;i<=4;i++){
          const x=168*i,y=top-9*i*i;
          glow(x,y,114,'#ff6328',.64);
          line([x,y-570,x,y+79],'#eda040',4);
          oval(x,y,46,55,'#9d221e',0,'#ed8137');
          for (const w of [29,12]) oval(x,y,w,54,'#e05623',0,'#fa9653');
          for(const d of [-1,1])box(x-24,y+d*49-6,48,11,'#e3a243',3);
        }
        for(let i=-5;i<=5;i++){
          const x=i*198+61,y=179+33*Math.cos(i*5);
          for(let j=-2;j<=2;j++)line([x+j*29-3,y+24,x+j*29-3,y+68],'#762b1b',3);
          glow(x,y+49,104,'#ed832c',.52);
        }
      });
      for(let i=-4;i<=4;i++){
        const x=168*i,y=top-9*i*i;
        glow(x,y,55,'#ffe080',.65+.12*Math.sin(t*3+i));
        for(let k=-1;k<=1;k++)line([x,y+61,x+k*5+11*b*Math.sin(t*3+i),y+97],'#eb9738',3);
      }
      line([-80,0,-80,950],'#5e2120',17);
      line([-83,0,-83,950],'#e3a243',5);
      g.save(); g.translate(-80,0);
      g.rotate(a*5.1+b*4.2+(a+b)*.06*Math.sin(2*t)-pulse*pulse*15);
      for(const color of ['#ffcb47','#249687','#ee4f41','#fff1c7']){
        path('M0 0L-136 -87L-39 -136 Q14 -132 0 0',color,'#ffefb8',2);
        path('M0 0Q-82 -124 -39 -136 Q14 -132 0 0','#40112552');
        path('M0 0L-136 -87L-39 -136Z',ramp(g,-118,-71,0,0,'#fffab475','#fffac000','#58142178'));
        line([0,0,-136,-87],'#fff3ba90',2);
        g.rotate(Math.PI/2);
      }
      oval(0,0,16,16,'#ab2e23',0,'#ffd069',6);g.restore();
      // Three silk streamers tied to a single knot.
      for(let i=-1;i<=1;i++){
        const cord=[];
        for(let k=0;k<32;k++){
          const u=k/31;
          cord.push(98+(i*55+94*b)*u+u*19*Math.sin(u*7-t*3),
            -90+u*(205-b*46)+u*b*22*Math.sin(u*5-t*3+i));
        }
        line(cord,'#5e2120',23);line(cord,['#f8ad36','#38d1bc','#e94b27'][i+1],18);line(cord,'#ffffd14b',4);
      }
      line([98,-90,98,-186],'#df7e2c',5);
      oval(98,-90,19,19,'#a2331b',0,'#ffc751',5);
      for(let i=0;i<6;i++) if(b) {
        const x=350-((t*131+i*60)%360),y=-136+i*50;
        line([x,y,x+51*b,y-8,x+71*b,y-8],'#fff1c77a',3*b);
      }
    },
  });
}
