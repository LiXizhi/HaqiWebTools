// 产 · Top 159 · docs/top159_chan.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, speck, shadow } from './atelier_c.mjs';
import { ridge } from './scenery.mjs';

export const meta = makeMeta({
  id: 'chan', glyph: '产', pinyin: 'chǎn', rank: 159, board: 'xuan',
  groups: '112233', compare: '產产',
  colors: ['#272542','#ffce76','#fff7d9','#c0482c'],
  title: '桃园丰收了',
  subtitle: '把竹篮移到树下，接住树上成熟的桃子。',
  note: '桃园的收成用来讲“出产”和“产量”。',
  open: '山坡上的桃子熟了。树下还缺一只接桃子的竹篮。',
  acts: [
    ['移篮','把竹篮推到树下','沿着石板路，把空篮移到桃子下面。',[-157,119,52,119],2],
    ['收桃','轻轻拉低桃枝','轻拉桃枝，熟桃一个接一个落进篮子里。',[26,-131,26,-28],3],
  ],
  history: '繁体“產”里有个“生”，跟出生有关。今天也用“产”表示出产。',
  structure: '看简体“产”。借叶尖记住点，借树枝和树干记住横和撇。',
  write: '先写点、横，再写点、撇。第五笔横要托住上面，最后写长撇。',
  words: [
    '出产：这片果园出产甜桃。',
    '产量：数一数，今天一棵树的产量是三个桃。',
    '特产：把家乡的特产装进礼篮。',
  ],
  end: '桃子装好了，带回家和大家一起尝尝吧。',
  again: '轻点桃树，落下几片花瓣',
});

