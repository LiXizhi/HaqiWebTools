import { ramp, disk, shade, grain, tea } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top079_fen.md
export const meta = makeMeta({
  id: 'fen', glyph: '分', pinyin: 'fēn', rank: 79, board: 'xuan',
  groups: '1122',
  compare: '八分',
  colors: ['#251638', '#ffca64', '#fff0bc', '#c9382c'],
  title: '月饼分着吃', subtitle: '中秋月圆，一人一半。',
  note: '分月饼是节日里的例子。',
  open: '圆桌上，一个月饼，两只空盘。',
  acts: [
    ['对半', '沿中线分开', '从中间分开，两半一样大。', [0, -109, 0, 109]],
    ['装盘', '分到两只盘里', '你一半，我一半，谁也不少。', [25, 1, 164, 1]],
  ],
  history: '甲骨文的“分”里，八像分开的两边。',
  structure: '今天上面写八，下面写刀。',
  write: '先撇后捺，再写横折钩和撇。',
  words: [
    '分开：一个月饼分成两块。',
    '平分：两个人拿到的一样多。',
    '分享：一起尝尝桂花香。',
  ],
  end: '月饼分开了，家人团圆了。', again: '轻点撒下桂花',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-126,-78,-156,-41,-212,-17],[39,15,32,31,12,44]],
      [[126,-78,156,-41,212,-17],[55,11,69,31,91,44]],
      [[98,-88,195,-87,239,-17,218,58,160,83],[27,50,73,50,67,83,61,91,50,85],'#8ce4d2'],
      [[-95,-79,-95,33,-144,90],[45,51,39,73,21,90],'#8ce4d2'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const h=tall?291:196;
      still('midautumn',pen=>{
        const {g,box,oval,path,line,glow}=pen;
        oval(0,0,690,563,'#522333',0,'#d49c56',9);
        for(let r=527;r>163;r-=47)oval(0,0,r*1.21,r,'transparent',0,'#794232',4);
        g.save();g.beginPath();g.ellipse(0,0,680,550,0,0,Math.PI*2);g.clip();
        grain(g,-711,-558,1412,1130,690);
        g.restore();
        tea(pen,tall?137:339,-h-15,1);
        tea(pen,tall?-141:-373,h+36,.94);
        for(let i=0;i<6;i++) {
          const x=349+i*16,y=187+36*Math.cos(i*4);
          oval(x,y,38,16,ramp(g,x-20,y-11,x+11,y+8,'#f9db8d','#923d29'),i*.27);
          line([x-18,y-5,x+15,y-1],'#734230',3);
        }
        glow(0,-68,468,'#ffc96c',.43);
      });
      function flower(x,y,r) {
        for(const d of [-1,1]) for(const q of [-1,1]) oval(x+d*r,y+q*r,r*1.4,r*.83,'#ffde6a',q*d*.78);
        oval(x,y,r*.72,r*.72,'#9a4813');
      }
      line([-650,-h+70,-284,-h,-66,-h-69,16,-h-91],'#9e7351',10);
      for(let i=0;i<10;i++){
        const x=-373+i*34,y=-h+20-i*11;
        oval(x,y+10,38,12,'#498462',i%2?.7:-.8);
        flower(x,y-20,6);flower(x+13,y+16,5);
      }
      for(const d of [-1,1]){
        const x=d*167;
        shade(g,x+7,19,162,138,.75);
        oval(x,8,118,118,'#341d2d');
        oval(x,0,116,116,'#42798c',0,'#fff0bc',6);
        oval(x,0,99,99,disk(g,x-11,-36,137,'#ace9db','#5f9eaa','#18526a'),0,'#1a6078',4);
        for(let i=0;i<18;i++)oval(x+107*Math.cos(i*.349),107*Math.sin(i*.349),5,2,'#ffd481',i*.349);
      }
      for(const d of [-1,1]){
        g.save();g.scale(d,1);g.translate(9*a+103*b,0);
        shade(g,46,21,103,116,.69);
        g.beginPath();g.rect(0,-128,120,270);g.clip();
        for(const offset of [10,0]){
          const color=offset?'#83432a':disk(g,0,0,104,'#fbdb82','#f9ad3e','#9a4123');
          oval(0,offset,96,96,color);
          for(let i=-6;i<=6;i++) oval(90*Math.cos(i*.26),offset+90*Math.sin(i*.26),15,15,color);
        }
        oval(0,0,87,87,'#dc772f',0,'#ab5b2a',6);
        for(let i=0;i<12;i++){
          g.rotate(Math.PI/6);
          oval(0,77,6,6,'#8e2e1e');
          oval(0,49,13,32,ramp(g,-10,0,10,0,'#b8661e','#ffe393','#e8a144'),.12,'#9e522b',4);
        }
        oval(0,0,27,27,'#f9d481',0,'#984424',4);
        flower(0,0,9);g.restore();
      }
      if(pulse)for(let i=0;i<16;i++)flower(point[0]+(1-pulse)*135*Math.cos(i*17),point[1]+(1-pulse)*(153*Math.sin(i*17)+51),6*pulse);
    },
  });
}
