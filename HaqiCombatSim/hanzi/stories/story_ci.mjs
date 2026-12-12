import { makeMeta, makeStory } from './scroll.mjs';
import { shade, fleck, grain, pine, eaves } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'ci', glyph: '此', pinyin: 'cǐ', rank: 116, board: 'silk',
  groups: '111122',
  compare: '止此',
  colors: ['#1c3634', '#f3c863', '#fff7db', '#b9402b'],
  title: '到此一游', subtitle: '在画里找渡口。',
  note: '止步处是古字的一种解释。盖印只在画纸上。',
  open: '山水画里，哪儿可以坐船？',
  acts: [
    ['寻渡', '沿路找渡口', '脚步停在这儿。这里，也叫此处。', [-207,105,-11,5]],
    ['落印', '按下印章', '在自己的画上盖个印，记住此刻。', [36,-105,36,30]],
  ],
  history: '古代的“此”有脚和人的形状。一种解释是人停步的地方。',
  structure: '今天的“此”，左边是止，右边是匕。',
  write: '左边最后一笔向右上提，右边先撇后竖弯钩。',
  words: ['此处：此处有渡船。', '此时：此时正好起风。', '彼此：我们彼此挥手。'],
  end: '此山，此水，都在我的画里。', again: '点画纸，盖一枚小印',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-92,-119,-92,61],[34,21,34,70]], [[-92,-17,-29,-17],[34,43,51,43]],
      [[-159,-8,-159,97],[19,46,19,75]], [[-214,110,-15,3],[10,80,51,64]],
      [[201,-116,104,-48],[81,28,59,47]],
      [[104,-144,104,91,132,120,224,120,259,82],[59,11,59,70,64,79,83,79,91,76,91,61]],
    ],
    paint(pen) {
      const {g,a,b,tall,line,oval,box,glow,path,point,pulse}=pen;
      const h=tall?357:193;
      pen.still('ink table',p=>{
        p.box(-1200,-1250,2400,2500,'#553629');
        grain(p,-950,-690,1900,1380,false,793);
        shade(p,-441,114,156,182);
        p.oval(-482,46,83,124,'#222833',-.21,'#60636b',6);
        p.oval(-486,36,63,96,'#151923',-.21,'#9f967751',5);
        p.oval(-514,9,37,8,'#bdd3d53a',-1.23);
        for(let j=0;j<3;j++){
          const x=417+j*42;
          p.line([x,-142,x+54,113],'#d39455',15);
          p.oval(x+60,136,9,25,'#131823',-.15);
          p.line([x+49,93,x+54,113],'#422d24',16);
        }
        shade(p,0,29,556,h*1.65);
        p.box(-319,-h,638,h*2,'#dbc891');
        for(let j=0;j<1170;j++){
          const x=628*fleck(j)-314,y=(2*h-12)*(fleck(j+17)-.5);
          p.line([x,y,x+4,y+6*Math.sin(j)],'#5f482235',1.4);
        }
        const {glow,box,path,line}=p;
        glow(0,0,372,'#fff7db',.74);
        for(const x of [-338,338])box(x-19,-h-19,38,2*h+38,'#815439',6,'#c4864c',5);
        for(let i=-3;i<=3;i++){
          const x=i*75;
          const base=12+Math.cos(i)*43;
          const peak=-h+64+29*Math.sin(i);
          path('M'+(x-69)+' '+(base-76)+' Q'+x+' '+peak+' '+(x+22)+' '+peak+' L'+(x+76)+' '+(base-75)+' Z',i%2?'#45756e88':'#1c363457');
        }
        path('M186 -153 Q-64 -63 102 -21 C202 18 -9 102 115 162 H272 C141 106 284 68 178 -19 Q56 -44 186 -153Z','#45756e');
        pine(p,-235,75,.66,'#24443a','#677553');
        pine(p,-199,72,.43,'#255045','#6d815d');
        eaves(p,-68,-31,.43,'#554633','#d0b782','#fcf0c1');
        line([-92,-119,-92,61,-92,-17,-29,-17],'#815439',5);
        line([-159,-8,-159,97],'#815439',5);
        path('M76 22 Q135 46 196 15 L168 46 H109Z','#815439');
        line([134,25,134,-34,166,0,134,0],'#fff7db',4);
      });
      for(let i=0;i<16*a;i++)oval(-214+13*i,110-7*i+5*(i%2),8,4,'#1c3634',-.51);
      function stamp(x,y,r) {
        box(x-r,y-r,r*2,r*2,'#b54130',2);
        box(x-r*.72,y-r*.72,r*1.44,r*1.44,null,1,'#fff7db',3);
        line([x,y-r*.72,x,y+r*.72,x,y,x+r*.72,y],'#fff7db',3);
      }
      if(b>.92)stamp(36,30,32);
      if(b<1){
        const y=-105+b*135;
        shade(pen,41,y+17,79-34*b,29-16*b);
        box(6,y-45,60,51,'#815439',7);
        box(0,y,72,15,'#b54130',3);
      }
      if(pulse)stamp(Math.max(-291,Math.min(291,point[0])),Math.max(-h+26,Math.min(h-26,point[1])),23*pulse);
    },
  });
}
