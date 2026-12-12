import { ramp, shade, ridge, cottage, grove } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top106_li_power.md
export const meta = makeMeta({
  id: 'li_power', glyph: '力', pinyin: 'lì', rank: 106, board: 'bamboo',
  groups: '12',
  compare: '力',
  colors: ['#18352b', '#f0c861', '#fff5d4', '#b7482c'],
  title: '春耕出把力', subtitle: '松一松田里的土。',
  note: '农具说是“力”字形的一种解释。',
  open: '春天来了，土还结着硬块。',
  acts: [
    ['下压', '压下横木', '往下用力，木头一点点扎进土里。', [30, -56, 30, 75]],
    ['翻土', '扳动木柄', '把土块翻起来，硬土变松了。', [22, -149, -119, -116]],
  ],
  history: '有学者认为，甲骨文的“力”像古人翻土的农具。',
  structure: '今天写力，横折钩和撇交叉在一起。',
  write: '横折钩一笔写完，第二笔从上往左下撇。',
  words: [
    '力气：翻土要用劲。',
    '合力：大家一块儿使劲。',
    '出力：我也来帮忙。',
  ],
  end: '松软的泥土，等着种子来安家。', again: '轻点泥土冒出小芽',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-101,-43,47,54,66,125,7,118],[18,34,77,34,71,71,64,87,49,79]],
      [[-119,-131,-40,11,18,123],[48,8,51,33,44,61,30,80,13,90]],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const y=tall?-349:-186;
      still('plough',pen=>{
        const {g,oval,glow,line,path,box}=pen;
        box(-1200,-1220,2400,2200,ramp(g,0,y-240,0,42,'#26515d','#9cac83','#ffca75'));
        ridge(pen,-1110,68,2220,178,'#697454',8);
        glow(156,y,482,'#f0c861',.7);
        oval(156,y,56,56,'#ffefaf');
        for(let i=-5;i<=5;i++) {
          const x=173*i;
          oval(x,78,264,136+49*Math.sin(i*23),'#385e43');
          oval(x,98,183,112+34*Math.sin(i*23),'#6c8850');
        }
        for(let i=-5;i<6;i++){
          const x=i*144+58;
          grove(pen,x,51,84+26*Math.cos(4*i),'#42522c','#7b9a42',i*3);
          if(Math.abs(i)>1)cottage(pen,x+42,61,1.18,'#493627','#d8bb86','#594028');
        }
        box(-1400,81,2800,1200,ramp(g,0,80,0,403,'#a46333','#66381d','#431e19'));
        for(let i=-18;i<=18;i++){
          const x=i*39;
          line([x,80,x*1.25,264,x*1.98,1000],'#42291f',15);
          for(let j=0;j<3;j++)oval(x*1.2,140+j*67+20*Math.cos(i+j),22,12,'#84623a',i*.1);
        }
        for(let i=0;i<470;i++){
          const x=814*Math.sin(18*i),y=111+(17*i)%689;
          oval(x,y,i%11+3,i%5+1,i%2?'#d99b577a':'#3523186b',i);
          if(i%7===0)path(`M${x} ${y}q31 14 11 32l-16 7`,null,'#d4b88283',2);
        }
      });
      shade(g,-101-99*b,154,183,34,.77);
      // Rotate the handle about the buried tip, not the centre of the image.
      g.save(); g.translate(27,68+106*a);g.rotate(-.5*b);
      path('M-16 -356H16L12 -32L0 4L-16 -33Z',ramp(g,-15,-42,16,-42,'#643411','#e7ac62','#874523'),'#452b24',5);
      line([-7,-341,-7,-55],'#e7b974',4);
      box(-101,-127,199,34,'#a36839',7,'#51291c',6);
      for(let i=-3;i<=3;i++)line([7*i-5,-133,7*i+4,-87],'#dcc783',6);
      g.restore();
      for(let i=-13;i<=13;i++){
        const u=i*33,v=Math.exp(-(((u-42)/89)**2))*b;
        oval(u+61*v,108-71*v,35,34,'#74482a',v,'#9d7144',4);
        oval(u+63*v,95-71*v,23,14,'#af8452');
        line([u+61*v-7,85-71*v,u+61*v+2,91-71*v,u+61*v-4,107-71*v],'#79472f',2);
        if(v>.2)oval(u-14,94-131*v,6,7,'#d4a052');
      }
      if(pulse){
        const x=point[0],base=Math.max(107,point[1]),p=Math.sin(pulse*Math.PI);
        line([x,base,x,base-p*93],'#7fa747',7);
        for(const d of [-1,1])oval(x+19*d*p,base-82*p,26*p,11*p,'#b7e967',-.62*d);
      }
    },
  });
}
