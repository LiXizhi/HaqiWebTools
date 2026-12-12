// 物 · Top 142 · see docs/top142_wu_thing.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'wu_thing', glyph: '物', pinyin: 'wù', rank: 142, board: 'bamboo',
  groups: '11112222',
  compare: '牛勿物',
  colors: ['#1f4039', '#f6c985', '#fff6c7', '#c85036'],
  title: '花牛看万物',
  subtitle: '陪小花牛认一认动物、植物和物品。',
  note: '古字里有牛，花牛看花是分类游戏。',
  open: '清晨，小花牛在村边遇到一只圆陶罐。',
  acts: [
    ['探花', '扶起花枝', '把罐旁的花枝扶起来，花苞打开了。', [162,49,162,-81]],
    ['引蝶', '带蝴蝶落下', '让蝴蝶落到花上。它和小花牛都是动物。', [6,-158,162,-81]],
  ],
  history: '“物”的左边是牛，右边的“勿”提示读音。',
  structure: '牛作偏旁时，最后一横变成向右上挑的提。',
  write: '牛字旁四笔，勿也四笔，最后连写两撇。',
  words: [
    '动物：花牛会走，蝴蝶会飞。',
    '植物：开花的草也是植物。',
    '物品：陶罐是装东西的物品。',
  ],
  end: '环顾四周，你还发现了什么？',
  again: '点点草地，再开一朵花',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-109,-121,-172,-60],[20,17,12,43]],
      [[-180,-49,-39,-49],[17,34,40,34]],
      [[-121,-94,-121,102],[29,8,29,90]],
      [[-194,76,-41,25],[8,65,42,49]],
      [[178,-80,123,-40],[59,9,44,43],'#c9f291'],
      [[60,5,124,5,138,75,108,109,79,101],[53,33,86,33,80,76,71,86,61,80],'#c9f291'],
      [[156,-25,114,42],[60,37,49,62],'#c9f291'],
      [[198,-13,139,74],[73,36,64,60,44,82],'#c9f291'],
    ],
    paint({still,g,tall,t,a,b,point,pulse,glow,line,oval,path,box}) {
      still('wu_thing',pen=>{
        const {g,box,line,path,oval,glow}=pen;
        box(-1200,-1050,2400,1210,shade(g,0,-520,0,19,'#4e898b','#9fcac1','#ffe3a1'));
        glow(-217,-215,268,'#fff2b4',.84);
        for(let i=0;i<17;i++)oval(260+27*i,-201-27*Math.sin(i*.41),43,27,'#fff5d74c');
        ridge(g,-133,61,2,183,.11,'#7c9b80');
        ridge(g,-92,72,4,97,.09,'#507a66');
        ridge(g,51,57,3,178,.15,'#abb352');
        local(g,285,-54,()=>{
          box(-92,2,183,79,'#e3c989');
          path('M-117 0L-53 -74H34L111 0Z','#844431','#a87045',4);
          for(let j=-6;j<=6;j++)line([j*9-7,-68,j*17,-3],'#f6be684d',4);
          box(-75,18,42,46,'#59563d');box(17,13,47,61,'#654536');
        });
        for(let j=-12;j<=12;j++){
          box(j*78-6,-25,15,106,'#894727',4);
          line([j*78,-15,j*78+77,2],'#cd9656',9);
          line([j*78,15,j*78+77,32],'#bc8750',9);
        }
        box(-1200,53,2400,1180,shade(g,0,56,0,442,'#b3b955','#608447','#1e4e45'));
        for(let j=0;j<710;j++){
          const x=speck(j)*1620-810,y=49+541*speck(j+6);
          line([x,y,x+17*speck(j+3),y-6-19*speck(j+1)],j%3?'#2a603b6e':'#fbef943b',2);
        }
      },{distance:0.27,defocus:1.6});
      for(let i=0;i<155;i++) oval(i*127%1489-744,69+i*167%619,4,13,'#99ba65',Math.sin(i+t)*.73);
      shadow(g,-144,136,163,32);shadow(g,95,121,102,24);
      shadow(g,178,132,21+46*a,11);
      line([-230,11,-278,44,-287+14*Math.sin(t*2),85],'#d59a6f',6);
      oval(-287+14*Math.sin(t*2),85,9,17,'#73412c');
      for(const s of [-1,1])box(-137+s*53,47,30,84,'#e5c098',13);
      oval(-142,24,110,70,'#ffebcc'); oval(-204,12,38,43,'#794529');
      for(let j=0;j<24;j++)oval(-185+35*Math.sin(j),-4+43*Math.sin(j*.41),8,2,'#fbe5af5e',.8);
      g.save();g.translate(-97,-23);g.rotate(.12*Math.sin(t));
      for(const s of [-1,1]){
        oval(76*s,-31,35,19,'#b67b4c',s*-.25);
        line([s*36,-48,s*63,-68,s*70,-91],'#edc385',16);
      }
      oval(0,-1,74,76,'#ffeacd');oval(-31,-15,32,40,'#a05b39');
      for(const s of [-1,1]) oval(s*34,-9,7,10,'#2d2321');
      for(const d of [-1,1])oval(34*d-2,-13,2.6,3,'#fff7ce');
        path('M-13 -69Q0 -93 20 -74L3 -55L-9 -47Z','#d2814e');
        oval(0,36,54,31,'#eb9c83');
      for(const s of [-1,1])oval(20*s,34,6,8,'#894841',.5*s);
      g.restore();
      oval(88,66,64,59,'#a75731');box(47,0,82,23,'#ce8656',7);
      oval(88,2,41,9,'#673321',0,'#fbb26f',4);
      for(let i=-7;i<=7;i++)oval(88,70+6*i,60-i*i*.46,5,null,0,'#fcc47f43',1.5);
      for(let i=0;i<4;i++)line([33+27*i,50,47+27*i,74,60+27*i,50],'#f6c985',4);
      const y=49-a*130;
      line([194,131,190,59,162,y],'#abc460',8);
      oval(215,49,39,13,'#99ba65',-.57);
      function flower(x,y,p){
        for(let i=0;i<7;i++) oval(x+p*24*Math.cos(i*.9),y+p*24*Math.sin(i*.9),p*21,p*13,'#ffdcd1',i*.9);
        oval(x,y,14*p,14*p,'#ffa85c');
      }
      flower(162,y,.32+.68*a);
      g.save();g.translate(6+156*b,-158+55*b-31*Math.sin(b*6));
      for(const d of [-1,1]) oval(d*15,-14,14+6*Math.sin(8*t),26,'#ffbf4e',d*.67,'#724826',3);
      for(const d of [-1,1]){
        oval(21*d,-22,6,8,'#965121',d*.45);oval(21*d,-25,3,4,'#fff9a2');
      }
      oval(0,-4,4,17,'#3e2c23');g.restore();
      if(pulse)flower(...point,pulse);
    },
  });
}
