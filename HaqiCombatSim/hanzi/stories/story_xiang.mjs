// 相 · Top 152 · docs/top152_xiang.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, speck } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'xiang', glyph: '相', pinyin: 'xiāng', rank: 152, board: 'bamboo',
  groups: '111122222', compare: '相',
  colors: ['#132e36','#fcd27a','#ffefcc','#ad3826'],
  title: '树梢上的好朋友',
  subtitle: '推开小窗，让两只小鸟在枝头相会。',
  note: '这里的“相”读 xiāng，像“互相”的“相”。',
  open: '树上的蓝鸟听见窗里有歌声。谁在唱歌呢？',
  acts: [
    ['开窗','把木窗推高','往上推开木窗，看见窗里的黄鸟了吗？',[153,74,153,-87],2],
    ['相会','飞到树枝上','黄鸟飞过来，两只小鸟面对面站在一起。',[157,24,-12,-48],2],
  ],
  history: '古人把“木”和“目”放在一起，像用眼睛看树。',
  structure: '“相”也能表示彼此。左边的木和右边的目挨得很近。',
  write: '木的最后一笔变成点，目里有两道短横。',
  words: [
    '相遇：蓝鸟和黄鸟在枝头相遇。',
    '相同：它们都有一对相同的白斑。',
    '互相：你唱一句，我唱一句，互相问好。',
  ],
  end: '树梢的小歌手还想再唱一句。',
  again: '轻点树梢听鸟儿对唱',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    durations: [1030,1350],
    diagram: 'M27 10V89M7 35H45M27 47L5 77M27 47L46 75M52 51Q73 23 95 51Q73 79 52 51ZM82 51A9 12 0 1 1 64 51A9 12 0 1 1 82 51',
    lines: [
      [[-233,-7,-108,-7,34,-7],[10,39,46,38]],
      [[-105,-182,-110,6,-98,175],[31,9,31,91]],
      [[-108,31,-159,89,-245,126],[30,42,19,62,6,75]],
      [[-110,31,-34,103],[35,48,46,59]],
      [[64,-138,64,150],[54,27,55,82],'#63deee'],
      [[64,-138,236,-138,236,150],[55,27,82,26,82,83],'#63deee'],
      [[75,-103,225,-103],[56,46,74,45],'#63deee'],
      [[75,-65,225,-65],[56,61,74,59],'#63deee'],
      [[59,150,244,150],[55,78,81,76],'#63deee'],
    ],
    paint({g,still,a,b,t,tall,word,pulse,opacity,box,line,path,glow,oval,wash}) {
      still('grove',({g,box,oval,glow,wash,line})=>{
        const y=tall?-348:-215;
        box(-1250,-1300,2500,2600,wash(0,y-260,0,430,'#295977','#ffdf90','#5e9687','#144541','#062335'));
        glow(76,y,289,'#fff0bc');
        oval(76,y,46,46,'#ffefcc');
        for(let j=0;j<3;j++)for(let i=-6;i<=6;i++){
          const x=175*i+75*speck(i+j),v=y+199+j*93;
          line([x,v-100,x-41,710],'#24514d41',17+j*12);
          for(let k=0;k<18;k++)oval(x+126*speck(i+k)-63,v-135*speck(k),65,48,['#92a679ad','#518976ba','#205154ac'][j]);
        }
        for(let i=0;i<75;i++)glow(1400*speck(i)-700,710*speck(i+99)-380,6+28*speck(i+9),'#fff8bf',.49);
      },{distance:.2,defocus:4});
      // On a short screen the bilingual controls lower the word scroll.
      if (word >= 0 && !tall) g.translate(0,68);
      function leaf(x,y,r,c) {
        oval(x,y,30,10,c,r);
        line([x-26*Math.cos(r),y-26*Math.sin(r),x+24*Math.cos(r),y+24*Math.sin(r)],'#e5e89088',1.5);
      }
      for(const d of [-1,1]) {
        const edge=tall?210:300, height=tall?345:219;
        for (const s of [-1,1]) line([d*705,s*height*1.54,d*(edge+128),s*(height+65),d*edge,s*(height+25)],'#382529',14);
      }
      for(const d of [-1,1])for(let i=0;i<50;i++){
        const x=d*((tall?210:300)+218*speck(i)),y=(tall?345:219)+120*speck(i+3);
        leaf(x,y,.9*i+.04*Math.sin(i+t),i%3?'#296146':'#69a54a');
        leaf(x,-y,.85*i,'#224e36');
      }
      for(const edge of [[-243,-7,34,-7],[-105,-560,-110,6,-98,175,-143,740],[-108,31,-159,89,-245,126],[-110,31,-34,103]]){
        const thick=edge.length>6?48:16;
        line(edge,'#412024',thick+6);line(edge,'#804329',thick);
        local(g,-thick*.18,-thick*.21,()=>line(edge,'#f2ad6177',thick*.17));
      }
      line([-110,-110,-163,-153,-222,-163],'#663626',9);
      for(let i=0;i<9;i++)leaf(-217+13*i,-163+20*Math.sin(i),i*3.7,'#87ae38');
      for(const [x,y] of [[32,-9],[-242,127],[-34,103],[-227,-5]])for(let j=-1;j<=1;j++)leaf(x+14*j,y+16,1.55+j*.96,'#81b947');
      // The sliding panel occludes the visitor until the opening reaches eye level.
      for (const x of [77,224]) line([x,-650,x,-137],'#784123',6);
      box(65,-136,173,286,wash(75,0,233,0,'#251b28','#624532','#2a1c20'));
      function bird(x,y,d,col,wing,flight) {
        const singing=word===2||pulse>0;
        const call=singing&&Math.sin(4*t)*d>=0;
        local(g,x,y,()=>{
          g.scale(d,1);
          for(const u of [-11,8])line([u,21,u,40,u+9,40],'#ee822f',4);
          path('M-15 -6L-70 11L-54 17L-63 24L-18 22Z',wing);
          oval(0,0,40,34,col);
          oval(12,9,28,22,'#fff1cc');
          local(g,17,-21,()=>{
            oval(0,0,30,29,col);
            oval(10,-2,9,10,'#201728');oval(13,-6,3,3,'#fff6d0');
            oval(5,12,8,4,'#ff926c');
            path('M27 0L43 5L27 9Z','#ff831f');
            if(call){
              path('M26 12L40 12L26 17Z','#ffe57c');
              for(let j=0;j<3;j++)line([53,j*11-6,64,j*19-13],'#fff4bb',4);
            }
          },word===0?.13+.18*Math.sin(4*t):0);
          local(g,-2,-8,()=>{
            oval(-19,9,29,16,wing,-.31);
            for(const u of [-27,-14]){
              if(word===1) glow(u,7,26,'#fff780',opacity);
              oval(u,7,4.7,6,'#fffdf5',.31);
            }
          },flight*(1.1+.77*Math.cos(b*29)));
        });
      }
      const flight=Math.sin(b*Math.PI);
      bird(-131,-48,1,'#409eda','#164f8c',0);
      if(!b) bird(157,24,-1,'#f9be30','#d9701a',0);
      if(!b){
        g.save();g.beginPath();g.rect(66,-137,169,287);g.clip();
        local(g,0,-161*a,()=>{
          box(70,-141,159,240,'#9a5933');
          for(let j=0;j<6;j++)box(72,-139+j*40,156,39,'#c37e42',4,'#66311d');
          oval(153,74,11,11,'#ffdb86',0,'#644032',3);
        });
        g.restore();
      } else {
        box(70,-140,159,78,'#9a5933');
        oval(153,-87,11,11,'#ffdb86',0,'#644032',3);
      }
      for(const y of [-103,-65,65,150])box(52,y-7,198,14,'#bd6933',5,'#71391e');
      for(const x of [64,236])box(x-10,-133,20,283,'#bb652c',5,'#54271e');
      for(const y of [-137,151])box(40,y-10,218,20,'#efad54',5,'#5a3326');
      // Once airborne the bird passes in front of the raised shutter.
      if(b) bird(157-169*b,24-72*b-76*flight,-1,'#f9be30','#d9701a',flight);
    },
  });
}
