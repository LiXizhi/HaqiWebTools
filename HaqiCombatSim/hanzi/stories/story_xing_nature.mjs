import { ramp, disk, shade, grain, spray } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top122_xing_nature.md
export const meta = makeMeta({
  id: 'xing_nature', glyph: '性', pinyin: 'xìng', rank: 122, board: 'silk',
  groups: '11122222',
  compare: '心生性',
  colors: ['#322035', '#f6c47e', '#fff4cf', '#b84635'],
  title: '两只猫的性情', subtitle: '一只爱玩，一只爱静。',
  note: '小猫演的是性情。',
  open: '同一只绣球，两只猫会怎么做？',
  acts: [
    ['滚球', '滚动绣球', '绣球滚了，花猫伸爪去追。', [-230, 98, -32, 98]],
    ['轻抚', '摸摸灰猫', '灰猫眯起眼，更爱安静地趴着。', [119, -97, 119, 6]],
  ],
  history: '《说文》讲“性”，心表意，生提示读音。',
  structure: '心在左边变成竖心旁，右边写生。',
  write: '竖心旁先写左点、右点，再写竖。',
  words: [
    '性格：花猫活泼，灰猫文静。',
    '个性：每只猫都有自己的特点。',
    '耐性：慢慢等，不着急。',
  ],
  end: '你喜欢怎么玩？', again: '点一下让绣球弹起',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-159,-111,-186,-64],[14,35,10,54]],
      [[-75,-106,-57,-55],[31,32,38,41]],
      [[-122,-84,-122,105],[24,10,24,91]],
      [[94,-76,55,-21],[51,17,41,42],'#a6cee9'],
      [[65,9,202,9],[47,35,82,35],'#a6cee9'],
      [[51,71,193,71],[47,57,78,57],'#a6cee9'],
      [[121,-61,121,91],[64,10,64,87],'#a6cee9'],
      [[27,112,247,112],[35,86,92,86],'#a6cee9'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const y=tall?-203:-148;
      still('salon',pen=>{
        const {g,oval,box,line,glow}=pen;
        box(-1200,0,2400,1220,ramp(g,0,0,0,337,'#805139','#3d2020'));
        for(let i=0;i<12;i++)line([-1200,i*81,1200,i*81],'#37191e',5);
        grain(g,-977,0,1940,981,584);
        box(-1400,-1100,2800,1120,'#87493d');
        glow(0,y,548,'#ffdb94',.81);
        g.save();g.globalAlpha=.29;
        for(let i=-5;i<=5;i++)spray(pen,i*167,11,410+211*Math.cos(81*i),i*.19,'#243525','#bfca84');
        g.restore();
        for(let i=-9;i<=9;i++){
          const x=i*79;
          line([x,-1200,x,20],'#4f2225',10);
          line([x,y,x+39,y-42,x+79,y,x+39,y+42,x,y],'#4f2225',7);
        }
        box(-1400,9,2800,27,'#5c2f2d');
        oval(0,103,461,124,'#9f482e',0,'#f0b354',6);
        oval(0,103,421,102,'#b85b3c',0,'#ffdb94',3);
        for(let i=0;i<140;i++){
          const theta=2*Math.PI*i/140;
          line([426*Math.cos(theta),103+105*Math.sin(theta),451*Math.cos(theta+.016),103+119*Math.sin(theta+.016)],i%2?'#fbd284':'#6b2920',3);
        }
        for(let i=0;i<13;i++)oval(0,103,411-12*i,99-3*i,null,0,'#ffc56138',1.7);
        for(let i=0;i<3;i++){
          const x=-420+i*51;
          shade(g,x,96,44,17,.53);
          oval(x,71,25,29,'#1c796a',0,'#a3ba7f',3);
          for(let j=0;j<5;j++)line([x-16,53+j*7,x+19,59+j*5],'#b3d9958f',2);
        }
      });
      for(const d of [-1,1]){
        const calm=d===1,fur=calm?'#64738c':'#f0a459';
        g.save();g.translate(calm?124:-151+30*a,0);
        shade(g,0,117,135,37,.82);
        if(calm)for(let i=0;i<4;i++)oval(0,124-i*8,125-i*3,31,'#eeb568',0,'#8e5629');
        path('M48 74 Q139 52 106 -38',null,fur,28);
        oval(0,calm?57:44,79,calm?41:67,fur);
        oval(0,58,46,39,'#ffe1bd');
        for(const side of [-1,1])oval(side*44+(calm?0:29*a),calm?80:96,calm?26:22,15,'#fff0cf');
        g.translate(0,(calm?-11+29*b:-36)+3*Math.sin(t*2));
        g.rotate(calm?.08*b:-.22*a);
        path('M-68 -9L-66 -76L-18 -39H22L63 -76L67 -7Z',fur);
        for(const side of [-1,1])oval(side*54,-41,8,18,'#cf7e75',side*.41);
        oval(0,0,77,58,disk(g,-10,-32,103,calm?'#a5afb7':'#ffce81',fur,calm?'#404551':'#9d5635'));
        for(let i=0;i<7;i++){
          const u=i*18-54;
          line([u,-36,u*.94,-29],'#69312b36',3);
        }
        for(const side of [-1,1]){
          oval(side*16,21,25,17,'#fff0cf');
          oval(side*35,0,8,13-11*(calm?b:0),'#292133');
          if(!calm||b<.64)oval(side*35-2,-6,3,3,'#fff9d2');
          for(let j=0;j<3;j++)line([side*47,11+j*7,side*93,8+j*11],'#fff0cf',2);
          line([side*17,-49,side*12,-29],'#4f262d80',8);
        }
        oval(0,12,9,6,'#9b5752');g.restore();
      }
      shade(g,-230+198*a,135,51,12,.66-.41*Math.sin(Math.PI*pulse));
      g.save();g.translate(-230+198*a,101-114*Math.sin(Math.PI*pulse));
      g.rotate(5*a+9*pulse);oval(0,0,32,32,'#c22b44',0,'#ffda91',4);
      for(let j=0;j<6;j++)oval(0,0,29,11,null,j*.525,'#ffb051',1.5);
      for(let i=0;i<3;i++){line([-30,0,30,0],'#ffda91',5);g.rotate(Math.PI/3);}
      oval(0,0,10,10,'#3caeab');g.restore();
    },
  });
}
