// 应 · Top 144 · see docs/top144_ying.md
import { makeMeta, makeStory } from './scroll.mjs';
import { shade, local, speck, shadow, ridge } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'ying', glyph: '应', pinyin: 'yīng', rank: 144, board: 'stone',
  groups: '1112222',
  compare: '應应',
  colors: ['#19324b', '#ffe49b', '#ffefd5', '#d14c33'],
  title: '山谷的回信',
  subtitle: '钟声应该传到哪里？听山谷回应。',
  note: '山谷的回声帮我们分清“应”的两个读音。',
  open: '傍晚，山上的铜钟应该响了。',
  acts: [
    ['鸣钟', '送出钟声', '轻轻拨动铜钟，让声音越过山谷。', [-124,-5,145,-5]],
    ['回音', '听山谷回应', '声音碰到山壁又传回来。回应的应，读第四声。', [211,17,-72,17]],
  ],
  history: '繁体“應”下面有心，古书里已有应该的意思。',
  structure: '简体“应”有广字头。说应该时，应读第一声。',
  write: '先写广字头，里面两点一撇，最后一横。',
  words: [
    '应该：听别人说话时，应该用心。',
    '回应：我挥挥手，回应朋友的招呼。',
    '呼应：这边唱一句，那边也唱一句。',
  ],
  end: '钟声远了，山谷慢慢安静下来。',
  again: '点点远山，再听一次回应',
});

export default function createStory(RT, data) {
  return makeStory(RT, data, meta, {
    lines: [
      [[-138,-166,-106,-145],[45,9,55,18]],
      [[-236,-105,23,-105],[24,27,83,27]],
      [[-212,-105,-212,68,-244,118],[24,27,21,62,8,87]],
      [[-78,-26,-44,12],[35,51,44,65],'#82e7ef'],
      [[12,-43,49,-2],[47,41,56,55],'#82e7ef'],
      [[174,-49,102,52],[75,37,58,77],'#82e7ef'],
      [[-180,132,207,132],[25,82,88,82]],
    ],
    paint({still,g,tall,t,a,b,pulse,point,box,line,oval,path,glow}) {
      const y=tall?-246:-154;
      still('ying',pen=>{
        const {g,box,line,path,oval,glow}=pen;
        box(-1200,-1030,2400,2000,shade(g,0,-490,0,159,'#283e62','#bf7770','#f3c69a','#b5c4be'));
        glow(180,y,231,'#f19568',.81);oval(151,y,59,59,'#ffe4af');
        for(let i=0;i<5;i++){
          ridge(g,y+127+65*i,87,31*i,136-i*14,.16,['#886978','#606484','#38536e','#294c69','#26364b'][i]);
          box(-1180,y+111+65*i,2360,132,shade(g,0,y+111+65*i,0,y+245+65*i,'#d1e8d800','#c7e8e786'));
        }
        for(let i=0;i<92;i++){
          const x=speck(i)*1661-831;
          oval(x,120+287*speck(i+4),98,15+27*speck(i+5),'#c5dfd63c');
        }
        for(let j=0;j<19;j++){
          const x=246+j*33,y=-102-7.4*j-61*speck(j+3);
          const c=shade(g,x,y,x+138,y+101,j%2?'#cd9363':'#949098','#38465a','#172138');
          path('M'+x+' '+y+'l134 -33 -37 337 -195 401Z',c);
          if(j%3===0) local(g,x+22,y+16,()=>{
            line([0,4,-16,-36,-9,-61],'#162b36',6);
            for(let i=-2;i<3;i++)oval(-14+i*14,-43-16*Math.cos(i*1.6),31,11,'#1e3940',.17*i);
          });
        }
      },{distance:0.25,defocus:1.7});
      path('M-1400 216 Q-824 348 -427 219 T107 254 L247 426 L247 1390 H-1400 Z','#1d3949');
      path('M184 67L258 -110L540 -231L1400 100V1390H100V163Z','#1e3346');
      path('M-1320 92 H28 Q-16 156 -97 186 T-235 268 L-654 466 H-1320 Z','#293e4b');
      for(let j=0;j<8;j++)line([273+51*j,-81-23*j,224+j*47,128+19*j,163+58*j,237],'#7b919b2d',5);
      if(a)glow(278,-6,266,'#ffd395',.63*Math.sin((a+b)*Math.PI/2));
      for(let i=0;i<10;i++)oval(i*107-526,156+22*Math.sin(i+t),136,14,'#d0f3e63e');
      box(-224,-111,23,235,'#af5336');box(-241,-116,273,22,'#b28448',4);
      path('M-267 -121 Q-152 -131 -112 -182 Q-25 -126 44 -121Z','#16314b','#f1a153',5);
      for(let i=-12;i<=12;i++)line([-112+2*i,-178,-111+12*i,-122],'#d7894b89',2);
      shadow(g,-94+33*Math.sin(a*3*Math.PI),117,119,15);
      g.save();g.translate(-106,-98);g.rotate(.28*Math.sin(a*3*Math.PI));
      box(-7,0,14,43,'#ba9559');path('M-78 155 Q-58 123 -55 56 Q0 -12 55 56 Q58 123 78 155Z',shade(g,-74,0,74,0,'#38564b','#a17a48','#ffe595','#b48044','#5c4529','#609284'),'#ffdc89',5);
      for(const v of [65,77,128,139]) box(-60,v,120,5,'#f8c169');
      for(let i=-2;i<=2;i++){
          const x=21*i;
          oval(x,105,7,7,'#63432b');oval(x-2,102,5,5,'#ffcb67');
          line([x-7,90,x,84,x+7,90],'#583f2b',2);
        }
      oval(0,156,77,13,'#5a3821',0,'#ffd890',5);g.restore();
      box(-1340,114,1404,26,'#7595a2',3);
      for(let j=0;j<4;j++){
        if(a && b<1)oval(-102+307*a-282*b-j*25,0,14+j*2,61+j*15,'transparent',0,b?'#81d8ca':'#ffda91',(5-j)*(1-b));
        if(pulse) oval(...point,1+j*46*(1-pulse),1+j*46*(1-pulse),'transparent',0,'#fcc561',pulse*4);
      }
    },
  });
}
