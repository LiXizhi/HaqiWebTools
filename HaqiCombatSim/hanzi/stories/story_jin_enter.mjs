// 进 · Top 81 · see docs/top081_jin_enter.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'jin_enter', glyph: '进', pinyin: 'jìn', rank: 81, board: 'silk',
  groups: '1111222',
  compare: '進进',
  colors: ['#133746', '#ffd479', '#fff2c6', '#d85531'],
  title: '小鸟进村',
  subtitle: '沿着溪上的石板，陪小鸟进村。',
  note: '古字里有鸟和脚的形状，村门只是记字的线索。',
  open: '溪水涨了，过河的石板只露出一个角。',
  acts: [
    ['垫石', '抬高石板', '向上抬一抬，让石板露出水面。', [-65,110,-65,3], 2],
    ['入村', '带小鸟过溪', '往前跳，一块、两块，小鸟进村了！', [-194,-16,150,-16], 3],
  ],
  history: '甲骨文的“進”里，鸟形旁边有脚印一样的“止”。',
  structure: '繁体“進”里有“隹”，简体“进”里面写“井”。',
  write: '先写井，再写走之，最后一捺托住井。',
  words: [
    '前进：小鸟一步步往前走。',
    '进入：从门外走到门里。',
    '进步：今天比昨天跳得远了。',
  ],
  end: '听，村口的溪水还在唱歌。',
  again: '轻点溪水，荡开水纹',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[69,-119,242,-119],[34,29,79,29]],
      [[51,-83,260,-83],[28,49,88,49]],
      [[90,-145,90,-12,80,14],[45,14,45,52,39,70]],
      [[216,-145,216,18],[67,13,67,74]],
      [[-132,-7,-97,8],[15,13,24,22],'#91ebda'],
      [[-228,22,-105,22,-121,55,-105,67,-138,86],[8,42,25,42,21,53,25,60,20,73],'#91ebda'],
      [[-256,113,-168,94,-24,117,240,118],[7,80,21,74,54,84,93,84],'#91ebda'],
    ],
    paint({still,g,a,b,t,tall,pulse,point,line,oval,box,path,glow}) {
      still('jin_enter',pen=>{
        const {g,box,path,oval,glow}=pen;
        box(-1200,-1070,2400,1100,shade(g,0,-540,0,10,'#184865','#65a8a3','#ffd79d','#d6976f'));
        glow(-192,-181,223,'#ffd788',.93);oval(-192,-181,49,49,'#fff5c6');
        ridge(g,-91,61,4,119,.15,shade(g,0,-188,0,4,'#587485','#d5c09d'));
        ridge(g,-56,55,2,75,.14,shade(g,0,-129,0,37,'#2f626c','#a2b6a2'));
        for(let i=-10;i<=10;i++){
          const x=i*71,y=-49+31*speck(i);
          local(g,x,y,()=>{
            box(-36,0,72,71,'#dec4a1');
            box(16,0,18,72,'#a48269');
            path('M-48 0 Q-19 -4 -14 -24 H14 Q24 -6 49 0L31 7 H-35Z','#254351','#7d907f');
            for(let j=-2;j<=2;j++)box(j*13-5,14,8,16,j?'#3f5252':'#e07645');
          },0,.64+.46*speck(i+11));
        }
        for(let i=0;i<132;i++) oval(1600*speck(i)-800,21,9+36*speck(i+7),12+18*speck(i+8),i%2?'#204853':'#316052');
        box(-1200,20,2400,1250,shade(g,0,20,0,380,'#518585','#245b6b','#123945'));
        for(let i=0;i<600;i++){
          const y=20+440*speck(i);
          oval(-193+(speck(i+1)-.5)*(.81*y+102),y,2+22*speck(i+7),.8+1.8*speck(i+6),'#ffe1a33a');
        }
      },{distance:0.08,defocus:1.4});
      for(let j=0;j<21;j++)for(const x of [90,216])oval(x+6*Math.sin(t*2+j),39+5*j,11+6*Math.sin(j),2,'#ce604275');
      for (let i=0;i<95;i++) {
        const x=(i*287%1663)-830+10*Math.sin(i+t), y=35+i*103%570;
        oval(x,y,16+i%32,2,i%3?'#68c5b55f':'#fff4ae95');
      }
      const h=tall?85:0;
      for (const x of [90,216]) {
        box(x-11,-143-h,22,175+h,shade(g,x-11,0,x+11,0,'#962f1f','#ff9d5b','#ad321d','#59232a'),4);
        box(x-16,2,32,28,'#789193',3);
      }
      for (const y of [-119,-83]) box(62,y-h-7,183,14,'#e9b664',3);
      g.save(); g.translate(0,-h);
      path('M24 -143 Q73 -132 114 -176 L192 -176 Q237 -132 281 -143 L250 -119 L56 -119 Z','#14313b','#f1c783',5);
      for(let j=-9;j<=9;j++) line([153+4*j,-173,153+j*11,-124],'#e2d3a44d',2);
      for(const x of [72,235]){
        glow(x,-102,38,'#ff9a40',.47);oval(x,-102,10,15,'#d84728',0,'#ffc879');
        line([x,-88,x,-75],'#ffb44d',2);
      }
      box(129,-118,48,34,'#8b3f29',2,'#ffe19c');
      g.restore();
      for(let i=0;i<4;i++){
        const y=21+(i===1||i===2?79*Math.min(1,Math.max(0,i-a*2)):0), x=-194+115*i;
        oval(x,y+18,63+6*Math.sin(t*3+i),16,null,0,'#b1ece595',2);
        shadow(g,x+17,y+21,79,16);
        oval(x,y+19,56,12,'#183c49');
        box(x-48,y,96,18,'#66888d',9);
        oval(x,y,49,12,'#add0ba',0,'#e8d3a5');
      }
      const hop=Math.abs(Math.sin(b*Math.PI*3));
      shadow(g,-194+b*345,4,45-15*hop,10);
      g.save(); g.translate(-194+b*345,-13-58*Math.abs(Math.sin(b*Math.PI*3))-2*Math.sin(t*4));
      path('M-20 -5 L-71 -24 L-38 2 Z','#182e38');
      oval(0,0,38,27,'#e9b664');
      local(g,8,-4,()=>{
        for(let i=0;i<5;i++)oval(-28,-14+i*5,31-i*2,8,['#234655','#476353','#688548','#8da253','#b2bd64'][i],.24-i*.09);
      },hop*.88);
      path('M-24 15 Q2 30 29 9 Q15 31 -24 15','#fff7cd');
      oval(21,-24,23,22,'#85a655');
      oval(29,-28,7,7,'#172837',0,'#fffbde',4);
      path('M40 -25 L58 -19 L39 -16Z','#281e22');
      g.restore();
      if(pulse) for(let i=1;i<4;i++) oval(point[0],point[1],i*39*(1-pulse),i*12*(1-pulse),'transparent',0,'#b3f7ee',pulse*4);
    },
  });
}
