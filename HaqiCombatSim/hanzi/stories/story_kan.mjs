import { ramp, ridge, cottage } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top076_kan.md
export const meta = makeMeta({
  id: 'kan', glyph: '看', pinyin: 'kàn', rank: 76, board: 'xuan',
  groups: '111122222',
  compare: '目看',
  colors: ['#282b51', '#fed384', '#fff2cc', '#b84034'],
  title: '看见远帆', subtitle: '搭个凉棚望江面。',
  note: '眼里的小船是倒影的想象。',
  open: '夕阳有点晃眼，江上有什么？',
  acts: [
    ['遮光', '把手搭在眉上', '抬手遮一遮，光就柔和了。', [151, -9, 42, -110]],
    ['远望', '向右找白帆', '目光往右移，找找白色的帆。', [-138, 47, 75, 47]],
  ],
  history: '小篆的“看”，手在上，目在下。',
  structure: '上面的手变了样，下面的目还认得吗？',
  write: '先写一短撇，第四笔长撇向左舒展。',
  words: [
    '看见：白帆入了眼。',
    '观看：岸上的人正看船。',
    '看书：翻开书读一读。',
  ],
  end: '小小的眼睛，装下大江和归帆。', again: '轻点让目光跟着你',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M17 28 L82 19 M26 14 L58 9 M22 40 L66 34 M52 10 Q51 39 13 54 M19 71 Q50 43 81 71 Q50 99 19 71Z M42 71 A8 8 0 1 0 58 71 A8 8 0 1 0 42 71',
    lines: [
      [[98,-161,37,-165,-120,-136],[72,9,53,14,27,16]],
      [[-162,-105,-12,-132,89,-130],[23,27,73,27]],
      [[-177,-68,15,-91,143,-71],[11,40,89,40]],
      [[12,-139,-17,-67,-112,-13],[50,14,43,44,25,66,9,79]],
      [[-173,46,-112,80,-12,109],[54,46,33,58,33,78,54,93],'#93e6e0'],
      [[-173,46,-17,-14,96,-2,173,46],[54,46,73,58,73,78,54,93],'#93e6e0'],
      [[44,22,78,12,112,21],[36,61,71,61],'#93e6e0'],
      [[44,65,78,76,112,67],[36,76,71,76],'#93e6e0'],
      [[-12,109,94,91,173,46],[36,89,73,89],'#93e6e0'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const h=tall?184:100;
      still('estuary',pen=>{
        const {g,box,glow,oval}=pen;
        box(-1200,-1000,2400,1100+h,ramp(g,0,-335,0,h,'#423a64','#da6760','#fcbe7c'));
        glow(-258,h-122,217,'#ffd972',.82);
        oval(-258,h-122,48,48,'#fff7cb');
        ridge(pen,-1200,h,2400,156,'#98595d',3);
        ridge(pen,-1200,h,2400,97,'#583b5d',9);
        for(let i=0;i<4;i++)cottage(pen,-453,h-i*39,1.34-i*.23,'#342f44','#513049','#ffa554');
      },{distance:.11,defocus:.6});
      glow(-60,-88,558,'#e78750',.96);
      box(-1400,h,2800,1200,ramp(g,0,h,0,h+413,'#ad6760','#464372','#202747'));
      for(let i=0;i<129;i++) {
        const x=Math.cos(i*47)*511+Math.sin(t+i)*7;
        line([x,h+i*4,x+44,h+i*4], Math.abs(x)<93?'#dc985f8c':'#586095',3);
      }
      for(let i=0;i<35;i++){
        const x=-273+18*Math.sin(11*i+t),v=h+i*5;
        line([x,v,x+34+i,v],'#ffe1a1ab',2.4);
      }
      for(let i=0;i<9;i++){
        const x=282+67*b+6*Math.sin(t*3+i),y=h+47+i*6;
        line([x-41+i*3,y,x+46-i*6,y],'#fdc28e7a',2.6);
      }
      g.save();g.translate(282+67*b,h+23+3*Math.sin(t));
      path('M-68 0H68L37 21H-48Z','#291f35');
      path('M0 -103L-61 -4H0Z M6 -78L48 -4H6Z','#fff1c7');
      line([2,-113,2,0],'#4a2931',4);g.restore();
      g.save();g.translate(0,tall?55:0);
      const eye='M-181 45 Q-20 -97 181 45 Q14 176 -181 45Z';
      path(eye,'#ffe9bf','#171c38',11);
      g.save();g.clip(new Path2D(eye));
      const x=-68+143*b+pulse*(Math.max(-108,Math.min(108,point[0]))-75);
      oval(x,44,61,62,'#586095',0,'#171c38',7);
      for(let i=0;i<48;i++)line([x,44,x+56*Math.sin(i*2.4),44+56*Math.cos(i*2.4)],i%2?'#c1defb75':'#16274caf',3);
      oval(x,44,39,40,'#171c38');oval(x-24,13,12,12,'white');
      g.restore();
      // A tiny river scene appears inside the iris as focus settles.
      g.save();g.translate(x,44+2*Math.sin(2*t));g.globalAlpha*=b;
      path('M-29 11H30L18 20H-18Z','#dc985f');
      path('M-1 -29L-23 7H-1Z M4 -20V7H24Z','#fffaed');
      g.restore();g.restore();
      g.save();
      g.translate(120*(1-a),99*(1-a)-(tall?34:0));g.rotate(.57*(1-a));
      path('M369 -106 L183 -113 Q84 -183 -3 -156 L-138 -135 Q-165 -125 -149 -111 L-184 -102 Q-202 -86 -180 -78 Q-191 -52 -161 -51 L-145 -53 Q-142 -31 -110 -37 L-14 -51 L-91 -24 Q-116 -2 -68 1 L38 -24 Q94 -27 139 -53 L369 -17Z',ramp(g,0,-159,0,-23,'#ffe9af','#ffb675','#d3724d'),'#743b32',5);
      for(let i=0;i<3;i++) line([[-149,-180,-145][i],[-111,-78,-53][i],-15,-128+i*26,24,-125+i*26],'#b96945',4);
      path('M158 -142 Q125 -95 156 -35 L1370 141 V-183Z','#326391','#e5bc66',7);
      g.restore();
      glow(-28,-32,321,'#fff5cc',.93*(1-a));
    },
  });
}
