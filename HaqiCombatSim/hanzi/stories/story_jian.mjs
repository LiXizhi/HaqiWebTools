// 见 · Top 153 · docs/top153_jian.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, speck, shadow } from './atelier_c.mjs';

export const meta = makeMeta({
  id: 'jian', glyph: '见', pinyin: 'jiàn', rank: 153, board: 'xuan',
  groups: '1122', compare: '見见',
  colors: ['#082334','#ffbc5e','#fff9cc','#cf432a'],
  title: '荷叶底下藏着谁',
  subtitle: '拨开荷叶，找一找池里藏着的红尾巴。',
  note: '用池塘里的相遇演示“见”，鱼尾的线条帮助记笔画。',
  open: '一条红尾巴闪了一下，又钻进了荷叶底下。',
  acts: [
    ['拨叶','向左拨开荷叶','慢慢拨开大荷叶，看见水里的小红鱼了吗？',[6,0,-214,-70],3],
    ['撒食','向右撒下鱼食','撒几粒鱼食，瞧，又有一条鱼游来和它见面。',[-85,-50,104,-50],3],
  ],
  history: '古时候的“見”像侧身跪坐的人，眼睛画得特别大。',
  structure: '繁体“見”上面是目。写简体“见”时，上面只写两笔。',
  write: '先写竖和横折。最后一笔竖弯钩，转弯要圆。',
  words: [
    '看见：我看见红鱼在吐泡泡。',
    '见面：两条鱼碰了碰鼻尖。',
    '再见：小鱼摆摆尾巴，游远了。',
  ],
  end: '小鱼游远了，荷叶边还留着一圈圈水纹。',
  again: '轻点池水画涟漪',
});

