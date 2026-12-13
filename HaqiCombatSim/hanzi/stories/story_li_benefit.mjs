// 利 · Top 155 · docs/top155_li_benefit.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, speck } from './atelier_c.mjs';
import { ridge, haze, hall, shimmer } from './scenery.mjs';

export const meta = makeMeta({
  id: 'li_benefit', glyph: '利', pinyin: 'lì', rank: 155, board: 'bamboo',
  groups: '1111122', compare: '禾利',
  colors: ['#102c30','#ffd178','#fff8ca','#b34422'],
  title: '稻田里的水路',
  subtitle: '抬起水闸，疏通水沟，让秧苗喝到水。',
  note: '给稻田引水，用来说明什么是“有利”。',
  open: '田里干了，水却还拦在小木闸后面。',
  acts: [
    ['提闸','抬起小木闸','向上抬起闸板，让水流进田边的沟里。',[172,54,172,-105],2],
    ['引水','疏通田埂缺口','往左推开土块，水就能沿着缺口流到稻田里。',[82,115,-134,115],3],
  ],
  history: '甲骨文的“利”把禾和刀画在一起，像在收割庄稼。',
  structure: '今天写“利”，左边是禾，右边是立刀旁。灌水有利于禾苗生长。',
  write: '禾的末笔在这里写成点。右边先写短竖，再写竖钩。',
  words: [
    '水利：小水闸也是水利设施。',
    '顺利：清水顺利地流进了稻田。',
    '有利：充足的水分有利于禾苗生长。',
  ],
  end: '听，水还在流。稻田里又冒出了新芽。',
  again: '轻点稻田长出新芽',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    durations: [1520,1360],
    lines: [
      [[-23,-150,-66,-146,-112,-110],[52,18,36,24,18,29]],
      [[-232,-53,-125,-60,-11,-53],[11,43,53,41]],
      [[-109,-124,-117,117],[35,25,35,88]],
      [[-112,1,-178,14,-234,69],[34,45,23,63,8,78]],
      [[-111,11,-54,28,-18,62],[41,51,52,63]],
      [[113,-122,113,74],[63,30,63,63],'#87eff8'],
      [[233,-170,233,95,198,95],[79,11,79,86,67,80],'#87eff8'],
    ],
    paint({g,still,tall,a,b,t,word,opacity,finale,pulse,point,path,box,oval,line,glow,wash}) {
      g.save();
      if(word>=0&&!tall){g.translate(0,108);g.scale(.78,.78);}
      still('valley',p=>{
        const {g,box,oval,line,wash,glow}=p;
        const y=tall?-340:-192;
        box(-1220,-1300,2440,2600,wash(0,y-295,0,80,'#235475','#f8c277','#fff2b2'));
        glow(76,y,192,'#ffcd61');oval(76,y,42,42,'#fff8ca');
        ridge(p,13,-35,tall?265:144,'#819359','#b5bf84',8);
        haze(p,5,-79,.5,'#fff7c6');
        ridge(p,6,18,98,'#406651','#8a9e4a',50,13);
        hall(p,tall?-157:-372,14,.48,['#323c3b','#fbe6bb','#935034'],12,0);
        box(-1200,20,2400,1230,wash(0,20,0,370,'#d1bc48','#a76b39','#674429','#232c2c'));
        for(let j=0;j<6;j++){
          const y=27+j*7+j*j;
          line([-1200,y,1200,y],'#77732d',6);
          line([-1200,y-3,1200,y-3],'#eed25c',3);
        }
        for(let i=0;i<800;i++)oval(1420*speck(i)-710,98+580*speck(i+9),2+8*speck(i+79),2,'#4221145c');
        path('M64 64H265V165H114L222 950H-32L58 165Z','#75421f','#c68041',6);
        path('M84 80H246L216 32H141Z','#5bb6ab','#874d22',5);
        for(let i=0;i<26;i++){
          const y=174+i*25;
          oval(83+(speck(i)-.5)*(39+i*4),y,13+speck(i+1)*15,6,'#995f2d');
        }
        for(const y of [77,155])line([93,y,254,y],'#c99151',10);
      });
      const water=RT.smooth(a*1.22);
      if(water){
        box(81,56,164,88*water,wash(0,52,0,154,'#97dfde','#297878'),19);
        for(let j=0;j<12;j++){
          const x=121+j*9;
          line([x,60,x,60+water*(47+10*Math.sin(t*9+j))],'#c1f5e88a',6);
          oval(x,62+49*water,9,4,'#d8fff3bb');
        }
      }
      const flow=RT.smooth((b-.17)/.83);
      if(flow) {
        g.save();g.beginPath();
        g.ellipse(96,116,1100*flow,860*flow,0,0,Math.PI*2);g.clip();
        const field='M99 94Q-70 114 -1200 94V1020H-41L64 150H100Z';
        path(field,wash(0,98,0,336,'#edad64','#46929a','#143e4c'));
        g.clip(new Path2D(field));
        shimmer({g},32,-82,116,428,360,'#d5ffdb85',39,t);
        for(let i=0;i<14;i++){
          const x=98-((t*(word===1?93:55)+i*19)%300);
          oval(x,113+14*Math.sin(i),12,2,'#b6ffef');
        }
        g.restore();
      }
      local(g,88-56*RT.smooth(b/.32),112+70*RT.smooth(b/.33),()=>{
        for(let i=0;i<7;i++)oval(28*Math.sin(i),12*Math.cos(i),17,18,'#864d2b');
      },b*.93,1-.84*b);
      // The board lifts behind the uprights. Its bottom edge uncovers the channel.
      local(g,172,54-159*a,()=>{
        for(let j=0;j<3;j++)box(-65,-67+29*j,130,28,'#c16d2b',3,'#6d351d');
        box(-14,-176,28,114,'#b26b36',3);
        box(-41,-13,82,19,'#553128',6,'#ffcd67',4);
      });
      for(const x of [113,233]){
        box(x-12,-170,24,269,'#7f4d2f',4,'#4e2a1e');
        line([x-5,-158,x-5,83],'#ffca80',3);
        for(let j=0;j<5;j++)oval(x,-150+j*53,5,5,'#fcc461');
      }
      box(87,-171,172,23,'#df9841',6,'#472b28');
      box(198,88,49,16,'#75492a',6);
      if(word===0)glow(172,-105,91,'#fff982',opacity*.8);
      function shoot(x,y,s,q){
        local(g,x,y,()=>{
          for(const d of [-1,1])local(g,0,0,()=>{
            g.scale(d,1);
            path('M0 0Q22 -70 91 -71Q33 -51 0 0Z','#8ebd37','#395e31',3);
          });
          path('M0 0Q-28 -64 12 -118Z','#cedb3c','#477532',2);
        },0,s*(.62+.38*q));
      }
      for(let i=0;i<9;i++)shoot(-421+117*(i%5),184+Math.floor(i/5)*76,.51,RT.smooth(4*flow+i%5-4));
      const grew=word===2||finale!==null;
      const green=RT.smooth((flow-.26)*2);
      local(g,-116,118,()=>{
        const leaf=wash(0,-230,0,0,'#e0ec67','#71aa2b','#245e31');
        path('M0 0Q-37 -135 8 -247L10 -3Z',leaf,'#395923',2);
        for(const d of [-1,1])local(g,0,0,()=>{
          g.scale(d,1);
          path('M4 -106Q53 -144 119 -48Q55 -99 4 -85Z',leaf,'#365e28',3);
          path('M2 -164Q45 -217 117 -170Q42 -178 0 -141Z',leaf,'#396629',3);
          path('M0 -97Q68 -129 116 -49',null,'#dded6f',3);
        },d*(green-1)*.39);
        path('M0 -217Q25 -283 94 -268Q49 -263 0 -190Z',leaf,'#335b25',2);
        if(grew)shoot(12,-4,.8,1);
      },0,.68+green*.32);
      g.restore();
      if(pulse)shoot(...point,.69,pulse);
    },
  });
}
