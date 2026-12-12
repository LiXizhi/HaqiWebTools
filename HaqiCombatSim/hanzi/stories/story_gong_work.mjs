import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, grain } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'gong_work', glyph: '工', pinyin: 'gōng', rank: 118, board: 'bamboo',
  groups: '121',
  compare: '工',
  colors: ['#192b30', '#f3b864', '#ffe0a1', '#b54332'],
  title: '小木匠搭架子', subtitle: '三根木料，搭一个工字架。',
  note: '木架帮助记形，古字像哪件工具还没有定论。',
  open: '木头上凸出的叫榫头，凹进去的是卯眼。',
  acts: [
    ['合榫', '装上竖木', '对准上面的卯眼，把榫头插进去。', [-187,17,0,17]],
    ['安座', '接上底座', '底座宽一点，小架子站稳了。', [0,166,0,105]],
  ],
  history: '甲骨文和金文里的“工”，常被看作工具的样子。',
  structure: '今天写“工”，一竖连着上下两横。',
  write: '先横后竖，底下的横写长些。',
  words: ['木工：木工师傅会做桌椅。', '手工：我喜欢做手工。', '完工：小木架完工了。'],
  end: '小小的榫头，把三根木料连在一起。', again: '轻点，看看接口在哪儿',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-125,-99,125,-99],[28,25,74,25]],
      [[0,-99,0,105],[51,25,51,71]],
      [[-181,105,181,105],[12,71,91,71]],
    ],
    paint(pen) {
      const {g,a,b,tall,line,box,glow,oval,pulse}=pen;
      const height=tall?364:232;
      pen.still('joinery',p=>{
        const {box,line,oval,path}=p;
        box(-1200,-1250,2400,1250+height,ramp(p,0,-540,0,height,'#131d22','#446568','#172932'));
        for(let j=-11;j<=11;j++)grain(p,j*87,-600,86,600+height,true,19);
        for(const side of [-1,1]){
          const x=side*314;
          box(x-9,-height+39,18,157,'#693d29',6,'#a96d43',3);
          line([x-8,-height+117,x+8,-height+117],'#edbc75',9);
        }
        const x=271,y=-height+15;
        path('M214 '+y+' V'+(y+121)+' H354 V'+(y+98)+' H237 V'+y+'Z','#d49852','#603425',3);
        for(let i=0;i<19;i++)line([242+i*6,y+99,242+i*6,y+(i%5===0?114:106)],'#412826',1);
        line([x,y,x,y+218],'#dfc090',1.6);
        path('M259 '+(y+218)+' h24 l-12 37Z',ramp(p,259,0,283,0,'#685239','#ffe0a1','#847152'));
        for(let i=-4;i<=4;i++){
          const u=81*i;
          oval(u,height-28,37,7,'#0d1a20');
          box(u-29,height-63+17*Math.sin(i*3.7),58,35-17*Math.sin(i*3.7),'#905535');
        }
      },{distance:0.14,defocus:1});
      glow(0,-195,482,'#315458',.87);
      for(let i=-11;i<=11;i++)line([i*87,-1100,i*87,height],'#122528',4);
      line([-616,-height,612,-height],'#773f22',23);
      for(let i=-3;i<4;i++){
        const x=119*i;
        oval(x,-height+5,7,7,'#eba74f');
        line([x,-height+8,x,-height+42,x+29,-height+42],'#ba703c',9);
      }
      box(-1450,height,2900,1250,ramp(pen,0,height,0,height+240,'#ad6b45','#633223','#311d20'));
      grain(pen,-700,height,1400,215,false,42);
      shade(pen,-11,height+4,213,28,.82);
      function timber(x,y,w,h){
        shade(pen,x+11,y+10,w*.83+8,h*.91);
        box(x-w/2,y-h/2,w,h,ramp(pen,x-w/2,y-h/2,x-w/2+(h>w?w:0),y-h/2+(h>w?0:h),'#e9b365','#ac6333','#683022'),5,'#773f22',6);
        grain(pen,x-w/2,y-h/2,w,h,h>w,17);
        box(x-w/2+2,y-h/2+2,w-4,9,'#eba74f',3);
        g.save();
        g.translate(x,y);
        if(h>w)g.rotate(Math.PI/2);
        const end=Math.max(w,h)/2-6;
        for(let j=-1;j<=1;j++)line([-end,j*8,-9,j*8+2,end,j*8-2],'#773f2288',2);
        oval(27,-3,13,4,'#773f2266',.07,'#773f22',1);
        g.restore();
      }
      const dx=-187*(1-a),dy=27*(1-a*a*a*a);
      timber(dx,dy+3,40,160);
      for(const sign of [-1,1])box(dx-11,dy+3+sign*88-9,22,18,'#eba74f');
      timber(0,-99,250,44);
      const base=166-b*61;
      glow(0,base-21,58-29*b,'#ffd17f',.8-.55*b);
      timber(0,base,362,44);
      for(const y of [-93,base-22])box(-11,y,22,16,pulse?'#ffe0a1':'#371d13',1);
      if(pulse)for(const y of [-84,92])glow(0,y,74,'#ffe0a1',pulse);
    },
  });
}
