// 美 · Top 151 · docs/top151_mei.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, speck, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'mei', glyph: '美', pinyin: 'měi', rank: 151, board: 'silk',
  groups: '111111222', compare: '美',
  colors: ['#241226','#ffc264','#fff0ce','#bc352e'],
  title: '小小羽冠亮相了',
  subtitle: '帮小舞者戴上羽冠，展开一双彩袖。',
  note: '舞台上的羽冠是想象的装扮。',
  open: '锣鼓就要响了，小舞者的帽子上还缺一对彩羽。',
  acts: [
    ['戴冠','把彩羽送上帽子','把一对彩羽插进帽子正中的金扣。',[-195,-75,0,-82],2],
    ['展袖','向两边展袖','顺着右袖向外拉，两只袖子一起展开。',[46,79,205,19],3],
  ],
  history: '甲骨文的“美”像一个人，头上戴着漂亮的装饰。',
  structure: '借彩羽记住点和撇，再看下边舒展开的“大”。',
  write: '上面三横有长短。写到下面的“大”，撇和捺要舒展。',
  words: [
    '美丽：彩羽在灯下闪着美丽的光。',
    '精美：衣袖上绣着精美的小花。',
    '赞美：观众送来鲜花，赞美她的舞姿。',
  ],
  end: '小舞者笑了。再送她一朵花吧！',
  again: '轻点舞台送花',
});

