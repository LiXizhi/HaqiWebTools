import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, grain, eaves, bricks, flagstones } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'kai', glyph: '开', pinyin: 'kāi', rank: 94, board: 'stone',
  groups: '1122',
  compare: '開开',
  colors: ['#371b20', '#f5bd72', '#fff4bb', '#b33f30'],
  title: '开门见春', subtitle: '院子里的桃花开了吗？',
  note: '门闩帮助记笔画，桃花用来讲词义。',
  open: '门还关着，花香先跑了进来。',
  acts: [
    ['抽闩', '向左抽门闩', '把横着的木闩抽出来。', [0,46,-158,46]],
    ['推门', '推开双门', '门开了，桃花也开了！', [48,0,196,0]],
  ],
  history: '《说文》里的“開”，外面是“門”，里面是“幵”。',
  structure: '简化字“开”省去了外面的门框。',
  write: '两横上短下长，再写撇和竖。',
  words: ['开门：清早开门迎客。', '开花：桃树开花了。', '开口：我开口问好。'],
  end: '开门第一声，春天好！', again: '轻点，添一朵桃花',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-160,-175,160,-175],[29,20,71,20]],
      [[-286,46,-25,46],[9,48,91,48]],
      [[-165,-175,-165,46,-184,165],[37,20,37,52,32,69,21,85]],
      [[165,-175,165,165],[63,20,63,90]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,box,oval,path,line,glow,pulse,point}=pen;
      const h=tall?330:175;
      pen.still('garden',p=>{
        p.box(-1200,-1250,2400,2500,ramp(p,0,-h-300,0,h+340,'#170f1b','#87543f','#492c32'));
        bricks(p,-1200,-h,2400,h*2,47);
        p.box(-1200,h,2400,1090,'#442e30');
        flagstones(p,h,741);
        p.box(-251,-h,502,h*2,ramp(p,0,-h,0,h,'#587f75','#bdd3af','#3e6558'));
        eaves(p,-80,h-26,1.38);
        for(const s of [-1,1]) {
          for(let j=0;j<4;j++){
            p.box(270*s-87+13*j,-h-73+9*j,174-26*j,12,'#85392b',2,'#e3a65b');
          }
        }
        for(let i=-27;i<28;i++){
          p.box(i*43,-h-184,42,104,'#292230',12,'#a46540');
          p.oval(i*43+21,-h-78,22,22,'#412831',0,'#cc8d54',3);
          p.oval(i*43+21,-h-78,9,9,'#aa6148');
        }
      });
      glow(20,-90,220,'#ffdaa3',.8);
      function flower(x,y,r){
        for(let i=0;i<5;i++){
          const d=i*1.257+.15;
          oval(x+r*Math.cos(d),y+r*Math.sin(d),r,r*.78,i%2?'#ffd8bb':'#ffb698',d);
        }
        oval(x,y,r*.58,r*.58,'#f5bd72');
      }
      g.save();
      g.scale(1,h/200);
      path('M220 210Q160 80 122 32L-58 -70L-148 -176L-40 -82L85 -22L44 -182L152 5L210 90Z','#3a2120');
      line([-60,-76,-155,-52,-206,-81],'#3a2120',8);
      g.restore();
      for(let j=0;j<19*b;j++)oval(12*j-100,(-140+j*6)*h/200,18,5,'#597532',j*.65);
      for(let i=0;i<29;i++){
        const x=(i*109)%302-151;
        flower(x,(-103+x*.43+43*Math.sin(i*44))*h/200,(6+4*Math.cos(i*31))*b);
      }
      for(const sign of [-1,1]){
        g.save();
        g.scale(sign,1);
        box(217,-1100,88,2400,'#7f3023',5,'#d7884d',6);
        g.translate(216,0);
        g.scale(1-b*.81,1);
        g.translate(-216,0);
        box(0,-h,216,h*2,ramp(pen,0,-h,0,h,'#401519','#b34027','#5c2119'),0,'#d7884d',5);
        for(let i=0;i<4;i++){
          box(15+48*i,-h+18,39,2*h-36,'#96392c',2,'#60281e',2);
          for(const y of [119,-119])oval(34+48*i,y,8,8,'#f5bd72');
        }
        grain(pen,8,-h+12,196,2*h-24,true,31);
        shade(pen,72,-29,56,52);
        oval(66,-64,28,28,'#d7884d',0,'#f5bd72',4);
        oval(66,-38,20,23,'transparent',0,'#44261b',9);
        oval(66,-40,20,23,'transparent',0,'#f5bd72',6);
        box(49,19,30,54,'#402523',3,'#f5bd72');
        g.restore();
        shade(pen,sign*(81+147*b),h+43,220-103*b,29);
      }
      box(-335,-h-38,670,38,'#96392c',5,'#d7884d',5);
      box(-317,h,634,36,'#60281e',5,'#d7884d',5);
      const x=-131-156*a-82*b;
      g.save();
      g.globalAlpha=1-b;
      box(x,34,262,23,'#824629',4,'#f5bd72',3);
      g.restore();
      for(let i=0;i<11;i++)oval(-155+31*i+18*Math.cos(t+i),((t*43+i*93)%(2*h))-h,4*b,9*b,'#ffd8bb',i+t);
      if(pulse)flower(point[0],point[1],21*Math.sin(pulse*Math.PI));
    },
  });
}
