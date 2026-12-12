import { dice, ridge, haze, shafts, grain } from './scenery.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

export const meta = makeMeta({
  id: 'fa_rule',
  glyph: '法',
  pinyin: 'fǎ',
  rank: 65,
  board: 'stone',
  groups: '11122222',
  compare: '灋法',
  colors: ['#0b2535', '#7cdfe3', '#dfffee', '#c55230'],
  title: '水面一样高',
  subtitle: '分一瓢水，找一条公平的线。',
  note: '《说文》以水喻平。分水是故事里的比方。',
  open: '两只一样大的量杯，要把水分得一样多。',
  acts: [['注水', '倾下水勺', '慢慢倒，左边的水面怎么高了一截？',[-84,-135,-84,-35]],['连通', '抽开木闸', '抽开底下的闸。水流过去，两边的水面一样高了。',[0,82,0,-40]]],
  history: '“法”古代也写作“灋”。《说文》借平平的水面来讲公平。',
  structure: '古人就有省去“廌”的写法。看，左边三点水，右边一个“去”。',
  write: '三点水的最后一笔是提，右边的“去”先写横。',
  words: ['方法：我们找到了分水的方法。', '办法：遇到难题，一起想办法。', '书法：提起毛笔，练一练书法。'],
  end: '同一把尺子量两边，谁也不多，谁也不少。',
  again: '点水面，激起两圈波纹',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-179,-158,-160,-143],[18,14,28,22],'#83eaff'],
      [[-174,-113,-155,-94],[11,35,22,42],'#83eaff'],
      [[-155,-47,-136,-78],[15,81,32,53],'#83eaff'],
      [[89,-64,224,-64],[43,31,78,28]],
      [[0,-90,0,4],[56,10,56,48]],
      [[-243,0,243,0],[34,50,92,48]],
      [[123,27,89,99,208,99],[57,49,40,80,74,75]],
      [[197,54,217,85],[67,63,83,85]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,pulse,line,box,glow,path,oval,wash,still}=pen;
      const brass='#d2a067', aqua='#8debe8', lift=tall ? 75 : 0;
      still('watercourt',p=>{
        const {g,box,line,path,oval,glow,wash}=p;
        box(-1280,-1300,2560,2600,wash(0,-604,0,130,'#102f42','#327182','#a8cdc1','#ebce95'));
        const rand=dice(915);
        glow(-386,-262-lift,342,'#ffdd9d',.7);
        ridge(p,14,-85-lift,253,'#48818a','#b4be9e',134,4);
        haze(p,19,-126,.21,'#fff1ca');
        ridge(p,16,52-lift,184,'#285562','#5e9380',158,22);
        for(let s of [-1,1]){
          g.save();g.scale(s,1);
          for(let i=0;i<14;i++){
            let x=(tall?319:548)+rand()*620;
            g.save();g.translate(x,152+lift);g.rotate(rand()*.34-.16);
            for(let j=0;j<9;j++){
              const y=-j*138-57;
              box(-9,y-138,18,138,wash(-9,0,9,0,'#16363c','#528069','#26443d'),4);
              line([-9,y,-10,y-4,10,y-5,9,y],'#89a56f',2);
              for(let k=0;k<4;k++){
                g.save();g.translate(0,y);g.rotate(k*.67-2);
                path('M0 0Q58 -24 118 23Q74 2 0 0Z',k%2?'#133e3e':'#245348');
                g.restore();
              }
            }
            g.restore();
          }
          for(let j=0;j<3;j++){
            const u=(tall?282:561)+171*j;
            box(u,-1110,19,1310,'#2c2526');
            for(let y=42;y>-1000;y-=146)line([u,y,u+86,y-92,u+171,y,u+86,y+55,u,y],'#2b2929',8);
          }
          g.restore();
        }
        box(-1260,88+lift,2520,61,'#16343b');
        box(-1260,132+lift,2520,1140,wash(0,132+lift,0,540,'#75a19a','#1c555d','#0e323e','#0c202c'));
        grain(p,-1190,140+lift,2380,619,348,178);
        shafts(p,-453,-699,1115,402,[[0,158],[192,32],[420,147]]);
      },{distance:.25,defocus:2});
      const lvl=135+lift;
      glow(0,30,420,'#024452',.6);
      oval(0,lvl+36,367,32,'#071722ba');
      for(const s of [-1,1]){
        const x=156*s;
        box(x-71,lvl+31,142,242,wash(0,lvl+31,0,lvl+258,'#030f2aba','#aee8dd26','#aee8dd00'));
        for(let j=0;j<7;j++)line([x-68+j*23,lvl+34,x-79+j*26,lvl+217],'#eafff219',3);
      }
      box(-241,135+lift,482,21,'#865332',6,brass,4);
      box(-97,65,194,34,'#308896',8,aqua,3);
      for(let j=0;j<18;j++){
        const x=-85+((j*13+184*b)%169);
        oval(x,82+5*Math.sin(j*15),2.1,1.4,'#cafffd7e');
      }
      box(-16,-36-120*b,32,139,'#794127',5,brass,4);
      box(-35,-44-120*b,70,17,'#ba8339',6,'#ffeb9e',3);
      for (const s of [-1,1]) {
        const x=156*s, h=66-a*(s<0 ? 126-63*b : 63*b);
        box(x-74,-97-lift,148,225+2*lift,wash(x-74,0,x+74,0,'#091d2c','#427479','#285b6b','#194154','#70a4a4','#122f44'),13,'#89d5d6',3);
        oval(x,-93-lift,76,11,'#193e48',0,'#dcfcfa',3);
        const fill=g.createLinearGradient(x-66,h,x+64,h);
        fill.addColorStop(0,'#297780');fill.addColorStop(.4,'#5cd5d0');fill.addColorStop(1,'#296f8c');
        box(x-68,h,136,120+lift-h,fill,7);
        for(let j=0;j<21;j++) {
          const z=(j*.239+t*.11)%1;
          const u=x+58*Math.sin(j*37+.08*t),v=h+8+(1-z)*(100+lift-h);
          oval(u,v,j%3+1,j%3+1,null,0,'#d3faff5d',1);
        }
        oval(x,h,68,9,'#94e6db',.045*Math.sin(a*Math.PI*8)*Math.sin(a*Math.PI), '#c6fbf7',2);
        const wave=(1-b)*Math.sin(Math.PI*a)+Math.sin(Math.PI*b);
        for(let i=0;i<4;i++){
          const r=(i*.25+t*.7)%1;
          if(wave>0)oval(x,h,58*r+2,9*r,null,0,'#e1ffeb',wave*(1-r)*3);
        }
        for(const u of [-58,-49,37,58])line([x+u,-84-lift,x+u,111+lift],'#defff54d',u===-58?6:2);
        if(pulse) for(let i=0;i<2;i++) oval(x,h,50*(1-pulse)+12*i,7*(1-pulse)+i,null,0,'#fff9c6',pulse*4);
        for(let i=0;i<10;i++) line([x-70,87-18*i,x-70+(i%2?15:28),87-18*i],'#fcf4ce',2);
        line([x+54,-73-lift,x+54,98+lift],'#b2ffee64',7);
        for(const y of [-101-lift,120+lift]){
          box(x-81,y,162,14,wash(x-81,0,x+81,0,'#754220','#ffeaa2','#a25823','#ffd278','#65331d'),6,'#edcf86',1.2);
          for(let j=-5;j<=5;j++)oval(x+j*14,y+7,2,2,'#50311c');
        }
      }
      if (b>.93) line([-285,3,285,3],'#ffecad',4);
      g.save(); g.translate(-152,-166-lift); g.rotate(.78*a);
      path('M-105 -5 L9 -5 Q-6 69 -93 34Z','#aa623a',brass,5);
      line([-89,7,-251,-30],brass,12); g.restore();
      if(a>0 && a<1){
        const x=-152+7*Math.cos(.78*a), y=-166-lift+7*Math.sin(.78*a);
        const high=66-126*a, thickness=Math.sin(a*Math.PI);
        path('M'+x+' '+y+'Q-135 '+(y+31)+' -151 '+high,null,'#97f2eed4',14*thickness);
        path('M'+(x-2)+' '+y+'Q-137 '+(y+31)+' -153 '+high,null,'#effff6',3*thickness);
        for(let i=0;i<11;i++) {
          const u=(i*.17+t*1.7)%1;
          oval(-154+Math.sin(13*i)*44*u,high-132*thickness*u*(1-u),2.2,3.6,aqua);
        }
      }
    },
  });
}
