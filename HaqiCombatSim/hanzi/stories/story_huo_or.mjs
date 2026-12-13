// 或 · Top 160 · docs/top160_huo_or.md
import { makeMeta, makeStory } from './scroll.mjs';
import { local, speck } from './atelier_c.mjs';
import { ridge, hall } from './scenery.mjs';

export const meta = makeMeta({
  id: 'huo_or', glyph: '或', pinyin: 'huò', rank: 160, board: 'silk',
  groups: '12221333', compare: '或',
  colors: ['#16344a','#ffcc6e','#fff2cf','#bf3b2c'],
  title: '菱形还是燕子',
  subtitle: '给风筝铺一层纸，再从两种花样里选一种。',
  note: '这里用风筝演示“或者”的用法。',
  open: '做风筝的小师傅准备了两种花样。选哪一种好呢？',
  acts: [
    ['铺纸','从上往下铺好纸','沿着竹架铺开纸，先做出一只菱形风筝。',[0,-158,0,137],3],
    ['挑花样','拉出燕子花样','可以画菱形，或者画燕子。拉出燕子花样试试看。',[-127,0,127,0],3],
  ],
  history: '“或”的早期字形有不同的解释。今天，我们常用“或”来表示选择。',
  structure: '先看横、口和提，再看斜钩、撇、点。风筝的线条帮我们记笔画。',
  write: '口下面的一笔是提。斜钩舒展开，再写撇和点。',
  words: [
    '或者：选菱形，或者选燕子。',
    '或许：风来了，风筝或许能飞起来。',
    '或多或少：每只风筝上，或多或少都有些花纹。',
  ],
  end: '轮到你选了。你喜欢菱形，还是燕子？',
  again: '轻点风筝换个花样',
});

