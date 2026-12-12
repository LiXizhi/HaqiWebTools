import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, fleck, ridge, pine } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'you_from', glyph: '由', pinyin: 'yóu', rank: 136, board: 'stone',
  groups: '11121',
  compare: '由',
  colors: ['#143842', '#f2bb59', '#fff0ad', '#c9512c'],
  title: '水由哪里来', subtitle: '顺着水渠，找找源头。',
  note: '古字本义尚无定论，田渠是记形联想。',
  open: '秧田等着喝水，山脚下有一眼泉。',
  acts: [
    ['通渠', '引水下山', '泉水由山脚流进田间。', [0,-162,0,107]],
    ['分水', '送水到两边', '由中间到两边，秧苗都喝到了水。', [-146,28,146,28]],
  ],
  history: '有的古代“由”字，方框上露出一竖。今天也能看见。',
  structure: '“由”可以说起点。水由山脚来，就是从山脚来。',
  write: '第四笔从框上方起，最后一横封底。',
  words: ['由来：村名有个由来。', '由于：由于下雨，水多了。', '自由：小鱼自由地游。'],
  end: '一眼清泉，养绿了四块田。', again: '轻点，泉水冒泡',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M50 9 V43 M18 38 H82 V86 H18Z',
    lines: [
      [[-145,-71,-145,129],[22,38,26,82]],
      [[-145,-71,145,-71,145,129],[22,38,78,38,73,82]],
      [[-145,29,145,29],[25,58,75,58]],
      [[0,-166,0,129],[50,11,50,82]],
      [[-145,129,145,129],[26,82,73,82]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,line,box,oval,path,glow,pulse}=pen;
      const spring=tall?-248:-166;
      pen.still('terraced-fields',p=>{
        const {line,path,box}=p;
        box(-1210,-1250,2420,2500,ramp(p,0,-475,0,570,'#172840','#245848','#654727'));
        for(let j=0;j<27;j++){
          const y=spring-97+j*52;
          const points=[];
          for(let i=-23;i<=23;i++){
            const x=i*48;
            points.push(x,y+Math.cos(x*.009-j*.07)*34+Math.sin(x*.015+j*.7)*15);
          }
          line(points,'#39291c',68);
          line(points,j%3===0?'#918041':'#477742',57);
          line(points,'#243d31a6',41);
          for(let i=0;i<points.length;i+=2)for(const s of [-1,1]){
            const u=points[i],v=points[i+1];
            path('M'+u+' '+v+' l'+(12*s)+' -10 l'+(-8*s)+' 14Z','#92aa62b5');
          }
        }
        box(-1210,-1260,2420,spring+1181,ramp(p,0,spring-518,0,spring-82,'#193441','#548079','#edc484'));
        p.glow(-216,spring-180,181,'#ffd285',.46);
        ridge(p,spring-81,138,16,'#315c59');
        ridge(p,spring-29,95,6,'#1f4948');
        for(let k=-13;k<=13;k++){
          const x=91*k;
          pine(p,x,spring+6+32*fleck(k),.24+fleck(k+5)*.51,'#203f3b','#629176');
        }
        for(let i=0;i<23;i++){
          const x=121*fleck(i)-60,y=spring-15+64*fleck(i-31);
          p.oval(x,y,22,12,'#2d4a47',.4,'#b2ad80',3);
        }
        shade(p,0,58,258,178);
      });

      glow(0,32,432,'#519588',.47);
      box(-155,-81,310,220,ramp(pen,-145,-89,140,134,'#c69254','#77422a','#8e5e36'),12,'#f2bb59',7);
      for(const sign of [-1,1])for(const y of [-61,39]){
        box(sign*73-62,y,124,80,'#644833',4);
        if(b){
          box(sign*73-62*b,y+39-39*b,124*b,78*b,ramp(pen,0,y,0,y+80,'#315458','#69aba0','#47817a'),3);
          for(let m=0;m<9;m++){
            const u=sign*73+b*(41*Math.cos(m*7+t));
            const v=y+39+35*b*Math.sin(m*6.8);
            line([u-9*b,v,u+9*b,v],'#d4f4ca99',2);
          }
        }
        for(let j=0;j<4;j++)for(let k=0;k<3;k++){
          const x=sign*(28+j*30),cy=y+21+k*24;
          for(const s of [-1,1])oval(x+6*s,cy-4,12,4+b*2,b>.3?'#bced77':'#91b65b',s*.75+.14*Math.sin(t+j));
        }
      }
      line([0,spring,0,129],'#143842',19);
      line([-145,29,145,29],'#143842',19);
      line([0,spring,0,spring+a*(129-spring)],'#80ddd4',16);
      if(b)line([-145*b,29,145*b,29],'#80ddd4',16);
      for(let m=0;m<19;m++){
        const v=spring+a*(129-spring)*((m/19+t*.72)%1);
        line([-5,v,6,v+2],'#effbcbb0',2);
        if(b)for(const s of [-1,1]){
          const u=s*142*b*((m/19+t*.58)%1);
          line([u,24,u+s*2,34],'#effbcba0',2);
        }
      }
      oval(0,spring,57,31,'#80ddd4',0,'#519588',9);
      for(let j=0;j<8;j++){
        const u=(j*.71+t*.27)%1;
        oval(39*Math.sin(j*24),spring-u*(20+91*pulse),u*8,u*8,null,0,'#fff0ad',2);
      }
    },
  });
}
