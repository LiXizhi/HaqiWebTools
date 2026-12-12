import { dice, ridge, haze, hall, shimmer } from './scenery.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

export const meta = makeMeta({
  id: 'ru',
  glyph: '如',
  pinyin: 'rú',
  rank: 67,
  board: 'silk',
  groups: '111222',
  compare: '女口如',
  colors: ['#19223d', '#ffc99c', '#fff5d5', '#ab4145'],
  title: '一弯月如小船',
  subtitle: '转一转团扇，给天上的月亮找个伴。',
  note: '团扇上的月和船用来讲比喻，早期的“如”已有女、口两部分。',
  open: '扇面上有一条小船，天上有一弯月亮。',
  acts: [['转扇', '转正团扇', '转一转，把弯弯的船舷朝上。',[-134,128,0,8]],['对月', '移船对月', '往上一送。月牙如小船，哪里最像呢？',[0,66,0,-52]]],
  history: '古文字里的“如”，能看见“女”和“口”两个部分。',
  structure: '今天的“如”仍是左“女”右“口”。说两样东西相像，也能用“如”。',
  write: '女字旁的第三笔向右上提，右边的口写小些。',
  words: ['如同：月牙如同小船。', '如果：如果能登上月亮，你想看什么？', '如愿：小船如愿找到了月亮。'],
  end: '看看窗外，还有什么像一弯月牙？',
  again: '轻点扇面，落下花瓣',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-30,140,-65,214,6,258],[33,9,17,52,34,64,45,76],'#ffac9f'],
      [[0,128,-36,260],[45,34,38,58,28,75,10,86],'#ffac9f'],
      [[-93,-33,-37,-18,19,-18],[8,47,43,41],'#ffac9f'],
      [[-6,-68,-6,-33],[55,37,61,71]],
      [[-6,-68,48,-68,48,-33],[56,37,84,34,79,68]],
      [[-6,-33,48,-33],[61,71,82,68]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,pulse,point,oval,line,path,box,glow,still,wash}=pen;
      const my=tall?-342:-287;
      const bank=tall?153:106;
      still('moonwater',p=>{
        const {box,glow,line,path,oval,wash}=p;
        const rnd=dice(670);
        box(-1250,-1300,2500,2600,wash(0,-612,0,bank,'#050e24','#162645','#3a5072','#bd8090'));
        glow(-45,my,440,'#6286b4',.61);
        for(let i=0;i<200;i++)oval(2100*rnd()-1050,-655*rnd(),1,1,'#ffe8c6bd');
        ridge(p,3,bank-36,281,'#354368','#b98795',bank);
        haze(p,5,bank-93,.14,'#ece6ff');
        ridge(p,38,bank-14,139,'#172238','#545170',bank,15);
        hall(p,-370,bank,.8,['#172338','#452c3d','#a8755a'],274,.8);
        hall(p,-370,bank-88,.51,['#151d2f','#452c3d','#cb8c65'],12,.58);
        hall(p,416,bank,.54,['#112138','#403043','#84503b'],18,.67);
        path('M-870 '+bank+'q240 -118 502 0l-22 32q-222 -117 -468 -8Z','#282739');
        box(-1270,bank,2540,1180,wash(0,bank,0,bank+442,'#846682','#304563','#142542','#0c1925'));
        shimmer(p,37,0,bank,1521,659,'#f2bec634',485,0);
        shimmer(p,24,-369,bank,144,240,'#ffb9698c',110,3);
        for(let s of [-1,1])for(let j=0;j<18;j++){
          const u=s*(277+551*rnd()),v=bank+58+470*rnd();
          oval(u,v,24+rnd()*111,6+rnd()*21,j%2?'#1a293f':'#23384a');
          line([u-28,v,u+18,v+2],'#e7bda04e',1.5);
        }
      },{distance:.3,defocus:1.4});
      shimmer(pen,78,-3,bank+5,209,395,'#ffe2ad88',56,t);
      shimmer(pen,274,-375,bank,89,203,'#f0884966',29,t);
      for(let i=0;i<17;i++){
        const v=(t*.067+i*.173)%1;
        oval((tall?210:431)+279*Math.sin(i*136)-321*v,-316+770*v,7,1+3*Math.abs(Math.sin(2*t+i)),'#f59a9fb8',i+t*.6);
      }
      g.save();g.translate(0,my);
      path('M-90 -25 Q-20 49 90 -25 C62 66 -60 70 -90 -25','#ffe5ad','#fff9d2',3);
      g.restore();
      glow(0,my,128,'#ffe2a3',.3);
      function petal(x,y,r) {
        g.save();g.translate(x,y);g.rotate(r);
        for(let j=0;j<5;j++) {
          g.rotate(Math.PI*.4);
          oval(0,10,8,11,j%2?'#dc7888':'#f7b8b2');
        }
        oval(0,0,5,5,'#f4cc77');g.restore();
      }
      g.save();g.translate(tall?-150:0,tall?-130:0);
      path('M850 -80 Q661 -67 531 -182 L409 -156 Q306 -83 188 -176 M510 -168 Q425 -271 381 -268',null,'#342029',16);
      for(let i=0;i<18;i++) petal(213+i*26,-150+29*Math.sin(i*1.9),i);
      g.restore();
      g.save();g.translate(0,68-120*b);g.rotate((1-a)*-.78);
      line([0,105,-34,314],'#b56848',17);
      line([-5,114,-38,313],'#f6cd97',4);
      line([-27,222,-59,263,-8,277,-37,302,-71,272,-23,240],'#d77678',6);
      oval(0,0,158,158,wash(-139,-129,143,96,'#c99570','#f6d4a5','#ffefcb','#d6b388'),0,'#8c4929',10);
      for(let j=-14;j<=14;j++){
        const r=Math.sqrt(151**2-(j*10)**2);
        line([-r,j*10,r,j*10],'#9d572019',1);
        line([j*10,-r,j*10,r],'#fffcd551',2);
      }
      for(let j=0;j<74;j++){
        const v=j*Math.PI/37;
        line([152*Math.cos(v),152*Math.sin(v),159*Math.cos(v+.023),159*Math.sin(v+.023)],'#f6c77e',2);
      }
      glow(94*(1-a),-71,124,'#fff5d2',.4);
      oval(0,0,148,148,null,0,'#dbad83',3);
      for(let j=0;j<10;j++){
        const y=46+9*j,u=Math.sqrt(140*140-y*y);
        path('M'+(-u)+' '+y+' Q0 '+(y+j%3*5)+' '+u+' '+y,null,'#8aa4a5',2);
      }
      path('M-94 18 Q-20 92 94 18 C62 99 -60 102 -94 18','#985036','#703830',4);
      box(-6,-16,54,69,'#eac787',2,'#6b3533',4);
      path('M-17 -14 L4 -30 H44 L63 -14Z','#486074');
      for(let i=0;i<4;i++) line([i*12+2,-11,i*12+2,48],'#926143',3);
      path('M-54 28 L-100 -57',null,'#6b3533',5);
      for(let i=0;i<6;i++)path('M'+(-94+i*5)+' '+(-46+i*9)+'l-19 20',null,'#a26542',2);
      for(let i=0;i<5;i++) {
        const u=-63+26*i,v=56+i%2*8;
        oval(u,v,5,2,'#d98233');
      }
      g.restore();
      if(pulse) for(let j=0;j<8;j++)petal(point[0]+Math.sin(j*18+t)*118,point[1]+(1-pulse)*204-j*20,t+j);
    },
  });
}
