import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, shade, fleck, ridge, eaves, flagstones } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'wen_ask', glyph: '问', pinyin: 'wèn', rank: 137, board: 'xuan',
  groups: '111222',
  compare: '門問问',
  colors: ['#1b2835', '#f6c76b', '#fff7d6', '#c1442a'],
  title: '请问，书院在哪儿', subtitle: '到陌生地方，先问个好。',
  note: '问路是用法示例。“门”在古时提示读音。',
  open: '竹林里有扇门，门里有位先生。',
  acts: [
    ['问路', '向先生问路', '先生好，请问去书院怎么走？', [-175,0,-41,-41]],
    ['答话', '看看指路牌', '先生指了指右边。顺着竹林走就到。', [41,65,200,-3]],
  ],
  history: '《说文》讲“問”，口和说话有关，“門”提示古时的读音。',
  structure: '“問”简化成“问”，门里仍有一个口。',
  write: '门三笔，口也三笔。',
  words: ['问好：见面先问好。', '请问：请问，这是书院吗？', '问题：读书时我有个问题。'],
  end: '有了问题，别忘了开口问。', again: '轻点，送出问候',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-125,-179,-89,-144],[32,12,42,21]], [[-132,-128,-132,148],[22,22,22,84]],
      [[-43,-139,132,-139,132,148,103,143],[52,17,83,17,83,85,68,80]],
      [[149,-30,149,24],[41,41,43,62]], [[149,-30,252,-30,252,24],[41,41,66,41,64,62]],
      [[149,24,252,24],[43,62,64,62]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,line,path,box,glow,oval,pulse}=pen;
      const h=tall?225:144;
      pen.still('scholars-gate',p=>{
        const {box,line,oval}=p;
        box(-1200,-1230,2400,2460,ramp(p,0,-520,0,0,'#174054','#bed0a7','#528b7d'));
        ridge(p,-h,162,70,'#517376');
        for(let i=-4;i<=4;i++)eaves(p,i*206+42,63-h,1.42,'#2d4352','#d4c9ac','#aa946a');
        box(-1200,-h,2400,1300,ramp(p,0,-h,0,165,'#84685b','#d7c29b','#cfaa75','#7a5341'));
        for(let i=-2;i<=2;i++)if(i){
          const x=342*i;
          box(x-76,-112,152,151,'#302835',3,'#884634',7);
          box(x-67,-104,134,135,'#e6c08a');
          for(let j=-2;j<=2;j++)for(let k=0;k<5;k++){
            const u=x+j*27,v=-90+k*27;
            line([u-14,v,u,v-14,u+14,v,u,v+14,u-14,v],'#5a3d33',3);
          }
        }
        for(let k=0;k<68;k++){
          const x=(k%2?1:-1)*(145+fleck(k)*388),y=271*fleck(71+k)-h;
          oval(x,y,8,43,'#25352e36',.67*Math.sin(k));
        }
        box(-1200,142,2400,1100,'#4c5963');
        flagstones(p,142,440);
        for(let j=0;j<3;j++){
          box(-166-22*j,125+23*j,332+j*44,22,'#827d76',3,'#655959',2);
          box(-166-22*j,125+23*j,332+j*44,7,'#c3b593');
        }
      });
      glow(-86,-124,673,'#527879',.85);
      g.save(); g.beginPath(); g.rect(-1200,-1200,2400,1200-h); g.clip();
      for(let i=-14;i<=14;i++){
        const x=51*i+50*Math.sin(i*23);
        line([x,-1030,x+76,388],'#38645b',17);
        for(let j=0;j<6;j++)oval(x,-357+71*j,51,9,'#66966f',Math.sin(i*53+j+t*.04));
      }
      g.restore();
      for(let i=-23;i<=23;i++)box(i*48,-h-16,48,37,'#1b2835',13,'#527879',4);
      box(-132,-142,264,295,'#9f4736',8,'#fcc876',5);
      oval(0,3,118,119,'#1b2835',0,'#527879',9);
      glow(8,5,178,'#f5b061',.18+.60*a);
      const ease=p=>{ p=Math.max(0,Math.min(1,p)); return p*p*(3-2*p); };
      const {word,opacity,reduced}=pen;
      const attend=word===0||word===2?1-opacity:1;
      const turn=ease(b*2.2)*attend, arm=ease((b-.17)/.78)*attend;
      const greet=a*(1-.92*b)+pulse*.48+(word===0?opacity*.81:0);
      const light=ease((b-.77)/.23)*attend;
      const hair='#1b232f';
      // The carved sign stays at the gate. The teacher's eyes lead the gesture.
      shade(pen,201,142,44,11);
      box(194,-39,14,183,'#743d28',6,'#522b24',2);
      box(197,-31,3,162,'#e6a05c',2);
      if(light)glow(200,-7,98,'#ffc471',.57*light);
      box(149,-30,103,54,ramp(pen,149,-32,158,33,'#c88044','#824027','#592d21'),6,'#582b1d',4);
      box(153,-26,95,46,null,4,'#edbc72',2);
      for(let i=0;i<5;i++)line([158,-22+9*i,210,-20+9*i,244,-23+9*i],'#481f1c43',2);
      for(const color of ['#d79654','#fff7b7']){
        g.save();
        if(color==='#fff7b7')g.globalAlpha*=light;
        line([169,-3,229,-3,215,-15,229,-3,215,9],color,5);
        g.restore();
      }
      // Both pairs of feet stay planted as the upper body bows and turns.
      for(const child of [true,false]){
        const x=child?-184:9, y=child?149:127;
        shade(pen,x,y,child?56:75,13);
        g.save();g.translate(x,y);
        if(child)g.scale(.76,.76);
        const cloth=child?'#9a3227':'#245057',trim=child?'#f3a958':'#bfcec1';
        const silk=ramp(pen,-45,0,48,-13,cloth,child?'#e0703d':'#5b9390',cloth);
        for(const d of [-1,1])oval(d*22,-5,17,7,hair);
        path('M-29 -87 Q-33 -44 -47 -13 Q-9 0 47 -13 Q29 -69 31 -88Z',silk,'#522b22',2);
        for(let i=-2;i<=2;i++)line([9*i,-77,16*i,-15],'#331e242e',4);
        path('M-43 -20 Q0 -7 43 -20',null,trim,3);
        g.translate(0,-83);
        g.rotate(child?.33*greet:-.07+.11*turn);
        path('M-32 0 L-34 -40 Q-32 -63 0 -60 Q30 -62 33 -45 L31 3Z',silk);
        line([-19,-55,14,-20,23,-5,23,1],trim,5);
        line([19,-54,-14,-18],'#fff0c9',6);
        box(-34,-6,68,11,'#56382d',3,'#dc9f5a',2);
        box(-7,-5,14,9,'#ffcf7a',3);
        g.save();g.translate(0,-83);
        const face=child?1:turn*2-1;
        oval(-11*face,-36,17,16,hair);
        line([-11*face-21,-37,-11*face+22,-41],'#d49648',4);
        oval(0,-6,36,36,hair);
        oval(6*face,2,30,32,ramp(pen,-21,-26,18,22,'#db8652','#ffdda3','#e8a369'));
        path('M-34 -1 Q-40 -33 -9 -34 Q23 -41 34 -14 Q14 -11 -5 -22 Q-17 -5 -34 -1Z',hair);
        oval(-25*face,6,6,9,'#edab73');
        const blink=!reduced&&Math.cos(t*1.8+(child?1:0))>.994;
        for(const d of [-1,1]){
          const u=face*15+d*10;
          line([u-5,-8,u+4,-9],hair,2);
          oval(u,0,2.6,blink?.7:4,hair);
        }
        if(!child){
          const dx=face*11;
          path('M'+(dx-14)+' 15 q12 6 28 0 q0 22 -15 39 q-17 -23 -13 -39Z','#d6d3b9');
          line([dx-6,23,dx-1,44],'#fff3d9',2);
        }
        oval(face*17,12,4,child?1+3*greet:1+3*Math.sin(arm*Math.PI),'#a14e37');
        g.restore();
        if(child){
          const lift=32*greet;
          line([17,-39,28,-6-lift,49,-7-lift],cloth,23);
          oval(51,-11-lift,12,9,'#ffc88a');
          line([-22,-40,-11,-6-lift,37,-7-lift],'#882e24',31);
          line([-22,-40,-11,-9-lift,36,-10-lift],'#c94d30',24);
          line([33,-20-lift,33,4-lift],trim,5);
          oval(45,-12-lift,10,8,'#ffdaa4');
        }else{
          const lift=word===2?22*opacity:0;
          box(-49,-46-lift,45,57,'#253449',4,'#dac58c',3);
          box(-40,-41-lift,11,27,'#fcefcb',1);
          oval(-39,-6-lift,13,9,'#efab70');
          // Two articulated segments joined at the elbow, cuff follows the wrist.
          const ex=34+29*arm,ey=2-27*arm,wx=32+67*arm,wy=32-77*arm;
          path('M19 -52 Q'+ex+' -45 '+(ex+13)+' '+(ey-7)+' L'+(wx+1)+' '+(wy-10)+' L'+(wx-4)+' '+(wy+17)+' Q'+ex+' '+(ey+38)+' 20 6Z',silk,cloth,2);
          line([29,-41,ex,ey,wx,wy],'#55847f',22);
          g.save();g.translate(wx,wy);g.rotate((1-arm)*1.52-.08);
          oval(12,0,15,9,'#ffc488');
          line([14,-4,21+16*arm,-6],'#ffda9b',6);
          line([2,-13,2,15],'#eed698',6);
          g.restore();
        }
        g.restore();
      }
    },
  });
}
