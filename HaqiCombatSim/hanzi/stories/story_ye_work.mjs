import { ramp, disk, shade, bronze, grain } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top130_ye_work.md
export const meta = makeMeta({
  id: 'ye_work', glyph: '业', pinyin: 'yè', rank: 130, board: 'bamboo',
  groups: '11223',
  compare: '業业',
  colors: ['#182328', '#eac669', '#fff1c2', '#b34b30'],
  title: '钟架上的功课', subtitle: '听一听，哪口钟声音高？',
  note: '编钟架是古字形的一种解读。',
  open: '乐师的课，先从挂好编钟开始。',
  acts: [
    ['挂钟', '拉起横梁', '梁升高，三口钟悬在架子上。', [-193, -64, -193, -123]],
    ['试音', '依次敲响', '从大钟到小钟，听听声音怎么变。', [-147, 26, 147, 26], 3],
  ],
  history: '有学者把古代的“業”跟悬挂钟磬的架子联系起来。',
  structure: '“業”简化成“业”，今天也用在“学业”里。',
  write: '先写两竖，再写点、撇，最后一横托底。',
  words: [
    '学业：平日里学的功课。',
    '作业：老师留的练习。',
    '职业：乐师以演奏为工作。',
  ],
  end: '最后一声停了，耳边还有余音。', again: '轻点听钟声',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-207,-127,-207,145],[39,14,39,86]],
      [[207,-127,207,145],[61,14,61,86]],
      [[-275,74,-212,141],[15,40,29,62],'#a0e8bb'],
      [[275,74,212,141],[86,40,71,62],'#a0e8bb'],
      [[-278,143,278,143],[11,86,89,86]],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const h=tall?276:178,y=-64-59*a;
      still('concert-hall',pen=>{
        const {g,path,line,box,glow,oval}=pen;
        box(-1240,-1260,2480,2520,ramp(g,0,-660,0,h,'#36191d','#6c3320','#20161b'));
        for(let i=-9;i<=9;i++){
          const x=i*111;
          box(x-54,-h,108,h*2,'#31191c',5,'#45251e',3);
          for(let k=0;k<4;k++)box(x-44+23*k,-h+11,17,2*h-67,'#71392364');
          for(let j=0;j<6;j++){
            const v=-h+38+j*58;
            line([x,v-27,x+42,v,x,v+27,x-42,v,x,v-27],'#8b533c73',4);
          }
          box(x-51,h-33,102,29,'#4c261c');
        }
        for(let d of [-1,1]){
          g.save();g.scale(d,1);
          for(let j=0;j<9;j++){
            g.save();g.translate(339+62*j,-h);
            path('M-94 -532H44L414 305Q389 456 334 402Q85 314 -94 -532',ramp(g,58,0,172,-53,'#310d1a','#882222','#46101c'));
            path('M-95 -520Q78 330 332 395',null,'#b9773967',5);
            g.restore();
          }
          const x=337,v=h-61;
          box(x-6,v-69,12,106,'#87512d',3);
          for(let j=0;j<4;j++)box(x-10-j*8,v+32+7*j,20+j*16,7,'#b3793d',2);
          oval(x,v-67,42,12,'#bb8645',0,'#54251b',3);
          oval(x,v-88,8,21,'#fff3a5');
          glow(x,v-93,133,'#ff9c43',.83);
          g.restore();
        }
        glow(0,-51,544,'#a55231',.65);
        for(let i=-4;i<=4;i++) {
          const x=i*132;
          box(x-62,-h-488,124,500,'#602f25',7,'#a55231',5);
          line([x-47,-h-56,x,-h-103,x+47,-h-56,x,-h-9,x-47,-h-56],'#b37142',3);
        }
        box(-1400,h-54,2800,1180,ramp(g,0,h-54,0,h+486,'#42241e','#824128','#24151b'));
        for(let i=-14;i<=14;i++)line([i*55,h-52,i*203,h+834],'#140f1599',3);
        grain(g,-877,h-50,1754,471,300);
        for(let d of [-1,1])shade(g,d*374,h+59,97,161,.52,'#fba74c');
      });
      for(let i=0;i<3;i++){
        const x=(i-1)*133;
        shade(g,x,143,110,21,.74);
        shade(g,x,h+29-24*a,65,106,.37+Math.min(.35,pulse),'#6faf87');
      }
      box(-290,132,580,30,'#743b24',4,'#deab54',5);
      for(const d of [-1,1]) {
        const x=d*207;
        box(x-17,-160,34,296,'#77321e',4,'#deab54',4);
        line([d*275,77,x,141],'#b97339',14);
        line([x, -1200,x,y],'#edc368',5);
        oval(x,-155,26,26,'#47807a',0,'#deab54',5);
      }
      box(-260,y-6,527,32,'#1b0a11a6',4);
      box(-263,y-14,526,28,ramp(g,0,y-14,0,y+14,'#f0824c','#952d26','#531b16'),5,bronze(g,0,0,198),5);
      for(let i=-9;i<=9;i++)line([i*26-11,y,i*26,y-9,i*26+11,y,i*26,y+9,i*26-11,y],'#eeb45e',2);
      for(let i=0;i<3;i++){
        const x=(i-1)*133,active=Math.ceil(3*b)-1===i;
        const hit=active?Math.sin(Math.PI*(3*b-i)):0;
        const ring=pulse*(Math.abs(point[0]-x)<67?1:0)+hit;
        g.save();g.translate(x,y+15);g.scale(1-i*.13,1-i*.13);
        g.rotate(.1*ring*Math.sin(16*t));
        shade(g,11,117,85,107,.44);
        if(ring)glow(0,106,171,'#ffe769',ring);
        oval(0,19,12,19,'transparent',0,'#eac669',9);
        path('M-45 36Q0 17 45 36L60 181Q0 150 -60 181Z',ramp(g,-58,0,58,0,'#183b3d','#639575','#b4be72','#5b8261','#34615b','#224447','#a09556'),bronze(g,-24,83,60),5);
        path('M-51 166Q0 140 51 166L59 181Q0 150 -59 181Z','#724820');
        for(let j=0;j<2;j++)for(let k=-2;k<=2;k++){
          const x=17*k,v=70+22*j;
          line([x-7,v,x,v-5,x+7,v,x,v+5,x-7,v],'#3c5849ad',1.5);
        }
        for(let j=0;j<3;j++)for(let k=-2;k<=2;k++){
          const u=17*k,v=59+22*j,lit=ring*Math.max(0,Math.cos(12*t-k*.91));
          oval(u+2,v+3,7,8,'#15362cc7');
          oval(u,v,7,7,disk(g,u-2,v-3,9,'#fae096','#64835d','#19382d'));
          if(lit)glow(u,v,24,'#ffe074',lit);
        }
        line([-53,123,53,123],'#deab54',6);
        path('M-54 158 Q0 132 54 158',null,'#deab54',5);
        oval(0,138,9,9,'#f5d56b');
        g.restore();
      }
    },
  });
}