export default function createStory(RT, data) {
  let bouquetStart;
  return makeStory(RT, data, meta, {
    diagram: 'M15 6Q20 23 50 30Q80 23 85 6M33 5L50 30L67 5M22 44Q50 49 78 44M50 30V58L18 89M50 58L82 89',
    durations: [1150,920],
    lines: [
      [[-81,-174,-35,-129,0,-82],[34,9,43,20]],
      [[81,-174,35,-129,0,-82],[63,8,54,21]],
      [[-47,-95,47,-95],[26,27,74,27]],
      [[-53,-80,53,-80],[32,39,68,39]],
      [[0,-105,0,-65],[50,27,50,51]],
      [[-61,-64,61,-64],[18,51,82,51]],
      [[-203,19,-56,19,56,19,203,19],[24,64,76,64],'#4ae0ca'],
      [[0,23,0,78,-78,168],[48,54,45,73,18,92],'#4ae0ca'],
      [[0,78,78,168],[52,66,69,85,88,91],'#4ae0ca'],
    ],
    paint({g,still,tall,t,a,b,word,finale,pulse,point,box,line,oval,path,glow,wash,opacity,reduced}) {
      if (word !== 2) bouquetStart = undefined;
      else bouquetStart ??= t;
      still('stage',p=>{
        const {g,box,line,oval,path,glow,wash}=p;
        box(-1250,-1320,2500,2640,wash(0,-490,0,340,'#170f27','#6b2443','#e58257','#402234'));
        glow(-76,-134,401,'#ffc264',.54);
        for(let i=0;i<96;i++) {
          const x=1540*speck(i)-770,y=495*speck(i+7)-380;
          glow(x,y,11+speck(i+4)*25,'#ffd99b',.4);
        }
        box(-1250,152,2500,1000,wash(0,152,0,520,'#632537','#df804b','#561728','#240f24'));
        for(let i=-16;i<=16;i++)line([i*45,152,i*294,950],'#38122955',2);
        for(const d of [-1,1]) local(g,0,0,()=>{
          g.scale(d,1);
          for(let j=0;j<6;j++)local(g,(tall?272:349)+j*57,0,()=>{
            path('M-350 -880Q-270 -260 26 -72Q-26 14 -59 231Q29 267 120 223L97 -880Z',wash(-125,0,50,-30,'#380f2f','#a52a40','#da483e','#5a1230'),'#f6af5b',4);
            box(-6,-82,75,22,'#f6be69',11);
          });
          const y=tall?-344:-209,x=tall?154:289;
          line([x,-900,x,y+69],'#ffc264',3);
          glow(x,y,128,'#ff923a');
          oval(x,y,38,51,'#ed422a',0,'#ffd897',3);
          oval(x,y,19,50,null,0,'#ffbf6d',3);
          for(const s of [-1,1])box(x-20,y+s*48-4,40,8,'#faa74e',4);
        });
      });
      function flower(x,y,s,c) {
        local(g,x,y,()=>{
          for(let k=0;k<6;k++) {g.rotate(Math.PI/3);oval(0,-10,7,10,c);}
          oval(0,0,6,6,'#ffe68f');
        },0,s);
      }
      // Keep the headpiece below the word scroll, with feet on the stage.
      g.save();
      if (word >= 0 && !tall) { g.translate(0,58); g.scale(.78,.78); }
      shadow(g,0,174,174,27);
      for(const d of [-1,1]) local(g,0,0,()=>{
        g.scale(d,1);
        line([27,92,74,162],'#3c1330',31);
        oval(81,165,28,11,'#98132c',0,'#ffd476',3);
        const reach=46+159*b,drop=79-60*b;
        oval(reach,drop,18,11,'#ffcf99',-.36);
        path('M19 12 Q'+reach*.62+' '+(drop-15)+' '+(reach-13)+' '+(drop-12)+' l12 71 Q'+reach*.62+' '+(drop+105)+' 12 49Z',wash(41,22,64,140,'#8f182e','#ff5745','#c31f44','#710f34'),'#ffd886',3);
        line([reach-23,drop-6,reach-12,drop+58],'#53d5c5',10);
        if(word===1)glow(reach-44,drop+32,67,'#ffff71',.84*opacity);
        flower(reach-44,drop+32,.82,'#fff0ce');
      });
      path('M-31 7Q-52 15 -29 75L-96 145Q0 171 96 145L29 75Q50 12 31 7Z',wash(-93,125,99,114,'#5c1642','#ee3946','#ff7660','#b91e40','#500e33'),'#ffdb89',4);
      line([-23,8,0,40,24,8],'#ffe7a1',10);
      box(-35,65,70,18,'#228f91',6,'#ffc264',3);
      for(let i=-2;i<=2;i++)flower(i*31,136-i*i*2,.57,'#ffd389');
      oval(0,-31,71,69,'#27142d');
      oval(0,-28,57,49,'#ffcc99');
      for(const d of [-1,1]){
        oval(d*21,-28,6,10,'#251424');oval(d*21-2,-32,2,3,'#fffbe4');
        oval(d*37,-14,10,5,'#f38568');
        oval(d*57,-87,24,25,'#27142d');
        line([d*61,-63,d*66,-20],'#ffdb80',3);
        oval(d*66,-16,6,10,'#49e4cc');
      }
      path('M-10 -9Q0 1 10 -9',null,'#972337',4);
      path('M-61 -64L-46 -96H46L61 -64Z','#b82340','#ffdc88',5);
      line([-51,-80,51,-80],'#ffc264',5);
      // Lift both shafts clear of the hair before sliding them into the clasp.
      const slide=RT.smooth(a/.74),seat=RT.smooth((a-.68)/.32);
      local(g,-195*(1-slide),-75-61*slide+54*seat,()=>{
        for(const d of [-1,1]) local(g,0,0,()=>{
          path('M0 0Q-52 -64 0 -139Q47 -87 0 0Z',wash(-22,-60,20,-60,'#125874','#53e7ce','#127088'),'#ffde8e',2);
          for(let i=1;i<=7;i++)line([-16,-i*10-19,0,-i*10,16,-i*10-19],'#feffcb8a',1.4);
          oval(0,-99,14,22,'#154776',0,'#f3c671',4);
          oval(0,-101,6,10,'#74ffde');
          line([0,0,0,-82],'#ffea91',3);
          if(word===0)glow(0,-14-103*((t*.7)%1),39,'#fffcc2',opacity);
        },d*(.23+.48*seat));
      });
      oval(0,-81,16,21,'#2ac1ba',0,'#ffdc88',5);
      oval(-4,-88,4,6,'#fff6de');
      if(word===2||finale!==null) local(g,174,217,()=>{
        for(let i=-1;i<=1;i++){
          line([0,34,31*i,-52+15*i*i],'#5f9838',6);
          flower(31*i,-52+15*i*i,1.34,i?'#ee6269':'#fff4d9');
        }
      },-.15,word===2&&!reduced?RT.smooth((t-bouquetStart)/.75):1);
      g.restore();
      if(pulse)flower(point[0],point[1]-50*(1-pulse),1.6*pulse,'#ffb1bd');
    },
  });
}
