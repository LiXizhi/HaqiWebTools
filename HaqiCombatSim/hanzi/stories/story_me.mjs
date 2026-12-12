import { dice, hall, shimmer } from './scenery.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

export const meta = makeMeta({
  id: 'me',
  glyph: '么',
  pinyin: 'me',
  rank: 63,
  board: 'xuan',
  groups: '122',
  compare: '麼么',
  colors: ['#231333', '#ffad58', '#fff4c0', '#c74134'],
  title: '灯里藏的是什么',
  subtitle: '提灯看影子，再揭开谜底。',
  note: '灯谜演示“么”的用法，灯架和流苏是记形线索。',
  open: '元宵灯会上，一盏灯里藏着长耳朵。',
  acts: [['提灯', '往上提灯', '这是什么？把灯提到光里，看看影子。',[0,104,0,-70]],['揭谜', '拉开灯纸', '怎么有两只长耳朵？原来是只小白兔！',[-120,0,145,0]]],
  history: '“什么”的“么”，繁体写作“麼”。在这个词里，它读轻声。',
  structure: '看今天的“么”，上面一撇，下面两笔合成“厶”。',
  write: '第一撇短，第二笔撇折，末了补一点。',
  words: ['什么：灯里藏着什么？', '怎么：兔子怎么跑出来了？', '这么：它的耳朵有这么长！'],
  end: '试着出个灯谜，让家里人猜猜。',
  again: '点一点击亮兔灯',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[80,-291,-50,-148],[54,7,40,24,15,42]],
      [[-66,-87,-135,8,-97,121,126,121],[66,28,44,55,23,74,73,68]],
      [[119,103,146,174],[64,56,84,81],'#ff9878'],
    ],
    paint(pen) {
      const {g,a,b,t,tall,pulse,oval,line,box,glow,path,still,wash}=pen;
      const night=tall?-265:-142;
      still('canal',p=>{
        const {g,box,glow,path,line,oval,wash}=p;
        const rnd=dice(124);
        box(-1260,-1300,2520,2600,wash(0,-685,0,340,'#070e28','#2b2048','#6a2342','#332340','#130f25'));
        glow(0,night+66,762,'#ff6b34',.4);
        for(let i=0;i<110;i++)oval(2400*rnd()-1200,night-580*rnd(),1,1,'#ffdba1');
        for(let j=0;j<2;j++)for(let s of [-1,1])for(let i=0;i<8;i++){
          let x=s*(96+i*164), y=night+247+j*105;
          hall(p,x,y,.36+i*.067+j*.19,['#191628','#622737','#be6849'],185+i*42+j,.82);
          if(j)for(let k=0;k<3;k++){
            const u=x-55+55*k,v=y-56;
            glow(u,v,63,'#fc5529',.56);
            oval(u,v,9,14,'#ffb440');
          }
        }
        const bank=night+351;
        box(-1220,bank,2440,1230,wash(0,bank,0,571,'#381936','#271c33','#150e22'));
        for(let j=-10;j<=10;j++){
          shimmer(p,j*31+91,j*106,bank,37,350,'#ff9b3c69',59,.4);
          glow(j*106,bank+31,80,'#fc5226',rnd()*.48);
        }
        path('M-1220 '+(bank+6)+'h773Q0 '+(bank-223)+' 447 '+(bank+6)+'H1220v45h-835Q0 '+(bank-164)+' -385 '+(bank+51)+'H-1220Z','#1d1122');
        for(let i=0;i<140;i++){
          const x=rnd()*2200-1100,y=night+180+132*rnd(),r=2+13*rnd();
          glow(x,y,r*2.8,'#ff6025',.63);
          oval(x,y,r,r,i%2?'#ffbb5e90':'#ffebac64');
        }
        for(let s of [-1,1]) {
          g.save();g.scale(s,1);
          box(777,-1230,160,2400,wash(777,0,937,0,'#55192c','#2e1021','#220d21'));
          for(let x=510;x<940;x+=86)box(x,-1020,16,670,'#391121');
          g.restore();
        }
      },{distance:.63,defocus:5});
      for(let j=-5;j<=5;j++)shimmer(pen,14+j*17,j*108,night+360,24,372,'#ffab6275',11,t);
      glow(0,30,590,'#bd2242',.37);
      for (let s of [-1,1]) {
        const y=tall ? -340 : -210;
        path('M0 '+(y-64)+' Q'+s*380+' '+y+' '+s*950+' '+(y-144),null,'#af6836',5);
        for (let j=0;j<4;j++) {
          const x=s*(tall ? 195+j*67 : 324+j*122), r=20+7*j;
          const f=(Math.sqrt(760*760+760*Math.abs(x))-760)/380;
          const h=y-64*(1-f)*(1-f)-144*f*f;
          const v=h+52+Math.sin(j*8+t)*12;
          line([x,h,x,v+r+23],'#f5ac52',3);
          oval(x,h,5,6,'#8c3822',0,'#ffc068',1.4);
          glow(x,v,r*3,'#ff814a',.32);
          oval(x,v,r,r*.91,'#c84132',0,'#ffa95a',3);
          oval(x,v,r*.58,r*.91,'#e85431',0,'#ffa75a',2);
        }
      }
      const y=102-138*a;
      const tilt=.03*Math.sin(t*1.3)+.095*Math.sin(Math.PI*a)*Math.cos(5*a);
      line([80,-1200,0,y-156],'#db9357',8);
      g.save();g.translate(0,y-156);g.rotate(tilt);g.translate(0,156-y);
      line([0,y-160,-95,y-105,95,y-105,0,y-160],'#ffdc81',4);
      g.save();
      g.translate(0,y);
      glow(0,0,315,'#fa7144',.55+pulse*.35);
      const paper=g.createRadialGradient(-7,12,0,0,11,171);
      paper.addColorStop(0,'#fffbcf');paper.addColorStop(.44,'#ffe2a2');
      paper.addColorStop(.78,'#ff9d49'); paper.addColorStop(1,'#8e2920');
      box(-132,-119,264,244,paper,37,'#7d2322',7);
      glow(0,6,174,'#ffbf41',.11+.08*Math.sin(t*5.4));
      for(let x=-118;x<=118;x+=7)line([x,-94,x+2,99],'#fff5c138',1.2);
      for(let j=0;j<25;j++)line([-121,-94+j*8,122,-96+j*8],'#90441c24',1.15);
      // A single paper shutter slides over the lit rabbit silhouette.
      function rabbit(body) {
        oval(0,58,54,45,body);
        for (const s of [-1,1]) {
          oval(s*23,-48,15,52,body,s*(.22+.14*Math.sin(t*2)*b));
          oval(s*34,92,26,12,body);
        }
        oval(0,5,61,45,body);
      }
      rabbit('#6c3032');
      if (b>0) {
        g.save();
        g.globalAlpha=b;
        rabbit('#fff4da');
        for (const s of [-1,1]) {
          oval(s*22,-52,6,35,'#ea9587',s*.22);
          oval(s*25,3,5,7,'#451c2c');
          oval(s*36,18,11,5,'#fab1a0');
        }
        path('M-5 13 L5 13 L0 19Z','#a13847');
        g.restore();
      }
      box(-126+252*b,-107,252*(1-b),213,'#d14430b5',8);
      for (let i=0;i<6;i++) {
        const x=-126+252*b+i*(1-b)*50;
        line([x,-108,x,106],'#fec57d',3);
      }
      for (let s of [-1,1]) {
        const v=s*116;
        box(-144,v-12,288,24,wash(0,v-12,0,v+12,'#ffd574','#ae4822','#551328','#db752d'),7,'#ffd98e',2);
        box(s*127-6,-104,12,208,wash(s*127-6,0,s*127+6,0,'#a83322','#f2ac42','#420d1c'),4);
        for(let i=0;i<8;i++)box(s*127-5,-84+i*24,10,4,'#fce58f');
        for(let j=-6;j<=6;j++) oval(j*20,s*116,3,3,'#ffbe58');
        for (let j=-4;j<5;j++) line([s*119,127,s*130+j*4+8*Math.sin(t*2),177-Math.abs(j)*3],'#fc7541',3);
      }
      for(let i=0;i<29;i++){
        const dx=Math.sin(.88*t+i*.28)*4+80*tilt;
        path('M0 134 Q-9 160 '+dx+' 177 L'+(dx+(i-14)*1.12)+' '+(233-6*Math.cos(i*29)),null,i%4?'#b92c24':'#ffb845',2);
      }
      oval(0,145,12,14,'#e5a13a',0,'#ffcb75',2);
      glow(0,0,229,'#fff7b6',pulse*.65);
      g.restore();
      g.restore();
    },
  });
}
