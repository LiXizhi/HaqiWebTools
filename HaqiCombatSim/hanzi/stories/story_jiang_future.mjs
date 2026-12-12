import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, fleck, eaves, flagstones } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'jiang_future', glyph: '将', pinyin: 'jiāng', rank: 132, board: 'silk',
  groups: '111222333',
  compare: '將将',
  colors: ['#201932', '#f7b858', '#ffe6ae', '#b73924'],
  title: '灯会将开', subtitle: '天将黑，灯将亮。',
  note: '灯会讲“将要”，不代表字的来历。',
  open: '灯笼挂好了，怎么还不亮？',
  acts: [
    ['日落', '送夕阳下山', '太阳将要落下，天空还有一点红。', [-128,-141,-128,8]],
    ['亮灯', '点亮两盏灯', '灯会即将开始。看，第一盏亮了！', [115,-103,115,91],2],
  ],
  history: '“将”的繁体是“將”。战国时就用它表示将要。',
  structure: '今天写“将”，右上是夕，右下是寸。',
  write: '左边先点再提，第三笔写竖。',
  words: ['将要：天将要黑了。', '即将：花灯即将点亮。', '将来：将来我也要扎花灯。'],
  end: '你猜，下一盏灯将是什么颜色？', again: '轻点，变换灯色',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-200,-22,-155,4],[17,27,25,37]], [[-200,72,-98,25],[9,68,34,49]], [[-95,-37,-95,147],[35,11,35,89]],
      [[164,-152,63,-114],[62,9,45,31]], [[56,-112,186,-112,114,-76],[57,21,77,21,64,39,46,51]],
      [[92,-94,117,-77],[49,30,56,37]], [[25,-36,219,-36],[43,54,91,54]],
      [[158,-70,158,142,119,142],[73,43,73,87,62,83]], [[62,42,93,98],[49,65,57,74]],
    ],
    paint(pen) {
      const {g,t,a,b,tall,oval,box,path,line,glow,pulse}=pen;
      const y=-141+a*218;
      pen.still('evening-street',p=>{
        p.box(-1250,-1250,2500,2500,ramp(p,0,-480,0,252,'#231e4a','#825578','#ec9066','#513841'));
        for(let i=0;i<67;i++)p.oval(1120*fleck(i)-560,-149-362*fleck(i+9),1.2,1.2,'#fff4c8b0');
        for(let j=-8;j<=8;j++)eaves(p,121*j+43,-46+34*Math.sin(7*j),.71,'#483750','#a86458','#e29656');
      },{distance:0.17,defocus:1.4});
      box(-1200,-1200,2400,1450,'rgba(14,15,61,'+a*.64+')');
      glow(-128,y,436,'#e37034',.8-.6*a);
      oval(-128,y,46,46,'#ffe6ae');
      for(let j=-7;j<=7;j++){
        const x=151*j;
        const roof=-15+42*Math.sin(j*7);
        box(x-82,roof,164,240,ramp(pen,x,roof,x,roof+153,'#211e36','#58405f','#392f4a'));
        line([x-95,roof,x,roof-32,x+95,roof],'#201932',17);
        for(let i=-1;i<=1;i++){
          const left=x+38*i-13;
          box(left,roof+38,26,61,(i+j)%4?'#694465':a>.6?'#e89658':'#ad6370');
          line([left+13,roof+38,left+13,roof+99],'#311f3c',3);
          line([left,roof+61,left+26,roof+61],'#311f3c',3);
        }
      }
      box(-1400,142,2800,1150,ramp(pen,0,142,0,468,'#553f51','#271f36','#11172a'));
      flagstones(pen,142,530);
      shade(pen,-142,150,116,22);
      shade(pen,110,150,188,22);
      line([-195,142,-195,-37,-95,-37,-95,142],'#a74732',16);
      oval(-145,27,68,68,'#e37034',0,'#8e3529',12);
      oval(-145,27,48,48,'#ffe6ae');
      for(const sign of [-1,1])line([-145+sign*51,-20,-145-sign*46,69],'#852e1d',8);
      path('M-30 -107 Q66 -91 115 -171 Q168 -91 259 -107 L218 -77 H11Z','#201932','#f7b858',5);
      for(let i=-9;i<=9;i++){
        line([115+i*3,-136+Math.abs(i)*4,115+i*11,-82],'#683849',3);
        oval(115+i*11,-82,5,5,'#553b4d',0,'#cf8854',1);
      }
      line([12,-76,12,144,12,-36,218,-36,218,-76,218,146],'#a74732',13);
      for(let k=0;k<2;k++){
        const f=Math.max(0,Math.min(1,2*b-k));
        const x=69+k*91+5*Math.cos(t+k);
        const cy=k?53:7;
        line([x,-74,x,cy+91],'#f7b858',4);
        const tint=pulse>.1?'#6fffea':'#f7b858';
        g.save();
        g.translate(x,181+33*k);
        g.scale(.84,.37);
        glow(0,0,132,tint,.67*f);
        g.restore();
        glow(x,cy,tall?148:118,tint,.71*f);
        oval(x,cy,43,56,'#a74732');
        for(let j=0;j<3;j++)oval(x,cy,38-11*j,55,f>.24?tint:'#67334b',0,'#a74732',2);
        for(const dir of [-1,1])box(x-19,cy+dir*52-4,38,8,'#852e1d');
        box(x-6,cy+71,12,33,'#e37034',3);
      }
    },
  });
}
