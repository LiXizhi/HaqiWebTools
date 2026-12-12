// 战 · Top 145 · see docs/top145_zhan.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, speck, shadow, grain } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'zhan', glyph: '战', pinyin: 'zhàn', rank: 145, board: 'stone',
  groups: '111112222',
  compare: '戰战',
  colors: ['#341721', '#fbd173', '#fff2be', '#cc3c26'],
  title: '小鼓手的挑战',
  subtitle: '小鼓两下，大鼓三下，来接一段节拍。',
  note: '以鼓乐比赛讲“挑战”，鼓是故事里的道具。',
  open: '庙会开场，小鼓手今天想试一段新节拍。',
  acts: [
    ['小鼓', '敲两下小鼓', '先在小鼓上敲两下，看看亮起几颗鼓钉。', [-151,-64,-151,52], 2],
    ['大鼓', '接上三拍', '再敲三下大鼓，接住小鼓的节拍。', [109,-79,109,52], 3],
  ],
  history: '“战”的繁体是“戰”。《说文》说，左边的“單”提示古时的读音。',
  structure: '今天左边写“占”，右边有一道长长的斜钩。',
  write: '写完左边的占，右边写横、斜钩、撇、点。',
  words: [
    '挑战：试试没打过的新节拍。',
    '迎战：两队鼓手准备好比一比。',
    '战胜：我战胜了上台时的紧张。',
  ],
  end: '一段新节拍，送给敢上台的你。',
  again: '点一下，让彩绸飞起来',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-151,-128,-151,-22],[27,12,27,54]],
      [[-157,-72,-55,-72],[27,32,46,32]],
      [[-207,33,-207,127],[12,52,16,81]],
      [[-207,46,-86,46,-86,121],[16,53,44,53,42,78]],
      [[-202,114,-86,114],[17,78,43,78]],
      [[-6,-119,218,-119],[47,41,87,35],'#a4f2ec'],
      [[41,-151,67,-54,192,127,242,53],[55,9,60,46,76,76,91,84,92,68],'#a4f2ec'],
      [[215,-95,1,93],[81,46,69,66,47,84],'#a4f2ec'],
      [[166,-121,193,-86],[74,13,85,21],'#a4f2ec'],
    ],
    paint({still,g,tall,t,a,b,pulse,point,glow,path,line,oval,box}) {
      still('zhan',pen=>{
        const {g,box,line,oval,glow}=pen;
        box(-1200,-1090,2400,1210,shade(g,0,-521,0,106,'#341329','#98261f','#f39843','#602521'));
        const v=tall?-342:-244;
        box(-1020,v-116,2040,123,'#321329');
        for(let j=-17;j<=17;j++){
          const x=69*j;
          line([x,v-117,x+11,v],'#6e3838',14);
          oval(x,v,28,13,'#5d2928',0,'#bd8447',4);
          if(j%2===0)continue;
          line([x,v,x,v+93],'#ff9f53',4);
          glow(x,v+84,112,'#ff9b40',.89);
          oval(x,v+84,37,51,'#dd3d21',0,'#ffc45c',4);
          oval(x,v+84,21,48,'#ff741f',0,'#ffc048',2);
          line([x-12,v+137,x+12,v+137],'#652124',9);
        }
        for(let i=0;i<69;i++){
          const x=i*24-803,v=14+43*speck(i);
          oval(x,v+64,42,68,i%5?'#56202c':'#16505a');
          oval(x,v,23,26,'#c17a54');oval(x-7,v-12,25,21,'#331731');
          oval(x-14,v-31,13,14,'#3c1a24');
        }
        box(-1200,95,2400,1080,shade(g,0,95,0,428,'#c57137','#6b2423','#321729'));
        for(let i=-13;i<14;i++)line([i*75,101,i*205,627],'#2e142063',5);
        grain(pen,-999,123,1998,444,656,'#ffa84b29','#39122149');
      },{distance:0.27,defocus:2.75});
      glow(0,-175,559,'#bd5b28',.86);
      const y=tall?-272:-168;
      for(let i=-8;i<=8;i++){
        const x=86*i,v=y-66+70*Math.cos(i*.39);
        line([x-43,v-7,x+43,v+7],'#e7ac62');
        path('M'+(x-43)+' '+(v-7)+' l86 14 -41 63Z',i%2?'#45a7ac':'#b63621');
      }
      for(let j=0;j<6;j++)box(-980,109+j*j*21,1960,4,'#ffbe614d');
      for(const d of [-1,1]){
        const n=d<0?2:3,p=d<0?a:b,r=d<0?.77:1;
        g.save();g.translate(d<0?-138:108,d<0?31:-5);g.scale(r,r);
        shadow(g,6,157,178,31);
        for(const j of [-1,1])line([j*66,61,j*84,151],'#e7ad55',19);
        line([-72,126,72,126],'#9a4b29',18);
        oval(0,18,125,122,'#8b291c',0,'#431d29',5);
        const throb=10*Math.abs(Math.sin(p*n*Math.PI));
        oval(0,0,127+throb,127+throb,'#c64524',0,'#ffd675',7);
        oval(0,0,94+throb,94+throb,'#f1cd87',0,'#ffdba3',4);
        for(let k=0;k<18;k++){
          const radius=48+speck(k)*39;
          oval(0,0,radius+throb,radius+throb,null,0,k%3?'#fff5c357':'#c9803f2f',1);
        }
        if(throb>1)oval(0,0,19+6*throb,19+6*throb,null,0,'#fff7c6ad',5);
        for(let j=0;j<20;j++){
          const q=j*Math.PI/10, x=111*Math.sin(q),v=-111*Math.cos(q);
          oval(x,v,7,7,'#71301e');oval(x-1,v-2,6,6,'#db8f32');oval(x-2,v-3,3,3,'#fff1a7');
        }
        for(let j=0;j<n;j++){
          const x=(j-(n-1)/2)*48;
          if(p*n>=j+.94)glow(x,0,51,'#fffaba',1);
          oval(x,0,19,19,p*n>=j+.94?'#fffa9e':'#af4b2d',0,'#864116',3);
        }
        g.restore();
      }
      if(pulse)for(let i=0;i<19;i++){
        const x=point[0]+Math.cos(i*7)*(1-pulse)*249,v=point[1]-187*Math.sin(pulse*Math.PI)+i*8;
        line([x,v,x+19*Math.cos(t+i),v+23,x+3,v+52],i%2?'#ffd768':'#5ce4dd',7*pulse);
      }
    },
  });
}
