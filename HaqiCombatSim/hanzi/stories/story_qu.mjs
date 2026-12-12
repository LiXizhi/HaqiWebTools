import { dice, grain, ridge, haze, hall, shimmer, shafts } from './scenery.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

export const meta = makeMeta({
  id: 'qu',
  glyph: '去',
  pinyin: 'qù',
  rank: 64,
  board: 'stone',
  groups: '11122',
  compare: '去',
  colors: ['#122937', '#ffb976', '#fdeec8', '#c75935'],
  title: '小舟往哪儿去',
  subtitle: '解开缆绳，送小舟去对岸。',
  note: '“去”的早期构形有不同解释，乘船只演示离开的意思。',
  open: '渡口的船要开了，船头还系在木桩上。',
  acts: [['解缆', '提起绳圈', '向上提起绳圈，小舟离开了渡口。',[-160,65,-160,-75]],['过江', '顺水行舟', '顺水往前推，小舟向着远山划去。',[-155,28,188,-36]]],
  history: '甲骨文里的“去”，上头像个张开手脚的人，下头有个口形。',
  structure: '古人已经用“去”表示离开。今天写的时候，上面像“土”，下面是“厶”。',
  write: '第二横写得长些，给下面的撇折留出地方。',
  words: ['离去：小舟慢慢离去。', '去处：对岸有个赏荷的好去处。', '回去：天黑以前，我们再划回去。'],
  end: '你也想坐上小船，到哪儿去看看？',
  again: '轻点江面，听水声',
});

