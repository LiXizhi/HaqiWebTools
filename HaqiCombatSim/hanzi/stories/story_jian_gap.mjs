import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, grain, ridge, pine, flagstones } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'jian_gap', glyph: '间', pinyin: 'jiān', rank: 135, board: 'xuan',
  groups: '1112222',
  compare: '門間间',
  colors: ['#1e1f31', '#ffc853', '#fff4d4', '#c05537'],
  title: '门间一线光', subtitle: '哪儿漏进了阳光？',
  note: '金文有从门从日的写法，光带是示意。',
  open: '两扇门中间有一道细缝。',
  acts: [
    ['留缝', '拉宽门缝', '缝宽一点，光也宽一点。', [11,0,116,0]],
    ['引光', '看光落在地上', '一条金色的小路，伸到房间里。', [0,-69,0,136]],
  ],
  history: '金文里有一种“間”，把“日”写在“門”中间。',
  structure: '“門”简化成“门”，里面的“日”还在。',
  write: '先写门，里面的日写得窄一些。',
  words: ['中间：太阳在两扇门中间。', '房间：房间亮起来了。', '时间：读书的时间到了。'],
  end: '光里面，有小小的尘埃在跳舞。', again: '轻点，让光点飞起来',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-193,-180,-134,-129],[28,13,37,22]], [[-119,-170,-119,140],[21,21,21,85]],
      [[-16,-173,119,-173,119,143,72,143],[48,16,80,16,80,85,67,81]],
      [[-55,-68,-55,42],[39,38,39,65]], [[-55,-68,55,-68,55,42],[39,38,62,38,62,65]],
      [[-55,-13,55,-13],[39,51,62,51]], [[-55,42,55,42],[39,65,62,65]],
    ],
    paint(pen) {
      const {g,t,a,b,tall,path,box,oval,line,glow,pulse}=pen;
      const gap=8+111*a;
      const h=tall?324:173;
      pen.still('hall',p=>{
        p.box(-1200,-1250,2400,2500,ramp(p,0,-285,0,687,'#d18c54','#f6b869','#6a4551','#201c34'));
        ridge(p,111,94,12,'#8c4645');
        pine(p,-101,138,.75,'#5a3442','#f4aa60');
        p.box(-1200,118,2400,1132,ramp(p,0,118,0,526,'#815343','#413241','#22182a'));
        flagstones(p,118,589);
      });
      glow(0,-13,368,'#ffc853',.83);
      oval(0,-13,58,58,'#fff4d4');
      for(let i=0;i<6;i++)line([-600,149+i*80,600,149+i*80],'#4c3440',4);
      for(const side of [-1,1]){
        g.save();
        g.scale(side,1);
        g.translate(gap,0);
        shade(pen,205,127,349,23,.86);
        box(0,-1200,1390,1322,ramp(pen,0,0,417,0,'#9e4932','#552d32','#351e30'),0,'#d18c54',7);
        for(let j=0;j<11;j++) {
          const x=25+81*j;
          box(x,-h,65,h+71,ramp(pen,x,0,x+63,0,'#261924','#563033','#241928'),4,'#834b35',4);
          if(j<5){
            grain(pen,x,-h,65,h+71,true,9);
            for(const y of [-h+24,39])line([x,y,x+64,y],'#a85c39',4);
          }
          line([x,-34,x+32,-78,x+65,-34,x+32,11,x,-34],'#834b35',6);
        }
        box(3,-h,5,h+123,'#ffca77');
        oval(35,19,13,13,'#b88146',0,'#f8c375',2);
        oval(35,35,16,19,null,0,'#ecb767',5);
        box(358,-12,225,32,'#1b1823',4,'#6e392e',3);
        box(367,19,23,147,'#18111d');
        path('M407 -121 H447 Q429 -109 452 -69 Q470 -24 447 -12 H407 Q384 -24 402 -69 Q425 -109 407 -121Z','#252537','#806452',3);
        line([0,88,940,88],'#834b35',6);
        g.restore();
      }
      box(-1440,-1450,2880,1450-h,'#1e1f31',0,'#bb6740',7);
      const extent=b*(tall?650:405);
      path('M-'+gap+' 121 H'+gap+' l'+(extent*.36)+' '+extent+' H-'+(gap+extent*.36)+'Z','#ffc8539a');
      if(extent>0)for(let i=-3;i<=3;i++){
        const x=gap*i/3;
        line([x,121,x+i*extent*.12,121+extent],'#6d30272d',Math.max(.5,6*a));
      }
      glow(0,118,277,'#ffc853',.43*a);
      for(let j=0;j<53;j++){
        const x=gap*.89*Math.cos(j*47+t*.38);
        const y=(j*83%290)-121-86*pulse+Math.sin(t+j)*24;
        oval(x,y,(2+2*pulse)*a,(2+2*pulse)*a,'#fff4d4');
      }
    },
  });
}
