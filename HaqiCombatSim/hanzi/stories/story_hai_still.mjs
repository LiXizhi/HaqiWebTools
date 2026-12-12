import { ramp, disk, ridge, cottage, grove } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top080_hai_still.md
export const meta = makeMeta({
  id: 'hai_still', glyph: '还', pinyin: 'hái', rank: 80, board: 'silk',
  groups: '1111222',
  compare: '還还',
  colors: ['#203039', '#ecd281', '#fff7d3', '#ab3926'],
  title: '燕子还在吗', subtitle: '屋檐下，数一数燕子。',
  note: '燕子归巢帮我们辨读音。',
  open: '去年住过的泥巢，今年还在。',
  acts: [
    ['归巢', '带燕子回家', '燕子飞回故乡，也叫“还乡”。这里读 huán。', [-202, 17, 117, -53]],
    ['探头', '找找小燕子', '巢里还有一只！“还有”的还读 hái。', [118, 33, 118, -69]],
  ],
  history: '金文的“還”有走路的意思在里面，睘提示读音。',
  structure: '“還”简作“还”，里面换成了不。',
  write: '先写不，再写走之，末笔平捺托住它。',
  words: [
    '还有：巢里多了一只小燕子。',
    '还是：燕子住的还是旧巢。',
    '归还：把借的书送回去。',
  ],
  end: '明年春天，你还会来吗？', again: '点一点听春燕回应',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[18,12,207,12],[37,21,84,21]],
      [[81,-102,48,-64,-18,-24],[61,22,52,39,31,55]],
      [[91,-92,91,11],[60,36,60,74]],
      [[102,-89,177,-45],[68,44,84,60]],
      [[-214,-56,-158,-21],[15,15,28,27],'#a4ecac'],
      [[-199,9,-139,9,-152,67,-94,95],[9,45,26,45,20,57,27,65,24,76],'#a4ecac'],
      [[-182,102,-33,103,113,119,234,105],[8,84,23,77,63,89,93,88],'#a4ecac'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const top=tall?-311:-187;
      const bank=tall?205:147;
      still('riverside',pen=>{
        const {g,line,glow,oval,path,box}=pen;
        box(-1200,top,2400,1600,ramp(g,0,top,0,bank,'#83c2c1','#f6eccb'));
        ridge(pen,-1100,bank,2200,227,'#719f93',2);
        ridge(pen,-1100,bank,2200,129,'#527d73',6);
        for(let i=-12;i<13;i++) {
          grove(pen,i*72,bank,58+24*Math.cos(i*8),'#325d51','#7fa96a',i);
          if(i%3)cottage(pen,88*i+73,bank,.66+.29*Math.cos(7*i),'#283f46','#fff1d7','#7a6455');
        }
        box(-1200,bank,2400,1081,ramp(g,0,bank,0,bank+289,'#92b8a4','#407676','#1d4750'));
        for(let j=0;j<270;j++){
          const x=764*Math.cos(j*17),y=bank+(j*41)%570;
          line([x,y,x+44,y+1],j%2?'#bce2c780':'#0034474f',1.5);
        }
      });
      for(let j=-8;j<9;j++){
        const x=j*89+17*Math.cos(22*j+.48*t),v=bank+29+16*Math.cos(32*j+t);
        oval(x,v,42,7,'#172b2e49');
        line([x-27,v-9,x+31,v-9],'#fce5a88e',2);
      }
      glow(-10,75,590,'#8dbab2',.29);
      for(let i=0;i<15;i++) {
        const x=-249+93*Math.sin(17*i);
        const bottom=221*Math.cos(i*8),stem=[x,top];
        for(let j=0;j<18;j++){
          const y=top+(bottom-top)*j/18,u=x+j*1.8*Math.sin(j*.12+t+i);
          stem.push(u,y);oval(u+9,y,20,5,'#6d996d',.95);
        }
        line(stem,'#6d996d',2);
      }
      box(-1400,top-1500,2800,1555,ramp(g,0,top-419,0,top+33,'#150f1c','#6c342c','#311c1b'));
      for(let j=-10;j<=10;j++){
        const u=j*81;
        line([u,top+32,u*1.28,top-440],'#321c20',14);
        line([u+6,top+32,u*1.28+6,top-440],'#bf7542',3);
      }
      for(let j=0;j<4;j++)box(-1000,top-139-j*160,2000,35,'#632b1e',2,'#3f221d',4);
      box(-1400,top+30,2800,21,'#9e5533',2,'#e6a965',3);
      for(let x=-910;x<970;x+=70){
        oval(x,top,37,32,disk(g,x-11,top-18,55,'#637d86','#283d51','#131e31'),0,'#6d9c9d',5);
        oval(x,top,22,22,null,0,'#90abab',2);
        for(let i=0;i<5;i++)oval(x+11*Math.cos(i*1.257),top+11*Math.sin(i*1.257),8,4,'#839d9c',i*1.257);
      }
      box(209,top+52,75,1300,'#692e23',1,'#bb7249',6);
      line([208,18,114,top+57],'#703924',31);
      function swallow(x,y,scale,wing) {
        g.save();g.translate(x,y);g.scale(scale,scale);
        path('M-28 4L-106 -12L-72 8L-107 36L-20 19Z','#192030');
        g.save();g.rotate(wing);
        path('M10 7 Q-33 -88 -112 -91 Q-60 -47 -59 -9 Q-38 11 10 7','#172331','#587688',3);
        g.restore();
        oval(0,5,55,29,'#162334',-.18);
        oval(10,15,39,18,a>.8?'#e6d4bf':'#fff7d6',-.3);
        oval(38,-10,24,22,'#132134');
        oval(47,3,14,9,'#d97050');
        path('M58 -14L84 -8L57 -4Z','#f3bb52');
        oval(45,-16,5,5,'#ffefd2');oval(46,-15,3,3,'#141924');g.restore();
      }
      g.save();g.beginPath();g.rect(-120,-170,355,193);g.clip();
      swallow(126,54-67*b-8*pulse,.59,.1);g.restore();
      path('M-9 5 Q93 26 229 5 Q202 109 102 104 Q29 101 -9 5',ramp(g,0,0,32,114,'#70422b','#b8854d','#572d26'),'#ecba75',4);
      for(let i=0;i<50;i++){
        const y=22+i%6*12,x=107+(110-y*.73)*Math.sin(i*17);
        line([x-11,y-3,x+12,y+3],'#d69a5b',4);
      }
      swallow(-183+241*a,7-73*a-76*Math.sin(a*Math.PI),.94,.33*(1-a)*Math.sin(t*7)+.6*a);
      if(pulse)for(let i=0;i<3;i++) {
        const x=187+i*11+21*(1-pulse);
        path(`M${x} -40q18 18 0 36`,null,'#fff7d3',pulse*4);
      }
    },
  });
}