export default function createStory(RT, data) {
  let card, since;
  return makeStory(RT, data, meta, {
    durations: [1780,1960],
    diagram: 'M10 29Q41 3 72 29Q41 53 10 29ZM52 29A11 11 0 1 1 30 29A11 11 0 1 1 52 29M53 41Q40 61 22 71M52 48L67 74L38 89L89 89',
    lines: [
      [[-136,-132,-136,14],[30,15,30,60]],
      [[-136,-132,136,-132,136,14],[31,15,67,15,67,60]],
      [[-50,-16,-69,61,-111,94,-185,118],[45,29,43,67,16,91],'#80f4e7'],
      [[49,-16,75,68,109,95,182,112,203,77],[53,52,54,82,60,90,88,89,91,69],'#80f4e7'],
    ],
    paint({g,still,tall,a,b,t,reduced,word,finale,pulse,point,oval,box,line,path,glow,wash}) {
      if(word!==card) { card=word; since=t; }
      const age=reduced?3:t-since;
      const apart=finale!==null?1:word===2?RT.smooth(age/3):0;
      function lotus(p,x,y,r,rot,flower) {
        const {g,oval,path,line,wash}=p;
        local(g,x,y,()=>{
          shadow(g,12,21,118,103);
          path('M0 0L96 -28A100 100 0 1 0 96 28Z',wash(-63,-85,42,100,'#b6cc52','#499456','#0b5a55'),'#8aca73',2);
          for(let i=1;i<16;i++) {
            const u=Math.cos(i*.393),v=Math.sin(i*.393);
            line([0,0,95*u,95*v],'#dbed896c',1.7);
          }
          for(const [u,v,s] of [[-45,49,7],[-54,35,4],[16,-51,12]]) {
            oval(u,v,s,s,'#327956',0,'#f5f9d9aa',2);
            oval(u-2,v-3,s*.36,s*.34,'#fcffe1');
          }
          if(flower) {
            for(let i=0;i<16;i++){
              g.rotate(2.40);
              oval(0,28,14,i<9?45:27,wash(0,2,0,70,'#ffe7ae','#fff0d6','#fe7690'));
            }
            oval(0,0,16,16,'#ffb629');
          }
        },rot,r/100);
      }
      still('pool',p=>{
        const {g,box,oval,glow,wash,line}=p;
        box(-1250,-1300,2500,2600,wash(-356,-564,302,446,'#82bfa3','#237477','#064458','#082334'));
        for(let i=0;i<240;i++){
          const x=1540*speck(i)-770,y=1400*speck(i+127)-700;
          oval(x,y,10+26*speck(i+3),6+15*speck(i+7),'#9ff4df12',i);
        }
        for(const d of [-1,1]){
          for(let j=0;j<12;j++){
            const x=d*((tall?125:286)+19*j),y=(tall?383:225)+49*Math.sin(j);
            line([x,790,x,y+49,x+46,y],'#33675b',6);
            oval(x+35,y,13,72,'#529965',.57);
          }
        }
      });
      for(let i=0;i<30;i++)glow(1030*speck(i)-510+9*Math.sin(t+i),920*speck(i+42)-460,5+9*speck(i+31),'#c5fff0',.25+.2*Math.cos(i+t));
      const meet=word===1?RT.smooth(age/.93):0;
      for(const d of [-1,1]){
        const white=d===1;
        const arrival=white?RT.smooth((b-.09)/.91):1;
        const x=51-30*meet+810*(1-arrival)+830*RT.smooth((apart-.28)/.72);
        const y=-5+95*(1-arrival)+80*apart;
        if(x>808)continue;
        local(g,d*x,y,()=>{
          g.scale(d,1);
          g.rotate(-Math.PI*RT.smooth(apart/.48));
          shadow(g,62,81,128,53,'#001126aa',.84);
          const fin=white?'#fff2d4':'#ff7634';
          local(g,72,101,()=>{
            path('M0 7Q32 -8 78 -28L54 5L76 38Q29 32 0 7Z',fin,'#ffd8ab',2);
            for(let i=-2;i<=2;i++)line([3,7,57,i*11+5],'#c637224f',2);
          },.18*Math.sin(5*t+d));
          oval(-16,48,14,28,fin,.7);
          oval(50,24,14,32,fin,-.6);
          path('M-26 -6C-34 -57 27 -46 34 -1Q41 68 84 101L72 116Q-20 83 -26 -6Z',wash(-22,18,53,-18,white?'#accbd3':'#a32220',fin,white?'#fff7e5':'#ed301f','#ffcf7a'));
          for(let i=0;i<3;i++)oval(6+i*i*7,i*33-19,17-i*2,13,white?'#dc4825':'#ffad32',i);
          for(const k of [-1,1])oval(4+22*k,-14,4,6,'#111129',0,'#f9dc8f',2);
          path('M-15 2Q6 10 22 -5M-7 19Q11 25 26 13',null,'#fff0ab90',2);
          if(!white && word===0)for(let i=0;i<4;i++) {
            const v=(t*.59+i*.25)%1;
            oval(12*Math.sin(i)-6,-44-v*81,5+7*v,5+7*v,'#d8ffff35',0,'#d6ffff',2);
          }
        });
      }
      for(const d of [-1,1]){
        lotus({g,line,path,wash,oval},(tall?172:342)*d,(tall?293:146)*d,129,-d*.37,d<0);
        lotus({g,line,path,wash,oval},(tall?275:432)*d,(tall?387:228)*d,82,d,d>0);
      }
      for(const x of [-136,136])box(x-8,-141,16,166,'#ba7532',7,'#60362a');
      for(const y of [-132,14]){
        box(-155,y-7,310,14,'#d89949',6,'#79422e');
        for(const d of [-1,1])for(let i=-2;i<=2;i++)line([d*136+i*4-5,y-12,d*136+i*4+5,y+12],'#ffdc94',3);
      }
      function ripple(x,y,p) {
        g.save();g.globalAlpha*=1-p;
        oval(x,y,9+83*p,8+75*p,null,0,'#d3fffc',2.5);g.restore();
      }
      for(let i=0;i<6;i++){
        const p=RT.clamp((b*8-i)/3);
        if(p>0&&p<1) {
          const x=-85+i*37,y=-57+9*Math.cos(i);
          oval(x,y-87*(1-RT.smooth(p*2)),8,8,'#ffae36',0,'#fff7b2');
          if(p>.5)ripple(x,y,(p-.5)*2);
        }
      }
      lotus({g,line,path,wash,oval},4-218*a,-70*a,137,.68-.98*a,false);
      if(pulse)for(let i=0;i<3;i++)if(1-pulse>.12*i)ripple(...point,(1-pulse-.12*i)/(1-.12*i));
    },
  });
}
