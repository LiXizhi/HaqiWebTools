import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, fleck, ridge, pine, eaves, flagstones } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'zhong_heavy', glyph: '重', pinyin: 'zhòng', rank: 140, board: 'stone',
  groups: '111111211',
  compare: '人東重',
  colors: ['#2b2627', '#f7c76c', '#fff2c7', '#c34c31'],
  title: '山路上的重担', subtitle: '背上的行囊有多重？',
  note: '有的古字像人背着袋子，山路是故事场景。',
  open: '走到山腰，背篓里还少一袋米。',
  acts: [
    ['添米', '装上米袋', '米袋一放上去，背篓就重了。', [-187,-150,-103,-39]],
    ['卸货', '帮忙卸下背篓', '卸下背篓，肩膀轻松多了。', [-103,-28,-203,108]],
  ],
  history: '有的金文“重”像人背着袋子。有人认为袋子那部分是古代的“東”。',
  structure: '后来有些笔画合在一起。看今天的“重”，中间一竖穿过好几横。',
  write: '第一笔是平撇，中间长竖排第七。',
  words: ['重量：米袋有多重？', '重要：出门带水很重要。', '重新：重新打个结。这里的重读第二声。'],
  end: '山路还长，歇一会儿再走。', again: '轻点，山风拂过草丛',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[61,-158,-71,-128],[69,11,53,16,31,23]],
      [[-95,-119,99,-119],[13,32,89,32]],
      [[-255,11,-255,132],[31,42,34,64]],
      [[-255,11,-119,11,-119,132],[31,42,72,42,68,64]],
      [[-255,61,-119,61],[34,53,69,53]],
      [[-255,126,-119,126],[34,64,69,64]],
      [[18,-72,18,131],[51,19,51,86]],
      [[-132,133,125,133],[34,75,69,75]],
      [[-248,158,238,158],[19,88,87,88]],
    ],
    paint(pen) {
      const {g,t,a,b,tall,line,oval,path,box,glow,pulse}=pen;
      pen.still('mountain-porter',p=>{
        const {line,box,oval}=p;
        box(-1200,-1250,2400,2500,ramp(p,0,-425,0,184,'#2f4f62','#c4865e','#ffe291'));
        oval(128,-159,47,47,'#fff2c3');
        ridge(p,-94,168,10,'#917966');
        ridge(p,21,241,23,'#607267');
        const y=tall?-211:-136;
        eaves(p,-238,y,.72,'#292e34','#ae5c35','#f5b36e');
        pine(p,-310,y+21,.94,'#284343','#88a17a');
        for(let i=0;i<17;i++){
          const x=-243+31*Math.sin(i*.53),v=y+i*15;
          line([x-58,v,x+58,v],'#72806e',15);
          line([x-58,v,x+58,v],'#dfc49a',4);
        }
        pine(p,301,122,1.48,'#153c37','#87aa64');
        box(-1200,132,2400,1200,ramp(p,0,132,0,480,'#c19a6d','#73533d','#43312d'));
        flagstones(p,132,711);
        for(let i=0;i<260;i++){
          const x=1300*fleck(i)-650,v=144+337*fleck(i+21);
          oval(x,v,3+14*fleck(i+8),4,'#331e1863');
          oval(x,v-3,3+13*fleck(i+8),4,'#e1bf893e');
        }
      },{distance:0.12,defocus:1.2});
      glow(166,-154,557,'#db9742',.61);
      for(let i=-7;i<=7;i++){
        const x=i*143;
        path('M'+(x-234)+' 188 Q'+x+' '+(-279-(tall?141:0)+178*Math.cos(i*76))+' '+(x+198)+' 188Z',i%2?'#46685d5f':'#63867572');
        oval(x+16*Math.sin(i+t*.32),-44+63*Math.cos(i*23),127,21,'#ffe9bd22');
      }
      shade(pen,7,131,97,14,.63+.33*a*(1-b));
      shade(pen,-80-102*b,137,143-33*b,27-7*b,.37+.32*a+.23*b);
      line([-253,158,238,158],'#996c4d',16);
      for(const k of [1,-1]){
        line([18,29,18+k*33,88,18+k*46,123,36+k*46,123],'#272a34',19);
        for(let j=0;j<23;j++){
          const x=k*(250+22*j);
          const y=132+j%4*19;
          const lean=18*Math.sin(j+t)+51*pulse;
          const top=y-24-j%5*14;
          line([x,y,x+lean,top],j%2?'#526e39':'#87a457',5);
          oval(x+lean,top-7,4,13,'#d7bb68',.1+lean*.012);
        }
      }
      g.save();
      g.translate(18,31);
      g.rotate((.21+.28*a)*(1-b));
      path('M-35 10 V-115 Q0 -146 31 -110 L49 16Z','#c34c31','#fff2c7',3);
      oval(3,-137,33,38,'#fed3a4');
      oval(24,-137,4,4,'#2b2627');
      path('M-75 -149 L-5 -189 L78 -149Z','#db9742','#f7c76c',4);
      for(let i=-4;i<=4;i++)line([-5,-186,i*15,-150],'#ae682f',2);
      line([16,-86,56,-39,83,-45],'#f7c76c',18);
      line([83,-68,83,125],'#2b2627',6);
      g.restore();
      g.save();
      g.translate(-93-94*b,-30+102*b-41*Math.sin(Math.PI*b));
      g.rotate(.17*a*(1-b));
      g.save();
      g.translate(-76*(1-a),-92*(1-a));
      path('M-51 -31 Q-61 -63 -16 -95 L-26 -112 H23 L16 -95 Q67 -54 52 -31Z','#fff2c7','#936340',3);
      line([-21,-92,24,-92],'#905436',9);
      g.restore();
      box(-68,-61,136,121,ramp(pen,-68,0,68,0,'#713e2b','#c58641','#683223'),12,'#f7c76c',6);
      for(let j=-3;j<=3;j++)line([18*j,-56,18*j,55],'#db9742',9);
      for(let j=-2;j<=2;j++)line([-67,24*j,67,24*j],'#f7c76c',6);
      for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++)if((i+j)%2){
        box(18*i-5,j*24-6,10,12,'#c87c32',2);
        line([18*i-3,j*24-5,18*i-3,j*24+5],'#ffd891',1.5);
      }
      g.restore();
    },
  });
}