export default function createStory(RT, data) {
  let previous,start,swallow=true,lastPoint;
  return makeStory(RT, data, meta, {
    durations: [1220,1150],
    lines: [
      [[-114,-73,114,-73],[21,31,68,28]],
      [[-108,-28,-108,20],[19,45,24,62],'#7cf5f5'],
      [[-108,-28,-60,-28,-60,20],[20,45,43,43,39,59],'#7cf5f5'],
      [[-108,20,-60,20],[24,61,42,59],'#7cf5f5'],
      [[-117,61,0,39],[13,77,49,65]],
      [[-32,-81,-9,-29,46,28,102,44,105,24],[43,8,55,54,72,79,91,88,92,72],'#ff9f6b'],
      [[99,-57,38,-31,-31,79],[73,40,63,66,44,85],'#ff9f6b'],
      [[55,-102,81,-85],[65,11,77,19],'#ff9f6b'],
    ],
    paint({g,still,a,b,t,tall,reduced,word,finale,point,pulse,line,box,glow,oval,path,wash}) {
      // Each tap or keyboard activation supplies a fresh point, even at the same location.
      if(finale===null) swallow=true;
      else if(pulse>0 && point!==lastPoint) swallow=!swallow;
      lastPoint=point;
      if(word!==previous){previous=word;start=t;}
      const age=reduced?3:t-start;
      still('sky',p=>{
        const {box,line,oval,glow,wash}=p;
        const y=tall?309:180;
        box(-1200,-1300,2400,2600,wash(0,-600,0,y+116,'#16344a','#488da4','#92d3d9','#ffdea2'));
        glow(-314,-279,336,'#ffffc7',.68);
        for(let i=0;i<11;i++){
          const x=(i%2?-1:1)*(212+270*speck(i)),v=y-81-i*59;
          for(let k=-3;k<=3;k++)oval(x+41*k,v-12*Math.cos(k),65,17+19*speck(i+k),'#fffae6a1');
        }
        ridge(p,8,y+30,125,'#70979a','#b3b99d',y+87);
        ridge(p,1,y+106,134,'#406661','#243f43',1300,23);
        hall(p,tall?135:299,y+71,.63,['#223549','#de773a','#ffe0a2'],5,.8);
        hall(p,tall?-192:-418,y+94,.81,['#293749','#d36738','#e8b27e'],8,.3);
      },{distance:.28});
      const wind=finale!==null||word===2?1:word===1?RT.smooth(age/1.8):0;
      if(wind)for(let i=0;i<11;i++){
        const x=((t*128+i*184)%1520)-760;
        line([x,i*63-371,x+wind*67,i*63-375],'#ffffff70',3);
      }
      function kite(x,y,s,pattern,r){
        local(g,x,y,()=>{
          const frame='M0 -161L207 -3L0 161L-207 -3Z';
          line([0,-161,0,161],'#975632',9);
          line([-207,-3,207,-3],'#975632',9);
          path(frame,null,'#ffda81',7);
          g.save();
          g.beginPath();g.rect(-213,-169,426,339*a);g.clip();
          path(frame,wash(-102,-168,104,165,'#ffa846f5','#e84a32f2','#ab2534f5'),'#ffe993',6);
          g.save();g.clip(new Path2D(frame));
          for(let i=-13;i<=13;i++)line([17*i,-182,17*i,182],'#fff8c32b',1.6);
          line([0,-155,0,153],'#6c1c2455',4);
          line([-114,-73,114,-73],'#ffd585',6);
          line([-117,61,0,39,144,39],'#ffd585',5);
          path('M0 -146L187 -3L0 145L-187 -3Z',null,'#ffdf7b',3);
          // Sweep the new print across the paper without changing its silhouette.
          const edge=-135+270*pattern;
          g.save();g.beginPath();g.rect(edge,-134,300,267);g.clip();
          for(let j=1;j<=3;j++)local(g,0,0,()=>{
            path('M0 -112L141 0L0 112L-141 0Z',j===2?'#207575':'#fff2be','#ffb454',4);
          },0,(4-j)/3);
          g.restore();
          g.save();g.beginPath();g.rect(-145,-140,edge+145,280);g.clip();
          box(-108,-28,48,48,'#be2228',4,'#fff3ad',5);
          path('M-100 -4L-84 -20L-68 -4L-84 12Z','#ffe1a3');
          path('M-45 -86Q-19 -93 -10 -55Q52 -73 107 -60Q64 -42 28 -13Q48 18 113 21Q86 50 54 39L90 65Q40 62 9 21Q4 48 -40 95Q-46 28 -24 -25Q-49 -41 -45 -67L-63 -77Z','#172943','#ffdf8e',3);
          path('M-37 -49Q-14 -56 35 24Q-22 13 -37 -49Z','#fff1d4');
          oval(-34,-69,4,4,'#fff1bf');
          line([55,-102,81,-85],'#ffe69a',7);
          g.restore();g.restore();g.restore();
          for(const d of [-1,1]){
            const cord=[];
            for(let i=0;i<=12;i++){
              const u=i/12;
              cord.push(d*196+u*(72*wind+17*Math.sin(5*u+t*4)),u*149-3);
            }
            line(cord,'#ffdb59',10);
            line(cord,d>0?'#ff5635':'#228a87',6);
            for(let j=0;j<3;j++)oval(196*d,5+j*9,8,8,'#ffce60');
          }
        },r,s);
      }
      const lift=word>=0&&!tall?83:0;
      if(word===0){
        kite(-130,lift,.54,0,0);
        kite(130,lift,.54,1,0);
      } else if(word===2||finale!==null){
        kite(-133,lift-4, .54,swallow?1:0,-.14+.05*Math.sin(t*2));
        kite(134,lift+24, .5,swallow?0:1,.14+.07*Math.cos(t*2));
      } else {
        kite(0,lift-26*wind,word>=0&&!tall?.71:1,b,wind*.11);
      }
      if(pulse)glow(...point,91,'#fffbc8',pulse);
    },
  });
}
