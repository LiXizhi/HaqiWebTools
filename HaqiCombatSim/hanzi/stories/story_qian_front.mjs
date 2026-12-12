import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, fleck, ridge, eaves, gleam } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'qian_front', glyph: '前', pinyin: 'qián', rank: 93, board: 'bamboo',
  groups: '111222233',
  compare: '歬前',
  colors: ['#122b3c', '#fdc466', '#ffecc5', '#ce5432'],
  title: '小舟往前划', subtitle: '前面有座石拱桥。',
  note: '乘舟是“歬”的一种解释，桥是故事里的景物。',
  open: '桥洞里漏出一点金光，是谁在等我们？',
  acts: [
    ['划船', '向前划', '船头朝右，往右划就是向前。', [-205,70,0,70]],
    ['过桥', '穿过桥洞', '穿过桥洞，前面又亮起两盏灯。', [0,70,145,70]],
  ],
  history: '古人用“歬”表示前进。一种解释是，上面像脚，下面像舟。',
  structure: '后来写作“前”。看，长横下面，右边有个立刀旁。',
  write: '先写点、撇、横，最后一笔是竖钩。',
  words: ['前面：船头前面有盏灯。', '前进：小船迎着风前进。', '以前：以前，我还不会划船。'],
  end: '回头看，刚才在前面的桥，已经在身后了。', again: '点一点，水面荡开金波',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[40,-111,57,-83],[34,9,43,18]], [[244,-111,227,-83],[66,7,57,18]],
      [[-270,-64,-130,-64,30,-64],[12,28,91,28]],
      [[97,26,97,72],[26,40,26,83]], [[98,26,116,5,155,5,173,26,173,72,150,72],[26,40,47,40,47,84,40,80]],
      [[104,36,167,36],[27,54,47,54]], [[103,50,167,50],[27,67,47,67]],
      [[-204,33,-204,89],[60,42,60,70]], [[-34,33,-34,89,-55,89],[76,33,76,87,66,82]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,line,oval,path,glow,box,pulse,point}=pen;
      const y = tall ? -90 : 0;
      pen.still('river hamlet',p=>{
        p.box(-1200,-1250,2400,1320,ramp(p,0,-460,0,38,'#091525','#25445b','#f1a276'));
        ridge(p,y-12,181,9,'#35435888');
        ridge(p,y,142,3,'#264052aa');
        for(let i=-9;i<10;i++)eaves(p,118*i,-76,.4+.54*fleck(i),'#23374b','#5b6b70','#dec889');
      },{distance:0.23,defocus:1.6});
      glow(-40,y-114,470,'#ec9561',.5);
      oval(-40,y-114,50,50,'#ffecc5');
      for(let i=-6;i<=6;i++) {
        const x = 190*i-70*a-110*b;
        oval(x,80,170,132+Math.sin(i*22)*24,'#234855');
      }
      box(-1500,65,3000,1200,ramp(pen,0,74,0,504,'#102332','#418282','#122e40'));
      for(let j=0;j<115;j++) {
        const x=((j*137+85*Math.cos(t*.45)+1250)%1350)-675;
        const h=70+(j*287%423);
        line([x,h,x+29+(h-70)*.13,h], j%6?'#9eeed943':'#fdc4669a',3);
      }
      const bridge=132-132*a-119*b;
      g.save();
      g.translate(bridge,0);
      path('M-1550 92 L-1550 -64 H1550 V92 H85 V32 A85 70 0 0 0 -85 32 V92Z','#162334');
      for(let i=-26;i<=26;i++) {
        box(i*55,-87,9,27,'#162334',4);
        if(Math.abs(i)>2) {
          box(i*55-21,-51,48,13,'#1d2c40',3);
          box(i*55-37,-32,48,12,'#1d2c40',3);
        }
      }
      line([-1550,-83,1550,-83],'#c99e77',6);
      path('M-85 90 V32 A85 70 0 0 1 85 32 V90',null,'#d1b483',5);
      for(let j=-7;j<=7;j++){
        const r=j*.22;
        line([85*Math.sin(r),32-70*Math.cos(r),100*Math.sin(r),32-89*Math.cos(r)],'#375266',5);
      }
      g.restore();
      const x=-205+205*a+135*b;
      g.save();
      gleam(pen,x+78,98,t,39,'#ffd578');
      for(let j=0;j<5;j++){
        const d=(t*.52+j*.2)%1;
        oval(x-106-d*113,96+28*d,30+64*d,5+10*d,null,.02,'#aed5cc76',3*(1-d));
      }
      g.translate(x,Math.sin(t*2)*3);
      g.rotate(.021*Math.cos(t*2.2));
      oval(0,101,113,9,'#122b3c68');
      path('M-99 56 Q-12 87 111 54 L72 93 H-69Z','#98391f','#ec9561',4);
      path('M-38 65V26 Q-38 0 0 0 T38 26 V65Z','#162334','#ec9561',5);
      for(let i=0;i<5;i++)line([-32,19+i*11,32,19+i*11],'#ca744b',4);
      for(let k=-2;k<=2;k++)line([k*13,14,k*13,61],'#d9a263',2);
      line([-50,48,-81,85,-141+16*Math.sin(t*3),120],'#ddb478',4);
      line([58,73,58,9,79,9],'#402227',5);
      glow(78,28,90,'#fdc466',.77);
      oval(78,28,13,18,'#ffecc5');
      g.restore();
      for(const cx of [49,235]) {
        g.save();
        g.globalAlpha=b;
        if(b>.9)gleam(pen,cx,119,t*.84,38,'#ffc56f');
        line([cx,-1240,cx,-122],'#402227',3);
        glow(cx,-99,97,'#fdc466',.75);
        oval(cx,-99,24,28,'#db5f36');
        oval(cx,-99,14,28,'#ffcb73');
        line([cx,-69,cx,-54],'#ec9561',4);
        g.restore();
      }
      if(pulse) oval(point[0],Math.max(point[1],96),151*(1-pulse),22*(1-pulse),'transparent',0,'#ffecc5',5*pulse);
    },
  });
}
