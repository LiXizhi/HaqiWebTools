import { ramp, disk, shade, ridge, grove, cottage } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top075_qi_rise.md
export const meta = makeMeta({
  id: 'qi_rise', glyph: '起', pinyin: 'qǐ', rank: 75, board: 'xuan',
  groups: '1111111222',
  compare: '巳己起',
  colors: ['#233557', '#fabe54', '#fff3cd', '#c94c32'],
  title: '纸燕起飞', subtitle: '迎着春风放纸鸢。',
  note: '纸鸢升空用来讲“升起”。',
  open: '草尖倒向一边，春风来了。',
  acts: [
    ['迎风', '抬起纸燕', '先把纸燕抬起来，让翅膀兜住风。', [-104, 100, -23, 6]],
    ['放线', '放长风筝线', '线慢慢放长，纸燕越飞越高。', [-23, 6, 117, -130]],
  ],
  history: '《说文》讲“起”，是站起来的意思。',
  structure: '小篆用巳提示读音，今天走旁里写己。',
  write: '走的捺伸长些，托住右边的己。',
  words: [
    '起身：从草地上站起来。',
    '起风：风开始吹了。',
    '升起：风筝飞上了天。',
  ],
  end: '线这头是我，那头是春天。', again: '轻点让纸燕摇一摇',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-205,78,-119,78],[16,22,49,22]], [[-163,75,-163,152],[34,7,34,40]],
      [[-206,152,-119,152],[8,40,54,40]], [[-163,111,-136,80,-73,41],[33,40,33,73]],
      [[-73,41,25,-47],[34,58,50,58]], [[61,-41,-19,27,-141,42],[20,54,17,72,6,87]],
      [[53,-41,-8,59,142,77],[20,66,52,84,90,88]],
      [[31,-146,129,-91,207,-150],[58,24,79,24,79,46],'#fc9953'],
      [[64,-108,157,-108],[60,45,79,45],'#fc9953'],
      [[67,-99,114,-46,177,-106],[58,45,58,63,62,69,88,69,91,61],'#fc9953'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const h=tall?302:172;
      still('spring',pen=>{
        const {g,line,oval,box,path,glow}=pen;
        box(-1200,-1200,2400,1260,ramp(g,0,-566,0,h,'#234a73','#7ab6cf','#fff5ce'));
        ridge(pen,-1170,h,2340,384,'#59869b',2);
        ridge(pen,-1170,h,2340,286,'#416d78',4);
        glow(0,-200,760,'#e8edd7',.34);
        for(let j=0;j<3;j++)for(let i=-5;i<=5;i++){
          const x=i*234+j*73;
          path(`M${x-306} ${h+111}q306 ${-560+j*173+80*Math.cos(i)} 612 0v1140h-612Z`,['#23587e','#318583','#86cbbd'][j]);
        }
        for(let d of [-1,1]){
          for(let i=0;i<6;i++) {
            const u=d*(292+i*91),v=h-39+33*Math.cos(i);
            grove(pen,u,v,100+48*Math.sin(i*3),i%2?'#428866':'#479852','#86b657',i*7);
            if(i%2)cottage(pen,u-44,v+14,.92,'#2e4e57','#fae9bc','#96603d');
          }
        }
        box(-1200,h+9,2400,1100,ramp(g,0,h,0,h+316,'#8bc773','#4e9962','#25615a'));
        for(let i=0;i<492;i++){
          const x=772*Math.sin(47*i),y=h+26+i;
          line([x,y,x+17,y-24,x+23,y-27],'#afdb7f60',3);
        }
      },{distance:.14,defocus:.7});
      for(let i=0;i<9;i++) {
        const x=((t*13+i*210)%1740)-870, y=-i*139%410-80;
        oval(x,y,121,17,'#e9ffef34');oval(x-50,y-13,52,22,'#e9ffef27');
      }
      shade(g,-104+66*a,h+54,113,22,.62*(1-b));
      for(let i=0;i<98;i++){
        const x=i*15-735, y=h+Math.cos(i)*20;
        line([x,y+40,x+6,y-9,x+16+9*Math.sin(t*3+i),y-27],'#b9d894',4);
        if(i%3===0)oval(x+16+9*Math.sin(t*3+i),y-27,8,6,i%2?'#ffdb5d':'#ffefe6');
      }
      const x=-104+81*a+140*b, y=100-94*a-136*b+7*Math.sin(2*t);
      const base=tall?269:115;
      path(`M-163 ${base} Q${x-78} ${base-8} ${x} ${y}`,null,'#fff9ca',2);
      box(-198,base-33,68,66,'#b18146',9);
      for(let j=-3;j<=3;j++)line([-188,base+j*8,-137,base+j*8-4],'#f8d880',6);
      for(const d of [-1,1])line([-203,base+37*d,-119,base+37*d],'#8b4023',12);
      g.save();g.translate(x,y);g.rotate(.21+.06*Math.sin(2*t)+pulse*.5*Math.sin(16*pulse));
      for(const d of [-1,1]){
        g.save();g.scale(d,1);
        const tail=[];
        for(let i=0;i<=25;i++) tail.push(38+6*i,53+i*(3.2+1.9*d)+i*Math.sin(t*3+i*.18)*.9);
        line(tail,d===1?'#f8d880':'#ee5a35',6);
        path('M0 -39 Q49 -12 118 -77 Q121 -11 29 15 L58 71 L0 31Z','#162f44','#ffe7a3',4);
        path('M13 -23 Q51 -4 102 -56 Q95 -16 36 2Z','#ee5a35');
        for(let i=0;i<4;i++) oval(44+13*i,-9-i*8,9,4,'#f8d880',-.54);
        path('M8 16 L32 24 L45 55Z','#86cbbd');g.restore();
      }
      oval(0,-9,28,49,disk(g,-11,-23,76,'#ffffec','#f1dfb5','#81523b'));oval(0,-42,29,25,'#172c3c');oval(0,-23,21,12,'#ee5a35');
      for(const d of [-1,1]) oval(d*14,-47,5,5,'#fff6cf');
      path('M-6 -56L0 -75L6 -56Z','#f8d880');
      g.restore();
    },
  });
}
