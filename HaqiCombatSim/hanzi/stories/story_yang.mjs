// 样 · Top 88 · see docs/top088_yang.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'yang', glyph: '样', pinyin: 'yàng', rank: 88, board: 'xuan',
  groups: '1111222222',
  compare: '樣样',
  colors: ['#182f49', '#ffce83', '#fff5d8', '#da6941'],
  title: '橡果变花样',
  subtitle: '用一块木印版，排出一串橡果花样。',
  note: '古书里的“樣”曾指橡果，印花是今天的游戏。',
  open: '靛蓝布铺好了，木版上刻的是什么？',
  acts: [
    ['压印', '按下木版', '把木版压到布上，再揭开看一看。', [-156,-115,-156,9]],
    ['排花', '向右接印', '往右挪，印出一排一模一样的橡果。', [-150,8,155,8], 2],
  ],
  history: '《说文》说，“樣”曾指栎树的果实，也就是橡果。',
  structure: '“樣”左边是木，右边的“羕”提示读音。今天简写成“样”。',
  write: '木字旁最后写点，右边三横写完再写竖。',
  words: [
    '样子：橡果像戴着小帽子。',
    '花样：布上印着橡果的图案。',
    '一样：都从同一块木版印来。',
  ],
  end: '一颗小橡果，排成了长长的花边。',
  again: '轻点蓝布，再印一颗橡果',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-218,-71,-96,-71],[8,34,40,34]],
      [[-156,-142,-156,-37],[25,9,25,91]],
      [[-153,-82,-202,-51],[25,35,17,54,6,74]],
      [[-144,-81,-113,-53],[29,44,40,55]],
      [[121,-61,148,-39],[47,12,55,23],'#a2d9f5'],
      [[186,-62,158,-41],[76,9,66,24],'#a2d9f5'],
      [[116,-14,190,-14],[45,31,85,31],'#a2d9f5'],
      [[116,0,190,0],[47,47,81,47],'#a2d9f5'],
      [[106,16,201,16],[41,63,92,63],'#a2d9f5'],
      [[153,-24,153,69],[63,31,63,92],'#a2d9f5'],
    ],
    paint({still,g,tall,a,b,pulse,point,oval,line,box,glow,path}) {
      still('yang',pen=>{
        const {g,box,line,oval}=pen;
        box(-1200,-920,2400,1840,shade(g,-541,-411,449,451,'#141734','#193e65','#4282a0','#112942'));
        for(let i=-187;i<=187;i++){
          line([i*5,-940,i*5,940],i%3?'#edf7ed15':'#0d223c25',1);
          line([-945,i*5,945,i*5],'#76b3ca2a',1);
        }
        for(const d of [-1,1]){
          local(g,d*(tall?109:429),d*(tall?371:84),()=>{
            shadow(g,21,42,196,183);
            if(d>0){
              box(-129,-112,258,224,'#83432e',14,'#f2be82',6);
              box(-110,-96,220,192,'#2a2439',14,'#442a28',4);
              box(-97,-80,194,160,'#e9edd4',12);
              for(let i=0;i<520;i++)oval(177*speck(i)-88,141*speck(i+1)-70,7,3,'#fbc37932',i);
            }else{
              for(let j=0;j<3;j++)local(g,-63+64*j,24*Math.sin(j*2),()=>{
                for(const v of [-81,81])box(-34,v-9,68,18,'#a25629',5,'#edbb78',3);
                box(-26,-72,52,144,shade(g,-26,0,26,0,...[['#704432','#ffd178','#935124'],['#17345b','#6995b0','#162143'],['#a69382','#fff8df','#8d8572']][j]),4);
                for(let i=-19;i<=19;i++)line([-25,i*3.4,25,i*3.4-6],'#ffffff46',1.5);
              },.11*j);
            }
          },d*-.22);
        }
        for(const y of [-303,303]){
          box(-900,y-23,1800,48,'#10244278');
          for(let i=-47;i<=47;i++)line([i*21,y-14,i*21+11,y+14,i*21+21,y-14],'#cde7df58',3);
        }
      });
      glow(-139,-184,572,'#4382b4',.62);
      const h=tall?211:147;
      for(let i=-48;i<=48;i++) {
        line([-1200,i*12,1200,i*12],'#72a6bf28',2);
        line([i*12,-1000,i*12,1000],'#72a6bf1c',3);
      }
      for(const s of [-1,1]) {
        box(-1200,s*h-30,2400,60,'#294e77');
        for(let i=-12;i<12;i++){
          const x=i*72,y=s*h;
          line([x,y,x+36,y-23,x+72,y,x+36,y+23,x,y],'#dfedd6',4);
          oval(x+36,y,9,9,'#ffce83');
        }
      }
      function acorn(x,y,scale=1) {
        g.save();g.translate(x,y);g.scale(scale,scale);
        path('M-38 -13 Q-45 39 0 65 Q45 39 38 -13Z','#e4efdc');
        path('M-49 6 Q-45 -40 0 -37 Q45 -40 49 6Z','#ffce83');
        for(let j=0;j<3;j++) line([-28-j*6,-21+11*j,28+j*6,-21+11*j],'#254978',4);
        line([0,-38,0,-54],'#d4e1bf',6);
        oval(-21,-49,23,9,'#dfeac9',.5);oval(21,-49,23,9,'#dfeac9',-.5);
        path('M-25 20 Q-18 42 -7 43','transparent','#294e77',4);
        g.restore();
      }
      for(let i=0;i<3;i++) if(a>=.5&&b>=i/2) acorn(i*153-153,9);
      const x=-153+b*306, y=-135+144*Math.max(Math.sin(a*Math.PI),Math.abs(Math.sin(b*2*Math.PI)));
      const lift=(9-y)/144;
      shadow(g,x+31*lift,y+53+49*lift,108+20*lift,57+44*lift);
      g.save(); g.translate(x,y);
      box(-66,-56,140,130,'#081f34a5',13);
      box(-70,-60,140,120,'#723c23',8,'#f6bc77',4);
      box(-69,-59,138,98,'#b67a40',8);
      for(let i=-4;i<=4;i++) oval(i*13,-11,5,43,'#77402946',.07);
      for(const d of [-1,1])for(const i of [-1,1]){
        oval(56*d,-10+36*i,5,5,'#5a321d');
        oval(56*d-1,-12+36*i,4,4,'#ffd787');
      }
      for(let i=0;i<17;i++)line([-63,49+i%2,-61+i*7,56],'#3c1f172b',2);
      box(-42,-25,84,33,'#553220',12,'#f6bd7a',5);
      line([-28,-17,26,-17],'#ce783e',7);
      g.restore();
      if(pulse) {
        g.save(); g.globalAlpha*=Math.min(1,pulse*3);acorn(...point,.72);g.restore();
      }
    },
  });
}
