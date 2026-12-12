import { ramp, disk, shade, grain } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top128_dian.md
export const meta = makeMeta({
  id: 'dian', glyph: '点', pinyin: 'diǎn', rank: 128, board: 'xuan',
  groups: '111112222',
  compare: '占點点',
  colors: ['#20353e', '#f7c986', '#fff7dc', '#bd362b'],
  title: '一点墨，梅花开', subtitle: '给梅花点上花蕊。',
  note: '画梅用来观察墨点。',
  open: '花瓣画好了，还少了什么？',
  acts: [
    ['蘸墨', '蘸一蘸墨', '笔尖碰到砚里的墨，变黑了。', [215, -67, 145, 119]],
    ['点蕊', '点出四个墨点', '一、二、三、四，墨点落在花心。', [143, 96, 0, 1], 4],
  ],
  history: '“點”原来指小黑点，黑表意，占提示读音。',
  structure: '今天写点，上面占，下面四个点。',
  write: '四点底从左写到右，第一点向左下。',
  words: [
    '墨点：纸上一小滴墨。',
    '点头：低一低头，表示同意。',
    '点心：喝茶时吃的小食。',
  ],
  end: '几滴墨，点活了一枝梅。', again: '轻点添一朵梅花',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[71,-176,0,0],[49,7,49,40]],
      [[22,-22,135,-101],[50,23,76,23]],
      [[-68,-42,-61,23],[31,39,31,62]],
      [[-68,-42,56,-42,54,19],[30,39,70,39,70,62]],
      [[-61,23,54,19],[31,62,69,62]],
      [[-21,-8,-26,2],[24,73,16,87],'#ff9664'],
      [[-9,-14,-6,-4],[40,73,44,85],'#ff9664'],
      [[5,-12,10,-1],[57,73,62,85],'#ff9664'],
      [[21,-8,25,2],[73,73,85,87],'#ff9664'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const w=tall?308:504,h=tall?506:246;
      still('paper-and-silk',pen=>{
        const {g,box,oval,line,path}=pen;
        box(-1240,-1270,2480,2540,ramp(g,-531,-442,647,380,'#442a27','#985939','#512d25'));
        grain(g,-971,-890,1942,1780,620);
        box(-w-9,-h+11,2*w+44,2*h+29,'#241316a8',10);
        box(-w-18,-h,2*w+36,2*h,ramp(g,-w,-h,w,h,'#536e6b','#c0b885','#5b897e','#456564'));
        for(let d of [-1,1]){
          for(let j=-8;j<=8;j++){
            const x=d*(w-16),y=j*61;
            if(Math.abs(y)>h-21)continue;
            line([x,y-28,x-25,y,x,y+28,x+25,y,x,y-28],'#ecdda79a',2.4);
            for(let i=0;i<6;i++)oval(x+9*Math.cos(i*1.047),y+9*Math.sin(i*1.047),10,4,'#e9da9a91',i*1.047);
          }
        }
        box(-w+44,-h,w*2-88,h*2,ramp(g,-261,-161,242,183,'#f1dbb2','#fbf0d4','#e3c59a'),2,'#e6bb78',5);
        for(let j=0;j<1750;j++){
          const x=(w-53)*Math.sin(4.7*j),y=h*Math.cos(j*21);
          line([x,y,x+6*Math.sin(j*5),y+8*Math.sin(j*22)],j%2?'#825e392d':'#fffff880',1.1);
        }
        for(const d of [-1,1])box(-w-20,d*h-14,2*w+40,28,ramp(g,0,d*h-12,0,d*h+13,'#542615','#ce8552','#7b4130','#31171c'),10,'#45261b',5);
        g.save();g.beginPath();g.rect(-w+46,-h+15,2*w-92,2*h-30);g.clip();
        path('M-493 325 Q-238 62 -160 87 Q-39 65 10 8 T210 -119',null,'#392936',22);
        path('M-210 102 Q-118 -9 -191 -231 M-57 46 Q32 -76 17 -165 M93 -61L122 -146',null,'#302932',8);
        path('M-320 204L-264 84 -261 -7 -232 -32 M-240 130L-270 44 -291 4 M-173 86L-110 116 -58 168 24 176 M-94 130L-39 133 51 175 84 171 M-46 50L35 61 111 27 M81 41L131 54 207 8 M11 -90L-67 -139 -54 -188 M-58 -141L-120 -171 M-143 -52L-204 -110 -235 -184 M100 -77L163 -108 184 -188 M157 -106L230 -113',null,'#52302dc3',3);
        for(let i=0;i<31;i++){
          const x=172*Math.sin(21*i),y=-x*.52+21*Math.sin(3*i);
          oval(x,y,4+Math.sin(i)*3,2,'#1b172433',i);
        }
        for(const [x,y] of [[-56,-188],[-114,-167],[-66,-149],[137,51],[206,8],[-38,134],[28,174],[178,-174],[-232,-37]]){
          oval(x,y,9,13,'#c94b4ccc',.75);oval(x-4,y+5,6,3,'#632835',.45);
        }
        g.restore();
      });
      function blossom(x,y,s,p) {
        g.save();g.translate(x,y);g.scale(s,s);
        for(let i=0;i<5;i++){
          g.rotate(Math.PI*2/5);
          oval(0,-45,38,43,disk(g,1,-25,62,'#8f1537ed','#c9394dea','#f7a289cb'),0,'#972e4070',2);
          for(let j=-2;j<=2;j++)path('M0 -22Q'+7*j+' -48 '+12*j+' -65',null,'#90253863',1.6);
        }
        oval(0,0,29,29,'#facd87');
        for(let i=0;i<4;i++){
          const u=i*14-21,v=-17+i*i*1.6;
          line([0,8,u,v],'#95452e',2);
          const ink=Math.max(0,Math.min(1,4*p-i));
          if(ink)oval(u,v,8*ink,8*ink,disk(g,u,v,8*ink,'#160f18','#231a1e','#231a1e41'));
        }
        g.restore();
      }
      for(const row of [[-166,-107,.53],[-134,-33,.39],[-217,-143,.29],[19,-122,.43],[115,-97,.34],[-214,95,.31]])blossom(...row,1);
      blossom(0,0,1,b);
      shade(g,169,141,110,64,.66);
      oval(160,134,84,55,'#342321',-.18,'#271c1d',8);
      oval(155,124,84,55,ramp(g,116,77,187,174,'#b29872','#4d3a36','#785748'),-.18,'#302932',5);
      oval(150,119,63,39,'#18131a',-.18);
      oval(133,98,26,5,'#f8ede683',-.22);
      if(pulse)blossom(point[0],point[1],.62*Math.sin(pulse*Math.PI),1);
      g.save();
      const i=Math.max(0,4*b-1), travel=Math.min(1,b*4);
      g.translate((215-70*a)*(1-travel)+(i*14-21)*travel,
        (-67+186*a)*(1-travel)+(-17+i*i*1.6)*travel-21*Math.abs(Math.sin(4*Math.PI*b)));
      g.save();
      g.translate(12+Math.abs(Math.sin(4*Math.PI*b))*12,10);
      g.rotate(.77);
      box(-12,-292,24,263,'#311b1e42',11);
      oval(0,-31,10,33,'#261c2447');g.restore();
      g.rotate(.44);
      box(-10,-294,20,235,ramp(g,-10,0,10,0,'#834523','#fed98d','#ba8046','#683319'),5,'#45251c',4);
      for(let k=0;k<4;k++)line([-9,-115-k*52,9,-115-k*52],'#674027',3);
      box(-13,-95,26,34,'#302932',4,'#b78f5d');
      path('M-11 -62 Q-25 -33 0 0 Q24 -30 11 -62Z',a>.85?'#1e1b20':'#fff7dc','#302932',3);
      g.restore();
    },
  });
}
