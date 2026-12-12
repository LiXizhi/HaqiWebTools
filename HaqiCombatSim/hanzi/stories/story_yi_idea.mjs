import { ramp, shade, grain, ridge } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top104_yi_idea.md
export const meta = makeMeta({
  id: 'yi_idea', glyph: '意', pinyin: 'yì', rank: 104, board: 'silk',
  groups: '1111111112222',
  compare: '音心意',
  colors: ['#142640', '#fbc179', '#fff7d6', '#c14d33'],
  title: '弦外有心意', subtitle: '一曲高山流水。',
  note: '山水是听琴时的想象。',
  open: '拨一拨琴弦，你会想到什么？',
  acts: [
    ['听山', '向上拨弦', '山峰一层层高起来了。', [-160, 44, -160, -59]],
    ['听水', '向下拂弦', '这串琴声像不像流水？', [75, -47, 75, 45]],
  ],
  history: '战国时的“意”已经有音和心了。',
  structure: '上面音，下面心。听声音，也能懂心意。',
  write: '先写音的九笔，给心的卧钩留些地方。',
  words: [
    '心意：我想把这支曲子送给你。',
    '会意：你听懂了，点点头。',
    '新意：换个弹法，有了新味道。',
  ],
  end: '曲子停了，心里的水还在流。', again: '轻点再拨一声',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-13,-181,23,-159],[47,6,53,12]],
      [[-149,-105,-13,-181,149,-105],[24,16,74,16]],
      [[-96,-123,-42,-64],[34,20,39,29]],
      [[92,-121,44,-65],[64,20,58,29]],
      [[-216,-58,216,-58],[14,32,87,32]],
      [[-231,-47,-231,45],[34,39,34,63]],
      [[-231,-47,232,-47,232,45],[34,39,67,39,67,63]],
      [[-216,-1,216,-1],[34,51,66,51]],
      [[-216,46,216,46],[34,63,67,63]],
      [[-101,87,-139,127],[20,74,14,88],'#87e6de'],
      [[-51,77,-70,141,88,153,108,100],[31,73,36,87,46,92,71,91,75,82],'#87e6de'],
      [[5,92,38,111],[49,69,57,76],'#87e6de'],
      [[128,93,176,121],[73,71,87,80],'#87e6de'],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      still('mountain',pen=>{
        const {g,box,oval,glow}=pen;
        box(-1200,-1100,2400,2240,ramp(g,0,-433,0,244,'#1d374d','#8ba4ae','#4b7883','#112937'));
        ridge(pen,-1100,28,2200,tall?431:286,'#456376',1);
        ridge(pen,-1100,51,2200,167,'#39546a',5);
        for(let i=0;i<189;i++){
          const x=(i%2?1:-1)*(107+387*Math.abs(Math.sin(i*11))),y=(i*179)%668+57;
          oval(x,y,16+i%29,10+i%15,i%2?'#29475b':'#264051',-.17);
          oval(x,y-6,15+i%28,8+i%9,i%2?'#456c71':'#4a707f',-.17);
        }
      },{distance:.36,defocus:1.5});
      glow(144,tall?-298:-148,391,'#eec17a',.6);
      for(let i=-4;i<=4;i++) {
        const x=148*i,h=(150+(tall?205:61)*Math.cos(i*5.9))*a;
        path(`M${x-219} 30 Q${x-89} -33 ${x} ${-h} Q${x+97} -11 ${x+192} 30Z`,i%2?'#263750':'#31536c','#527084',3);
        path(`M${x} ${-h}l-23 ${h*.56}l49 -10l-11 ${h*.33}l137 0Z`,'#a4c3d547');
        path(`M${x-34} ${-h*.65} L${x} ${-h} l24 ${h*.27} l-21 -7Z`,'#f7ebd9a2');
      }
      g.save();g.globalAlpha*=b;
      const river='M-54 25 C-194 132 252 163 113 325 S414 821 600 1230 H-764 C-472 788 -271 524 -135 325 S-366 148 -95 25Z';
      path(river,'#249894');
      g.clip(new Path2D(river));
      for(let i=0;i<24;i++) {
        const x=121*Math.sin(i*9)+23*Math.sin(t+i),y=i*19+87;
        path(`M${x-42} ${y}q28 -14 63 1`,null,'#87e6dea8',3);
      }
      g.restore();
      shade(g,8,41,327,67,.82);
      // Lacquer soundboard, seven strings and thirteen position markers.
      path('M-263 -61H-180Q-175 -38 -143 -47H103Q135 -41 142 -54L257 -43V47L142 55Q134 41 103 47H-143Q-175 38 -180 61H-263Z',ramp(g,0,-60,0,57,'#37222a','#b8592c','#8e3821','#441914'),'#e3a858',4);
      grain(g,-242,-40,484,80,32);
      for(const x of [-228,224])box(x,-53,10,104,'#201421',3);
      const markers=[.125,1/6,.2,.25,1/3,.4,.5,.6,2/3,.75,.8,5/6,.875];
      for (const u of markers)oval(-223+446*u,-39,u===.5?5:3.5,u===.5?5:3.5,'#fff7d6');
      for(let i=0;i<7;i++){
        const y=-25+i*10;
        const touch=point[0],v=Math.sin(34*t+i)*((a-a*a+b-b*b)*41+pulse*14);
        line([-232,y,Math.max(-182,Math.min(182,touch)),y+v,231,y],'#f4bc7c',2.3-i*.18);
      }
      if(pulse)glow(Math.min(225,Math.max(-225,point[0])),0,127,'#faffd8',pulse*.84);
    },
  });
}
