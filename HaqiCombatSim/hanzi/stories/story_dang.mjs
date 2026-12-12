import { ramp, shade, bronze, ridge, cottage, grove, spray } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top071_dang.md
export const meta = makeMeta({
  id: 'dang', glyph: '当', pinyin: 'dāng', rank: 71, board: 'silk',
  groups: '111222',
  compare: '當当',
  colors: ['#182f32', '#f7c863', '#fff1b9', '#b34a32'],
  title: '隔渠相当', subtitle: '两块田，一样大。',
  note: '水闸是故事里的道具。',
  open: '一条水渠流过，两边的秧苗都渴了。',
  acts: [
    ['提闸', '拉起木闸', '把闸板提起来，让水流进左边的田。', [-86, -40, -86, -146]],
    ['引水', '向右引水', '再往右引，瞧，两块田大小相当！', [0, -20, 185, 96]],
  ],
  history: '金文的“當”里有田，尚提示古时的读音。',
  structure: '“當”简化成“当”，下面不再写田。',
  write: '先写中间的竖，再写左点和右撇。',
  words: [
    '相当：两块田的大小差不多。',
    '当中：水渠在两块田之间。',
    '应当：用完水，应当关好闸。',
  ],
  end: '两岸新绿，在水里照了个面。', again: '轻点田水泛起波纹',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[0,-180,0,-63],[50,9,50,39]],
      [[-205,-130,-103,-76],[21,19,34,34]],
      [[226,-130,92,-77],[79,17,66,33]],
      [[-277,-17,277,-17,354,148],[22,43,80,43,80,87],'#8adcc8'],
      [[-324,60,325,60],[23,65,77,65],'#8adcc8'],
      [[-354,148,354,148],[21,87,81,87],'#8adcc8'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const sun = tall ? -370 : -215;
      still('valley',pen=>{
        const {g,box,glow,oval,path,line}=pen;
        box(-1200,-1200,2400,1200,ramp(g,0,sun-280,0,-20,'#223f51','#7d9183','#f7bf79','#ffe2a6'));
        glow(0, sun, 410, '#f9b059', .8);
        oval(0, sun, 53, 53, '#fff1b9');
        for (let j = 0; j < 3; j++) {
          const y = sun - 42 + j * 43;
          for (let i = -9; i < 9; i++) {
            const x = i * 182 + j * 74;
            const h = 140 + 90 * Math.sin(27 * i + j);
            path(`M${x-180} 60 Q${x} ${y-h} ${x+180} 60Z`, ['#566451','#3f6152','#284b44'][j]);
          }
        }
        ridge(pen,-1100,-18,2200,112,'#193b33',7);
        for(const d of [-1,1]){
          for(let i=0;i<14;i++)grove(pen,d*(212+i*48),-20,53+31*Math.sin(i*48),'#19372b','#92a659',i);
          for(let i=0;i<5;i++)cottage(pen,d*(167+i*85),-21,.73+.16*Math.sin(i*8),'#253336','#ebe0b5','#947038');
        }
        box(-1200,-20,2400,1240,ramp(g,0,-20,0,435,'#aca65b','#7d763d','#343524'));
        for(const d of [-1,1])for(let i=0;i<9;i++)spray(pen,d*(577+i*42),152+i*51,117+i*8,d*.23,'#547143','#ccce6c');
        for(let i=0;i<510;i++){
          const x=942*Math.sin(74*i),y=10+(i*151)%827;
          line([x,y,x+3,y-11,x+11,y-18],'#e3d8807d',2);
        }
      });
      const water=ramp(g,0,-30,0,355,'#d8d29b','#63ae97','#346955');
      path('M-33 -60 L33 -60 L460 1300 H-460Z',water);
      shade(g,0,14,57,73,.48-.25*a);
      for(let i=0;i<32;i++){
        const y=(t*34+i*23)%680;
        const x=(16+.16*y)*Math.sin(i*13+t*.4);
        line([x-12,y,x+13,y],'#fff0b295',2);
      }

      for (let i = 0; i < 19; i++) {
        const y = (i * 28 + t * 51) % 532 - 34, x = (33 + y * .23) * Math.sin(i * 7);
        line([x-11,y,x+11,y], '#f6edbe75', 2);
      }
      for (const d of [-1,1]) {
        const p = d < 0 ? a : b;
        g.save();
        g.scale(d,1);
        for (let k = 0; k < 7; k++) {
          const y = -17 + k * 82, x = 47 + k * 25, w = 240 + k * 69;
          const field = new Path2D(`M${x} ${y}h${w}l94 70h-${w+69}Z`);
          g.fillStyle = '#5d462e'; g.fill(field);
          g.save(); g.clip(field);
          box(x,y,(w + 94) * p,70,water);
          for (let n = 0; n < 10; n++) {
            const c = x+43+((n+.5)*(w+22))/10, h = y+31+17*(n%2);
            if (n < p * 10) {
              line([c,h,c+7,h+13+p*8],'#143b307c',4);
              oval(c,h,12+2*Math.sin(t*2+n),3,'#e9f5b686');
            }
            for (const i of [-1,0,1]) {
              line([c,h,c+i*10+Math.sin(t+n)*3,h-14-p*13+i*i*7], n < p*10 ? '#b8ee82' : '#b9ad58', 3);
            }
          }
          g.restore();
          line([x,y,x+w,y],'#c4af6c',5);
          line([x,y,x+25,y+70],'#97c87f',8);
        }
        box(77,-159,19,148,'#432719',5,'#c68947',3);
        box(76,-170,21,15,'#efd082',4);
        g.restore();
      }
      const y = -63-a*92;
      for (let i=0;i<3;i++) box(-78,y+i*19,156,19,ramp(g,-78,y,78,y,'#683213','#cb8443','#91562a'),2,'#542f1d',3);
      line([0,y-31,0,y+28],'#f1c874',9);
      for(let j=0;j<6;j++)oval(-35+14*j,y+5+j%3*18,4,4,bronze(g,0,y,88));
      box(-114,-183,228,18,'#894527',4,'#eac379',3);
      if (pulse) for (let i=0;i<3;i++) oval(point[0],point[1],(1-pulse)*130+i*13,(1-pulse)*42+i*4,'transparent',0,'#ffedb9',2*pulse);
    },
  });
}
