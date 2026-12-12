import { makeMeta, makeStory } from './scroll.mjs';
import { ramp, fleck, ridge, eaves } from './atelier_d.mjs';

export const meta = makeMeta({
  id: 'xiang_think', glyph: '想', pinyin: 'xiǎng', rank: 99, board: 'silk',
  groups: '1111111112222',
  compare: '相心想',
  colors: ['#161532', '#ebc079', '#fff0be', '#c54246'],
  title: '月下的想念', subtitle: '望着中秋月，你想到了谁？',
  note: '桂树、月窗和兔灯是中秋联想。“相”是声旁。',
  open: '去年中秋，外婆给我扎了一盏兔灯。',
  acts: [
    ['望月', '托起明月', '月亮升上窗格，外婆也在看吗？', [99,18,99,-92]],
    ['燃灯', '点亮兔灯', '小兔亮起来，我又想起了外婆的笑脸。', [0,110,0,38]],
  ],
  history: '《说文》里，“想”用“心”表示心里在思考，用“相”提示读音。',
  structure: '上面是“相”，下面是“心”。“相”和“想”的声调不同。',
  write: '上半部写紧些，下面留位置写心。',
  words: ['想念：我想念外婆。', '想象：我想象小兔跳上月亮。', '心想：我心想，明年一起赏月吧。'],
  end: '一轮月亮，两地想念。', again: '点一点，桂花落下来',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-213,-114,-49,-114],[16,29,45,29]], [[-130,-181,-130,7],[32,7,32,57]],
      [[-130,-114,-199,-28],[32,30,14,55]], [[-130,-114,-68,-63],[33,33,45,45]],
      [[39,-172,39,1],[53,17,53,57]], [[39,-172,159,-172,159,1],[53,17,76,17,76,57]],
      [[39,-116,159,-116],[53,30,76,30]], [[39,-58,159,-58],[53,43,76,43]],
      [[39,1,159,1],[53,57,76,57]], [[-162,73,-199,109],[24,67,16,84]],
      [[-111,85,-80,137,10,155,140,142,123,95],[33,69,42,84,62,89,76,86,71,75]],
      [[0,16,12,36],[49,65,56,74]], [[96,49,137,73],[75,65,87,75]],
    ],
    paint(pen) {
      const {g,a,b,t,tall,line,oval,path,box,glow,point,pulse}=pen;
      function blossom(oval,x,y,r){
        for(let i=0;i<4;i++)oval(x+r*Math.sin(1.571*i),y+r*Math.cos(1.571*i),r*.9,r*.9,'#ebc079');
      }
      pen.still('moon garden',p=>{
        p.box(-1200,-1250,2400,2500,ramp(p,0,-533,0,416,'#0a0f28','#44366f','#c3909e'));
        ridge(p,180,347,5,'#2f295dab');
        for(let j=0;j<3;j++)eaves(p,420+119*j,-67+47*j,.97+.21*j,'#2a2550','#5b4b80','#e2b976');
        for(let j=0;j<3;j++)eaves(p,-415,-49-j*58,1.46-j*.27,'#282142','#4d355c','#dfae78');
        const {glow,oval,line,path}=p;
        glow(80,-60,487,'#51447a',.98);
        for(let i=0;i<123;i++)oval(i*113%1580-790,i*97%951-521,1+i%2,1+i%2,'#fff0be94');
        path('M-510 300 Q-132 88 -130 -114 L-197 -244 Q-42 -61 -193 152Z','#342643');
        for(const x of [-213,-49,-199,-68,-130]){
          const y=({ '-213':-114,'-49':-114,'-199':-28,'-68':-63,'-130':tall?-259:-181 })[x];
          line([-130,-114,x,y],'#342643',8);
          for(let j=0;j<9;j++){
            oval(x+29*Math.cos(j),y+26*Math.sin(j),34,10,j%2?'#597a80':'#385165',j);
            blossom(oval,x+19*Math.sin(j*17),y+19*Math.cos(j*17),3+j%3);
          }
        }
      },{distance:0.11,defocus:1.1});
      const moon=18-a*110;
      glow(99,moon,176,'#fff0be',.55);
      oval(99,moon,55,55,'#fff0be');
      for(let j=0;j<17;j++)oval(90+32*Math.cos(j),moon+28*Math.sin(j*6.7),9*fleck(j),5,'#bc7e4e23',j);
      for(let j=0;j<7;j++)oval(69+j*47+8*Math.sin(t*.44),46+28*Math.cos(j),89,46,'#51447a');
      box(39,-172,120,173,'transparent',0,'#e28566',7);
      for(const y of [-116,-58])line([39,y,159,y],'#e28566',4);
      for(const x of [40,158])for(const y of [-171,0]){
        const d=x===40?1:-1,v=y?1:-1;
        line([x,y+v*19,x+d*17,y+v*19,x+d*17,y],'#eba86b',3);
      }
      path('M-1520 260 Q-893 64 -693 121 T-342 143 Q-236 171 -162 73 Q-115 35 -90 94 C-69 172 160 151 96 49 C144 33 184 99 361 162 Q492 212 664 93 T1520 214 V1500 H-1520Z','#51447a','#a9adc2',3);
      for(let i=-3;i<4;i++) {
        g.save();
        g.translate(274*i+16*Math.sin(t+i),252+49*Math.cos(i*5));
        path('M-153 31 Q-124 -10 -52 4 C-57 -66 95 -75 54 -7 Q123 -17 153 31Z','#645796');
        g.restore();
      }
      for(let j=-2;j<=2;j++)line([0,114,j*4+8*Math.cos(t*2),tall?325:197],'#ffbc66',2);
      glow(0,72,207,'#ffbd53',b);
      const paper=b>.4?'#fff0be':'#a9adc2';
      line([0,113,0,tall?309:180],'#e28566',8);
      oval(2,89,63,45,paper,0,'#e28566',4);
      for(let j=-2;j<=2;j++)oval(0,89,Math.abs(j*21)+1,44,'transparent',0,'#e28566',2);
      oval(57,69,21,21,paper);
      for(const k of [-1,1])oval(-36+15*k,12,13,32,paper,.55+k*.2,'#e28566',3);
      oval(-50,51,34,32,paper,0,'#e28566',4);
      oval(-62,46,5,6,'#342643');
      oval(-80,55,5,4,'#c54246');
      if(pulse)for(let i=0;i<12;i++)blossom(oval,point[0]+69*Math.sin(i*19+t),point[1]+(1-pulse)*(193+i*8)-76,7*pulse);
    },
  });
}
