// 其 · Top 85 · see docs/top085_qi_its.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, speck, shadow, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'qi_its', glyph: '其', pinyin: 'qí', rank: 85, board: 'bamboo',
  groups: '11111122',
  compare: '其箕',
  colors: ['#3d2619', '#f8be57', '#fff5c0', '#d55442'],
  title: '竹箕里的秘密',
  subtitle: '轻簸新谷，看看其中藏着什么。',
  note: '竹箕是早期字形的线索，红豆是找一找的游戏。',
  open: '秋收了，风里有一股新谷的香味。',
  acts: [
    ['簸谷', '向上簸谷', '抖抖竹箕，轻轻的谷壳随风飞走。', [0,98,0,-59], 3],
    ['寻豆', '拨开谷粒', '拨开金黄的谷粒，其中有一颗小红豆！', [0,5,164,5], 2],
  ],
  history: '甲骨文的“其”像簸箕，古人也借它写别的意思。',
  structure: '后来，竹字头的“箕”专门用来写簸箕。',
  write: '两竖之间写两横，长横下面是撇和点。',
  words: [
    '其中：谷堆里，红豆藏在其中。',
    '其余：拿走红豆，其余的都是谷粒。',
    '其实：看着像金珠，其实是谷粒。',
  ],
  end: '小红豆找到了，回到豆袋里去吧。',
  again: '轻点，让谷粒跳起来',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M24 8 Q21 54 10 85 Q47 97 90 85 Q76 47 76 8 M24 23 H76 M22 42 H79 M18 65 H83 M37 24 L31 87 M63 24 L69 87',
    lines: [
      [[-172,-124,172,-124],[19,23,80,23]],
      [[-163,-124,-192,94],[35,9,35,63]],
      [[163,-124,192,94],[60,9,60,63]],
      [[-173,-58,173,-58],[35,36,60,36]],
      [[-180,13,180,13],[35,49,60,49]],
      [[-210,98,210,98],[9,64,91,64]],
      [[-141,106,-161,153],[41,75,19,91],'#c4e4aa'],
      [[141,106,161,153],[58,74,78,90],'#c4e4aa'],
    ],
    paint({still,g,a,b,t,tall,pulse,point,line,oval,box,path,glow}) {
      still('qi_its',pen=>{
        const {g,box,line,oval,glow}=pen;
        box(-1200,-990,2400,1090,shade(g,0,-568,0,106,'#436577','#fdb767','#ffe698'));
        const y=tall?-297:-154;
        glow(132,y,358,'#ffe697');oval(132,y,69,69,'#fff5ba');
        ridge(g,y+104,67,3,117,.11,'#b5814b');
        for(let i=0;i<8;i++){
          ridge(g,y+114+i*37,44,i*.36,173,0,i%2?'#996839':'#d59c3a');
          ridge(g,y+119+i*37,43,i*.36,173,.11,i%2?'#edc05a':'#c5852e');
        }
        for(let i=0;i<370;i++){
          const x=1620*speck(i)-810,v=63+79*speck(i+2);
          line([x,93,x+12,v-88],'#91582866',2);
          oval(x+18,v-91,15,4,i%2?'#ffdd7a':'#c59532',-.7);
        }
      },{distance:0.23,defocus:1.8});
      glow(130,-237,689,'#ffb35c',.83);
      const h=tall?-201:0;
      for(const u of [-1,1]){
        const x=u*(tall?188:439);
        oval(x,h+97,164,228,'#855023');
        for(let i=-12;i<=12;i++) line([x+i*5,h-112,x+i*15,h+118],i%2?'#c69146':'#a96e31',15);
        line([x-81,h-75,x+81,h-75],'#65432c',11);
      }
      box(-1400,84,2800,1300,shade(g,0,83,0,451,'#ac7333','#73421e','#42251b'));
      for(let i=0;i<76;i++){
        const x=1450*speck(i)-725,y=105+437*speck(i+5);
        line([x,y,x+59,y+16*Math.sin(i)],'#d596485a',3);
      }
      const rise=Math.abs(Math.sin(a*3*Math.PI));
      shadow(g,13+38*rise,135,317+42*rise,63-17*rise);
      for(let j=0;j<156;j++) oval(j*107%1543-760,96+j*219%477,10,3,'#d8aa5773',j*.04);
      oval(0,161,270,23,'#422616');
      for(const dir of [-1,1]) line([dir*134,79,dir*161,153],'#99643b',24);
      g.save();
      const lift=Math.abs(Math.sin(a*3*Math.PI));
      g.translate(0,-43*lift);g.rotate(Math.sin(6*a*Math.PI)*.08);
      const rim='M-210 100 L-169 -92 Q-165 -124 -131 -124 H131 Q165 -124 169 -92 L210 100 Z';
      path(rim,'#b17b3f','#f2c87f',15);
      g.save();g.clip(new Path2D(rim));
      for(let i=-23;i<=23;i++){
        line([12*i,-130,12*i+120,100],'#885329',5);
        line([12*i,-130,12*i-120,100],'#e4b874',4);
      }
      box(-218,-124,435,226,shade(g,0,-124,0,110,'#401c20a6','#8155252a','#ffdb7527'));
        for(let i=-22;i<23;i++)line([i*9,92,i*9+4,102],'#ffdf90',3);
        g.restore();
      oval(0,7,31,15,'#53251f55');oval(0,4,22,15,'#a33221',-.4,'#ffb45a',3);
      oval(6,6,11,3,'#fff1c3',-.4);
      for(let i=0;i<141;i++) {
        const u=i*2.4,x=12*Math.sqrt(i)*Math.cos(u),y=5.7*Math.sqrt(i)*Math.sin(u);
        oval(x+Math.sign(x||1)*39*b,y-(i%5)*15*lift,12,6,i%3?'#f6c452':'#ffe997',u,'#b66d25',1);
        if(i%5===0) oval(x+a*a*935,y-112*lift-143*a,19,4,'#fcd474',u+a*29);
      }
      g.restore();
      if(pulse) for(let i=-4;i<=4;i++) oval(point[0]+i*(1-pulse)*21,point[1]-Math.sin(pulse*Math.PI)*(117-i*i*4),13*pulse,6*pulse,'#ffe67c',i+pulse*9);
    },
  });
}