export default function createStory(RT, data) {
  let last,started;
  return makeStory(RT, data, meta, {
    durations: [1520,1920],
    lines: [
      [[-61,-222,-8,-177],[44,8,55,16]],
      [[-119,-161,171,-161],[29,25,76,23]],
      [[-65,-131,-12,-84],[37,31,43,40],'#8bf1ba'],
      [[130,-138,76,-84],[63,26,56,42],'#8bf1ba'],
      [[-134,-59,203,-59],[26,46,80,45],'#ffaf79'],
      [[-134,-59,-149,48,-227,143],[26,46,23,73,11,92],'#ffaf79'],
    ],
    paint({g,still,tall,t,a,b,reduced,word,finale,point,pulse,box,oval,line,path,glow,wash}) {
      if(last!==word) { last=word; started=t; }
      const age=reduced?4:t-started;
      still('orchard',p=>{
        const {g,box,line,oval,wash,glow}=p;
        const y=tall?-378:-193;
        box(-1200,-1300,2400,2600,wash(0,y-270,0,290,'#7b7ba9','#ffbc9c','#fff6be','#9db264'));
        glow(-249,y,233,'#ffdf88');oval(-249,y,44,44,'#fff5c5');
        ridge(p,53,29,tall?324:175,'#8e8296','#ad959e',67);
        ridge(p,4,71,154,'#5c7164','#a1a353',96,15);
        for(let j=-10;j<=10;j++){
          const x=j*92;
          line([x,8,x,136],'#69423d',15);
          for(let i=0;i<14;i++) {
            const u=x+103*speck(i)-50,v=60*speck(i+j)-12;
            oval(u,v,24,32,'#708641',i*.98);
            oval(u,v+14,5,5,'#fa8463');
          }
        }
        box(-1200,92,2400,1320,wash(0,85,0,449,'#e5b671','#9d774c','#213f35'));
        for(let i=-8;i<=8;i++)box(137*i,126,134,53,'#cf9368',8,'#9b623e');
        for(let j=0;j<522;j++)oval(1430*speck(j)-715,218+570*speck(j+4),8,42,j%2?'#697734':'#42654a',1.8*speck(j)-.9);
      },{defocus:1.4});
      function leaf(x,y,r,s=1) {
        local(g,x,y,()=>{
          path('M0 0Q20 -41 84 0Q32 31 0 0',wash(0,-20,0,21,'#c5dc55','#638932','#194730'),'#426129',2);
          line([4,0,70,0],'#d4d566',2);
        },r,s);
      }
      const x=-157+209*a;
      shadow(g,-170,146,136,21);
      path('M-246 151Q-170 106 -159 -54Q-152 -148 -239 -302Q-140 -275 -119 -166Q-73 -245 111 -254Q-96 -196 -101 -84Q-121 94 -165 143Z',wash(-210,0,-117,0,'#572839','#984d36','#4d2725'),'#471f27',5);
      line([-226,141,-177,88,-149,-38,-152,-125],'#efab706b',6);
      line([-129,-142,-113,-161,171,-161],'#673427',12);
      for(let i=0;i<26;i++){
        const u=-249+i*18;
        leaf(u,-185-58*speck(i),i%2?-1.4:-.27,.8+speck(i));
      }
      line([-90,-161,-65,-131],'#673427',6);
      line([139,-161,130,-138],'#673427',6);
      line([5,-161,-8,-177],'#673427',6);
      leaf(-8,-177,-2.46);leaf(-65,-131,.72);leaf(130,-138,2.36);
      const bend=35*Math.sin(Math.PI*b);
      line([-137,-59,-85,-59+bend*.52,31,-59+bend,201,-59+bend],'#6c342a',18);
      line([-137,-64,-85,-64+bend*.52,31,-64+bend,201,-64+bend],'#bc7241',4);
      leaf(197,-59+bend,-.32);leaf(193,-59+bend,.78);
      shadow(g,x,165,156,24);
      oval(x,108,128,21,'#4b2a24',0,'#ffa858',9);
      for(let j=0;j<3;j++){
        const u=52+77*(j-1),q=RT.clamp(b*3-j);
        const fall=RT.clamp((q-.19)/.81);
        const y=-19+bend*(1-fall)+115*fall*fall;
        if(!fall)line([u,-61+bend,u,y-26],'#7c482b',6);
        local(g,u,y,()=>{
          if(word===0 || word===1&&(reduced||age>=.45*j))glow(0,0,73,'#ffff8c',.8);
          leaf(0,-27,j%2?-.38:-2.75,.54);
          path('M0 -28C-45 -51 -54 18 0 40C54 18 45 -51 0 -28Z',wash(-9,-39,14,27,'#fff092','#fa8463','#da3350'),'#b4373d',2);
          path('M0 -28Q21 -5 0 37',null,'#c13a3c',2.5);
          oval(-17,-15,8,5,'#fff1aaa8',-.67);
        });
      }
      local(g,x,105,()=>{
        path('M-128 0L-104 58Q0 81 104 58L128 0Q0 25 -128 0Z','#bc702f','#7e411e',4);
        for(let i=-6;i<=6;i++)line([19*i,16-.23*i*i,16*i,65-.27*i*i],'#f5b354',6);
        for(let j=0;j<4;j++)path('M-111 '+(13+14*j)+'q111 23 222 0',null,'#82441f',5);
        path('M-126 0Q0 25 126 0',null,'#ffcb75',9);
        if(word===2||finale!==null)local(g,0,36,()=>{
          line([-104,-6,0,2,104,-6],'#c13235',13);
          for(const d of [-1,1]){
            oval(d*22,-7,24,13,'#e14339',-d*.4,'#ffb451',2);
            line([0,0,d*22,32],'#b12431',11);
          }
          oval(0,0,12,12,'#f54c38');
        },0,finale!==null?1:RT.smooth(age/.87));
      });
      if(pulse)for(let i=0;i<8;i++)oval(point[0]+71*Math.sin(i+4*pulse),point[1]+(1-pulse)*144-83*speck(i),11*pulse,6*pulse,'#ffb3a3',i+4*pulse);
    },
  });
}