export default function createStory(RT, data) {
  const landing = tall => tall ? 180 : 280;
  const waterline = 55, farScale = .66;
  // Store contours on the boat, then project them at the end of its journey.
  const hull = [
    [-26,-134,38,-134], [-14,-134,-14,-33],
    [-156,-49,-78,-35,0,-31,78,-36,155,-52],
    [-97,1,-192,26,-63,20], [45,-63,108,9],
  ];
  const project = (i,tall) => hull[i].map((n,j) => (j%2 ? waterline : landing(tall))+farScale*n);
  const story = makeStory(RT, data, meta, {
    diagram: 'M18 26 Q46 20 81 26 M50 8 L50 32 L23 55 M50 32 L76 55 M29 65 Q30 94 50 92 Q70 93 71 65 Z',
    lines: [
      [project(0,false),[30,29,71,27]],
      [project(1,false),[50,10,50,48]],
      [project(2,false),[10,50,91,48]],
      [project(3,false),[47,49,25,78,70,75],'#90dddb'],
      [project(4,false),[63,64,80,87],'#ff9e62'],
    ],
    paint(pen) {
      const {g, a, b, t, tall, point, pulse, line, glow, path, box, oval, wash, still} = pen;
      const sunY = tall ? -329 : -210;
      still('estuary', p => {
        const {g, box, oval, glow, line, wash} = p;
        box(-1260,-1300,2520,2600,wash(0,-820,0,46,'#16233f','#253859','#4b6179','#cb7165','#feb474','#fff0bb'));
        glow(114,sunY,432,'#ffc35e',.8);
        glow(114,sunY,197,'#ffe794',.93);
        oval(114,sunY,52,52,'#fff9df');
        const rand = dice(641);
        g.save();
        g.scale(1,.14);
        for(let i=0;i<125;i++)glow(rand()*2220-1110,(sunY+40+178*Math.cos(i*38))/.14,rand()*240+60,'#ffcfaf',.21*rand());
        g.restore();
        shafts(p,114,sunY,498,236,[[-27,54],[52,12],[-184,33],[78,79]]);
        ridge(p,7,-62,208,'#9b5960','#f6b591',34);
        haze(p,26,-108,.29,'#ffd69d');
        ridge(p,9,-23,152,'#695469','#bb8381',33,6);
        haze(p,5,-48,.28,'#ffc693');
        ridge(p,1,21,103,'#303e55','#846170',32,11);
        for(let i=0;i<16;i++) {
          const x=-1061+i*129+rand()*60;
          hall(p,x,28+rand()*6,.12+.27*rand(),['#202e42','#594552','#a47150'],i,.49);
          if(i%3) hall(p,x+49,32,.09+rand()*.08,['#322734','#8c5c49','#bc765c'],i,.32);
        }
        for(let j=0;j<5;j++)hall(p,-376,16-j*25,.305-j*.035,['#242639','#513636','#ae7854'],j,.54);
        line([-376,-139,-376,-178],'#302332',3);
        haze(p,44,20,.16,'#ffc381');
        box(-1280,27,2560,1260,wash(0,27,0,565,'#ae8182','#6b6b7d','#394f65','#203a4d','#122937'));
        glow(114,43,360,'#ffa453',.40);
        g.save(); g.scale(1,.25);
        for(let i=0;i<340;i++){
          const x=rand()*2420-1210, y=28+(rand()**1.6)*1140;
          oval(x,y*4,11+rand()*137,1+rand()*17,i%2?'#03092727':'#fde1bb15');
        }
        g.restore();
        shimmer(p,17,112,30,105,730,'#ffce854b',450,0);
        shimmer(p,53,0,28,1840,580,'#ffe0b339',790,0);
      },{distance:.16,defocus:1.25});
      // Sun glitter, ripples from distant roofs and swallows over the cove.
      shimmer(pen,9,116,29,91,485,'#ffdc9ebf',97,t*1.6);
      shimmer(pen,12,-369,30,117,213,'#161e3273',41,t);
      shimmer(pen,81,0,35,1349,711,'#92bfdb4a',121,t);
      for(let j=0;j<6;j++){
        const x=392*Math.sin(.12*t+3)+j*39-232, y=sunY-33+Math.cos(.34*t+j*.9)*28;
        const wing=9*Math.sin(t*5+j);
        g.save(); g.translate(x,y);
        path('M-15 '+wing+'Q-9 -6 0 1 Q9 -6 15 '+wing,null,'#34323bc9',2);
        g.restore();
      }
      // Weathered pier. Joints narrow in the distance.
      const pier=tall?226:142;
      for(let i=0;i<13;i++){
        const y=pier+26*i+i*i*2, h=26+4*i, x=-139-i*32;
        box(-1260,y,1260+x,h,wash(0,y,0,y+h,'#db9664','#925844','#633d39','#362931'),2,'#2c2531',2);
        grain(pen,x-490,y,491,h,8,100+i);
        oval(x-32,y+h*.43,4,2,'#220f1c');
      }
      const post=-210;
      box(post-21,8,42,pier+26,wash(post-21,0,post+21,0,'#311c28','#874033','#c68a57','#552326'),4);
      grain(pen,post-21,9,42,pier+24,18,371,true);
      oval(post,8,21,8,'#ecb17b',0,'#693e32',3);
      for(let i=1;i<=3;i++)oval(post,8,i*5,i*1.7,null,0,'#7e432d',1);
      for(let i=0;i<7;i++)oval(post,101+6*i,23,7,null,.1,'#bf8e54',4);
      const rock=1-b;
      const x=-91*rock+landing(tall)*b, y=126*rock+waterline*b+Math.sin(t*1.82)*2.4*rock, scale=rock+farScale*b;
      if(a<1) {
        oval(post,57-72*a,25,9,null,0,'#eed197',5);
        path('M-185 '+(57-72*a)+'Q-131 '+(88-87*a)+' '+(x-86*scale)+' '+(y-42*scale),null,'#eed197',4);
      }
      g.save();g.translate(x,y);g.scale(scale,scale);
      // Streaks of reflected hull break up as the oar crosses the water.
      g.save();g.beginPath();
      g.moveTo(-300,-50);g.lineTo(350,-50);g.lineTo(350,300);
      g.lineTo((-374-x)/scale,300);g.lineTo((-138-x)/scale,(pier-y)/scale);
      g.lineTo(-300,(pier-y)/scale);g.closePath();g.clip();
      oval(6,9,158,17,'#1011288c');
      for(let j=0;j<40;j++){
        const l=125-j*1.55, u=11*Math.sin(j*6+t*2.3), v=j*2.7+6;
        line([-l+u,v,l+u,v],j%2?'#40243377':'#1c112874',2.1);
      }
      shimmer(pen,7,35,16,17,108,'#ffb05d7f',18,t*1.5);
      for(let j=0;j<7;j++){
        const d=(t*.35+j/7)%1;
        g.globalAlpha=(1-d)*(.32+.66*b);
        oval(-45-140*d,3+29*d,134+126*d,8+22*d,null,-.06,'#ffe1a9',1.8);
      }
      g.restore();
      if(b)line(hull[3],'#ffe1a9a6',2.5);
      g.rotate(.018*rock*Math.sin(1.65*t));
      path('M-161 -52Q-43 -16 161 -56L105 0Q0 21 -112 0Z',wash(0,-46,0,10,'#a96638','#461f18','#73442c','#301925'),'#321c20',3);
      for(let i=0;i<5;i++)path('M'+(-156+i*10)+' '+(-49+i*11)+'Q0 '+(-11+i*9)+' '+(155-i*10)+' '+(-52+i*11),null,i===0?'#ffce7b':'#b5784677',i?2:4);
      path('M-92 -38Q-82 -138 -26 -134L38 -134Q81 -133 86 -42Z',wash(0,-131,0,-37,'#ffe5a3','#cb8a44','#7c452a','#311b1d'),'#52291a',3);
      for(let i=0;i<25;i++)path('M'+(-86+i*3)+' -36q7 -71 56 -96',null,i%6?'#38171187':'#32211a',i%6?1.15:4.5);
      line(hull[1],'#86452c',7);
      line(hull[1],'#ffc167',2);
      path('M-10 -34Q-6 -121 39 -131Q81 -128 84 -43Z',wash(0,-126,0,-40,'#170e17','#66261d','#33191e'),'#db994c',4);
      for(let i=0;i<5;i++)line([13+i*13,-95,13+i*13,-41],'#311219',2);
      line([34,-126,34,-92],'#f5be76',1.5);
      glow(34,-78,76,'#ff7614',.96);
      oval(34,-78,10,16,'#fff4ba');
      for(const v of [-93,-63])line([26,v,42,v],'#823517',4);
      const oar=108+Math.sin(2.6*t)*30*rock, dip=9+8*Math.cos(2.6*t)*rock;
      line([45,-63,oar,dip],'#40231a',7);
      line([45,-65,oar,dip-2],'#e3aa60',2);
      oval(oar,9,20,5,'#9e5931',.72);
      oval(oar,14,32+Math.cos(2.6*t)*11,5,null,0,'#ffdfa48c',2);
      g.restore();
      // Near-bank sedges bend from their roots.
      const bank=tall?367:742;
      for(let i=0;i<42;i++){
        const u=bank+138*Math.sin(i*29), v=328-127*Math.sin(i*23), h=51*Math.sin(i*14)+18*Math.sin(t*.92+i*.13);
        path('M'+(u+57)+' 716Q'+(u+14)+' '+(v+65)+' '+(u+h)+' '+v+'q54 44 '+(76-h)+' '+(716-v)+'Z',i%3?'#131e2d':'#24333a');
        if(i%7===0)oval(u+h,v,5,31,'#6b4938',-.28);
      }
      if(pulse) for(let j=0;j<3;j++) oval(point[0],Math.max(40,point[1]),(1-pulse)*127+j*21,(1-pulse)*26+j*4,null,0,'#ffde9d',3*pulse);
    },
  });
  const wide = story.morphSource();
  const tall = { ...wide, rows: wide.rows.map(([, ...rest],i) => [project(i,true),...rest]) };
  story.morphSource = ctx => ctx?.portrait ? tall : wide;
  return story;
}
