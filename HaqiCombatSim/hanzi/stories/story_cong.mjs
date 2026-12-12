import { makeMeta, makeStory } from './scroll.mjs';
import { shade, fleck, ridge, eaves } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'cong', glyph: '从', pinyin: 'cóng', rank: 98, board: 'stone',
  groups: '1122',
  compare: '從从',
  colors: ['#1d2931', '#f8da85', '#fff6c7', '#d85a40'],
  title: '跟着去采茶', subtitle: '一前一后走上茶山。',
  note: '两人相随有古字依据，竹笠和茶山是故事背景。',
  open: '茶山起雾了。认准前面那顶竹笠。',
  acts: [
    ['带路', '沿坡带路', '前面的人踏上茶垄旁的小路。', [30,-26,115,-26]],
    ['跟上', '跟上脚步', '后面的人跟了上来。跟随，就是“从”。', [-211,12,-77,12]],
  ],
  history: '甲骨文的“从”，像两个人朝一个方向走。',
  structure: '后来还有“從”这种写法。今天的简化字又用了两个人形。',
  write: '左边一撇一点，右边一撇一捺。',
  words: ['跟从：小弟弟跟从姐姐上山。', '从小：姐姐从小就会采茶。', '从前：从前这里只有一条小路。'],
  end: '到啦，两双手一起采春茶。', again: '轻点，茶芽迎风舒展',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M28 11 Q30 36 8 48 M26 30 Q20 63 30 88 M24 56 L49 77 M67 11 Q69 36 47 48 M65 30 Q59 63 69 88 M63 56 L88 77',
    lines: [
      [[-77,-28,-77,51,-105,117],[30,19,30,46,24,65,8,85]],
      [[-77,51,-52,117],[30,54,45,74]],
      [[115,-84,115,29,85,88],[65,13,65,46,55,69,39,89]], [[115,29,145,88],[65,49,73,67,93,86]],
    ],
    paint(pen) {
      const {g,tall,t,a,b,box,line,oval,path,glow,pulse,point}=pen;
      const h=tall?139:0;
      glow(0,-100,590,'#73a197',.89);
      pen.still('terraces',p=>{
        ridge(p,-33-h,365,17,'#52696d');
        ridge(p,-19-h,310,2,'#294b56');
        const {g,box,line,oval,path}=p;
        for(let i=-5;i<6;i++)oval(153*i,57,158,206+h+91*Math.sin(i*29),'#37515a');
        eaves(p,296,-82,.88,'#1a3233','#ccc295','#eeaf5a');
        path('M-1700 75 Q-540 199 0 80 T1700 70 V1300 H-1700Z','#977250');
        for(let j=-2;j<=8;j++){
          const y=148+j*80;
          g.save();
          g.translate(0,y);
          g.rotate(-.166);
          box(-1300,-20,2600,48,'#203438',12);
          for(let i=-19;i<20;i++){
            oval(i*49,-25+6*Math.cos(i*j),36,29,j<0?'#42675c':'#488558');
            if(Math.abs(i)>16)continue;
            const tilt=-.36+.49*Math.cos(i*31+j);
            const x=i*49+9*Math.sin(j*13+i),y=-45+6*Math.cos(j*19+i);
            oval(x,y,25,7,'#a5c768',tilt);
            line([x-18,y-18*tilt,x+18,y+18*tilt],'#dbeba067',1.4);
          }
          g.restore();
        }
        line([-930,259,941,-50],'#ab835a',86);
        for(let j=0;j<43;j++){
          const x=1430*fleck(j)-716;
          oval(x,103-x*.166+65*(fleck(j+109)-.5),11,4,'#563e2e44',-.166);
        }
      });
      for(let i=-5;i<6;i++)oval(153*i-30*(a+b)+28*Math.sin(t*.37),-116-h*.31,153,35,'#e7ead826');
      for(const lead of [true,false]){
        const p=lead?a:b;
        const x=lead?30+85*a:-211+134*b;
        const stride=Math.sin(p*Math.PI*4);
        g.save();
        g.translate(x,107-.166*x);
        shade(pen,-17,1,78,16-stride*4);
        g.scale(lead?1:.79,lead?1:.79);
        for(const side of [1,-1]){
          const toe=side*(30+stride*22);
          line([0,-70,toe*.55+stride*8,-36,toe,-6,toe+12,-6],'#1d2931',13);
        }
        g.translate(0,-7*Math.abs(stride));
        box(-57,-144,42,71,'#aa6632',8,'#f8da85',3);
        for(let j=0;j<4;j++)line([-56,-127+j*12,-16,-127+j*12],'#f8da85',2);
        path('M-12 -134 L19 -128 L27 -61 L-29 -61Z',lead?'#934c35':'#4172a0');
        oval(5,-148,23,26,'#f1bc80');
        oval(19,-151,3,4,'#1d2931');
        path('M-55 -158 L3 -191 L61 -159 Q0 -151 -55 -158Z','#d69542','#f8da85');
        for(let n=-4;n<=4;n++)line([2,-189,n*11,-159],'#815b31',1.3);
        line([2,-118,7,-94,28+stride*14,-81],'#fff6c7',12);
        g.restore();
      }
      if(pulse)for(const sign of [-1,1]) {
        const r=38*Math.sin(pulse*Math.PI);
        oval(point[0]+sign*r*.72,point[1]-r*.57,r,r*.38,'#d5ea8b',-.66*sign);
      }
    },
  });
}
