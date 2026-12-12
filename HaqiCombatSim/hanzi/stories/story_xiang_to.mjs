// 向 · Top 146 · see docs/top146_xiang_to.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, ridge, grain } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'xiang_to', glyph: '向', pinyin: 'xiàng', rank: 146, board: 'xuan',
  groups: '122333',
  compare: '向',
  colors: ['#1e2836', '#fdd67e', '#ffe7b4', '#c0492f'],
  title: '窗外的方向',
  subtitle: '推开花窗，看看燕子飞向哪里。',
  note: '古字有屋形和口形，这扇花窗用来讲方向。',
  open: '书房外传来鸟叫，这扇窗朝向哪里？',
  acts: [
    ['推窗', '推开花窗', '把窗扇向两旁推开，原来窗外是荷塘。', [0,0,206,0], 2],
    ['追燕', '跟着燕子飞', '跟着燕子向右飞，再向下看看水中的倒影。', [-156,-69,145,23]],
  ],
  history: '早期的“向”，外面像屋子，里面有个口形。',
  structure: '今天写“向”，先写上方的短撇，再写外框和里面的口。',
  write: '第三笔横折钩，里面的口不要碰到外框。',
  words: [
    '方向：燕子往哪边飞？',
    '向上：抬头看蓝天。',
    '向往：我也想去燕子飞过的远方。',
  ],
  end: '小小一扇窗，望见了好远的地方。',
  again: '点点窗外，让燕子再飞一回',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M10 87 V34 L50 9 L90 34 V87 M33 45 H67 V73 H33 Z',
    lines: [
      [[96,-187,19,-159],[48,9,35,28]],
      [[-231,-155,-231,149],[16,32,16,84]],
      [[-231,-159,231,-159,231,155,188,136],[17,32,83,32,83,88,72,81]],
      [[-202,-74,-202,32],[36,49,36,72],'#91f3e7'],
      [[-202,-74,-133,-74,-133,32],[36,49,64,49,64,72],'#91f3e7'],
      [[-202,32,-133,32],[36,71,64,71],'#91f3e7'],
    ],
    paint({still,g,a,b,t,tall,pulse,point,glow,line,box,oval,path}) {
      const h=tall?264:166;
      still('xiang_to',pen=>{
        const {g,box,line,path,oval,glow}=pen;
        box(-1200,-1040,2400,2120,shade(g,0,-436,0,301,'#1e171e','#692e24','#2e161d'));
        for(let i=-11;i<=11;i++)box(i*77,-1020,72,1980,'#b263411d');
        grain(pen,-1001,-891,2002,1782,910,'#eb925d19','#240e1d42');
        g.save();g.beginPath();g.rect(-254,-h,508,h*2);g.clip();
        box(-254,-h,508,h+60,shade(g,0,-h,0,34,'#6baca8','#ffe5a3'));glow(71,-h,322,'#ffe294',.96);
        ridge(g,-54,42,3,65,.13,'#769d90');
        ridge(g,1,29,2,26,.17,'#518979');
        for(let i=-8;i<=8;i++){
          box(32*i,16,5,35,'#844735');
          line([32*i,25,32*i+32,25],'#f4af59',3);
        }
        local(g,105,5,()=>{
          for(const d of [-1,1])box(36*d,-19,8,68,'#883027');
          path('M-63 -27Q-7 -33 0 -67Q21 -35 68 -27L37 -16H-39Z','#2b4c4f','#b67841',3);
        });
        box(-254,39,508,h,shade(g,0,41,0,h,'#8ccdb9','#489aa8','#255663'));
        for(let i=0;i<137;i++)oval(483*speck(i)-241,46+205*speck(i+5),21,1,'#ffedb559');
        g.restore();
      });
      for(let i=0;i<25;i++)oval(i*37%465-233,75+i*89%(h-63),41,11,'#4a8362',.1*Math.sin(i+t));
      for(let i=-2;i<3;i++){
        const x=98*i+19,v=107+24*Math.cos(i+t*.52);
        for(let j=-2;j<=2;j++)oval(x+j*6,v-10,6,14,j%2?'#fa7889':'#ffb89d',.44*j);
      }
      function swallow(x,y,r){
        g.save();g.translate(x,y);g.scale(r,r);
        const u=33+27*Math.sin(t*8);
        path('M-67 -24L-20 -8 Q-30 -'+u+' -44 -'+(u+13)+' Q0 -41 20 -7 L46 -5 L22 6 Q0 43 -33 47 Q-18 30 -16 7 L-60 27 L-39 1Z','#132435');
        oval(9,1,13,7,'#fff1c8');g.restore();
      }
      swallow(-156+301*b,-69+92*b-35*Math.sin(Math.PI*b),1);
      g.save();g.globalAlpha=.43;g.translate(0,127-51*b);g.scale(1,-.74);swallow(-156+301*b,0,.71);g.restore();
      for(const d of [-1,1]){
        g.save();g.scale(d,1);g.translate(220*a,0);
        box(0,-h,274,h*2,shade(g,0,-h,237,h,'#b16039','#ffd38b','#ab4b2b'),0,'#984532',13);
        for(let i=0;i<=3;i++)for(let j=-4;j<4;j++){
          const x=i*72,y=j*72;
          box(x,y,72,72,'#bd7f5350',0,'#843c27',7);
          box(x+16,y+16,40,40,'transparent',0,'#984532',4);
        }
        for(let i=0;i<24;i++)oval(9+i*11,0,2,h*.91,'#6124162f',.033*Math.cos(i));
        box(2,-h,8,h*2,'#651b1d');oval(32,7,18,26,'#4c19258c');
        oval(29,0,13,22,'#efbb4c',0,'#91431b',6);
        g.restore();
      }
      for(const d of [-1,1]) {
        box(-1200,d<0?-1100:h,2400,1100-h,'#30222a45');
        box(-507,d*h-14,1014,28,'#984532',5,'#e7ad63',4);
        box(d*244-13,-h,26,2*h,'#693124');
      }
      if(a)path('M'+(-219*a)+' '+h+'h'+438*a+'l175 604h-593Z',shade(g,0,h,0,h+422,'#f2c67790','#df782400'));
      if(pulse)swallow(point[0]+313*(1-pulse),point[1]-93*Math.sin(pulse*Math.PI),pulse);
    },
  });
}
