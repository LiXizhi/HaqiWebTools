import { ramp, disk, shade, ridge } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top102_jun.md
export const meta = makeMeta({
  id: 'jun', glyph: '军', pinyin: 'jūn', rank: 102, board: 'stone',
  groups: '112222',
  compare: '軍军',
  colors: ['#16263a', '#f1c171', '#fff6ce', '#c44931'],
  title: '粮车到营', subtitle: '把粮食送进军营。',
  note: '帐篷只用来想象营地。',
  open: '月亮升起来，军营正等着这车米。',
  acts: [
    ['入营', '推车进营', '沿着车辙，把粮车推到帐前。', [-236, 78, -17, 78]],
    ['升灯', '升起营灯', '把灯升高，让大家看清粮袋。', [-24, 39, -24, -100]],
  ],
  history: '有的金文“軍”，外面一道弯，里面有車。',
  structure: '“軍”写成“军”，下面的車也简化了。',
  write: '先写秃宝盖，车的最后一笔是竖。',
  words: [
    '军营：军队驻扎的地方。',
    '行军：队伍在路上前进。',
    '军粮：给军队准备的粮食。',
  ],
  end: '米香飘出帐篷，大家开饭啦。', again: '点亮远处的营灯',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-143,-64,-177,28],[21,15,18,30]],
      [[-143,-64,18,-152,188,-63,159,-20],[22,16,82,16,77,30]],
      [[-112,47,74,47],[26,37,75,37],'#ffc568'],
      [[-48,38,-82,94,43,94],[47,26,32,55,73,55],'#ffc568'],
      [[-137,103,111,103],[16,71,85,71],'#ffc568'],
      [[-13,45,-13,145],[52,45,52,92],'#ffc568'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const moon=tall?-383:-224;
      still('camp',pen=>{
        const {g,box,glow,oval,line,path}=pen;
        box(-1200,-1090,2400,1150,ramp(g,0,-486,0,0,'#0b1226','#2b4960','#b39263'));
        glow(-137,moon,214,'#dfd7aa',.45);
        oval(-137,moon,41,41,'#fff6ce');
        for(let i=0;i<56;i++)oval(770*Math.sin(i),moon+146*Math.cos(i*23),2,2,'#d0d9e6');
        for(let i=-6;i<=6;i++){
          const x=i*177;
          path(`M${x-245} 0l245 ${-202+82*Math.cos(i*3)}L${x+265} 65Z`,'#243747');
        }
        ridge(pen,-1150,0,2300,105,'#21323e',0);
        box(-1400,-4,2800,1210,ramp(g,0,0,0,401,'#735338','#47342c','#251f25'));
        for(let j=0;j<21;j++) {
          const x=89*(j-10),y=17+24*Math.cos(j*11);
          g.save();g.translate(x,y);g.scale(.67+.35*Math.sin(j*4),.8);
          path('M-65 13L-42 -31L0 -68L44 -29L66 12Z','#998373','#422b20');
          path('M-24 13L0 -57L23 12Z','#433123');
          glow(0,-10,49,'#ff952e',.72);
          line([0,-57,45,-27,80,9],'#d6b788',2);
          g.restore();
        }
        for(let j=0;j<483;j++){
          const x=734*Math.cos(48*j),y=66+(31*j)%790;
          oval(x,y,2+j%8,1+j%3,j%2?'#e3ba8359':'#1e151575',j*.45);
        }
      },{distance:.13,defocus:.9});
      shade(g,13,62,243,45,.8);
      for(const d of [-1,1])for(let i=0;i<=6;i++){
        const x=d*(198+i*78),y=12+i*(tall?30:16);
        line([x,y,x,y-72],'#271c17',6);
        box(x-9,y-77,18,28,'#db7b43',5);
        glow(x,y-65,39+52*pulse,'#ffb83a',.49+.48*pulse);
      }
      path('M-190 47L-145 -62L18 -155L183 -65L218 47Z',ramp(g,-141,-154+b*52,134,51,'#664830','#e1b580','#c88545','#523126'),'#eecc94',4);
      path('M-65 47L18 -144L88 47Z','#553223');
      for(const d of [-1,1])line([18,-147,18+d*101,47],'#8a5037',7);
      for(const d of [-1,1])for(let i=0;i<6;i++){
        const x=18+d*(109+i*14);
        line([18,-139,x,43],i%2?'#71472f6f':'#ffe8c65c',3);
      }
      line([-151,-61,183,-61],'#76432b',10);
      for(const y of [126,153])line([-861,y+28,134,y],'#795530',10);
      shade(g,219*a-236,149,141,23,.75);
      g.save(); g.translate(219*a-236,78);
      for(let i=0;i<3;i++){
        const x=i*54-54;
        oval(x,-24,34,38,disk(g,x-12,-41,56,'#f0d085','#b9804b','#543328'),0,'#76432b',4);
        line([x-9,-60,x+10,-60],'#f8d781',6);
      }
      box(-95,-30,187,48,'#864526',5,'#361f1b',5);
      for(const d of [-1,1]){
        g.save();g.translate(57*d,30);g.rotate(5*a);
        oval(0,0,36,36,'#583723',0,'#2f201b',8);
        for(let i=0;i<4;i++){line([-33,0,33,0],'#d79d59',5);g.rotate(Math.PI/4);}
        oval(0,0,10,10,'#53331e');g.restore();
      }
      g.restore();
      const y=28-126*b;
      line([-24,-169,-24,y],'#e8cc88',4);
      box(-46,y-28,44,58,'#ffc85d',10,'#68371d',5);
      for(const d of [-1,1])line([-47,y+d*25,-1,y+d*25],'#6b3325',7);
      glow(-24,y,50+b*147,'#ffb042',.67);
    },
  });
}
