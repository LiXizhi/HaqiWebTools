import { ramp, shade, bronze, grain } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top124_quan_all.md
export const meta = makeMeta({
  id: 'quan_all', glyph: '全', pinyin: 'quán', rank: 124, board: 'stone',
  groups: '112222',
  compare: '玉全',
  colors: ['#17282a', '#d6e797', '#f4ffdb', '#b9482b'],
  title: '玉环全了', subtitle: '找齐玉片，串上红绳。',
  note: '拼玉环是完整的比喻。',
  open: '玉环还差哪一块？',
  acts: [
    ['合玉', '合上玉片', '把弯弯的玉片推到缺口，圆环全了。', [245, 18, 87, 18]],
    ['穿绳', '穿入红绳', '穿好红绳，再看看有没有遗漏。', [0, -158, 0, -36]],
  ],
  history: '《说文》记载，篆文的“全”有玉这个部件。',
  structure: '今天写全，上面是人字头，下面写王。',
  write: '撇捺要舒展，下面的王别加点。',
  words: [
    '齐全：玉片和绳子都在。',
    '全部：所有的玉片。',
    '完全：一点也不缺。',
  ],
  end: '小小一块，也不能少。', again: '轻点让玉光绕一圈',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[0,-150,-72,-88],[50,8,34,31,11,49]],
      [[0,-150,72,-88],[50,8,66,31,91,49]],
      [[-72,-50,72,-50],[31,47,69,47],'#bcefa3'],
      [[-91,11,91,11],[33,64,68,64],'#bcefa3'],
      [[0,-86,0,127],[50,47,50,86],'#bcefa3'],
      [[-78,110,78,110],[20,86,81,86],'#bcefa3'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      still('brocade',pen=>{
        const {g,box,line,oval,glow}=pen;
        box(-1200,-1200,2400,2400,ramp(g,-380,-292,389,334,'#8a3529','#371d21','#84352b'));
        const w=tall?301:474,h=tall?483:288;
        grain(g,-778,-819,1556,1638,314);
        box(-w-28,-h-28,2*w+56,2*h+56,'#4f2424',27,bronze(g,0,0,h),9);
        box(-w,-h,2*w,2*h,'#143435',13,'#d0ac70',4);
        g.save();g.beginPath();g.rect(-w,-h,2*w,2*h);g.clip();
        for(let i=-11;i<12;i++)for(let j=-12;j<13;j++){
          const x=i*51+(j%2)*25.5,y=j*43;
          line([x-25,y,x,y-35,x+25,y,x,y+35,x-25,y],'#aad6a822',2);
          oval(x,y,12,6,'#827e4147',j%2?-1:1);
        }
        glow(0,0,590,'#62836c',.76);
        for(let i=0;i<6;i++){
          const r=281+41*i;
          oval(0,0,r,r,'transparent',0,'#e9fbb21c',2);
        }
        for(let i=0;i<24;i++){
          g.save();g.rotate(i*Math.PI/12);
          line([-20,-345,-20,-380,14,-380,14,-362,-6,-362],'#edd89454',4);
          g.restore();
        }
        g.restore();
        for(const u of [-1,1])for(const v of [-1,1]){
          g.save();g.scale(u,v);g.translate(w-15,h-15);
          line([-88,0,0,0,0,-88,-18,-88,-18,-47,-45,-47,-45,-16,-88,-16,-88,0],'#debe79',4);
          oval(-23,-23,11,11,'#fbe48a',0,'#c79241',4);g.restore();
        }
      });
      const h=tall?263:161;
      for(let i=-8;i<=8;i++)line([0,107,i*2.8,h+27],'#b73d35',3);
      oval(0,131,13,15,'#f9e99b');
      shade(g,0,17,169,151,.82);
      shade(g,100+151*(1-a),14,62,105,.68);
      const jade=g.createLinearGradient(-96,-98,102,106);
      for(const [u,c] of [[0,'#5f9373'],[.29,'#b9e5b4'],[.72,'#649d88'],[1,'#9bd59d']])jade.addColorStop(u,c);
      for(const part of [0,1]){
        g.save();g.translate(part*151*(1-a),0);
        path(part?'M93 -71 A117 117 0 0 1 93 71 L48 37 A61 61 0 0 0 48 -37Z':
          'M93 -71 A117 117 0 1 0 93 71 L48 37 A61 61 0 1 1 48 -37Z',jade,'#d5ffd9',4);
        for(let i=0;i<18;i++){
          if((i===0||i===1||i===17)!==!!part)continue;
          const angle=i*Math.PI/9;
          for(let j=0;j<5;j++){
            const r=64+j*12;
            const u=angle+.036*Math.cos(i*12+j);
            line([r*Math.cos(u),r*Math.sin(u),(r+2)*Math.cos(u+.16),(r+2)*Math.sin(u+.16)],j%2?'#adf3c67d':'#20655d61',1.6);
          }
          oval(88*Math.cos(angle),88*Math.sin(angle),11,11,'#38675566',0,'#c9efbc',3);
          oval(88*Math.cos(angle)-3,88*Math.sin(angle)-3,4,3,'#edf6bc');
        }
        g.restore();
      }
      for(let j=0;j<2;j++){
        const u=-2.4+j*.72+.04*Math.sin(t);
        oval(94*Math.cos(u),94*Math.sin(u),22,5,'#f2ffd59c',u+Math.PI/2);
      }
      const y=-206+152*b;
      for(const d of [-1,1]) {
        line([d*14,-1200,d*14,y-79,d*35,y-43,0,y-9,d*18,y+9],'#b73d35',10);
        line([d*12,y-79,d*33,y-43,0,y-9],'#ff835c',3);
      }
      oval(0,y-78,18,13,'#f9e99b');
      const theta=pulse*6.283+.03*Math.sin(t);
      if(pulse)glow(87*Math.cos(theta),87*Math.sin(theta),100,'#fffad8',.96);
    },
  });
}
