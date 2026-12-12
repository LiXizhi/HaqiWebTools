import { ramp, disk, shade, ridge, spray } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top107_ta_it.md
export const meta = makeMeta({
  id: 'ta_it', glyph: '它', pinyin: 'tā', rank: 107, board: 'stone',
  groups: '11122',
  compare: '它蛇',
  colors: ['#152f36', '#eac964', '#f5fbd1', '#bd4429'],
  title: '竹叶间的它', subtitle: '看一条小蛇探头。',
  note: '小蛇是古字形的画意示范。',
  open: '竹叶动了一下，谁藏在里面？',
  acts: [
    ['叶开', '移开画中竹叶', '叶子分开，露出一段弯弯的尾巴。', [-161, 6, -263, -98]],
    ['抬头', '看小蛇抬头', '原来是一条小蛇。你看，它抬头了。', [15, 59, 24, -102]],
  ],
  history: '甲骨文的“它”像蛇，头大，身子弯。',
  structure: '后来另有了“蛇”字。今天常用它来指动物或东西。',
  write: '写完宝盖头，先撇，再写竖弯钩。',
  words: [
    '它：小蛇醒了，它抬起头。',
    '它的：这是它的尾巴。',
    '它们：竹林里有几只鸟，它们在唱歌。',
  ],
  end: '让竹叶合上，小蛇就能藏起来了。', again: '点一点和它捉迷藏',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    diagram: 'M37 7 L20 30 Q19 44 36 41 Q56 44 54 30Z M36 42 C57 34 91 45 70 63 C63 72 29 68 31 80 Q31 94 67 86',
    lines: [
      [[-7,-146,19,-119],[45,7,54,16]],
      [[-49,-127,-58,-89,-35,-64],[20,21,17,39]],
      [[-49,-127,19,-148,90,-119,75,-79],[20,21,45,17,80,21,74,39]],
      [[75,-71,23,-37,-61,1],[69,42,52,53,34,59],'#b5ed80'],
      [[-61,1,-115,36,-115,94,-22,124,107,92,118,44],[35,40,35,78,40,87,58,89,77,86,80,71],'#b5ed80'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      still('bamboo',pen=>{
        const {g,line,box,oval,glow}=pen;
        box(-1200,-1100,2400,2200,ramp(g,-348,-311,170,396,'#243b4e','#a3c6aa','#649677','#092b32'));
        ridge(pen,-1080,154,2160,442,'#51766c',7);
        glow(0,-50,471,'#b8ce65',.45);
        for(let i=-7;i<=7;i++){
          const x=97*i,step=tall?207:132;
          for(let k=-7;k<=7;k++){
            const y=step*k+41*Math.cos(7*i);
            line([x+.11*y,y,x+.11*(y+step),y+step-5],'#335c57',31);
            line([x+.11*y-10,y,x+.11*(y+step)-10,y+step-5],'#427460',4);
            line([x+.11*y-17,y,x+.11*y+17,y],'#568556',8);
          }
        }
        for(let j=-9;j<=9;j++){
          const x=93*j+31,v=-267+92*Math.cos(j*14);
          spray(pen,x,v,176,j*.49,'#2d664d','#85b371');
          spray(pen,x,371+115*Math.sin(31*j),166,j*.96,'#285849','#57895f');
        }
        for(let i=0;i<216;i++){
          const x=628*Math.sin(i*31),y=198+849*Math.abs(Math.cos(i*3));
          oval(x,y,32+i%9,19+i%11,'#183c3c',i);
          oval(x,y-9,29+i%8,12+i%8,i%2?'#537566':'#476364',i);
        }
      },{distance:.28,defocus:1.2});
      oval(0,133,247,53,'#24373d');
      oval(0,119,226,51,ramp(g,0,82,0,179,'#6f9895','#476464','#27423d'));
      shade(g,0,119,167,31,.9);
      const y=11-111*b+5*Math.sin(t*2);
      const body=`M14 ${y} C59 ${y+88} -131 -17 -124 68 C-120 133 105 156 127 54`;
      path(body,null,'#254035',63);path(body,null,ramp(g,-111,0,111,104,'#bce761','#a0da6c','#558343'),53);
      path(body,null,'#cbea7d',20);
      path('M114 75 Q120 40 188 30 Q153 46 124 85Z','#8cc462');
      // Follow the centre of the lower coil as the neck rises.
      for(let i=1;i<16;i++){
        const f=i/16,j=1-f;
        const sx=-124*j**3-360*j*j*f+315*j*f*f+127*f**3;
        const sy=68*j**3+399*j*j*f+468*j*f*f+54*f**3;
        oval(sx,sy,6,4,'#487042ac',.6-f);
        oval(sx-1,sy-2,4,1.5,'#edffc7af',.6-f);
      }
      g.save();g.translate(14,y);
      oval(0,0,73,52,disk(g,-11,-21,83,'#d2ea7b','#99ce50','#537434'),0,'#254035',5);
      oval(0,19,52,26,'#cbea7d');
      for(let i=-4;i<=4;i++){
        const u=i*9,v=-39+i*i*.68;
        oval(u,v,4,3,'#54854383',i*.09);
        oval(u-1,v-1,3,1.2,'#fcf492',i*.09);
      }
      for(const d of [-1,1]) {
        oval(37*d,-10,16,20,'#ffde79');
        oval(37*d,-10,9,16,'#152f36');
        oval(37*d+4,-18,4,4,'#fafffb');
        oval(10*d,17,3,4,'#568556');
        oval(35*d,-1,10,3,'#e7ffff64',.17);
      }
      path('M-16 29 Q0 42 16 29',null,'#254035',3);g.restore();
      for(const d of [-1,1]) {
        g.save();g.scale(d,1);
        const u=a-pulse;g.translate(132+182*u,-71*u);
        line([196,-231,53,-68,-62,88],'#305844',11);
        for(let i=0;i<8;i++) {
          const x=52-i*14,y=-146+i*42;
          const angle=.31+.04*Math.sin(t+i);
          oval(x+6,y+12,157,34,'#0d382562',angle);
          oval(x,y,157,35,ramp(g,x-99,y-73,x+42,y+38,i%2?'#8aa545':'#418457','#3c8044','#193d31'),angle);
          for(let j=-3;j<4;j++){
            const u=x+j*29,v=y+j*9;
            line([u,v,u+23,v-16],'#fff9863c',1.6);
          }
          line([x-137,y-43,x+132,y+41],'#81ab5c',2);
        }
        g.restore();
      }
    },
  });
}
