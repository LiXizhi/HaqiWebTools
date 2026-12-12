import { ramp, shade, ridge, cottage, grove } from './atelier_b.mjs';
import { makeMeta, makeStory } from './scroll.mjs';

// top105_wu_none.md
export const meta = makeMeta({
  id: 'wu_none', glyph: '无', pinyin: 'wú', rank: 105, board: 'xuan',
  groups: '1122',
  compare: '無无',
  colors: ['#241734', '#f6d181', '#fff5db', '#b93f36'],
  title: '云散月无缺', subtitle: '看长袖舞开一片云。',
  note: '舞袖拨云是舞台想象。',
  open: '月亮躲在云里，舞者举起双手。',
  acts: [
    ['扬袖', '扬起长袖', '两袖飘起来，像在空中画弧。', [-157, 41, -211, -119]],
    ['散云', '拨开浮云', '云飘走了，万里无云。', [20, -123, 201, -123]],
  ],
  history: '甲骨文的“無”像人拿着饰物跳舞，后来借来表示没有。',
  structure: '今天，“没有”的意思写无，跳舞的舞另有一个字。',
  write: '上横短，下横长，末笔是竖弯钩。',
  words: [
    '无云：天空没有云。',
    '无声：一点声音也没有。',
    '无边：望不到尽头。',
  ],
  end: '月光落满舞台，静静无声。', again: '轻点舞袖再画一圈',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-204,-122,-111,-109,111,-109,204,-122],[25,18,73,18]],
      [[-216,-36,0,-21,216,-36],[11,44,87,44]],
      [[0,-35,-21,71,-98,143],[46,18,43,55,30,77,13,91]],
      [[0,-21,5,97,94,145,105,111],[54,46,54,78,60,87,83,87,88,76]],
    ],
    paint({g,a,b,t,tall,pulse,point,line,oval,box,path,glow,still}) {
      const y=tall?-274:-128;
      still('terrace',pen=>{
        const {g,box,line,oval}=pen;
        box(-1200,-1200,2400,2400,ramp(g,0,-487,0,230,'#111b3d','#5e4264','#a4584e','#302139'));
        ridge(pen,-1130,143,2260,239,'#523e5d',7);
        ridge(pen,-1130,156,2260,154,'#3d2e4b',11);
        for(const d of [-1,1]){
          for(let i=0;i<4;i++)cottage(pen,437*d,96-i*91,3.2-i*.52,'#191a32','#854340','#ffa75e');
          grove(pen,331*d,109,102,'#291f2f','#58384d',5);
        }
        box(-1200,137,2400,1200,'#281827');
        for(let i=-8;i<=8;i++)line([i*47,129,i*128,777],'#622736',4);
        for(let i=0;i<7;i++)oval(0,214-i*10,441,77,i%2?'#743837':'#3e1c31',0,'#b87246',2);
        for(let i=-9;i<=9;i++) {
          const x=38*i,v=276-36*(i/9)**2;
          line([x-16,v,x-16,v-21,x+13,v-21,x+13,v-3,x-4,v-3,x-4,v-12],'#ebbb6d',3);
        }
      },{distance:.11});
      glow(0,y,474,'#eeb88b',.66);
      oval(0,y,102,102,'#fff0c3');
      for(let i=-4;i<=4;i++) {
        const x=47*i+(i<0?-1:1)*b*1460;
        oval(x,y+12*Math.cos(i*13),86,59,'#694065');
        oval(x+11,y+39,107,29,'#895271');
        oval(x+18,y-41,78,22,'#895271');
      }
      oval(0,153,441,65,'#694065',0,'#eeb88b',7);
      oval(0,157,316,43,'#2f2737');
      shade(g,0,156,162,34,.85);
      g.save();g.rotate(.04*Math.sin(t*2)+pulse*.13);
      path('M-29 17 Q-47 102 -117 130 Q-42 172 121 137 Q67 109 30 17Z',ramp(g,-103,0,97,0,'#8f1f2e','#f06145','#ffa867','#bd243d'),'#f8bc7b',5);
      for(let i=-3;i<=3;i++)line([i*9,30,i*22,139],'#a83742',5);
      for(const d of [-1,1]) {
        g.save();g.scale(d,1);
        const arm=-20-a*67+11*Math.sin(t*2+d);
        const height=76-a*184,swirl=pulse*96*Math.sin(pulse*9);
        const ribbon=`M96 ${arm} Q221 ${arm+79+swirl} 217 ${height} C283 ${height-115} 158 ${height-30+swirl} 242 ${height+21} Q322 ${height+54} 291 ${height+142}`;
        path(ribbon,null,ramp(g,105,arm,298,height+125,'#c72c36','#ff8262','#ffdc8c','#ce2940','#ff9d5f'),31);path(ribbon,null,'#f8c974',5);
        line([17,-34,64,-21,112,arm],'#ffefc5',41);
        line([87,arm+16,118,arm],'#f3aa66',10);g.restore();
      }
      path('M-34 -49 H34L26 33H-26Z','#fff5db');
      line([-35,-49,23,12],'#ad4034',10);line([35,-49,-24,10],'#fb9951',11);
      line([-29,19,30,19],'#da4550',16);
      oval(0,-88,33,41,'#2f2737');oval(-4,-133,22,22,'#2f2737');
      line([-34,-111,33,-126],'#fbe387',6);
      oval(0,-78,26,30,'#ffe1b0');
      for(const d of [-1,1])line([d*9,-75,d*16,-77],'#4f2c2a',3);
      line([-4,-62,3,-62],'#ba3637',4);
      g.restore();
    },
  });
}
