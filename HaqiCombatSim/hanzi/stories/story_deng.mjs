// 等 · Top 158 · docs/top158_deng.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, speck, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'deng', glyph: '等', pinyin: 'děng', rank: 158, board: 'bamboo',
  groups: '111111222333', compare: '竹寺等',
  colors: ['#1a2924','#ffce72','#fff6c8','#c44727'],
  title: '一样长的竹简',
  subtitle: '把竹简推齐，再用绳子把它们编成一册书。',
  note: '小竹简排整齐，帮我们记住相等的“等”。',
  open: '这些竹简放得高高低低，它们真的一样长吗？',
  acts: [
    ['排齐','把竹简推齐','把伸出来的竹简往上推，直到上端都靠住木尺。',[0,160,0,39],3],
    ['编册','拉紧两道绳','竹简两头都齐了。拉紧绳子，把它们编在一起。',[-184,32,184,32],3],
  ],
  history: '《说文》把“等”解释为排齐竹简。看看上边的竹字头。',
  structure: '“等”上面是竹字头，下面是寺。两边一样长，就说长度相等。',
  write: '竹字头的两边都是撇、横、点。最后写寸的点。',
  words: [
    '相等：七片竹简的长度相等。',
    '等分：从中间分，能把这根绳子等分成两段。',
    '等待：小蜗牛停在书边，等待同伴。',
  ],
  end: '等到了！两只小蜗牛一起看竹简。',
  again: '轻点竹简听一声轻响',
});

export default function createStory(RT, data) {
  let last,start;
  return makeStory(RT, data, meta, {
    durations: [1080,1160],
    lines: [
      [[-117,-198,-156,-129],[31,7,18,28]],
      [[-135,-167,-44,-167],[29,17,48,17]],
      [[-92,-165,-71,-129],[34,20,40,27]],
      [[39,-198,0,-129],[60,6,51,24]],
      [[21,-167,112,-167],[59,16,82,15]],
      [[64,-165,85,-129],[63,19,70,28]],
      [[-121,-99,121,-99],[33,35,67,34],'#9cefc0'],
      [[0,-96,0,-32],[50,27,50,47],'#9cefc0'],
      [[-181,-32,181,-32],[11,49,90,47],'#9cefc0'],
      [[-181,77,181,77],[21,62,79,60],'#ffae67'],
      [[175,77,175,136,144,124],[58,48,58,89,47,85],'#ffae67'],
      [[-77,101,-57,120],[35,70,42,77],'#ffae67'],
    ],
    paint({g,still,tall,t,reduced,word,finale,pulse,point,a,b,box,oval,path,line,glow,wash}) {
      if(word!==last){last=word;start=t;}
      const age=reduced?4:t-start;
      still('reeds',p=>{
        const {g,box,line,oval,path,glow,wash}=p;
        box(-1220,-1320,2440,2640,wash(-585,-555,495,394,'#557956','#285140','#102b28'));
        for(let j=-77;j<=77;j++)line([-1270,j*18,1270,j*18],'#0b302a87',4);
        for(let j=-45;j<=45;j++)line([j*34,-1300,j*34,1300],'#91a9674a',2);
        glow(-245,-196,523,'#ffe185',.36);
        for(const d of [-1,1])local(g,d*(tall?171:390),d*(tall?382:115),()=>{
          box(-61,-174,122,362,'#743623',16,'#bd7232',6);
          for(let i=-3;i<=3;i++)box(-55+i*16+46,-167,15,347,'#c8823b',6);
          for(const y of [-94,94])for(let i=-2;i<=2;i++)box(-67,y+6*i,134,6,'#fdce70',3,'#824520');
        },d*.27);
      });
      g.save();
      if(word>=0&&!tall){g.translate(0,85);g.scale(.77,.77);}
      shadow(g,12,68,303,213);
      for(const x of [-135,21]) local(g,x,-167,()=>{
        line([-14,0,98,0],'#315b29',15);line([-14,-3,98,-3],'#c4d55b',5);
        for(let j=0;j<3;j++)box(j*44-3,-9,6,18,'#b5c743',2);
        path('M21 -34Q6 22 -24 44Q-17 7 21 -34M42 -2Q67 2 69 43Q47 32 42 -2','#92c647','#294827',2);
      });
      box(-216,-115,432,21,'#a45b28',5,'#f1b460',3);
      for(let j=-10;j<=10;j++)line([j*19,-113,j*19,j%5?-106:-98],'#522320',2);
      const stop=RT.smooth(a);
      for(let i=0;i<7;i++){
        const x=(i-3)*48;
        const y=-94+Math.min([56,0,86,121,5,76,32][i],121*(1-stop));
        local(g,x,y,()=>{
          box(-23,0,46,232,wash(-24,0,24,0,'#8b542b','#f7c46b','#dfa34d','#b57539'),5,'#70371a',2);
          for(let j=0;j<10;j++){
            const u=37*speck(i*17+j)-18;
            line([u,6,u+1,222],'#72491638',1);
          }
          for(const h of [21,213])line([-21,h,0,h-2,21,h],'#955527a8',2);
        });
      }
      box(-196,138+121*(1-stop),392,15,'#b25d26',5,'#f5b456',2);
      if(a===1) {
        line([0,-89,0,-32],'#713813',4);
        oval(-67,110,7,16,'#452518',-.78);
      }
      for(const y of [-32,77]){
        for(let i=0;i<7;i++){
          const x=(i-3)*48;
          const slack=33*(1-RT.smooth(7*b-i));
          const cord='M'+(x-25)+' '+y+'q24 '+slack+' 50 0';
          path(cord,null,'#53331d',12);
          path(cord,null,'#b34929',7);
          path(cord,null,'#ffcf83',1.6);
          oval(x-24,y,3,8,'#603626');
        }
        line([168,y,175,y],'#c9612c',9);
      }
      if(word===0)for(const u of [-94,137])line([-169,u,169,u],'#fff6c8',5);
      if(word===1){
        // Divide the upper cord at its midpoint, which lies inside the fourth slip.
        line([-175,-32,0,-32],'#8cf9e0',10);
        line([0,-32,175,-32],'#ff8d70',10);
        glow(0,-32,36,'#fff1b7');
        line([0,-51,0,-13],'#fffce1',5);
      }
      line([175,77,175+34*(1-b),136,144+60*(1-b),124],'#b74a28',9);
      oval(174,77,11,11,'#e96836',0,'#ffd47c',3);
      if(word===2||finale!==null) for(const d of [-1,1]){
        const u=d===1&&word===2?RT.smooth(age/3):1;
        local(g,61+d*(49+199*(1-u)),183,()=>{
          g.scale(-d,1);
          oval(2,2,42,8,'#f6cd86');
          oval(30,-8,12,17,'#f5d88d');
          for(const k of [-1,1]) {
            line([30,-18,30+10*k,-33],'#ffd38e',4);
            oval(30+10*k,-33,4,4,'#2c1422',0,'#ffe496',2);
          }
          oval(-9,-19,25,25,d===1?'#db6636':'#36a195',0,'#ffd183',3);
          path('M-8 -16Q-1 -20 -9 -25C-28 -31 -24 0 -5 -4Q14 -12 3 -32',null,'#ffe591',3);
        });
      }
      g.restore();
      if(pulse)glow(...point,104,'#fff89d',pulse);
    },
  });
}
