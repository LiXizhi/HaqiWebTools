import { ramp, disk, shade, bronze, grain, ridge, grove, spray } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top127_guan.md
export const meta = makeMeta({
  id: 'guan', glyph: '关', pinyin: 'guān', rank: 127, board: 'stone',
  groups: '112222',
  compare: '門關关',
  colors: ['#202b43', '#f2be70', '#fff3d5', '#c43e2c'],
  title: '关上院门', subtitle: '铜环轻轻碰，朱门慢慢合。',
  note: '古式院门帮助理解“关”。',
  open: '院子里的花香，从门缝里飘出来。',
  acts: [
    ['合门', '合拢两扇门', '牵动铜环，两扇门靠拢了。', [-234, -48, -78, -48]],
    ['横木', '推好横木', '把横木推到中间，院门关好了。', [-178, 72, 0, 72]],
  ],
  history: '金文的“關”有門。《说文》讲到横着挡门的木头。',
  structure: '“關”简写成“关”，外面的門不写了。',
  write: '先点后撇，两横上短下长。',
  words: [
    '关门：把门合上。',
    '开关：能把灯打开或关上。',
    '关心：惦记着别人。',
  ],
  end: '门关上了，还闻得到花香。', again: '轻点让铜环晃一晃',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-117,-83,-78,-47],[29,9,41,24]],
      [[117,-83,78,-47],[70,9,56,24]],
      [[-125,15,125,15],[26,35,75,35]],
      [[-207,70,207,70],[13,54,87,54]],
      [[0,78,-162,224],[50,35,48,61,37,78,15,90],'#e7bf75'],
      [[0,78,162,224],[50,54,65,78,86,90],'#e7bf75'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const h=tall?339:213;
      still('garden-entry',pen=>{
        const {g,path,line,glow,oval,box}=pen;
        box(-430,-1070,860,2200,ramp(g,0,-360,0,276,'#68a7b7','#fbefd0','#c29b72'));
        ridge(pen,-416,-139,820,128,'#669592',2);
        grove(pen,85,-64,192,'#597c51','#8d9e54',12);
        grove(pen,-147,-63,156,'#4f7550','#a7b063',8);
        box(-400,-119,800,202,ramp(g,0,-128,0,67,'#886e58','#fff5cc','#e5d4b0'));
        for(let i=-15;i<16;i++){
          box(i*22,-148,21,32,'#385763',2,'#243b42',2);
          oval(i*22+10,-115,11,9,'#324648',0,'#667c73',2);
        }
        box(-400,82,800,1200,ramp(g,0,84,0,443,'#aeac96','#544d48'));
        for(let i=0;i<10;i++)line([-410,86+i*i*7,410,86+i*i*7],'#ddd5b276',3);
        for(let i=-6;i<=6;i++)line([i*42,84,i*249,850],'#534b424d',3);
        for(let i=0;i<15;i++)spray(pen,i*39-283,88,62+31*Math.sin(i*32),i*.15-1,'#34643b','#82a550');
        glow(0,-124,342,'#fff4cd');
        path('M-244 250Q59 -183 317 -214',null,'#58372b',28);
        for(let i=0;i<28;i++){
          const x=207*Math.sin(i*24), y=-x*.84-32+71*Math.cos(i*2);
          oval(x+17,y+12,23,11,'#6b965a',i);
          for(let j=0;j<5;j++)oval(x+12*Math.cos(1.257*j),y+12*Math.sin(1.257*j),11,9,'#dd7081');
          oval(x,y,6,6,'#fedf6f');
        }
      },{distance:.25,defocus:1});
      for(const d of [-1,1]) {
        g.save();g.scale(d,1);g.translate(156*(1-a),0);
        box(-36,-1110,64,2240,ramp(g,-36,0,0,0,'#210c1600','#210c16ac'));
        box(0,-1220,1400,2490,ramp(g,0,-342,327,259,'#571a26','#a43330','#972522','#571529'),0,'#531e29',9);
        for(let i=0;i<13;i++){
          const x=72*i+5;
          line([x,-930,x,1020],'#431428',5);
          line([x+4,-930,x+4,1020],'#de644672',3);
          if(i<7)for(let k=0;k<5;k++)oval(x+33,446*Math.sin(i+k*27),7+k*4,125+k*37,'transparent',0,'#55102351',1.4);
        }
        line([0,73,334,395],'#721e1d',22);
        for(let i=-3;i<=3;i++){
          const y=h*i;
          for(let j=0;j<5;j++){
            if(!i&&j<3)continue;
            oval(42+j*68,y+6,13,13,'#631d24');
            oval(42+j*68,y,12,12,bronze(g,42+j*68,y,12),0,'#f5cc6d',2);
          }
        }
        box(0,4,278,22,'#631d24',3);
        shade(g,84,-55,73,90,.58);
        oval(78,-71,47,47,disk(g,78,-71,50,'#ae7339','#4f301c'),0,bronze(g,78,-71,46),9);
        for(let i=0;i<8;i++)oval(78+29*Math.cos(i*.785),-71+29*Math.sin(i*.785),8,8,'#d7a148');
        g.translate(78,-71);g.rotate(.11*Math.sin(t*3)*(1-a)+.74*pulse*Math.sin(15*pulse));
        oval(6,43,35,35,'transparent',0,'#341519a9',15);oval(0,36,35,35,'transparent',0,'#472221',17);
        oval(0,34,35,35,'transparent',0,bronze(g,0,34,36),11);
        oval(0,0,13,13,'#d7a148');g.restore();
      }
      const bolt=-397+b*186;
      box(bolt+8,60,429,45,'#250e17ad',7);
      box(bolt,48,422,45,ramp(g,0,48,0,94,'#fed381','#a76432','#653a27'),6,'#412520',7);
      grain(g,bolt,54,415,37,22);
      line([-387+186*b,55,12+186*b,55],'#e9aa57',4);
      for(const d of [-1,1])box(d*(89+156*(1-a))-14,30,28,81,'#492b2f',7,'#d7a148',5);
    },
  });
}
