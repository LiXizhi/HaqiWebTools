import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, grain } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'qing_feel', glyph: '情', pinyin: 'qíng', rank: 120, board: 'silk',
  groups: '11122222222',
  compare: '心青情',
  colors: ['#231a36', '#f8c978', '#fff4db', '#c3492c'],
  title: '一朵花的心情', subtitle: '看一出皮影小戏。',
  note: '皮影戏表现心情。“青”只提示读音。',
  open: '小伙伴低着头，是不是有点难过？',
  acts: [
    ['赠花', '递一朵花', '送你一朵小花，我愿意听你说。', [-127,68,-7,-29]],
    ['接花', '伸手接花', '她接过花，慢慢抬起头，笑了。', [100,41,16,-19]],
  ],
  history: '《说文》里的“情”，用心表示感受，用青提示读音。',
  structure: '左边的心写成忄。青读第一声，情读第二声。',
  write: '竖心旁先写两个点，再写中间一竖。',
  words: ['心情：今天心情怎么样？', '表情：她的表情放松了。', '友情：小花传递友情。'],
  end: '开心也好，难过也好，都可以告诉我。', again: '轻点，两位朋友点头致意',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-142,-16,-164,26],[15,34,11,51]], [[-83,-27,-57,-14],[30,26,39,34]],
      [[-118,-48,-118,155],[25,9,25,88]],
      [[82,-121,156,-121],[45,19,80,19]], [[86,-100,151,-100],[48,31,77,31]],
      [[118,-140,118,-73],[61,7,61,42]], [[75,-77,162,-77],[37,42,94,42]],
      [[82,-23,82,106],[50,51,49,89]], [[82,-23,155,-23,155,106,137,101],[50,51,75,51,75,90,66,87]],
      [[80,49,155,49],[50,63,74,63]], [[80,74,155,74],[50,75,74,75]],
    ],
    paint(pen) {
      const {g,a,b,tall,box,glow,oval,line,path,pulse}=pen;
      const h=tall?349:208;
      const ink='#341e29';
      pen.still('silk-theatre',p=>{
        const {box,line,oval}=p;
        box(-1200,-1200,2400,2400,'#211321');
        box(-370,-h,740,h*2,ramp(p,0,-h,0,h,'#9b5339','#fff0bb','#c37241'),4,'#9b4239',12);
        for(let i=-92;i<=92;i++)line([i*4,-h,i*4,h],'#41192521',1);
        for(let i=-h;i<=h;i+=4)line([-370,i,370,i],'#ffffff27',1);
        for(const y of [-h-44,h]){
          box(-640,y,1280,44,'#602635');
          grain(p,-640,y,1280,44);
          for(let x=-600;x<600;x+=22)line([x,y+15,x+11,y+26,x+22,y+15],'#d88043',3);
        }
        for(let i=-7;i<=7;i++){
          const x=96*i,y=h+86+Math.cos(i*17)*24;
          oval(x,y+61,74,50,'#110e1a');
          oval(x,y,40,42,'#110e1a',0,'#421f29',2);
          if(i%2)oval(x-5,y-40,19,16,'#110e1a');
        }
      });
      glow(0,0,385,'#fff4db',.94);
      for(const k of [-1,1]){
        g.save();
        g.scale(k,1);
        path('M241 '+(-h)+' Q249 -18 324 16 Q267 116 265 '+h+' H530 V'+(-h)+'Z',ramp(pen,265,0,495,0,'#7a2132','#c24738','#631830','#c44d32','#570e24','#9e2935','#330d18'),'#f8c978',6);
        line([312,13,408,24,346,12,346,133],'#f8c978',6);
        box(331,105,30,56,'#f8c978',9);
        for(let j=0;j<8;j++)line([332+j*4,113,341+(j-4)*5,167],'#b77135',2);
        g.translate(-118,0);
        g.shadowColor='#57192491';
        g.shadowOffsetX=4*k;
        g.shadowBlur=5;
        line([0,50,0,h],ink,6);
        path('M-19 -33 L17 -33 L50 104 H-51Z',k===1?'#9b4239':'#4b7e80',ink,5);
        for(let i=0;i<3;i++)line([-39,49+i*24,39,49+i*24],'#f8c978',5);
        line([-17,-19,-46,26,-19,65],ink,14);
        const p=k===1?a:b;
        const x=23+89*p,y=62-75*p;
        line([x,y,x+60-98*p,h],ink,4);
        line([20,-20,33+25*p,30,x,y],ink,16);
        oval(33+25*p,30,6,6,'#f5bb64',0,ink,2);
        oval(x,y,12,12,'#eaa86e',0,ink,3);
        if(k===1){
          line([x,y+9,x,y-41],'#4b7e80',5);
          for(let j=0;j<6;j++)oval(x+16*Math.cos(j*1.047),y-41+16*Math.sin(j*1.047),13,13,'#b9433d');
          oval(x,y-41,11,11,'#f8c978');
        }
        g.shadowBlur=0;
        g.shadowOffsetX=0;
        g.translate(0,-36);
        g.rotate((k===-1?.58*(1-b):.07)+.32*Math.sin(pulse*Math.PI));
        oval(4,-33,37,35,'#f2d2a3',0,ink,4);
        path('M-24 -12 Q-53 -74 0 -86 Q44 -82 44 -49 L0 -49 L-18 -12Z',ink);
        oval(-6,-83,25,24,ink);
        for(let j=0;j<3;j++)line([-29,-86+19*j,31,-86+19*j],'#9b4239',6);
        oval(24,-36,5,6,ink);
        const smile=k===1?1:b;
        line([14,-18,22,-22+9*smile,31,-18],ink,3);
        g.restore();
      }
    },
  });
}
