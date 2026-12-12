import { ramp, disk, ridge, spray } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top077_ding.md
export const meta = makeMeta({
  id: 'ding', glyph: '定', pinyin: 'dìng', rank: 77, board: 'bamboo',
  groups: '11122222',
  compare: '宀正定',
  colors: ['#171f3a', '#ffbb61', '#fff6da', '#c14a36'],
  title: '雪夜灯定', subtitle: '掩窗，等灯静下来。',
  note: '雪屋悬灯是安定的比喻。',
  open: '雪花飘进屋里，灯笼晃个不停。',
  acts: [
    ['掩窗', '合上木窗', '把两扇窗合拢，挡住风雪。', [-153, 24, -24, 24]],
    ['稳灯', '扶稳灯笼', '轻轻扶住灯，灯影慢慢定住了。', [93, 1, 0, 84]],
  ],
  history: '甲骨文的“定”有屋顶形的宀，正提示读音。',
  structure: '宝盖头留下了，下面的正变了样。',
  write: '宝盖头写三笔，最后一捺向右伸。',
  words: [
    '安定：风停了，心也踏实了。',
    '固定：把窗扣扣牢。',
    '约定：说好明天一起玩雪。',
  ],
  end: '屋外雪还在下，屋里一片暖。', again: '轻点让灯光更暖',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-16,-173,0,-140],[44,8,53,17]],
      [[-199,-42,-224,-10],[22,21,18,35]],
      [[-199,-42,0,-145,207,-42,186,-19],[20,22,50,16,82,22,80,35]],
      [[-141,-18,141,-18],[26,41,74,41],'#ffbb61'],
      [[0,-18,0,102],[49,41,49,76],'#ffbb61'],
      [[0,47,111,47],[49,58,73,58],'#ffbb61'],
      [[-122,34,-122,117,-173,130],[31,52,27,72,13,88],'#ffbb61'],
      [[-117,56,-29,114,174,130],[28,64,52,83,90,88],'#ffbb61'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      still('forest',pen=>{
        const {g,box,oval,path,glow,line}=pen;
        const y0=tall?-501:-255;
        box(-1200,-1200,2400,2400,ramp(g,0,-500,0,500,'#162841','#7196b8','#c2d5ee'));
        glow(229,y0,266,'#c6e1fd',.57);
        oval(229,y0,49,49,'#deedff');
        ridge(pen,-1170,-41,2340,280,'#597592',9);
        for(let i=-8;i<=8;i++) {
          const x=i*90+33, y=(tall?-411:-236)+127*Math.cos(i*9);
          for(let k=0;k<7;k++) {
            const w=39+14*k;
            path(`M${x-w} ${y+k*69}l${w} -140l${w} 140Z`,i%2?'#2c4866':'#19354f','#7699bd',4);
            for(let j=-5;j<=5;j++){
              const cx=x+j*w/5, cy=y+k*69-140+28*Math.abs(j);
              oval(cx,cy,w*.19,7,'#b8cae1',.48*Math.sign(j));
            }
          }
        }
        path('M-1400 183 Q-733 13 -148 160 Q601 53 1400 165V1300H-1400Z','#87a4c4');
        for(let j=0;j<42;j++){
          const x=78*Math.sin(.34*j)+19*(j%2?1:-1),v=185+j*18;
          oval(x,v,8+j*.14,11+j*.19,'#6381a7',j%2?.28:-.28);
          oval(x-2,v+3,7+j*.14,8+j*.19,'#c8d7e6',j%2?.28:-.28);
        }
        for(const d of [-1,1]){
          path(`M${335*d} 139l${450*d} 340l${-329*d} -36Z`,'#314d713f');
          for(let i=0;i<6;i++)spray(pen,d*(280+49*i),176+33*i,64+17*i,d*.63,'#264d60','#e6f3ff');
        }
        oval(0,146,259,28,'#34476b');
        box(-179,-43,358,183,'#81392b',8);
        box(-141,-15,282,125,'#18213c');
        path('M-232 -36 Q-94 -83 0 -162 Q96 -76 232 -36 L196 -13 H-196Z','#243152','#bb8351',7);
        path('M-242 -52 Q-99 -97 0 -175 Q99 -97 242 -52 Q227 -23 188 -39 L0 -128 L-188 -39 Q-227 -23 -242 -52','#e2edff');
        for(let i=-10;i<=10;i++){
          const x=i*19,y=-31+9*Math.cos(i*2);
          line([x,y,x+2,y+14+12*Math.sin(i*13)],'#cfeaffb3',4);
          oval(x,y-3,10,6,'#c1d6ea');
        }
      });
      glow((1-b)*34*Math.sin(t*2),156,153+24*b,'#ffc178',.31+.23*b);
      for(let i=0;i<100;i++) {
        const y=((i*157+t*73)%1391)-724,x=650*Math.sin(i*81)+42*Math.sin(t+i);
        oval(x,y,2+i%4,2+i%4,'#eef7ffc5');
      }
      for(const d of [-1,1]) {
        const x=d*(208-a*137);
        box(x-71,-14,142,126,'#f6be67',2,'#5f231b',8);
        for(let j=-1;j<=1;j++) {
          line([x+39*j,-13,x+39*j,111],'#92452c',6);
          line([x-70,48+35*j,x+70,48+35*j],'#92452c',6);
        }
      }
      box(-191,115,382,24,'#773221',3,'#4f2117',4);
      g.save();g.translate(0,-37);g.rotate((1-b)*(.63-.22*a)*Math.cos(t*3));
      line([0,0,0,167],'#f3bc48',5);
      for(let i=-2;i<=2;i++)line([0,146,i*5,179],'#de4935',4);
      glow(0,87,151+pulse*145,'#ff942e',.57+b*.29);
      oval(0,87,59,55,disk(g,-5,66,71,'#fff199','#ed6d27','#a2271b'),0,'#631e15',4);
      for(const w of [45,31,15])oval(0,87,w,53,'#fd773b',0,'#f4b050',3);
      for(const d of [-1,1])box(-25,80+52*d,50,14,'#6e2819',3,'#e4a944');
      glow(0,87,54+pulse*45,'#fff0a6',.82);g.restore();
    },
  });
}
