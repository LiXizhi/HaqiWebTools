// 主 · Top 87 · see docs/top087_zhu.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'zhu', glyph: '主', pinyin: 'zhǔ', rank: 87, board: 'stone',
  groups: '12222',
  compare: '主',
  colors: ['#141927', '#f4b86d', '#fff6cc', '#c64336'],
  title: '今晚我做小主人',
  subtitle: '月亮升起来了，点灯迎客吧。',
  note: '“主”的古字有不同解释，铜灯帮我们记笔形。',
  open: '朋友要来赏月，窗边的灯还没亮。',
  acts: [
    ['掌灯', '点亮铜灯', '把一点光移到灯芯上，桌面就亮了。', [-153,4,0,-107]],
    ['待客', '送上茶杯', '把茶杯送到客人面前，我是小主人。', [-132,121,197,121]],
  ],
  history: '古书对“主”的字形有不同说法，《说文》里讲到了灯火。',
  structure: '把上面的点想成灯火，下面一竖连起三横。',
  write: '先点，再写两横、一竖，最后铺开长横。',
  words: [
    '主人：我在家里招待朋友。',
    '主动：没等人提醒，我就端来了茶。',
    '做主：先听歌还是先赏月？请客人做主。',
  ],
  end: '客人来了，灯下一起看月亮。',
  again: '轻点灯旁，送出一圈暖光',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-9,-166,7,-119],[46,7,54,17]],
      [[-103,-82,103,-82],[21,32,78,32]],
      [[-62,5,62,5],[29,53,73,53]],
      [[0,-60,0,94],[50,32,50,80]],
      [[-142,109,142,109],[9,83,91,83]],
    ],
    paint({still,g,a,b,t,tall,pulse,point,box,line,path,oval,glow}) {
      const u=tall?149:264,v=tall?-251:-148;
      glow(u,v,517,'#6678ad',.78);oval(u,v,72,72,'#e5e1be');
      for(let i=0;i<53;i++) oval(i*81%1374-690,-30-i*193%626,i%3+.4,i%3+.4,'#fffad1');
      for(let j=0;j<3;j++) for(let i=-5;i<=5;i++)
        oval(i*144,45+j*53,167,108+49*Math.sin(i+j),['#364058','#242d43','#172134'][j],i*.13);
      still('zhu',pen=>{
        const {g,box,line,path,oval,glow}=pen;
        for(let i=-10;i<=10;i++){
          const x=78*i,y=21-48*speck(i);
          box(x-33,y,66,65,'#1f2537');
          for(let j=-2;j<=2;j++)box(x+12*j,y+11,6,11,(i+j)%3?'#ffb563':'#6a5451');
          path('M'+(x-44)+' '+y+'q35 -3 44 -25q16 21 44 25l-9 6h-75Z','#202036','#686c78',2);
          if(i%4===0)glow(x+13,y+14,52,'#e18b46',.58);
        }
        box(-1200,29,2400,60,shade(g,0,29,0,71,'#455275','#141d31'));
        for(let i=0;i<228;i++)oval(1536*speck(i)-768,32+37*speck(i+15),1+16*speck(i+3),1,'#ffbe785e');
        for(const d of [-1,1]) local(g,d*546,0,()=>{
          for(let i=-2;i<=2;i++)box(i*56,-850,14,944,'#2c1c29',4,'#70312e');
          for(let j=-8;j<2;j++)line([-104,j*88,120,j*88],'#63352f',8);
        });
      },{distance:0.19,defocus:1.6});
      for(const dir of [-1,1]){
        const x=dir*(tall?272:415);
        box(x-13,-900,26,963,'#582f25');
        for(let y=-876;y<45;y+=84)
          line([x,y,x+dir*64,y+42,x,y+84,x-dir*24,y+42,x,y],'#a76341',6);
      }
      box(-1400,65,2800,1200,'#321e20');
      oval(0,158,480,80,'#1f141c',0,'#8c4927',6);
      oval(0,139,478,79,shade(g,0,67,0,207,'#5c342a','#90462d','#553128'),0,'#a96635',5);
      oval(0,143,452,63,null,0,'#ec986456',3);
      for(let j=0;j<9;j++)oval(0,143+6*j,9+a*34+12*Math.sin(j)*a,3,'#ffb85d'+(a>.5?'57':'00'));
      shadow(g,14,120,179,25);
      glow(0,95,326,'#ef8330',a*.7);
      const brass=g.createLinearGradient(-114,0,134,0);
      ['#5e3724','#bd8038','#ffdb83','#82521b','#cf8938'].forEach((c,i)=>brass.addColorStop(i/4,c));
      path('M-134 104 Q-29 93 -15 54 L-15 -62 H15 V54 Q29 93 134 104 Z',brass);
      for (const [w,y] of [[139,103],[63,3],[104,-87]]) {
        oval(0,y+6,w,20,brass,0,'#c99e50');
        oval(0,y,w,11,'#46301f',0,'#f2b966',4);
      }
      for(let j=-5;j<=5;j++){
        line([-10,j*9-3,0,j*9+1,10,j*9-3],'#f1cb79',2);
        oval(j*16,115-j*j*.14,4,2,'#fff0ab');
      }
      line([0,-88,0,-108],'#dec892',7);
      glow(-153+153*a,4-111*a,41,'#ffdb74',.96);
      if(a>0){
        g.save();g.globalAlpha*=a;
        glow(0,-125,297,'#e58140',.82);
        g.translate(0,-99);g.scale(a,Math.max(.01,a*(1+.06*Math.sin(6*t))));
        path('M0 0 Q-35 -11 -5 -47 Q1 -60 -3 -72 Q42 -11 0 0Z','#ffc13c');
        oval(1,-17,9,19,'#fff6c8',.13);g.restore();
      }
      const x=-132+329*b;
      g.save();g.translate(x,117+22*Math.sin(b*Math.PI));
      shadow(g,x*.11,35,123,24,'#261222b0',.04);
        oval(0,26,70,17,'#549097',0,'#bce1c4',3);
      path('M-48 -14 Q-38 36 0 28 Q38 36 48 -14Z','#bcdece');
      oval(0,-14,46,13,'#9c5825',0,'#ffecce',6);
      oval(-9+12*b,-16,12+9*a,3,'#ffdc86');
        for(let j=-2;j<3;j++) oval(j*14,8,4,8,'#408089',-.55*j);
      g.restore();
      if(pulse){
        glow(...point,238,'#ffd478',pulse);
        oval(...point,164*(1-pulse),164*(1-pulse),'transparent',0,'#ffd98e',pulse*6);
      }
    },
  });
}
